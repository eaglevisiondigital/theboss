/* global self, clients */
self.addEventListener("push", event => {
  event.waitUntil(self.registration.showNotification("BOSS Engage", {
    body: "A team event was rescheduled or canceled. Open BOSS to see the update.",
    tag: "boss-engage-schedule",
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/app/notifications"));
});
