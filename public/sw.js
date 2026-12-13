// public/sw.js — The Grid PWA Service Worker & Background Web Push Handler
const CACHE_NAME = "the-grid-shell-v3";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Network-first fetch handler so Android & iOS recognize the app as an installable standalone PWA
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/socket.io/")
  ) {
    return;
  }
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

// Background Web Push listener — wakes up iOS (16.4+ Home Screen App) & Android when app is closed/backgrounded.
// Suppresses redundant OS banner when an app window is already visibly focused (in-app toast/chime handles it).
self.addEventListener("push", (event) => {
  let payload = {
    title: "The Grid — Console Alert",
    body: "New floor activity or session update.",
    url: "/",
    tag: "grid-push",
    icon: "/logo.png",
    badge: "/logo.png",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: payload.icon || "/logo.png",
    badge: payload.badge || "/logo.png",
    tag: payload.tag || `grid-${Date.now()}`,
    renotify: false,
    requireInteraction: payload.priority === "critical",
    vibrate: [180, 80, 180],
    data: {
      url: payload.url || "/",
    },
  };

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        const hasFocusedVisibleClient = clientList.some(
          (client) =>
            client.visibilityState === "visible" && client.focused === true
        );
        if (hasFocusedVisibleClient) {
          return;
        }
        return self.registration.showNotification(payload.title, options);
      })
  );
});

// Handle clicks on native OS / mobile notifications
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ("focus" in client) {
            client.focus();
            if (targetUrl && "navigate" in client) {
              try {
                client.navigate(targetUrl);
              } catch {
                // Fallback if navigate is restricted
              }
            }
            return;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
