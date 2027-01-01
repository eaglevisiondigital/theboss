"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import type { ConfirmAction, Confirmation, Deal, IssueAction, IssueState } from "@/lib/merchant-discounts/contracts";
import { copy } from "../../member/format";
import { ScanSymbol } from "./symbols";
import styles from "./cards.module.css";

type Limits = Pick<Deal, "daily_limit" | "total_limit" | "usage_limit" | "usage_timezone">;
type Remaining = Pick<IssueState, "remaining_today" | "remaining_total" | "remaining_global">;
type Props = {
  action: IssueAction;
  dealId: string;
  version: number;
  locationId: string;
  requestId: string;
  limits: Limits;
  remaining: Remaining;
};

function exhausted({ remaining_global, remaining_total, remaining_today }: Remaining) {
  if (remaining_global === 0) return "This offer is out of uses.";
  if (remaining_total === 0) return "You have no uses left for this offer.";
  if (remaining_today === 0) return "You have no uses left today.";
}

export function Uses({ limits, remaining }: { limits: Limits; remaining: Remaining }) {
  const message = exhausted(remaining);
  const lines = [
    ["Today", limits.daily_limit, remaining.remaining_today],
    ["Your total", limits.total_limit, remaining.remaining_total],
    ["All members", limits.usage_limit, remaining.remaining_global],
  ] as const;
  return (
    <div className={styles.uses}>
      {lines.map(([label, limit, left]) => limit != null && (
        <div key={label}>
          <span>{label}</span>
          <strong>{left == null ? `Limit ${limit}` : `${left.toLocaleString("en-US")} of ${limit.toLocaleString("en-US")} left`}</strong>
        </div>
      ))}
      {limits.daily_limit != null && limits.usage_timezone && <small>Daily reset at midnight in {limits.usage_timezone}.</small>}
      {message && <strong>{message}</strong>}
    </div>
  );
}

export function MemberRedemption(props: Props) {
  // A server action can refresh the surrounding card while it returns the
  // receipt. Keep this attempt mounted across renders of the same revision.
  const [initialId] = useState(props.requestId);
  const [last, setLast] = useState<{ id: string; remaining: Remaining; expired: boolean; pageId: string }>();
  // Drop the spent token on close or expiry. Only a new explicit tap on
  // Redeem can submit a new request. Errors keep the existing request ID.
  const finish = useCallback(({ remaining_today, remaining_total, remaining_global }: Remaining, expired: boolean) => {
    setLast({ id: crypto.randomUUID(), pageId: props.requestId, remaining: { remaining_today, remaining_total, remaining_global }, expired });
  }, [props.requestId]);
  const id = last?.id ?? initialId;
  return <Attempt key={id} {...props} requestId={id} remaining={last?.pageId === props.requestId ? last.remaining : props.remaining}
    expired={last?.expired} finish={finish} />;
}

export function Receipt({ receipt, limits, done }: {
  receipt: IssueState;
  limits: Limits;
  done: () => void;
}) {
  const { token, expires_at, redemption_method, instructions } = receipt;
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const hide = () => setHidden(true);
    window.addEventListener("pagehide", hide);
    return () => window.removeEventListener("pagehide", hide);
  }, []);

  if (!token || !expires_at || !redemption_method) return null;
  const scan = redemption_method === "barcode" || redemption_method === "qr";
  return (
    <div className={styles.ticket}>
      <strong role="status">Redeemed in TEST. One use recorded.</strong>
      <Uses limits={limits} remaining={receipt} />
      {!hidden && <>
        <strong>{redemption_method === "app" ? "Show this screen at the counter" :
          scan ? "Hold this up to the scanner" : "Give this code to the cashier"}</strong>
        {instructions && <p>{copy(instructions)}</p>}
        {scan && <ScanSymbol code={token} format={redemption_method} />}
        <code>{token}</code>
        <p>Ask the cashier to confirm by <time dateTime={expires_at}>
          {new Date(expires_at).toLocaleTimeString("en-US", { timeZoneName: "short" })}
        </time>. Confirmation does not count another use.</p>
      </>}
      <button type="button" onClick={() => setHidden(!hidden)}>{hidden ? "Show this redemption" : "Hide"}</button>
      <button type="button" onClick={done}>Done with this redemption</button>
    </div>
  );
}

function Attempt({ action, dealId, version, locationId, requestId, limits, remaining, expired, finish }: Props & {
  expired?: boolean;
  finish: (remaining: Remaining, expired: boolean) => void;
}) {
  const [receipt, submit, pending] = useActionState<IssueState, FormData>(action, {});

  useEffect(() => {
    if (!receipt.token || !receipt.expires_at) return;
    const timer = window.setTimeout(() => finish(receipt, true), Math.max(0, Date.parse(receipt.expires_at) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [receipt, finish]);

  if (receipt.token) {
    return <Receipt receipt={receipt} limits={limits} done={() => finish(receipt, false)} />;
  }

  return (
    <div className={styles.issue}>
      <Uses limits={limits} remaining={remaining} />
      {expired !== undefined && <p role="status">
        {expired ? "The confirmation code expired." : "Redemption closed."} Your use was recorded.
      </p>}
      {!exhausted(remaining) && <form action={submit} className={styles.issue}>
        <input type="hidden" name="deal_id" value={dealId} />
        <input type="hidden" name="version" value={version} />
        <input type="hidden" name="location_id" value={locationId} />
        <input type="hidden" name="request_id" value={requestId} />
        <p>Tap Redeem at the counter. This counts one TEST use immediately.</p>
        <p role="status">{pending ? "Recording your use…" : receipt.error}</p>
        <button type="submit" disabled={pending}>{expired === undefined ? "Redeem" : "Redeem again"}</button>
      </form>}
    </div>
  );
}

export function Register({ action, locationId, firstRequest }: {
  action: ConfirmAction; locationId: string; firstRequest: string;
}) {
  const [requestId, setRequestId] = useState(firstRequest);
  const [result, submit, pending] = useActionState<Confirmation, FormData>(async (state, form) => {
    const receipt = await action(state, form);
    if (receipt.redemption_id) setRequestId(crypto.randomUUID());
    return receipt;
  }, {});
  return (
    <form action={submit} className={styles.check}>
      <input type="hidden" name="action" value="redeem" />
      <input type="hidden" name="location_id" value={locationId} />
      <input type="hidden" name="request_id" value={requestId} />
      <label>Member code
        <input name="token" required autoComplete="off" spellCheck={false} autoCapitalize="characters"
          minLength={12} maxLength={12} pattern="[0-9A-Fa-f]{12}" />
      </label>
      <p>Type the 12 characters or select the field and scan the barcode or QR code. Enter confirms the use already recorded in TEST.</p>
      <button type="submit" disabled={pending}>{pending ? "Checking…" : "Confirm recorded redemption"}</button>
      <div role="status">
        {!pending && (result.error || (result.redemption_id && <>
          <strong>Confirmed in TEST</strong>
          <p>{copy(result.description ?? "")}</p>
          <small>Receipt {result.redemption_id}</small>
        </>))}
      </div>
    </form>
  );
}
