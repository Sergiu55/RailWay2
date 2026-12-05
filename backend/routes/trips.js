const express = require("express");
const prisma = require("../lib/prisma");
const { CLASS_FACTORS, round } = require("../lib/pricing");

const router = express.Router();

function toTripDto(t, adults, children) {
  return {
    id: t.id,
    trainNumber: t.trainNumber,
    departureTime: t.departureTime,
    arrivalTime: t.arrivalTime,
    durationMinutes: Math.round(
      (t.arrivalTime.getTime() - t.departureTime.getTime()) / 60000
    ),
    from: { city: t.route.origin.city, station: t.route.origin.name },
    to: { city: t.route.destination.city, station: t.route.destination.name },
    availableSeats: t.availableSeats,
    classes: Object.entries(CLASS_FACTORS).map(([id, { name, factor }]) => {
      const priceAdult = round(Number(t.pricePerAdult) * factor);
      const priceChild = round(Number(t.pricePerChild) * factor);
      return {
        id,
        name,
        pricePerAdult: priceAdult,
        pricePerChild: priceChild,
        total: round(priceAdult * adults + priceChild * children),
      };
    }),
  };
}

const routeInclude = { route: { include: { origin: true, destination: true } } };

const readPassengers = (query) => ({
  adults: Number(query.adults ?? 1),
  children: Number(query.children ?? 0),
});

const validCounts = (adults, children) =>
  Number.isInteger(adults) && adults >= 1 && adults <= 9 &&
  Number.isInteger(children) && children >= 0 && children <= 9;

/**
 * @swagger
 * /api/trips:
 *   get:
 *     summary: Search trains
 *     parameters:
 *       - in: query
 *         name: from
 *         required: true
 *         schema: { type: string }
 *         example: Sofia
 *       - in: query
 *         name: to
 *         required: true
 *         schema: { type: string }
 *         example: Plovdiv
 *       - in: query
 *         name: date
 *         required: true
 *         schema: { type: string }
 *         example: 2026-12-10
 *       - in: query
 *         name: adults
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: children
 *         schema: { type: integer, default: 0 }
 *     responses:
 *       200:
 *         description: List of trains with Economy and Business prices
 *       400:
 *         description: Invalid search data
 */
router.get("/", async (req, res) => {
  try {
    const { from, to, date } = req.query;
    const { adults, children } = readPassengers(req.query);

    if (!from || !to || !date) {
      return res.status(400).json({ error: "from, to and date are required" });
    }
    if (from === to) {
      return res.status(400).json({ error: "Departure and arrival must be different" });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: "Date must look like 2026-12-10" });
    }
    if (!validCounts(adults, children)) {
      return res.status(400).json({ error: "Adults: 1-9, children: 0-9" });
    }

    const dayStart = new Date(`${date}T00:00:00.000Z`);
    const dayEnd = new Date(`${date}T23:59:59.999Z`);
    if (Number.isNaN(dayStart.getTime())) {
      return res.status(400).json({ error: "Invalid date" });
    }

    const now = new Date();
    const earliest = dayStart > now ? dayStart : now;

    const trips = await prisma.trip.findMany({
      where: {
        status: "scheduled",
        availableSeats: { gte: adults + children },
        departureTime: { gte: earliest, lte: dayEnd },
        route: {
          origin: { city: from },
          destination: { city: to },
        },
      },
      include: routeInclude,
      orderBy: { departureTime: "asc" },
    });

    res.json({
      from,
      to,
      date,
      adults,
      children,
      trips: trips.map((t) => toTripDto(t, adults, children)),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * @swagger
 * /api/trips/{id}:
 *   get:
 *     summary: Get one train with its prices
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *       - in: query
 *         name: adults
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: children
 *         schema: { type: integer, default: 0 }
 *     responses:
 *       200:
 *         description: The train
 *       404:
 *         description: Train not found
 */
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { adults, children } = readPassengers(req.query);

    if (!Number.isInteger(id) || !validCounts(adults, children)) {
      return res.status(400).json({ error: "Invalid data" });
    }

    const trip = await prisma.trip.findUnique({
      where: { id },
      include: routeInclude,
    });
    if (!trip) {
      return res.status(404).json({ error: "Train not found" });
    }

    res.json({ trip: toTripDto(trip, adults, children) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
