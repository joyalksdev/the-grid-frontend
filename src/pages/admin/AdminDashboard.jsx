// src/pages/admin/AdminDashboard.jsx
import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DownloadSimple,
  ArrowClockwise,
  TrendUp,
  TrendDown,
  CalendarBlank,
} from "@phosphor-icons/react";
import { logService } from "../../services/logService";
import { socket } from "../../services/socket";
import { formatINR } from "../../utils/format";
import { notify } from "../../utils/toastController";
import Loader from "../../components/ui/Loader";
import SeasonalCardDecor from "../../components/common/SeasonalCardDecor";
import { useBranding } from "../../context/BrandingContext";
import { useWinterPrefs } from "../../utils/winterPrefs";

// Modular Subcomponents
import LiveScreensGrid from "../../components/admin/LiveScreensGrid";
import Gta6AnalyticsPanel from "../../components/admin/Gta6AnalyticsPanel";
import BookingsOverviewPanel from "../../components/admin/BookingsOverviewPanel";
import RevenueChart from "../../components/admin/RevenueChart";
import HourlyTrafficChart from "../../components/admin/HourlyTrafficChart";
import StationDistribution from "../../components/admin/StationDistribution";
import TopPlayersLeaderboard from "../../components/admin/TopPlayersLeaderboard";
import StaffPerformancePanel from "../../components/admin/StaffPerformancePanel";
import OperationalHealth from "../../components/admin/OperationalHealth";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan focus-visible:ring-offset-1 focus-visible:ring-offset-app-bg";

const RANGES = [
  { value: "today", label: "Today", shortLabel: "Today" },
  { value: "7d", label: "Last 7 Days", shortLabel: "7D" },
  { value: "30d", label: "Last 30 Days", shortLabel: "30D" },
  { value: "this_month", label: "This Month", shortLabel: "Month" },
  { value: "3m", label: "3 Months", shortLabel: "3M" },
  { value: "all", label: "All Time", shortLabel: "All" },
  { value: "custom", label: "Custom", shortLabel: "Custom" },
];

const todayISO = () => new Date().toISOString().split("T")[0];

