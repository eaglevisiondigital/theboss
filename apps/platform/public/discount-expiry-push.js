/* global self, clients */
self.addEventListener("push", event => {
  event.waitUntil(self.registration.showNotification("Boss Bucks Discounts", {
    body: "A Discounts membership is expiring soon. Open your Discounts account for details.",
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/app/boss-bucks/discounts?surface=account"));
});
