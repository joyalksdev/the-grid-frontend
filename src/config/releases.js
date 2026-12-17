// src/config/releases.js: Single source of truth for app version & "What's New" release notes.
// When shipping a new release:
// 1. Bump "version" in client/package.json (e.g. `npm version patch` or `minor`)
// 2. Add a new entry at the top of RELEASES below so users automatically see the What's New modal once.

/* global __APP_VERSION__, __BUILD_TIME__ */
export const APP_VERSION =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "3.7.0";

export const APP_VERSION_LABEL = `v${APP_VERSION}`;

export const APP_BUILD_TIME =
  typeof __BUILD_TIME__ !== "undefined" ? __BUILD_TIME__ : null;

export const SEEN_RELEASE_STORAGE_KEY = "grid_seen_release_version";

// Dispatches a lightweight global event so any footer/devtools version badge can open the release modal
export function openWhatsNewModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("grid:open-whats-new"));
  }
}

/**
 * Release catalog (newest first).
 * Highlight types: "new" | "improved" | "fixed" | "security"
 * Icon keys match icon map in WhatsNewModal.jsx: "push" | "presence" | "sync" | "shield" | "sparkles" | "wrench"
 */
export const RELEASES = [
  {
    version: "3.7.0",
    date: "Dec 17, 2026",
    badge: "Latest Release",
    headline: "Rate Card PDF & A4 Poster, Android Push Fix & Floor Task Filtering",
    summary:
      "The Grid Console v3.7.0 launches Share/Download Rate Card PDFs and a printable A4 Rate Card Poster, fixes Android Web Push delivery with 1-tap Test Push diagnostics, adds per-route page titles, and filters Floor Tasks by today's scheduled weekday.",
    highlights: [
      {
        type: "new",
        icon: "sparkles",
        title: "Rate Card PDF Export & Printable A4 Poster",
        description:
          "Export clean customer-ready Rate Card PDFs to share or download, or open the new A4 Rate Card Poster (/pricing/poster) with Dark and Light print themes.",
      },
      {
        type: "fixed",
        icon: "push",
        title: "Android Web Push Delivery & 1-Tap Test Push",
        description:
          "Fixed service worker notification suppression and raster icon handling for Android Chrome/PWA, added automatic push re-sync on focus, and added a Test Push button in the Notification Drawer.",
      },
      {
        type: "fixed",
        icon: "wrench",
        title: "Floor Tasks Day Filtering & Brand Logo Padding",
        description:
          "Filtered weekly tasks in the Stations Floor Tasks widget to only show tasks scheduled for today (IST), and balanced logo container padding across the Theme Studio and A4 Poster.",
      },
      {
        type: "improved",
        icon: "sync",
        title: "Per-Route Page Titles & Clean Metadata",
        description:
          "Added dynamic page titles for every route and cleaned up manifest and branding metadata.",
      },
    ],
  },
  {
    version: "3.6.0",
    date: "Dec 13, 2026",
    headline: "Early Payments, Undo Sessions, Theme Studio & Push Hardening",
    summary:
      "The Grid Console v3.6.0 fixes modal resets during live sync, adds Early Payment with quick discounts and Cancel/Undo session controls, launches the Admin Theme & Branding Studio (with interactive Christmas Snow & Snowman Workshop), and hardens Web Push & anti-bot security.",
    highlights: [
      {
        type: "new",
        icon: "sparkles",
        title: "Early Payment, Quick Discounts & Cancel / Undo Session",
        description:
          "Record early payment right when starting or mid-session via the new 3-dot station menu with 1-tap discounts, or safely undo a mistakenly started session without logging bogus revenue.",
      },
      {
        type: "new",
        icon: "wrench",
        title: "Admin Theme, Logo, Favicon & Home Screen Icon Studio",
        description:
          "Upload custom SVG/PNG logos, favicons, and full-bleed Add to Home Screen icons, save reusable occasion kits, and activate seasonal themes (Christmas interactive snow & Snowman Workshop, New Year, Diwali).",
      },
      {
        type: "fixed",
        icon: "push",
        title: "Zero Duplicate Push Alerts & Auth-Locked Notifications",
        description:
          "Eliminated double notifications when the app is open, revoked push subscriptions automatically on sign-out or deactivation, and fixed Start Session / Checkout modal resets during 15s syncs.",
      },
      {
        type: "security",
        icon: "shield",
        title: "AI Crawler Shield, Private SEO & Login Stability",
        description:
          "Blocked AI bots and search indexing across frontend and API headers, and added stale-chunk auto-recovery and WebGL unmount guards for seamless sign-ins.",
      },
    ],
  },
  {
    version: "3.5.0",
    date: "Dec 6, 2026",
    badge: "Previous",
    headline: "Customizable floor workspace, Customer Rate Display & UI overhaul",
    summary:
      "The Grid Console v3.5.0 upgrades the entire console design system, adds customizable staff widgets, introduces a full-screen customer rate board with GTA 6 18+ notices, and hardens automated backups.",
    highlights: [
      {
        type: "new",
        icon: "sparkles",
        title: "Customer Display Rate Board & GTA 6 18+ Warning",
        description:
          "Launch a clean, full-screen rate board directly from the Rates page to show walk-in customers clear pricing, SimDrive rules, and the mandatory 18+ age restriction for GTA 6.",
      },
      {
        type: "new",
        icon: "sync",
        title: "Customizable Staff Dashboard Widgets",
        description:
          "Keep live stations front and center while toggling Floor Tasks (with 1-click Done), Today's Bookings, and Quick Shortcuts per operator.",
      },
      {
        type: "improved",
        icon: "wrench",
        title: "Refined Console UI, Games Catalog & Analytics",
        description:
          "Upgraded typography, unified obsidian modals/dropdowns, clean full-bleed 3:4 game posters with matching skeleton loaders, a 3x2 Price Calculator grid, and flicker-free Admin range switching.",
      },
      {
        type: "security",
        icon: "shield",
        title: "Automated Nightly Cloud Backups & Real-Time Alerts",
        description:
          "Nightly 3:30 AM IST MongoDB snapshots to private Backblaze B2, plus background Web Push alerts and live staff presence telemetry.",
      },
    ],
  },
  {
    version: "3.4.0",
    date: "Nov 29, 2026",
    badge: "Milestone",
    headline: "Developer Console, crash telemetry & floor audit trail",
    summary:
      "Introduced unified runtime observability, real-time error catching, and structured audit trails for every critical floor operation.",
    highlights: [
      {
        type: "new",
        icon: "push",
        title: "Background Web Push & Critical Alerts",
        description:
          "Receive 5-minute session warnings, time-up alerts, and floor broadcasts on Android and iOS Home Screen PWAs, even when the app is completely closed.",
      },
      {
        type: "new",
        icon: "presence",
        title: "Live Staff Presence & Developer Error Catcher",
        description:
          "Real-time WebSocket staff presence tracking and automatic frontend/backend error reporting inside Admin Developer Tools.",
      },
    ],
  },
];

export const LATEST_RELEASE = RELEASES[0];
