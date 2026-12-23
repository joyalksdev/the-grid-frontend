// src/components/ui/Sheet.jsx
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
} from "framer-motion";
import { X } from "@phosphor-icons/react";

/* ---------- Shared styles ---------- */

export const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/70";

// 16px on mobile so iOS Safari doesn't zoom the page on focus
export const INPUT_CLASS =
  "h-10 w-full rounded-xl border border-white/[0.09] bg-[#070910] px-3.5 text-base text-main placeholder:text-sub/55 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.03)] transition-colors duration-150 motion-reduce:transition-none hover:border-white/[0.16] focus-visible:outline-none focus-visible:border-primary-cyan/60 focus-visible:ring-2 focus-visible:ring-primary-cyan/20 sm:text-xs";

export const PRIMARY_BTN = `flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary-cyan text-xs font-bold text-[#05070E] shadow-[0_1px_0_0_rgba(255,255,255,0.25)_inset] cursor-pointer touch-manipulation transition-[filter,transform,opacity] duration-150 motion-reduce:transition-none hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS} focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e17]`;

/* Radio rendered as a tappable card. Native input = free arrow-key support. */
export function OptionCard({
  name,
  value,
  checked,
  onChange,
  disabled = false,
  variant = "default",
  children,
}) {
  const activeStyle =
    variant === "gta6"
      ? "border-fuchsia-500 bg-fuchsia-500/15 text-main ring-1 ring-fuchsia-500/40"
      : "border-primary-cyan bg-primary-cyan/10 text-main";
  const idleStyle =
    variant === "gta6"
      ? "border-fuchsia-500/30 bg-fuchsia-500/5 text-sub hover:border-fuchsia-500/60 hover:text-main"
      : "border-white/[0.09] bg-[#070910] text-sub hover:border-white/[0.22] hover:text-main";
  const disabledStyle =
    "cursor-not-allowed border-white/[0.05] bg-[#070910]/40 text-sub/45 opacity-55";

  return (
    <label
      className={`relative flex min-h-13 select-none flex-col items-center justify-center rounded-xl border px-2 py-2 text-center touch-manipulation transition-colors duration-150 motion-reduce:transition-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-cyan ${
        disabled
          ? disabledStyle
          : checked
          ? `cursor-pointer ${activeStyle}`
          : `cursor-pointer ${idleStyle}`
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="sr-only"
      />
      {children}
    </label>
  );
}

/* ---------- Internals ---------- */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useIsDesktop() {
  const query = "(min-width: 640px)";
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches
  );

  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return isDesktop;
}

export default function Sheet({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
}) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const dragControls = useDragControls();
  const isDesktop = useIsDesktop();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    dialogRef.current?.focus({ preventScroll: true });

    function onKeyDown(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;

      const nodes = dialogRef.current.querySelectorAll(FOCUSABLE);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && (active === first || active === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      root.style.overflow = prevOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  const sheetTransition = reduceMotion
    ? { duration: 0 }
    : isDesktop
    ? { type: "spring", damping: 32, stiffness: 390 }
    : { type: "spring", damping: 34, stiffness: 380 };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-[1000] flex items-end justify-center font-body sm:items-center sm:p-4"
        >
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            drag={isDesktop ? false : "y"}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
            initial={
              isDesktop ? { opacity: 0, scale: 0.97, y: 10 } : { y: "100%" }
            }
            animate={isDesktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={
              isDesktop ? { opacity: 0, scale: 0.97, y: 8 } : { y: "100%" }
            }
            transition={sheetTransition}
            className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-b-0 border-white/[0.1] bg-[#0b0e17] shadow-[0_28px_80px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.08)] focus-visible:outline-none sm:max-w-md sm:rounded-2xl sm:border"
          >
            {/* Drag zone: handle + header (mobile only) */}
            <div
              onPointerDown={(e) => {
                if (!isDesktop) dragControls.start(e);
              }}
              className="shrink-0 touch-none bg-[#070910]/85 sm:touch-auto"
            >
              <div
                aria-hidden="true"
                className="flex justify-center pt-3 sm:hidden"
              >
                <span className="h-1 w-10 rounded-full bg-white/15" />
              </div>

              <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
                <div className="min-w-0">
                  <h2
                    id={titleId}
                    className="font-heading text-base font-bold tracking-tight text-main"
                  >
                    {title}
                  </h2>
                  {description && (
                    <p className="mt-0.5 truncate text-xs text-sub">
                      {description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className={`-mr-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-xl border border-white/[0.07] bg-white/[0.03] text-sub transition-colors duration-150 hover:bg-white/[0.08] hover:text-main active:scale-95 motion-reduce:transition-none touch-manipulation ${FOCUS}`}
                >
                  <X size={15} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
              {children}
            </div>

            {footer && (
              <div className="shrink-0 border-t border-white/[0.07] bg-[#070910]/90 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 sm:pb-4">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
