// src/components/notifications/ImportantNotificationModal.jsx
import React from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Megaphone,
  WarningCircle,
  Check,
  ArrowUpRight,
} from "@phosphor-icons/react";
import { useNotifications } from "../../context/NotificationContext";

export default function ImportantNotificationModal() {
  const { activeModalNotification, acknowledgeModal } = useNotifications();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  if (!activeModalNotification) return null;

  const isCritical = activeModalNotification.priority === "critical";

  const handleAcknowledge = () => {
    acknowledgeModal(activeModalNotification._id);
  };

  const handleOpenLink = () => {
    const url = activeModalNotification.actionUrl;
    acknowledgeModal(activeModalNotification._id);
    if (url) {
      navigate(url);
    }
  };

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 font-body">
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.18 }}
          className="absolute inset-0 bg-black/75 backdrop-blur-xs"
        />

        <motion.div
          role="alertdialog"
          aria-modal="true"
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", damping: 32, stiffness: 360 }
          }
          className={`relative z-10 w-full max-w-md overflow-hidden rounded-xl border bg-card-panel shadow-2xl shadow-black/80 ${
            isCritical ? "border-occupied/50" : "border-border-divider"
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border-divider px-5 py-3.5">
            <div className="flex items-center gap-2">
              <div
                className={`grid size-7 place-items-center rounded-lg border ${
                  isCritical
                    ? "border-occupied/30 bg-occupied/10 text-occupied"
                    : "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan"
                }`}
              >
                {isCritical ? (
                  <WarningCircle size={16} weight="fill" />
                ) : (
                  <Megaphone size={16} weight="fill" />
                )}
              </div>
              <span className="font-heading text-sm font-bold tracking-wide text-main">
                {isCritical ? "Urgent Notice" : "Staff Announcement"}
              </span>
            </div>

            <span className="font-mono text-[10px] text-sub">
              {activeModalNotification.createdByName || "Admin"} ·{" "}
              {new Date(
                activeModalNotification.createdAt || Date.now()
              ).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>

          {/* Content */}
          <div className="space-y-4 p-5">
            <div>
              <h2 className="font-heading text-lg font-bold text-main">
                {activeModalNotification.title}
              </h2>
              <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-sub">
                {activeModalNotification.message}
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 border-t border-border-divider pt-3.5">
              {activeModalNotification.actionUrl && (
                <button
                  type="button"
                  onClick={handleOpenLink}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border border-border-divider bg-app-bg px-3.5 text-xs font-semibold text-main transition-colors hover:border-sub"
                >
                  <span>Open</span>
                  <ArrowUpRight size={13} weight="bold" />
                </button>
              )}

              <button
                type="button"
                onClick={handleAcknowledge}
                className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-bold transition-all hover:brightness-110 ${
                  isCritical
                    ? "bg-occupied text-white"
                    : "bg-primary-cyan text-app-bg"
                }`}
              >
                <Check size={14} weight="bold" />
                <span>Acknowledge</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
}
