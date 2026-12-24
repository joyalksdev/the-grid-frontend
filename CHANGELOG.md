# Changelog - The Grid Console Frontend

All notable releases follow Semantic Versioning (`MAJOR.MINOR.PATCH`).
To ship a new release:
1. Run `npm version patch | minor | major` in `client/`
2. Add the matching release entry at the top of `src/config/releases.js` (triggers the one-time **Release Notes** modal automatically for users)

## [3.8.0] - 2026-12-23
### Added
- **Offer Maker (`OfferFormSheet.jsx` & `PricingManagerPage.jsx`)**: Create flat/percentage price discounts, free bonus time (`+15m`, `+30m`), combo deals, per-block repeat toggle, mode targeting, and optional schedules.
- **Live Offer Pricing Across UI**: Auto-applied best matching offer with original price strikethrough, savings badges, free bonus timer minutes, and 1-tap skip/switch in `StartSessionModal`, plus live offer displays in `Pricing`, `CustomerRatesPreview`, `RateCardPoster`, and exported PDFs.
- **Mid-Game Screen Transfer (`TransferScreenModal.jsx`)**: Transfer occupied sessions to another free, hardware-compatible, conflict-free screen without breaking timers, early payments, or linked bookings.
- **Unified Custom `Select` Component (`Select.jsx`)**: Portal-based dropdown replacing all 25 native HTML `<select>` controls across the app.
- **Booking Lifecycle & Station Slot Locking**: `EditBookingModal`, `ReassignScreenModal`, expired booking resolution (`Log Played`, `Reschedule`, `No-Show / Refund`), redesigned `CreateBookingPage`, and live booking conflict protection in `StartSessionModal` and `ExtendModal`.

### Improved
- **Exact Custom-Time Calculator (`PriceCalculator.jsx` & `PricingContext.jsx`)**: Supports exact short/custom durations (e.g., 10 min test drives) with pro-rata pricing rounded to nearest ₹5 and optional manual ₹ override.
- Cleaned up all em-dashes/en-dashes across UI strings, comments, and documentation.

### Fixed
- **PWA Home Screen App Icons**: Same-origin `/manifest.webmanifest` & `/apple-touch-icon.png` proxies and maskable safe-zone rendering so Android & iOS home screen icons update reliably.
- **Post-Deploy Safari Stale-Chunk Crash**: Fixed `text/html` MIME module errors via Vercel asset caching/rewrite exclusions, Service Worker v5 update lifecycle, and throttled `chunkRecovery.js` reloads.

## [3.5.0] - 2026-12-06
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
