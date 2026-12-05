"use client";

import { useState } from "react";

const scope = "/app/boss-bucks/discounts/";

export function ExpiryPushDevice({ publicKey, onChange }: {
  publicKey: string;
  onChange: (value: unknown) => Promise<boolean>;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function update(enable: boolean) {
    setPending(true);
    setMessage("");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        throw new Error("This browser does not support push notifications.");
      }
      if (enable && await Notification.requestPermission() !== "granted") {
        throw new Error("Allow notifications in your browser settings.");
      }
      const registration = enable
        ? await navigator.serviceWorker.register("/discount-expiry-push.js", { scope })
        : await navigator.serviceWorker.getRegistration(scope);
      if (!registration || registration.scope !== new URL(scope, window.location.origin).href) {
        setMessage("This browser has no Discounts expiry push subscription.");
        return;
      }
      for (let attempt = 0; attempt < 40 && registration.active?.state !== "activated"; attempt++) {
        await new Promise(resolve => window.setTimeout(resolve, 100));
      }
      if (registration.active?.state !== "activated") throw new Error("Push setup is taking longer than expected.");

      let subscription = await registration.pushManager.getSubscription();
      if (enable && !subscription) {
        const key = Uint8Array.from(atob(publicKey.replace(/-/g, "+").replace(/_/g, "/") + "="), char => char.charCodeAt(0));
        subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      }
      if (!subscription) {
        setMessage("This browser has no Discounts expiry push subscription.");
        return;
      }
      const keys = subscription.toJSON().keys;
      const saved = await onChange(enable ? {
        operation: "subscribe", endpoint: subscription.endpoint, publicKey: keys?.p256dh, authSecret: keys?.auth,
      } : { operation: "remove", endpoint: subscription.endpoint });
      if (!saved) throw new Error("This browser's Discounts push setting could not be saved.");
      if (!enable) await subscription.unsubscribe();
      setMessage(enable ? "Expiry reminders are enabled in this browser." : "Expiry reminders were removed from this browser.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "This browser's Discounts push setting could not be saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="discount-form">
      <button type="button" className="button button-outline" disabled={pending} onClick={() => update(true)}>
        Enable reminders in this browser
      </button>
      <button type="button" className="button button-outline" disabled={pending} onClick={() => update(false)}>
        Remove reminders from this browser
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
