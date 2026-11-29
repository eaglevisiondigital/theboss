export const catalog = [
  {
    slug: "boss-tee",
    name: "BOSS Tee",
    description: "A short-sleeve crewneck with BOSS text branding.",
    color: "black",
    variants: [
      { sku: "tee-black-s", label: "Black / S", priceMinor: 2000 },
      { sku: "tee-black-m", label: "Black / M", priceMinor: 2000 },
      { sku: "tee-black-l", label: "Black / L", priceMinor: 2000 },
      { sku: "tee-black-xl", label: "Black / XL", priceMinor: 2000 },
    ],
  },
  {
    slug: "boss-cap",
    name: "BOSS Cap",
    description: "An adjustable cap with BOSS text branding.",
    color: "orange",
    variants: [
      { sku: "cap-black", label: "Black / Adjustable", priceMinor: 1800 },
      { sku: "cap-orange", label: "Orange / Adjustable", priceMinor: 1800 },
    ],
  },
] as const;

export type Product = (typeof catalog)[number];

export function findProduct(slug: string) {
  return catalog.find((product) => product.slug === slug);
}

export function findCatalogVariant(sku: string) {
  for (const product of catalog) {
    const variant = product.variants.find((entry) => entry.sku === sku);
    if (variant) return { product, variant };
  }
}

export function formatPrice(priceMinor: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
    .format(priceMinor / 100);
}
