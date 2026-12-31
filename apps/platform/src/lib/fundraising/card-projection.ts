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

export function projectCardSales(input: string) {
  const cards = Number(input);
  if (!/^\d+$/.test(input) || cards > MAX_CARDS) return null;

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
export function agreementProfit(input: string, method: string, higherMinimums: string[]) {
  const sales = projectCardSales(input);
  if (!sales || !["progressive", "retroactive"].includes(method) ||
      higherMinimums.length !== CARD_TIERS.length - 1) return null;
  const starts = [1, ...higherMinimums.map(value => projectCardSales(value)?.cards ?? 0)];
  if (starts.some((minimum, i) => i > 0 && minimum <= starts[i - 1])) return null;

  let profit = 0;
  for (const [index, { perCard }] of CARD_TIERS.entries()) {
    if (sales.cards < starts[index]) break;
    const last = Math.min(sales.cards, (starts[index + 1] ?? sales.cards + 1) - 1);
    profit = method === "retroactive" ? sales.cards * perCard :
      profit + (last - starts[index] + 1) * perCard;
  }
  return profit;
}
