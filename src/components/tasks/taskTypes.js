// src/components/tasks/taskTypes.js
import {
  ArrowsClockwise,
  CalendarBlank,
  CheckSquare,
  Calendar,
} from "@phosphor-icons/react";

export const WEEKDAYS = [
  { value: 1, short: "Mon", label: "Monday" },
  { value: 2, short: "Tue", label: "Tuesday" },
  { value: 3, short: "Wed", label: "Wednesday" },
  { value: 4, short: "Thu", label: "Thursday" },
  { value: 5, short: "Fri", label: "Friday" },
  { value: 6, short: "Sat", label: "Saturday" },
  { value: 0, short: "Sun", label: "Sunday" },
];

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function getTodayISTDay() {
  return new Date(Date.now() + IST_OFFSET_MS).getUTCDay();
}

export function getWeekdayInfo(dayNum) {
  const num = Number(dayNum);
  return WEEKDAYS.find((d) => d.value === num) || WEEKDAYS[0];
}

export const TASK_TYPES = {
  daily: {
    label: "Daily",
    fullLabel: "Daily Routines",
    subtitle: "Resets every 24h at midnight IST",
    icon: ArrowsClockwise,
    chip: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    dot: "bg-amber-400",
  },
  weekly: {
    label: "Weekly",
    fullLabel: "Weekly Routines",
    subtitle: "Appears on assigned weekday & resets weekly",
    icon: CalendarBlank,
    chip: "border-fuchsia-400/30 bg-fuchsia-500/12 text-fuchsia-300",
    dot: "bg-fuchsia-400",
  },
  regular: {
    label: "Regular",
    fullLabel: "One-Off Tasks",
    subtitle: "Assigned staff action items",
    icon: CheckSquare,
    chip: "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan",
    dot: "bg-primary-cyan",
  },
  scheduled: {
    label: "Scheduled",
    fullLabel: "Scheduled Tasks",
    subtitle: "Time-bound reminders & maintenance",
    icon: Calendar,
    chip: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    dot: "bg-emerald-400",
  },
};

export const TASK_TYPE_ORDER = ["daily", "weekly", "regular", "scheduled"];
