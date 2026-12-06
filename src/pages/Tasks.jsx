// src/pages/Tasks.jsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Clock,
  Check,
  CheckCircle,
  WarningCircle,
  MagnifyingGlass,
  CalendarBlank,
  X,
} from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext";
import { taskService } from "../services/taskService";
import { socket } from "../services/socket";
import { notify } from "../utils/toastController";
import Loader from "../components/ui/Loader";
import {
  TASK_TYPES,
  getTodayISTDay,
  getWeekdayInfo,
} from "../components/tasks/taskTypes";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

const PRIORITY_STYLES = {
  urgent: "border-occupied/30 bg-occupied/12 text-occupied",
  high: "border-amber-400/30 bg-amber-400/12 text-amber-300",
  medium: "border-white/[0.08] bg-[#070910] text-sub",
  low: "border-white/[0.06] bg-[#070910]/60 text-sub/80",
};

function formatSchedule(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const hasTime = d.getHours() !== 0 || d.getMinutes() !== 0;
  if (hasTime) {
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const todayIST = getTodayISTDay();
  const todayInfo = getWeekdayInfo(todayIST);

  const fetchTasks = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await taskService.getTasks();
      setTasks(Array.isArray(data) ? data : []);
    } catch {
      if (!silent) notify.error("Failed to load tasks");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    taskService
      .getTasks()
      .then((data) => {
        if (active) setTasks(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) notify.error("Failed to load tasks");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const handleTaskCreated = (newTask) => {
      setTasks((prev) => {
        const exists = prev.some((t) => t._id === newTask._id);
        return exists
          ? prev.map((t) => (t._id === newTask._id ? newTask : t))
          : [newTask, ...prev];
      });
    };

    const handleTaskUpdated = (updatedTask) => {
      setTasks((prev) =>
        prev.map((t) => (t._id === updatedTask._id ? updatedTask : t))
      );
    };

    const handleTaskDeleted = ({ id }) => {
      setTasks((prev) => prev.filter((t) => t._id !== id));
    };

    const handleRollover = () => {
      fetchTasks(true);
    };

    socket.on("task_created", handleTaskCreated);
    socket.on("task_status_changed", handleTaskUpdated);
    socket.on("task_updated", handleTaskUpdated);
    socket.on("task_deleted", handleTaskDeleted);
    socket.on("tasks_rolled_over", handleRollover);
    window.addEventListener("grid:refresh-app", handleRollover);

    return () => {
      active = false;
      socket.off("task_created", handleTaskCreated);
      socket.off("task_status_changed", handleTaskUpdated);
      socket.off("task_updated", handleTaskUpdated);
      socket.off("task_deleted", handleTaskDeleted);
      socket.off("tasks_rolled_over", handleRollover);
      window.removeEventListener("grid:refresh-app", handleRollover);
    };
  }, [fetchTasks]);

  const handleToggleStatus = async (task) => {
    const isCompleted =
      task.status === "completed" || task.status === "verified";
    const newStatus = isCompleted ? "pending" : "completed";
    try {
      await taskService.updateTaskStatus(task._id, newStatus);
      notify.success(
        newStatus === "completed" ? "Task marked complete" : "Task reopened"
      );
    } catch {
      notify.error("Failed to update task status");
    }
  };

  // Only show weekly tasks that are due today (e.g. Monday tasks only appear on Mondays)
  const activeDayTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.taskType === "weekly") {
        const assignedDay =
          typeof t.recurringDay === "number" ? t.recurringDay : 1;
        return assignedDay === todayIST;
      }
      return true;
    });
  }, [tasks, todayIST]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const myId = user?._id;

    return activeDayTasks
      .filter((t) => {
        const tType = t.taskType || "daily";
        if (typeFilter !== "all" && tType !== typeFilter) return false;

        const isCompleted =
          t.status === "completed" || t.status === "verified";
        if (scopeFilter === "pending" && isCompleted) return false;

        if (scopeFilter === "mine" && myId) {
          const assignedId = t.assignedTo?._id || t.assignedTo;
          if (assignedId && String(assignedId) !== String(myId)) return false;
        }

        if (q) {
          const matchTitle = (t.title || "").toLowerCase().includes(q);
          const matchDesc = (t.description || "").toLowerCase().includes(q);
          if (!matchTitle && !matchDesc) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const aDone =
          a.status === "completed" || a.status === "verified" ? 1 : 0;
        const bDone =
          b.status === "completed" || b.status === "verified" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;

        const pRank = { urgent: 0, high: 1, medium: 2, low: 3 };
        const aRank = pRank[a.priority] ?? 2;
        const bRank = pRank[b.priority] ?? 2;
        return aRank - bRank;
      });
  }, [activeDayTasks, typeFilter, scopeFilter, searchQuery, user]);

  const completedCount = activeDayTasks.filter(
    (t) => t.status === "completed" || t.status === "verified"
  ).length;
  const totalCount = activeDayTasks.length;
  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3.5 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Floor Checklist
            </h1>
            <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-fuchsia-300">
              {todayInfo.label}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Daily routines, {todayInfo.label} weekly maintenance, and assigned floor tasks.
          </p>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-[#0b0e17] px-4 py-2.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
          <div className="text-right font-mono">
            <p className="text-[10px] uppercase tracking-wider text-sub">
              Today&apos;s Progress
            </p>
            <p className="text-xs font-bold tabular-nums text-main">
              {completedCount} / {totalCount} ({progressPercent}%)
            </p>
          </div>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* iOS Segmented Category Tabs */}
        <div className="flex items-center gap-0.5 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#090c14] p-1 no-scrollbar">
          {[
            { id: "all", label: "All Today", count: activeDayTasks.length },
            {
              id: "daily",
              label: "Daily",
              count: activeDayTasks.filter(
                (t) => (t.taskType || "daily") === "daily"
              ).length,
            },
            {
              id: "weekly",
              label: `${todayInfo.short} Weekly`,
              count: activeDayTasks.filter((t) => t.taskType === "weekly")
                .length,
            },
            {
              id: "regular",
              label: "Regular",
              count: activeDayTasks.filter((t) => t.taskType === "regular")
                .length,
            },
            {
              id: "scheduled",
              label: "Scheduled",
              count: activeDayTasks.filter((t) => t.taskType === "scheduled")
                .length,
            },
          ].map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  active ? "text-main" : "text-sub hover:text-main"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="staffTaskTypeSegment"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-lg border border-white/[0.1] bg-white/[0.08]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span
                  className={`relative z-10 text-[10px] ${
                    active ? "font-bold text-primary-cyan" : "text-sub"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Scope Filter */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-64">
            <MagnifyingGlass
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sub"
            />
            <input
              type="search"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`h-9 w-full rounded-xl border border-white/[0.08] bg-[#0b0e17] pl-9 pr-8 text-xs text-main placeholder:text-sub/60 focus:border-white/[0.2] focus:outline-none ${FOCUS}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-sub hover:text-main"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#090c14] p-1">
            {[
              { id: "all", label: "All" },
              { id: "mine", label: "Assigned to Me" },
              { id: "pending", label: "Remaining" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setScopeFilter(s.id)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  scopeFilter === s.id
                    ? "border border-white/[0.1] bg-white/[0.08] text-main"
                    : "text-sub hover:text-main"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task List */}
      {loading ? (
        <Loader variant="skeleton-table" lines={5} text="Loading tasks..." />
      ) : filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center space-y-2 rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17] p-12 text-center">
          <CheckCircle size={22} className="text-sub" />
          <h3 className="text-sm font-semibold text-main">
            No tasks in this view
          </h3>
          <p className="max-w-xs text-xs text-sub">
            {scopeFilter !== "all" || typeFilter !== "all" || searchQuery
              ? "Try switching filters or clearing your search."
              : "All operational tasks for today are completed."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
          {filteredTasks.map((task) => {
            const isCompleted =
              task.status === "completed" || task.status === "verified";
            const tType = task.taskType || "daily";
            const typeInfo = TASK_TYPES[tType] || TASK_TYPES.daily;
            const assigneeHandle = task.assignedTo?.username
              ? `@${task.assignedTo.username}`
              : task.assignedTo?.name;
            const completedByHandle = task.completedBy?.username
              ? `@${task.completedBy.username}`
              : task.completedBy?.name;
            const weekdayInfo =
              tType === "weekly"
                ? getWeekdayInfo(
                    typeof task.recurringDay === "number"
                      ? task.recurringDay
                      : 1
                  )
                : null;

            return (
              <div
                key={task._id}
                onClick={() => handleToggleStatus(task)}
                className={`group flex cursor-pointer items-start justify-between gap-4 p-4 transition-colors ${
                  isCompleted
                    ? "bg-[#070910]/60 hover:bg-[#070910]"
                    : "hover:bg-white/[0.02]"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleStatus(task);
                    }}
                    aria-label={isCompleted ? "Mark incomplete" : "Mark complete"}
                    className={`mt-0.5 grid size-5 shrink-0 cursor-pointer place-items-center rounded-md border transition-all duration-150 ${FOCUS} ${
                      isCompleted
                        ? "border-emerald-400 bg-emerald-400 text-[#05070E]"
                        : "border-white/[0.15] bg-[#070910] text-transparent group-hover:border-primary-cyan"
                    }`}
                  >
                    <Check size={12} weight="bold" />
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4
                        className={`text-xs font-semibold leading-snug sm:text-sm ${
                          isCompleted ? "text-sub line-through" : "text-main"
                        }`}
                      >
                        {task.title}
                      </h4>

                      {task.isOverdue && !isCompleted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-occupied/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-occupied">
                          <WarningCircle size={10} weight="fill" /> Overdue
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p
                        className={`text-xs leading-relaxed ${
                          isCompleted ? "text-sub/60" : "text-sub"
                        }`}
                      >
                        {task.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-1 font-mono text-[10px]">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.2 font-semibold ${typeInfo.chip}`}
                      >
                        {tType === "weekly" && weekdayInfo ? (
                          <>
                            <CalendarBlank size={10} weight="bold" />
                            Every {weekdayInfo.label}
                          </>
                        ) : (
                          typeInfo.label
                        )}
                      </span>

                      <span
                        className={`rounded-full border px-2 py-0.2 font-semibold uppercase ${
                          PRIORITY_STYLES[task.priority] ||
                          PRIORITY_STYLES.medium
                        }`}
                      >
                        {task.priority || "medium"}
                      </span>

                      <span className="rounded-full border border-white/[0.08] bg-[#070910] px-2 py-0.2 text-sub">
                        {assigneeHandle || "All Staff"}
                      </span>

                      {task.scheduledFor && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#070910] px-2 py-0.2 text-sub">
                          <Clock size={10} />
                          {formatSchedule(task.scheduledFor)}
                        </span>
                      )}

                      {isCompleted && completedByHandle && (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <Check size={11} weight="bold" aria-hidden="true" />
                          by {completedByHandle}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleStatus(task);
                  }}
                  className={`h-8 shrink-0 cursor-pointer rounded-lg border px-3 font-mono text-xs font-semibold transition-colors ${FOCUS} ${
                    isCompleted
                      ? "border-white/[0.08] bg-[#070910] text-sub hover:text-main"
                      : "border-emerald-400/30 bg-emerald-400/12 text-emerald-300 hover:bg-emerald-400/20"
                  }`}
                >
                  {isCompleted ? "Reopen" : "Complete"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
