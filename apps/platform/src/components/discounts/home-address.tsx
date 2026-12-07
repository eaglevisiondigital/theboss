import type { DiscountsHomeAddress } from "@/lib/discounts/home-address";

const notices = {
  saved: "Home address saved.",
  removed: "Home address removed.",
  invalid: "Enter a street address, city, two-letter state and ZIP code.",
  unavailable: "Your home address could not be updated.",
};

export type HomeAddressNotice = keyof typeof notices;

export function DiscountHomeAddressProfile({ address, canSave, notice, onChange }: {
  address: DiscountsHomeAddress | null;
  canSave: boolean;
  notice?: HomeAddressNotice;
  onChange: (form: FormData) => Promise<void>;
}) {
  return (
    <section className="discount-panel" id="home-address" aria-labelledby="home-address-heading">
      <h2 id="home-address-heading">Home address profile</h2>
      {canSave ? <>
        <p>Save your U.S. street address for Near Me. When you choose to search from home, BOSS sends the street, city, state and ZIP code to the U.S. Census Geocoder to estimate your location.</p>
        <form action={onChange} className="discount-form">
          <input type="hidden" name="operation" value="save" />
          <label>Street address<input name="street" autoComplete="address-line1" required maxLength={160} defaultValue={address?.street} /></label>
          <label>City<input name="city" autoComplete="address-level2" required maxLength={100} defaultValue={address?.city} /></label>
          <label>State code<input name="state" autoComplete="address-level1" required minLength={2} maxLength={2} defaultValue={address?.state} /></label>
          <label>ZIP code<input name="zip" autoComplete="postal-code" required maxLength={10} defaultValue={address?.zip} /></label>
          <button type="submit" className="button button-outline">Save home address</button>
        </form>
      </> : <p>Home address search is currently unavailable.</p>}
      {address && <form action={onChange} className="discount-form">
        <input type="hidden" name="operation" value="remove" />
        <button type="submit" className="button button-outline">Remove home address</button>
      </form>}
      {notice && <p role="status">{notices[notice]}</p>}
    </section>
  );
}
