# Frontend UI Components & Design Standards

The Grid Console uses a unified dark obsidian UI system (`#05070E` canvas, `#0b0e17` elevated surfaces, `#070910` recessed hairline wells, `border-white/[0.08]`, crisp typography with **Space Grotesk** / **Plus Jakarta Sans** / **JetBrains Mono**).

**Rule:** Never use raw native HTML `<select>` elements anywhere in the app. Always use `Select` (for value pickers) or `Dropdown` (for action menus).

---

## Core Primitives (`client/src/components/ui/`)

| Component | File | Purpose |
|---|---|---|
| **`Select`** | `Select.jsx` | Portal-positioned custom dropdown replacing all native `<select>` inputs. Supports `size="sm"\|"md"`, `icon`, `disabled`, option `hint`, active checkmark, and Escape / outside-click dismissal. |
| **`Dropdown`** | `Dropdown.jsx` | Portal-positioned 3-dot / overflow action menu with dividers, icons, and `danger` styling. |
| **`Sheet`** | `Sheet.jsx` | Mobile bottom drawer (swipe-to-dismiss) + desktop centered modal. Exports shared tokens: `INPUT_CLASS`, `PRIMARY_BTN`, `FOCUS`, and `OptionCard` (supports `disabled` and `variant="gta6"`). |
| **`Modal` / `ConfirmModal`** | `Modal.jsx`, `ConfirmModal.jsx` | Centered dialogs and destructive confirmation prompts. |
| **`Loader`** | `Loader.jsx` | Context-aware skeletons (`skeleton-card`, `skeleton-table`, `skeleton-dashboard`, `skeleton-games`, `skeleton-form`). |

---

## Station & Booking Workflows

| Component | Location | Responsibility |
|---|---|---|
| **`ScreenCard`** | `components/ui/ScreenCard.jsx` | Renders `Available`, `Booked Next` strip, `Reserved Lock` / `Late Arrival` (T-5m to slot end), and `In Session` (with `BOOKED` badge & `Next` booking warning). |
| **`StartSessionModal`** | `components/ui/StartSessionModal.jsx` | Walk-in start with live booking conflict blocking + 1-tap **"Booked Today on This Screen"** picker to start a linked booked player session. |
| **`ExtendModal`** | `components/ui/ExtendModal.jsx` | Booking-aware extension sheet that disables tiers overlapping upcoming bookings and offers 1-tap **Transfer to Free Screen**. |
| **`TransferScreenModal`** | `components/ui/TransferScreenModal.jsx` | Mid-game station switcher enforcing hardware compatibility and target-screen booking conflict checks. |
| **`EditBookingModal`** | `components/bookings/EditBookingModal.jsx` | 2-tap rescheduling sheet blocking past dates/times with optional WhatsApp pass resend. |
| **`ReassignScreenModal`** | `components/bookings/ReassignScreenModal.jsx` | Moves an upcoming or locked booking to another station. |
