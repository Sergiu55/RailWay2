const prisma = require("../lib/prisma");

const DAYS = 45;
const TIMES = ["06:30", "10:15", "14:40", "18:20"];

const cities = [
  ["Chișinău", "Moldova"], ["Bălți", "Moldova"], ["Ungheni", "Moldova"],
  ["Iași", "Romania"], ["Bucharest", "Romania"], ["Brașov", "Romania"],
  ["Cluj-Napoca", "Romania"], ["Constanța", "Romania"],
  ["Kyiv", "Ukraine"], ["Lviv", "Ukraine"], ["Odesa", "Ukraine"],
  ["Chernivtsi", "Ukraine"],
  ["Sofia", "Bulgaria"], ["Plovdiv", "Bulgaria"], ["Varna", "Bulgaria"],
  ["Burgas", "Bulgaria"],
  ["Budapest", "Hungary"], ["Vienna", "Austria"], ["Debrecen", "Hungary"],
  ["Szeged", "Hungary"],
];

const pairs = [
  ["Chișinău", "Bălți", 200, 8],
  ["Chișinău", "Ungheni", 130, 6],
  ["Chișinău", "Iași", 390, 14],
  ["Chișinău", "Bucharest", 795, 35],
  ["Bucharest", "Brașov", 160, 12],
  ["Bucharest", "Cluj-Napoca", 390, 25],
  ["Bucharest", "Iași", 360, 22],
  ["Bucharest", "Constanța", 140, 10],
  ["Kyiv", "Lviv", 330, 15],
  ["Kyiv", "Odesa", 400, 14],
  ["Kyiv", "Chernivtsi", 540, 18],
  ["Sofia", "Plovdiv", 135, 6],
  ["Sofia", "Varna", 450, 18],
  ["Sofia", "Burgas", 430, 16],
  ["Budapest", "Vienna", 160, 25],
  ["Budapest", "Debrecen", 130, 10],
  ["Budapest", "Szeged", 135, 10],
];

async function main() {
  const stationId = {};
  for (const [city, country] of cities) {
    let station = await prisma.station.findFirst({ where: { city } });
    if (!station) {
      station = await prisma.station.create({
        data: { name: `${city} Central`, city, country },
      });
    }
    stationId[city] = station.id;
  }
  console.log("Stations ready:", Object.keys(stationId).length);

  const routes = [];
  for (const [a, b, minutes, price] of pairs) {
    for (const [from, to] of [[a, b], [b, a]]) {
      const originStationId = stationId[from];
      const destinationStationId = stationId[to];
      let route = await prisma.route.findFirst({
        where: { originStationId, destinationStationId },
      });
      if (!route) {
        route = await prisma.route.create({
          data: { originStationId, destinationStationId },
        });
      }
      routes.push({ id: route.id, minutes, price });
    }
  }
  console.log("Routes ready:", routes.length);

  await prisma.trip.deleteMany({ where: { bookings: { none: {} } } });

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const trips = [];
  for (const route of routes) {
    for (let d = 0; d < DAYS; d++) {
      for (const time of TIMES) {
        const [h, m] = time.split(":").map(Number);
        const departure = new Date(today);
        departure.setUTCDate(departure.getUTCDate() + d);
        departure.setUTCHours(h, m, 0, 0);
        const arrival = new Date(departure.getTime() + route.minutes * 60000);

        trips.push({
          routeId: route.id,
          trainNumber: `RW${route.id}${time.replace(":", "")}`,
          departureTime: departure,
          arrivalTime: arrival,
          pricePerAdult: route.price,
          pricePerChild: route.price / 2,
          availableSeats: 80,
          status: "scheduled",
        });
      }
    }
  }

  for (let i = 0; i < trips.length; i += 1000) {
    await prisma.trip.createMany({ data: trips.slice(i, i + 1000) });
  }
  console.log("Trips created:", trips.length);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
