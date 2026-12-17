// src/App.jsx — Root router, role-based Admin/Operator route trees, and global provider hierarchy
import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { BrandingProvider } from "./context/BrandingContext";
import { TimerProvider } from "./context/TimerContext";
import { SocketProvider } from "./context/SocketContext";
import { PricingProvider } from "./context/PricingContext";
import { NotificationProvider } from "./context/NotificationContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import NotificationDrawer from "./components/notifications/NotificationDrawer";
import ImportantNotificationModal from "./components/notifications/ImportantNotificationModal";
import WhatsNewModal from "./components/common/WhatsNewModal";
import SeasonalAmbientOverlay from "./components/common/SeasonalAmbientOverlay";
import SnowmanWorkshop from "./components/common/SnowmanWorkshop";
import PageTitle from "./components/common/PageTitle";
import {
  ErrorBoundary,
  GlobalErrorCatcher,
} from "./components/common/ErrorBoundary";

import RootLayout from "./components/layout/RootLayout";
import AdminLayout from "./components/layout/AdminLayout";
import Loader from "./components/ui/Loader";

// Auto-recover cleanly if a lazy route chunk hash became stale after a fresh deploy
function lazyWithRetry(importer) {
  return lazy(() =>
    importer().catch((err) => {
      const msg = String(err?.message || "");
      const isChunkError =
        err?.name === "ChunkLoadError" ||
        /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
          msg
        );
      if (isChunkError && typeof window !== "undefined") {
        const key = "grid_chunk_reload_ts";
        const lastReload = Number(sessionStorage.getItem(key) || 0);
        if (Date.now() - lastReload > 15000) {
          sessionStorage.setItem(key, String(Date.now()));
          window.location.reload();
          return new Promise(() => {});
        }
      }
      throw err;
    })
  );
}

// Lazy-loaded Route Pages for Fast Bundle Splitting
const Dashboard = lazyWithRetry(() => import("./pages/Dashboard"));
const Pricing = lazyWithRetry(() => import("./pages/Pricing"));
const Profile = lazyWithRetry(() => import("./pages/Profile"));
const Auth = lazyWithRetry(() => import("./pages/Auth"));
const OnboardingPage = lazyWithRetry(() => import("./pages/OnboardingPage"));
const UserManagementPage = lazyWithRetry(() => import("./pages/admin/UserManagementPage"));
const UserRequestsPage = lazyWithRetry(() => import("./pages/admin/UserRequestsPage"));
const Logs = lazyWithRetry(() => import("./pages/Logs"));
const AdminDashboard = lazyWithRetry(() => import("./pages/admin/AdminDashboard"));
const Tasks = lazyWithRetry(() => import("./pages/Tasks"));
const Hardware = lazyWithRetry(() => import("./pages/Hardware"));
const TaskManager = lazyWithRetry(() => import("./pages/admin/TaskManager"));
const ResetPassword = lazyWithRetry(() => import("./pages/ResetPassword"));
const DailyReport = lazyWithRetry(() => import("./pages/DailyReport"));
const PricingManagerPage = lazyWithRetry(() => import("./pages/admin/PricingManagerPage"));
const GamesManagement = lazyWithRetry(() => import("./pages/admin/GamesManagement"));
const BookingsPage = lazyWithRetry(() => import("./pages/admin/BookingsPage"));
const CreateBookingPage = lazyWithRetry(() => import("./pages/admin/CreateBookingPage"));
const NotificationsPage = lazyWithRetry(() => import("./pages/admin/NotificationsPage"));
const DeveloperToolsPage = lazyWithRetry(() => import("./pages/admin/DeveloperToolsPage"));
const BrandingSettingsPage = lazyWithRetry(() => import("./pages/admin/BrandingSettingsPage"));
const RateCardPoster = lazyWithRetry(() => import("./pages/RateCardPoster"));

function RouteTitleManager() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isAdminOrOwner = ["admin", "owner"].includes(user?.role);

  const TITLE_MAP = {
    "/auth": "Sign In",
    "/onboard": "Onboarding",
    "/reset-password": "Reset Password",
    "/screens": "Stations",
    "/booking": "Bookings",
    "/booking/new": "New Booking",
    "/logs": "Session Logs",
    "/logs/revenue": "Daily Report",
    "/games": "Games Catalog",
    "/hardware": "Hardware",
    "/notifications": "Notifications",
    "/devtools": "Developer Tools",
    "/settings/users": "Team Members",
    "/settings/requests": "Invites & Access",
    "/settings/branding": "Theme & Branding",
    "/pricing/poster": "Rate Card Poster",
    "/profile": "Account Settings",
  };

  let pageTitle = TITLE_MAP[pathname];
  if (!pageTitle) {
    if (pathname === "/") {
      pageTitle = isAdminOrOwner ? "Overview" : "Stations";
    } else if (pathname === "/pricing") {
      pageTitle = isAdminOrOwner ? "Pricing Matrix" : "Rates & Calculator";
    } else if (pathname === "/tasks") {
      pageTitle = isAdminOrOwner ? "Task Manager" : "Floor Tasks";
    } else {
      pageTitle = "Console";
    }
  }

  return <PageTitle title={pageTitle} />;
}

