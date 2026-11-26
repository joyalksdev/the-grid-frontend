// src/pages/admin/TaskManager.jsx
import React, { useState, useEffect, useCallback, useMemo } from "react";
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
import { TASK_TYPE_ORDER, TASK_TYPES } from "../../components/tasks/taskTypes";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

export default function TaskManager() {
  const { isAdmin } = useAuth();
  const isOwnerOrAdmin = isAdmin;

  const [tasks, setTasks] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resettingDaily, setResettingDaily] = useState(false);

  const [activeTab, setActiveTab] = useState("daily"); // mobile column selector
  const [searchQuery, setSearchQuery] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "pending" | "completed"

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
    } catch (error) {
      if (!silent) notify.error("Failed to load tasks");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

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
      fetchData(true);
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
    const isCompleted = task.status === "completed" || task.status === "verified";
    const newStatus = isCompleted ? "pending" : "completed";
    try {
      await taskService.updateTaskStatus(task._id, newStatus);
    } catch (error) {
      notify.error("Failed to update status");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!taskToDelete) return;
    try {
      await taskService.deleteTask(taskToDelete._id);
      notify.success("Task deleted");
      setTaskToDelete(null);
    } catch (error) {
      notify.error("Failed to delete task");
    }
  };

  const handleResetDailyConfirm = async () => {
    setResettingDaily(true);
    try {
      const res = await taskService.resetDailyTasks();
      notify.success(`Reset ${res.resetCount || 0} daily tasks to pending`);
      fetchData(true);
    } catch (error) {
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
        const matchStaff = (t.assignedTo?.name || t.assignedTo?.username || "")
          .toLowerCase()
          .includes(q);
        if (!matchTitle && !matchDesc && !matchStaff) return false;
      }

      return true;
    });
  }, [tasks, searchQuery, assigneeFilter, statusFilter]);

  const tasksByType = (type) =>
    filteredTasks.filter((t) => (t.taskType || "daily") === type);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "completed" || t.status === "verified").length;
    const pending = total - completed;
    const completedDaily = tasks.filter(
      (t) => (t.taskType || "daily") === "daily" && (t.status === "completed" || t.status === "verified")
    ).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, completedDaily, pct };
  }, [tasks]);

  const activeAssigneeLabel = useMemo(() => {
    if (assigneeFilter === "all") return "All Assignees";
    if (assigneeFilter === "unassigned") return "All Staff (General)";
    const found = actualStaff.find((s) => String(s._id) === String(assigneeFilter));
    return found?.name || found?.username || "Staff";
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
        label: s.name || s.username,
        icon:
          String(assigneeFilter) === String(s._id) ? (
            <Check size={14} weight="bold" className="text-primary-cyan" />
          ) : null,
        onClick: () => setAssigneeFilter(s._id),
      })),
    ];
  }, [assigneeFilter, actualStaff]);

  return (
    <div className="space-y-5 font-body text-main">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border-divider pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-main">
              Task Board
            </h1>
            <span className="rounded-md border border-border-divider bg-card-panel px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-sub">
              {stats.completed} / {stats.total} Done ({stats.pct}%)
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Daily routines auto-reset every 24h at midnight IST.
          </p>
        </div>

        {isOwnerOrAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            {stats.completedDaily > 0 && (
              <button
                type="button"
                onClick={() => setResetDailyModalOpen(true)}
                disabled={resettingDaily}
                className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-divider bg-card-panel px-3 text-xs font-semibold text-sub transition-colors hover:border-sub hover:text-main ${FOCUS}`}
              >
                <ArrowsClockwise size={14} className={resettingDaily ? "animate-spin" : ""} />
                <span>Reset Daily ({stats.completedDaily})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleAddTask(activeTab)}
              className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary-cyan px-3.5 text-xs font-bold text-app-bg transition-all hover:brightness-110 ${FOCUS}`}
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
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
          />
          <input
            type="search"
            placeholder="Search tasks or assignee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`h-10 w-full rounded-xl border border-border-divider bg-card-panel pl-10 pr-9 text-base text-main placeholder:text-sub/60 transition-colors focus:border-primary-cyan focus:outline-none sm:text-xs ${FOCUS}`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className={`absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-sub transition-colors hover:text-main ${FOCUS}`}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter Pill Group */}
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-border-divider bg-card-panel p-1">
            {[
              { id: "all", label: "All" },
              { id: "pending", label: "Pending" },
              { id: "completed", label: "Completed" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className={`h-8 cursor-pointer rounded-lg px-2.5 text-xs font-semibold transition-colors ${FOCUS} ${
                  statusFilter === s.id
                    ? "bg-app-bg text-main ring-1 ring-border-divider"
                    : "text-sub hover:text-main"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Assignee Dropdown */}
          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                className={`flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${FOCUS} ${
                  assigneeFilter === "all"
                    ? "border-border-divider bg-card-panel text-sub hover:text-main"
                    : "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan"
                }`}
              >
                <User size={14} aria-hidden="true" />
                <span>{activeAssigneeLabel}</span>
                <CaretDown size={12} aria-hidden="true" />
              </button>
            }
            items={assigneeDropdownItems}
          />
        </div>
      </div>

      {loading ? (
        <Loader variant="skeleton-card" lines={3} />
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

          {/* Desktop: all three columns side by side */}
          <div className="hidden grid-cols-3 gap-4 md:grid">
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
        message={`Delete "${taskToDelete?.title || ""}"? This action cannot be undone.`}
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
