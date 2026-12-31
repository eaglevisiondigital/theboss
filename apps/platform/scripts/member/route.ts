import { randomUUID } from "node:crypto";
import { createElement } from "react";
import { MemberWallet } from "../../src/components/member/wallet";
import { uuid } from "../../src/lib/communications/input";
import { memberDeals, redeemDeal, redemption, selectedDeal } from "../../src/lib/member/deals";
import { wallet } from "../../src/lib/member/wallet";
import { member } from "../../src/lib/trials/lifecycle";
import type { Accounts } from "../back-office/accounts";
import { localMemberSession } from "./preview";

// The caller has validated the session, account and CSRF token. Only a POST
// consumes a use. All signed-in entry points share these pages and receipts.
export async function memberRoute(engine: Accounts, account: { id: string; name: string },
  csrf: string, path: string, form: FormData | null, search = "") {
  const person = account.id;
  const now = new Date().toISOString();
  let error: string | undefined;
  if (form) {
    const fields = ["csrf", "action", "dealId", "requestId"];
    const deal = form.get("dealId");
    const key = form.get("requestId");
    if (path !== "/" || form.get("action") !== "member-redeem" || form.get("csrf") !== csrf ||
        [...form.keys()].length !== fields.length || fields.some(k => form.getAll(k).length !== 1) ||
        !selectedDeal(deal) || !uuid(key)) return { status: 403 } as const;
    try {
      await engine.transaction(async db => {
        await localMemberSession(db, person);
        return redeemDeal(db, person, deal, key, now);
      });
      return { status: 303, location: "/wallet/receipt/" + key + "#receipt" } as const;
    } catch (cause) {
      const code = cause instanceof Error && "code" in cause ? cause.code : null;
      if (code === "PT403") return { status: 403 } as const;
      if (code === "PT404") return { status: 404 } as const;
      if (code !== "PT409") throw cause;
      error = "This use could not be recorded. Check the limits and your recent activity.";
    }
  }
  const route = /^\/wallet\/(deal|coupon|receipt|history)\/([^/]+)$/.exec(path);
  if (!form && path !== "/wallet" && !route) return { status: 404 } as const;
  const before = route?.[1] === "history" ? route[2] : undefined;
  if (before && !uuid(before)) return { status: 404 } as const;
  const revision = route?.[1] === "deal" ? route[2] : undefined;
  const coupon = route?.[1] === "coupon" ? route[2] : undefined;
  const request = route?.[1] === "receipt" ? route[2] : undefined;
  if ((revision && !uuid(revision)) || (coupon && !selectedDeal(coupon)) ||
      (request && !uuid(request))) return { status: 404 } as const;

  return engine.transaction(async db => {
    await localMemberSession(db, person);
    const active = await db.query("select 1 where boss_private.rails_actor_current($1)", [person]);
    if (!active.rows.length) return { status: 403 } as const;
    const record = await member(db, person, now);
    const history = await wallet(db, person, now, before);
    if (!record || !history) return { status: 403 } as const;
    const offers = await memberDeals(db, person, now, revision ?? coupon?.split(":")[0]);
    if (revision && !offers.some(o => o.dealId.startsWith(revision + ":"))) return { status: 404 } as const;
    if (coupon && !offers.some(o => o.dealId === coupon)) return { status: 404 } as const;
    const receipt = request ? await redemption(db, person, request, now) : null;
    if (request && !receipt) return { status: 404 } as const;
    return { status: error ? 409 : 200, view: createElement(MemberWallet, {
      name: account.name, member: record, csrf, wallet: history, deals: offers,
      search, before, revision, coupon, requestId: randomUUID(), receipt, error,
    }) } as const;
  });
}
