// src/pages/admin/DeveloperToolsPage.jsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import {
  TerminalWindow,
  Pulse,
  Bug,
  MagnifyingGlass,
  ArrowClockwise,
  CheckCircle,
  Trash,
  Eye,
  DownloadSimple,
  ArrowsClockwise,
  HardDrives,
  LockKey,
  Users,
  X,
  GitCommit,
} from "@phosphor-icons/react";
import { serviceLogService } from "../../services/serviceLogService";
import { useSocket } from "../../context/SocketContext";
import { notify } from "../../utils/toastController";
import { APP_VERSION_LABEL, openWhatsNewModal } from "../../config/releases";
import Sheet, { FOCUS } from "../../components/ui/Sheet";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Loader from "../../components/ui/Loader";

const VIEW_TABS = [
  { id: "audit", label: "Live App Activity & Audit", icon: Pulse },
  { id: "errors", label: "Error Catcher", icon: Bug },
  { id: "diagnostics", label: "System & Socket Tools", icon: TerminalWindow },
];

const AUDIT_CATEGORY_FILTERS = [
  { id: "all", label: "All Events" },
  { id: "deletions", label: "Deletions & Archives" },
  { id: "logs", label: "Session Logs" },
  { id: "users", label: "Team & Access" },
  { id: "bookings", label: "Bookings" },
  { id: "tasks", label: "Tasks" },
  { id: "pricing", label: "Pricing" },
  { id: "games", label: "Games" },
  { id: "screens", label: "Stations" },
  { id: "auth", label: "Auth" },
];

const SEVERITY_META = {
  critical: {
    label: "Critical",
    badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    dot: "bg-rose-400",
  },
  danger: {
    label: "Deletion / Revoke",
    badge: "border-rose-500/35 bg-rose-500/12 text-rose-300",
    dot: "bg-rose-400",
  },
  warning: {
    label: "Change / Edit",
    badge: "border-amber-400/35 bg-amber-400/12 text-amber-300",
    dot: "bg-amber-400",
  },
  success: {
    label: "Created / Done",
    badge: "border-emerald-400/35 bg-emerald-400/12 text-emerald-300",
    dot: "bg-emerald-400",
  },
  info: {
    label: "Activity",
    badge: "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan",
    dot: "bg-primary-cyan",
  },
};

