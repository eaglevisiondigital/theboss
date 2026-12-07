export type MerchantRedemptionMethod =
  | { kind: "honor" }
  | { kind: "text" | "numeric" | "mixed"; code: string };

export function validMerchantRedemptionMethod(value: unknown): value is MerchantRedemptionMethod {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;

  const method = value as Record<string, unknown>;
  const { kind, code } = method;
  if (Object.keys(method).some(key => key !== "kind" && key !== "code")) return false;
  if (kind === "honor") return !Object.hasOwn(method, "code");
  if (typeof code !== "string" || code.length < 1 || code.length > 32) return false;

  switch (kind) {
    case "text":
      return !/[^A-Za-z]/.test(code);
    case "numeric":
      return !/[^0-9]/.test(code);
    case "mixed":
      return !/[^A-Za-z0-9]/.test(code) && /[A-Za-z]/.test(code) && /[0-9]/.test(code);
    default:
      return false;
  }
}
