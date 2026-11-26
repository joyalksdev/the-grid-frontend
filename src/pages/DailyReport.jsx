// src/pages/DailyReport.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  CaretLeft,
  CurrencyInr,
  QrCode,
  ChartLineUp,
  Monitor,
  Trophy,
  Copy,
  DownloadSimple,
  CheckSquare,
  ListChecks,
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
    if (!ready) return;
    if (reduceMotion) {
      setValue(target);
      return;
    }
    const duration = 700;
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

  return value;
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

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-border-divider bg-card-panel p-4">
      <div className="flex items-center gap-2 text-sub">
        <Icon size={14} aria-hidden="true" />
        <span className="font-mono text-[10px] uppercase tracking-wider">{label}</span>
      </div>
      <p className="mt-1.5 truncate font-mono text-xl font-bold tabular-nums text-main">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-sub">{sub}</p>}
    </div>
  );
}

export default function DailyReport() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { isAdmin } = useAuth();
  const reduceMotion = useReducedMotion();

  const [logs, setLogs] = useState([]);
  const [taskAnalytics, setTaskAnalytics] = useState({ total: 0, completed: 0 });
  const [loading, setLoading] = useState(true);

  const targetDate = React.useMemo(() => {
    const raw = params.get("date");
    return raw ? new Date(raw) : new Date();
  }, [params]);

  const dateStringKey = targetDate.toISOString().split("T")[0];

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    Promise.all([
      logService.getLogs(),
      logService.getAnalytics({ date: dateStringKey }).catch(() => null),
    ])
      .then(([logsData, analyticsData]) => {
        const allLogs = Array.isArray(logsData) ? logsData : logsData.logs || [];
        setLogs(allLogs.filter((l) => sameDay(l.createdAt || l.timestamp, targetDate)));

        if (analyticsData) {
          setTaskAnalytics({
            total: analyticsData.tasks?.total ?? analyticsData.totalTasks ?? 0,
            completed: analyticsData.tasks?.completed ?? analyticsData.completedTasks ?? 0,
          });
        }
      })
      .catch(() => notify.error("Failed to load daily report"))
      .finally(() => setLoading(false));
  }, [isAdmin, targetDate, dateStringKey]);

  const totalCash = logs.reduce((sum, l) => {
    const p = String(l.payment).toLowerCase();
    if (p === "cash") return sum + (Number(l.cost) || 0);
    if (p === "split" && l.splitDetails) return sum + (Number(l.splitDetails.cashAmount) || 0);
    return sum;
  }, 0);

  const totalGPay = logs.reduce((sum, l) => {
    const p = String(l.payment).toLowerCase();
    if (p.includes("upi") || p.includes("gpay")) return sum + (Number(l.cost) || 0);
    if (p === "split" && l.splitDetails) return sum + (Number(l.splitDetails.upiAmount) || 0);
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
    const headers = ["Player", "Station", "Duration (mins)", "Payment", "Cost (INR)"];
    const rows = logs.map((l) => [l.player, l.screen || l.screenName, l.duration, l.payment, l.cost]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v ?? ""}"`).join(",")).join("\n");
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
        <Trophy size={28} aria-hidden="true" className="mx-auto text-sub" />
        <h1 className="mt-3 font-heading text-base font-bold text-main">Admin Access Required</h1>
        <p className="mt-1 text-xs text-sub">
          Daily financial reports are restricted to administrators.
        </p>
        <Link
          to="/logs"
          className={`mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-divider px-3.5 text-xs font-semibold text-main ${FOCUS}`}
        >
          <CaretLeft size={14} aria-hidden="true" />
          Back to Logs
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <Loader variant="skeleton-card" lines={2} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md text-xs font-semibold text-sub transition-colors hover:text-main ${FOCUS}`}
      >
        <CaretLeft size={14} aria-hidden="true" />
        Back to Logs
      </button>

      {/* Main Revenue Banner */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="rounded-xl border border-border-divider bg-card-panel p-6 text-center"
      >
        <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-primary-cyan">
          Daily Revenue Report
        </p>
        <p className="mt-0.5 text-xs text-sub">{dateLabel}</p>

        <p className="mt-5 font-mono text-4xl font-bold tabular-nums text-main sm:text-5xl">
          {formatINR(revenue)}
        </p>
        <p className="mt-1.5 text-xs text-sub">
          {totalSessions} session{totalSessions === 1 ? "" : "s"} completed
        </p>
      </motion.section>

      {/* Financial Breakdown Grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={CurrencyInr} label="Cash" value={formatINR(totalCash)} sub={`${cashPct}% of total`} />
        <StatCard icon={QrCode} label="UPI / GPay" value={formatINR(totalGPay)} sub={`${gpayPct}% of total`} />
        <StatCard icon={ChartLineUp} label="Avg / Session" value={formatINR(avgSession)} />
        <StatCard icon={Monitor} label="Top Station" value={busiestStation?.key || "—"} />
      </div>

      {/* Task Summary */}
      <div className="space-y-2.5 rounded-xl border border-border-divider bg-card-panel p-4">
        <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-sub">
          <ListChecks size={15} className="text-primary-cyan" />
          <span>Operations Tasks</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-border-divider/70 bg-app-bg/50 p-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-sub">Assigned</span>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-main">{taskAnalytics.total}</p>
          </div>
          <div className="rounded-lg border border-border-divider/70 bg-app-bg/50 p-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-available">Completed</span>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-available">
              {taskAnalytics.completed} <span className="text-xs font-normal text-sub">/ {taskAnalytics.total}</span>
            </p>
          </div>
        </div>
      </div>

      {topPlayer && topPlayer.count > 1 && (
        <div className="flex items-center gap-3 rounded-xl border border-border-divider bg-card-panel p-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-cyan/10 text-primary-cyan">
            <Trophy size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-wider text-sub">Top Player</p>
            <p className="truncate text-xs font-semibold text-main">
              {topPlayer.key} · {topPlayer.count} sessions
            </p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleCopyLink}
          className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-divider bg-card-panel text-xs font-semibold text-main transition-colors hover:border-sub ${FOCUS}`}
        >
          <Copy size={15} aria-hidden="true" />
          Copy Link
        </button>
        <button
          type="button"
          onClick={handleExportCSV}
          className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary-cyan text-xs font-bold text-app-bg transition-all hover:brightness-110 ${FOCUS}`}
        >
          <DownloadSimple size={15} weight="bold" aria-hidden="true" />
          Export CSV
        </button>
      </div>
    </div>
  );
}
