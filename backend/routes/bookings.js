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
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const TITLES = ["Mr", "Mrs", "Miss"];
const SEAT_PREFERENCES = ["window", "none"];

const bookingInclude = {
  passengers: { orderBy: { id: "asc" } },
  trip: { include: { route: { include: { origin: true, destination: true } } } },
};

function toBookingDto(b) {
  const t = b.trip;
  const classId = b.passengers[0]?.seatNumber?.startsWith("B") ? "business" : "economy";

  return {
    id: b.id,
    bookingCode: b.bookingCode,
    status: b.status,
    classId,
    totalPrice: Number(b.totalPrice),
    contactEmail: b.contactEmail,
    seatPreference: b.seatPreference,
    bookingDate: b.bookingDate,
    trip: {
      id: t.id,
      trainNumber: t.trainNumber,
      departureTime: t.departureTime,
      arrivalTime: t.arrivalTime,
      durationMinutes: Math.round(
        (t.arrivalTime.getTime() - t.departureTime.getTime()) / 60000
      ),
      from: { city: t.route.origin.city, station: t.route.origin.name },
      to: { city: t.route.destination.city, station: t.route.destination.name },
    },
    passengers: b.passengers.map((p) => ({
      type: p.passengerType,
      title: p.title,
      firstName: p.firstName,
      lastName: p.lastName,
      seatNumber: p.seatNumber,
    })),
  };
}

function validate({ tripId, classId, passengers, contactEmail, seatPreference }) {
  if (!Number.isInteger(tripId)) return "tripId is required";
  if (!CLASS_FACTORS[classId]) return "Choose Economy or Business";
  if (
    typeof contactEmail !== "string" ||
    !EMAIL_RE.test(contactEmail.trim()) ||
    contactEmail.trim().length > 100
  ) {
    return "Enter a valid email";
  }
  if (!SEAT_PREFERENCES.includes(seatPreference)) {
    return "Seat preference must be window or none";
  }
  if (!Array.isArray(passengers) || passengers.length < 1 || passengers.length > 18) {
    return "Between 1 and 18 passengers are allowed";
  }
  for (const p of passengers) {
    if (p.type !== "adult" && p.type !== "child") return "Passenger type must be adult or child";
    if (!TITLES.includes(p.title)) return "Choose Mr, Mrs or Miss for every passenger";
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
 *             required: [tripId, classId, contactEmail, passengers]
 *             properties:
 *               tripId:
 *                 type: integer
 *                 example: 1
 *               classId:
 *                 type: string
 *                 enum: [economy, business]
 *               contactEmail:
 *                 type: string
 *                 example: sergiu@example.com
 *               seatPreference:
 *                 type: string
 *                 enum: [window, none]
 *               passengers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     type:
 *                       type: string
 *                       enum: [adult, child]
 *                     title:
 *                       type: string
 *                       enum: [Mr, Mrs, Miss]
 *                     firstName:
 *                       type: string
 *                     lastName:
 *                       type: string
 *                 example:
 *                   - { type: adult, title: Mr, firstName: Ion, lastName: Popescu }
 *                   - { type: child, title: Miss, firstName: Maria, lastName: Popescu }
 *     responses:
 *       201:
 *         description: Booking created (status confirmed)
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
    const { tripId, classId, passengers, contactEmail } = req.body;
    const seatPreference = req.body.seatPreference ?? "none";

    const problem = validate({ tripId, classId, passengers, contactEmail, seatPreference });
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
          status: "confirmed",
          totalPrice: total,
          isReturn: false,
          contactEmail: contactEmail.trim(),
          seatPreference,
          passengers: {
            create: passengers.map((p, i) => ({
              passengerType: p.type,
              title: p.title,
              firstName: p.firstName.trim(),
              lastName: p.lastName.trim(),
              seatNumber: `${prefix}${taken + i + 1}`,
            })),
          },
        },
        include: bookingInclude,
      });
    });

    res.status(201).json({ booking: toBookingDto(booking) });
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: error.message });
    }
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * @swagger
 * /api/bookings:
 *   get:
 *     summary: My bookings, split into current and completed (login required)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Object with two lists, current and completed
 *       401:
 *         description: Not logged in
 */
router.get("/", requireAuth, async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user.id, status: { not: "cancelled" } },
      include: bookingInclude,
    });

    const now = new Date();
    const all = bookings.map(toBookingDto);

    const current = all
      .filter((b) => new Date(b.trip.departureTime) > now)
      .sort((a, b) => new Date(a.trip.departureTime) - new Date(b.trip.departureTime));

    const completed = all
      .filter((b) => new Date(b.trip.departureTime) <= now)
      .sort((a, b) => new Date(b.trip.departureTime) - new Date(a.trip.departureTime));

    res.json({ current, completed });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * @swagger
 * /api/bookings/{code}:
 *   get:
 *     summary: One of my bookings by its code (login required)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *         example: RW1A2B3C4D
 *     responses:
 *       200:
 *         description: The booking
 *       401:
 *         description: Not logged in
 *       404:
 *         description: Booking not found
 */
router.get("/:code", requireAuth, async (req, res) => {
  try {
    const booking = await prisma.booking.findUnique({
      where: { bookingCode: req.params.code },
      include: bookingInclude,
    });

    if (!booking || booking.userId !== req.user.id) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.json({ booking: toBookingDto(booking) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