function formatUptime(seconds = 0) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function formatTimeAgo(dateStr) {
  if (!dateStr) return "N/A";
  const d = new Date(dateStr);
  const ms = d.getTime();
  if (isNaN(ms)) return "N/A";
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function EventInspectorSheet({ log, onClose, onDelete }) {
  if (!log) return null;

  const sev = SEVERITY_META[log.severity] || SEVERITY_META.info;
  const actor =
    log.actorName ||
    (log.servicedBy?.username
      ? `@${log.servicedBy.username}`
      : log.servicedBy?.name) ||
    "System";

  const exactTime = log.createdAt
    ? new Date(log.createdAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    : "N/A";

  const hasMetadata =
    log.metadata &&
    typeof log.metadata === "object" &&
    Object.keys(log.metadata).length > 0;

  return (
    <Sheet
      isOpen={Boolean(log)}
      onClose={onClose}
      title={log.eventType || log.tagId || "Event Inspector"}
      description={`Tag ${log.tagId} · Recorded at ${exactTime}`}
      footer={
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onDelete(log)}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 font-mono text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            <Trash size={14} />
            <span>Delete Entry</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 cursor-pointer rounded-xl bg-white px-5 font-mono text-xs font-bold text-[#05070E] hover:bg-white/90"
          >
            Close
          </button>
        </div>
      }
    >
      <div className="space-y-4 font-body text-xs">
        <div className="rounded-2xl border border-white/[0.08] bg-[#070910] p-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${sev.badge}`}
            >
              <span className={`size-1.5 rounded-full ${sev.dot}`} />
              {log.eventType || sev.label}
            </span>
            <span className="rounded-full border border-white/[0.08] bg-[#0b0e17] px-2 py-0.5 uppercase text-sub">
              {log.category || "system"}
            </span>
            {log.targetId && (
              <span className="rounded-full border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 font-bold text-primary-cyan">
                Target: {log.targetId}
              </span>
            )}
          </div>

          <h3 className="text-sm font-semibold text-main">
            {log.issueDescription}
          </h3>
          {log.actionTaken && (
            <p className="text-xs leading-relaxed text-sub">
              {log.actionTaken}
            </p>
          )}
        </div>

        {/* Metadata Ledger */}
        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070910] font-mono text-xs">
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-sub">Actor</span>
            <span className="font-semibold text-main">{actor}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-sub">Timestamp</span>
            <span className="text-main">{exactTime}</span>
          </div>
          {log.targetModel && (
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-sub">Model / Collection</span>
              <span className="text-primary-cyan">{log.targetModel}</span>
            </div>
          )}
          {log.metadata?.method && (
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-sub">HTTP Endpoint</span>
              <span className="text-main">
                {log.metadata.method} {log.metadata.path}
              </span>
            </div>
          )}
        </div>

        {/* Full JSON Snapshot / Deleted Record / Before-After Diff / Stack Trace */}
        {hasMetadata && (
          <div className="space-y-1.5">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-sub">
              Payload Snapshot / Diff / Stack Trace
            </span>
            <pre className="max-h-80 overflow-auto rounded-2xl border border-white/[0.08] bg-[#070910] p-4 font-mono text-[11px] leading-relaxed text-emerald-300">
              {JSON.stringify(log.metadata, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </Sheet>
  );
}

export default function DeveloperToolsPage() {
  const { socket, isConnected, onlineUserIds } = useSocket();

  const [activeTab, setActiveTab] = useState("audit");
  const [logs, setLogs] = useState([]);
  const [telemetry, setTelemetry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [inspectedLog, setInspectedLog] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [runningRollover, setRunningRollover] = useState(false);
  const [sendingTestError, setSendingTestError] = useState(false);

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [logsData, telemetryData] = await Promise.all([
        serviceLogService.getServiceLogs({ limit: 200 }),
        serviceLogService.getDeveloperTelemetry(),
      ]);
      setLogs(Array.isArray(logsData) ? logsData : []);
      setTelemetry(telemetryData || null);
    } catch (err) {
      if (!silent) {
        notify.error(
          err.response?.data?.message || "Failed to load developer console"
        );
      }
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      serviceLogService.getServiceLogs({ limit: 200 }),
      serviceLogService.getDeveloperTelemetry(),
    ])
      .then(([logsData, telemetryData]) => {
        if (!active) return;
        setLogs(Array.isArray(logsData) ? logsData : []);
        setTelemetry(telemetryData || null);
      })
      .catch((err) => {
        if (active) {
          notify.error(
            err.response?.data?.message || "Failed to load developer console"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Real-time Socket.IO subscription for instant app activity & error streaming
  useEffect(() => {
    if (!socket) return;

    const handleLogCreated = (newLog) => {
      setLogs((prev) => {
        if (prev.some((l) => l._id === newLog._id)) return prev;
        return [newLog, ...prev];
      });
    };

    const handleLogUpdated = (updatedLog) => {
      setLogs((prev) =>
        prev.map((l) => (l._id === updatedLog._id ? updatedLog : l))
      );
    };

    const handleLogDeleted = ({ id }) => {
      setLogs((prev) => prev.filter((l) => l._id !== id));
    };

    const handleLogsCleared = () => {
      fetchAll(true);
    };

    const handlePresenceRefresh = () => {
      serviceLogService
        .getDeveloperTelemetry()
        .then((data) => {
          if (data) setTelemetry(data);
        })
        .catch(() => {});
    };

    socket.on("service_log_created", handleLogCreated);
    socket.on("service_log_updated", handleLogUpdated);
    socket.on("service_log_deleted", handleLogDeleted);
    socket.on("service_logs_cleared", handleLogsCleared);
    socket.on("user_presence_changed", handlePresenceRefresh);
    window.addEventListener("grid:refresh-app", handleLogsCleared);

    return () => {
      socket.off("service_log_created", handleLogCreated);
      socket.off("service_log_updated", handleLogUpdated);
      socket.off("service_log_deleted", handleLogDeleted);
      socket.off("service_logs_cleared", handleLogsCleared);
      socket.off("user_presence_changed", handlePresenceRefresh);
      window.removeEventListener("grid:refresh-app", handleLogsCleared);
    };
  }, [socket, fetchAll]);

  const metrics = useMemo(() => {
    const deletionsAndChanges = logs.filter(
      (l) =>
        l.severity === "danger" ||
        l.severity === "warning" ||
        /DELETED|EDITED|ARCHIVED|REVOKED|RESET|UPDATED/i.test(l.eventType || "")
    ).length;

    const errorLogs = logs.filter(
      (l) => l.category === "error" || l.severity === "critical"
    );

    const unresolvedErrors = errorLogs.filter(
      (l) => l.status !== "resolved"
    ).length;

    return {
      totalEvents: logs.length,
      deletionsAndChanges,
      totalErrors: errorLogs.length,
      unresolvedErrors,
    };
  }, [logs]);

  const filteredAuditLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (categoryFilter === "deletions") {
        const isDel =
          l.severity === "danger" ||
          /DELETED|ARCHIVED|REVOKED|RESET/i.test(l.eventType || "");
        if (!isDel) return false;
      } else if (categoryFilter !== "all" && l.category !== categoryFilter) {
        return false;
      }

      if (q) {
        const matchTitle = (l.issueDescription || "").toLowerCase().includes(q);
        const matchDetails = (l.actionTaken || "").toLowerCase().includes(q);
        const matchEvent = (l.eventType || "").toLowerCase().includes(q);
        const matchActor = (
          l.actorName ||
          l.servicedBy?.username ||
          l.servicedBy?.name ||
          ""
        )
          .toLowerCase()
          .includes(q);
        const matchTarget = (l.targetId || "").toLowerCase().includes(q);
        if (
          !matchTitle &&
          !matchDetails &&
          !matchEvent &&
          !matchActor &&
          !matchTarget
        ) {
          return false;
        }
      }
      return true;
    });
  }, [logs, categoryFilter, searchQuery]);

  const errorCatcherLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      const isErr = l.category === "error" || l.severity === "critical";
      if (!isErr) return false;
      if (!q) return true;
      return (
        (l.issueDescription || "").toLowerCase().includes(q) ||
        (l.actionTaken || "").toLowerCase().includes(q) ||
        (l.eventType || "").toLowerCase().includes(q)
      );
    });
  }, [logs, searchQuery]);

  const handleMarkErrorResolved = async (log) => {
    try {
      await serviceLogService.updateServiceLog(log._id, {
        status: log.status === "resolved" ? "reported" : "resolved",
      });
      notify.success(
        log.status === "resolved" ? "Reopened error" : "Marked error resolved"
      );
    } catch {
      notify.error("Failed to update error status");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await serviceLogService.deleteServiceLog(deleteTarget._id);
      notify.success(`Deleted ${deleteTarget.tagId}`);
      if (inspectedLog?._id === deleteTarget._id) {
        setInspectedLog(null);
      }
      setDeleteTarget(null);
    } catch {
      notify.error("Failed to delete log entry");
    }
  };

  const handleTriggerTestError = async () => {
    setSendingTestError(true);
    try {
      await serviceLogService.reportClientError({
        errorName: "SimulatedDevTestError",
        message:
          "Diagnostic test exception triggered from Developer Error Catcher",
        stack:
          "SimulatedDevTestError: Diagnostic test exception\n    at DeveloperToolsPage (/src/pages/admin/DeveloperToolsPage.jsx:390:15)",
        route: "/devtools",
        userAgent: navigator.userAgent,
        source: "developer_test_probe",
      });
      notify.success("Captured test exception in real time via Socket.IO");
    } catch {
      notify.error("Failed to trigger test error");
    } finally {
      setSendingTestError(false);
    }
  };

  const handleClearResolvedErrors = async () => {
    try {
      const res = await serviceLogService.clearServiceLogs("resolved");
      notify.success(res.message || "Cleared resolved logs");
    } catch {
      notify.error("Failed to clear logs");
    }
  };

  const handleExportAuditJson = () => {
    const blob = new Blob([JSON.stringify(filteredAuditLogs, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `the-grid-audit-logs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify.success("Exported audit trail JSON");
  };

  const handleManualRollover = async () => {
    setRunningRollover(true);
    try {
      const res = await serviceLogService.triggerRolloverCheck();
      notify.success(res.message || "Task rollover verified");
      fetchAll(true);
    } catch {
      notify.error("Failed to trigger task rollover");
    } finally {
      setRunningRollover(false);
    }
  };

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3.5 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Developer Tools
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                isConnected
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-300"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  isConnected ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
                }`}
              />
              {isConnected ? "Socket Stream Live" : "Reconnecting"}
            </span>
            <button
              type="button"
              onClick={openWhatsNewModal}
              title="Open release notes"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primary-cyan/25 bg-primary-cyan/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-primary-cyan transition-colors hover:border-primary-cyan/45 hover:bg-primary-cyan/15"
            >
              <GitCommit size={13} weight="bold" aria-hidden="true" />
              <span>UI {APP_VERSION_LABEL}</span>
              {telemetry?.runtime?.apiVersion && (
                <>
                  <span className="text-primary-cyan/50">·</span>
                  <span>API v{telemetry.runtime.apiVersion}</span>
                </>
              )}
            </button>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Real-time application activity audit trail, deletion &amp; mutation snapshots, and runtime error catcher.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchAll(true)}
            title="Refresh logs"
            className={`grid size-8.5 cursor-pointer place-items-center rounded-xl border border-white/[0.08] bg-[#0b0e17] text-sub transition-colors hover:border-white/[0.18] hover:text-main ${FOCUS}`}
          >
            <ArrowClockwise
              size={15}
              className={refreshing ? "animate-spin text-primary-cyan" : ""}
            />
          </button>

          <button
            type="button"
            onClick={handleExportAuditJson}
            className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 font-mono text-xs font-semibold text-main transition-colors hover:border-white/[0.18] ${FOCUS}`}
          >
            <DownloadSimple size={14} weight="bold" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Vercel 1px Hairline Summary Ledger */}
      <section className="grid grid-cols-2 divide-x divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:grid-cols-4 sm:divide-y-0">
        <div className="p-3.5 sm:p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Recorded App Events
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-main sm:text-2xl">
            {metrics.totalEvents}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveTab("audit");
            setCategoryFilter((prev) =>
              prev === "deletions" ? "all" : "deletions"
            );
          }}
          className="cursor-pointer p-3.5 text-left transition-colors hover:bg-white/[0.02] sm:p-4"
        >
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Deletions &amp; Changes
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-300 sm:text-2xl">
            {metrics.deletionsAndChanges}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("errors")}
          className="cursor-pointer p-3.5 text-left transition-colors hover:bg-white/[0.02] sm:p-4"
        >
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Error Catcher
          </span>
          <p
            className={`mt-1 font-mono text-xl font-bold tabular-nums sm:text-2xl ${
              metrics.unresolvedErrors > 0
                ? "text-rose-400"
                : "text-emerald-400"
            }`}
          >
            {metrics.unresolvedErrors}
            <span className="ml-1.5 text-xs font-normal text-sub">
              open / {metrics.totalErrors} caught
            </span>
          </p>
        </button>

        <div className="p-3.5 sm:p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Live Presence &amp; Uptime
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-primary-cyan sm:text-2xl">
            {onlineUserIds.length} online
            <span className="ml-1.5 text-xs font-normal text-sub">
              · {formatUptime(telemetry?.runtime?.uptimeSeconds || 0)}
            </span>
          </p>
        </div>
      </section>

      {/* Primary View Switcher + Search */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          className="inline-flex flex-wrap items-center gap-0.5 self-start rounded-xl border border-white/[0.08] bg-[#090c14] p-1"
        >
          {VIEW_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.id)}
                className={`relative flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                  active ? "text-main" : "text-sub hover:text-main"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="devToolsMainTab"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-lg border border-white/[0.1] bg-white/[0.08]"
                  />
                )}
                <Icon
                  size={14}
                  weight={active ? "bold" : "regular"}
                  className={`relative z-10 ${
                    active ? "text-primary-cyan" : ""
                  }`}
                />
                <span className="relative z-10">{t.label}</span>
                {t.id === "errors" && metrics.unresolvedErrors > 0 && (
                  <span className="relative z-10 rounded-full bg-rose-500/20 px-1.5 py-0.2 font-mono text-[9px] font-bold text-rose-300">
                    {metrics.unresolvedErrors}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab !== "diagnostics" && (
          <div className="relative flex-1 lg:max-w-sm">
            <MagnifyingGlass
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
            />
            <input
              type="search"
              placeholder="Search event, @actor, LOG-ID, or details..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`h-9.5 w-full rounded-xl border border-white/[0.08] bg-[#0b0e17] pl-9.5 pr-9 text-xs text-main placeholder:text-sub/60 focus:border-white/[0.2] focus:outline-none ${FOCUS}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-sub hover:text-main"
              >
                <X size={13} />
              </button>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <Loader
          variant="skeleton-table"
          lines={6}
          text="Syncing real-time developer event stream..."
        />
      ) : activeTab === "audit" ? (
        /* TAB 1: LIVE APP ACTIVITY & AUDIT LOGS (Every Deletion, Edit, Creation) */
        <div className="space-y-4">
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#090c14] p-1 no-scrollbar">
            {AUDIT_CATEGORY_FILTERS.map((pill) => {
              const active = categoryFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setCategoryFilter(pill.id)}
                  className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    active
                      ? "border border-white/[0.1] bg-white/[0.08] text-main"
                      : "text-sub hover:text-main"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {filteredAuditLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center space-y-2 rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17] p-12 text-center">
              <Pulse size={22} className="text-sub" />
              <p className="text-sm font-semibold text-main">
                No audit events in this view
              </p>
              <p className="max-w-xs text-xs text-sub">
                Any session log edit/deletion, user archive, booking change, or
                task update will stream here live via WebSocket.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              {filteredAuditLogs.map((log) => {
                const sev =
                  SEVERITY_META[log.severity] || SEVERITY_META.info;
                const actor =
                  log.actorName ||
                  (log.servicedBy?.username
                    ? `@${log.servicedBy.username}`
                    : log.servicedBy?.name) ||
                  "System";
                const hasSnapshot =
                  log.metadata &&
                  typeof log.metadata === "object" &&
                  Object.keys(log.metadata).length > 0;

                return (
                  <div
                    key={log._id}
                    onClick={() => setInspectedLog(log)}
                    className="group flex cursor-pointer flex-col justify-between gap-3 p-4 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center sm:px-5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-bold uppercase ${sev.badge}`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${sev.dot}`}
                          />
                          {log.eventType || log.tagId}
                        </span>

                        <span className="rounded-full border border-white/[0.08] bg-[#070910] px-2 py-0.5 uppercase text-sub">
                          {log.category || "system"}
                        </span>

                        {log.targetId && (
                          <span className="font-semibold text-primary-cyan">
                            {log.targetId}
                          </span>
                        )}

                        <span className="text-sub">· by {actor}</span>
                      </div>

                      <h3 className="text-xs font-semibold text-main sm:text-sm">
                        {log.issueDescription}
                      </h3>

                      {log.actionTaken && (
                        <p className="line-clamp-2 font-mono text-[11px] text-sub">
                          {log.actionTaken}
                        </p>
                      )}
                    </div>

                    <div
                      className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="font-mono text-[10px] text-sub">
                        {formatTimeAgo(log.createdAt)}
                      </span>

                      <button
                        type="button"
                        onClick={() => setInspectedLog(log)}
                        className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.08] bg-[#070910] px-2.5 font-mono text-[10px] font-semibold text-sub transition-colors hover:border-white/[0.18] hover:text-main"
                      >
                        <Eye size={12} />
                        <span>{hasSnapshot ? "Payload" : "Inspect"}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeTab === "errors" ? (
        /* TAB 2: REAL-TIME FRONTEND & BACKEND ERROR CATCHER */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#0b0e17] px-4 py-3">
            <div>
              <h2 className="text-xs font-semibold text-main sm:text-sm">
                Automatic Crash &amp; Exception Catcher
              </h2>
              <p className="text-[11px] text-sub">
                Captures React UI crashes, unhandled Promise rejections,{" "}
                <code className="font-mono text-primary-cyan">
                  window.onerror
                </code>
                , and Express 500 API exceptions.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTriggerTestError}
                disabled={sendingTestError}
                className={`h-8 cursor-pointer rounded-xl border border-primary-cyan/30 bg-primary-cyan/10 px-3 font-mono text-[11px] font-semibold text-primary-cyan transition-colors hover:bg-primary-cyan/20 ${FOCUS}`}
              >
                {sendingTestError ? "Sending..." : "Simulate Test Error"}
              </button>

              {errorCatcherLogs.some((e) => e.status === "resolved") && (
                <button
                  type="button"
                  onClick={handleClearResolvedErrors}
                  className={`h-8 cursor-pointer rounded-xl border border-white/[0.08] bg-[#070910] px-3 font-mono text-[11px] font-semibold text-sub transition-colors hover:text-main ${FOCUS}`}
                >
                  Clear Resolved
                </button>
              )}
            </div>
          </div>

          {errorCatcherLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center space-y-2 rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17] p-12 text-center">
              <CheckCircle size={24} className="text-emerald-400" />
              <p className="text-sm font-semibold text-main">
                Zero unhandled exceptions caught
              </p>
              <p className="max-w-xs text-xs text-sub">
                Frontend ErrorBoundary and Backend 500 interceptors are active
                and healthy.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              {errorCatcherLogs.map((errLog) => {
                const isResolved = errLog.status === "resolved";
                return (
                  <div
                    key={errLog._id}
                    onClick={() => setInspectedLog(errLog)}
                    className={`flex cursor-pointer flex-col justify-between gap-3 p-4 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center sm:px-5 ${
                      isResolved ? "opacity-60" : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                        <span
                          className={`rounded-md border px-2 py-0.5 font-bold uppercase ${
                            isResolved
                              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                              : "border-rose-500/40 bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {errLog.eventType || "RUNTIME_ERROR"}
                        </span>
                        <span className="text-sub">{errLog.tagId}</span>
                        {errLog.targetId && (
                          <span className="text-amber-300">
                            Route: {errLog.targetId}
                          </span>
                        )}
                        <span className="text-sub">
                          · by {errLog.actorName || "Client"}
                        </span>
                      </div>

                      <h3 className="font-mono text-xs font-semibold text-main">
                        {errLog.issueDescription}
                      </h3>
                      {errLog.actionTaken && (
                        <p className="font-mono text-[11px] text-sub">
                          {errLog.actionTaken}
                        </p>
                      )}
                    </div>

                    <div
                      className="flex shrink-0 items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="font-mono text-[10px] text-sub">
                        {formatTimeAgo(errLog.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMarkErrorResolved(errLog)}
                        className={`h-7.5 cursor-pointer rounded-lg border px-2.5 font-mono text-[10px] font-semibold transition-colors ${
                          isResolved
                            ? "border-white/[0.08] bg-[#070910] text-sub hover:text-main"
                            : "border-emerald-400/30 bg-emerald-400/12 text-emerald-300 hover:bg-emerald-400/20"
                        }`}
                      >
                        {isResolved ? "Reopen" : "Resolve"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectedLog(errLog)}
                        className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.08] bg-[#070910] px-2.5 font-mono text-[10px] font-semibold text-main hover:border-white/[0.18]"
                      >
                        <Eye size={12} />
                        <span>Stack</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB 3: SYSTEM & SOCKET DIAGNOSTICS */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-emerald-400" />
                  <h2 className="text-sm font-semibold text-main">
                    Live WebSocket Presence Registry
                  </h2>
                </div>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  {telemetry?.onlineUsers?.length || 0} connected
                </span>
              </div>

              {!telemetry?.onlineUsers ||
              telemetry.onlineUsers.length === 0 ? (
                <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#070910] p-6 text-center font-mono text-xs text-sub">
                  No active user sockets connected right now.
                </div>
              ) : (
                <div className="mt-3 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
                  {telemetry.onlineUsers.map((u) => (
                    <div
                      key={u._id}
                      className="flex items-center justify-between px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-7 place-items-center overflow-hidden rounded-full border border-white/[0.12] bg-[#0b0e17] font-mono text-xs font-bold text-main">
                          {u.photoUrl ? (
                            <img
                              src={u.photoUrl}
                              alt=""
                              className="size-full object-cover"
                            />
                          ) : (
                            (u.name || "U").charAt(0).toUpperCase()
                          )}
                        </span>
                        <div>
                          <p className="font-mono text-xs font-bold text-main">
                            @{u.username || u.name}
                            <span className="ml-1.5 font-sans font-normal text-sub">
                              · {u.name}
                            </span>
                          </p>
                          <p className="font-mono text-[10px] text-sub">
                            Role: {u.role}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                        <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Online now
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-2">
                  <LockKey size={16} className="text-amber-300" />
                  <h2 className="text-sm font-semibold text-main">
                    Active Booking Slot Holds (TTL Locks)
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-sub">
                  {telemetry?.activeSlotLocks?.length || 0} active
                </span>
              </div>

              {!telemetry?.activeSlotLocks ||
              telemetry.activeSlotLocks.length === 0 ? (
                <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#070910] p-6 text-center font-mono text-xs text-sub">
                  No temporary slot holds active in memory.
                </div>
              ) : (
                <div className="mt-3 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
                  {telemetry.activeSlotLocks.map((lock) => (
                    <div
                      key={lock.key}
                      className="flex items-center justify-between px-3.5 py-2.5 font-mono text-xs"
                    >
                      <div>
                        <span className="font-bold text-amber-300">
                          {lock.screenCode}
                        </span>
                        <span className="ml-2 text-main">
                          {lock.date} @ {lock.startTime} ({lock.duration}m)
                        </span>
                      </div>
                      <span className="text-[10px] text-sub">
                        Expires{" "}
                        {new Date(lock.expiresAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5">
              <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
                <HardDrives size={16} className="text-primary-cyan" />
                <h2 className="text-sm font-semibold text-main">
                  Runtime &amp; Database Telemetry
                </h2>
              </div>

              <div className="mt-3 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910] font-mono text-xs">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-sub">Server Time (IST)</span>
                  <span className="text-main">
                    {telemetry?.runtime?.serverTimeIST || "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-sub">Node.js Runtime</span>
                  <span className="text-main">
                    {telemetry?.runtime?.nodeVersion || "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-sub">Memory (Heap / RSS)</span>
                  <span className="text-emerald-400">
                    {telemetry?.runtime?.memoryHeapMb || 0} MB /{" "}
                    {telemetry?.runtime?.memoryRssMb || 0} MB
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-sub">MongoDB Collections</span>
                  <span className="text-main">
                    {telemetry?.collections?.sessionLogs || 0} sessions ·{" "}
                    {telemetry?.collections?.serviceLogs || 0} events ·{" "}
                    {telemetry?.collections?.bookings || 0} bookings
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-3.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-sub">
                  Developer Maintenance Utilities
                </p>
                <button
                  type="button"
                  onClick={handleManualRollover}
                  disabled={runningRollover}
                  className={`flex h-9.5 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#070910] font-mono text-xs font-semibold text-main transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan ${FOCUS}`}
                >
                  <ArrowsClockwise
                    size={14}
                    className={runningRollover ? "animate-spin" : ""}
                  />
                  <span>Verify IST Daily &amp; Weekly Task Rollover</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <EventInspectorSheet
        log={inspectedLog}
        onClose={() => setInspectedLog(null)}
        onDelete={(target) => setDeleteTarget(target)}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Audit Log Entry"
        message={`Remove audit record ${deleteTarget?.tagId || ""}?`}
        confirmText="Delete"
        danger
      />
    </div>
  );
}
