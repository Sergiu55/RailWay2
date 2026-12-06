const { execSync } = require("child_process");
const prisma = require("../lib/prisma");

async function main() {
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 86400000);
  let upcoming;

  try {
    upcoming = await prisma.trip.count({
      where: { departureTime: { gt: now, lte: nextWeek } },
    });
  } finally {
    await prisma.$disconnect();
  }

  if (upcoming === 0) {
    console.log("No upcoming trips found. Running seed...");
    execSync("npx tsx prisma/seed.js", { stdio: "inherit" });
  } else {
    console.log(`Found ${upcoming} upcoming trips. Skipping seed.`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
