/* global document, window */
// The server and the clerk both verify expiry independently of the browser.
const proof = document.querySelector("#receipt .bucks-asset[data-expires]");
if (proof) {
  const ends = Date.parse(proof.dataset.expires);
  const hideExpired = () => {
    if (Date.now() < ends) return;
    document.querySelector("#receipt .bucks-expiry")?.remove();
    proof.textContent = "This code has expired. You can still see the use in your wallet.";
  };
  window.setTimeout(hideExpired, Math.max(0, ends - Date.now()));
  window.addEventListener("pageshow", hideExpired);
  document.addEventListener("visibilitychange", hideExpired);
}
