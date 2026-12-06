const prisma = require("../lib/prisma");

const DAYS = 45; // câte zile în față se creează curse

// [oraș, țară, latitudine, longitudine]
const cities = [
  ["Chișinău", "Moldova", 47.0105, 28.8638],
  ["Bălți", "Moldova", 47.754, 27.9184],
  ["Ungheni", "Moldova", 47.2057, 27.803],
  ["Iași", "Romania", 47.1585, 27.6014],
  ["Bucharest", "Romania", 44.4268, 26.1025],
  ["Brașov", "Romania", 45.6427, 25.5887],
  ["Cluj-Napoca", "Romania", 46.7712, 23.6236],
  ["Constanța", "Romania", 44.1598, 28.6348],
  ["Kyiv", "Ukraine", 50.4501, 30.5234],
  ["Lviv", "Ukraine", 49.8397, 24.0297],
  ["Odesa", "Ukraine", 46.4825, 30.7233],
  ["Chernivtsi", "Ukraine", 48.2921, 25.9352],
  ["Sofia", "Bulgaria", 42.6977, 23.3219],
  ["Plovdiv", "Bulgaria", 42.1354, 24.7453],
  ["Varna", "Bulgaria", 43.2141, 27.9147],
  ["Burgas", "Bulgaria", 42.5048, 27.4626],
  ["Budapest", "Hungary", 47.4979, 19.0402],
  ["Vienna", "Austria", 48.2082, 16.3738],
  ["Debrecen", "Hungary", 47.5316, 21.6273],
  ["Szeged", "Hungary", 46.253, 20.1414],
];

// Rutele cu durată și preț fixe, ca pe prima pagină: [oraș A, oraș B, minute, preț adult în EUR]
const fixed = [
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
  ["Lviv", "Chernivtsi", 310, 15],
  ["Sofia", "Plovdiv", 135, 6],
  ["Sofia", "Varna", 450, 18],
  ["Sofia", "Burgas", 430, 16],
  ["Budapest", "Vienna", 160, 25],
  ["Budapest", "Debrecen", 130, 10],
  ["Budapest", "Szeged", 135, 10],
];

// Aceeași cheie pentru A-B și B-A
const pairKey = (a, b) => [a, b].sort().join("|");
const fixedMap = new Map(
  fixed.map(([a, b, min, price]) => [pairKey(a, b), { min, price }])
);

// Distanța în linie dreaptă, în km (formula haversine)
function straightKm([, , lat1, lon1], [, , lat2, lon2]) {
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

// Durata și prețul unei rute: cele fixe sau cele calculate din distanță
function routeInfo(a, b) {
  const km = Math.round(straightKm(a, b) * 1.25); // calea ferată nu e dreaptă
  const known = fixedMap.get(pairKey(a[0], b[0]));
  if (known) return { km, minutes: known.min, price: known.price };

  const minutes = Math.round(((km / 80) * 60 + 15) / 5) * 5; // 80 km/h + 15 min opriri
  const price = Math.round(3 + km * 0.07);
  return { km, minutes, price };
}

// Orele de plecare: mai puține plecări pe rutele foarte lungi
function departureTimes(minutes) {
  if (minutes <= 360) return ["06:30", "10:15", "14:40", "18:20"];
  if (minutes <= 720) return ["07:00", "13:00", "19:30"];
  return ["08:00", "20:30"];
}

async function main() {
  // 1. Stații (câte una pentru fiecare oraș)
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

  // 2. Rute: fiecare oraș către fiecare alt oraș
  const routes = [];
  for (const a of cities) {
    for (const b of cities) {
      if (a[0] === b[0]) continue;

      const { km, minutes, price } = routeInfo(a, b);
      const originStationId = stationId[a[0]];
      const destinationStationId = stationId[b[0]];

      let route = await prisma.route.findFirst({
        where: { originStationId, destinationStationId },
      });
      if (!route) {
        route = await prisma.route.create({
          data: { originStationId, destinationStationId, distanceKm: km },
        });
      } else {
        await prisma.route.update({
          where: { id: route.id },
          data: { distanceKm: km },
        });
      }
      routes.push({ id: route.id, minutes, price });
    }
  }
  console.log("Routes ready:", routes.length);

  // 3. Curse: ștergem cele fără rezervări, le păstrăm pe cele cu rezervări
  await prisma.trip.deleteMany({ where: { bookings: { none: {} } } });

  const kept = await prisma.trip.findMany({
    select: { routeId: true, departureTime: true },
  });
  const existing = new Set(
    kept.map((t) => `${t.routeId}|${t.departureTime.toISOString()}`)
  );

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const trips = [];
  for (const route of routes) {
    for (let d = 0; d < DAYS; d++) {
      for (const time of departureTimes(route.minutes)) {
        const [h, m] = time.split(":").map(Number);
        const departure = new Date(today);
        departure.setUTCDate(departure.getUTCDate() + d);
        departure.setUTCHours(h, m, 0, 0);

        // Nu dublăm o cursă care are deja rezervări
        if (existing.has(`${route.id}|${departure.toISOString()}`)) continue;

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
    process.stdout.write(
      `\rTrips created: ${Math.min(i + 1000, trips.length)} / ${trips.length}`
    );
  }
  console.log("\nDone.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
