// src/utils/chunkRecovery.js - Stale post-deploy JS/CSS chunk detection & safe throttled reload (Chrome + iOS Safari)

const STALE_CHUNK_RE =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|not a valid JavaScript MIME type|MIME type of "text\/html"|Loading chunk \S+ failed|Unable to preload CSS/i;

export function isStaleChunkError(err) {
  if (!err) return false;
  const name = String(err?.name || "");
  const msg = String(err?.message || err || "");
  return name === "ChunkLoadError" || STALE_CHUNK_RE.test(msg);
}

/**
 * Triggers a throttled hard reload (max once per 20s) when a newly deployed build invalidates
 * an old hashed JS/CSS chunk on an open PWA tab (especially iOS Safari WebClip).
 * Returns true if a reload was initiated.
 */
export function triggerChunkRecoveryReload() {
  if (typeof window === "undefined") return false;
  const key = "grid_chunk_reload_ts";
  try {
    const lastReload = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - lastReload < 20000) {
      return false;
    }
    sessionStorage.setItem(key, String(Date.now()));
  } catch {
    // Continue even if sessionStorage is restricted
  }

  const doReload = () => {
    window.location.reload();
  };

  if ("caches" in window) {
    window.caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => window.caches.delete(k))))
      .catch(() => {})
      .finally(doReload);
  } else {
    doReload();
  }
  return true;
}
