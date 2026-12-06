# Changelog — The Grid Console Frontend

All notable releases follow Semantic Versioning (`MAJOR.MINOR.PATCH`).
To ship a new release:
1. Run `npm version patch | minor | major` in `client/`
2. Add the matching release entry at the top of `src/config/releases.js` (triggers the one-time **Release Notes** modal automatically for users)

## [3.5.0] — 2026-12-06
### Added
- **Customer Display Mode** (`CustomerRatesPreview.jsx`) on the Rates page with fullscreen toggle, large INR packages, and **18+ Age Warning** for GTA 6.
- **Customizable Staff Dashboard** (`StaffFloorWidgets.jsx`) allowing operators to toggle Floor Tasks (with 1-click Done), Today's Bookings, and Quick Shortcuts below the main Stations grid.
- Dedicated 5-column poster-art **`skeleton-games`** loader (`Loader.jsx`) for the Games Catalog.
- Single-source-of-truth app versioning (`package.json` -> `vite.config.js`), one-time **Release Notes** modal (`WhatsNewModal.jsx`), and version tagging on crash reports (`ErrorBoundary.jsx`).
- Complete frontend developer docs (`README.md`, `.env.example`, `docs/ARCHITECTURE.md`).

### Improved
- Typography pipeline: **Orbitron** (logo), **Space Grotesk** (headings), **Plus Jakarta Sans** (body), and **JetBrains Mono** (timers/prices/telemetry).
- Unified obsidian UI primitives (`Sheet`, `Modal`, `ConfirmModal`, `Dropdown`, `ScreenCard`, `NotFound`, `ProtectedRoute`) with fixed exit animations, spring physics, and `Escape` support.
- Upgraded `Navbar`, `Sidebar`, and `Dashboard` header with `layoutId` spring indicators and compact live telemetry.
- Cleaned Games Catalog cards (full-bleed 3:4 artwork without overlaid stickers) and redesigned `Pricing` + `PriceCalculator` (3x2 mode grid fixing `GTA 6` line wrapping, hairline rate tables).

### Fixed
- Fixed `AdminDashboard` flashing stale numbers from the previous timeframe when switching between Today, 7D, 30D, and Custom ranges.
- Fixed `EditLogModal` displaying MongoDB `_id` instead of the human-readable `LOG-XXXX` ID.
