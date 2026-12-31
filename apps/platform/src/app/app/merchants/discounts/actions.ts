"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getServerEnvironment } from "@/lib/env/server";
import { isRecord, uuid } from "@/lib/communications/input";
import { basePath, type IssueState, type Confirmation } from "@/lib/merchant-discounts/contracts";
import { consentCommand } from "@/lib/merchant-discounts/consent";
import { consentRequest, discountRequest } from "@/lib/merchant-discounts/data";
import { parseDiscountForm } from "@/lib/merchant-discounts/input";
import { failure, issueReceipt, notices } from "@/lib/merchant-discounts/responses";

async function sameOrigin() {
  const h = await headers();
  const origin = getServerEnvironment().platformOrigin;
  return !!origin && h.get("origin") === origin && h.get("host") === new URL(origin).host
    && (!h.has("sec-fetch-site") || h.get("sec-fetch-site") === "same-origin");
}

export async function save(form: FormData) {
  if (!await sameOrigin()) redirect(basePath + "?status=restricted");
  const command = await parseDiscountForm(form);
  const intake = form.get("action") === "intake";
  const path = basePath + (intake ? "/intake" : "");
  if (!command || command.action === "redeem") {
    const selected = form.get("merchant_id");
    redirect(path + "?status=invalid" + (!intake && uuid(selected) ? "&merchant_id=" + selected : ""));
  }
  const { data, error } = await discountRequest(command);
  const saved = !error && isRecord(data) && uuid(intake ? data.intake_id : data.merchant_id);
  const status = !saved ? failure(error) : intake ? "pending" : command.action === "push.save" ? "draft" : "saved";
  const merchant = saved && isRecord(data) ? data.merchant_id : command.merchant_id;
  const query = new URLSearchParams({ status });
  if (intake && saved && isRecord(data) && uuid(data.intake_id)) query.set("receipt", data.intake_id);
  if (!intake && uuid(merchant)) query.set("merchant_id", merchant);
  const generated = saved && isRecord(data) && command.action === "deal.save" && uuid(data.deal_id);
  if (generated) query.set("preview", String(data.deal_id));
  redirect(path + "?" + query + (generated ? "#cards" : ""));
}

export async function confirm(_state: Confirmation, form: FormData): Promise<Confirmation> {
  if (!await sameOrigin()) return { error: notices.restricted };
  const command = await parseDiscountForm(form);
  if (command?.action !== "redeem") return { error: "Check the 12 characters and try again." };
  const { data, error } = await discountRequest(command);
  if (!error && isRecord(data) && uuid(data.redemption_id) && typeof data.description === "string") {
    return { redemption_id: data.redemption_id, description: typeof data.variant === "string" ? data.variant : data.description };
  }
  return { error: error === "PT409" || error === "PT403"
    ? "This code is unavailable, expired or already confirmed. Check the location."
    : "Confirmation unavailable. Retry the same code here." };
}

export async function issue(_state: IssueState, form: FormData): Promise<IssueState> {
  if (!await sameOrigin()) return { error: notices.restricted };
  const command = await parseDiscountForm(form, true);
  if (!command) return { error: "Refresh the offer before redeeming." };
  const { data, error } = await discountRequest(command);
  const receipt = !error && issueReceipt(data);
  if (receipt) {
    // Other locations on the page share this deal's allowance. The current
    // receipt stays mounted because exhausted cards remain in the feed.
    refresh();
    return receipt;
  }
  if (error === "PT409") return { error: "Offer changed, expired or out of uses. Check your remaining uses." };
  if (error === "PT403") return { error: "A current membership for this area is required." };
  return { error: "We could not confirm this use. Try again here to check the same request." };
}

export async function decideConsent(fields: FormData) {
  const path = basePath + "/intake";
  if (!await sameOrigin()) redirect(path + "?status=restricted");
  const command = consentCommand(fields);
  if (!command) redirect(path + "?status=conflict");
  const { data, error } = await consentRequest(command);
  if (error || !isRecord(data) || !uuid(data.event)) redirect(path + "?status=" + failure(error));
  redirect(path + "#consent-" + command.intake);
}
