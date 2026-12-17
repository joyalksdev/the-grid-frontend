// src/components/notifications/NotificationDrawer.jsx
import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  Checks,
  CalendarCheck,
  Megaphone,
  WarningCircle,
  CheckCircle,
  Clock,
  X,
  ArrowUpRight,
  SlidersHorizontal,
  PaperPlaneTilt,
} from "@phosphor-icons/react";
import { useNotifications } from "../../context/NotificationContext";
import { useAuth } from "../../context/AuthContext";

const TABS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "bookings", label: "Bookings" },
  { id: "updates", label: "Announcements" },
];

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

function formatTimeAgo(dateStr) {
  if (!dateStr) return "";
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  );
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function getNotificationMeta(item) {
  if (item.type === "booking_pending") {
    return {
      icon: Clock,
      iconStyle: "border-warning/30 bg-warning/10 text-warning",
      label: "Pending Booking",
      labelStyle: "text-warning",
    };
  }
  if (item.type === "booking_confirmed") {
    return {
      icon: CheckCircle,
      iconStyle: "border-available/30 bg-available/10 text-available",
      label: "Confirmed",
      labelStyle: "text-available",
    };
  }
  if (item.priority === "critical") {
    return {
      icon: WarningCircle,
      iconStyle: "border-occupied/30 bg-occupied/10 text-occupied",
      label: "Urgent",
      labelStyle: "text-occupied",
    };
  }
  if (item.type === "announcement" || item.priority === "important") {
    return {
      icon: Megaphone,
      iconStyle: "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan",
      label: "Announcement",
      labelStyle: "text-primary-cyan",
    };
  }
  return {
    icon: CalendarCheck,
    iconStyle: "border-border-divider bg-app-bg text-sub",
    label: "Activity",
    labelStyle: "text-sub",
  };
}

