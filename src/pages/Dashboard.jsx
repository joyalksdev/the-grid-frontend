// src/pages/Dashboard.jsx
import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import ScreenCard from "../components/ui/ScreenCard";
import StartSessionModal from "../components/ui/StartSessionModal";
import CheckoutModal from "../components/ui/CheckoutModal";
import ExtendModal from "../components/ui/ExtendModal";
import TransferScreenModal from "../components/ui/TransferScreenModal";
import ConfirmModal from "../components/ui/ConfirmModal";
import ReassignScreenModal from "../components/bookings/ReassignScreenModal";
import EditBookingModal from "../components/bookings/EditBookingModal";
import StaffFloorWidgets from "../components/dashboard/StaffFloorWidgets";
import Loader from "../components/ui/Loader";
import { useTimers } from "../context/TimerContext";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import { bookingService } from "../services/bookingService";
import { notify } from "../utils/toastController";
import { formatINR } from "../utils/format";
import {
  getTodayISTDateStr,
  getScreenReservationState,
  format12HourTime,
} from "../utils/bookingSlots";
import { ArrowClockwise, SlidersHorizontal } from "@phosphor-icons/react";

const FILTERS = [
  { value: "all", label: "All Stations" },
  { value: "occupied", label: "In Session" },
  { value: "available", label: "Available" },
];

const DEFAULT_STAFF_PREFS = {
  showTasks: true,
  showBookings: true,
  showQuickActions: false,
};

const WIDGET_OPTIONS = [
  {
    key: "showTasks",
    label: "Floor Tasks",
    hint: "Pending checklists with 1-click Done",
  },
  {
    key: "showBookings",
    label: "Today's Bookings",
    hint: "Upcoming reserved slots for today",
  },
  {
    key: "showQuickActions",
    label: "Quick Shortcuts",
    hint: "1-tap links for Booking, Rates, Logs",
  },
];

function loadDashboardPrefs(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_STAFF_PREFS;
    return { ...DEFAULT_STAFF_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STAFF_PREFS;
  }
}

