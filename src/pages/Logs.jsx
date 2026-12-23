// src/pages/Logs.jsx
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  Eye,
  Clock,
  ArrowRight,
  PencilSimple,
  Trash,
  DotsThreeVertical,
} from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext";
import { logService } from "../services/logService";
import { formatINR } from "../utils/format";
import { notify } from "../utils/toastController";
import Dropdown from "../components/ui/Dropdown";
import Loader from "../components/ui/Loader";
import ConfirmModal from "../components/ui/ConfirmModal";
import RevenueSummary from "../components/logs/RevenueSummary";
import EditLogModal from "../components/logs/EditLogModal";
import StaffProfileModal from "../components/ui/StaffProfileModal";
import LogFilterBar from "../components/logs/LogFilterBar";

const PAGE_SIZE = 12;

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

function formatDurationDisplay(mins) {
  const num = parseInt(mins, 10);
  if (isNaN(num) || num <= 0) return "0m";
  if (num < 60) return `${num}m`;
  const hours = Math.floor(num / 60);
  const rem = num % 60;
  return rem === 0 ? `${hours}h` : `${hours}h ${rem}m`;
}

function formatSessionDateTime(log) {
  if (!log) return { dateStr: "N/A", startTimeStr: "N/A", endTimeStr: "N/A" };

  if (log.startTime && log.endTime) {
    const start = new Date(log.startTime);
    const end = new Date(log.endTime);
    if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
      return {
        dateStr: start.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        startTimeStr: start.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }),
        endTimeStr: end.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }),
      };
    }
  }

  const timestamp = log.createdAt || log.timestamp;
  if (!timestamp) return { dateStr: "N/A", startTimeStr: "N/A", endTimeStr: "N/A" };

  const end = new Date(timestamp);
  if (isNaN(end.getTime()))
    return { dateStr: "N/A", startTimeStr: "N/A", endTimeStr: "N/A" };

  const parsedDuration = parseInt(log.duration, 10) || 0;
  const start = new Date(end.getTime() - parsedDuration * 60 * 1000);

  return {
    dateStr: start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    startTimeStr: start.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }),
    endTimeStr: end.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }),
  };
}

const todayISO = () => new Date().toISOString().split("T")[0];
const currentMonthValue = () => new Date().toISOString().slice(0, 7);

