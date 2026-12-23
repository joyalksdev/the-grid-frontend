// src/components/ui/Select.jsx - Reusable custom iOS/Vercel-grade Select dropdown (replaces native HTML <select>)
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CaretDown, Check } from "@phosphor-icons/react";

/**
 * Custom accessible Select component using portal positioning so menus never clip inside modals/sheets.
 *
 * Props:
 * - value: current selected value
 * - onChange: (nextValue) => void
 * - options: Array<{ value: string|number, label: string, hint?: string, disabled?: boolean }> | Array<string>
 * - placeholder?: string
 * - icon?: ReactNode (optional leading icon)
 * - disabled?: boolean
 * - size?: "sm" | "md" (sm = h-9 filter bars, md = h-10 forms)
 * - className?: string (applied to trigger button)
 * - id?: string
 * - ariaLabel?: string
 */
export default function Select({
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  icon = null,
  disabled = false,
  size = "md",
  className = "",
  id,
  ariaLabel,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [coords, setCoords] = useState({
    top: 0,
    left: 0,
    width: 180,
    openUp: false,
    ready: false,
  });

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === "string" || typeof opt === "number"
          ? { value: String(opt), label: String(opt) }
          : { ...opt, value: String(opt.value) }
      ),
    [options]
  );

  const selectedOption = normalizedOptions.find(
    (opt) => String(opt.value) === String(value ?? "")
  );

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const padding = 10;
    const width = Math.max(rect.width, 168);
    let left = rect.left;
    if (left + width > window.innerWidth - padding) {
      left = Math.max(padding, window.innerWidth - width - padding);
    }

    const estimatedHeight = Math.min(normalizedOptions.length * 36 + 16, 260);
    const spaceBelow = window.innerHeight - rect.bottom - padding;
    const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const top = openUp
      ? Math.max(padding, rect.top - estimatedHeight - 6)
      : rect.bottom + 6;

    setCoords({ top, left, width, openUp, ready: true });
  }, [normalizedOptions.length]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target) &&
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const heightCls = size === "sm" ? "h-9 px-3 text-xs" : "h-10 px-3.5 text-xs";

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((o) => !o)}
        className={`inline-flex w-full items-center justify-between gap-2 rounded-xl border bg-[#070910] font-medium text-main shadow-[inset_0_1px_0_0_rgba(255,255,255,0.03)] transition-colors duration-150 touch-manipulation focus-visible:outline-none focus-visible:border-primary-cyan/60 focus-visible:ring-2 focus-visible:ring-primary-cyan/20 ${heightCls} ${
          disabled
            ? "cursor-not-allowed border-white/[0.06] opacity-50"
            : isOpen
            ? "cursor-pointer border-primary-cyan/60"
            : "cursor-pointer border-white/[0.09] hover:border-white/[0.18]"
        } ${className}`}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {icon && <span className="shrink-0 text-sub">{icon}</span>}
          <span
            className={`truncate ${
              selectedOption ? "text-main" : "text-sub/60"
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <CaretDown
          size={13}
          weight="bold"
          aria-hidden="true"
          className={`shrink-0 text-sub transition-transform duration-150 ${
            isOpen ? "rotate-180 text-primary-cyan" : ""
          }`}
        />
      </button>

      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              ref={menuRef}
              role="listbox"
              data-lenis-prevent
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, y: coords.openUp ? 4 : -4 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, y: coords.openUp ? 4 : -4 }
              }
              transition={
                reduceMotion
                  ? { duration: 0.08 }
                  : { type: "spring", damping: 30, stiffness: 440 }
              }
              style={{
                position: "fixed",
                top: `${coords.top}px`,
                left: `${coords.left}px`,
                width: `${coords.width}px`,
                visibility: coords.ready ? "visible" : "hidden",
                transformOrigin: coords.openUp ? "bottom left" : "top left",
              }}
              className="z-[1100] max-h-64 overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#0b0e17]/95 p-1.5 font-body shadow-[0_20px_50px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
            >
              {normalizedOptions.length === 0 ? (
                <p className="px-3 py-2 text-xs text-sub">No options</p>
              ) : (
                normalizedOptions.map((opt) => {
                  const active = String(opt.value) === String(value ?? "");
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      disabled={opt.disabled}
                      onClick={() => {
                        if (opt.disabled) return;
                        onChange?.(opt.value);
                        setIsOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                        opt.disabled
                          ? "cursor-not-allowed text-sub/40"
                          : active
                          ? "cursor-pointer bg-primary-cyan/12 font-semibold text-primary-cyan"
                          : "cursor-pointer text-main/90 hover:bg-white/[0.06] hover:text-main"
                      }`}
                    >
                      <span className="min-w-0 truncate">
                        <span className="block truncate">{opt.label}</span>
                        {opt.hint && (
                          <span className="block truncate font-mono text-[10px] text-sub">
                            {opt.hint}
                          </span>
                        )}
                      </span>
                      {active && (
                        <Check
                          size={13}
                          weight="bold"
                          className="shrink-0 text-primary-cyan"
                        />
                      )}
                    </button>
                  );
                })
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
