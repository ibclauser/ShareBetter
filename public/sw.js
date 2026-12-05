self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "ShareBetter", body: event.data ? event.data.text() : "" };
  }
  const title = payload.title || "ShareBetter";
  const target = payload.url || "/";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || "You have a new share",
      icon: payload.icon || "/sb-logo.jpg",
      badge: "/sb-logo.jpg",
      data: { url: target },
      tag: target,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          if (typeof client.navigate === "function") {
            return client.navigate(target).then((next) => next && next.focus());
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
      return undefined;
    }),
  );
});