export default function Logs() {
  const { user } = useAuth();
  const isOwnerOrAdmin = ["admin", "owner"].includes(user?.role);

  const [allLogs, setAllLogs] = useState([]);
  const [unfilteredLogs, setUnfilteredLogs] = useState([]);
  const [displayedLogs, setDisplayedLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [dateRange, setDateRange] = useState("today");
  const [specificDate, setSpecificDate] = useState(todayISO());
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(todayISO());
  const [selectedMonth, setSelectedMonth] = useState(currentMonthValue());
  const [dateMode, setDateMode] = useState("range");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [screenFilter, setScreenFilter] = useState("all");

  const [editingLog, setEditingLog] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [selectedStaff, setSelectedStaff] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [logToDelete, setLogToDelete] = useState(null);

  const observerTarget = useRef(null);

  useEffect(() => {
    if (!isOwnerOrAdmin) return;
    logService
      .getLogs({ dateRange: "all" })
      .then((data) => {
        setUnfilteredLogs(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
  }, [isOwnerOrAdmin]);

  const availableMonths = useMemo(() => {
    const list = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });

      const hasLogs = unfilteredLogs.some((l) => {
        const t = l.createdAt || l.timestamp || l.startTime;
        if (!t) return false;
        const logDate = new Date(t);
        if (isNaN(logDate.getTime())) return false;
        const logVal = `${logDate.getFullYear()}-${String(
          logDate.getMonth() + 1
        ).padStart(2, "0")}`;
        return logVal === val;
      });

      list.push({
        value: val,
        label,
        disabled: !hasLogs && val !== currentMonthValue(),
      });
    }
    return list;
  }, [unfilteredLogs]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchTerm.trim()) params.search = searchTerm.trim();

      if (isOwnerOrAdmin) {
        if (dateMode === "range") {
          params.dateRange = dateRange;
        } else if (dateMode === "custom_range" || dateMode === "month") {
          params.dateRange = "all";
        } else {
          params.date = specificDate;
        }
      } else {
        params.date = specificDate;
      }

      if (paymentFilter !== "all") params.payment = paymentFilter;
      if (screenFilter !== "all") params.screen = screenFilter;

      const data = await logService.getLogs(params);
      let safeLogs = Array.isArray(data) ? data : [];

      if (isOwnerOrAdmin && dateMode === "custom_range" && startDate && endDate) {
        const startTimestamp = new Date(startDate).setHours(0, 0, 0, 0);
        const endTimestamp = new Date(endDate).setHours(23, 59, 59, 999);

        safeLogs = safeLogs.filter((l) => {
          const t = l.createdAt || l.timestamp || l.startTime;
          if (!t) return false;
          const logTime = new Date(t).getTime();
          return (
            !isNaN(logTime) &&
            logTime >= startTimestamp &&
            logTime <= endTimestamp
          );
        });
      }

      if (isOwnerOrAdmin && dateMode === "month" && selectedMonth) {
        safeLogs = safeLogs.filter((l) => {
          const t = l.createdAt || l.timestamp || l.startTime;
          if (!t) return false;
          const d = new Date(t);
          if (isNaN(d.getTime())) return false;
          const logMonthStr = `${d.getFullYear()}-${String(
            d.getMonth() + 1
          ).padStart(2, "0")}`;
          return logMonthStr === selectedMonth;
        });
      }

      setAllLogs(safeLogs);
      setPage(1);
      setDisplayedLogs(safeLogs.slice(0, PAGE_SIZE));
      setHasMore(safeLogs.length > PAGE_SIZE);
    } catch (error) {
      notify.error(
        error.response?.data?.error || "Failed to load session logs"
      );
    } finally {
      setLoading(false);
    }
  }, [
    searchTerm,
    dateRange,
    specificDate,
    startDate,
    endDate,
    selectedMonth,
    dateMode,
    paymentFilter,
    screenFilter,
    isOwnerOrAdmin,
  ]);

  useEffect(() => {
    const timer = setTimeout(fetchLogs, 250);
    return () => clearTimeout(timer);
  }, [fetchLogs]);

  useEffect(() => {
    const handleGlobalRefresh = () => fetchLogs();
    window.addEventListener("grid:refresh-app", handleGlobalRefresh);
    return () =>
      window.removeEventListener("grid:refresh-app", handleGlobalRefresh);
  }, [fetchLogs]);

  const loadMoreLogs = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);

    setTimeout(() => {
      const nextPage = page + 1;
      const nextBatch = allLogs.slice(0, nextPage * PAGE_SIZE);
      setDisplayedLogs(nextBatch);
      setPage(nextPage);
      setHasMore(nextBatch.length < allLogs.length);
      setLoadingMore(false);
    }, 200);
  }, [allLogs, page, hasMore, loadingMore]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore)
          loadMoreLogs();
      },
      { threshold: 0.1 }
    );

    const target = observerTarget.current;
    if (target) observer.observe(target);
    return () => target && observer.unobserve(target);
  }, [hasMore, loading, loadingMore, loadMoreLogs]);

  const handleEditClick = (log) => {
    setEditingLog(log);
    setIsEditModalOpen(true);
  };

  const handleUpdateComplete = () => {
    setIsEditModalOpen(false);
    setEditingLog(null);
    fetchLogs();
  };

  const handleDeletePrompt = (id) => {
    setLogToDelete(id);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!logToDelete) return;
    try {
      await logService.deleteLog(logToDelete);
      notify.success("Log record deleted");
      fetchLogs();
    } catch (error) {
      notify.error(error.response?.data?.error || "Failed to delete log");
    } finally {
      setLogToDelete(null);
      setDeleteModalOpen(false);
    }
  };

  const handleOpenProfile = (staffData, operatorName, fallbackName) => {
    if (staffData && typeof staffData === "object" && staffData._id) {
      setSelectedStaff({
        ...staffData,
        lastActiveAt:
          staffData.lastActiveAt || staffData.lastActive || staffData.lastLogin || null,
      });
    } else {
      setSelectedStaff({
        name: operatorName || fallbackName || "System Staff",
        username: (operatorName || "system").toLowerCase().replace(/\s+/g, ""),
        role: "operator",
        isActive: true,
      });
    }
    setIsProfileModalOpen(true);
  };

  const rowActions = (log) => {
    const logCreatorId =
      typeof log?.loggedBy === "object"
        ? log.loggedBy?._id?.toString()
        : log?.loggedBy?.toString();
    const currentUserId = user?._id?.toString();
    const isCreator =
      logCreatorId && currentUserId && logCreatorId === currentUserId;
    const canModify = isOwnerOrAdmin || isCreator;

    if (!canModify) {
      return [
        {
          label: `Session ${log?.id || ""}`,
          icon: <Eye size={14} />,
          onClick: () => {},
        },
      ];
    }

    return [
      {
        label: "Edit Session",
        icon: <PencilSimple size={14} />,
        onClick: () => handleEditClick(log),
      },
      { type: "divider" },
      {
        label: "Delete Record",
        icon: <Trash size={14} />,
        danger: true,
        onClick: () => handleDeletePrompt(log._id),
      },
    ];
  };

  const hasExtraFilters = paymentFilter !== "all" || screenFilter !== "all";

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-3.5 border-b border-white/[0.07] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Session Logs
            </h1>
            <span className="rounded-full border border-white/[0.08] bg-[#0b0e17] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-sub">
              {allLogs.length}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Completed console sessions, payment splits, and operator audit trail.
          </p>
        </div>

        <RevenueSummary logs={allLogs} isOwner={isOwnerOrAdmin} />
      </div>

      <LogFilterBar
        isOwnerOrAdmin={isOwnerOrAdmin}
        dateRange={dateRange}
        setDateRange={setDateRange}
        specificDate={specificDate}
        setSpecificDate={setSpecificDate}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        availableMonths={availableMonths}
        dateMode={dateMode}
        setDateMode={setDateMode}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        paymentFilter={paymentFilter}
        setPaymentFilter={setPaymentFilter}
        screenFilter={screenFilter}
        setScreenFilter={setScreenFilter}
        hasExtraFilters={hasExtraFilters}
        onResetFilters={() => {
          setPaymentFilter("all");
          setScreenFilter("all");
        }}
      />

      {/* Main Content Area */}
      {loading ? (
        <Loader variant="skeleton-table" lines={6} text="Loading session logs..." />
      ) : displayedLogs.length === 0 ? (
        <div className="flex flex-col items-center justify-center space-y-2 rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17] p-12 text-center">
          <Clock size={22} className="text-sub" />
          <h3 className="text-sm font-semibold text-main">
            No session logs found
          </h3>
          <p className="max-w-xs text-xs text-sub">
            {isOwnerOrAdmin
              ? "No gaming sessions match this range or filter."
              : "No sessions recorded for this selected date."}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile iOS Grouped List Layout */}
          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] md:hidden">
            {displayedLogs.map((log) => {
              const { dateStr, startTimeStr, endTimeStr } =
                formatSessionDateTime(log);
              const operatorObj =
                typeof log.loggedBy === "object" ? log.loggedBy : null;
              const operatorDisplayName =
                operatorObj?.name || log.operatorName || "System Staff";
              const operatorHandle = operatorObj?.username
                ? `@${operatorObj.username}`
                : operatorDisplayName;
              const isGta6 = /gta\s*(6|vi)/i.test(log.screen);

              return (
                <div key={log._id} className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="font-bold text-primary-cyan">
                        {log.id}
                      </span>
                      <span className="text-sub">· {dateStr}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold tabular-nums text-emerald-400">
                        {formatINR(log.cost)}
                      </span>
                      <Dropdown
                        align="right"
                        trigger={
                          <button
                            type="button"
                            aria-label="Session options"
                            className={`grid size-7 cursor-pointer place-items-center rounded-lg text-sub transition-colors hover:bg-white/[0.05] hover:text-main touch-manipulation ${FOCUS}`}
                          >
                            <DotsThreeVertical size={16} weight="bold" />
                          </button>
                        }
                        items={rowActions(log)}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-main">
                          {log.player}
                        </p>
                        {(log.bookingCode || log.bookingId) && (
                          <span className="shrink-0 rounded border border-primary-cyan/30 bg-primary-cyan/10 px-1.5 py-0.2 font-mono text-[9px] font-bold uppercase text-primary-cyan">
                            Booked{log.bookingCode ? ` · ${log.bookingCode}` : ""}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-0.5 truncate font-mono text-[11px] ${
                          isGta6 ? "font-semibold text-fuchsia-300" : "text-sub"
                        }`}
                      >
                        {log.screen}
                      </p>
                    </div>

                    <div className="shrink-0 text-right font-mono">
                      <span className="inline-block rounded-full border border-white/[0.08] bg-[#070910] px-2 py-0.5 text-[10px] font-semibold uppercase text-sub">
                        {log.payment}
                      </span>
                      {log.payment === "Split" && log.splitDetails && (
                        <p className="mt-0.5 text-[9px] text-sub">
                          ₹{log.splitDetails.cashAmount}C / ₹
                          {log.splitDetails.upiAmount}U
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#070910] px-3 py-2 font-mono text-[11px]">
                    <div className="flex items-center gap-1.5 text-sub">
                      <span className="text-main">{startTimeStr}</span>
                      <ArrowRight size={11} />
                      <span className="text-main">{endTimeStr}</span>
                      <span className="text-primary-cyan">
                        ({formatDurationDisplay(log.duration)})
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleOpenProfile(operatorObj, operatorDisplayName)
                      }
                      className="cursor-pointer text-[10px] text-sub hover:text-main"
                    >
                      by <span className="underline">{operatorHandle}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Vercel Hairline Table Layout */}
          <div className="hidden overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] md:block">
            <table className="w-full text-left text-xs text-sub">
              <thead className="border-b border-white/[0.06] bg-[#070910] font-mono text-[10px] uppercase tracking-wider text-sub">
                <tr>
                  <th className="px-4 py-3 font-medium">Log ID</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Player</th>
                  <th className="px-4 py-3 font-medium">Station &amp; Mode</th>
                  <th className="px-4 py-3 font-medium">Operator</th>
                  <th className="px-4 py-3 font-medium">Window</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {displayedLogs.map((log) => {
                  const { dateStr, startTimeStr, endTimeStr } =
                    formatSessionDateTime(log);
                  const operatorObj =
                    typeof log.loggedBy === "object" ? log.loggedBy : null;
                  const operatorDisplayName =
                    operatorObj?.name || log.operatorName || "System Staff";
                  const operatorHandle = operatorObj?.username
                    ? `@${operatorObj.username}`
                    : operatorDisplayName;
                  const isGta6 = /gta\s*(6|vi)/i.test(log.screen);

                  return (
                    <tr
                      key={log._id}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-primary-cyan">
                        {log.id}
                      </td>
                      <td className="px-4 py-3 font-mono text-sub">{dateStr}</td>
                      <td className="px-4 py-3 font-medium text-main">
                        <div className="flex items-center gap-1.5">
                          <span>{log.player}</span>
                          {(log.bookingCode || log.bookingId) && (
                            <span className="rounded border border-primary-cyan/30 bg-primary-cyan/10 px-1.5 py-0.2 font-mono text-[9px] font-bold uppercase text-primary-cyan">
                              Booked{log.bookingCode ? ` · ${log.bookingCode}` : ""}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono">
                        <span
                          className={
                            isGta6
                              ? "rounded bg-fuchsia-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-fuchsia-300"
                              : "text-main"
                          }
                        >
                          {log.screen}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenProfile(operatorObj, operatorDisplayName)
                          }
                          className="group flex cursor-pointer items-center gap-2 text-left"
                        >
                          <span className="grid size-5.5 shrink-0 place-items-center overflow-hidden rounded-full border border-white/[0.1] bg-[#070910] font-mono text-[9px] font-bold text-main">
                            {operatorObj?.photoUrl ? (
                              <img
                                src={operatorObj.photoUrl}
                                alt=""
                                className="size-full object-cover"
                              />
                            ) : (
                              operatorDisplayName.charAt(0).toUpperCase()
                            )}
                          </span>
                          <span className="font-mono text-xs text-sub transition-colors group-hover:text-main">
                            {operatorHandle}
                          </span>
                        </button>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-sub">
                        <div className="flex items-center gap-1.5">
                          <span className="text-main">{startTimeStr}</span>
                          <ArrowRight size={11} className="text-sub" />
                          <span className="text-main">{endTimeStr}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-main">
                        {formatDurationDisplay(log.duration)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full border border-white/[0.08] bg-[#070910] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-sub">
                          {log.payment}
                        </span>
                        {log.payment === "Split" && log.splitDetails && (
                          <div className="mt-0.5 font-mono text-[9px] text-sub">
                            ₹{log.splitDetails.cashAmount}C / ₹
                            {log.splitDetails.upiAmount}U
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-emerald-400">
                        {formatINR(log.cost)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Dropdown
                          align="right"
                          trigger={
                            <button
                              type="button"
                              aria-label="Session options"
                              className={`grid size-7.5 cursor-pointer place-items-center rounded-lg text-sub transition-colors hover:bg-[#070910] hover:text-main ${FOCUS}`}
                            >
                              <DotsThreeVertical size={16} weight="bold" />
                            </button>
                          }
                          items={rowActions(log)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Infinite Scroll Controller */}
          <div
            ref={observerTarget}
            className="flex flex-col items-center justify-center py-3"
          >
            {loadingMore ? (
              <Loader variant="spinner" text="Loading more logs..." />
            ) : hasMore ? (
              <button
                type="button"
                onClick={loadMoreLogs}
                className={`cursor-pointer rounded-xl border border-white/[0.08] bg-[#0b0e17] px-4 py-2 font-mono text-xs font-semibold text-sub transition-colors hover:border-white/[0.16] hover:text-main ${FOCUS}`}
              >
                Load More ({allLogs.length - displayedLogs.length} remaining)
              </button>
            ) : (
              <p className="font-mono text-[11px] text-sub/60">
                Showing all {allLogs.length} records
              </p>
            )}
          </div>
        </>
      )}

      <StaffProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => {
          setIsProfileModalOpen(false);
          setSelectedStaff(null);
        }}
        staff={selectedStaff}
      />

      <EditLogModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingLog(null);
        }}
        logData={editingLog}
        onUpdateComplete={handleUpdateComplete}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setLogToDelete(null);
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete Session Record"
        message="Delete this session record? This action cannot be undone."
        confirmText="Delete"
        danger={true}
      />
    </div>
  );
}
