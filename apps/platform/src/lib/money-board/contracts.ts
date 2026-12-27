import { statUuid } from "../stat-intelligence/input";
export type CartState = "selection" | "reserved" | "expired" | "awaiting_payment" | "payment_pending" | "confirmed" | "failed" | "canceled";
export type CartItem = { tile_id: string; ordinal: number; amount_minor: number; available: boolean };
export type Cart = { version: 1; state: CartState; currency: string; items: CartItem[]; subtotal_minor: number; max_tiles: number; max_total_minor: number; session_expires_at: string; reservation_expires_at: string | null; payment_available: false };
export type BoardTile = { id: string; ordinal: number; amount_minor: number; state: "available" | "reserved" | "payment_pending" | "claimed"; display_name: string | null };
export type MoneyBoard = { version: 2; board_id: string; generation_id: string; title: string; goal_minor: number; start_minor: number; increment_minor: number; tile_count: number; currency: string; reservation_seconds: number; max_tiles: number; tiles: BoardTile[]; progress: { scope: "money_board"; verified_gross_minor: number; confirmed_corrections_minor: number; net_raised_minor: number; claimed_count: number; reserved_count: number; available_count: number; pending_checkout_minor: number }; payment_available: false };
export type CartCommand = { action: "open" | "read" | "recover" | "revalidate" | "add" | "remove" | "clear" | "reserve" | "cancel" | "expire" | "prepare"; request_id: string; input: Record<string, string | boolean> };
export function cartAllows(state: CartState | undefined, action: CartCommand["action"]) {
  if (action === "open" || action === "read" || action === "recover" || action === "revalidate") return true;
  if (action === "cancel" || action === "expire") return state === "reserved" || state === "awaiting_payment";
  if (action === "prepare") return state === "reserved";
  return state === "selection" || state === "expired" || state === "failed" || state === "canceled";
}

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const amount = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;
const date = (v: unknown) => typeof v === "string" && Number.isFinite(Date.parse(v));
const states: CartState[] = ["selection", "reserved", "expired", "awaiting_payment", "payment_pending", "confirmed", "failed", "canceled"];
// Never forward arbitrary RPC objects: all browser responses are reconstructed.
export function safeCart(v: unknown): Cart | null {
 if (!object(v) || v.version !== 1 || !states.includes(v.state as CartState) || typeof v.currency !== "string" || !/^[A-Z]{3}$/.test(v.currency) || !Array.isArray(v.items) || v.items.length > 1000 || !amount(v.subtotal_minor) || !amount(v.max_tiles) || v.max_tiles < 1 || v.max_tiles > 1000 || !amount(v.max_total_minor) || v.max_total_minor > 1_000_000_000 || !date(v.session_expires_at) || !(v.reservation_expires_at === null || date(v.reservation_expires_at)) || v.payment_available !== false) return null;
 const items: CartItem[] = []; const seen = new Set<string>(); const ordinals = new Set<number>(); let total = 0n;
 for (const item of v.items) { if (!object(item) || !statUuid(item.tile_id) || seen.has(item.tile_id.toLowerCase()) || !amount(item.ordinal) || ordinals.has(item.ordinal) || item.ordinal < 1 || !amount(item.amount_minor) || item.amount_minor < 1 || typeof item.available !== "boolean") return null; seen.add(item.tile_id.toLowerCase()); ordinals.add(item.ordinal); total += BigInt(item.amount_minor); items.push({ tile_id: item.tile_id, ordinal: item.ordinal, amount_minor: item.amount_minor, available: item.available }); }
 if (total !== BigInt(v.subtotal_minor) || items.length > v.max_tiles || total > BigInt(v.max_total_minor)) return null;
 return { version: 1, state: v.state as CartState, currency: v.currency, items, subtotal_minor: v.subtotal_minor, max_tiles: v.max_tiles, max_total_minor: v.max_total_minor, session_expires_at: v.session_expires_at as string, reservation_expires_at: v.reservation_expires_at as string | null, payment_available: false };
}
export function safeBoard(v: unknown): MoneyBoard | null {
 if (!object(v) || v.version !== 2 || !statUuid(v.board_id) || !statUuid(v.generation_id) || typeof v.title !== "string" || v.title.length > 120 || typeof v.currency !== "string" || !/^[A-Z]{3}$/.test(v.currency) || !Array.isArray(v.tiles) || v.tiles.length > 50 || !object(v.progress) || v.progress.scope !== "money_board" || v.payment_available !== false) return null;
 for (const key of ["goal_minor", "start_minor", "increment_minor", "tile_count", "reservation_seconds", "max_tiles"] as const) if (!amount(v[key]) || v[key] < 1) return null;
 if ((v.tile_count as number) > 2_147_483_647 || (v.reservation_seconds as number) < 480 || (v.reservation_seconds as number) > 600 || (v.max_tiles as number) > 1000) return null;
 const progress = v.progress; for (const key of ["verified_gross_minor", "confirmed_corrections_minor", "net_raised_minor", "claimed_count", "reserved_count", "available_count", "pending_checkout_minor"]) if (!amount(progress[key])) return null;
 if (BigInt(progress.verified_gross_minor as number) - BigInt(progress.confirmed_corrections_minor as number) !== BigInt(progress.net_raised_minor as number) || BigInt(progress.claimed_count as number) + BigInt(progress.reserved_count as number) + BigInt(progress.available_count as number) !== BigInt(v.tile_count as number)) return null;
 const tiles: BoardTile[] = []; const seen = new Set<string>(); const ordinals = new Set<number>();
 for (const t of v.tiles) { if (!object(t) || !statUuid(t.id) || seen.has(t.id.toLowerCase()) || !amount(t.ordinal) || ordinals.has(t.ordinal) || t.ordinal < 1 || t.ordinal > (v.tile_count as number) || !amount(t.amount_minor) || BigInt(t.amount_minor) !== BigInt(v.start_minor as number) + BigInt(t.ordinal - 1) * BigInt(v.increment_minor as number) || !["available", "reserved", "payment_pending", "claimed"].includes(t.state as string) || !(t.display_name === null || typeof t.display_name === "string" && t.display_name.length <= 100)) return null; seen.add(t.id.toLowerCase()); ordinals.add(t.ordinal); tiles.push({ id: t.id, ordinal: t.ordinal, amount_minor: t.amount_minor, state: t.state as BoardTile["state"], display_name: t.display_name as string | null }); }
 return { version: 2, board_id: v.board_id, generation_id: v.generation_id, title: v.title, goal_minor: v.goal_minor as number, start_minor: v.start_minor as number, increment_minor: v.increment_minor as number, tile_count: v.tile_count as number, currency: v.currency, reservation_seconds: v.reservation_seconds as number, max_tiles: v.max_tiles as number, tiles, progress: { scope:"money_board",verified_gross_minor:progress.verified_gross_minor as number,confirmed_corrections_minor:progress.confirmed_corrections_minor as number,net_raised_minor:progress.net_raised_minor as number,claimed_count:progress.claimed_count as number,reserved_count:progress.reserved_count as number,available_count:progress.available_count as number,pending_checkout_minor:progress.pending_checkout_minor as number }, payment_available: false };
}
export function parseCartCommand(v: unknown, path: string): CartCommand | null {
 if (!object(v) || Object.keys(v).some(k => !["action", "request_id", "input"].includes(k)) || !statUuid(v.request_id) || !object(v.input)) return null;
 const fields: Record<string, string[]> = { open: [], read: [], recover: [], revalidate: [], add: ["tile_id"], remove: ["tile_id"], clear: [], reserve: [], cancel: [], expire: [], prepare: ["display_name", "email", "mobile", "anonymous", "fee_cover", "source"] };
 if (typeof v.action !== "string" || !Object.hasOwn(fields,v.action) || Object.keys(v.input).some(k => !fields[v.action as string].includes(k))) return null;
 if (["add", "remove"].includes(v.action) && !statUuid(v.input.tile_id)) return null;
 if (v.action === "prepare") { if (typeof v.input.display_name !== "string" || !v.input.display_name.trim() || v.input.display_name.length > 100) return null; for (const [k, max] of [["email",254],["mobile",32]] as const) if (v.input[k] !== undefined && (typeof v.input[k] !== "string" || v.input[k].length > max)) return null; for (const k of ["anonymous","fee_cover"]) if (v.input[k] !== undefined && typeof v.input[k] !== "boolean") return null; if (v.input.source !== undefined && !["qr", "participant_share"].includes(v.input.source as string)) return null; }
 return { action: v.action as CartCommand["action"], request_id: v.request_id, input: { ...v.input as CartCommand["input"], path } };
}
export function rangePages(current: number, total: number) { const pages = new Set([0,total-1]); if (total <= 20) for (let n=0;n<total;n++) pages.add(n); else for(let n=Math.max(0,current-3);n<=Math.min(total-1,current+3);n++) pages.add(n); return [...pages].sort((a,b)=>a-b); }
export function exactSubtotal(items: readonly CartItem[]) { return items.reduce((sum,item)=>sum+BigInt(item.amount_minor),0n); }
