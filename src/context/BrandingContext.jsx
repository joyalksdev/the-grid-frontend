// @refresh reload
// src/context/BrandingContext.jsx — Live workspace Logo, Favicon, Home Screen PWA Icon & Occasion Theme sync
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { brandingService } from "../services/brandingService";
import { socket } from "../services/socket";

const STORAGE_KEY = "grid_branding_cache_v2";
const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const DEFAULT_BRANDING = {
  appName: "THE GRID",
  shortName: "The Grid",
  logoUrl: "/logo.png",
  faviconUrl: "/grid.ico",
  appIconUrl: "/logo.png",
  iconBgColor: "#05070E",
  occasionName: "",
  ambientEffect: "none",
  presets: [],
  updatedAt: null,
  updatedByName: "",
};

const BrandingContext = createContext({
  ...DEFAULT_BRANDING,
  loading: false,
  refreshBranding: async () => {},
  applyBranding: () => {},
});

function readCachedBranding() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BRANDING;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_BRANDING,
      appName: parsed.appName || DEFAULT_BRANDING.appName,
      shortName: parsed.shortName || DEFAULT_BRANDING.shortName,
      logoUrl: parsed.logoUrl || DEFAULT_BRANDING.logoUrl,
      faviconUrl: parsed.faviconUrl || DEFAULT_BRANDING.faviconUrl,
      appIconUrl:
        parsed.appIconUrl || parsed.logoUrl || DEFAULT_BRANDING.appIconUrl,
      iconBgColor: parsed.iconBgColor || DEFAULT_BRANDING.iconBgColor,
      occasionName: parsed.occasionName || "",
      ambientEffect: parsed.ambientEffect || "none",
      presets: Array.isArray(parsed.presets) ? parsed.presets : [],
      updatedAt: parsed.updatedAt || null,
      updatedByName: parsed.updatedByName || "",
    };
  } catch {
    return DEFAULT_BRANDING;
  }
}

function buildSquareTouchIconUrl(rawUrl, bgHex) {
  if (!rawUrl) return "/logo.png";
  if (
    rawUrl.includes("res.cloudinary.com") &&
    rawUrl.includes("/image/upload/")
  ) {
    if (bgHex === "none") {
      const transform = "w_180,h_180,c_fill,g_auto,f_png";
      return rawUrl.replace("/image/upload/", `/image/upload/${transform}/`);
    }
    const safeHex = (bgHex || "#05070E").replace("#", "");
    const transform = `w_148,h_148,c_fit/w_180,h_180,c_pad,b_rgb:${safeHex},f_png`;
    return rawUrl.replace("/image/upload/", `/image/upload/${transform}/`);
  }
  return rawUrl;
}

function upsertHeadLink(rel, href, extra = {}) {
  if (typeof document === "undefined" || !href) return;
  let link = document.head.querySelector(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
  }
  Object.entries(extra).forEach(([k, v]) => {
    if (v) link.setAttribute(k, v);
    else link.removeAttribute(k);
  });
  link.href = href;
}

function upsertMetaTag(name, content) {
  if (typeof document === "undefined" || !content) return;
  let meta = document.head.querySelector(`meta[name="${name}"]`);
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = name;
    document.head.appendChild(meta);
  }
  meta.content = content;
}

