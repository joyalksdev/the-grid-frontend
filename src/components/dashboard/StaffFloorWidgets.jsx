// src/components/dashboard/StaffFloorWidgets.jsx: Optional customizable floor widgets (Pending Tasks, Today's Bookings, Quick Actions) shown below Stations
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle,
  CalendarBlank,
  ArrowRight,
  ArrowsLeftRight,
  Clock,
  Play,
  WarningCircle,
  Tag,
  Receipt,
  HardDrives,
  PlusCircle,
} from "@phosphor-icons/react";
import { taskService } from "../../services/taskService";
import { bookingService } from "../../services/bookingService";
import { useSocket } from "../../context/SocketContext";
import { notify } from "../../utils/toastController";
import { getTodayISTDay } from "../tasks/taskTypes";
import {
  bookingMatchesScreen,
  formatBookingRef,
  isBookingExpired,
  normalizeBookingMode,
} from "../../utils/bookingSlots";

function getTodayISTDateStr() {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function format12h(timeStr) {
  if (!timeStr) return "--:--";
  if (/am|pm/i.test(timeStr)) return timeStr;
  const [hStr, mStr] = String(timeStr).split(":");
  let h = parseInt(hStr, 10);
  if (isNaN(h)) return timeStr;
  const period = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${mStr || "00"} ${period}`;
}

const BOOKING_STATUS_STYLE = {
  confirmed: "border-available/30 bg-available/10 text-available",
  checked_in: "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan",
  pending: "border-warning/30 bg-warning/10 text-warning",
};

export default function StaffFloorWidgets({
  prefs,
  screens = [],
  checkingInBookingId = null,
  onCheckInBooking,
  onReassignBooking,
}) {
  const { socket } = useSocket();
  const [tasks, setTasks] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [bookingsLoaded, setBookingsLoaded] = useState(false);
  const [completingId, setCompletingId] = useState(null);

  const showTasks = Boolean(prefs?.showTasks);
  const showBookings = Boolean(prefs?.showBookings);
  const showQuickActions = Boolean(prefs?.showQuickActions);

  const fetchTasksData = useCallback(async () => {
    const data = await taskService.getTasks();
    const list = Array.isArray(data) ? data : data?.tasks || [];
    const todayIST = getTodayISTDay();
    return list
      .filter((t) => {
        if (t.status !== "pending") return false;
        // Only show weekly tasks scheduled for today (IST)
        if (t.taskType === "weekly") {
          const assignedDay =
            typeof t.recurringDay === "number" ? t.recurringDay : 1;
          return assignedDay === todayIST;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isOverdue && !b.isOverdue) return -1;
        if (!a.isOverdue && b.isOverdue) return 1;
        const rank = { urgent: 0, high: 1, medium: 2, low: 3 };
        return (rank[a.priority] ?? 2) - (rank[b.priority] ?? 2);
      });
  }, []);

  const fetchBookingsData = useCallback(async () => {
    const today = getTodayISTDateStr();
    const data = await bookingService.getBookings({ date: today });
    const list = Array.isArray(data) ? data : data?.bookings || [];
    return list
      .filter((b) => ["confirmed", "checked_in", "pending"].includes(b.status))
      .sort((a, b) =>
        String(a.startTime || "").localeCompare(String(b.startTime || ""))
      );
  }, []);

  useEffect(() => {
    if (!showTasks) return;
    let active = true;
    fetchTasksData()
      .then((pending) => {
        if (active) setTasks(pending);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setTasksLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [showTasks, fetchTasksData]);

  useEffect(() => {
    if (!showBookings) return;
    let active = true;
    fetchBookingsData()
      .then((list) => {
        if (active) setBookings(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setBookingsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [showBookings, fetchBookingsData]);

  // Keep widgets live with Socket.IO & global refresh bus
  useEffect(() => {
    const refreshTasks = () => {
      if (!showTasks) return;
      fetchTasksData()
        .then(setTasks)
        .catch(() => {});
    };
    const refreshBookings = () => {
      if (!showBookings) return;
      fetchBookingsData()
        .then(setBookings)
        .catch(() => {});
    };
    const onGlobalRefresh = () => {
      refreshTasks();
      refreshBookings();
    };
    window.addEventListener("grid:refresh-app", onGlobalRefresh);

    if (!socket) {
      return () => window.removeEventListener("grid:refresh-app", onGlobalRefresh);
    }

    socket.on("task_created", refreshTasks);
    socket.on("task_updated", refreshTasks);
    socket.on("task_deleted", refreshTasks);
    socket.on("task_status_changed", refreshTasks);
    socket.on("tasks_rolled_over", refreshTasks);
    socket.on("booking_created", refreshBookings);
    socket.on("booking_updated", refreshBookings);
    socket.on("booking_deleted", refreshBookings);

    return () => {
      window.removeEventListener("grid:refresh-app", onGlobalRefresh);
      socket.off("task_created", refreshTasks);
      socket.off("task_updated", refreshTasks);
      socket.off("task_deleted", refreshTasks);
      socket.off("task_status_changed", refreshTasks);
      socket.off("tasks_rolled_over", refreshTasks);
      socket.off("booking_created", refreshBookings);
      socket.off("booking_updated", refreshBookings);
      socket.off("booking_deleted", refreshBookings);
    };
  }, [socket, showTasks, showBookings, fetchTasksData, fetchBookingsData]);

  const handleQuickComplete = async (task) => {
    setCompletingId(task._id);
    try {
      await taskService.updateTaskStatus(task._id, "completed");
      setTasks((prev) => prev.filter((t) => t._id !== task._id));
      notify.success(`Completed: ${task.title}`);
    } catch {
      notify.error("Could not update task");
    } finally {
      setCompletingId(null);
    }
  };

  if (!showTasks && !showBookings && !showQuickActions) return null;

  const panelCount = (showTasks ? 1 : 0) + (showBookings ? 1 : 0);

  return (
    <section
      aria-label="Floor Companion Widgets"
      className="space-y-4 border-t border-white/[0.07] pt-5"
    >
      {/* Optional Quick Actions Strip */}
      {showQuickActions && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { to: "/booking/new", label: "New Booking", icon: PlusCircle },
            { to: "/pricing", label: "Rates & Preview", icon: Tag },
            { to: "/logs", label: "Session Logs", icon: Receipt },
            { to: "/hardware", label: "Hardware Status", icon: HardDrives },
          ].map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3.5 py-2.5 text-xs font-semibold text-main shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] transition-colors hover:border-primary-cyan/35 hover:text-primary-cyan active:scale-[0.98]"
            >
              <span className="flex items-center gap-2 truncate">
                <Icon size={15} className="shrink-0 text-sub group-hover:text-primary-cyan" />
                <span className="truncate">{label}</span>
              </span>
              <ArrowRight
                size={13}
                className="shrink-0 text-sub/60 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-cyan"
              />
            </Link>
          ))}
        </div>
      )}

      {/* Optional Tasks & Today's Bookings Panels */}
      {panelCount > 0 && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            panelCount === 2 ? "lg:grid-cols-2" : ""
          }`}
        >
          {/* Pending Floor Tasks */}
          {showTasks && (
            <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#070910]/80 px-4 py-3">
                <div className="flex items-center gap-2">
                  <CheckCircle size={15} weight="duotone" className="text-primary-cyan" />
                  <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-main">
                    Floor Tasks
                  </h2>
                  <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-sub">
                    {tasks.length}
                  </span>
                </div>
                <Link
                  to="/tasks"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-sub transition-colors hover:text-primary-cyan"
                >
                  All Tasks
                  <ArrowRight size={12} />
                </Link>
              </div>

              {!tasksLoaded && tasks.length === 0 ? (
                <div className="space-y-2.5 p-4">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-9 animate-pulse rounded-lg bg-white/[0.04]" />
                  ))}
                </div>
              ) : tasks.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
                  <CheckCircle size={22} weight="duotone" className="mb-1.5 text-available/70" />
                  <p className="text-xs font-semibold text-main">All caught up</p>
                  <p className="mt-0.5 text-[11px] text-sub">No pending floor tasks right now.</p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {tasks.slice(0, 5).map((task) => (
                    <li
                      key={task._id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.02]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {(task.isOverdue || task.priority === "urgent") && (
                            <WarningCircle
                              size={13}
                              weight="fill"
                              className="shrink-0 text-occupied"
                            />
                          )}
                          <p className="truncate text-xs font-semibold text-main">
                            {task.title}
                          </p>
                        </div>
                        <p className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-sub">
                          <span className="uppercase">{task.taskType || "daily"}</span>
                          {task.isOverdue && (
                            <span className="text-occupied">Overdue</span>
                          )}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={completingId === task._id}
                        onClick={() => handleQuickComplete(task)}
                        className="h-7 shrink-0 cursor-pointer rounded-lg border border-available/30 bg-available/10 px-2.5 font-mono text-[10px] font-bold text-available transition-colors hover:bg-available/20 active:scale-[0.97] disabled:opacity-50"
                      >
                        {completingId === task._id ? "..." : "Done"}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Today's Bookings */}
          {showBookings && (
            <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#070910]/80 px-4 py-3">
                <div className="flex items-center gap-2">
                  <CalendarBlank size={15} weight="duotone" className="text-primary-cyan" />
                  <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-main">
                    Today&apos;s Bookings
                  </h2>
                  <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-sub">
                    {bookings.length}
                  </span>
                </div>
                <Link
                  to="/booking"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-sub transition-colors hover:text-primary-cyan"
                >
                  Schedule
                  <ArrowRight size={12} />
                </Link>
              </div>

              {!bookingsLoaded && bookings.length === 0 ? (
                <div className="space-y-2.5 p-4">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-9 animate-pulse rounded-lg bg-white/[0.04]" />
                  ))}
                </div>
              ) : bookings.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
                  <CalendarBlank size={22} weight="duotone" className="mb-1.5 text-sub/60" />
                  <p className="text-xs font-semibold text-main">No upcoming slots today</p>
                  <p className="mt-0.5 text-[11px] text-sub">Walk-in floor sessions are clear.</p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {bookings.slice(0, 6).map((b) => {
                    const targetScreen = screens.find((s) => bookingMatchesScreen(b, s));
                    const isScreenBusy = targetScreen?.status === "occupied";
                    const refCode = formatBookingRef(b);
                    const isConfirmed = b.status === "confirmed";
                    const isExpired = isBookingExpired(b);
                    const isCheckedIn = b.status === "checked_in";

                    return (
                      <li
                        key={b._id}
                        className="flex items-center justify-between gap-2.5 px-4 py-2.5 transition-colors hover:bg-white/[0.02]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-xs font-semibold text-main">
                              {b.customerName || "Booked Player"}
                            </p>
                            {refCode && (
                              <span className="shrink-0 font-mono text-[9px] text-sub">
                                {refCode}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-sub">
                            <Clock size={11} className="shrink-0" />
                            <span className="tabular-nums">{format12h(b.startTime)}</span>
                            <span className="text-white/20">/</span>
                            <span className="truncate">
                              {b.station || b.screen?.name || "Station"} ·{" "}
                              {normalizeBookingMode(b.mode)} {b.duration}m
                            </span>
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {isConfirmed && isExpired ? (
                            <Link
                              to={`/booking?highlight=${b._id}`}
                              title="Slot ended - open Bookings to Log Played or Reschedule"
                              className="inline-flex h-7 items-center rounded-lg border border-amber-400/35 bg-amber-400/10 px-2 font-mono text-[10px] font-bold text-amber-300 transition-colors hover:bg-amber-400/20"
                            >
                              Slot Ended
                            </Link>
                          ) : isConfirmed && onCheckInBooking ? (
                            <>
                              {isScreenBusy && onReassignBooking ? (
                                <button
                                  type="button"
                                  onClick={() => onReassignBooking(b)}
                                  title={`${b.station} is busy - move booking to a free screen`}
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-400/10 px-2 font-mono text-[10px] font-bold text-amber-300 transition-colors hover:bg-amber-400/20"
                                >
                                  <ArrowsLeftRight size={11} weight="bold" />
                                  <span>Move</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={checkingInBookingId === b._id}
                                  onClick={() => onCheckInBooking(b)}
                                  title={`Check in & start session for ${b.customerName}`}
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-primary-cyan/35 bg-primary-cyan/15 px-2.5 font-mono text-[10px] font-bold text-primary-cyan transition-colors hover:bg-primary-cyan/25 active:scale-[0.97] disabled:opacity-50"
                                >
                                  <Play size={10} weight="fill" />
                                  <span>{checkingInBookingId === b._id ? "..." : "Start"}</span>
                                </button>
                              )}
                            </>
                          ) : isCheckedIn ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-primary-cyan/35 bg-primary-cyan/12 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-primary-cyan">
                              <span className="size-1.5 rounded-full bg-primary-cyan animate-pulse" />
                              In Session
                            </span>
                          ) : (
                            <span
                              className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
                                BOOKING_STATUS_STYLE[b.status] ||
                                "border-white/[0.1] bg-white/[0.05] text-sub"
                              }`}
                            >
                              {b.status}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
