import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemberWallet } from "../src/components/member/wallet";

type Props = ComponentProps<typeof MemberWallet>;
const recordedAt = "2026-12-29T15:00:00.000Z";
const title = "Save $5 on lunch";
const deal = {
  dealId: "offer:one", merchant: "Lake Café", location: "Downtown", title, description: "Lunch specials.",
  remaining: 1, limit: 2, period: "lifetime", canRedeem: true, dailyRemaining: 1, dailyLimit: 1,
  variant: "Downtown lunch", logo: "/merchant-images/lake.png", merchantDescription: "A family restaurant.",
  address: "10 Sample Street", city: "Austin", state: "TX", zip: "78701", phone: "+15125550123",
  latitude: 30.26, longitude: -97.74, startsAt: recordedAt, endsAt: "2027-12-29T15:00:00.000Z",
  terms: {
    title, description: "Lunch specials.", offer_type: "fixed_amount_off", amount_minor: 500,
    currency: "USD", qualification: "minimum_amount", minimum_minor: 1500, exclusions: "No drinks.", stacking: "none",
  },
};
const data: Props = {
  name: "Blair West", csrf: "session-test", requestId: "request-test",
  member: { status: "premium", choiceName: "Owls" }, deals: [deal],
  wallet: {
    earnedCents: 12000, spentCents: 2501, balanceCents: 9499, varianceCents: 0,
    entries: [
      { id: "3", kind: "redemption", label: title, cents: 0, balanceCents: 9499, recordedAt },
      { id: "2", kind: "spend", label: "Test spend", cents: -2501, balanceCents: 9499, recordedAt },
      { id: "1", kind: "earn", label: "Test credit", cents: 12000, balanceCents: 12000, recordedAt },
    ],
  },
};

function render(props: Partial<Props> = {}) {
  return renderToStaticMarkup(createElement(MemberWallet, { ...data, ...props }));
}

test("member wallet shows signed entries, running balances and approved art with accessible links", () => {
  const page = render();
  assert.match(page, /Boss Bucks Balance.*<sup>\$<\/sup>94\.99/);
  assert.match(page, /Deal redeemed.*No charge.*Test spend.*−<span class="money"><sup>\$<\/sup>25\.01.*Test credit.*\+<span class="money"><sup>\$<\/sup>120\.00/);
  assert.match(page, /Save <sup>\$<\/sup>5 on lunch/);
  assert.match(page, /\/brand\/boss-plus-approved.png/);
  assert.match(page, /\/assets\/boss-bucks-wallet-approved.png/);
  assert.match(page, /Payments are off.*You support <strong>Owls/);
  assert.match(page, /href="\/wallet#history".*href="\/membership"/);
  assert.match(page, /theboss.biz/);
  assert.doesNotMatch(page, /\u2014|\$\d|<script/);
});

test("one card for two locations, each with its own directions, call and coupon links", () => {
  const deals = [deal, { ...deal, location: "Uptown", dealId: "offer:two", variant: "Second lunch",
    address: "11 Sample Street", latitude: 30.27, phone: "+15125550124" }];
  const grid = render({ deals });
  assert.equal(grid.match(/href="\/wallet\/deal\/offer"/g)?.length, 1);
  assert.match(grid, /bucks-mark.*Lake Café.*2 locations/);
  const detail = render({ deals, revision: "offer" });
  assert.match(detail, /Valid from.*No drinks.*A family restaurant/);
  assert.match(detail, /Downtown.*10 Sample Street.*maps.apple.com.*30.26%2C-97.74.*google.com.*travelmode=driving/);
  assert.match(detail, /tel:\+15125550123.*coupon\/offer:one.*Uptown.*11 Sample Street.*tel:\+15125550124.*coupon\/offer:two/);
  assert.match(detail, /src="\/assets\/location.js"/);
  assert.doesNotMatch(grid + detail, /member-redeem|bucks-asset|Second lunch|Downtown lunch/);
  const second = render({ deals, coupon: "offer:two" });
  assert.match(second, /Uptown.*Second lunch.*11 Sample Street/);
  assert.doesNotMatch(second, /Downtown|https?:|bucks-asset/);
});

test("coupon shows terms and limits, withholding the asset and accepting no price or member identity", () => {
  const page = render({ coupon: deal.dealId });
  assert.match(page, /1 of 1 left.*1 of 2 left.*Minimum purchase.*15\.00.*No drinks.*Redeem/);
  assert.doesNotMatch(page, /bucks-asset|bucks-qr|bucks-barcode|https?:/);
  const form = [...page.matchAll(/<form .*?<\/form>/g)].find(([html]) => html.includes("member-redeem"))![0];
  assert.match(form, /action="\/" method="post"/);
  assert.deepEqual([...form.matchAll(/name="([^"]+)" value="([^"]+)"/g)].map(match => match.slice(1)), [
    ["action", "member-redeem"], ["csrf", "session-test"], ["dealId", "offer:one"], ["requestId", "request-test"],
  ]);
});

test("inactive, trial, unavailable, daily and fully exhausted coupons carry no redemption form", () => {
  const coupon = deal.dealId;
  for (const status of ["trial", "expired", "cancelled"] as const) {
    const page = render({ member: { status, choiceName: "Owls" }, coupon });
    assert.doesNotMatch(page, /member-redeem/);
    if (status !== "trial") assert.doesNotMatch(page, /Lake Café/);
  }
  for (const [props, reason] of [
    [{ remaining: 0 }, "No uses left"], [{ dailyRemaining: 0 }, "No uses left today"],
    [{ canRedeem: false }, "Deal unavailable"],
  ] as const) {
    const html = render({ deals: [{ ...deal, ...props }], coupon });
    assert.ok(html.includes(reason));
    assert.doesNotMatch(html, /member-redeem/);
  }
});

test("only a receipt shows redemption instructions and its own BOSS asset", () => {
  const receipt: NonNullable<Props["receipt"]> = {
    id: "receipt-test", merchant: "<script>example</script>", dealId: deal.dealId,
    title, redeemedAt: recordedAt, remaining: 0, replayed: true, limit: 2, dailyRemaining: 0, dailyLimit: 1,
    mode: "code", asset: "123ABC123ABC", instructions: "Show this at the counter.",
    location: deal.location, variant: deal.variant,
  };
  const page = render({ receipt });
  assert.match(page, /role="status".*Already redeemed.*&lt;script&gt;.*Show this at the counter.*123ABC123ABC.*Confirmation receipt-test.*0 of 2 left/);
  assert.doesNotMatch(page, /<script|member-redeem|http/);
  assert.match(render({ receipt: { ...receipt, mode: "barcode" } }), /bucks-barcode/);
  assert.match(render({ receipt: { ...receipt, mode: "qr" } }), /bucks-qr/);
  assert.doesNotMatch(render({ receipt: { ...receipt, mode: "show" } }), /123ABC123ABC/);
  assert.match(render({ error: "This deal is unavailable." }), /role="alert">This deal is unavailable/);
  assert.match(render({ deals: [], wallet: { ...data.wallet, entries: [] } }), /No member deals.*Your earnings/);
});

test("formatting retains every cent at the journal maximum", () => {
  const maximum = Number.MAX_SAFE_INTEGER;
  const page = render({ wallet: {
    earnedCents: maximum, balanceCents: maximum, spentCents: 0, varianceCents: 0, entries: [],
  } });
  assert.match(page, /90,071,992,547,409\.91/);
});
