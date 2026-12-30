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
