import type { Adapter } from "./app";
import type { Accounts } from "./accounts";
import type { Db } from "../../src/lib/trials/database";
import { personId } from "../../src/lib/trials/identity";
import { createElement } from "react";
import { TrialAdmin, TrialMember } from "../../src/components/back-office/trials";
import { directory } from "../../src/lib/back-office/fixtures";
import type { PortalAccess } from "../../src/lib/portal/access";
import { addCampaign, campaigns, cancel, choices, donate, member, members, preferences, signup }
  from "../../src/lib/trials/lifecycle";
import { addDeal, addLocation, alerts, deals, locations, nearbyDeals } from "../../src/lib/trials/alerts";
import type { Campaign } from "../../src/lib/trials/types";

export function trialPath(path: string) {
  return /^\/trial\/([a-z0-9-]{1,64})$/.exec(path)?.[1];
}

export function canUseTrials(actor: PortalAccess) {
  return !actor.minor && directory.people.some(row => row.id === actor.personId && !row.tags.includes("merchant"));
}

export async function landing(db: Db, id: string) {
  return (await db.query<Campaign & { version: string }>(
    "select id, city, days, xmin::text as version from boss_private.trial_campaigns where id = $1", [id])).rows[0];
}

const base = ["action", "csrf", "trialRevision"];
const consent = ["emailAlerts", "textAlerts"];
const point = ["latitude", "longitude"];
const personal = new Map([
  ["trial-signup", ["campaignId", "firstName", "lastName", "email", "mobile", "zip", "address", "choiceId", ...consent]],
  ["trial-preferences", consent],
  ["trial-cancel", []],
]);
const staff = new Map([
  ["trial-donation", ["reference", "person", "amount"]],
  ["trial-deal", ["id", "title", "code", ...point]],
  ["trial-location", ["address", "zip", ...point]],
  ["trial-campaign", ["id", "city", "days"]],
]);

async function update(db: Db, form: FormData, person: string, now: string) {
  function field(key: string) {
    const value = form.get(key);
    if (typeof value !== "string") throw Error("Fill in all required fields.");
    return value.trim();
  }
  function coordinates() {
    function decimal(key: string) {
      const value = field(key);
      if (!/^-?\d+(?:\.\d+)?$/.test(value)) throw Error("Enter valid coordinates.");
      return Number(value);
    }
    return { latitude: decimal("latitude"), longitude: decimal("longitude") };
  }
  function optIn(key: string) {
    if (!form.has(key)) return false;
    if (field(key) !== "on") throw Error("Check the alert preferences.");
    return true;
  }
  const address = form.has("address") ? field("address") || null : null;
  switch (field("action")) {
    case "trial-signup":
      return signup(db, person, {
        firstName: field("firstName"), lastName: field("lastName"), campaignId: field("campaignId"),
        email: field("email"), mobile: field("mobile"), zip: field("zip"), address, choiceId: field("choiceId"),
        emailAlerts: optIn("emailAlerts"), textAlerts: optIn("textAlerts"),
      }, now);
    case "trial-preferences": return preferences(db, person, optIn("emailAlerts"), optIn("textAlerts"), now);
    case "trial-cancel": return cancel(db, person, now);
    case "trial-campaign": {
      const days = field("days");
      if (!/^(30|60|90)$/.test(days)) throw Error("Choose a valid trial length.");
      return addCampaign(db, { id: field("id"), city: field("city"), days: Number(days) as Campaign["days"] });
    }
    case "trial-deal": return addDeal(db, { id: field("id"), title: field("title"), code: field("code"), ...coordinates() }, now);
    case "trial-location": return addLocation(db, { zip: field("zip"), address, ...coordinates() });
    case "trial-donation": {
      const recipient = await member(db, field("person"), now);
      if (!recipient) throw Error("Check the member account.");
      const amount = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(field("amount"));
      if (!amount) throw Error("Use dollars and up to two decimal places.");
      const cents = Number(amount[1]) * 100 + Number((amount[2] ?? "").padEnd(2, "0"));
      return donate(db, { person: recipient.person, choiceId: recipient.choiceId, cents, reference: field("reference") }, now);
    }
    default: throw Error("Unknown request.");
  }
}

