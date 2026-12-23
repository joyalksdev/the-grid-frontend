// src/components/tasks/TaskFormSheet.jsx
import { useState, useId } from "react";
import { taskService } from "../../services/taskService";
import { notify } from "../../utils/toastController";
import Sheet, { INPUT_CLASS, PRIMARY_BTN, OptionCard, FOCUS } from "../ui/Sheet";
import Select from "../ui/Select";
import {
  TASK_TYPES,
  TASK_TYPE_ORDER,
  WEEKDAYS,
  getTodayISTDay,
  getWeekdayInfo,
} from "./taskTypes";

const EMPTY_FORM = {
  title: "",
  description: "",
  priority: "medium",
  assignedTo: "",
  recurringDay: 1, // Monday default
  scheduledFor: "",
  scheduledTime: "",
};

const PRIORITIES = ["low", "medium", "high", "urgent"];

function getInitialFormData(editingTask) {
  if (!editingTask) return EMPTY_FORM;

  let dateStr = "";
  let timeStr = "";
  if (editingTask.scheduledFor) {
    const d = new Date(editingTask.scheduledFor);
    if (!isNaN(d.getTime())) {
      dateStr = d.toISOString().split("T")[0];
      const hours = String(d.getHours()).padStart(2, "0");
      const mins = String(d.getMinutes()).padStart(2, "0");
      if (hours !== "00" || mins !== "00") {
        timeStr = `${hours}:${mins}`;
      }
    }
  }

  return {
    title: editingTask.title || "",
    description: editingTask.description || "",
    priority: editingTask.priority || "medium",
    assignedTo: editingTask.assignedTo?._id || editingTask.assignedTo || "",
    recurringDay:
      typeof editingTask.recurringDay === "number"
        ? editingTask.recurringDay
        : 1,
    scheduledFor: dateStr,
    scheduledTime: timeStr,
  };
}

