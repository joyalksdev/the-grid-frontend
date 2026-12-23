// api/manifest.js — Same-origin Vercel serverless proxy for the live dynamic PWA Web App Manifest
// Keeping /manifest.webmanifest on the exact same origin with a stable URL & "id": "/" allows
// Android Chrome WebAPK to automatically detect & update the installed Home Screen icon without reinstall.

const FALLBACK_MANIFEST = {
  id: "/",
  name: "THE GRID | Console",
  short_name: "The Grid",
  description: "Private Lounge Operations Console",
  start_url: "/",
  scope: "/",
  display: "standalone",
  display_override: ["standalone", "window-controls-overlay"],
  orientation: "portrait",
  background_color: "#05070E",
  theme_color: "#05070E",
  categories: ["business", "productivity"],
  icons: [
    { src: "/logo.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/logo.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/logo.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
  shortcuts: [
    { name: "Live Stations", short_name: "Stations", url: "/screens", icons: [{ src: "/logo.png", sizes: "192x192", type: "image/png" }] },
    { name: "Bookings", short_name: "Bookings", url: "/booking", icons: [{ src: "/logo.png", sizes: "192x192", type: "image/png" }] },
    { name: "Floor Checklist", short_name: "Tasks", url: "/tasks", icons: [{ src: "/logo.png", sizes: "192x192", type: "image/png" }] },
  ],
};

function resolveApiBase() {
  const raw = process.env.VITE_API_URL || process.env.API_URL || "";
  if (!raw) return "";
  return raw.replace(/\/+$/, "");
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  const apiBase = resolveApiBase();
  if (!apiBase) {
    return res.status(200).json(FALLBACK_MANIFEST);
  }

  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  const origin = host ? `${proto}://${host}` : "";

  const upstreamUrl = `${apiBase}/branding/manifest.webmanifest${
    origin ? `?origin=${encodeURIComponent(origin)}` : ""
  }`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: { Accept: "application/manifest+json, application/json" },
      signal: controller.signal,
    });
    if (upstream.ok) {
      const data = await upstream.json();
      return res.status(200).json(data);
    }
  } catch {
    // Fall back cleanly if backend is cold-starting or unreachable
  } finally {
    clearTimeout(timer);
  }

  return res.status(200).json(FALLBACK_MANIFEST);
}
