import type { Service, Actor, Scope } from "./review.mjs";
export function certifiedExport(service: Service, actor: Actor, scope: Scope,
  query?: URLSearchParams): { body: string; headers: Record<string, string> };