export default function TaskFormSheet({
  isOpen,
  onClose,
  initialType,
  staffMembers,
  editingTask,
  onSaved,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const assignedId = useId();
  const dateId = useId();
  const timeId = useId();

  const [taskType, setTaskType] = useState(
    () => editingTask?.taskType || initialType || "daily"
  );
  const [formData, setFormData] = useState(() =>
    getInitialFormData(editingTask)
  );
  const [submitting, setSubmitting] = useState(false);

  const todayIST = getTodayISTDay();

  const set = (key) => (e) =>
    setFormData((f) => ({ ...f, [key]: e.target.value }));

  const actualStaff = staffMembers.filter((s) => {
    const role = (s.role || "").toLowerCase();
    return role !== "admin" && role !== "owner" && !s.isArchived;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    setSubmitting(true);

    try {
      let finalScheduledFor = formData.scheduledFor;
      if (
        taskType === "scheduled" &&
        formData.scheduledFor &&
        formData.scheduledTime
      ) {
        finalScheduledFor = `${formData.scheduledFor}T${formData.scheduledTime}:00.000Z`;
      }

      const payload = {
        ...formData,
        taskType,
        recurringDay:
          taskType === "weekly" ? Number(formData.recurringDay) : null,
        scheduledFor: finalScheduledFor || undefined,
      };
      if (!payload.assignedTo) delete payload.assignedTo;
      if (!payload.scheduledFor) delete payload.scheduledFor;
      delete payload.scheduledTime;

      if (editingTask) {
        await taskService.updateTask(editingTask._id, payload);
        notify.success("Task updated");
      } else {
        await taskService.createTask(payload);
        notify.success("Task created");
      }
      onSaved();
    } catch (err) {
      notify.error(err.response?.data?.error || "Failed to save task");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={editingTask ? "Edit Task" : "New Task"}
      description={
        taskType === "weekly"
          ? `Appears on the floor checklist every ${getWeekdayInfo(formData.recurringDay).label}.`
          : TASK_TYPES[taskType]?.subtitle
      }
      footer={
        <button
          type="submit"
          form="task-form"
          disabled={submitting}
          className={PRIMARY_BTN}
        >
          {submitting
            ? "Saving…"
            : editingTask
            ? "Update Task"
            : "Create Task"}
        </button>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-main">
            Task Cadence
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TASK_TYPE_ORDER.map((t) => {
              const info = TASK_TYPES[t];
              const Icon = info.icon;
              return (
                <OptionCard
                  key={t}
                  name="task-type"
                  value={t}
                  checked={taskType === t}
                  onChange={() => setTaskType(t)}
                >
                  <Icon size={16} aria-hidden="true" className="mb-1" />
                  <span className="text-xs font-semibold">{info.label}</span>
                </OptionCard>
              );
            })}
          </div>
        </fieldset>

        {taskType === "weekly" && (
          <fieldset className="rounded-2xl border border-white/[0.08] bg-[#070910] p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <legend className="text-xs font-medium text-main">
                Recurring Day of Week
              </legend>
              <span className="font-mono text-[10px] font-semibold text-fuchsia-300">
                Every {getWeekdayInfo(formData.recurringDay).label}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((day) => {
                const selected = Number(formData.recurringDay) === day.value;
                const isToday = todayIST === day.value;
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() =>
                      setFormData((f) => ({ ...f, recurringDay: day.value }))
                    }
                    className={`relative flex flex-col items-center justify-center rounded-xl border py-2 font-mono text-[11px] font-semibold transition-all cursor-pointer ${FOCUS} ${
                      selected
                        ? "border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]"
                        : "border-white/[0.08] bg-[#0b0e17] text-sub hover:border-white/[0.18] hover:text-main"
                    }`}
                  >
                    <span>{day.short}</span>
                    {isToday && (
                      <span
                        title="Today (IST)"
                        className={`mt-1 size-1 rounded-full ${
                          selected ? "bg-fuchsia-300" : "bg-primary-cyan"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 font-mono text-[10px] text-sub">
              This routine will only appear on staff checklists on{" "}
              <strong className="text-main">
                {getWeekdayInfo(formData.recurringDay).label}s
              </strong>{" "}
              and auto-reset for the following week.
            </p>
          </fieldset>
        )}

        <div>
          <label
            htmlFor={titleId}
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Title
          </label>
          <input
            id={titleId}
            type="text"
            required
            autoFocus
            autoComplete="off"
            value={formData.title}
            onChange={set("title")}
            placeholder={
              taskType === "weekly"
                ? "e.g., Clean the AC filter"
                : "e.g., Sanitize DualSense controllers"
            }
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor={descriptionId}
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Instructions <span className="font-normal text-sub">(optional)</span>
          </label>
          <textarea
            id={descriptionId}
            rows={3}
            value={formData.description}
            onChange={set("description")}
            placeholder="Checklist steps or notes for the floor operator…"
            className={`${INPUT_CLASS} h-auto resize-none py-2`}
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-main">
            Priority
          </legend>
          <div className="grid grid-cols-4 gap-2">
            {PRIORITIES.map((p) => (
              <OptionCard
                key={p}
                name="task-priority"
                value={p}
                checked={formData.priority === p}
                onChange={() => setFormData((f) => ({ ...f, priority: p }))}
              >
                <span className="text-xs font-semibold capitalize">{p}</span>
              </OptionCard>
            ))}
          </div>
        </fieldset>

        <div>
          <label
            htmlFor={assignedId}
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Assignee
          </label>
          <Select
            id={assignedId}
            value={formData.assignedTo}
            onChange={(val) => setFormData((f) => ({ ...f, assignedTo: val }))}
            options={[
              { value: "", label: "All Floor Staff" },
              ...actualStaff.map((s) => {
                const isActive =
                  s.isActive === true ||
                  s.status === "active" ||
                  s.status === "online";
                const handle = s.username ? `@${s.username}` : s.name;
                return {
                  value: s._id,
                  label: `${handle}${s.name && s.username ? ` (${s.name})` : ""} · ${
                    isActive ? "Active" : "Inactive"
                  }`,
                };
              }),
            ]}
          />
        </div>

        {taskType === "scheduled" && (
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor={dateId}
                className="mb-1.5 block text-xs font-medium text-main"
              >
                Date
              </label>
              <input
                id={dateId}
                type="date"
                required
                value={formData.scheduledFor}
                onChange={set("scheduledFor")}
                className={`${INPUT_CLASS} cursor-pointer`}
              />
            </div>
            <div>
              <label
                htmlFor={timeId}
                className="mb-1.5 block text-xs font-medium text-main"
              >
                Time <span className="font-normal text-sub">(optional)</span>
              </label>
              <input
                id={timeId}
                type="time"
                value={formData.scheduledTime}
                onChange={set("scheduledTime")}
                className={`${INPUT_CLASS} cursor-pointer`}
              />
            </div>
          </div>
        )}
      </form>
    </Sheet>
  );
}
