// src/components/tasks/TaskCard.jsx
import { Reorder, useDragControls } from "framer-motion";
import {
  Check,
  Trash,
  PencilSimple,
  DotsSixVertical,
  Clock,
  CalendarBlank,
  WarningCircle,
} from "@phosphor-icons/react";
import { getTodayISTDay, getWeekdayInfo } from "./taskTypes";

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
  return dateObj.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function formatCompletedTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const PRIORITY_STYLES = {
  urgent: "border-occupied/30 bg-occupied/12 text-occupied",
  high: "border-amber-400/30 bg-amber-400/12 text-amber-300",
  medium: "border-white/[0.08] bg-[#0b0e17] text-sub",
  low: "border-white/[0.06] bg-[#0b0e17]/60 text-sub/80",
};

export default function TaskCard({
  task,
  onToggleStatus,
  onDelete,
  onEdit,
  isOwnerOrAdmin,
}) {
  const dragControls = useDragControls();
  const isCompleted =
    task.status === "completed" || task.status === "verified";
  const isUrgent =
    !isCompleted && (task.priority === "urgent" || task.priority === "high");

  const assigneeHandle = task.assignedTo?.username
    ? `@${task.assignedTo.username}`
    : task.assignedTo?.name;
  const completedByHandle = task.completedBy?.username
    ? `@${task.completedBy.username}`
    : task.completedBy?.name;
  const completedTime = formatCompletedTime(task.completedAt);

  const isWeekly = task.taskType === "weekly";
  const weekdayInfo = isWeekly
    ? getWeekdayInfo(
        typeof task.recurringDay === "number" ? task.recurringDay : 1
      )
    : null;
  const isDueToday =
    isWeekly && weekdayInfo
      ? weekdayInfo.value === getTodayISTDay()
      : true;

  return (
    <Reorder.Item
      value={task}
      dragListener={false}
      dragControls={dragControls}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.14, ease: "easeOut" }}
      className={`group relative flex items-start gap-2.5 rounded-xl border p-3 transition-colors duration-150 ${
        isCompleted
          ? "border-white/[0.05] bg-[#070910]/60"
          : isUrgent && task.priority === "urgent"
          ? "border-occupied/40 bg-[#070910]"
          : "border-white/[0.08] bg-[#070910] hover:border-white/[0.16]"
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
            ? "border-emerald-400 bg-emerald-400 text-[#05070E]"
            : "border-white/[0.15] bg-[#0b0e17] text-transparent hover:border-primary-cyan"
        }`}
      >
        <Check size={12} weight="bold" aria-hidden="true" />
      </button>

      {/* Main Content */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h4
            className={`text-xs font-medium leading-snug ${
              isCompleted ? "text-sub line-through" : "text-main"
            }`}
          >
            {task.title}
          </h4>

          {isOwnerOrAdmin && (
            <div className="flex shrink-0 items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label="Edit task"
                className={`grid size-6 cursor-pointer place-items-center rounded-md text-sub transition-colors hover:bg-white/[0.06] hover:text-main ${FOCUS}`}
              >
                <PencilSimple size={12} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task)}
                aria-label="Delete task"
                className={`grid size-6 cursor-pointer place-items-center rounded-md text-sub transition-colors hover:bg-occupied/15 hover:text-occupied ${FOCUS}`}
              >
                <Trash size={12} aria-hidden="true" />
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
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-mono text-[10px]">
          {task.isOverdue && !isCompleted && (
            <span className="inline-flex items-center gap-1 rounded-full bg-occupied/15 px-1.5 py-0.2 text-[9px] font-bold uppercase text-occupied">
              <WarningCircle size={10} weight="fill" /> Overdue
            </span>
          )}

          {isWeekly && weekdayInfo && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.2 text-[9px] font-semibold ${
                isDueToday
                  ? "border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200"
                  : "border-white/[0.08] bg-[#0b0e17] text-sub"
              }`}
            >
              <CalendarBlank size={10} weight="bold" />
              Every {weekdayInfo.short}
              {isDueToday ? " · Active Today" : ""}
            </span>
          )}

          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.2 text-[9px] font-semibold uppercase ${
              PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium
            }`}
          >
            {task.priority || "medium"}
          </span>

          <span className="rounded-full border border-white/[0.08] bg-[#0b0e17] px-2 py-0.2 text-sub">
            {assigneeHandle || "All Staff"}
          </span>

          {task.scheduledFor && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#0b0e17] px-2 py-0.2 text-sub">
              <Clock size={10} aria-hidden="true" />
              {formatSchedule(task.scheduledFor)}
            </span>
          )}

          {isCompleted && (completedByHandle || completedTime) && (
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <Check size={11} weight="bold" aria-hidden="true" />
              {completedByHandle || "Done"}
              {completedTime ? ` · ${completedTime}` : ""}
            </span>
          )}
        </div>
      </div>
    </Reorder.Item>
  );
}
