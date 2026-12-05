import { ExpiryPushDevice } from "./expiry-push-device";

export function DiscountExpiryReminders({ enabled, notice, onChange, pushPublicKey, onDeviceChange }: {
  enabled: boolean | null;
  notice?: "saved" | "unavailable";
  onChange: (form: FormData) => Promise<void>;
  pushPublicKey?: string;
  onDeviceChange?: (value: unknown) => Promise<boolean>;
}) {
  return (
    <section className="discount-panel" id="discount-reminders" aria-labelledby="discount-reminders-heading">
      <h2 id="discount-reminders-heading">Expiry push reminders</h2>
      <p>Set your preference for about one month before expiry and each day in the final week.</p>
      {!pushPublicKey && <p>Push delivery is currently unavailable.</p>}
      {enabled === null ? <p role="status">Your reminder preference is unavailable.</p> :
        <form action={onChange} className="discount-form">
          <input type="hidden" name="enabled" value={enabled ? "no" : "yes"} />
          <p>Preference {enabled ? "on" : "off"}</p>
          <button className="button button-outline" type="submit">
            {enabled ? "Turn off expiry reminders" : "Turn on expiry reminders"}
          </button>
        </form>}
      {enabled && pushPublicKey && onDeviceChange && <ExpiryPushDevice publicKey={pushPublicKey} onChange={onDeviceChange} />}
      {notice && <p role="status">{notice === "saved" ? "Reminder preference saved." : "Reminder preference could not be saved."}</p>}
    </section>
  );
}