export default function Dashboard() {
  const {
    screens,
    startSession,
    extendSession,
    transferSession,
    recordEarlyPayment,
    cancelSession,
    checkoutSession,
    fetchScreens,
    loading,
    refreshing,
  } = useTimers();
  const { isConnected, socket } = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [todaysBookings, setTodaysBookings] = useState([]);
  const [clockMs, setClockMs] = useState(() => Date.now());
  const [checkingInBookingId, setCheckingInBookingId] = useState(null);
  const [editTargetBooking, setEditTargetBooking] = useState(null);
  const [reassignTargetBooking, setReassignTargetBooking] = useState(null);
  const [releaseTargetBooking, setReleaseTargetBooking] = useState(null);

  const fetchTodaysBookings = useCallback(async () => {
    try {
      const todayIST = getTodayISTDateStr();
      const data = await bookingService.getBookings({ date: todayIST });
      const list = Array.isArray(data) ? data : data?.bookings || [];
      setTodaysBookings(list);
    } catch {
      // Keep previous list if offline
    }
  }, []);

  // Load today's bookings & tick every 15s so T-5m slot locks activate automatically on time
  useEffect(() => {
    let active = true;
    bookingService
      .getBookings({ date: getTodayISTDateStr() })
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : data?.bookings || [];
        setTodaysBookings(list);
      })
      .catch(() => {});
    const tickId = setInterval(() => setClockMs(Date.now()), 15000);
    return () => {
      active = false;
      clearInterval(tickId);
    };
  }, []);

  useEffect(() => {
    const onGlobalRefresh = () => fetchTodaysBookings();
    window.addEventListener("grid:refresh-app", onGlobalRefresh);
    if (!socket) {
      return () => window.removeEventListener("grid:refresh-app", onGlobalRefresh);
    }
    socket.on("booking_created", fetchTodaysBookings);
    socket.on("booking_updated", fetchTodaysBookings);
    socket.on("booking_deleted", fetchTodaysBookings);
    socket.on("slot_locked", fetchTodaysBookings);
    socket.on("slot_unlocked", fetchTodaysBookings);
    return () => {
      window.removeEventListener("grid:refresh-app", onGlobalRefresh);
      socket.off("booking_created", fetchTodaysBookings);
      socket.off("booking_updated", fetchTodaysBookings);
      socket.off("booking_deleted", fetchTodaysBookings);
      socket.off("slot_locked", fetchTodaysBookings);
      socket.off("slot_unlocked", fetchTodaysBookings);
    };
  }, [socket, fetchTodaysBookings]);

  const isStaffWorkspace = !["admin", "owner"].includes(user?.role);
  const prefsStorageKey = `grid_staff_dashboard_prefs_${user?._id || "default"}`;

  const [widgetPrefs, setWidgetPrefs] = useState(() =>
    loadDashboardPrefs(prefsStorageKey)
  );
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const customizeRef = useRef(null);

  useEffect(() => {
    if (!customizeOpen) return;
    const onPointerDown = (e) => {
      if (customizeRef.current && !customizeRef.current.contains(e.target)) {
        setCustomizeOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setCustomizeOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [customizeOpen]);

  const toggleWidget = (key) => {
    setWidgetPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(prefsStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const resetWidgetPrefs = () => {
    setWidgetPrefs(DEFAULT_STAFF_PREFS);
    try {
      localStorage.setItem(prefsStorageKey, JSON.stringify(DEFAULT_STAFF_PREFS));
    } catch {
      // Ignore storage errors
    }
  };

  const [selectedScreenId, setSelectedScreenId] = useState(null);
  const [activeModal, setActiveModal] = useState(null);
  const [modalKey, setModalKey] = useState(0);

  const [params, setParams] = useSearchParams();
  const raw = params.get("filter");
  const filter = raw === "occupied" || raw === "available" ? raw : "all";
  const setFilter = (value) =>
    setParams(value === "all" ? {} : { filter: value }, { replace: true });

  // Derive selectedScreen live from screens so if another device checks out the station,
  // the modal immediately sees the updated status
  const selectedScreen = useMemo(() => {
    if (selectedScreenId === null || selectedScreenId === undefined) return null;
    return (
      screens.find(
        (s) =>
          String(s.screenId ?? s.id ?? s._id) === String(selectedScreenId)
      ) || null
    );
  }, [screens, selectedScreenId]);

  const openModal = (type) => (screenId) => {
    setSelectedScreenId(screenId);
    setModalKey((k) => k + 1);
    setActiveModal(type);
  };

  const closeModal = () => {
    setActiveModal(null);
    setSelectedScreenId(null);
  };

  const handleStartSubmit = async (sessionData) => {
    const { openEarlyPayment, ...startPayload } = sessionData;
    await startSession(startPayload);
    if (openEarlyPayment) {
      setModalKey((k) => k + 1);
      setActiveModal("early_payment");
      return;
    }
    closeModal();
  };

  const handleEarlyPaymentSubmit = async (paymentData) => {
    await recordEarlyPayment(paymentData);
    closeModal();
  };

  const handleCancelConfirm = async () => {
    if (selectedScreenId === null || selectedScreenId === undefined) return;
    await cancelSession(selectedScreenId, "Started by mistake");
    closeModal();
  };

  const handleCheckoutSubmit = async (checkoutData) => {
    await checkoutSession(checkoutData);
    closeModal();
  };

  const handleExtendSubmit = async ({ screenId, additionalMinutes }) => {
    await extendSession(screenId, additionalMinutes);
    closeModal();
  };

  const handleTransferSubmit = async (sourceScreenId, targetScreenId) => {
    await transferSession(sourceScreenId, targetScreenId);
    fetchTodaysBookings();
    closeModal();
  };

  const handleCheckInBooking = async (booking) => {
    if (!booking?._id || checkingInBookingId) return;
    setCheckingInBookingId(booking._id);
    try {
      const res = await bookingService.checkInBooking(booking._id);
      notify.success(
        res?.message || `Started session for ${booking.customerName}`
      );
      await Promise.all([fetchScreens(true), fetchTodaysBookings()]);
    } catch (err) {
      notify.error(
        err?.response?.data?.error || "Could not check in booking"
      );
    } finally {
      setCheckingInBookingId(null);
    }
  };

  const handleReleaseBookingConfirm = async () => {
    if (!releaseTargetBooking?._id) return;
    try {
      const res = await bookingService.releaseBookingSlot(
        releaseTargetBooking._id,
        "No-show / slot released from Stations"
      );
      notify.success(res?.message || "Slot unlocked");
      fetchTodaysBookings();
    } catch (err) {
      notify.error(err?.response?.data?.error || "Could not release slot");
    } finally {
      setReleaseTargetBooking(null);
    }
  };

  const handleViewBooking = (bookingId) => {
    navigate(bookingId ? `/booking?highlight=${bookingId}` : "/booking");
  };

  const reservationMap = useMemo(() => {
    const map = {};
    screens.forEach((scr) => {
      const key = String(scr.screenId ?? scr.id ?? scr._id);
      map[key] = getScreenReservationState(scr, todaysBookings, clockMs);
    });
    return map;
  }, [screens, todaysBookings, clockMs]);

  const selectedScreenBookings = useMemo(() => {
    if (!selectedScreen) return [];
    const key = String(selectedScreen.screenId ?? selectedScreen.id ?? selectedScreen._id);
    return reservationMap[key]?.allTodayForScreen || [];
  }, [selectedScreen, reservationMap]);

  const activeCount = screens.filter((s) => s.status === "occupied").length;
  const lockedCount = screens.filter((s) => {
    if (s.status === "occupied") return false;
    const key = String(s.screenId ?? s.id ?? s._id);
    return Boolean(reservationMap[key]?.lockedBooking);
  }).length;
  const availableCount = screens.length - activeCount;

  const visibleScreens = screens.filter((s) =>
    filter === "all"
      ? true
      : filter === "occupied"
      ? s.status === "occupied"
      : s.status !== "occupied"
  );

  // Automatically close occupied-only modals if the selected station is no longer occupied
  const isCheckoutOpen =
    (activeModal === "checkout" || activeModal === "early_payment") &&
    selectedScreen?.status === "occupied";
  const isExtendOpen =
    activeModal === "extend" && selectedScreen?.status === "occupied";
  const isTransferOpen =
    activeModal === "transfer" && selectedScreen?.status === "occupied";
  const isCancelOpen =
    activeModal === "cancel" && selectedScreen?.status === "occupied";
  const isStartOpen =
    activeModal === "start" && selectedScreen?.status !== "occupied";

  return (
    <div className="space-y-5 font-body text-main">
      {/* Header & Unified Telemetry Strip */}
      <div className="flex flex-col justify-between gap-3.5 border-b border-white/[0.07] pb-4 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Stations
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                isConnected
                  ? "border-available/25 bg-available/10 text-available"
                  : "border-warning/30 bg-warning/10 text-warning"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  isConnected ? "bg-available" : "bg-warning animate-pulse"
                }`}
              />
              {isConnected ? "Live Sync" : "Reconnecting"}
            </span>
          </div>
          <p className="mt-1 text-xs text-sub">
            Floor timers, session extensions, and checkout controls.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex h-9.5 flex-1 items-center divide-x divide-white/[0.08] overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:flex-initial">
            <div className="flex flex-1 items-center justify-center gap-2 px-3.5 sm:flex-initial">
              <span className="size-1.5 rounded-full bg-primary-cyan" />
              <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
                Active
              </span>
              <span className="font-mono text-xs font-bold tabular-nums text-main">
                {loading ? "..." : `${activeCount}/${screens.length}`}
              </span>
            </div>
            <div className="flex flex-1 items-center justify-center gap-2 px-3.5 sm:flex-initial">
              <span className="size-1.5 rounded-full bg-available" />
              <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
                Free
              </span>
              <span className="font-mono text-xs font-bold tabular-nums text-available">
                {loading ? "..." : availableCount}
              </span>
            </div>
            {lockedCount > 0 && (
              <div className="flex flex-1 items-center justify-center gap-2 px-3.5 sm:flex-initial">
                <span className="size-1.5 rounded-full bg-amber-400" />
                <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
                  Locked
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-amber-300">
                  {lockedCount}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              fetchScreens(true);
              fetchTodaysBookings();
            }}
            disabled={refreshing}
            title="Refresh live stations"
            aria-label="Refresh live stations"
            className="inline-flex h-9.5 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 font-mono text-xs font-semibold text-sub transition-colors hover:border-white/[0.18] hover:text-main active:scale-[0.98] touch-manipulation"
          >
            <ArrowClockwise
              size={14}
              weight="bold"
              className={refreshing ? "animate-spin text-primary-cyan" : ""}
            />
            <span className="hidden sm:inline">
              {refreshing ? "Syncing" : "Refresh"}
            </span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Filter stations"
          className="inline-grid w-full grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-[#090c14] p-1 sm:w-auto"
        >
          {FILTERS.map(({ value, label }) => {
            const active = filter === value;
            const count =
              value === "all"
                ? screens.length
                : value === "occupied"
                ? activeCount
                : availableCount;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={active}
                className={`relative flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors duration-150 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/70 ${
                  active ? "text-main" : "text-sub hover:text-main"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="stations-filter-pill"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-0 rounded-lg bg-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                  />
                )}
                <span className="relative z-10">{label}</span>
                {!loading && (
                  <span
                    className={`relative z-10 font-mono text-[10px] tabular-nums ${
                      active ? "text-primary-cyan" : "text-sub/70"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Per-Staff Dashboard Customization Popover (Staff Workspace Only) */}
        {isStaffWorkspace && (
          <div className="relative" ref={customizeRef}>
            <button
              type="button"
              onClick={() => setCustomizeOpen((o) => !o)}
              aria-expanded={customizeOpen}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 font-mono text-xs font-semibold transition-colors active:scale-[0.98] ${
                customizeOpen
                  ? "border-primary-cyan/40 bg-primary-cyan/10 text-primary-cyan"
                  : "border-white/[0.08] bg-[#0b0e17] text-sub hover:border-white/[0.18] hover:text-main"
              }`}
            >
              <SlidersHorizontal size={14} weight="bold" aria-hidden="true" />
              <span className="hidden sm:inline">Customize</span>
            </button>

            <AnimatePresence>
              {customizeOpen && (
                <motion.div
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", damping: 30, stiffness: 440 }
                  }
                  style={{ transformOrigin: "top right" }}
                  className="absolute right-0 z-40 mt-2 w-68 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0b0e17]/95 shadow-[0_24px_60px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#070910]/85 px-3.5 py-2.5">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-main">
                      Dashboard Layout
                    </span>
                    <button
                      type="button"
                      onClick={resetWidgetPrefs}
                      className="cursor-pointer font-mono text-[10px] text-sub transition-colors hover:text-primary-cyan"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="divide-y divide-white/[0.05] p-1.5">
                    {WIDGET_OPTIONS.map(({ key, label, hint }) => {
                      const enabled = Boolean(widgetPrefs[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          onClick={() => toggleWidget(key)}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/[0.04]"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-main">{label}</p>
                            <p className="text-[10px] text-sub">{hint}</p>
                          </div>
                          <span
                            aria-hidden="true"
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                              enabled
                                ? "border-primary-cyan/40 bg-primary-cyan/25"
                                : "border-white/[0.1] bg-[#070910]"
                            }`}
                          >
                            <span
                              className={`inline-block size-3.5 rounded-full transition-transform ${
                                enabled
                                  ? "translate-x-4 bg-primary-cyan"
                                  : "translate-x-0.5 bg-sub/60"
                              }`}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Cards / Skeletons / Empty State */}
      {loading ? (
        <Loader variant="skeleton-card" lines={6} />
      ) : visibleScreens.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-divider bg-card-panel/30 px-6 py-12 text-center">
          <p className="text-xs font-semibold text-main">
            {screens.length === 0
              ? "No stations configured."
              : "No stations match this filter."}
          </p>
          {screens.length > 0 && (
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="mt-2 cursor-pointer text-xs font-semibold text-primary-cyan hover:underline focus-visible:outline-none"
            >
              Show All Stations
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleScreens.map((screen) => {
            const key = String(screen.screenId ?? screen.id ?? screen._id);
            return (
              <ScreenCard
                key={key}
                screen={screen}
                reservationState={reservationMap[key]}
                checkingInBookingId={checkingInBookingId}
                onStartSession={openModal("start")}
                onCheckoutPrompt={openModal("checkout")}
                onExtendPrompt={openModal("extend")}
                onTransferPrompt={openModal("transfer")}
                onEarlyPaymentPrompt={openModal("early_payment")}
                onCancelPrompt={openModal("cancel")}
                onCheckInBooking={handleCheckInBooking}
                onEditBooking={(b) => setEditTargetBooking(b)}
                onReassignBooking={(b) => setReassignTargetBooking(b)}
                onReleaseBooking={(b) => setReleaseTargetBooking(b)}
                onViewBooking={handleViewBooking}
              />
            );
          })}
        </div>
      )}

      {/* Optional Customizable Floor Widgets (Staff Workspace Only) */}
      {isStaffWorkspace && (
        <StaffFloorWidgets
          prefs={widgetPrefs}
          screens={screens}
          checkingInBookingId={checkingInBookingId}
          onCheckInBooking={handleCheckInBooking}
          onReassignBooking={(b) => setReassignTargetBooking(b)}
        />
      )}

      {/* Modals */}
      <StartSessionModal
        screen={selectedScreen}
        screenBookings={selectedScreenBookings}
        isOpen={isStartOpen}
        onClose={closeModal}
        onSubmit={handleStartSubmit}
        modalKey={modalKey}
      />

      <CheckoutModal
        screen={selectedScreen}
        isOpen={isCheckoutOpen}
        onClose={closeModal}
        mode={activeModal === "early_payment" ? "early_payment" : "checkout"}
        onConfirm={
          activeModal === "early_payment"
            ? handleEarlyPaymentSubmit
            : handleCheckoutSubmit
        }
        modalKey={modalKey}
      />

      <ExtendModal
        screen={selectedScreen}
        screenBookings={selectedScreenBookings}
        isOpen={isExtendOpen}
        onClose={closeModal}
        onConfirm={handleExtendSubmit}
        onTransferRequested={() => {
          setModalKey((k) => k + 1);
          setActiveModal("transfer");
        }}
        modalKey={modalKey}
      />

      <TransferScreenModal
        screen={selectedScreen}
        screens={screens}
        todaysBookings={todaysBookings}
        isOpen={isTransferOpen}
        onClose={closeModal}
        onConfirm={handleTransferSubmit}
      />

      <ConfirmModal
        isOpen={isCancelOpen}
        onClose={closeModal}
        onConfirm={handleCancelConfirm}
        danger
        title="Cancel & Undo Session?"
        message={
          selectedScreen?.activeSession?.bookingId
            ? `Undo ${selectedScreen?.activeSession?.player || "player"}'s check-in on ${selectedScreen?.name}? The station will return to Available and the booking (${selectedScreen.activeSession.bookingCode || "confirmed"}) will be restored to Confirmed.`
            : selectedScreen?.activeSession?.isPrepaid
            ? `Undo ${selectedScreen?.activeSession?.player || "Guest"}'s session on ${selectedScreen?.name}? Note: ${formatINR(selectedScreen.activeSession.paidAmount)} early payment was recorded - refund if needed. No revenue log will be created.`
            : `Undo ${selectedScreen?.activeSession?.player || "Guest"}'s session on ${selectedScreen?.name}? The station will immediately return to Available without logging revenue.`
        }
        confirmText="Cancel Session"
        cancelText="Keep Running"
      />

      <EditBookingModal
        isOpen={Boolean(editTargetBooking)}
        onClose={() => setEditTargetBooking(null)}
        booking={editTargetBooking}
        screens={screens}
        onSaved={() => fetchTodaysBookings()}
      />

      <ReassignScreenModal
        isOpen={Boolean(reassignTargetBooking)}
        onClose={() => setReassignTargetBooking(null)}
        booking={reassignTargetBooking}
        screens={screens}
        onSuccess={() => fetchTodaysBookings()}
      />

      <ConfirmModal
        isOpen={Boolean(releaseTargetBooking)}
        onClose={() => setReleaseTargetBooking(null)}
        onConfirm={handleReleaseBookingConfirm}
        danger
        title="Release Reserved Slot?"
        message={
          releaseTargetBooking
            ? `Release ${releaseTargetBooking.customerName}'s ${format12HourTime(releaseTargetBooking.startTime)} reservation on ${releaseTargetBooking.station}? The screen will unlock immediately and the booking will be marked Cancelled (No-Show).`
            : ""
        }
        confirmText="Release Slot"
        cancelText="Keep Locked"
      />
    </div>
  );
}
