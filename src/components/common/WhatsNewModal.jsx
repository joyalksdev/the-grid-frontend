// src/components/common/WhatsNewModal.jsx: One-time per-version "What's New" release modal (reopenable anytime via version badge)
import { useEffect, useId, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  GitCommit,
  BellRinging,
  Broadcast,
  ArrowsClockwise,
  ShieldCheck,
  Wrench,
  Check,
  X,
  Tag,
  Lightning,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext";
import {
  APP_VERSION,
  APP_VERSION_LABEL,
  RELEASES,
  SEEN_RELEASE_STORAGE_KEY,
} from "../../config/releases";

const ICON_MAP = {
  push: BellRinging,
  presence: Broadcast,
  sync: ArrowsClockwise,
  shield: ShieldCheck,
  wrench: Wrench,
  sparkles: Lightning,
};

const TYPE_META = {
  new: {
    label: "New",
    badge: "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan",
    iconBox: "border-primary-cyan/25 bg-primary-cyan/10 text-primary-cyan",
  },
  improved: {
    label: "Improved",
    badge: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    iconBox: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  },
  security: {
    label: "Reliability",
    badge: "border-violet-400/30 bg-violet-400/10 text-violet-300",
    iconBox: "border-violet-400/25 bg-violet-400/10 text-violet-300",
  },
  fixed: {
    label: "Fixed",
    badge: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    iconBox: "border-amber-400/25 bg-amber-400/10 text-amber-300",
  },
};

export default function WhatsNewModal() {
  const { isAuthenticated } = useAuth();
  const reduceMotion = useReducedMotion();
  const titleId = useId();
  const dialogRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState(
    RELEASES[0]?.version || APP_VERSION
  );

  const markVersionSeen = useCallback(() => {
    try {
      localStorage.setItem(SEEN_RELEASE_STORAGE_KEY, APP_VERSION);
    } catch {
      // Ignore private-mode storage errors
    }
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    markVersionSeen();
  }, [markVersionSeen]);

  // Auto-open once per new app version after the workspace settles
  useEffect(() => {
    if (!isAuthenticated) return;
    let alreadySeen;
    try {
      alreadySeen =
        localStorage.getItem(SEEN_RELEASE_STORAGE_KEY) === APP_VERSION;
    } catch {
      alreadySeen = true;
    }

    if (alreadySeen) return;

    const timer = setTimeout(() => {
      setSelectedVersion(RELEASES[0]?.version || APP_VERSION);
      setIsOpen(true);
    }, 700);

    return () => clearTimeout(timer);
  }, [isAuthenticated]);

  // Allow any version badge (Sidebar, Footer, Developer Tools) to reopen the release modal anytime
  useEffect(() => {
    const handleManualOpen = () => {
      setSelectedVersion(RELEASES[0]?.version || APP_VERSION);
      setIsOpen(true);
    };

    window.addEventListener("grid:open-whats-new", handleManualOpen);
    return () =>
      window.removeEventListener("grid:open-whats-new", handleManualOpen);
  }, []);

  // Lock page scroll & handle Escape key while open
  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    dialogRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        handleClose();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      root.style.overflow = prevOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [isOpen, handleClose]);

  const activeRelease =
    RELEASES.find((r) => r.version === selectedVersion) || RELEASES[0];

  if (!activeRelease) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-[1100] flex items-end justify-center font-body sm:items-center sm:p-6"
        >
          {/* Backdrop */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Modal Surface */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 24, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.98 }
            }
            transition={
              reduceMotion
                ? { duration: 0.1 }
                : { type: "spring", damping: 30, stiffness: 360 }
            }
            className="relative z-10 flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-[#0b0e17] text-main shadow-[0_32px_90px_rgba(0,0,0,0.9),inset_0_1px_0_0_rgba(255,255,255,0.09)] outline-none sm:max-w-[540px] sm:rounded-3xl"
          >
            {/* Top 1px Cyan Accent Hairline */}
            <div
              aria-hidden="true"
              className="h-px w-full bg-gradient-to-r from-transparent via-primary-cyan/80 to-transparent"
            />

            {/* Hero Header */}
            <div
              className="relative shrink-0 overflow-hidden border-b border-white/[0.07] px-5 pb-5 pt-5 sm:px-6 sm:pt-6"
              style={{
                background:
                  "radial-gradient(ellipse 85% 90% at 12% 0%, rgba(0, 240, 255, 0.11), transparent 65%), #070910",
              }}
            >
              {/* Mobile drag indicator */}
              <div
                aria-hidden="true"
                className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15 sm:hidden"
              />

              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-primary-cyan">
                    <GitCommit size={12} weight="bold" aria-hidden="true" />
                    Release Notes
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-main">
                    v{activeRelease.version}
                  </span>
                  <span className="font-mono text-[11px] text-sub">
                    {activeRelease.date}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close release notes"
                  className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-sub transition-colors hover:bg-white/[0.08] hover:text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/60"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>

              <h2
                id={titleId}
                className="mt-3.5 font-heading text-xl font-bold leading-snug tracking-tight text-main sm:text-[22px]"
              >
                {activeRelease.headline}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-sub sm:text-[13px]">
                {activeRelease.summary}
              </p>

              {/* Version History Switcher */}
              {RELEASES.length > 1 && (
                <div
                  className="mt-4 inline-flex items-center gap-1 rounded-xl border border-white/[0.07] bg-[#0b0e17]/90 p-1"
                  role="tablist"
                  aria-label="Release versions"
                >
                  {RELEASES.map((release) => {
                    const active = release.version === activeRelease.version;
                    return (
                      <button
                        key={release.version}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedVersion(release.version)}
                        className={`relative cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                          active ? "text-main" : "text-sub hover:text-main"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="whats-new-version-pill"
                            transition={
                              reduceMotion
                                ? { duration: 0 }
                                : { type: "spring", stiffness: 420, damping: 32 }
                            }
                            className="absolute inset-0 rounded-lg border border-white/[0.1] bg-white/[0.08]"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-1.5">
                          v{release.version}
                          {release.version === RELEASES[0].version && (
                            <span className="size-1.5 rounded-full bg-primary-cyan" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Scrollable Feature Highlights */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
              <AnimatePresence mode="wait">
                <motion.ul
                  key={activeRelease.version}
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                  transition={{ duration: reduceMotion ? 0 : 0.16 }}
                  className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#070910]/90"
                >
                  {activeRelease.highlights.map((item, idx) => {
                    const Icon = ICON_MAP[item.icon] || Lightning;
                    const meta = TYPE_META[item.type] || TYPE_META.new;
                    return (
                      <li
                        key={`${activeRelease.version}-${idx}`}
                        className="flex items-start gap-3.5 p-4 transition-colors hover:bg-white/[0.015]"
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border ${meta.iconBox}`}
                        >
                          <Icon size={17} weight="duotone" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[13px] font-semibold leading-snug text-main">
                              {item.title}
                            </h3>
                            <span
                              className={`rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider leading-none ${meta.badge}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-sub">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </motion.ul>
              </AnimatePresence>
            </div>

            {/* Sticky Footer */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.07] bg-[#070910]/90 px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-4">
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-sub">
                <Tag size={13} className="text-sub/80" aria-hidden="true" />
                <span>The Grid Console · {APP_VERSION_LABEL}</span>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 font-mono text-xs font-bold text-[#05070E] shadow-sm transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/60"
              >
                <Check size={14} weight="bold" aria-hidden="true" />
                <span>Got it</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
