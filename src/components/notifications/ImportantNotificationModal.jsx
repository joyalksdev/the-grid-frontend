// src/components/notifications/ImportantNotificationModal.jsx
import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Megaphone,
  WarningCircle,
  CalendarCheck,
  LockKey,
  BellRinging,
  DeviceMobile,
  Export,
  PlusSquare,
  Check,
  ArrowUpRight,
  X,
} from "@phosphor-icons/react";
import { useNotifications } from "../../context/NotificationContext";
import { useAuth } from "../../context/AuthContext";
import Sheet from "../ui/Sheet";

export default function ImportantNotificationModal() {
  const {
    activeModalNotification,
    modalQueueCount,
    acknowledgeModal,
    permissionStatus,
    requestPermission,
    isIOS,
    isStandalone,
    canInstallNative,
    isInstallGuideOpen,
    closeInstallGuide,
    triggerInstallApp,
  } = useNotifications();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [permissionPromptDismissed, setPermissionPromptDismissed] = useState(
    () => {
      try {
        return sessionStorage.getItem("grid_notif_prompt_dismissed") === "1";
      } catch {
        return false;
      }
    }
  );

  const dismissPermissionPrompt = () => {
    setPermissionPromptDismissed(true);
    try {
      sessionStorage.setItem("grid_notif_prompt_dismissed", "1");
    } catch {
      // ignore storage error
    }
  };

  const needsPermissionOrInstall =
    permissionStatus === "default" ||
    permissionStatus === "ios_install_required";

  const showPermissionCard =
    isAuthenticated &&
    !activeModalNotification &&
    needsPermissionOrInstall &&
    !permissionPromptDismissed;

  const isCritical = activeModalNotification?.priority === "critical";
  const notifType = String(activeModalNotification?.type || "");
  const isBooking = notifType.startsWith("booking");
  const isBookingLock = notifType === "booking_locked";
  const isBookingLate = notifType === "booking_expired";

  const handleAcknowledge = () => {
    if (activeModalNotification?._id) {
      acknowledgeModal(activeModalNotification._id);
    }
  };

  const handleOpenLink = () => {
    if (!activeModalNotification) return;
    const url = activeModalNotification.actionUrl;
    acknowledgeModal(activeModalNotification._id);
    if (url) {
      navigate(url);
    }
  };

  return (
    <>
      {createPortal(
        <AnimatePresence mode="wait">
          {activeModalNotification ? (
            <motion.div
              key={`modal-${activeModalNotification._id}`}
              role="alertdialog"
              aria-live="assertive"
              initial={{ opacity: 0, y: 18, x: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: "spring", damping: 30, stiffness: 380 }
              }
              className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-3.5 z-[1000] w-[calc(100vw-1.75rem)] max-w-sm overflow-hidden rounded-2xl border bg-[#0b0e17]/95 font-body text-main shadow-[0_24px_60px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:left-5 lg:bottom-5 ${
                isCritical
                  ? "border-occupied/50"
                  : isBooking
                  ? "border-amber-400/40"
                  : "border-white/[0.12]"
              }`}
            >
              {/* Top Accent Hairline */}
              <div
                className={`h-0.5 w-full ${
                  isCritical
                    ? "bg-occupied"
                    : isBooking
                    ? "bg-amber-400"
                    : "bg-primary-cyan"
                }`}
              />

              {/* Compact Header */}
              <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#070910]/80 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`grid size-6 place-items-center rounded-lg border ${
                      isCritical
                        ? "border-occupied/35 bg-occupied/12 text-occupied"
                        : isBooking
                        ? "border-amber-400/35 bg-amber-400/12 text-amber-300"
                        : "border-primary-cyan/35 bg-primary-cyan/12 text-primary-cyan"
                    }`}
                  >
                    {isCritical ? (
                      <WarningCircle size={14} weight="fill" />
                    ) : isBookingLock ? (
                      <LockKey size={14} weight="fill" />
                    ) : isBooking ? (
                      <CalendarCheck size={14} weight="fill" />
                    ) : (
                      <Megaphone size={14} weight="fill" />
                    )}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-main">
                    {isCritical
                      ? "Critical Alert"
                      : isBookingLock
                      ? "Station Locked"
                      : isBookingLate
                      ? "Late Arrival"
                      : isBooking
                      ? "Booking Alert"
                      : "Floor Broadcast"}
                  </span>
                  {modalQueueCount > 1 && (
                    <span className="rounded-full border border-white/[0.1] bg-white/[0.06] px-1.5 py-0.2 font-mono text-[9px] font-bold text-sub">
                      1/{modalQueueCount}
                    </span>
                  )}
                </div>

                <span className="font-mono text-[10px] text-sub">
                  {activeModalNotification.createdByName || "Admin"}
                  {activeModalNotification.createdAt
                    ? ` · ${new Date(
                        activeModalNotification.createdAt
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : ""}
                </span>
              </div>

              {/* Body */}
              <div className="space-y-3 p-4">
                <div>
                  <h3 className="font-heading text-sm font-bold leading-snug text-main">
                    {activeModalNotification.title}
                  </h3>
                  <p className="mt-1 line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-sub">
                    {activeModalNotification.message}
                  </p>
                </div>

                {/* Bottom Actions */}
                <div className="flex items-center justify-end gap-2 pt-1">
                  {activeModalNotification.actionUrl && (
                    <button
                      type="button"
                      onClick={handleOpenLink}
                      className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-xl border border-amber-400/30 bg-amber-400/12 px-3 font-mono text-[11px] font-bold text-amber-200 transition-colors hover:bg-amber-400/20"
                    >
                      <span>
                        {activeModalNotification.actionUrl === "/screens"
                          ? "Go to Stations"
                          : notifType === "booking_pending"
                          ? "Review Pending"
                          : "Open"}
                      </span>
                      <ArrowUpRight size={12} weight="bold" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleAcknowledge}
                    className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 font-mono text-[11px] font-bold transition-all active:scale-[0.98] ${
                      isCritical
                        ? "bg-occupied text-white hover:brightness-110"
                        : "bg-white text-[#05070E] hover:bg-white/90"
                    }`}
                  >
                    <Check size={13} weight="bold" />
                    <span>Acknowledge</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ) : showPermissionCard ? (
            <motion.div
              key="permission-prompt-card"
              role="region"
              aria-label="Enable notifications"
              initial={{ opacity: 0, y: 16, x: -6 }}
              animate={{ opacity: 1, y: 0, x: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: "spring", damping: 32, stiffness: 360 }
              }
              className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-3.5 z-[990] w-[calc(100vw-1.75rem)] max-w-xs overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0b0e17]/95 p-3.5 font-body text-main shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-xl sm:left-5 lg:bottom-5"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-xl border border-primary-cyan/30 bg-primary-cyan/12 text-primary-cyan">
                    {permissionStatus === "ios_install_required" ? (
                      <DeviceMobile size={15} weight="fill" />
                    ) : (
                      <BellRinging size={15} weight="fill" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-main">
                      {permissionStatus === "ios_install_required"
                        ? "Install App for Background Alerts"
                        : "Enable Background Alerts"}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-sub">
                      {permissionStatus === "ios_install_required"
                        ? "Add The Grid to your iPhone Home Screen to get push notifications even when closed."
                        : "Receive live booking, 5m session warnings, and checkout alerts even when the app is closed."}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={dismissPermissionPrompt}
                  aria-label="Dismiss notification prompt"
                  className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg text-sub hover:bg-white/[0.06] hover:text-main"
                >
                  <X size={13} />
                </button>
              </div>

              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={dismissPermissionPrompt}
                  className="h-7.5 cursor-pointer rounded-xl px-2.5 font-mono text-[10px] font-semibold text-sub hover:text-main"
                >
                  Later
                </button>
                <button
                  type="button"
                  onClick={requestPermission}
                  className="inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 font-mono text-[10px] font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98]"
                >
                  {permissionStatus === "ios_install_required" ? (
                    <>
                      <DeviceMobile size={12} weight="bold" />
                      <span>How to Install</span>
                    </>
                  ) : (
                    <>
                      <BellRinging size={12} weight="bold" />
                      <span>Enable Alerts</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body
      )}

      {/* iOS & Android Native App Installation & Background Push Guide Sheet */}
      <Sheet
        isOpen={Boolean(isInstallGuideOpen)}
        onClose={closeInstallGuide}
        title="Install The Grid App"
        description="Get full-screen native UI and background push notifications when closed."
      >
        <div className="space-y-4 font-body text-xs">
          {/* App Identity Header */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-[#070910] p-4">
            <img
              src="/logo.png"
              alt="The Grid"
              className="size-12 rounded-2xl border border-white/[0.12] bg-[#0b0e17] p-2 object-contain"
            />
            <div>
              <h3 className="font-heading text-sm font-bold text-main">
                The Grid - Lounge Console
              </h3>
              <p className="mt-0.5 text-[11px] text-sub">
                {isStandalone
                  ? "Running in Standalone App Mode"
                  : isIOS
                  ? "iOS Standalone Web App (iPhone / iPad)"
                  : "Android & Desktop Standalone App"}
              </p>
            </div>
          </div>

          {canInstallNative && !isStandalone && (
            <button
              type="button"
              onClick={triggerInstallApp}
              className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98]"
            >
              <DeviceMobile size={15} weight="bold" />
              <span>Install App Now (1-Tap)</span>
            </button>
          )}

          {/* Step-by-Step Instructions for iPhone / iOS & Android */}
          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070910]">
            <div className="flex items-start gap-3 p-3.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-xl border border-primary-cyan/30 bg-primary-cyan/10 font-mono text-xs font-bold text-primary-cyan">
                1
              </span>
              <div>
                <p className="font-semibold text-main">
                  {isIOS
                    ? "Tap the Share button in Safari"
                    : "Open Browser Menu (⋮)"}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-sub">
                  {isIOS ? (
                    <>
                      Tap the{" "}
                      <span className="inline-flex items-center gap-0.5 rounded border border-white/[0.15] bg-white/[0.06] px-1.5 py-0.2 font-mono text-[10px] text-main">
                        <Export size={11} /> Share
                      </span>{" "}
                      icon at the bottom of Safari.
                    </>
                  ) : (
                    "Tap the 3-dot menu in Chrome and choose 'Install app' or 'Add to Home screen'."
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-xl border border-primary-cyan/30 bg-primary-cyan/10 font-mono text-xs font-bold text-primary-cyan">
                2
              </span>
              <div>
                <p className="font-semibold text-main">
                  Select &ldquo;Add to Home Screen&rdquo;
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-sub">
                  Scroll down and tap{" "}
                  <span className="inline-flex items-center gap-1 rounded border border-white/[0.15] bg-white/[0.06] px-1.5 py-0.2 font-mono text-[10px] text-main">
                    <PlusSquare size={11} /> Add to Home Screen
                  </span>
                  , then tap <strong>Add</strong> in the top-right corner.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-xl border border-emerald-400/30 bg-emerald-400/10 font-mono text-xs font-bold text-emerald-300">
                3
              </span>
              <div>
                <p className="font-semibold text-main">
                  Open from Home Screen &amp; Enable Push Alerts
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-sub">
                  Launch <strong>The Grid</strong> icon from your Home Screen
                  and tap <strong>Enable Alerts</strong>. iOS and Android will
                  deliver notifications even when the app is closed!
                </p>
              </div>
            </div>
          </div>

          {permissionStatus !== "granted" &&
            permissionStatus !== "ios_install_required" && (
              <button
                type="button"
                onClick={async () => {
                  const res = await requestPermission();
                  if (res === "granted") closeInstallGuide();
                }}
                className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary-cyan/35 bg-primary-cyan/12 font-mono text-xs font-bold text-primary-cyan hover:bg-primary-cyan/20"
              >
                <BellRinging size={15} weight="bold" />
                <span>Enable Background Push Alerts</span>
              </button>
            )}
        </div>
      </Sheet>
    </>
  );
}
