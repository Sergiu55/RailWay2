const express = require("express");
const prisma = require("../lib/prisma");

const router = express.Router();

const BUSINESS_EXTRA = 0.35;
const round = (n) => Math.round(n * 100) / 100;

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
 *         description: Format YYYY-MM-DD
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
    const adults = Number(req.query.adults ?? 1);
    const children = Number(req.query.children ?? 0);

    if (
      typeof from !== "string" ||
      typeof to !== "string" ||
      typeof date !== "string" ||
      !from ||
      !to ||
      !date
    ) {
      return res.status(400).json({ error: "from, to and date are required" });
    }
    if (from === to) {
      return res.status(400).json({ error: "Departure and arrival must be different" });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: "Date must look like 2026-12-10" });
    }
    const dayStart = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(dayStart.getTime()) || dayStart.toISOString().slice(0, 10) !== date) {
      return res.status(400).json({ error: "Invalid date" });
    }
    if (
      !Number.isInteger(adults) || adults < 1 || adults > 9 ||
      !Number.isInteger(children) || children < 0 || children > 9
    ) {
      return res.status(400).json({ error: "Adults: 1-9, children: 0-9" });
    }

    const dayEnd = new Date(dayStart);
    dayEnd.setUTCHours(23, 59, 59, 999);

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
      include: { route: { include: { origin: true, destination: true } } },
      orderBy: { departureTime: "asc" },
    });

    const result = trips.map((t) => {
      const makeClass = (id, name, factor) => {
        const priceAdult = round(Number(t.pricePerAdult) * factor);
        const priceChild = round(Number(t.pricePerChild) * factor);
        return {
          id,
          name,
          pricePerAdult: priceAdult,
          pricePerChild: priceChild,
          total: round(priceAdult * adults + priceChild * children),
        };
      };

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
        classes: [
          makeClass("economy", "Economy", 1),
          makeClass("business", "Business", 1 + BUSINESS_EXTRA),
        ],
      };
    });

    res.json({ from, to, date, adults, children, trips: result });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
