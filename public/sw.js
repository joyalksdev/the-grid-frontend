// public/sw.js — The Grid PWA Service Worker & Background Web Push Handler
const CACHE_NAME = "the-grid-shell-v5";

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
    url.pathname.startsWith("/socket.io/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/manifest.json" ||
    url.pathname === "/apple-touch-icon.png"
  ) {
    return;
  }
  if (event.request.mode === "navigate" || url.pathname === "/index.html") {
    event.respondWith(
      fetch(event.request, { cache: "no-store" }).catch(() =>
        caches.match(event.request)
      )
    );
    return;
  }

  // Never serve cached HTML fallback for JS/CSS assets (prevents Safari text/html MIME crash on stale hashes)
  if (url.pathname.startsWith("/assets/")) {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

function toSafeNotificationIcon(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "/logo.png";
  // Android NotificationManager does not support SVG or inline SVG data URIs
  if (/\.svg(\?|$)/i.test(rawUrl) || rawUrl.startsWith("data:image/svg")) {
    return "/logo.png";
  }
  return rawUrl;
}

// Background Web Push listener — ALWAYS calls showNotification() to comply with Android/iOS userVisibleOnly: true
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

  const safeIcon = toSafeNotificationIcon(payload.icon);
  const safeBadge = toSafeNotificationIcon(payload.badge);

  const options = {
    body: payload.body,
    icon: safeIcon,
    badge: safeBadge,
    tag: payload.tag || `grid-${Date.now()}`,
    renotify: true,
    requireInteraction: payload.priority === "critical",
    vibrate: [180, 80, 180],
    data: {
      url: payload.url || "/",
    },
  };

  event.waitUntil(
    self.registration
      .showNotification(payload.title, options)
      .catch(() =>
        self.registration.showNotification(payload.title, {
          ...options,
          icon: "/logo.png",
          badge: "/logo.png",
        })
      )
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
