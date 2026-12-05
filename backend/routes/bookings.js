const express = require("express");
const crypto = require("crypto");
const prisma = require("../lib/prisma");
const requireAuth = require("../middleware/auth");
const { CLASS_FACTORS, round } = require("../lib/pricing");

const router = express.Router();

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const makeCode = () => "RW" + crypto.randomBytes(4).toString("hex").toUpperCase();

const NAME_RE = /^[\p{L}][\p{L}\s'-]*$/u;

function validate({ tripId, classId, passengers }) {
  if (!Number.isInteger(tripId)) return "tripId is required";
  if (!CLASS_FACTORS[classId]) return "Choose Economy or Business";
  if (!Array.isArray(passengers) || passengers.length < 1 || passengers.length > 18) {
    return "Between 1 and 18 passengers are allowed";
  }
  for (const p of passengers) {
    if (p.type !== "adult" && p.type !== "child") return "Passenger type must be adult or child";
    for (const key of ["firstName", "lastName"]) {
      const value = typeof p[key] === "string" ? p[key].trim() : "";
      if (!value || value.length > 100 || !NAME_RE.test(value)) {
        return "Enter a valid first and last name for every passenger";
      }
    }
  }
  if (!passengers.some((p) => p.type === "adult")) {
    return "At least one adult is required";
  }
  return null;
}

/**
 * @swagger
 * /api/bookings:
 *   post:
 *     summary: Create a booking (login required)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tripId, classId, passengers]
 *             properties:
 *               tripId:
 *                 type: integer
 *                 example: 1
 *               classId:
 *                 type: string
 *                 enum: [economy, business]
 *               passengers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     type:
 *                       type: string
 *                       enum: [adult, child]
 *                     firstName:
 *                       type: string
 *                     lastName:
 *                       type: string
 *                 example:
 *                   - { type: adult, firstName: Ion, lastName: Popescu }
 *                   - { type: child, firstName: Maria, lastName: Popescu }
 *     responses:
 *       201:
 *         description: Booking created (status pending)
 *       400:
 *         description: Invalid data
 *       401:
 *         description: Not logged in
 *       404:
 *         description: Train not found
 *       409:
 *         description: Not enough free seats
 */
router.post("/", requireAuth, async (req, res) => {
  try {
    const { tripId, classId, passengers } = req.body;

    const problem = validate({ tripId, classId, passengers });
    if (problem) return res.status(400).json({ error: problem });

    const booking = await prisma.$transaction(async (tx) => {
      const trip = await tx.trip.findUnique({ where: { id: tripId } });
      if (!trip || trip.status !== "scheduled") {
        throw new HttpError(404, "Train not found");
      }
      if (trip.departureTime <= new Date()) {
        throw new HttpError(400, "This train has already left");
      }

      const count = passengers.length;
      const claimed = await tx.trip.updateMany({
        where: { id: tripId, availableSeats: { gte: count } },
        data: { availableSeats: { decrement: count } },
      });
      if (claimed.count === 0) {
        throw new HttpError(409, "Not enough free seats on this train");
      }

      const { factor } = CLASS_FACTORS[classId];
      const total = round(
        passengers.reduce((sum, p) => {
          const base = Number(p.type === "adult" ? trip.pricePerAdult : trip.pricePerChild);
          return sum + base * factor;
        }, 0)
      );

      const taken = await tx.passenger.count({
        where: { booking: { tripId, status: { not: "cancelled" } } },
      });
      const prefix = classId === "business" ? "B" : "E";

      return tx.booking.create({
        data: {
          bookingCode: makeCode(),
          userId: req.user.id,
          tripId,
          status: "pending",
          totalPrice: total,
          isReturn: false,
          passengers: {
            create: passengers.map((p, i) => ({
              passengerType: p.type,
              firstName: p.firstName.trim(),
              lastName: p.lastName.trim(),
              seatNumber: `${prefix}${taken + i + 1}`,
            })),
          },
        },
        include: { passengers: true },
      });
    });

    res.status(201).json({
      booking: {
        id: booking.id,
        bookingCode: booking.bookingCode,
        status: booking.status,
        totalPrice: Number(booking.totalPrice),
        passengers: booking.passengers.map((p) => ({
          type: p.passengerType,
          firstName: p.firstName,
          lastName: p.lastName,
          seatNumber: p.seatNumber,
        })),
      },
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: error.message });
    }
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
