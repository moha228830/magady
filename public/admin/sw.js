// New-order alerts for the dashboard. The message holds the order number only.
self.addEventListener("push", (event) => {
  const { number } = event.data.json();
  event.waitUntil(
    self.registration.showNotification("طلب جديد في vetShop", {
      body: `رقم الطلب ${number}`,
      tag: number,
      dir: "rtl",
      lang: "ar",
      data: `${self.registration.scope}orders/${encodeURIComponent(number)}`,
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data));
});