export async function trialScreen(engine: Accounts, actor: PortalAccess, person: string, csrf: string,
  campaignId: string | undefined, form: FormData | null, isAdminPath: boolean, review?: Adapter["member"], spanish = false,
  now = new Date().toISOString()) {
  const admin = form ? staff.has(String(form.get("action"))) : isAdminPath;
  if (!canUseTrials(actor) || (admin && !actor.staff.some(s => s.role === "platform-admin"))) {
    return { status: 403 } as const;
  }
  let error: string | undefined;
  // Manually posted TEST notices have no merchant ledger. Only the
  // standalone review can request their code. Never issue a wallet use here.
  const reveal = form?.get("action") === "trial-redeem";
  if (form && reveal && (review || form.getAll("dealId").length !== 1 ||
      [...form.keys()].some(key => !base.includes(key) && key !== "dealId"))) {
    return { status: 403 } as const;
  }
  if (form && !reveal) {
    const action = String(form.get("action"));
    const keys = (admin ? staff : personal).get(action);
    if (!keys || [...form.keys()].some(k => !base.includes(k) && !keys.includes(k)) ||
        (action === "trial-signup" && (!campaignId || form.get("campaignId") !== campaignId))) {
      return { status: 403 } as const;
    }
    try {
      const accepted = await engine.transaction(async db => {
        // Serialize consent changes, disablement, discounts and TEST donations.
        const revision = form.get("trialRevision");
        if (review && action === "trial-signup") {
          // Bind the displayed offer to its row version. Another person's signup
          // must not invalidate all the city forms that are already open.
          const { rows } = await db.query(`select 1 from boss_private.trial_campaigns
            where id = $1 and xmin::text = $2 for share`, [campaignId, revision]);
          if (!rows.length) return false;
          await db.exec("update boss_private.portal_version set revision = revision + 1");
        } else {
          const { rows } = await db.query(`update boss_private.portal_version set revision = revision + 1
            where revision::text = $1 returning revision`, [revision]);
          if (!rows.length) return false;
        }
        await update(db, form, person, now);
        if (review && action === "trial-signup") await review.onSignup(db, person, now);
        return true;
      });
      if (!accepted) return { status: 409 } as const;
      return { status: 303, location: admin ? "/trial-admin" : "/" } as const;
    } catch (cause) {
      error = cause instanceof Error && cause.constructor === Error && !("code" in cause)
        ? cause.message : "Check the details and try again.";
    }
  }

  return engine.transaction(async db => {
    const { rows } = await db.query<{ revision: number }>("select revision from boss_private.portal_version");
    const common = { csrf, trialRevision: rows[0].revision, error, name: actor.name };
    const status = error ? 422 : 200;
    if (admin) return { status, view: createElement(TrialAdmin, {
      ...common, campaigns: await campaigns(db), locations: await locations(db), deals: await deals(db),
      members: (await members(db, now)).map(({ person, city, campaignId, days, choiceId, choiceName, status }) =>
        ({ person, city, campaignId, days, choiceId, choiceName, status,
          account: directory.people.find(row => personId(row.id) === person)?.id ?? person })),
    }) } as const;

    const record = await member(db, person, now);
    const offers = record && !review ? await nearbyDeals(db, record) : [];
    const selected = reveal ? offers.find(deal => deal.id === form?.get("dealId")) : undefined;
    if (reveal && (!selected?.code || record?.status !== "premium")) return { status: 403 } as const;
    if (reveal && form?.get("trialRevision") !== String(common.trialRevision)) return { status: 409 } as const;
    const campaign = !record && campaignId ? await landing(db, campaignId) : null;
    if (campaign === undefined) return { status: 404 } as const;
    const inbox = record ? await alerts(db, person) : [];
    const coupons = review && (record?.status === "trial" || record?.status === "premium")
      ? await review.alertCoupons(db, person, now, inbox.map(row => row.dealId)) : undefined;
    return { status, view: createElement(TrialMember, {
      ...common, member: record, campaign, choices, wallet: !!review, spanish,
      trialRevision: review && campaign ? Number(campaign.version) : common.trialRevision,
      locations: campaign ? await locations(db) : [], alerts: inbox, coupons,
      deals: offers.map(deal => deal === selected ? deal : { ...deal, code: "" }),
    }) } as const;
  });
}