function DeltaBadge({ deltaPct }) {
  if (deltaPct === null || deltaPct === undefined || isNaN(deltaPct)) return null;
  const isPositive = deltaPct >= 0;

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
        isPositive
          ? "bg-emerald-500/12 text-emerald-400"
          : "bg-rose-500/12 text-rose-400"
      }`}
      title="Compared to previous period"
    >
      {isPositive ? <TrendUp size={10} weight="bold" /> : <TrendDown size={10} weight="bold" />}
      {isPositive ? `+${deltaPct}%` : `${deltaPct}%`}
    </span>
  );
}

export default function AnalyticsDashboard() {
  const { ambientEffect } = useBranding();
  const [winterPrefs] = useWinterPrefs();
  const isSnowGlass = ambientEffect === "snow" && winterPrefs.cardSnow;
  const [selectedRange, setSelectedRange] = useState("30d");
  const [customStart, setCustomStart] = useState(todayISO);
  const [customEnd, setCustomEnd] = useState(todayISO);
  const [gta6Target, setGta6Target] = useState(() => {
    const saved = localStorage.getItem("grid_gta6_investment_target");
    return saved ? Number(saved) : 25000;
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // Store fetched payload alongside the exact range key it belongs to so switching timeframes never flashes stale numbers
  const [analyticsState, setAnalyticsState] = useState({ key: null, data: null });

  const currentRangeKey = `${selectedRange}|${
    selectedRange === "custom" ? `${customStart}:${customEnd}` : ""
  }|${gta6Target}`;

  const analyticsData =
    analyticsState.key === currentRangeKey ? analyticsState.data : null;
  const isRangeLoading = loading || !analyticsData;

  const fetchAnalyticsData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      const reqKey = currentRangeKey;
      try {
        const params = { range: selectedRange, gta6Target };
        if (selectedRange === "custom") {
          params.startDate = customStart;
          params.endDate = customEnd;
        }
        const data = await logService.getAnalytics(params);
        setAnalyticsState({ key: reqKey, data });
      } catch {
        if (!silent) {
          notify.error("Failed to load analytics");
        }
      } finally {
        if (!silent) setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedRange, customStart, customEnd, gta6Target, currentRangeKey]
  );

  useEffect(() => {
    let active = true;
    const reqKey = currentRangeKey;
    const params = { range: selectedRange, gta6Target };
    if (selectedRange === "custom") {
      params.startDate = customStart;
      params.endDate = customEnd;
    }
    logService
      .getAnalytics(params)
      .then((data) => {
        if (active) setAnalyticsState({ key: reqKey, data });
      })
      .catch(() => {
        if (active) notify.error("Failed to load analytics");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedRange, customStart, customEnd, gta6Target, currentRangeKey]);

  // Real-time WebSocket Listeners (Silent refresh)
  useEffect(() => {
    const handleSilentRefresh = () => {
      fetchAnalyticsData(true);
    };

    socket.on("screen_updated", handleSilentRefresh);
    socket.on("log_added", handleSilentRefresh);
    socket.on("booking_created", handleSilentRefresh);
    socket.on("booking_updated", handleSilentRefresh);
    socket.on("booking_deleted", handleSilentRefresh);
    socket.on("task_status_changed", handleSilentRefresh);

    return () => {
      socket.off("screen_updated", handleSilentRefresh);
      socket.off("log_added", handleSilentRefresh);
      socket.off("booking_created", handleSilentRefresh);
      socket.off("booking_updated", handleSilentRefresh);
      socket.off("booking_deleted", handleSilentRefresh);
      socket.off("task_status_changed", handleSilentRefresh);
    };
  }, [fetchAnalyticsData]);

  const {
    summary,
    chartData,
    hourlyTraffic,
    stationList,
    modeList,
    topPlayers,
    staffAnalytics,
    hardwareStats,
    taskStats,
    screens,
    gta6Analytics,
    bookingStats,
  } = useMemo(() => {
    return {
      summary: analyticsData?.summary || {
        totalRevenue: 0,
        cashRevenue: 0,
        upiRevenue: 0,
        totalSessions: 0,
        totalDurationMins: 0,
        avgRevenuePerSession: 0,
        avgDurationMins: 0,
        peakHourFormatted: "No Data",
        deltas: {},
      },
      chartData: analyticsData?.chartData || [],
      hourlyTraffic: analyticsData?.hourlyTraffic || [],
      stationList: analyticsData?.stationList || [],
      modeList: analyticsData?.modeList || [],
      topPlayers: analyticsData?.topPlayers || [],
      staffAnalytics: analyticsData?.staffAnalytics || [],
      hardwareStats: analyticsData?.hardwareStats || {
        totalRepairExpenses: 0,
        totalIssuesReported: 0,
        activeDevices: 0,
        maintenanceDevices: 0,
      },
      taskStats: analyticsData?.taskStats || {
        totalTasks: 0,
        completed: 0,
        pending: 0,
        completionRatePct: 0,
      },
      screens: analyticsData?.screens || [],
      gta6Analytics: analyticsData?.gta6Analytics || null,
      bookingStats: analyticsData?.bookingStats || null,
    };
  }, [analyticsData]);

  const cashPct = summary.totalRevenue
    ? Math.round((summary.cashRevenue / summary.totalRevenue) * 100)
    : 0;
  const upiPct = summary.totalRevenue
    ? Math.round((summary.upiRevenue / summary.totalRevenue) * 100)
    : 0;
  const totalHoursPlayed =
    Math.round(((summary.totalDurationMins || 0) / 60) * 10) / 10;

  const handleExportFullReport = () => {
    if (!analyticsData) {
      notify.error("No data available to export");
      return;
    }

    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = [
      ["THE GRID — EXECUTIVE ANALYTICS & GTA 6 ROI REPORT"],
      ["Timeframe", selectedRange],
      ["Generated At", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })],
      [],
      ["--- 1. CORE FINANCIAL SUMMARY ---"],
      ["Metric", "Value"],
      ["Period Gross Revenue (INR)", summary.totalRevenue],
      ["Cash Revenue (INR)", summary.cashRevenue],
      ["UPI / GPay Revenue (INR)", summary.upiRevenue],
      ["Total Sessions Served", summary.totalSessions],
      ["Total Playtime (Minutes)", summary.totalDurationMins || 0],
      ["Avg Revenue / Session (INR)", summary.avgRevenuePerSession],
      ["Avg Session Duration (Mins)", summary.avgDurationMins],
      ["Busiest Peak Hour (IST)", summary.peakHourFormatted],
      [],
      ["--- 2. GTA 6 SETUP INVESTMENT ROI TRACKER ---"],
      ["Metric", "Value"],
      ["Setup Investment Target (INR)", gta6Analytics?.investmentTarget || 25000],
      ["Total Recovered All-Time (INR)", gta6Analytics?.totalRecovered || 0],
      ["Walk-In / Checked-Out Log Revenue (INR)", gta6Analytics?.logRevenueAllTime || 0],
      ["Active Pre-Booked GTA 6 Passes (INR)", gta6Analytics?.activeBookingsRevenue || 0],
      ["Remaining to Break-Even (INR)", gta6Analytics?.remainingToBreakEven || 0],
      ["Net Profit Over Setup Cost (INR)", gta6Analytics?.netProfit || 0],
      ["Recovery Percentage", `${gta6Analytics?.recoveryPct || 0}%`],
      ["All-Time GTA 6 Sessions", gta6Analytics?.allTimeSessions || 0],
      ["All-Time GTA 6 Playtime (Hours)", gta6Analytics?.allTimeHours || 0],
      ["Period GTA 6 Revenue (INR)", gta6Analytics?.periodRevenue || 0],
      ["Period GTA 6 Sessions", gta6Analytics?.periodSessions || 0],
      [],
      ["--- 3. STATION PERFORMANCE ---"],
      ["Station", "Revenue (INR)", "Sessions", "Minutes Played"],
      ...stationList.map((s) => [s.name, s.value, s.sessions, s.totalMinutes]),
      [],
      ["--- 4. GAME MODE BREAKDOWN ---"],
      ["Game Mode", "Revenue (INR)", "Sessions", "Minutes Played"],
      ...modeList.map((m) => [m.name, m.value, m.sessions, m.totalMinutes]),
      [],
      ["--- 5. STAFF SHIFT COLLECTIONS ---"],
      ["Operator", "Total Revenue (INR)", "Cash (INR)", "UPI (INR)", "Sessions", "Avg / Session"],
      ...staffAnalytics.map((st) => [
        st.name,
        st.totalRevenue,
        st.cashCollected,
        st.upiCollected,
        st.sessionsLogged,
        st.avgPerSession,
      ]),
      [],
      ["--- 6. TOP PLAYERS LEADERBOARD ---"],
      ["Player", "Total Spent (INR)", "Sessions", "Minutes Played"],
      ...topPlayers.map((p) => [p.name, p.spent, p.sessions, p.totalMins]),
      [],
      ["--- 7. DAILY REVENUE TREND ---"],
      ["Date", "Total Revenue (INR)", "Total Sessions", "GTA 6 Revenue (INR)", "GTA 6 Sessions"],
      ...chartData.map((d) => [
        d.date,
        d.revenue,
        d.sessions,
        d.gta6Revenue || 0,
        d.gta6Sessions || 0,
      ]),
    ];

    const csvContent = rows.map((r) => r.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `TheGrid_Analytics_GTA6_ROI_${selectedRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify.success("Report exported");
  };

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Vercel / iOS Native Top Bar */}
      <div className="flex flex-col gap-3.5 border-b border-white/[0.07] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Overview
            </h1>
            <p className="mt-0.5 text-xs text-sub">
              Live floor telemetry, GTA 6 ROI recovery, and revenue analytics.
            </p>
          </div>

          {/* Mobile Quick Actions */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={() => fetchAnalyticsData(true)}
              className={`grid size-8 cursor-pointer place-items-center rounded-lg border border-white/[0.08] bg-[#0b0e17] text-sub transition-transform active:scale-95 ${FOCUS_RING}`}
              aria-label="Refresh analytics"
            >
              <ArrowClockwise
                size={14}
                className={refreshing ? "animate-spin text-primary-cyan" : ""}
              />
            </button>
            <button
              type="button"
              onClick={handleExportFullReport}
              className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-2.5 font-mono text-[11px] font-bold text-[#05070E] transition-transform active:scale-95 ${FOCUS_RING}`}
            >
              <DownloadSimple size={13} weight="bold" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* iOS Segmented Pill Timeframe Switcher + Desktop Actions */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div
            role="tablist"
            aria-label="Timeframe"
            className="flex items-center gap-0.5 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#090c14] p-1 no-scrollbar"
          >
            {RANGES.map((r) => {
              const active = selectedRange === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedRange(r.value)}
                  className={`relative shrink-0 cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors touch-manipulation ${
                    active ? "text-main" : "text-sub hover:text-main"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="adminRangeSegment"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg border border-white/[0.1] bg-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]"
                    />
                  )}
                  <span className="relative z-10 sm:hidden">{r.shortLabel}</span>
                  <span className="relative z-10 hidden sm:inline">{r.label}</span>
                </button>
              );
            })}
          </div>

          {selectedRange === "custom" && (
            <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#090c14] px-2.5 py-1.5">
              <CalendarBlank size={13} className="shrink-0 text-primary-cyan" />
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-28 bg-transparent font-mono text-[11px] text-main focus:outline-none"
              />
              <span className="font-mono text-[10px] text-sub">→</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-28 bg-transparent font-mono text-[11px] text-main focus:outline-none"
              />
            </div>
          )}

          {/* Desktop Quick Actions */}
          <div className="hidden items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => fetchAnalyticsData(true)}
              className={`grid size-8.5 cursor-pointer place-items-center rounded-xl border border-white/[0.08] bg-[#0b0e17] text-sub transition-all hover:border-white/[0.16] hover:text-main active:scale-95 ${FOCUS_RING}`}
              title="Refresh analytics"
            >
              <ArrowClockwise
                size={15}
                className={refreshing ? "animate-spin text-primary-cyan" : ""}
              />
            </button>

            <button
              type="button"
              onClick={handleExportFullReport}
              className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] ${FOCUS_RING}`}
            >
              <DownloadSimple size={14} weight="bold" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {isRangeLoading ? (
        <Loader
          variant="skeleton-dashboard"
          text="Syncing telemetry..."
        />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={currentRangeKey}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="space-y-5 sm:space-y-6"
          >
            {/* 1. Live Console Floor Grid */}
            <LiveScreensGrid screens={screens} />

            {/* 2. Vercel-Style 1px Hairline Metrics Ledger */}
            <section
              aria-label="Key performance metrics"
              className={`relative rounded-2xl border shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] ${
                isSnowGlass
                  ? "border-sky-100/[0.15] bg-[#0b0e17]/72 backdrop-blur-xl"
                  : "border-white/[0.08] bg-[#0b0e17]"
              }`}
            >
              <SeasonalCardDecor />
              <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.06] overflow-hidden rounded-2xl lg:grid-cols-4 lg:divide-y-0">
              {/* Cell 1: Gross Revenue + Inline Cash/UPI Bar */}
              <div className="flex flex-col justify-between p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-sub">
                    Gross Revenue
                  </span>
                  <DeltaBadge deltaPct={summary.deltas?.revenuePct} />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums text-main sm:text-3xl">
                  {formatINR(summary.totalRevenue)}
                </p>
                <div className="mt-3 space-y-1.5">
                  <div className="flex h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      style={{ width: `${cashPct}%` }}
                      className="h-full bg-emerald-400 transition-all duration-500"
                    />
                    <div
                      style={{ width: `${upiPct}%` }}
                      className="h-full bg-sky-400 transition-all duration-500"
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10px] text-sub">
                    <span>
                      Cash <strong className="text-emerald-400">{cashPct}%</strong>
                    </span>
                    <span>
                      UPI <strong className="text-sky-400">{upiPct}%</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Cell 2: Sessions Served */}
              <div className="flex flex-col justify-between p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-sub">
                    Sessions
                  </span>
                  <DeltaBadge deltaPct={summary.deltas?.sessionsPct} />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums text-main sm:text-3xl">
                  {summary.totalSessions}
                </p>
                <p className="mt-3 font-mono text-[11px] text-sub">
                  <strong className="text-main">{totalHoursPlayed}h</strong> total console time
                </p>
              </div>

              {/* Cell 3: Avg Ticket */}
              <div className="flex flex-col justify-between p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-sub">
                    Avg Ticket
                  </span>
                  <DeltaBadge deltaPct={summary.deltas?.avgSessionPct} />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums text-main sm:text-3xl">
                  {formatINR(summary.avgRevenuePerSession)}
                </p>
                <p className="mt-3 font-mono text-[11px] text-sub">
                  Avg length <strong className="text-main">{summary.avgDurationMins}m</strong>
                </p>
              </div>

              {/* Cell 4: Peak Traffic Slot */}
              <div className="flex flex-col justify-between p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-sub">
                    Peak Traffic
                  </span>
                  <span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9px] text-sub">
                    IST
                  </span>
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums text-amber-400 sm:text-3xl">
                  {summary.peakHourFormatted}
                </p>
                <p className="mt-3 font-mono text-[11px] text-sub">
                  Busiest checkout window
                </p>
              </div>
              </div>
            </section>

            {/* 3. GTA 6 ₹25,000 Setup ROI & Launch Analytics Panel */}
            <Gta6AnalyticsPanel
              gta6Analytics={gta6Analytics}
              onTargetChange={(newTarget) => setGta6Target(newTarget)}
            />

            {/* 4. Live Bookings & Pending WhatsApp Approval Queue */}
            <BookingsOverviewPanel bookingStats={bookingStats} />

            {/* 5. Row: Daily Revenue Trend & Cash/UPI Ledger */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:col-span-8">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h2 className="text-sm font-semibold tracking-tight text-main">
                      Revenue &amp; GTA 6 Trajectory
                    </h2>
                    <p className="text-xs text-sub">
                      Daily checkouts &amp; GTA 6 contribution
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-emerald-400">
                    {formatINR(summary.totalRevenue)}
                  </span>
                </div>

                <RevenueChart data={chartData} />
              </div>

              {/* iOS-Style Collections Breakdown Card */}
              <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:col-span-4">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-main">
                    Collections Breakdown
                  </h2>
                  <p className="text-xs text-sub">
                    Includes direct &amp; split checkouts
                  </p>
                </div>

                <div className="my-5 space-y-4">
                  {/* Cash */}
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <span className="flex items-center gap-2 text-xs font-medium text-sub">
                        <span className="size-2 rounded-full bg-emerald-400" />
                        Cash Drawer
                      </span>
                      <div className="text-right font-mono">
                        <span className="text-sm font-bold tabular-nums text-main">
                          {formatINR(summary.cashRevenue)}
                        </span>
                        <span className="ml-1.5 text-[11px] text-sub">
                          {cashPct}%
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        style={{ width: `${cashPct}%` }}
                        className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                      />
                    </div>
                  </div>

                  {/* UPI */}
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <span className="flex items-center gap-2 text-xs font-medium text-sub">
                        <span className="size-2 rounded-full bg-sky-400" />
                        UPI / GPay QR
                      </span>
                      <div className="text-right font-mono">
                        <span className="text-sm font-bold tabular-nums text-main">
                          {formatINR(summary.upiRevenue)}
                        </span>
                        <span className="ml-1.5 text-[11px] text-sub">
                          {upiPct}%
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        style={{ width: `${upiPct}%` }}
                        className="h-full rounded-full bg-sky-400 transition-all duration-300"
                      />
                    </div>
                  </div>
                </div>

                {/* Hairline Summary Footer */}
                <div className="grid grid-cols-2 divide-x divide-white/[0.06] rounded-xl border border-white/[0.06] bg-[#070910] p-2.5 text-center font-mono">
                  <div>
                    <p className="text-[10px] text-sub">Digital Share</p>
                    <p className="mt-0.5 text-xs font-bold text-sky-400">{upiPct}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-sub">Cash Share</p>
                    <p className="mt-0.5 text-xs font-bold text-emerald-400">{cashPct}%</p>
                  </div>
                </div>
              </div>
            </div>

            {/* 6. Row: Station / Mode Share & Hourly Traffic */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:col-span-7">
                <div className="pb-3">
                  <h2 className="text-sm font-semibold tracking-tight text-main">
                    Station &amp; Mode Share
                  </h2>
                  <p className="text-xs text-sub">
                    Revenue distribution by console or game mode
                  </p>
                </div>

                <StationDistribution stationData={stationList} modeData={modeList} />
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:col-span-5">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h2 className="text-sm font-semibold tracking-tight text-main">
                      Hourly Traffic
                    </h2>
                    <p className="text-xs text-sub">
                      Session checkouts by time of day (10 AM – 11 PM)
                    </p>
                  </div>
                  <span className="rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-400">
                    Peak: {summary.peakHourFormatted}
                  </span>
                </div>

                <HourlyTrafficChart data={hourlyTraffic} />
              </div>
            </div>

            {/* 7. Row: Staff Shift Collections & Top Players */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <StaffPerformancePanel staffAnalytics={staffAnalytics} />
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:col-span-5">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h2 className="text-sm font-semibold tracking-tight text-main">
                      Top Players
                    </h2>
                    <p className="text-xs text-sub">Ranked by total spend in range</p>
                  </div>
                  <span className="font-mono text-[11px] text-sub">
                    Top {topPlayers.length}
                  </span>
                </div>

                <TopPlayersLeaderboard players={topPlayers} />
              </div>
            </div>

            {/* 8. Row: Operational Health */}
            <OperationalHealth hardwareStats={hardwareStats} taskStats={taskStats} />
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
