# Frontend Architecture - The Grid Console

This guide explains how the React console is organized, how live updates stay synchronized across desktop and mobile PWAs, and where to make changes safely.

## 1. Provider Tree & Initialization Order (`src/App.jsx`)

The provider order is **intentional** - inner providers depend on outer ones:

```text
AuthProvider                  <- Restores cookie session via GET /api/auth/me
 └─ Router
     ├─ Public routes: /auth, /onboard, /reset-password
     └─ ProtectedRoute        <- Redirects to /auth if not authenticated
         └─ SocketProvider    <- Connects Socket.IO, joins user room, tracks live presence
             └─ NotificationProvider  <- Listens for alerts, manages drawer/modal queue & Web Push
                 └─ TimerProvider     <- Manages live stations, 15s self-heal poll, 5m/0m alerts
                     └─ PricingProvider <- Loads pricing matrix + offers, listens for live updates
                         ├─ GlobalErrorCatcher + ErrorBoundary  <- Reports crashes to /api/service-logs/client-error
                         ├─ MainAppRoutes  <- Renders AdminLayout OR RootLayout based on user.role
                         ├─ NotificationDrawer
                         └─ ImportantNotificationModal
```

> **Important:** `SocketProvider`, `NotificationProvider`, `TimerProvider`, and `PricingProvider` only mount **inside `ProtectedRoute`**, so unauthenticated pages never open sockets or call protected endpoints.

---

## 2. Role-Based Routing (`MainAppRoutes` in `src/App.jsx`)

All pages are `React.lazy()` code-split chunks wrapped in `<Suspense>` with skeleton loaders.

| Role | Layout Shell | Home (`/`) | Exclusive Routes |
|---|---|---|---|
| `admin` / `owner` | `AdminLayout` | `AdminDashboard` (KPIs, charts, live screens) | `/screens`, `/settings/users`, `/settings/requests`, `/notifications`, `/devtools`, `TaskManager`, `PricingManagerPage` |
| `operator` | `RootLayout` | `Dashboard` (live floor station control) | Simplified `Tasks`, read-only `Pricing` |

Shared routes available to both roles: `/logs`, `/logs/revenue`, `/booking`, `/booking/new`, `/games`, `/hardware`, `/profile`.

---

## 3. Global Contexts (`src/context/`)

| Context | Owns | Key Sync Mechanism |
|---|---|---|
| `AuthContext` | `user`, `isAuthenticated`, `isAdmin`, `login()`, `logout()` | Calls `/api/auth/me` on boot; emits `leave_user` before logout |
| `SocketContext` | `socket`, `isConnected`, `onlineUserIds`, `onlineUserSet`, `triggerGlobalRefresh()` | Joins `user_<id>`, sends 45s `user_heartbeat`, reconnects on PWA wake (`visibilitychange`, `focus`, `online`, `pageshow`), handles forced `account_deactivated` modal |
| `TimerContext` | Live `screens[]`, station start/extend/checkout state, 5-min warning & time-up alerts | Listens to `screen_updated`, re-syncs on socket reconnect + app wake + 15s poll while visible + `grid:refresh-app` |
| `NotificationContext` | `notifications[]`, `modalQueue[]`, unread counts, PWA install prompt, Push subscription | Listens to `notification_*`, plays chime, shows foreground toast/notification, syncs VAPID subscription |
| `PricingContext` | Rate `matrix`, `offers[]`, `calculateSessionPricing()` | Loads `/api/pricing`, normalizes legacy `GTA6_Launch` -> `GTA 6`, listens to `pricing_updated` |

### Global Sync Event (`grid:refresh-app`)
Clicking the refresh control in the Navbar/Sidebar calls `triggerGlobalRefresh()` in `SocketContext`, which reconnects Socket.IO if needed and dispatches `window.dispatchEvent(new CustomEvent("grid:refresh-app"))`. Contexts and pages (`TimerContext`, `NotificationContext`, `Dashboard`, `Logs`, `Tasks`, `TaskManager`, `DeveloperToolsPage`) listen to this event to re-fetch fresh data without a full page reload.

---

## 4. API & Socket Clients (`src/services/`)

- **`services/api.js`**: Shared Axios instance configured with `withCredentials: true`. Its response interceptor redirects any unexpected `401` straight to `/auth` (when not already on `/auth`).
- **`services/socket.js`**: Connects to `VITE_API_URL` with `/api` stripped. Uses `transports: ["polling", "websocket"]` and `reconnectionAttempts: Infinity` so mobile PWAs recover automatically after OS background sleep.
- **Domain services** (`screenService`, `bookingService`, `logService`, `taskService`, `userService`, etc.): Thin wrappers around `API` keeping endpoint URLs out of React components.

---

## 5. PWA & Background Web Push (`public/sw.js` & `utils/browserNotifications.js`)

1. `sw.js` registers a network-first fetch handler (skipping `/api/` and `/socket.io/`) so iOS 16.4+ and Android recognize the app as an installable standalone PWA.
2. When a staff member grants notification permission, `syncBackgroundPushSubscription()` fetches the backend's VAPID public key (`GET /api/notifications/push-key`), subscribes via `registration.pushManager.subscribe()`, and saves the subscription (`POST /api/notifications/push-subscribe`).
3. When the app is **open**, alerts come through Socket.IO + in-app toast/chime. When the app is **closed/backgrounded**, the backend sends a VAPID Web Push handled by `sw.js` (`push` & `notificationclick` listeners).

---

## 6. Crash Reporting (`components/common/ErrorBoundary.jsx`)

- `ErrorBoundary` catches React render crashes and displays a recovery screen.
- `GlobalErrorCatcher` captures uncaught `window.onerror` and `unhandledrejection` events.
- Both report diagnostics to `POST /api/service-logs/client-error`, making client crashes visible inside **Admin → Developer Tools** (`DeveloperToolsPage.jsx`).

---

## 7. Reusable UI Primitives (`src/components/ui/`)

Before building new modals or controls, reuse the existing primitives:
- `Sheet.jsx` - slide-over drawer/form sheet (exports shared `INPUT_CLASS`, `PRIMARY_BTN`, `FOCUS` styles)
- `Modal.jsx` & `ConfirmModal.jsx` - centered dialogs and destructive confirmations
- `Dropdown.jsx`, `Tooltip.jsx`, `Loader.jsx` (spinner + dashboard/table/card/form skeletons), `ImageDropzone.jsx`
- `utils/toastController.jsx` (`notify.success`, `notify.error`, etc.) - deduplicated toast wrapper around `react-hot-toast`
