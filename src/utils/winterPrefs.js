// src/utils/winterPrefs.js - Per-user local preferences for toggling Christmas snow effects cleanly
import { useState, useEffect, useCallback } from "react";

const WINTER_PREFS_KEY = "grid_winter_prefs_v1";
const WINTER_EVENT = "grid:winter-prefs-changed";

export const DEFAULT_WINTER_PREFS = {
  snowfall: true,
  cardSnow: true,
  footerSnow: true,
  showSnowmen: true,
};

export function readWinterPrefs() {
  if (typeof window === "undefined") return DEFAULT_WINTER_PREFS;
  try {
    const raw = localStorage.getItem(WINTER_PREFS_KEY);
    if (!raw) return DEFAULT_WINTER_PREFS;
    return { ...DEFAULT_WINTER_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_WINTER_PREFS;
  }
}

export function writeWinterPrefs(nextPrefs) {
  const merged = { ...DEFAULT_WINTER_PREFS, ...nextPrefs };
  try {
    localStorage.setItem(WINTER_PREFS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(WINTER_EVENT, { detail: merged }));
  }
  return merged;
}

export function useWinterPrefs() {
  const [prefs, setPrefs] = useState(readWinterPrefs);

  useEffect(() => {
    const handleSync = (e) => {
      if (e.detail) {
        setPrefs({ ...DEFAULT_WINTER_PREFS, ...e.detail });
      } else {
        setPrefs(readWinterPrefs());
      }
    };
    window.addEventListener(WINTER_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(WINTER_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const updatePrefs = useCallback((patch) => {
    setPrefs((prev) => {
      const next =
        typeof patch === "function" ? patch(prev) : { ...prev, ...patch };
      return writeWinterPrefs(next);
    });
  }, []);

  return [prefs, updatePrefs];
}
