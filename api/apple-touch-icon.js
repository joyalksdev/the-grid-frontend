// api/apple-touch-icon.js — Same-origin Vercel serverless proxy for the live 180x180 PNG Apple Touch Icon
// Serves the active custom Home Screen icon directly from /apple-touch-icon.png on initial HTML parse
// so iOS Safari never falls back to stale /logo.png or rejects cross-origin/SVG icons on Add to Home Screen.

function resolveApiBase() {
  const raw = process.env.VITE_API_URL || process.env.API_URL || "";
  if (!raw) return "";
  return raw.replace(/\/+$/, "");
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  const apiBase = resolveApiBase();
  if (!apiBase) {
    return res.redirect(302, "/logo.png");
  }

  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  const origin = host ? `${proto}://${host}` : "";

  const upstreamUrl = `${apiBase}/branding/apple-touch-icon.png${
    origin ? `?origin=${encodeURIComponent(origin)}` : ""
  }`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const upstream = await fetch(upstreamUrl, {
      redirect: "follow",
      signal: controller.signal,
    });
    if (upstream.ok) {
      const contentType = upstream.headers.get("content-type") || "image/png";
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader("Content-Type", contentType);
      return res.status(200).send(buf);
    }
  } catch {
    // Fall back to static default icon
  } finally {
    clearTimeout(timer);
  }

  return res.redirect(302, "/logo.png");
}
