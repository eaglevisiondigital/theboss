import type { ComponentProps } from "react";
import type { Context } from "../../lib/back-office/model";

export function PageText({ value }: { value: string }) {
  return value.split(/(\$)(?=\d)/).map((part, i) =>
    part === "$" ? <sup className="fr-dollar" key={i}>$</sup> : part);
}

export function Money({ cents }: { cents: number }) {
  return <span className="money"><sup>$</sup>{(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>;
}

export function Form({ctx, children, ...props}: ComponentProps<"form"> & {ctx: Context}) {
  return <form {...props} method="post" action={href(ctx)}>
    <input type="hidden" name="csrf" value={ctx.csrf}/>
    <input type="hidden" name="revision" value={ctx.state.revision}/>
    {children}
  </form>;
}

export function href(ctx: Context, page = ctx.page) {
  const params = new URLSearchParams({ page });
  if (ctx.campaign.id) params.set("campaign", ctx.campaign.id);
  if (ctx.teamId) params.set("team", ctx.teamId);
  return "/?" + params;
}
