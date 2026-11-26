// src/pages/NotFound.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { WarningOctagon, House, ArrowLeft } from "@phosphor-icons/react";

export default function NotFound() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-app-bg p-4 font-body text-main sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(to_right,#1C243633_1px,transparent_1px),linear-gradient(to_bottom,#1C243633_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_60%,transparent_100%)]"
      />

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.98, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="relative z-10 w-full max-w-sm text-center"
      >
        <div className="space-y-5 rounded-xl border border-border-divider bg-card-panel p-7 shadow-2xl">
          <div className="mx-auto grid size-12 place-items-center rounded-xl border border-occupied/30 bg-occupied/10 text-occupied">
            <WarningOctagon size={24} weight="fill" />
          </div>

          <div className="space-y-1">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary-cyan">
              404 Not Found
            </p>
            <h1 className="font-heading text-xl font-bold text-main">
              Page Not Found
            </h1>
            <p className="text-xs leading-relaxed text-sub">
              The page you are looking for does not exist or has been moved.
            </p>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border-divider bg-app-bg text-xs font-semibold text-main transition-colors hover:border-sub"
            >
              <ArrowLeft size={14} weight="bold" />
              <span>Go Back</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/", { replace: true })}
              className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary-cyan text-xs font-bold text-app-bg transition-all hover:brightness-110"
            >
              <House size={14} weight="bold" />
              <span>Dashboard</span>
            </button>
          </div>
        </div>
      </motion.div>
    </main>
  );
}
