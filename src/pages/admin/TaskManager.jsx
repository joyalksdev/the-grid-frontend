// src/pages/admin/TaskManager.jsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  ArrowsClockwise,
  MagnifyingGlass,
  User,
  CaretDown,
  Check,
  X,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext";
import { taskService } from "../../services/taskService";
import { userService } from "../../services/userService";
import { socket } from "../../services/socket";
import { notify } from "../../utils/toastController";
import Loader from "../../components/ui/Loader";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Dropdown from "../../components/ui/Dropdown";
import { Segmented } from "../../components/ui/PriceCalculator";
import TaskCardColumn from "../../components/tasks/TaskCardColumn";
import TaskFormSheet from "../../components/tasks/TaskFormSheet";
import {
  TASK_TYPE_ORDER,
  TASK_TYPES,
  WEEKDAYS,
  getTodayISTDay,
  getWeekdayInfo,
} from "../../components/tasks/taskTypes";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

export default function TaskManager() {
  const { isAdmin } = useAuth();
  const isOwnerOrAdmin = isAdmin;

  const [tasks, setTasks] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resettingDaily, setResettingDaily] = useState(false);

  const [activeTab, setActiveTab] = useState("daily");
  const [weeklyDayFilter, setWeeklyDayFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [formType, setFormType] = useState("daily");
  const [editingTask, setEditingTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [resetDailyModalOpen, setResetDailyModalOpen] = useState(false);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [taskData, staffData] = await Promise.all([
        taskService.getTasks(),
        userService.getUsers().catch(() => []),
      ]);
      setTasks(Array.isArray(taskData) ? taskData : []);
      setStaffMembers(Array.isArray(staffData) ? staffData : []);
    } catch {
      if (!silent) notify.error("Failed to load tasks");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      taskService.getTasks(),
      userService.getUsers().catch(() => []),
    ])
      .then(([taskData, staffData]) => {
        if (!active) return;
        setTasks(Array.isArray(taskData) ? taskData : []);
        setStaffMembers(Array.isArray(staffData) ? staffData : []);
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
      fetchData(true);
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
  }, [fetchData]);

  const handleAddTask = (type = "daily") => {
    setEditingTask(null);
    setFormType(type);
    setFormOpen(true);
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const handleSaved = () => {
    setFormOpen(false);
    setEditingTask(null);
    fetchData(true);
  };

  const handleToggleStatus = async (task) => {
    const isCompleted =
      task.status === "completed" || task.status === "verified";
    const newStatus = isCompleted ? "pending" : "completed";
    try {
      await taskService.updateTaskStatus(task._id, newStatus);
    } catch {
      notify.error("Failed to update status");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!taskToDelete) return;
    try {
      await taskService.deleteTask(taskToDelete._id);
      notify.success("Task deleted");
      setTaskToDelete(null);
    } catch {
      notify.error("Failed to delete task");
    }
  };

  const handleResetDailyConfirm = async () => {
    setResettingDaily(true);
    try {
      const res = await taskService.resetDailyTasks();
      notify.success(`Reset ${res.resetCount || 0} daily tasks to pending`);
      fetchData(true);
    } catch {
      notify.error("Failed to reset daily tasks");
    } finally {
      setResettingDaily(false);
      setResetDailyModalOpen(false);
    }
  };

  const handleReorderTasks = (type, newOrderForType) => {
    let i = 0;
    const merged = tasks.map((t) =>
      (t.taskType || "daily") === type ? newOrderForType[i++] || t : t
    );
    setTasks(merged);
  };

  const actualStaff = useMemo(() => {
    return staffMembers.filter((s) => {
      const role = (s.role || "").toLowerCase();
      return role !== "admin" && role !== "owner";
    });
  }, [staffMembers]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      const isDone = t.status === "completed" || t.status === "verified";
      if (statusFilter === "pending" && isDone) return false;
      if (statusFilter === "completed" && !isDone) return false;

      if (assigneeFilter !== "all") {
        const assignedId = t.assignedTo?._id || t.assignedTo;
        if (assigneeFilter === "unassigned") {
          if (assignedId) return false;
        } else if (String(assignedId) !== String(assigneeFilter)) {
          return false;
        }
      }

      if (q) {
        const matchTitle = (t.title || "").toLowerCase().includes(q);
        const matchDesc = (t.description || "").toLowerCase().includes(q);
        const matchStaff = (
          t.assignedTo?.name ||
          t.assignedTo?.username ||
          ""
        )
          .toLowerCase()
          .includes(q);
        if (!matchTitle && !matchDesc && !matchStaff) return false;
      }

      return true;
    });
  }, [tasks, searchQuery, assigneeFilter, statusFilter]);

  const todayIST = getTodayISTDay();
  const todayWeekday = getWeekdayInfo(todayIST);

  const tasksByType = (type) =>
    filteredTasks.filter((t) => {
      if ((t.taskType || "daily") !== type) return false;
      if (type === "weekly" && weeklyDayFilter !== "all") {
        const tDay =
          typeof t.recurringDay === "number" ? t.recurringDay : 1;
        if (weeklyDayFilter === "today") {
          return tDay === todayIST;
        }
        return tDay === Number(weeklyDayFilter);
      }
      return true;
    });

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(
      (t) => t.status === "completed" || t.status === "verified"
    ).length;
    const pending = total - completed;
    const completedDaily = tasks.filter(
      (t) =>
        ((t.taskType || "daily") === "daily" || t.taskType === "weekly") &&
        (t.status === "completed" || t.status === "verified")
    ).length;
    const dueTodayWeekly = tasks.filter(
      (t) =>
        t.taskType === "weekly" &&
        (typeof t.recurringDay === "number" ? t.recurringDay : 1) === todayIST
    ).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, completedDaily, dueTodayWeekly, pct };
  }, [tasks, todayIST]);

  const activeAssigneeLabel = useMemo(() => {
    if (assigneeFilter === "all") return "All Assignees";
    if (assigneeFilter === "unassigned") return "All Staff";
    const found = actualStaff.find(
      (s) => String(s._id) === String(assigneeFilter)
    );
    return found?.username
      ? `@${found.username}`
      : found?.name || "Operator";
  }, [assigneeFilter, actualStaff]);

  const assigneeDropdownItems = useMemo(() => {
    return [
      {
        label: "All Assignees",
        icon:
          assigneeFilter === "all" ? (
            <Check size={14} weight="bold" className="text-primary-cyan" />
          ) : null,
        onClick: () => setAssigneeFilter("all"),
      },
      {
        label: "All Staff (General)",
        icon:
          assigneeFilter === "unassigned" ? (
            <Check size={14} weight="bold" className="text-primary-cyan" />
          ) : null,
        onClick: () => setAssigneeFilter("unassigned"),
      },
      ...(actualStaff.length > 0 ? [{ type: "divider" }] : []),
      ...actualStaff.map((s) => ({
        label: s.username ? `@${s.username} (${s.name})` : s.name,
        icon:
          String(assigneeFilter) === String(s._id) ? (
            <Check size={14} weight="bold" className="text-primary-cyan" />
          ) : null,
        onClick: () => setAssigneeFilter(s._id),
      })),
    ];
  }, [assigneeFilter, actualStaff]);

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3.5 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Task Board
            </h1>
            <span className="rounded-full border border-white/[0.08] bg-[#0b0e17] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-400">
              {stats.completed}/{stats.total} ({stats.pct}%)
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Daily checklists auto-reset at midnight IST · Today is{" "}
            <strong className="font-mono text-fuchsia-300">
              {todayWeekday.label}
            </strong>{" "}
            ({stats.dueTodayWeekly} weekly routine
            {stats.dueTodayWeekly === 1 ? "" : "s"} active today).
          </p>
        </div>

        {isOwnerOrAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            {stats.completedDaily > 0 && (
              <button
                type="button"
                onClick={() => setResetDailyModalOpen(true)}
                disabled={resettingDaily}
                className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 font-mono text-xs font-semibold text-sub transition-colors hover:border-white/[0.16] hover:text-main ${FOCUS}`}
              >
                <ArrowsClockwise
                  size={14}
                  className={resettingDaily ? "animate-spin" : ""}
                />
                <span>Reset Daily ({stats.completedDaily})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleAddTask(activeTab)}
              className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] ${FOCUS}`}
            >
              <Plus size={14} weight="bold" />
              <span>New Task</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
          />
          <input
            type="search"
            placeholder="Search tasks or @assignee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`h-9.5 w-full rounded-xl border border-white/[0.08] bg-[#0b0e17] pl-9.5 pr-9 text-xs text-main placeholder:text-sub/60 transition-colors focus:border-white/[0.2] focus:outline-none ${FOCUS}`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-sub hover:text-main"
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* iOS Segmented Status Filter */}
          <div className="inline-flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#090c14] p-1">
            {[
              { id: "all", label: "All" },
              { id: "pending", label: "Pending" },
              { id: "completed", label: "Done" },
            ].map((s) => {
              const active = statusFilter === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className={`relative cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    active ? "text-main" : "text-sub hover:text-main"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="taskBoardStatusSegment"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg border border-white/[0.1] bg-white/[0.08]"
                    />
                  )}
                  <span className="relative z-10">{s.label}</span>
                </button>
              );
            })}
          </div>

          {/* Assignee Dropdown */}
          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                className={`flex h-9.5 shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3 font-mono text-xs font-semibold transition-colors ${FOCUS} ${
                  assigneeFilter === "all"
                    ? "border-white/[0.08] bg-[#0b0e17] text-sub hover:text-main"
                    : "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan"
                }`}
              >
                <User size={13} aria-hidden="true" />
                <span>{activeAssigneeLabel}</span>
                <CaretDown size={11} aria-hidden="true" />
              </button>
            }
            items={assigneeDropdownItems}
          />
        </div>
      </div>

      {/* Weekly Weekday Strip Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#0b0e17] px-3.5 py-2.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-fuchsia-400" />
          <span className="font-mono text-[11px] font-semibold text-main">
            Weekly Routines Filter
          </span>
          <span className="hidden text-xs text-sub sm:inline">
            · Staff only see routines matching today ({todayWeekday.label})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: "all", label: "All Days" },
            { id: "today", label: `Today (${todayWeekday.short})` },
            ...WEEKDAYS.map((d) => ({ id: String(d.value), label: d.short })),
          ].map((pill) => {
            const active = String(weeklyDayFilter) === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setWeeklyDayFilter(pill.id)}
                className={`cursor-pointer rounded-lg border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${FOCUS} ${
                  active
                    ? "border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200"
                    : "border-white/[0.06] bg-[#070910] text-sub hover:border-white/[0.14] hover:text-main"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <Loader
          variant="skeleton-card"
          lines={4}
          text="Loading task columns..."
        />
      ) : (
        <>
          {/* Mobile: one column at a time */}
          <div className="space-y-3.5 md:hidden">
            <Segmented
              label="Task category"
              value={activeTab}
              onChange={setActiveTab}
              options={TASK_TYPE_ORDER.map((t) => ({
                value: t,
                label: `${TASK_TYPES[t].label} (${tasksByType(t).length})`,
              }))}
            />
            <TaskCardColumn
              type={activeTab}
              tasks={tasksByType(activeTab)}
              onToggleStatus={handleToggleStatus}
              onDeleteTask={setTaskToDelete}
              onEditTask={handleEditTask}
              onReorderTasks={handleReorderTasks}
              onAddTask={handleAddTask}
              isOwnerOrAdmin={isOwnerOrAdmin}
            />
          </div>

          {/* Desktop: 2x2 on medium screens, 4 columns on XL screens */}
          <div className="hidden grid-cols-2 gap-4 md:grid xl:grid-cols-4">
            {TASK_TYPE_ORDER.map((type) => (
              <TaskCardColumn
                key={type}
                type={type}
                tasks={tasksByType(type)}
                onToggleStatus={handleToggleStatus}
                onDeleteTask={setTaskToDelete}
                onEditTask={handleEditTask}
                onReorderTasks={handleReorderTasks}
                onAddTask={handleAddTask}
                isOwnerOrAdmin={isOwnerOrAdmin}
              />
            ))}
          </div>
        </>
      )}

      <TaskFormSheet
        key={
          editingTask?._id ||
          (formOpen ? `new-${formType}` : "closed")
        }
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        initialType={formType}
        staffMembers={staffMembers}
        editingTask={editingTask}
        onSaved={handleSaved}
      />

      <ConfirmModal
        isOpen={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Task"
        message={`Delete "${
          taskToDelete?.title || ""
        }"? This action cannot be undone.`}
        confirmText="Delete"
        danger
      />

      <ConfirmModal
        isOpen={resetDailyModalOpen}
        onClose={() => setResetDailyModalOpen(false)}
        onConfirm={handleResetDailyConfirm}
        title="Reset Daily Tasks"
        message="Reset all completed daily routines back to pending for today?"
        confirmText="Reset Daily Tasks"
      />
    </div>
  );
}
