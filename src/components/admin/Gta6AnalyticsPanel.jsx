// src/components/admin/Gta6AnalyticsPanel.jsx
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  PencilSimple,
  Check,
  ArrowUpRight,
} from "@phosphor-icons/react";
import { formatINR } from "../../utils/format";

const STORAGE_KEY = "grid_gta6_investment_target";

export default function Gta6AnalyticsPanel({
  gta6Analytics,
  onTargetChange,
}) {
  const defaultTarget = gta6Analytics?.investmentTarget || 25000;
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? Number(saved) : defaultTarget;
  });

  if (!gta6Analytics) return null;

  const investmentTarget =
    Number(targetInput) > 0 ? Number(targetInput) : defaultTarget;
  const totalRecovered = Number(gta6Analytics.totalRecovered || 0);
  const logRevenueAllTime = Number(gta6Analytics.logRevenueAllTime || 0);
  const activeBookingsRevenue = Number(gta6Analytics.activeBookingsRevenue || 0);
  const bookingPendingRevenue = Number(gta6Analytics.bookingPendingRevenue || 0);

  const remainingToBreakEven = Math.max(0, investmentTarget - totalRecovered);
  const netProfit = Math.max(0, totalRecovered - investmentTarget);
  const isBreakEven = totalRecovered >= investmentTarget;
  const recoveryPct = Math.min(
    100,
    Math.round((totalRecovered / investmentTarget) * 1000) / 10
  );

  const avgSessionVal = Math.max(150, gta6Analytics.avgRevenuePerSession || 250);
  const sessionsNeeded =
    remainingToBreakEven > 0 ? Math.ceil(remainingToBreakEven / avgSessionVal) : 0;
  const hoursNeededAt250 =
    remainingToBreakEven > 0 ? Math.ceil(remainingToBreakEven / 250) : 0;
  const slots30mNeededAt150 =
    remainingToBreakEven > 0 ? Math.ceil(remainingToBreakEven / 150) : 0;

  const handleSaveTarget = (e) => {
    e.preventDefault();
    const clean = Math.max(1000, Number(targetInput) || 25000);
    setTargetInput(clean);
    localStorage.setItem(STORAGE_KEY, String(clean));
    setIsEditingTarget(false);
    if (onTargetChange) {
      onTargetChange(clean);
    }
  };

  const stationBreakdown = gta6Analytics.stationBreakdown || [];
  const topPlayers = gta6Analytics.topPlayers || [];

  return (
    <section className="relative overflow-hidden rounded-2xl border border-fuchsia-500/30 bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(232,121,249,0.22)]">
      {/* Subtle Vice City Top Accent Hairline */}
      <div
        aria-hidden="true"
        className="h-0.5 w-full bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400"
      />

      <div className="p-4 sm:p-5">
        {/* Top Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-fuchsia-500/35 bg-fuchsia-500/10 p-1.5">
              <img
                src="/gta-6-logo.png"
                alt="GTA 6"
                className="h-full w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-main sm:text-base">
                  GTA 6 Setup ROI &amp; Recovery
                </h2>
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    isBreakEven
                      ? "border-emerald-400/35 bg-emerald-400/12 text-emerald-300"
                      : "border-fuchsia-400/35 bg-fuchsia-500/15 text-fuchsia-300"
                  }`}
                >
                  {isBreakEven
                    ? `Break-Even (+${formatINR(netProfit)})`
                    : `${recoveryPct}% Recovered`}
                </span>
              </div>
              <p className="text-xs text-sub">
                All-time GTA 6 sessions &amp; passes against your{" "}
                <span className="font-mono font-semibold text-fuchsia-300">
                  {formatINR(investmentTarget)}
                </span>{" "}
                setup cost
              </p>
            </div>
          </div>

          {/* Target Editor & Link */}
          <div className="flex flex-wrap items-center gap-2">
            {isEditingTarget ? (
              <form onSubmit={handleSaveTarget} className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  className="h-7.5 w-24 rounded-lg border border-fuchsia-500/40 bg-[#070910] px-2 font-mono text-xs font-bold text-main focus:outline-none focus:ring-1 focus:ring-fuchsia-400"
                />
                <button
                  type="submit"
                  className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-lg bg-fuchsia-500 px-2.5 font-mono text-[11px] font-bold text-white transition-transform active:scale-95"
                >
                  <Check size={12} weight="bold" /> Save
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTarget(true)}
                className="inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#070910] px-2.5 font-mono text-[11px] font-medium text-sub transition-colors hover:border-fuchsia-500/40 hover:text-main"
              >
                <span>Setup: {formatINR(investmentTarget)}</span>
                <PencilSimple size={11} />
              </button>
            )}

            <Link
              to="/booking?tab=active"
              className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-white/[0.08] bg-[#070910] px-2.5 font-mono text-[11px] font-medium text-sub transition-colors hover:border-white/[0.18] hover:text-main"
            >
              <span>Passes</span>
              <ArrowUpRight size={11} />
            </Link>
          </div>
        </div>

        {/* Recovery Progress Block */}
        <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#070910] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-fuchsia-300">
                Total Recovered
              </span>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold tracking-tight tabular-nums text-main sm:text-3xl">
                  {formatINR(totalRecovered)}
                </span>
                <span className="font-mono text-xs text-sub">
                  of {formatINR(investmentTarget)}
                </span>
              </div>
            </div>

            <div className="text-right font-mono">
              {isBreakEven ? (
                <>
                  <span className="text-[10px] uppercase tracking-wider text-emerald-400">
                    Net ROI Profit
                  </span>
                  <p className="text-base font-bold tabular-nums text-emerald-400 sm:text-lg">
                    +{formatINR(netProfit)} ({gta6Analytics.roiMultiplier}x)
                  </p>
                </>
              ) : (
                <>
                  <span className="text-[10px] uppercase tracking-wider text-amber-300">
                    Left to Break-Even
                  </span>
                  <p className="text-base font-bold tabular-nums text-amber-300 sm:text-lg">
                    {formatINR(remainingToBreakEven)}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Vice City Gradient Bar */}
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${recoveryPct}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400"
            />
          </div>

          <div className="mt-2.5 flex flex-col justify-between gap-1.5 font-mono text-[11px] text-sub sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Logs: <strong className="text-main">{formatINR(logRevenueAllTime)}</strong>
              </span>
              {activeBookingsRevenue > 0 && (
                <span>
                  Active Passes:{" "}
                  <strong className="text-emerald-400">
                    +{formatINR(activeBookingsRevenue)}
                  </strong>
                </span>
              )}
              {bookingPendingRevenue > 0 && (
                <span>
                  Pending WhatsApp:{" "}
                  <strong className="text-amber-400">
                    {formatINR(bookingPendingRevenue)} ({gta6Analytics.pendingBookingsCount})
                  </strong>
                </span>
              )}
            </div>

            {!isBreakEven ? (
              <span className="text-fuchsia-300">
                ~<strong>{hoursNeededAt250}</strong> hrs (@ ₹250) or{" "}
                <strong>{slots30mNeededAt150}</strong> × 30m (@ ₹150) left
              </span>
            ) : (
              <span className="font-semibold text-emerald-400">
                100% of setup cost recovered
              </span>
            )}
          </div>
        </div>

        {/* Hairline 4-Cell Telemetry Strip */}
        <div className="mt-3.5 grid grid-cols-2 divide-x divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910] lg:grid-cols-4 lg:divide-y-0">
          <div className="p-3">
            <span className="font-mono text-[10px] text-sub">Period GTA 6</span>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-main sm:text-lg">
              {formatINR(gta6Analytics.periodRevenue || 0)}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-fuchsia-300">
              {gta6Analytics.periodShareOfTotalRevenuePct || 0}% of period total
            </p>
          </div>

          <div className="p-3">
            <span className="font-mono text-[10px] text-sub">All-Time Playtime</span>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-main sm:text-lg">
              {gta6Analytics.allTimeSessions || 0}{" "}
              <span className="text-xs font-normal text-sub">
                ({gta6Analytics.allTimeHours || 0}h)
              </span>
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-sub">
              Range: <strong className="text-main">{gta6Analytics.periodSessions || 0}</strong>{" "}
              sessions
            </p>
          </div>

          <div className="p-3">
            <span className="font-mono text-[10px] text-sub">Avg GTA 6 Ticket</span>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-main sm:text-lg">
              {formatINR(gta6Analytics.avgRevenuePerSession || 250)}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-sub">
              {isBreakEven ? (
                <span className="text-emerald-400">Pure net profit</span>
              ) : (
                <>~{sessionsNeeded} sessions to break even</>
              )}
            </p>
          </div>

          <div className="p-3">
            <span className="font-mono text-[10px] text-sub">Online Passes</span>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-main sm:text-lg">
              {gta6Analytics.confirmedBookingsCount || 0}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-sub">
              <strong className="text-emerald-400">
                {gta6Analytics.extensionBookingsCount || 0}
              </strong>{" "}
              ext ·{" "}
              <strong className="text-amber-400">
                {gta6Analytics.pendingBookingsCount || 0}
              </strong>{" "}
              pending
            </p>
          </div>
        </div>

        {/* Bottom Split: Console Split + Vice City Top Players */}
        {(stationBreakdown.length > 0 || topPlayers.length > 0) && (
          <div className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-12">
            {/* Screen 1 & Screen 2 GTA 6 Split */}
            <div className="rounded-xl border border-white/[0.07] bg-[#070910] p-3.5 lg:col-span-6">
              <div className="flex items-center justify-between pb-2.5">
                <span className="text-xs font-semibold text-main">
                  Console Split (Screen 1 &amp; 2)
                </span>
                <span className="font-mono text-[10px] text-sub">All-Time</span>
              </div>

              {stationBreakdown.length === 0 ? (
                <p className="py-4 text-center font-mono text-xs text-sub">
                  No GTA 6 console sessions logged yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {stationBreakdown.map((st) => {
                    const sharePct =
                      logRevenueAllTime > 0
                        ? Math.round((st.revenue / logRevenueAllTime) * 100)
                        : 0;
                    return (
                      <div key={st.station} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-main">{st.station}</span>
                          <span className="font-mono font-bold tabular-nums text-fuchsia-300">
                            {formatINR(st.revenue)}{" "}
                            <span className="text-[10px] font-normal text-sub">
                              ({sharePct}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            style={{ width: `${sharePct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400"
                          />
                        </div>
                        <div className="flex justify-between font-mono text-[10px] text-sub">
                          <span>{st.sessions} sessions</span>
                          <span>
                            {Math.round((st.totalMins / 60) * 10) / 10}h played
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top GTA 6 Players */}
            <div className="rounded-xl border border-white/[0.07] bg-[#070910] p-3.5 lg:col-span-6">
              <div className="flex items-center justify-between pb-2.5">
                <span className="text-xs font-semibold text-main">
                  Top GTA 6 Players
                </span>
                <span className="font-mono text-[10px] text-fuchsia-300">
                  Vice City Leaderboard
                </span>
              </div>

              {topPlayers.length === 0 ? (
                <p className="py-4 text-center font-mono text-xs text-sub">
                  No GTA 6 players recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {topPlayers.map((p, idx) => (
                    <div
                      key={p.name}
                      className="flex items-center justify-between py-2 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`grid size-5 shrink-0 place-items-center rounded font-mono text-[10px] font-bold ${
                            idx === 0
                              ? "bg-amber-400/20 text-amber-300"
                              : "bg-fuchsia-500/15 text-fuchsia-300"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-main">
                            {p.name}
                          </p>
                          <p className="font-mono text-[10px] text-sub">
                            {p.sessions}s · {p.totalMins}m
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-emerald-400">
                        {formatINR(p.spent)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