export default function NotificationDrawer() {
  const {
    notifications,
    unreadCount,
    isDrawerOpen,
    closeDrawer,
    markAsRead,
    markAllAsRead,
    permissionStatus,
    requestPermission,
    sendTestPush,
  } = useNotifications();
  const { user } = useAuth();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState("all");
  const isAdminOrOwner = ["admin", "owner"].includes(user?.role);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    function onKeyDown(e) {
      if (e.key === "Escape") closeDrawer();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  const counts = useMemo(() => {
    return {
      all: notifications.length,
      unread: notifications.filter((n) => !n.isRead).length,
      bookings: notifications.filter((n) => String(n.type || "").startsWith("booking")).length,
      updates: notifications.filter((n) => n.type === "announcement").length,
    };
  }, [notifications]);

  const filtered = useMemo(() => {
    if (activeTab === "unread") {
      return notifications.filter((n) => !n.isRead);
    }
    if (activeTab === "bookings") {
      return notifications.filter((n) =>
        String(n.type || "").startsWith("booking")
      );
    }
    if (activeTab === "updates") {
      return notifications.filter((n) => n.type === "announcement");
    }
    return notifications;
  }, [notifications, activeTab]);

  const handleItemClick = (item) => {
    if (!item.isRead) {
      markAsRead(item._id);
    }
    if (item.actionUrl) {
      closeDrawer();
      navigate(item.actionUrl);
    }
  };

  return createPortal(
    <AnimatePresence>
      {isDrawerOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-[900] flex justify-end font-body"
        >
          {/* Backdrop */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            onClick={closeDrawer}
            className="absolute inset-0 bg-black/70 backdrop-blur-xs"
          />

          {/* Slide-Over Panel */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Notifications"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: "spring", damping: 34, stiffness: 360 }
            }
            className="relative z-10 flex h-dvh w-full max-w-md flex-col border-l border-border-divider bg-card-panel text-main shadow-2xl shadow-black/80"
          >
            {/* Header (Safe-Area Inset Top Aware for iOS Standalone App) */}
            <div className="flex items-center justify-between border-b border-border-divider px-5 pb-3.5 pt-[max(0.875rem,calc(env(safe-area-inset-top,0px)+0.5rem))]">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-base font-bold tracking-wide text-main">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-md border border-primary-cyan/30 bg-primary-cyan/15 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-primary-cyan">
                    {unreadCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {permissionStatus === "granted" && (
                  <button
                    type="button"
                    onClick={sendTestPush}
                    title="Send a test push notification to this device"
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-divider bg-app-bg px-2.5 text-xs font-semibold text-sub transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan ${FOCUS}`}
                  >
                    <PaperPlaneTilt size={13} weight="bold" />
                    <span className="hidden sm:inline">Test Push</span>
                  </button>
                )}
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-divider bg-app-bg px-2.5 text-xs font-semibold text-sub transition-colors hover:border-sub hover:text-main ${FOCUS}`}
                  >
                    <Checks size={14} className="text-primary-cyan" />
                    <span>Mark all read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close notifications"
                  className={`grid size-8 cursor-pointer place-items-center rounded-lg text-sub transition-colors hover:bg-app-bg hover:text-main ${FOCUS}`}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Segmented Filter Tabs */}
            <div className="border-b border-border-divider bg-app-bg/50 px-5 py-2.5">
              {(permissionStatus === "default" ||
                permissionStatus === "ios_install_required" ||
                permissionStatus === "denied") && (
                <div
                  className={`mb-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                    permissionStatus === "denied"
                      ? "border-occupied/30 bg-occupied/10"
                      : "border-primary-cyan/25 bg-primary-cyan/10"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-main">
                      {permissionStatus === "ios_install_required"
                        ? "Install App for iOS Push"
                        : permissionStatus === "denied"
                        ? "Notifications Blocked"
                        : "Background Push Off"}
                    </p>
                    <p className="text-[10px] leading-snug text-sub">
                      {permissionStatus === "ios_install_required"
                        ? "Add to Home Screen to get alerts when closed"
                        : permissionStatus === "denied"
                        ? "Allow Notifications in Chrome / Android App Settings, then reload"
                        : "Receive booking & session alerts when closed"}
                    </p>
                  </div>
                  {permissionStatus !== "denied" && (
                    <button
                      type="button"
                      onClick={requestPermission}
                      className={`shrink-0 cursor-pointer rounded-lg bg-white px-2.5 py-1 font-mono text-[10px] font-bold text-[#05070E] transition-all hover:bg-white/90 ${FOCUS}`}
                    >
                      {permissionStatus === "ios_install_required"
                        ? "Install Guide"
                        : "Enable"}
                    </button>
                  )}
                </div>
              )}
              <div className="grid grid-cols-4 gap-1 rounded-lg border border-border-divider bg-card-panel p-1">
                {TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  const count = counts[tab.id];
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex h-7 cursor-pointer items-center justify-center gap-1 rounded-md px-1.5 text-[11px] font-semibold transition-colors ${FOCUS} ${
                        active
                          ? "bg-app-bg text-main ring-1 ring-border-divider"
                          : "text-sub hover:text-main"
                      }`}
                    >
                      <span className="truncate">{tab.label}</span>
                      {count > 0 && tab.id === "unread" && (
                        <span className="font-mono text-[9px] font-bold text-primary-cyan">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feed */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain divide-y divide-border-divider/60">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
                  <div className="mb-3 grid size-10 place-items-center rounded-xl border border-border-divider bg-app-bg text-sub">
                    <Bell size={18} />
                  </div>
                  <p className="text-xs font-semibold text-main">No notifications</p>
                  <p className="mt-0.5 text-[11px] text-sub">
                    {activeTab === "unread"
                      ? "You have no unread notifications."
                      : "No activity in this category yet."}
                  </p>
                </div>
              ) : (
                filtered.map((item) => {
                  const meta = getNotificationMeta(item);
                  const Icon = meta.icon;

                  return (
                    <div
                      key={item._id}
                      onClick={() => handleItemClick(item)}
                      className={`group relative flex items-start gap-3 px-5 py-3.5 transition-colors ${
                        item.actionUrl || !item.isRead ? "cursor-pointer" : ""
                      } ${
                        !item.isRead
                          ? "bg-primary-cyan/[0.03] hover:bg-primary-cyan/[0.06]"
                          : "hover:bg-app-bg/40"
                      }`}
                    >
                      {/* Unread Left Accent Indicator */}
                      {!item.isRead && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-3 left-0 w-0.5 rounded-r-full bg-primary-cyan"
                        />
                      )}

                      <div
                        className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border ${meta.iconStyle}`}
                      >
                        <Icon size={15} weight="bold" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span
                              className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${meta.labelStyle}`}
                            >
                              {meta.label}
                            </span>
                            {item.metadata?.orderId && (
                              <span className="rounded border border-border-divider bg-app-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-main">
                                {item.metadata.orderId}
                              </span>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="font-mono text-[10px] text-sub">
                              {formatTimeAgo(item.createdAt)}
                            </span>
                            {!item.isRead && (
                              <span className="size-1.5 rounded-full bg-primary-cyan" />
                            )}
                          </div>
                        </div>

                        <h4 className="mt-1 text-xs font-semibold leading-snug text-main">
                          {item.title}
                        </h4>
                        <p className="mt-0.5 text-xs leading-relaxed text-sub">
                          {item.message}
                        </p>

                        <div className="mt-2 flex items-center justify-between text-[11px] text-sub">
                          <span className="font-mono text-[10px]">
                            {item.createdByName || "System"}
                          </span>
                          {item.actionUrl && (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-primary-cyan transition-transform group-hover:translate-x-0.5">
                              View <ArrowUpRight size={11} weight="bold" />
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer for Admin / Owner */}
            {isAdminOrOwner && (
              <div className="shrink-0 border-t border-border-divider bg-card-panel px-5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    navigate("/notifications");
                  }}
                  className={`flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-divider bg-app-bg text-xs font-semibold text-main transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan ${FOCUS}`}
                >
                  <SlidersHorizontal size={14} />
                  <span>Manage Broadcasts</span>
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
