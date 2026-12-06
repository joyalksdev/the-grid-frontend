// src/config/releases.js: Single source of truth for app version & "What's New" release notes.
// When shipping a new release:
// 1. Bump "version" in client/package.json (e.g. `npm version patch` or `minor`)
// 2. Add a new entry at the top of RELEASES below so users automatically see the What's New modal once.

/* global __APP_VERSION__, __BUILD_TIME__ */
export const APP_VERSION =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "3.5.0";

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
    version: "3.5.0",
    date: "Dec 6, 2026",
    badge: "Latest Release",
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
