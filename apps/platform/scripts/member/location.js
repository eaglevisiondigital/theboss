/* global document, navigator, sessionStorage */
// The device position is used in this page only. No position is stored or sent.
const places = document.querySelector("#places");
const button = document.querySelector("#locate");
const statusLine = document.querySelector("#distance-status");

function miles(origin, place) {
  const radians = Math.PI / 180;
  const lat = Number(place.dataset.lat);
  const lon = Number(place.dataset.lon);
  const a = Math.sin((lat - origin.latitude) * radians / 2) ** 2 +
    Math.cos(origin.latitude * radians) * Math.cos(lat * radians) *
    Math.sin((lon - origin.longitude) * radians / 2) ** 2;
  return 2 * 3958.7613 * Math.asin(Math.sqrt(Math.min(1, a)));
}

function unavailable() {
  for (const distance of places.querySelectorAll("[data-distance]")) distance.textContent = "";
  statusLine.textContent = "Distance unavailable. Check your location settings or choose an address below.";
  button.disabled = false;
}

function locate() {
  if (button.disabled) return;
  button.disabled = true;
  statusLine.textContent = "Finding nearby locations…";
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    const ranked = Array.from(places.children, place => ({ place, distance: miles(coords, place) }));
    ranked.sort((a, b) => a.distance - b.distance);
    for (const { place, distance } of ranked) {
      place.querySelector("[data-distance]").textContent = distance.toFixed(1) + " mi";
      places.append(place);
    }
    statusLine.textContent = "Nearest first · Straight-line distance from your current location.";
    button.textContent = "Update distance";
    button.disabled = false;
  }, unavailable, { timeout: 10000 });
}

if (navigator.geolocation) {
  button.hidden = false;
  button.addEventListener("click", locate);
  // Do not trigger a new permission prompt until the member requests location.
  navigator.permissions?.query({ name: "geolocation" }).then(permission => {
    if (permission.state === "granted") locate();
  }).catch(() => {});
} else unavailable();

// The loopback wallet uses static markup. Mirror the offer card's tab-only
// map choice without storing the member's position or any store details.
function showDirections(app) {
  for (const details of places.querySelectorAll(".bucks-actions details")) {
    const target = details.querySelector('a[data-map="' + app + '"]');
    if (!target) continue;
    const link = target.cloneNode(false);
    link.removeAttribute("data-map");
    link.dataset.directions = "";
    link.textContent = "Directions";
    details.parentNode.querySelector("[data-directions]")?.remove();
    details.before(link);
    details.querySelector("summary").textContent = "Change maps app";
    details.open = false;
  }
}

for (const link of places.querySelectorAll("a[data-map]")) {
  link.addEventListener("click", () => {
    try { sessionStorage.setItem("boss-map-app", link.dataset.map); } catch { /* Storage is optional. */ }
    showDirections(link.dataset.map);
  });
}
try {
  const app = sessionStorage.getItem("boss-map-app");
  if (app === "apple" || app === "google") showDirections(app);
} catch { /* Keep the two direct links. */ }
