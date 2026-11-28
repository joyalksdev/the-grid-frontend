// src/components/admin/BookingsOverviewPanel.jsx
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Plus,
} from "@phosphor-icons/react";
import { formatINR } from "../../utils/format";

function format12HourTime(timeStr) {
  if (!timeStr) return "";
  if (/am|pm/i.test(timeStr)) return timeStr;
  const parts = String(timeStr).split(":");
  if (parts.length < 2) return timeStr;
  let hour = parseInt(parts[0], 10);
  const minute = parts[1];
  if (isNaN(hour)) return timeStr;
  const ampm = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${String(hour).padStart(2, "0")}:${minute} ${ampm}`;
}

export default function BookingsOverviewPanel({ bookingStats }) {
  if (!bookingStats) return null;

  const {
    pendingCount = 0,
    pendingRevenue = 0,
    confirmedCount = 0,
    completedCount = 0,
    pendingQueue = [],
    todayUpcoming = [],
  } = bookingStats;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Pending WhatsApp Approvals */}
      <div
        className={`flex flex-col justify-between rounded-2xl border bg-[#0b0e17] p-4 sm:p-5 lg:col-span-5 ${
          pendingCount > 0
            ? "border-amber-400/35 shadow-[inset_0_1px_0_0_rgba(251,191,36,0.2)]"
            : "border-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
        }`}
      >
        <div className="flex items-center justify-between pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-main">
                Pending WhatsApp Locks
              </h2>
              {pendingCount > 0 && (
                <span className="size-1.5 rounded-full bg-amber-400 animate-ping" />
              )}
            </div>
            <p className="text-xs text-sub">
              Slot holds awaiting payment verification
            </p>
          </div>

          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
              pendingCount > 0
                ? "bg-amber-400/15 text-amber-300"
                : "bg-white/[0.05] text-sub"
            }`}
          >
            {pendingCount}
          </span>
        </div>

        {pendingQueue.length === 0 ? (
          <div className="my-3 flex flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-[#070910] py-7 text-center">
            <p className="text-xs font-medium text-main">Queue clear</p>
            <p className="mt-0.5 font-mono text-[11px] text-sub">
              All WhatsApp booking locks verified
            </p>
          </div>
        ) : (
          <div className="my-2 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
            {pendingQueue.map((b) => (
              <div
                key={b._id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-xs font-medium text-main">
                      {b.customerName}
                    </span>
                    {b.orderId && (
                      <span className="font-mono text-[10px] text-amber-300">
                        {b.orderId}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-sub">
                    {b.station} · {b.date} · {format12HourTime(b.startTime)} ({b.duration}m)
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="font-mono text-xs font-bold tabular-nums text-amber-300">
                    {formatINR(b.totalAmount)}
                  </span>
                  <Link
                    to="/booking?tab=pending_whatsapp"
                    className="rounded-lg bg-amber-400/15 px-2 py-1 font-mono text-[10px] font-bold text-amber-300 transition-colors hover:bg-amber-400/25"
                  >
                    Review
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 font-mono text-[11px]">
          <span className="text-sub">
            Hold Value: <strong className="text-main">{formatINR(pendingRevenue)}</strong>
          </span>
          <Link
            to="/booking?tab=pending_whatsapp"
            className="inline-flex items-center gap-1 font-medium text-sub transition-colors hover:text-main"
          >
            <span>Approval Queue</span>
            <ArrowUpRight size={12} />
          </Link>
        </div>
      </div>

      {/* Today's Reservations */}
      <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:col-span-7">
        <div className="flex items-center justify-between gap-2 pb-3">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-main">
              Today&apos;s Schedule
            </h2>
            <p className="text-xs text-sub">
              {bookingStats.todayDate} · {confirmedCount} active · {completedCount} completed
            </p>
          </div>

          <Link
            to="/booking/new"
            className="inline-flex h-7.5 items-center gap-1 rounded-lg bg-white px-2.5 font-mono text-[11px] font-bold text-[#05070E] transition-transform active:scale-95"
          >
            <Plus size={12} weight="bold" />
            <span>New</span>
          </Link>
        </div>

        {todayUpcoming.length === 0 ? (
          <div className="my-3 flex flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-[#070910] py-7 text-center">
            <p className="text-xs font-medium text-main">No reservations today</p>
            <p className="mt-0.5 font-mono text-[11px] text-sub">
              Walk-in sessions and online passes appear here automatically
            </p>
          </div>
        ) : (
          <div className="my-2 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
            {todayUpcoming.map((b) => {
              const isGta6 =
                b.mode === "GTA 6" || b.mode === "GTA6_Launch" || b.mode === "GTA6";
              return (
                <div
                  key={b._id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-medium text-main">
                        {b.customerName}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                          isGta6
                            ? "bg-fuchsia-500/15 text-fuchsia-300"
                            : "bg-white/[0.05] text-sub"
                        }`}
                      >
                        {isGta6 ? "GTA 6" : b.mode || "Single"}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] text-sub">
                      {b.station} ·{" "}
                      <strong className="text-main">{format12HourTime(b.startTime)}</strong> (
                      {b.duration}m)
                    </p>
                  </div>

                  <div className="shrink-0 text-right font-mono">
                    <p className="text-xs font-bold tabular-nums text-emerald-400">
                      {formatINR(b.totalAmount)}
                    </p>
                    <span
                      className={`text-[9px] uppercase ${
                        b.status === "checked_in"
                          ? "text-primary-cyan"
                          : b.status === "pending"
                          ? "text-amber-300"
                          : "text-sub"
                      }`}
                    >
                      {b.status.replace("_", " ")}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 font-mono text-[11px]">
          <span className="text-sub">
            Active Reservations: <strong className="text-main">{confirmedCount}</strong>
          </span>
          <Link
            to="/booking"
            className="inline-flex items-center gap-1 font-medium text-sub transition-colors hover:text-main"
          >
            <span>All Bookings</span>
            <ArrowUpRight size={12} />
          </Link>
        </div>
      </div>
    </div>
  );
}
