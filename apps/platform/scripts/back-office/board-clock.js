/* global document, performance, setInterval, clearInterval */
// Informational only. The database checks expiry on every operation.
const timer = document.querySelector("[data-expiry]");
if (timer) {
  const remaining = Date.parse(timer.dataset.expiry) - Number(timer.dataset.now);
  const started = performance.now();
  const interval = setInterval(tick, 500);
  function tick() {
    const seconds = Math.ceil((remaining - (performance.now() - started)) / 1000);
    if (seconds <= 0) {
      clearInterval(interval);
      timer.textContent = "Hold ended. Refresh the board.";
    } else {
      timer.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + " left";
    }
  }
  tick();
}
