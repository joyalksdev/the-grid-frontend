// src/components/ui/ConfirmModal.jsx
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { WarningCircle } from "@phosphor-icons/react";

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false,
}) {
  const titleId = useId();
  const modalRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    modalRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.documentElement.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [isOpen, onClose]);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4 font-body sm:p-6"
        >
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            ref={modalRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }
            }
            transition={
              reduceMotion
                ? { duration: 0.1 }
                : { type: "spring", damping: 32, stiffness: 400 }
            }
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0b0e17] shadow-[0_28px_80px_rgba(0,0,0,0.88),inset_0_1px_0_0_rgba(255,255,255,0.08)] outline-none"
          >
            <div className="p-5">
              <div className="flex items-start gap-3.5">
                <div
                  className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border ${
                    danger
                      ? "border-occupied/30 bg-occupied/10 text-occupied"
                      : "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan"
                  }`}
                >
                  <WarningCircle size={19} weight="duotone" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3
                    id={titleId}
                    className="font-heading text-base font-bold tracking-tight text-main"
                  >
                    {title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-sub">
                    {message}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-white/[0.07] bg-[#070910]/90 px-5 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="h-9 cursor-pointer rounded-xl border border-white/[0.09] bg-white/[0.03] px-3.5 text-xs font-semibold text-sub transition-colors hover:border-white/[0.18] hover:text-main active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/70"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className={`h-9 cursor-pointer rounded-xl px-4 text-xs font-bold transition-[filter,transform,background-color] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070910] ${
                  danger
                    ? "bg-occupied text-white hover:brightness-110 focus-visible:ring-occupied"
                    : "bg-primary-cyan text-[#05070E] hover:brightness-110 focus-visible:ring-primary-cyan"
                }`}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
