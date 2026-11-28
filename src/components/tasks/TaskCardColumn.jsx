// src/components/tasks/TaskCardColumn.jsx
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

  const completedCount = tasks.filter(
    (t) => t.status === "completed" || t.status === "verified"
  ).length;
  const totalCount = tasks.length;
  const progressPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="flex min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] md:min-h-[32rem]">
      {/* Column Header */}
      <div className="border-b border-white/[0.06] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold tracking-tight text-main">
                {typeInfo.fullLabel || typeInfo.label}
              </h3>
              <span className="rounded-full bg-white/[0.05] px-2 py-0.2 font-mono text-[10px] font-bold tabular-nums text-sub">
                {completedCount}/{totalCount}
              </span>
            </div>
            <p className="truncate text-xs text-sub">{typeInfo.subtitle}</p>
          </div>

          {isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => onAddTask(type)}
              aria-label={`Add ${typeInfo.label} task`}
              className={`grid size-7.5 shrink-0 cursor-pointer place-items-center rounded-lg border border-white/[0.08] bg-[#070910] text-sub transition-colors hover:border-white/[0.18] hover:text-main ${FOCUS}`}
            >
              <Plus size={13} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Mini Progress Bar */}
        {totalCount > 0 && (
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Column Body */}
      {tasks.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center">
          <CheckCircle size={20} aria-hidden="true" className="text-sub" />
          <p className="text-xs font-medium text-main">
            No {typeInfo.label.toLowerCase()} tasks
          </p>
          {isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => onAddTask(type)}
              className="mt-1 cursor-pointer font-mono text-[11px] font-semibold text-primary-cyan hover:underline"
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
