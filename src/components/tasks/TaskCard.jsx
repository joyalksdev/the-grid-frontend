// src/components/tasks/TaskCard.jsx
import React from "react";
import { Reorder, useDragControls } from "framer-motion";
import {
  Check,
  Trash,
  PencilSimple,
  DotsSixVertical,
  User,
  Clock,
  WarningCircle,
} from "@phosphor-icons/react";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

function formatSchedule(iso) {
  const dateObj = new Date(iso);
  if (isNaN(dateObj.getTime())) return iso;

  const hasTime = dateObj.getHours() !== 0 || dateObj.getMinutes() !== 0;
  if (hasTime) {
    return dateObj.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return dateObj.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatCompletedTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const PRIORITY_STYLES = {
  urgent: "border-occupied/30 bg-occupied/10 text-occupied",
  high: "border-warning/30 bg-warning/10 text-warning",
  medium: "border-border-divider bg-card-panel text-sub",
  low: "border-border-divider/70 bg-card-panel/60 text-sub/80",
};

export default function TaskCard({
  task,
  onToggleStatus,
  onDelete,
  onEdit,
  isOwnerOrAdmin,
}) {
  const dragControls = useDragControls();
  const isCompleted = task.status === "completed" || task.status === "verified";
  const isUrgent = !isCompleted && (task.priority === "urgent" || task.priority === "high");

  const assigneeName = task.assignedTo?.name || task.assignedTo?.username;
  const completedByName = task.completedBy?.name || task.completedBy?.username;
  const completedTime = formatCompletedTime(task.completedAt);

  return (
    <Reorder.Item
      value={task}
      dragListener={false}
      dragControls={dragControls}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className={`group relative flex items-start gap-2.5 rounded-xl border p-3 transition-colors duration-150 ${
        isCompleted
          ? "border-border-divider/60 bg-app-bg/40"
          : isUrgent && task.priority === "urgent"
          ? "border-occupied/40 bg-occupied/[0.03]"
          : "border-border-divider bg-app-bg hover:border-sub/40"
      }`}
    >
      {isOwnerOrAdmin && (
        <button
          type="button"
          onPointerDown={(e) => dragControls.start(e)}
          aria-label="Drag to reorder"
          className={`mt-0.5 grid size-5 shrink-0 cursor-grab touch-none place-items-center rounded text-sub/50 transition-colors hover:text-main active:cursor-grabbing ${FOCUS}`}
        >
          <DotsSixVertical size={14} weight="bold" aria-hidden="true" />
        </button>
      )}

      {/* Checkbox */}
      <button
        type="button"
        onClick={() => onToggleStatus(task)}
        aria-label={isCompleted ? "Mark incomplete" : "Mark complete"}
        className={`mt-0.5 grid size-5 shrink-0 cursor-pointer place-items-center rounded-md border transition-all duration-150 touch-manipulation ${FOCUS} ${
          isCompleted
            ? "border-available bg-available text-app-bg"
            : "border-border-divider bg-card-panel text-transparent hover:border-primary-cyan"
        }`}
      >
        <Check size={12} weight="bold" aria-hidden="true" />
      </button>

      {/* Main Content */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h4
            className={`text-xs font-semibold leading-snug ${
              isCompleted ? "text-sub line-through" : "text-main"
            }`}
          >
            {task.title}
          </h4>

          {/* Action Buttons */}
          {isOwnerOrAdmin && (
            <div className="flex shrink-0 items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label="Edit task"
                className={`grid size-6 cursor-pointer place-items-center rounded-md text-sub transition-colors hover:bg-card-panel hover:text-primary-cyan ${FOCUS}`}
              >
                <PencilSimple size={13} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task)}
                aria-label="Delete task"
                className={`grid size-6 cursor-pointer place-items-center rounded-md text-sub transition-colors hover:bg-occupied/10 hover:text-occupied ${FOCUS}`}
              >
                <Trash size={13} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {task.description && (
          <p
            className={`line-clamp-2 text-[11px] leading-relaxed ${
              isCompleted ? "text-sub/60" : "text-sub"
            }`}
          >
            {task.description}
          </p>
        )}

        {/* Metadata Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {task.isOverdue && !isCompleted && (
            <span className="inline-flex items-center gap-1 rounded border border-occupied/40 bg-occupied/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-occupied">
              <WarningCircle size={10} weight="fill" /> Overdue
            </span>
          )}

          <span
            className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${
              PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium
            }`}
          >
            {task.priority || "medium"}
          </span>

          <span className="inline-flex items-center gap-1 rounded border border-border-divider bg-card-panel px-1.5 py-0.5 font-mono text-[10px] text-sub">
            <User size={10} aria-hidden="true" className="text-primary-cyan" />
            {assigneeName || "All Staff"}
          </span>

          {task.scheduledFor && (
            <span className="inline-flex items-center gap-1 rounded border border-border-divider bg-card-panel px-1.5 py-0.5 font-mono text-[10px] text-sub">
              <Clock size={10} aria-hidden="true" />
              {formatSchedule(task.scheduledFor)}
            </span>
          )}

          {isCompleted && (completedByName || completedTime) && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-available">
              ✓ {completedByName ? `${completedByName}` : "Done"}
              {completedTime ? ` · ${completedTime}` : ""}
            </span>
          )}
        </div>
      </div>
    </Reorder.Item>
  );
}
