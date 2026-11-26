// src/components/tasks/TaskCardColumn.jsx
import React from "react";
import { Reorder, AnimatePresence } from "framer-motion";
import { Plus, CheckCircle } from "@phosphor-icons/react";
import TaskCard from "./TaskCard";
import { TASK_TYPES } from "./taskTypes";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

export default function TaskCardColumn({
  type,
  tasks,
  onToggleStatus,
  onDeleteTask,
  onEditTask,
  onReorderTasks,
  onAddTask,
  isOwnerOrAdmin,
}) {
  const typeInfo = TASK_TYPES[type] || TASK_TYPES.daily;
  const TypeIcon = typeInfo.icon;

  const completedCount = tasks.filter(
    (t) => t.status === "completed" || t.status === "verified"
  ).length;
  const totalCount = tasks.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="flex min-h-[26rem] flex-col overflow-hidden rounded-xl border border-border-divider bg-card-panel md:min-h-[32rem]">
      {/* Column Header */}
      <div className="border-b border-border-divider px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className={`grid size-7 shrink-0 place-items-center rounded-lg border ${typeInfo.chip}`}>
              <TypeIcon size={14} weight="bold" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate font-heading text-sm font-bold text-main">
                  {typeInfo.fullLabel || typeInfo.label}
                </h3>
                <span className="rounded border border-border-divider bg-app-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-sub">
                  {completedCount}/{totalCount}
                </span>
              </div>
              <p className="truncate text-[10px] text-sub">{typeInfo.subtitle}</p>
            </div>
          </div>

          {isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => onAddTask(type)}
              aria-label={`Add ${typeInfo.label} task`}
              className={`grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg border border-border-divider bg-app-bg text-sub transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan ${FOCUS}`}
            >
              <Plus size={14} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Mini Progress Bar */}
        {totalCount > 0 && (
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-app-bg">
            <div
              className="h-full rounded-full bg-primary-cyan transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Column Body */}
      {tasks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center">
          <div className="grid size-9 place-items-center rounded-xl border border-border-divider bg-app-bg text-sub">
            <CheckCircle size={18} aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold text-main">No {typeInfo.label.toLowerCase()} tasks</p>
          {isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => onAddTask(type)}
              className="mt-1 cursor-pointer text-[11px] font-semibold text-primary-cyan hover:underline"
            >
              + Create {typeInfo.label.toLowerCase()} task
            </button>
          )}
        </div>
      ) : (
        <Reorder.Group
          as="div"
          axis="y"
          values={tasks}
          onReorder={(newOrder) => onReorderTasks(type, newOrder)}
          className="flex-1 space-y-2 overflow-y-auto overscroll-contain p-3"
        >
          <AnimatePresence initial={false}>
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                onToggleStatus={onToggleStatus}
                onDelete={onDeleteTask}
                onEdit={onEditTask}
                isOwnerOrAdmin={isOwnerOrAdmin}
              />
            ))}
          </AnimatePresence>
        </Reorder.Group>
      )}
    </div>
  );
}
