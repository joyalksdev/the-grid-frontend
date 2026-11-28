// src/components/admin/LiveScreensGrid.jsx
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BellRinging,
} from "@phosphor-icons/react";
import { formatINR } from "../../utils/format";

function formatRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0
    ? [h, m, s].map((v) => String(v).padStart(2, "0")).join(":")
    : [m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function isGta6Mode(mode) {
  return mode === "GTA 6" || mode === "GTA6_Launch" || mode === "GTA6";
}

export default function LiveScreensGrid({ screens }) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const hasOccupied =
    Array.isArray(screens) && screens.some((s) => s.status === "occupied");

  useEffect(() => {
    if (!hasOccupied) return;
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [hasOccupied]);

  if (!screens || screens.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17] p-6 text-center font-mono text-xs text-sub">
        No gaming consoles configured.
      </div>
    );
  }

  const occupiedCount = screens.filter((s) => s.status === "occupied").length;
  const activeLiveRevenue = screens.reduce(
    (sum, s) =>
      s.status === "occupied" && s.activeSession
        ? sum + Number(s.activeSession.estimatedCost || 0)
        : sum,
    0
  );

  return (
    <section aria-label="Live floor status" className="space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2">
            <span
              className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                occupiedCount > 0 ? "animate-ping bg-emerald-400" : "bg-sub"
              }`}
            />
            <span
              className={`relative inline-flex size-2 rounded-full ${
                occupiedCount > 0 ? "bg-emerald-400" : "bg-sub"
              }`}
            />
          </span>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-sub">
            Live Floor ({occupiedCount}/{screens.length})
          </h2>
          {activeLiveRevenue > 0 && (
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
              {formatINR(activeLiveRevenue)} active
            </span>
          )}
        </div>

        <Link
          to="/screens"
          className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-sub transition-colors hover:text-main"
        >
          <span>Floor Controls</span>
          <ArrowUpRight size={12} />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {screens.map((screen) => {
          const isOccupied = screen.status === "occupied";
          const session = screen.activeSession;
          const isGta6 = isOccupied && isGta6Mode(session?.mode);

          const endMs = session?.endTime ? new Date(session.endTime).getTime() : 0;
          const startMs = session?.startTime
            ? new Date(session.startTime).getTime()
            : 0;
          const msLeft = isOccupied && endMs ? Math.max(0, endMs - nowMs) : 0;
          const timeUp = isOccupied && endMs > 0 && msLeft === 0;
          const isWarning = isOccupied && !timeUp && msLeft <= 10 * 60 * 1000;

          const totalMs =
            startMs && endMs > startMs
              ? endMs - startMs
              : session?.duration
              ? session.duration * 60 * 1000
              : 0;
          const progress =
            totalMs > 0 ? Math.min(1, Math.max(0, msLeft / totalMs)) : 0;

          return (
            <Link
              key={screen._id || screen.screenId}
              to="/screens"
              className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 transition-all active:scale-[0.99] ${
                timeUp
                  ? "border-occupied/50 bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,0,85,0.2)]"
                  : isGta6
                  ? "border-fuchsia-500/40 bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(232,121,249,0.2)]"
                  : isOccupied
                  ? "border-white/[0.14] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                  : "border-white/[0.07] bg-[#0b0e17]/70 hover:border-white/[0.14]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-semibold text-main">
                    {screen.name}
                  </span>
                  <span className="font-mono text-[10px] text-sub">
                    {screen.type}
                  </span>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    timeUp
                      ? "bg-occupied/15 text-occupied"
                      : isGta6
                      ? "bg-fuchsia-500/15 text-fuchsia-300"
                      : isWarning
                      ? "bg-warning/15 text-warning"
                      : isOccupied
                      ? "bg-primary-cyan/12 text-primary-cyan"
                      : "bg-white/[0.04] text-sub"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      timeUp
                        ? "animate-ping bg-occupied"
                        : isGta6
                        ? "animate-pulse bg-fuchsia-400"
                        : isWarning
                        ? "animate-pulse bg-warning"
                        : isOccupied
                        ? "animate-pulse bg-primary-cyan"
                        : "bg-available"
                    }`}
                  />
                  {timeUp
                    ? "Time Up"
                    : isGta6
                    ? "GTA 6"
                    : isWarning
                    ? "Ending"
                    : isOccupied
                    ? session?.mode || "Active"
                    : "Ready"}
                </span>
              </div>

              {isOccupied && session ? (
                <div className="mt-3 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-xs font-medium text-sub">
                      {session.player || "Guest"}{" "}
                      <span className="font-mono text-[10px] text-sub/70">
                        · {session.duration}m
                      </span>
                    </span>

                    <div className="flex items-baseline gap-2 font-mono">
                      <span className="text-xs font-semibold text-emerald-400">
                        {formatINR(session.estimatedCost || 0)}
                      </span>
                      <span
                        className={`text-sm font-bold tabular-nums ${
                          timeUp
                            ? "text-occupied"
                            : isWarning
                            ? "text-warning"
                            : isGta6
                            ? "text-fuchsia-300"
                            : "text-main"
                        }`}
                      >
                        {timeUp ? (
                          <span className="inline-flex items-center gap-1">
                            <BellRinging size={12} weight="fill" />
                            00:00
                          </span>
                        ) : (
                          formatRemaining(msLeft)
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Minimal Hairline Progress Bar */}
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      style={{ width: `${Math.round(progress * 100)}%` }}
                      className={`h-full rounded-full transition-all duration-1000 ${
                        timeUp
                          ? "bg-occupied"
                          : isWarning
                          ? "bg-warning"
                          : isGta6
                          ? "bg-gradient-to-r from-fuchsia-500 to-amber-400"
                          : "bg-primary-cyan"
                      }`}
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-2 font-mono text-[11px] text-sub/70">
                  <span>Available for walk-in</span>
                  <span className="text-sub transition-transform group-hover:translate-x-0.5 group-hover:text-main">
                    Start →
                  </span>
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
