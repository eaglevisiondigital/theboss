// Whole USD, from 20261129142248_fundraiser_card_economics.sql.
// Each campaign agreement supplies the remaining minimums and the tier method.
export const CARD_PRICE = 25;
export const CARD_TIERS = [
  { minimumCards: 1, perCard: 10 },
  { minimumCards: null, perCard: 12 },
  { minimumCards: null, perCard: 14 },
  { minimumCards: null, perCard: 16 },
  { minimumCards: null, perCard: 18 },
] as const;

export const MAX_CARDS = Math.floor(Number.MAX_SAFE_INTEGER / CARD_PRICE);

function cardCount(input: string) {
  const cards = Number(input);
  return /^\d+$/.test(input) && cards <= MAX_CARDS ? cards : null;
}

export function projectCardSales(input: string) {
  const cards = cardCount(input);
  if (cards === null) return null;

  return {
    cards,
    sales: cards * CARD_PRICE,
    // Compare each rate across all cards without inferring which tier applies.
    comparisons: CARD_TIERS.map(({ perCard }) => ({
      perCard,
      profit: cards * perCard,
    })),
  };
}

// Mirrors fundraising_card_team_proceeds. No thresholds are inferred.
export function agreementProfit(input: string, method: string, higherMinimums: readonly string[]) {
  const cards = cardCount(input);
  if (cards === null || (method !== "progressive" && method !== "retroactive") ||
      higherMinimums.length !== CARD_TIERS.length - 1) return null;

  const starts: number[] = [CARD_TIERS[0].minimumCards];
  for (const value of higherMinimums) {
    const minimum = cardCount(value);
    if (minimum === null || minimum <= starts[starts.length - 1]) return null;
    starts.push(minimum);
  }

  let profit = 0;
  for (const [index, { perCard }] of CARD_TIERS.entries()) {
    if (cards < starts[index]) break;
    const last = Math.min(cards, (starts[index + 1] ?? cards + 1) - 1);
    profit = method === "retroactive"
      ? cards * perCard
      : profit + (last - starts[index] + 1) * perCard;
  }
  return profit;
}
