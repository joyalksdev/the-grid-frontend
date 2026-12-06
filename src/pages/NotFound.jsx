// src/pages/NotFound.jsx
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
        className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_60%,transparent_100%)]"
      />

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { type: "spring", damping: 30, stiffness: 360 }
        }
        className="relative z-10 w-full max-w-sm text-center"
      >
        <div className="space-y-5 rounded-2xl border border-white/[0.1] bg-[#0b0e17] p-7 shadow-[0_28px_80px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.08)]">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-occupied/30 bg-occupied/10 text-occupied">
            <WarningOctagon size={24} weight="duotone" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-primary-cyan">
              Error 404
            </p>
            <h1 className="font-heading text-xl font-bold tracking-tight text-main">
              Page not found
            </h1>
            <p className="text-xs leading-relaxed text-sub">
              The route you requested does not exist or has moved.
            </p>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#070910] text-xs font-semibold text-main transition-colors hover:border-white/[0.2] hover:bg-white/[0.04] active:scale-[0.98]"
            >
              <ArrowLeft size={14} weight="bold" aria-hidden="true" />
              <span>Go Back</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/", { replace: true })}
              className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary-cyan text-xs font-bold text-[#05070E] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)] transition-[filter,transform] hover:brightness-110 active:scale-[0.98]"
            >
              <House size={14} weight="bold" aria-hidden="true" />
              <span>Dashboard</span>
            </button>
          </div>
        </div>
      </motion.div>
    </main>
  );
}
