"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

type Command = Record<string, string | number | null | string[]>;
type TeamFormProps = {
  teamId: string;
  label: string;
  build: (fields: FormData) => Command;
  children?: ReactNode;
};

function teamUrl(teamId: string, action: string) {
  return "/app/teams/" + teamId + "/engage/" + action;
}

async function mutate(teamId: string, command: Command) {
  const response = await fetch(teamUrl(teamId, "mutate"), {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(command),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.error || "The team change could not be confirmed.");
  return result as { ok: true; calendar?: string };
}

export function TeamForm({ teamId, label, build, children }: TeamFormProps) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  return <form className="engage-form" action={async fields => {
    setPending(true);
    setMessage("");
    try {
      await mutate(teamId, build(fields));
      setMessage("Saved.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "The change could not be saved."); }
    finally { setPending(false); }
  }}>
    {children}
    <div className="engage-actions"><button className="button button-small" disabled={pending}>{label}</button>
      {message && <span role="status">{message}</span>}</div>
  </form>;
}

export function CalendarSubscription({ teamId, subscribed }: { teamId: string; subscribed: boolean }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function change(remove: boolean) {
    setPending(true);
    setMessage("");
    try {
      const result = await mutate(teamId, { operation: remove ? "calendar.unsubscribe" : "calendar.subscribe" });
      setUrl(result.calendar ?? "");
      setMessage(remove ? "Subscription revoked." : "Subscription link created.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Calendar link unavailable."); }
    finally { setPending(false); }
  }
  return <div className="engage-form">
    <div className="engage-actions">
      <button className="button button-small" disabled={pending} type="button" onClick={() => change(false)}>
        {subscribed ? "Replace subscription link" : "Create subscription link"}</button>
      {subscribed && <button className="button button-outline button-small" disabled={pending} type="button" onClick={() => change(true)}>Revoke link</button>}
    </div>
    {url && <><label className="form-field"><span>Team calendar subscription URL</span>
      <input value={url} readOnly onFocus={event => event.target.select()} /></label>
      <a href={url.replace(/^https?:\/\//, "webcal://")}>Open in calendar app</a>
      <p className="coordination-hint">Paste this private link into your calendar app’s subscribe by URL option.</p></>}
    {message && <p role="status">{message}</p>}
  </div>;
}

export function PushSettings({ teamId, publicKey }: { teamId: string; publicKey: string | null }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function change(enable: boolean) {
    setPending(true);
    setMessage("");
    try {
      if (!publicKey || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        throw new Error("Push is unavailable on this browser or preview.");
      }
      if (enable && await Notification.requestPermission() !== "granted") throw new Error("Allow notifications in your browser settings.");
      const registration = enable ? await navigator.serviceWorker.register("/engage-push.js", { scope: "/" })
        : await navigator.serviceWorker.getRegistration("/");
      if (!registration) throw new Error("This browser has no push subscription.");
      const active = registration.active ? registration : await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error("Push setup is taking longer than expected.")), 4_000)),
      ]);
      let subscription = await active.pushManager.getSubscription();
      if (enable && !subscription) {
        const key = Uint8Array.from(atob(publicKey.replace(/-/g, "+").replace(/_/g, "/") + "="), character => character.charCodeAt(0));
        subscription = await active.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      }
      if (!subscription) throw new Error("This browser has no push subscription.");
      const keys = subscription.toJSON().keys;
      await mutate(teamId, enable ? {
        operation: "push.subscribe", endpoint: subscription.endpoint,
        public_key: keys?.p256dh ?? "", auth_secret: keys?.auth ?? "",
      } : { operation: "push.unsubscribe", endpoint: subscription.endpoint });
      setMessage(enable ? "Schedule push enabled in this browser." : "Schedule push disabled for this team in this browser.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Push settings could not be saved."); }
    finally { setPending(false); }
  }

  return publicKey ? <div className="engage-form">
    <div className="engage-actions">
      <button className="button button-small" disabled={pending} type="button" onClick={() => change(true)}>Enable on this device</button>
      <button className="button button-outline button-small" disabled={pending} type="button" onClick={() => change(false)}>Disable on this device</button>
    </div>
    {message && <p role="status">{message}</p>}
  </div> : <p role="status">Push delivery is unavailable on this preview.</p>;
}

export function TeamFileUpload({ teamId }: { teamId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  return <form className="engage-form" action={async fields => {
    const file = fields.get("file");
    if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024) {
      setMessage("Choose a file up to 5 MB.");
      return;
    }
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(teamUrl(teamId, "files"), {
        method: "POST", body: file,
        headers: { "Content-Type": file.type || "text/plain", "X-File-Name": encodeURIComponent(file.name), "X-Upload-Id": crypto.randomUUID() },
      });
      if (!response.ok) throw new Error((await response.json()).error || "The team file could not be posted.");
      setMessage("Posted to this team.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "The team file could not be posted."); }
    finally { setPending(false); }
  }}>
    <label className="form-field"><span>Photo or file</span><input name="file" type="file" accept=".png,.jpg,.jpeg,.pdf,.txt,.csv" required /></label>
    <div className="engage-actions"><button className="button button-small" disabled={pending}>Post to team</button>
      {message && <span role="status">{message}</span>}</div>
  </form>;
}