function FullScreenLoader() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-app-bg text-main">
      <div className="relative z-10 flex flex-col items-center rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-8 shadow-2xl">
        <Loader variant="spinner" text="Authenticating..." />
      </div>
    </div>
  );
}

function PageFallback() {
  return (
    <div className="py-2">
      <Loader variant="skeleton-table" lines={5} text="Loading workspace view..." />
    </div>
  );
}

function AuthenticatedAuthRoute() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return isAuthenticated ? (
    <Navigate to="/" replace />
  ) : (
    <Suspense fallback={<FullScreenLoader />}>
      <Auth />
    </Suspense>
  );
}

// Splits the entire workspace shell by role: Admins/Owners get AdminLayout + telemetry/management routes,
// while Operators get the streamlined RootLayout floor console.
function MainAppRoutes() {
  const { user } = useAuth();
  const isAdminOrOwner = ["admin", "owner"].includes(user?.role);

  if (isAdminOrOwner) {
    return (
      <Routes>
        <Route
          path="/pricing/poster"
          element={
            <Suspense fallback={<FullScreenLoader />}>
              <RateCardPoster />
            </Suspense>
          }
        />
        <Route element={<AdminLayout />}>
          <Route
            index
            element={
              <Suspense
                fallback={
                  <Loader
                    variant="skeleton-dashboard"
                    text="Syncing telemetry..."
                  />
                }
              >
                <AdminDashboard />
              </Suspense>
            }
          />
          <Route
            path="/screens"
            element={
              <Suspense
                fallback={
                  <Loader variant="skeleton-card" lines={6} text="Loading stations..." />
                }
              >
                <Dashboard />
              </Suspense>
            }
          />
          <Route
            path="/settings/users"
            element={
              <Suspense fallback={<PageFallback />}>
                <UserManagementPage />
              </Suspense>
            }
          />
          <Route
            path="/settings/requests"
            element={
              <Suspense fallback={<PageFallback />}>
                <UserRequestsPage />
              </Suspense>
            }
          />
          <Route
            path="/settings/branding"
            element={
              <Suspense fallback={<PageFallback />}>
                <BrandingSettingsPage />
              </Suspense>
            }
          />
          <Route
            path="/logs"
            element={
              <Suspense fallback={<PageFallback />}>
                <Logs />
              </Suspense>
            }
          />
          <Route
            path="/games"
            element={
              <Suspense
                fallback={
                  <Loader variant="skeleton-games" lines={10} text="Loading catalog..." />
                }
              >
                <GamesManagement />
              </Suspense>
            }
          />
          <Route
            path="/booking"
            element={
              <Suspense fallback={<PageFallback />}>
                <BookingsPage />
              </Suspense>
            }
          />
          <Route
            path="/booking/new"
            element={
              <Suspense
                fallback={
                  <Loader variant="skeleton-form" lines={3} text="Loading booking form..." />
                }
              >
                <CreateBookingPage />
              </Suspense>
            }
          />
          <Route
            path="/notifications"
            element={
              <Suspense fallback={<PageFallback />}>
                <NotificationsPage />
              </Suspense>
            }
          />
          <Route
            path="/tasks"
            element={
              <Suspense
                fallback={
                  <Loader variant="skeleton-card" lines={3} text="Loading task board..." />
                }
              >
                <TaskManager />
              </Suspense>
            }
          />
          <Route
            path="/hardware"
            element={
              <Suspense
                fallback={
                  <Loader variant="skeleton-card" lines={3} text="Loading hardware..." />
                }
              >
                <Hardware />
              </Suspense>
            }
          />
          <Route
            path="/devtools"
            element={
              <Suspense fallback={<PageFallback />}>
                <DeveloperToolsPage />
              </Suspense>
            }
          />
          <Route
            path="/logs/revenue"
            element={
              <Suspense
                fallback={
                  <Loader variant="skeleton-card" lines={2} text="Loading report..." />
                }
              >
                <DailyReport />
              </Suspense>
            }
          />
          <Route
            path="/pricing"
            element={
              <Suspense
                fallback={
                  <Loader variant="skeleton-form" lines={3} text="Loading pricing matrix..." />
                }
              >
                <PricingManagerPage />
              </Suspense>
            }
          />
          <Route
            path="/profile"
            element={
              <Suspense
                fallback={
                  <Loader variant="skeleton-form" lines={2} text="Loading profile..." />
                }
              >
                <Profile />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    );
  }

  return (
    <Routes>
      <Route
        path="/pricing/poster"
        element={
          <Suspense fallback={<FullScreenLoader />}>
            <RateCardPoster />
          </Suspense>
        }
      />
      <Route element={<RootLayout />}>
        <Route
          index
          element={
            <Suspense
              fallback={
                <Loader variant="skeleton-card" lines={6} text="Loading stations..." />
              }
            >
              <Dashboard />
            </Suspense>
          }
        />
        <Route
          path="/logs"
          element={
            <Suspense fallback={<PageFallback />}>
              <Logs />
            </Suspense>
          }
        />
        <Route
          path="/logs/revenue"
          element={
            <Suspense
              fallback={
                <Loader variant="skeleton-card" lines={2} text="Loading report..." />
              }
            >
              <DailyReport />
            </Suspense>
          }
        />
        <Route
          path="/booking"
          element={
            <Suspense fallback={<PageFallback />}>
              <BookingsPage />
            </Suspense>
          }
        />
        <Route
          path="/booking/new"
          element={
            <Suspense
              fallback={
                <Loader variant="skeleton-form" lines={3} text="Loading booking form..." />
              }
            >
              <CreateBookingPage />
            </Suspense>
          }
        />
        <Route
          path="/games"
          element={
            <Suspense
              fallback={
                <Loader variant="skeleton-card" lines={6} text="Loading catalog..." />
              }
            >
              <GamesManagement />
            </Suspense>
          }
        />
        <Route
          path="/pricing"
          element={
            <Suspense
              fallback={
                <Loader variant="skeleton-card" lines={4} text="Loading rates..." />
              }
            >
              <Pricing />
            </Suspense>
          }
        />
        <Route
          path="/tasks"
          element={
            <Suspense fallback={<PageFallback />}>
              <Tasks />
            </Suspense>
          }
        />
        <Route
          path="/hardware"
          element={
            <Suspense
              fallback={
                <Loader variant="skeleton-card" lines={3} text="Loading hardware..." />
              }
            >
              <Hardware />
            </Suspense>
          }
        />
        <Route
          path="/profile"
          element={
            <Suspense
              fallback={
                <Loader variant="skeleton-form" lines={2} text="Loading profile..." />
              }
            >
              <Profile />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrandingProvider>
      <SeasonalAmbientOverlay />
      <AuthProvider>
        <SnowmanWorkshop />
        <Router>
        <RouteTitleManager />
        <Routes>
          <Route path="/auth" element={<AuthenticatedAuthRoute />} />
          <Route
            path="/onboard"
            element={
              <Suspense fallback={<FullScreenLoader />}>
                <OnboardingPage />
              </Suspense>
            }
          />
          <Route
            path="/reset-password"
            element={
              <Suspense fallback={<FullScreenLoader />}>
                <ResetPassword />
              </Suspense>
            }
          />

          {/* Protected providers only mount after auth succeeds; keep order: Socket -> Notification -> Timer -> Pricing */}
          <Route element={<ProtectedRoute />}>
            <Route
              path="/*"
              element={
                <SocketProvider>
                  <NotificationProvider>
                    <TimerProvider>
                      <PricingProvider>
                        <GlobalErrorCatcher />
                        <ErrorBoundary>
                          <MainAppRoutes />
                        </ErrorBoundary>
                        <NotificationDrawer />
                        <ImportantNotificationModal />
                        <WhatsNewModal />
                      </PricingProvider>
                    </TimerProvider>
                  </NotificationProvider>
                </SocketProvider>
              }
            />
          </Route>
        </Routes>
      </Router>

      <Toaster
        position="top-center"
        containerStyle={{
          top: 80,
          right: 20,
        }}
        toastOptions={{
          duration: 4000,
          style: {
            background: "rgba(11, 14, 23, 0.85)",
            backdropFilter: "blur(20px) saturate(180%)",
            WebkitBackdropFilter: "blur(20px) saturate(180%)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            color: "#F8FAFC",
            fontFamily: '"JetBrains Mono", monospace',
            letterSpacing: "0.02em",
            fontSize: "12px",
            fontWeight: "600",
            padding: "10px 16px",
            borderRadius: "14px",
            boxShadow: "0 12px 36px rgba(0, 0, 0, 0.45)",
          },
          success: {
            iconTheme: { primary: "#00FF87", secondary: "#0b0e17" },
          },
          error: {
            iconTheme: { primary: "#FF0055", secondary: "#0b0e17" },
          },
        }}
      />
    </AuthProvider>
    </BrandingProvider>
  );
}
