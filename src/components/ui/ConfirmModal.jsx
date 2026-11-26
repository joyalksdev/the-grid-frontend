// src/components/ui/ConfirmModal.jsx
import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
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
  const modalRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.documentElement.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/70 backdrop-blur-xs"
        />

        <motion.div
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="relative w-full max-w-sm overflow-hidden rounded-xl border border-border-divider bg-card-panel p-5 shadow-2xl shadow-black/70"
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border ${
                danger
                  ? "border-occupied/30 bg-occupied/10 text-occupied"
                  : "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan"
              }`}
            >
              <WarningCircle size={20} weight="fill" />
            </div>

            <div className="flex-1">
              <h3 className="font-heading text-base font-bold text-main">
                {title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-sub">
                {message}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-lg border border-border-divider bg-app-bg px-3.5 text-xs font-semibold text-sub transition-colors hover:border-sub/50 hover:text-main focus:outline-none focus:ring-2 focus:ring-primary-cyan"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className={`h-9 cursor-pointer rounded-lg px-3.5 text-xs font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-card-panel ${
                danger
                  ? "bg-occupied text-white hover:bg-occupied/90 focus:ring-occupied"
                  : "bg-primary-cyan text-app-bg hover:brightness-110 focus:ring-primary-cyan"
              }`}
            >
              {confirmText}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
