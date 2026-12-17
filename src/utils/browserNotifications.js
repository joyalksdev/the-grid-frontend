// src/utils/browserNotifications.js
import { notificationService } from "../services/notificationService";

export function isIOSDevice() {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1)
  );
}

export function isStandalonePWA() {
  if (typeof window === "undefined") return false;
  return Boolean(
    window.navigator.standalone === true ||
      window.matchMedia("(display-mode: standalone)").matches
  );
}

export function isBrowserNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) {
    // On iOS Safari tab (not yet added to Home Screen), Notification API is hidden until installed
    if (isIOSDevice() && !isStandalonePWA()) {
      return "ios_install_required";
    }
    return "unsupported";
  }
  return window.Notification.permission;
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Registers the device with the Service Worker PushManager and sends the subscription
 * to the backend so notifications arrive even when the app is completely closed.
 */
export async function syncBackgroundPushSubscription() {
  if (typeof window === "undefined") return false;
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return false;
  }
  if (
    !isBrowserNotificationSupported() ||
    window.Notification.permission !== "granted"
  ) {
    return false;
  }

  try {
    // Ensure sw.js is registered even if sync runs before window load completed
    let registration = await navigator.serviceWorker.getRegistration();
    if (!registration) {
      registration = await navigator.serviceWorker.register("/sw.js");
    }
    registration = await navigator.serviceWorker.ready;

    const publicKey = await notificationService.getPushPublicKey();
    if (!publicKey) return false;

    const applicationServerKey = urlBase64ToUint8Array(publicKey);
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      try {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
      } catch (subErr) {
        // Recover automatically if an old subscription with a different VAPID key is stuck on Android Chrome
        const staleSub = await registration.pushManager.getSubscription();
        if (staleSub) {
          await staleSub.unsubscribe().catch(() => {});
          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey,
          });
        } else {
          throw subErr;
        }
      }
    }

    const subJson = subscription.toJSON();
    await notificationService.subscribePush({
      subscription: subJson,
      platform: isIOSDevice() ? "ios_pwa" : "android_or_desktop",
      userAgent: navigator.userAgent,
    });

    return true;
  } catch (err) {
    console.warn("[WebPush] Background subscription warning:", err?.message);
    return false;
  }
}

/**
 * Unsubscribes this device from Web Push (both backend MongoDB & browser PushManager)
 * so logged-out or unauthenticated Home Screen devices never receive notifications.
 */
export async function unsubscribeBackgroundPush(notifyBackend = true) {
  if (typeof window === "undefined") return null;
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration?.pushManager) return null;

    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return null;

    const endpoint = subscription.endpoint;

    if (notifyBackend && endpoint) {
      await notificationService.unsubscribePush(endpoint).catch(() => {});
    }

    await subscription.unsubscribe().catch(() => {});
    return endpoint;
  } catch (err) {
    console.warn("[WebPush] Unsubscribe warning:", err?.message);
    return null;
  }
}

export async function requestBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) {
    if (isIOSDevice() && !isStandalonePWA()) {
      return "ios_install_required";
    }
    return "unsupported";
  }
  try {
    const result = await window.Notification.requestPermission();
    return result;
  } catch {
    return window.Notification.permission;
  }
}

export async function sendBrowserNotification(
  title,
  { body = "", tag = undefined, url = "/" } = {}
) {
  if (!isBrowserNotificationSupported()) return false;
  if (window.Notification.permission !== "granted") return false;

  const rawIcon =
    (typeof window !== "undefined" &&
      window.__GRID_BRANDING__?.logoUrl) ||
    "/logo.png";
  const cachedIcon =
    /\.svg(\?|$)/i.test(rawIcon) || rawIcon.startsWith("data:image/svg")
      ? "/logo.png"
      : rawIcon;

  const options = {
    body,
    icon: cachedIcon,
    badge: cachedIcon,
    tag,
    renotify: true,
    data: { url },
  };

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title, options);
        return true;
      }
    }

    const n = new window.Notification(title, options);
    n.onclick = () => {
      window.focus();
      if (url && window.location.pathname !== url) {
        window.location.href = url;
      }
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}
