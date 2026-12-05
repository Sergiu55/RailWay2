// Business = Economy + 35%. Prețurile se calculează doar aici.
const CLASS_FACTORS = {
  economy: { name: "Economy", factor: 1 },
  business: { name: "Business", factor: 1.35 },
};

const round = (n) => Math.round(n * 100) / 100;

module.exports = { CLASS_FACTORS, round };
