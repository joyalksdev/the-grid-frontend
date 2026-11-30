// src/pages/Dashboard.jsx
import { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import ScreenCard from "../components/ui/ScreenCard";
import StartSessionModal from "../components/ui/StartSessionModal";
import CheckoutModal from "../components/ui/CheckoutModal";
import ExtendModal from "../components/ui/ExtendModal";
import Loader from "../components/ui/Loader";
import { useTimers } from "../context/TimerContext";
import { useSocket } from "../context/SocketContext";
import {
  Lightning,
  CheckCircle,
  ArrowClockwise,
} from "@phosphor-icons/react";

const FILTERS = [
  { value: "all", label: "All Stations" },
  { value: "occupied", label: "In Session" },
  { value: "available", label: "Available" },
];

function Stat({ icon: Icon, tone, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-border-divider bg-card-panel px-3.5 py-2.5 md:min-w-36">
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-lg ${tone}`}
      >
        <Icon size={16} weight="fill" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-wider text-sub">
          {label}
        </p>
        <p className="font-mono text-sm font-bold tabular-nums text-main">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const {
    screens,
    startSession,
    extendSession,
    checkoutSession,
    fetchScreens,
    loading,
    refreshing,
  } = useTimers();
  const { isConnected } = useSocket();

  const [selectedScreenId, setSelectedScreenId] = useState(null);
  const [activeModal, setActiveModal] = useState(null);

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
    setActiveModal(type);
  };

  const closeModal = () => {
    setActiveModal(null);
    setSelectedScreenId(null);
  };

  const handleStartSubmit = async (sessionData) => {
    await startSession(sessionData);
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

  const activeCount = screens.filter((s) => s.status === "occupied").length;
  const availableCount = screens.length - activeCount;

  const visibleScreens = screens.filter((s) =>
    filter === "all"
      ? true
      : filter === "occupied"
      ? s.status === "occupied"
      : s.status !== "occupied"
  );

  // Automatically close checkout/extend modals if the selected station is no longer occupied
  const isCheckoutOpen =
    activeModal === "checkout" && selectedScreen?.status === "occupied";
  const isExtendOpen =
    activeModal === "extend" && selectedScreen?.status === "occupied";
  const isStartOpen =
    activeModal === "start" && selectedScreen?.status !== "occupied";

  return (
    <div className="space-y-5 font-body text-main">
      {/* Header & Metrics */}
      <div className="flex flex-col justify-between gap-4 border-b border-border-divider pb-5 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-main">
              Stations
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                isConnected
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                  : "border-amber-400/30 bg-amber-400/10 text-amber-300"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  isConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                }`}
              />
              {isConnected ? "Live Sync" : "Syncing"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Live floor timers, session extensions, and checkout controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="grid flex-1 grid-cols-2 gap-2.5 sm:flex-initial md:flex">
            <Stat
              icon={Lightning}
              tone="bg-primary-cyan/10 text-primary-cyan"
              label="In Session"
              value={loading ? "…" : `${activeCount} / ${screens.length}`}
            />
            <Stat
              icon={CheckCircle}
              tone="bg-available/10 text-available"
              label="Available"
              value={loading ? "…" : `${availableCount} Free`}
            />
          </div>

          <button
            type="button"
            onClick={() => fetchScreens(true)}
            disabled={refreshing}
            title="Refresh live stations"
            aria-label="Refresh live stations"
            className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border-divider bg-card-panel px-3.5 font-mono text-xs font-semibold text-main transition-all hover:border-primary-cyan/40 hover:text-primary-cyan active:scale-95 touch-manipulation"
          >
            <ArrowClockwise
              size={15}
              weight="bold"
              className={refreshing ? "animate-spin text-primary-cyan" : ""}
            />
            <span className="hidden sm:inline">
              {refreshing ? "Syncing…" : "Refresh"}
            </span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Filter stations"
          className="grid flex-1 grid-cols-3 gap-1 rounded-xl border border-border-divider bg-card-panel p-1 sm:inline-grid sm:w-auto sm:flex-initial"
        >
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
              className={`h-8 cursor-pointer rounded-lg border px-3.5 text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan ${
                filter === value
                  ? "border-border-divider bg-app-bg text-main"
                  : "border-transparent text-sub hover:text-main"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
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
          {visibleScreens.map((screen) => (
            <ScreenCard
              key={screen.screenId || screen.id || screen._id}
              screen={screen}
              onStartSession={openModal("start")}
              onCheckoutPrompt={openModal("checkout")}
              onExtendPrompt={openModal("extend")}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      <StartSessionModal
        screen={selectedScreen}
        isOpen={isStartOpen}
        onClose={closeModal}
        onSubmit={handleStartSubmit}
      />

      <CheckoutModal
        screen={selectedScreen}
        isOpen={isCheckoutOpen}
        onClose={closeModal}
        onConfirm={handleCheckoutSubmit}
      />

      <ExtendModal
        screen={selectedScreen}
        isOpen={isExtendOpen}
        onClose={closeModal}
        onConfirm={handleExtendSubmit}
      />
    </div>
  );
}