function syncDocumentBranding(brand) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  window.__GRID_BRANDING__ = brand;

  const faviconHref = brand.faviconUrl || DEFAULT_BRANDING.faviconUrl;
  const rawHomeIcon =
    brand.appIconUrl || brand.logoUrl || DEFAULT_BRANDING.appIconUrl;
  const touchIconHref = buildSquareTouchIconUrl(rawHomeIcon, brand.iconBgColor);

  const isIco = /\.ico(\?|$)/i.test(faviconHref);
  const isSvg = /\.svg(\?|$)/i.test(faviconHref);
  const mimeType = isIco
    ? "image/x-icon"
    : isSvg
    ? "image/svg+xml"
    : "image/png";

  // 1. Browser tab favicon
  upsertHeadLink("icon", faviconHref, { type: mimeType });
  upsertHeadLink("shortcut icon", faviconHref, { type: mimeType });

  // 2. iOS Add to Home Screen icon, splash icon, title & status bar color
  const safeThemeHex =
    brand.iconBgColor && brand.iconBgColor !== "none"
      ? brand.iconBgColor
      : "#05070E";
  upsertHeadLink("apple-touch-icon", touchIconHref, { sizes: "180x180" });
  upsertHeadLink("apple-touch-startup-image", touchIconHref);
  upsertMetaTag("apple-mobile-web-app-title", brand.shortName || "The Grid");
  upsertMetaTag("application-name", brand.shortName || "The Grid");
  upsertMetaTag("theme-color", safeThemeHex);
  upsertMetaTag("background-color", safeThemeHex);

  // 3. Dynamic PWA Web Manifest for Android/Chrome Add to Home Screen
  const isCustomManifest =
    rawHomeIcon !== DEFAULT_BRANDING.appIconUrl ||
    (brand.shortName && brand.shortName !== DEFAULT_BRANDING.shortName) ||
    (brand.iconBgColor && brand.iconBgColor !== DEFAULT_BRANDING.iconBgColor);

  if (isCustomManifest) {
    const version = brand.updatedAt
      ? new Date(brand.updatedAt).getTime()
      : "live";
    const dynamicManifestUrl = `${API_BASE.replace(/\/$/, "")}/branding/manifest.webmanifest?origin=${encodeURIComponent(
      window.location.origin
    )}&v=${version}`;
    upsertHeadLink("manifest", dynamicManifestUrl, {
      crossorigin: "use-credentials",
    });
  } else {
    upsertHeadLink("manifest", "/manifest.json");
  }

  // 4. Document title (fallback when a route hasn't set a specific PageTitle)
  if (brand.appName && !document.title.includes("|")) {
    document.title = `${brand.appName} | Console`;
  }
}

export function BrandingProvider({ children }) {
  const [branding, setBranding] = useState(() => readCachedBranding());
  const [loading, setLoading] = useState(true);

  const applyBranding = useCallback((nextData) => {
    if (!nextData) return;
    const normalized = {
      appName: nextData.appName || DEFAULT_BRANDING.appName,
      shortName: nextData.shortName || DEFAULT_BRANDING.shortName,
      logoUrl: nextData.logoUrl || DEFAULT_BRANDING.logoUrl,
      faviconUrl: nextData.faviconUrl || DEFAULT_BRANDING.faviconUrl,
      appIconUrl:
        nextData.appIconUrl || nextData.logoUrl || DEFAULT_BRANDING.appIconUrl,
      iconBgColor: nextData.iconBgColor || DEFAULT_BRANDING.iconBgColor,
      occasionName: nextData.occasionName || "",
      ambientEffect: nextData.ambientEffect || "none",
      presets: Array.isArray(nextData.presets) ? nextData.presets : [],
      updatedAt: nextData.updatedAt || null,
      updatedByName: nextData.updatedByName || "",
    };
    setBranding(normalized);
    syncDocumentBranding(normalized);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const refreshBranding = useCallback(async () => {
    try {
      const data = await brandingService.getBranding();
      applyBranding(data);
    } catch {
      // Keep cached or default branding offline
    } finally {
      setLoading(false);
    }
  }, [applyBranding]);

  // Apply cached branding immediately to <head> and fetch latest from API
  useEffect(() => {
    let active = true;
    syncDocumentBranding(branding);
    brandingService
      .getBranding()
      .then((data) => {
        if (active && data) applyBranding(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real-time Socket.IO listener when an admin updates branding or switches occasion preset
  useEffect(() => {
    if (!socket) return;
    const handleBrandingUpdated = (payload) => {
      if (payload) applyBranding(payload);
    };
    socket.on("branding_updated", handleBrandingUpdated);
    return () => {
      socket.off("branding_updated", handleBrandingUpdated);
    };
  }, [applyBranding]);

  return (
    <BrandingContext.Provider
      value={{
        ...branding,
        loading,
        refreshBranding,
        applyBranding,
      }}
    >
      {children}
    </BrandingContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBranding() {
  return useContext(BrandingContext);
}
