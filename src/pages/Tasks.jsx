// src/pages/Tasks.jsx
import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  User,
  Clock,
  Check,
  CheckCircle,
  WarningCircle,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext";
import { taskService } from "../services/taskService";
import { socket } from "../services/socket";
import { notify } from "../utils/toastController";
import Loader from "../components/ui/Loader";
import { TASK_TYPES } from "../components/tasks/taskTypes";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

const PRIORITY_STYLES = {
  urgent: "border-occupied/30 bg-occupied/10 text-occupied",
  high: "border-warning/30 bg-warning/10 text-warning",
  medium: "border-border-divider bg-app-bg text-sub",
  low: "border-border-divider/70 bg-app-bg/60 text-sub/80",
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
  const [typeFilter, setTypeFilter] = useState("all"); // "all" | "daily" | "regular" | "scheduled"
  const [scopeFilter, setScopeFilter] = useState("all"); // "all" | "mine" | "pending"
  const [searchQuery, setSearchQuery] = useState("");

  const fetchTasks = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await taskService.getTasks();
      setTasks(Array.isArray(data) ? data : []);
    } catch (error) {
      if (!silent) notify.error("Failed to load tasks");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();

    const handleTaskCreated = (newTask) => {
      setTasks((prev) => {
        const exists = prev.some((t) => t._id === newTask._id);
        return exists ? prev.map((t) => (t._id === newTask._id ? newTask : t)) : [newTask, ...prev];
      });
    };

    const handleTaskUpdated = (updatedTask) => {
      setTasks((prev) => prev.map((t) => (t._id === updatedTask._id ? updatedTask : t)));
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

    return () => {
      socket.off("task_created", handleTaskCreated);
      socket.off("task_status_changed", handleTaskUpdated);
      socket.off("task_updated", handleTaskUpdated);
      socket.off("task_deleted", handleTaskDeleted);
      socket.off("tasks_rolled_over", handleRollover);
    };
  }, [fetchTasks]);

  const handleToggleStatus = async (task) => {
    const isCompleted = task.status === "completed" || task.status === "verified";
    const newStatus = isCompleted ? "pending" : "completed";
    try {
      await taskService.updateTaskStatus(task._id, newStatus);
      notify.success(newStatus === "completed" ? "Task marked complete" : "Task reopened");
    } catch (error) {
      notify.error("Failed to update task status");
    }
  };

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const myId = user?._id;

    return tasks
      .filter((t) => {
        const tType = t.taskType || "daily";
        if (typeFilter !== "all" && tType !== typeFilter) return false;

        const isCompleted = t.status === "completed" || t.status === "verified";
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
        // Keep pending tasks above completed tasks, then urgent first
        const aDone = a.status === "completed" || a.status === "verified" ? 1 : 0;
        const bDone = b.status === "completed" || b.status === "verified" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;

        const pRank = { urgent: 0, high: 1, medium: 2, low: 3 };
        const aRank = pRank[a.priority] ?? 2;
        const bRank = pRank[b.priority] ?? 2;
        return aRank - bRank;
      });
  }, [tasks, typeFilter, scopeFilter, searchQuery, user]);

  const completedCount = tasks.filter(
    (t) => t.status === "completed" || t.status === "verified"
  ).length;
  const totalCount = tasks.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-5 font-body text-main">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border-divider pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-main">
            Tasks
          </h1>
          <p className="mt-0.5 text-xs text-sub">
            Daily checklists and assigned operational tasks.
          </p>
        </div>

        <div className="flex items-center gap-3.5 rounded-xl border border-border-divider bg-card-panel px-4 py-2.5">
          <div className="text-right">
            <p className="font-mono text-[10px] uppercase tracking-wider text-sub">Progress</p>
            <p className="font-mono text-xs font-bold tabular-nums text-main">
              {completedCount} / {totalCount} Done ({progressPercent}%)
            </p>
          </div>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-app-bg">
            <div
              className="h-full rounded-full bg-primary-cyan transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Category Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border-divider bg-card-panel p-1 no-scrollbar">
          {[
            { id: "all", label: "All", count: tasks.length },
            {
              id: "daily",
              label: "Daily",
              count: tasks.filter((t) => (t.taskType || "daily") === "daily").length,
            },
            {
              id: "regular",
              label: "Regular",
              count: tasks.filter((t) => t.taskType === "regular").length,
            },
            {
              id: "scheduled",
              label: "Scheduled",
              count: tasks.filter((t) => t.taskType === "scheduled").length,
            },
          ].map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${FOCUS} ${
                  active
                    ? "bg-app-bg text-main ring-1 ring-border-divider"
                    : "text-sub hover:text-main"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] ${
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
              className={`h-9 w-full rounded-xl border border-border-divider bg-card-panel pl-9 pr-8 text-base text-main placeholder:text-sub/60 focus:border-primary-cyan focus:outline-none sm:text-xs ${FOCUS}`}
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

          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border-divider bg-card-panel p-1">
            {[
              { id: "all", label: "All" },
              { id: "mine", label: "Assigned to Me" },
              { id: "pending", label: "Pending Only" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setScopeFilter(s.id)}
                className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${FOCUS} ${
                  scopeFilter === s.id
                    ? "bg-app-bg text-main ring-1 ring-border-divider"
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
        <Loader variant="skeleton-table" lines={4} text="Loading tasks..." />
      ) : filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center space-y-2 rounded-xl border border-dashed border-border-divider bg-card-panel/30 p-12 text-center">
          <div className="grid size-10 place-items-center rounded-xl border border-border-divider bg-app-bg text-sub">
            <CheckCircle size={20} />
          </div>
          <h3 className="font-heading text-sm font-bold text-main">No tasks in this view</h3>
          <p className="max-w-xs text-xs text-sub">
            {scopeFilter !== "all" || typeFilter !== "all" || searchQuery
              ? "Try switching filters or clearing your search."
              : "All operational tasks are up to date."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-divider bg-card-panel divide-y divide-border-divider/70">
          {filteredTasks.map((task) => {
            const isCompleted = task.status === "completed" || task.status === "verified";
            const tType = task.taskType || "daily";
            const typeInfo = TASK_TYPES[tType] || TASK_TYPES.daily;
            const TypeIcon = typeInfo.icon;
            const isUrgent = !isCompleted && (task.priority === "urgent" || task.priority === "high");
            const assigneeName = task.assignedTo?.name || task.assignedTo?.username;
            const completedByName = task.completedBy?.name || task.completedBy?.username;

            return (
              <div
                key={task._id}
                onClick={() => handleToggleStatus(task)}
                className={`group flex cursor-pointer items-start justify-between gap-4 p-4 transition-colors ${
                  isCompleted
                    ? "bg-app-bg/30 hover:bg-app-bg/50"
                    : isUrgent && task.priority === "urgent"
                    ? "bg-occupied/[0.03] hover:bg-occupied/[0.06]"
                    : "hover:bg-app-bg/40"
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
                        ? "border-available bg-available text-app-bg"
                        : "border-border-divider bg-app-bg text-transparent group-hover:border-primary-cyan"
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
                        <span className="inline-flex items-center gap-1 rounded border border-occupied/40 bg-occupied/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-occupied">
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

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${typeInfo.chip}`}
                      >
                        <TypeIcon size={11} weight="bold" />
                        {typeInfo.label}
                      </span>

                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${
                          PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium
                        }`}
                      >
                        {task.priority || "medium"}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded border border-border-divider bg-app-bg px-1.5 py-0.5 font-mono text-[10px] text-sub">
                        <User size={10} className="text-primary-cyan" />
                        {assigneeName || "All Staff"}
                      </span>

                      {task.scheduledFor && (
                        <span className="inline-flex items-center gap-1 rounded border border-border-divider bg-app-bg px-1.5 py-0.5 font-mono text-[10px] text-sub">
                          <Clock size={10} />
                          {formatSchedule(task.scheduledFor)}
                        </span>
                      )}

                      {isCompleted && completedByName && (
                        <span className="font-mono text-[10px] text-available">
                          ✓ Completed by {completedByName}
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
                  className={`h-8 shrink-0 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors ${FOCUS} ${
                    isCompleted
                      ? "border-border-divider bg-app-bg text-sub hover:text-main"
                      : "border-available/30 bg-available/10 text-available hover:bg-available/20"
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
