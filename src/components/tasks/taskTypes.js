// src/components/tasks/taskTypes.js
import { ArrowsClockwise, CheckSquare, Calendar } from "@phosphor-icons/react";

export const TASK_TYPES = {
  daily: {
    label: "Daily",
    fullLabel: "Daily Routines",
    subtitle: "Resets every 24h at midnight IST",
    icon: ArrowsClockwise,
    chip: "border-warning/30 bg-warning/10 text-warning",
    dot: "bg-warning",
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
    chip: "border-tournament-primary/30 bg-tournament-primary/10 text-tournament-primary",
    dot: "bg-tournament-primary",
  },
};

export const TASK_TYPE_ORDER = ["daily", "regular", "scheduled"];
