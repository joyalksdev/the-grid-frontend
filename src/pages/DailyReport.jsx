// src/pages/DailyReport.jsx
import { useEffect, useState, useMemo } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  CaretLeft,
  Copy,
  DownloadSimple,
} from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext";
import { logService } from "../services/logService";
import { formatINR } from "../utils/format";
import { notify } from "../utils/toastController";
import Loader from "../components/ui/Loader";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

function useCountUp(target, ready) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!ready || reduceMotion) return;
    const duration = 650;
    const start = performance.now();
    let frame;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ready, reduceMotion]);

  return reduceMotion ? target : value;
}

function sameDay(isoString, target) {
  if (!isoString) return false;
  const d = new Date(isoString);
  return (
    d.getFullYear() === target.getFullYear() &&
    d.getMonth() === target.getMonth() &&
    d.getDate() === target.getDate()
  );
}

function topEntry(counts) {
  let best = null;
  for (const [key, count] of counts) {
    if (!best || count > best.count) best = { key, count };
  }
  return best;
}

export default function DailyReport() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { isAdmin } = useAuth();
  const reduceMotion = useReducedMotion();

  const [logs, setLogs] = useState([]);
  const [taskAnalytics, setTaskAnalytics] = useState({ total: 0, completed: 0 });
  const [loading, setLoading] = useState(true);

  const targetDate = useMemo(() => {
    const raw = params.get("date");
    return raw ? new Date(raw) : new Date();
  }, [params]);

  const dateStringKey = targetDate.toISOString().split("T")[0];

  useEffect(() => {
    if (!isAdmin) {
      return;
    }

    let active = true;
    Promise.all([
      logService.getLogs({ dateRange: "all" }),
      logService.getAnalytics({ range: "today" }).catch(() => null),
    ])
      .then(([logsData, analyticsData]) => {
        if (!active) return;
        const allLogs = Array.isArray(logsData) ? logsData : logsData.logs || [];
        setLogs(
          allLogs.filter((l) => sameDay(l.createdAt || l.timestamp, targetDate))
        );

        if (analyticsData?.taskStats) {
          setTaskAnalytics({
            total: analyticsData.taskStats.totalTasks ?? 0,
            completed: analyticsData.taskStats.completed ?? 0,
          });
        }
      })
      .catch(() => {
        if (active) notify.error("Failed to load daily report");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, targetDate, dateStringKey]);

  const totalCash = logs.reduce((sum, l) => {
    const p = String(l.payment).toLowerCase();
    if (p === "cash") return sum + (Number(l.cost) || 0);
    if (p === "split" && l.splitDetails)
      return sum + (Number(l.splitDetails.cashAmount) || 0);
    return sum;
  }, 0);

  const totalGPay = logs.reduce((sum, l) => {
    const p = String(l.payment).toLowerCase();
    if (p.includes("upi") || p.includes("gpay"))
      return sum + (Number(l.cost) || 0);
    if (p === "split" && l.splitDetails)
      return sum + (Number(l.splitDetails.upiAmount) || 0);
    return sum;
  }, 0);

  const totalRevenue = logs.reduce((sum, l) => sum + (Number(l.cost) || 0), 0);
  const totalSessions = logs.length;
  const avgSession = totalSessions ? Math.round(totalRevenue / totalSessions) : 0;

  const stationCounts = new Map();
  logs.forEach((l) => {
    const key = l.screen || l.screenName;
    if (key) stationCounts.set(key, (stationCounts.get(key) || 0) + 1);
  });
  const busiestStation = topEntry(stationCounts);

  const playerCounts = new Map();
  logs.forEach((l) => {
    if (l.player) playerCounts.set(l.player, (playerCounts.get(l.player) || 0) + 1);
  });
  const topPlayer = topEntry(playerCounts);

  const cashPct = totalRevenue ? Math.round((totalCash / totalRevenue) * 100) : 0;
  const gpayPct = totalRevenue ? Math.round((totalGPay / totalRevenue) * 100) : 0;

  const revenue = useCountUp(totalRevenue, !loading);

  const dateLabel = targetDate.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    notify.success("Link copied");
  };

  const handleExportCSV = () => {
    if (!logs.length) {
      notify.error("No sessions to export");
      return;
    }
    const headers = [
      "Player",
      "Station",
      "Duration (mins)",
      "Payment",
      "Cost (INR)",
    ];
    const rows = logs.map((l) => [
      l.player,
      l.screen || l.screenName,
      l.duration,
      l.payment,
      l.cost,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${v ?? ""}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `daily_status_${dateStringKey}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-sm py-16 text-center">
        <h1 className="font-heading text-base font-bold text-main">
          Admin Access Required
        </h1>
        <p className="mt-1 text-xs text-sub">
          Daily financial reports are restricted to administrators.
        </p>
        <Link
          to="/logs"
          className={`mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3.5 text-xs font-semibold text-main ${FOCUS}`}
        >
          <CaretLeft size={14} aria-hidden="true" />
          Back to Logs
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <Loader variant="skeleton-card" lines={2} text="Compiling daily settlement..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 font-body">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md text-xs font-medium text-sub transition-colors hover:text-main ${FOCUS}`}
      >
        <CaretLeft size={14} aria-hidden="true" />
        Back to Logs
      </button>

      {/* Main Revenue Banner */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-6 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
      >
        <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-primary-cyan">
          Daily Settlement Ledger
        </p>
        <p className="mt-0.5 text-xs text-sub">{dateLabel}</p>

        <p className="mt-5 font-mono text-4xl font-bold tracking-tight tabular-nums text-main sm:text-5xl">
          {formatINR(revenue)}
        </p>
        <p className="mt-1.5 font-mono text-xs text-sub">
          {totalSessions} session{totalSessions === 1 ? "" : "s"} completed
        </p>
      </motion.section>

      {/* Vercel Hairline 2x2 Breakdown Ledger */}
      <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Cash Drawer
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-400">
            {formatINR(totalCash)}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-sub">
            {cashPct}% of total
          </p>
        </div>

        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            UPI / GPay
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sky-400">
            {formatINR(totalGPay)}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-sub">
            {gpayPct}% of total
          </p>
        </div>

        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Avg Ticket
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-main">
            {formatINR(avgSession)}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-sub">Per session</p>
        </div>

        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Top Console
          </span>
          <p className="mt-1 truncate font-mono text-base font-bold text-main">
            {busiestStation?.key || "—"}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-sub">
            {busiestStation ? `${busiestStation.count} sessions` : "No activity"}
          </p>
        </div>
      </div>

      {/* Operations Checklist Compliance */}
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <div className="flex items-center justify-between pb-2.5">
          <span className="text-xs font-semibold text-main">
            Operations Tasks
          </span>
          <span className="font-mono text-xs font-bold text-emerald-400">
            {taskAnalytics.completed} / {taskAnalytics.total} Done
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            style={{
              width: `${
                taskAnalytics.total
                  ? Math.round(
                      (taskAnalytics.completed / taskAnalytics.total) * 100
                    )
                  : 0
              }%`,
            }}
            className="h-full rounded-full bg-emerald-400 transition-all duration-500"
          />
        </div>
      </div>

      {topPlayer && topPlayer.count > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] px-4 py-3">
          <span className="font-mono text-xs text-sub">Top Player Today</span>
          <span className="font-mono text-xs font-bold text-main">
            {topPlayer.key} · {topPlayer.count} sessions
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleCopyLink}
          className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b0e17] text-xs font-semibold text-main transition-colors hover:border-white/[0.16] ${FOCUS}`}
        >
          <Copy size={15} aria-hidden="true" />
          Copy Link
        </button>
        <button
          type="button"
          onClick={handleExportCSV}
          className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 ${FOCUS}`}
        >
          <DownloadSimple size={15} weight="bold" aria-hidden="true" />
          Export CSV
        </button>
      </div>
    </div>
  );
}
