import { eligibleCampaigns } from "../../lib/back-office/access";
import { pageSettings, teamSettings } from "../../lib/back-office/groups";
import type { Campaign, Context, PageSettings, Team } from "../../lib/back-office/model";
import { portalPreviewTime } from "../../lib/portal/fixtures";
import { Form, Money } from "./common";

const today = portalPreviewTime.slice(0, 10);
const month = new Date(Date.parse(today) + 30 * 86400000).toISOString().slice(0, 10);

function Settings({ value }: { value?: PageSettings }) {
  return <>
    <label>Fundraising goal in dollars<input type="number" inputMode="decimal" required name="goal" min="1"
      max="10000000" step="0.01" defaultValue={value && (value.goalCents / 100).toFixed(2)}/></label>
    <label>Page story<textarea name="story" rows={3} maxLength={1200} required defaultValue={value?.story}
      placeholder="Tell supporters how the funds will help the group."/></label>
    <label>Featured deals (optional)<textarea name="deals" rows={2} defaultValue={value?.deals.join("\n")}
      placeholder="One description per line"/></label>
    <p className="muted">Up to 12 descriptions, 120 characters each. These appear on the fundraising page only. Leave out links and contact information.</p>
  </>;
}

function Name({ label }: { label: string }) {
  return <label>{label}<input name="name" required maxLength={90} autoComplete="off"/></label>;
}

function Setup({ ctx, team }: { ctx: Context; team: Team }) {
  const settings = teamSettings(ctx.state, team);
  return <div className="panel stack group-setup">
    <div>
      <p className="eyebrow">Getting started</p>
      <h2>Create a page</h2>
      <p className="muted">Use synthetic data only. New fundraisers start paused so you can review the page and roster.</p>
    </div>
    {ctx.role === "coordinator" && <details id="create-team">
      <summary>Create a team</summary>
      <Form ctx={ctx} className="stack">
        <Name label="Team name"/>
        <Settings/>
        <button className="btn" name="action" value="team-create">Create team page</button>
      </Form>
    </details>}
    <details id="create-fundraiser">
      <summary>Create a fundraiser</summary>
      <Form ctx={ctx} className="stack">
        <Name label="Fundraiser name"/>
        <fieldset>
          <legend>Participating teams</legend>
          {ctx.teams.filter(t => t.organizationId === team.organizationId).map(t =>
            <label key={t.id} className="check"><input type="checkbox" name="teamId" value={t.id}
              defaultChecked={t.id === team.id}/>{t.name}</label>)}
        </fieldset>
        <div className="group-dates">
          <label>Start date<input type="date" required name="start" defaultValue={today}/></label>
          <label>End date<input type="date" required name="end" min={today} defaultValue={month}/></label>
        </div>
        <p className="muted">Start with the page settings for {team.name}. You can edit them here.</p>
        <Settings value={settings}/>
        <button className="btn" name="action" value="fundraiser-create">Create fundraiser</button>
      </Form>
    </details>
  </div>;
}

function TeamPage({ ctx, team }: { ctx: Context; team: Team }) {
  const settings = teamSettings(ctx.state, team);
  return <section className="panel stack group-settings">
    <div>
      <p className="eyebrow">Team page</p>
      <h2>{team.name}</h2>
    </div>
    <p>Goal <strong><Money cents={settings.goalCents}/></strong> · {settings.deals.length} featured {settings.deals.length === 1 ? "deal" : "deals"}</p>
    <a href={"/team/" + team.id} className="btn secondary">Open team page</a>
    {ctx.role === "coordinator" && <>
      <details id="edit-team">
        <summary>Edit team page</summary>
        <Form ctx={ctx} className="stack">
          <input type="hidden" name="teamId" value={team.id}/>
          <Settings value={settings}/>
          <button className="btn" name="action" value="team-edit">Save team page</button>
        </Form>
      </details>
      <details id="copy-team">
        <summary>Duplicate team</summary>
        <Form ctx={ctx} className="stack">
          <p>Copy the story, goal and featured deals to a new team. The new team starts with an empty roster and no financial history.</p>
          <input type="hidden" name="teamId" value={team.id}/>
          <Name label="New team name"/>
          <button className="btn" name="action" value="team-duplicate">Duplicate team</button>
        </Form>
      </details>
    </>}
  </section>;
}

function CampaignRow({ ctx, campaign }: { ctx: Context; campaign: Campaign }) {
  const settings = pageSettings(campaign);
  const current = campaign.status === "active" && today >= campaign.start && today <= campaign.end;
  const destinations = ctx.teams.filter(t => t.organizationId === campaign.organizationId);
  const selected = destinations.find(t => !campaign.teamIds.includes(t.id)) ?? destinations[0];
  return <article className="group-row stack" data-campaign={campaign.id}>
    <div className="group-row-title">
      <h3>{campaign.name}</h3>
      <span className="badge">{campaign.status}</span>
    </div>
    <p className="muted">{campaign.start} to {campaign.end} · {campaign.participants.length} participants · Goal <Money cents={settings.goalCents}/></p>
    <div className="actions">
      <a href={"/?page=overview&campaign=" + campaign.id + "&team=" + ctx.teamId}>Manage</a>
      <a href={"/?page=preview&campaign=" + campaign.id}>Preview</a>
      {current && <a href={"/share/" + campaign.id}>Fundraiser page</a>}
    </div>
    {campaign.status !== "ended" && <details>
      <summary>Edit fundraiser page</summary>
      <Form ctx={ctx} className="stack">
        <input type="hidden" name="campaignId" value={campaign.id}/>
        <Settings value={settings}/>
        <button className="btn" name="action" value="fundraiser-edit">Save fundraiser page</button>
      </Form>
    </details>}
    <details>
      <summary>Duplicate for a group</summary>
      <Form ctx={ctx} className="stack">
        <p>Copy dates, story, goal, deals and proposed rates. The destination team supplies the roster. A new agreement is required before payout.</p>
        <input type="hidden" name="campaignId" value={campaign.id}/>
        <label>Destination team<select name="teamId" required defaultValue={selected?.id}>
          {destinations.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select></label>
        <Name label="New fundraiser name"/>
        <button name="action" value="fundraiser-duplicate" className="btn">Duplicate fundraiser</button>
      </Form>
    </details>
  </article>;
}

export function GroupOffice({ ctx }: { ctx: Context }) {
  const team = ctx.teams.find(t => t.id === ctx.teamId);
  if (!team || (ctx.role !== "coordinator" && ctx.role !== "coach")) return null;
  const rows = eligibleCampaigns(ctx.actor, ctx.role, ctx.state.campaigns).filter(c => c.teamIds.includes(team.id));
  return <div className="group-office stack">
    <nav aria-label="Select team" className="group-tabs">{ctx.teams.map(t =>
      <a href={"/?page=groups&team=" + t.id} key={t.id} aria-current={t.id === team.id ? "page" : undefined}>{t.name}</a>
    )}</nav>
    <div className="group-columns">
      <div className="stack">
        <TeamPage ctx={ctx} team={team}/>
        <section className="panel stack">
          <h2>Fundraisers</h2>
          {rows.length === 0 && <p className="muted">Create a fundraiser or duplicate one from another team.</p>}
          {rows.map(campaign => <CampaignRow key={campaign.id} ctx={ctx} campaign={campaign}/>)}
        </section>
      </div>
      <Setup ctx={ctx} team={team}/>
    </div>
  </div>;
}
