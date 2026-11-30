// src/pages/admin/NotificationsPage.jsx
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Trash,
  Checks,
  PaperPlaneTilt,
  ArrowUpRight,
  Eye,
  CheckCircle,
  BellRinging,
} from "@phosphor-icons/react";
import { useNotifications } from "../../context/NotificationContext";
import { notificationService } from "../../services/notificationService";
import { notify } from "../../utils/toastController";

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "updates", label: "Broadcasts" },
  { id: "bookings", label: "Bookings" },
  { id: "unread", label: "Unread" },
];

const QUICK_LINKS = [
  { value: "", label: "No Action Link" },
  { value: "/booking?tab=pending_whatsapp", label: "Pending WhatsApp Bookings" },
  { value: "/booking", label: "Reservations Page" },
  { value: "/tasks", label: "Tasks Board" },
  { value: "/screens", label: "Live Stations Floor" },
  { value: "/pricing", label: "Pricing & Rates" },
  { value: "/hardware", label: "Hardware & Devices" },
];

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    permissionStatus,
    requestPermission,
    isStandalone,
    openInstallGuide,
  } = useNotifications();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("important");
  const [isModalPopup, setIsModalPopup] = useState(true);
  const [actionUrl, setActionUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [filterTab, setFilterTab] = useState("all");

  const handlePrioritySelect = (nextPriority) => {
    setPriority(nextPriority);
    if (nextPriority === "important" || nextPriority === "critical") {
      setIsModalPopup(true);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      notify.error("Please enter both a title and a message.");
      return;
    }

    setSubmitting(true);
    try {
      await notificationService.createNotification({
        title: title.trim(),
        message: message.trim(),
        type: "announcement",
        priority,
        isModalPopup,
        actionUrl,
      });

      notify.success(
        isModalPopup
          ? "Modal broadcast sent to all staff"
          : "Notification sent to all staff"
      );
      setTitle("");
      setMessage("");
      setActionUrl("");
    } catch (error) {
      notify.error(
        error.response?.data?.error || "Failed to broadcast notification"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredList = useMemo(() => {
    if (filterTab === "updates") {
      return notifications.filter((n) => n.type === "announcement");
    }
    if (filterTab === "bookings") {
      return notifications.filter((n) =>
        String(n.type || "").startsWith("booking")
      );
    }
    if (filterTab === "unread") {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  }, [notifications, filterTab]);

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3.5 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary-cyan/15 px-2 py-0.5 font-mono text-[11px] font-bold text-primary-cyan">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Push live staff announcements and monitor system alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isStandalone && (
            <button
              type="button"
              onClick={openInstallGuide}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0b0e17] px-3 font-mono text-xs font-semibold text-main transition-colors hover:border-white/[0.2]"
            >
              <span>Install Mobile App</span>
            </button>
          )}
          {(permissionStatus === "default" ||
            permissionStatus === "ios_install_required") && (
            <button
              type="button"
              onClick={requestPermission}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-primary-cyan/30 bg-primary-cyan/12 px-3 font-mono text-xs font-semibold text-primary-cyan transition-colors hover:bg-primary-cyan/20"
            >
              <BellRinging size={14} weight="bold" />
              <span>
                {permissionStatus === "ios_install_required"
                  ? "Setup iOS Push Alerts"
                  : "Enable Background Push"}
              </span>
            </button>
          )}
          {permissionStatus === "granted" && (
            <span className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 font-mono text-[11px] font-semibold text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Background Push Active
            </span>
          )}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 font-mono text-xs font-semibold text-main transition-colors hover:border-white/[0.16]"
            >
              <Checks size={14} className="text-primary-cyan" />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* LEFT 5 COLUMNS: BROADCAST COMPOSER */}
        <div className="lg:sticky lg:top-6 lg:col-span-5">
          <form
            onSubmit={handleBroadcast}
            className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5"
          >
            <div className="border-b border-white/[0.06] pb-3">
              <h2 className="text-sm font-semibold tracking-tight text-main">
                Broadcast Staff Update
              </h2>
              <p className="text-xs text-sub">
                Delivered immediately via WebSocket to active operators
              </p>
            </div>

            {/* Priority Selector */}
            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-sub">
                Priority Level
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  {
                    id: "normal",
                    label: "Normal",
                    sub: "Drawer",
                    activeClass:
                      "border-primary-cyan/40 bg-primary-cyan/12 text-primary-cyan",
                  },
                  {
                    id: "important",
                    label: "Important",
                    sub: "Modal",
                    activeClass:
                      "border-amber-400/40 bg-amber-400/12 text-amber-300",
                  },
                  {
                    id: "critical",
                    label: "Critical",
                    sub: "Urgent",
                    activeClass:
                      "border-rose-500/40 bg-rose-500/12 text-rose-400",
                  },
                ].map((p) => {
                  const active = priority === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePrioritySelect(p.id)}
                      className={`cursor-pointer rounded-xl border p-2.5 text-left transition-all ${
                        active
                          ? p.activeClass
                          : "border-white/[0.07] bg-[#070910] text-sub hover:text-main"
                      }`}
                    >
                      <p className="text-xs font-semibold">{p.label}</p>
                      <p className="mt-0.5 font-mono text-[10px] opacity-75">
                        {p.sub}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Popup Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#070910] p-3">
              <div className="pr-2">
                <p className="text-xs font-medium text-main">
                  Require Modal Acknowledgment
                </p>
                <p className="mt-0.5 text-[11px] text-sub">
                  Displays a blocking dialog on operator screens
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isModalPopup}
                onClick={() => setIsModalPopup((v) => !v)}
                className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                  isModalPopup
                    ? "border-emerald-400/50 bg-emerald-400"
                    : "border-white/[0.12] bg-[#0b0e17]"
                }`}
              >
                <motion.span
                  animate={{ x: isModalPopup ? 20 : 3 }}
                  transition={{ type: "spring", stiffness: 500, damping: 32 }}
                  className={`inline-block size-3.5 rounded-full ${
                    isModalPopup ? "bg-[#05070E]" : "bg-sub"
                  }`}
                />
              </button>
            </div>

            {/* Title */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-main">
                Subject
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., GTA 6 Launch Pass Verification Policy"
                className="h-9.5 w-full rounded-xl border border-white/[0.08] bg-[#070910] px-3 text-xs text-main placeholder:text-sub/50 focus:border-white/[0.2] focus:outline-none"
              />
            </div>

            {/* Message */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-main">
                Message
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write instructions for floor operators..."
                className="w-full resize-none rounded-xl border border-white/[0.08] bg-[#070910] p-3 text-xs text-main placeholder:text-sub/50 focus:border-white/[0.2] focus:outline-none"
              />
            </div>

            {/* Optional Deep Link */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-main">
                Target Page Link{" "}
                <span className="font-normal text-sub">(optional)</span>
              </label>
              <select
                value={actionUrl}
                onChange={(e) => setActionUrl(e.target.value)}
                className="h-9.5 w-full cursor-pointer rounded-xl border border-white/[0.08] bg-[#070910] px-3 text-xs text-main focus:border-white/[0.2] focus:outline-none"
              >
                {QUICK_LINKS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] disabled:opacity-50"
            >
              <PaperPlaneTilt size={14} weight="bold" />
              {submitting ? "Sending..." : "Send Broadcast"}
            </button>
          </form>
        </div>

        {/* RIGHT 7 COLUMNS: LIVE NOTIFICATIONS & AUDIT FEED */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* iOS Segmented Filter Tabs */}
            <div className="inline-flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#090c14] p-1">
              {FILTER_TABS.map((t) => {
                const active = filterTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilterTab(t.id)}
                    className={`relative cursor-pointer rounded-lg px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      active ? "text-main" : "text-sub hover:text-main"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="notifTabSegment"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-lg border border-white/[0.1] bg-white/[0.08]"
                      />
                    )}
                    <span className="relative z-10">{t.label}</span>
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-[11px] text-sub">
              {filteredList.length} records
            </span>
          </div>

          {filteredList.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17] p-12 text-center">
              <h3 className="text-sm font-semibold text-main">
                No notifications in this view
              </h3>
              <p className="mt-0.5 text-xs text-sub">
                Broadcast a staff update or wait for incoming booking events.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              {filteredList.map((item) => {
                const isBooking = String(item.type || "").startsWith("booking");
                const isCritical = item.priority === "critical";
                const isImportant =
                  item.isModalPopup || item.priority === "important";

                return (
                  <div
                    key={item._id}
                    className={`p-4 transition-colors hover:bg-white/[0.015] ${
                      !item.isRead ? "bg-white/[0.02]" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                          <span
                            className={`size-1.5 rounded-full ${
                              isCritical
                                ? "bg-rose-400"
                                : isBooking
                                ? "bg-amber-400"
                                : "bg-primary-cyan"
                            }`}
                          />
                          {isImportant && (
                            <span className="rounded bg-white/[0.06] px-1.5 py-0.2 font-semibold text-main">
                              Modal
                            </span>
                          )}
                          {item.metadata?.orderId && (
                            <span className="font-bold text-amber-300">
                              {item.metadata.orderId}
                            </span>
                          )}
                          <span className="text-sub">
                            {new Date(item.createdAt).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <h3 className="text-xs font-semibold text-main sm:text-sm">
                          {item.title}
                        </h3>
                        <p className="whitespace-pre-line text-xs leading-relaxed text-sub">
                          {item.message}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-1.5 font-mono text-[10px] text-sub">
                          <span>By {item.createdByName || "System"}</span>
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <Eye size={12} /> {item.readCount || 0} read
                          </span>
                          {item.type === "announcement" && (
                            <span className="inline-flex items-center gap-1 text-primary-cyan">
                              <CheckCircle size={12} />{" "}
                              {item.acknowledgedCount || 0} ack
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.actionUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!item.isRead) markAsRead(item._id);
                              navigate(item.actionUrl);
                            }}
                            className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.08] bg-[#070910] px-2.5 font-mono text-[11px] font-medium text-main transition-colors hover:border-white/[0.18]"
                          >
                            <span>Open</span>
                            <ArrowUpRight size={11} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteNotification(item._id)}
                          title="Delete notification"
                          className="grid size-7.5 cursor-pointer place-items-center rounded-lg text-sub transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
