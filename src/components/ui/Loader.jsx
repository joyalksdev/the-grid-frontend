// src/components/ui/Loader.jsx
import React from "react";
import { motion } from "framer-motion";
import { CircleNotch } from "@phosphor-icons/react";

export default function Loader({
  variant = "spinner",
  className = "",
  lines = 3,
  text = "Loading...",
}) {
  const pulseAnimation = {
    opacity: [0.35, 0.75, 0.35],
  };

  const pulseTransition = {
    duration: 1.6,
    repeat: Infinity,
    ease: "easeInOut",
  };

  if (variant === "skeleton-table") {
    return (
      <div className={`w-full space-y-2.5 ${className}`}>
        <motion.div
          className="h-10 w-full rounded-lg border border-border-divider/60 bg-card-panel/40"
          animate={pulseAnimation}
          transition={pulseTransition}
        />
        <div className="space-y-2">
          {Array.from({ length: lines }).map((_, i) => (
            <motion.div
              key={i}
              className="flex h-13 w-full items-center justify-between rounded-xl border border-border-divider bg-card-panel px-4"
              animate={pulseAnimation}
              transition={{ ...pulseTransition, delay: i * 0.08 }}
            >
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-lg bg-border-divider/50" />
                <div className="h-3.5 w-32 rounded bg-border-divider/40" />
              </div>
              <div className="h-3.5 w-20 rounded bg-border-divider/30" />
              <div className="hidden h-3.5 w-24 rounded bg-border-divider/30 sm:block" />
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "skeleton-card") {
    return (
      <div className={`grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 ${className}`}>
        {Array.from({ length: lines }).map((_, i) => (
          <motion.div
            key={i}
            className="flex min-h-64 flex-col justify-between rounded-xl border border-border-divider bg-card-panel p-5"
            animate={pulseAnimation}
            transition={{ ...pulseTransition, delay: i * 0.1 }}
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="h-3 w-16 rounded bg-border-divider/40" />
                <div className="h-5 w-28 rounded bg-border-divider/60" />
              </div>
              <div className="h-5 w-20 rounded-md border border-border-divider/50 bg-border-divider/20" />
            </div>

            <div className="my-5 flex flex-1 flex-col justify-center space-y-2.5 rounded-lg border border-dashed border-border-divider/50 p-4">
              <div className="mx-auto size-7 rounded-full bg-border-divider/40" />
              <div className="mx-auto h-3 w-24 rounded bg-border-divider/30" />
            </div>

            <div className="h-10 w-full rounded-lg bg-border-divider/40" />
          </motion.div>
        ))}
      </div>
    );
  }

  if (variant === "skeleton-form") {
    return (
      <div className={`space-y-5 rounded-xl border border-border-divider bg-card-panel p-6 ${className}`}>
        <motion.div
          className="h-5 w-1/3 rounded bg-border-divider/60"
          animate={pulseAnimation}
          transition={pulseTransition}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: lines * 2 }).map((_, i) => (
            <motion.div
              key={i}
              className="space-y-2"
              animate={pulseAnimation}
              transition={{ ...pulseTransition, delay: i * 0.08 }}
            >
              <div className="h-3 w-20 rounded bg-border-divider/40" />
              <div className="h-10 w-full rounded-lg border border-border-divider bg-app-bg" />
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center space-y-2.5 py-8 ${className}`}>
      <CircleNotch size={28} className="animate-spin text-primary-cyan" />
      <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-sub">
        {text}
      </span>
    </div>
  );
}
