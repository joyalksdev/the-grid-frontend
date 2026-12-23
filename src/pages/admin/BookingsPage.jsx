// src/pages/admin/BookingsPage.jsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Calendar,
  Clock,
  Phone,
  User,
  Plus,
  CheckCircle,
  XCircle,
  Trash,
  BookmarkSimple,
  ListBullets,
  SquaresFour,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  ClockCounterClockwise,
  ArrowUUpLeft,
  DotsThreeVertical,
  WhatsappLogo,
  Copy,
  ArrowSquareOut,
  CurrencyInr,
  Receipt,
  ArrowsClockwise,
  ArrowsLeftRight,
  Check,
  LockKeyOpen,
  MagnifyingGlass,
  DesktopTower,
  PencilSimple,
  Play,
  X,
} from "@phosphor-icons/react";
import { bookingService } from "../../services/bookingService";
import { screenService } from "../../services/screenService";
import { useSocket } from "../../context/SocketContext";
import { notify } from "../../utils/toastController";
import { formatINR } from "../../utils/format";
import {
  getTodayISTDateStr,
  getTomorrowISTDateStr,
  isBookingExpired,
} from "../../utils/bookingSlots";
import Loader from "../../components/ui/Loader";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Dropdown from "../../components/ui/Dropdown";
import Select from "../../components/ui/Select";
import RefundModal from "../../components/bookings/RefundModal";
import ExtendBookingModal from "../../components/bookings/ExtendBookingModal";
import ReassignScreenModal from "../../components/bookings/ReassignScreenModal";
import EditBookingModal from "../../components/bookings/EditBookingModal";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";
const VIEW_MODE_STORAGE_KEY = "grid_bookings_view_mode";

const TABS = [
  { id: "active", label: "Active" },
  { id: "pending_whatsapp", label: "Pending" },
  { id: "history", label: "History" },
];

const todayISO = () => getTodayISTDateStr();

function format12HourTime(timeStr) {
  if (!timeStr) return "";
  if (/am|pm/i.test(timeStr)) return timeStr;
  const parts = timeStr.split(":");
  if (parts.length < 2) return timeStr;
  let hour = parseInt(parts[0], 10);
  const minute = parts[1];
  if (isNaN(hour)) return timeStr;
  const ampm = hour >= 12 ? "PM" : "AM";
  hour = hour % 12;
  hour = hour ? hour : 12;
  return `${String(hour).padStart(2, "0")}:${minute} ${ampm}`;
}

function isGta6Booking(b) {
  return (
    b.mode === "GTA 6" ||
    b.mode === "GTA6_Launch" ||
    b.mode === "GTA6" ||
    Boolean(b.orderId) ||
    (Array.isArray(b.selectedGames) &&
      b.selectedGames.some((g) => /gta\s*(vi|6)|grand theft auto/i.test(g)))
  );
}

function formatBookingDateLabel(dateStr) {
  if (!dateStr) return "";
  if (dateStr === getTodayISTDateStr()) return "Today";
  if (dateStr === getTomorrowISTDateStr()) return "Tomorrow";
  const parsed = new Date(`${dateStr}T00:00:00+05:30`);
  if (isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

function formatBookingMode(mode) {
  if (mode === "GTA6_Launch" || mode === "GTA6" || mode === "GTA 6") return "GTA 6";
  return mode || "Single";
}

// History View Sub-Component (includes Completed, Refunded & Cancelled with clean inline filter pills)
function HistoryView({ bookings, onUndo, onOpenRefund }) {
  const [historyFilter, setHistoryFilter] = useState("all");

  const allHistory = useMemo(() => {
    return bookings.filter(
      (b) =>
        b.status === "completed" ||
        b.status === "cancelled" ||
        b.status === "refunded"
    );
  }, [bookings]);

  const completedList = useMemo(() => {
    if (historyFilter === "all") return allHistory;
    return allHistory.filter((b) => b.status === historyFilter);
  }, [allHistory, historyFilter]);

  if (allHistory.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17]/50 p-12 text-center">
        <ClockCounterClockwise size={28} className="mb-2 text-sub" />
        <h3 className="text-sm font-bold text-main">No history records yet</h3>
        <p className="mt-0.5 text-xs text-sub">Completed, cancelled, or refunded sessions will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-[#070910] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-main">
              History &amp; Refunds
            </span>
            <span className="font-mono text-[10px] text-sub">
              {completedList.length} records
            </span>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-[#0b0e17] p-0.5">
            {[
              { id: "all", label: "All" },
              { id: "completed", label: "Completed" },
              { id: "refunded", label: "Refunded" },
              { id: "cancelled", label: "Cancelled" },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setHistoryFilter(chip.id)}
                className={`cursor-pointer rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                  historyFilter === chip.id
                    ? "bg-white/[0.1] text-main"
                    : "text-sub hover:text-main"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {completedList.map((item) => {
            const isRefunded = item.status === "refunded";
            const isCancelled = item.status === "cancelled";

            return (
              <div
                key={item._id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-app-bg/30 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-main">{item.customerName}</span>
                    <span
                      className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-md border ${
                        isRefunded
                          ? "border-amber-400/30 bg-amber-400/10 text-amber-400"
                          : isCancelled
                          ? "border-rose-400/30 bg-rose-400/10 text-rose-400"
                          : "border-emerald-400/30 bg-emerald-400/10 text-emerald-400"
                      }`}
                    >
                      {item.status}
                    </span>
                    {item.orderId && (
                      <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/30">
                        {item.orderId}
                      </span>
                    )}
                    {item.bookingCode && (
                      <span className="text-[10px] font-mono text-sub">{item.bookingCode}</span>
                    )}
                  </div>
                  <p className="text-xs text-sub font-mono">
                    {item.station || item.screen?.name || "Station"} • {item.date} at{" "}
                    {format12HourTime(item.startTime)} ({item.duration}m, {formatBookingMode(item.mode)})
                  </p>
                  {isRefunded && item.refundDetails?.refundAmount !== undefined && (
                    <p className="text-[11px] text-amber-400 font-mono">
                      Refunded: {formatINR(item.refundDetails.refundAmount)} • Ref:{" "}
                      {item.refundDetails.refundTransactionRef || "N/A"} • Reason:{" "}
                      {item.refundDetails.refundReason || "Admin processed"}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold text-available">
                    {formatINR(item.totalAmount !== undefined ? item.totalAmount : item.estimatedCost || 0)}
                  </span>

                  {!isRefunded && (
                    <button
                      type="button"
                      onClick={() => onOpenRefund(item)}
                      className="flex items-center gap-1 text-xs text-amber-400 hover:underline bg-amber-400/10 border border-amber-400/20 px-2 py-1 rounded-lg cursor-pointer"
                    >
                      <CurrencyInr size={13} /> Refund
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onUndo(item._id, "confirmed")}
                    className="flex items-center gap-1 text-xs text-primary-cyan hover:underline bg-primary-cyan/10 border border-primary-cyan/20 px-2.5 py-1 rounded-lg cursor-pointer"
                    title="Revert status back to confirmed"
                  >
                    <ArrowUUpLeft size={13} /> Undo
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function BookingsPage({ isStaff = false }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { socket } = useSocket() || {};

  const [bookings, setBookings] = useState([]);
  const [screens, setScreens] = useState([]);
  const [allBookingsForMonth, setAllBookingsForMonth] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkingInId, setCheckingInId] = useState(null);
  const [loggingPlayedId, setLoggingPlayedId] = useState(null);
  const [bookingToEdit, setBookingToEdit] = useState(null);
  const [bookingToReassign, setBookingToReassign] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const highlightId = searchParams.get("highlight") || "";

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Persisted View Mode: "column" | "list" | "calendar"
  const [viewMode, setViewModeState] = useState(() => {
    const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (saved === "list" || saved === "column" || saved === "calendar") {
      return saved;
    }
    return "column";
  });

  const handleSetViewMode = (mode) => {
    setViewModeState(mode);
    localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
  };

  const [activeTab, setActiveTab] = useState(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      return tabParam;
    }
    return "active";
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [stationFilter, setStationFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  const [calendarDate, setCalendarDate] = useState(new Date());

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [bookingToDelete, setBookingToDelete] = useState(null);

  // Refund Modal State
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [bookingToRefund, setBookingToRefund] = useState(null);

  // Extend Booking Modal State
  const [extendModalOpen, setExtendModalOpen] = useState(false);
  const [bookingToExtend, setBookingToExtend] = useState(null);

  const openExtendModal = (booking) => {
    setBookingToExtend(booking);
    setExtendModalOpen(true);
  };

  // Sync URL query params when navigated from NotificationDrawer (without locking date filter)
  useEffect(() => {
    if (searchParams.has("date")) {
      searchParams.delete("date");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const fetchBookings = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await bookingService.getBookings({});
      const list = Array.isArray(data) ? data : [];
      setBookings(list);
      setAllBookingsForMonth(list);
    } catch {
      if (!silent) notify.error("Failed to load lounge bookings");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      bookingService.getBookings({}),
      screenService.getScreens().catch(() => []),
    ])
      .then(([data, scrData]) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setBookings(list);
        setAllBookingsForMonth(list);
        setScreens(Array.isArray(scrData) ? scrData : []);
      })
      .catch(() => {
        if (active) notify.error("Failed to load lounge bookings");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Real-Time Socket Updates
  useEffect(() => {
    if (!socket) return;
    const handleCreated = (newBooking) => {
      if (newBooking && newBooking._id) {
        setBookings((prev) => {
          const exists = prev.some((b) => String(b._id) === String(newBooking._id));
          return exists
            ? prev.map((b) => (String(b._id) === String(newBooking._id) ? newBooking : b))
            : [newBooking, ...prev];
        });
      }
      fetchBookings(true);
    };
    const handleUpdated = (updatedBooking) => {
      if (updatedBooking && updatedBooking._id) {
        setBookings((prev) =>
          prev.map((b) => (String(b._id) === String(updatedBooking._id) ? updatedBooking : b))
        );
      }
      fetchBookings(true);
    };
    const handleDeleted = () => {
      fetchBookings(true);
    };
    const handleScreenUpdated = (updatedScreen) => {
      if (!updatedScreen) return;
      setScreens((prev) =>
        prev.map((s) =>
          String(s._id || s.screenId) === String(updatedScreen._id || updatedScreen.screenId)
            ? updatedScreen
            : s
        )
      );
    };
    socket.on("booking_created", handleCreated);
    socket.on("booking_updated", handleUpdated);
    socket.on("booking_deleted", handleDeleted);
    socket.on("screen_updated", handleScreenUpdated);
    return () => {
      socket.off("booking_created", handleCreated);
      socket.off("booking_updated", handleUpdated);
      socket.off("booking_deleted", handleDeleted);
      socket.off("screen_updated", handleScreenUpdated);
    };
  }, [socket, fetchBookings]);

  const handleCheckInAndStart = async (booking) => {
    if (!booking?._id || checkingInId) return;
    setCheckingInId(booking._id);
    try {
      const res = await bookingService.checkInBooking(booking._id);
      notify.success(
        res?.message || `Started ${booking.customerName}'s session on ${booking.station}`
      );
      fetchBookings(true);
    } catch (error) {
      const code = error?.response?.data?.code;
      const msg = error?.response?.data?.error || "Could not start station session";
      notify.error(msg);
      if (code === "SCREEN_OCCUPIED") {
        setBookingToReassign(booking);
      }
    } finally {
      setCheckingInId(null);
    }
  };

  const handleReleaseSlot = async (booking) => {
    try {
      const res = await bookingService.releaseBookingSlot(
        booking._id,
        "Released by staff from Bookings"
      );
      notify.success(res?.message || "Slot released");
      fetchBookings(true);
    } catch (error) {
      notify.error(error?.response?.data?.error || "Failed to release slot");
    }
  };

  const handleMarkPlayed = async (booking) => {
    if (!booking?._id || loggingPlayedId) return;
    setLoggingPlayedId(booking._id);
    try {
      const res = await bookingService.markBookingPlayed(booking._id);
      notify.success(
        res?.message || `Logged ${booking.customerName}'s session to Activity Logs`
      );
      fetchBookings(true);
    } catch (error) {
      notify.error(
        error?.response?.data?.error || "Failed to log booking as played"
      );
    } finally {
      setLoggingPlayedId(null);
    }
  };

  const stationsPath = isStaff ? "/" : "/screens";

  const handleStatusChange = async (id, newStatus) => {
    try {
      await bookingService.updateBookingStatus(id, newStatus);
      notify.success(`Status updated to ${newStatus.replace("_", " ")}`);
      fetchBookings(true);
    } catch {
      notify.error("Failed to update status");
    }
  };

  const handleResendTicket = async (id, phone) => {
    try {
      await bookingService.resendTicket(id);
      notify.success(`Fast2SMS WhatsApp ticket re-sent to ${phone || "customer"}!`);
    } catch (error) {
      notify.error(error.response?.data?.error || "Failed to resend WhatsApp pass");
    }
  };

  const handleCopyTicketUrl = (token) => {
    if (!token) {
      notify.error("No ticket token found for this booking");
      return;
    }
    const url = `https://thegridgaming.fun/ticket/${token}`;
    navigator.clipboard.writeText(url).then(
      () => notify.success("Ticket link copied to clipboard!"),
      () => notify.error("Failed to copy link")
    );
  };

  const handleDeleteConfirm = async () => {
    if (isStaff) {
      notify.error("Staff members do not have permission to delete records.");
      setDeleteModalOpen(false);
      return;
    }
    if (!bookingToDelete) return;
    try {
      await bookingService.deleteBooking(bookingToDelete);
      notify.success("Booking removed");
      fetchBookings(true);
    } catch {
      notify.error("Failed to delete booking");
    } finally {
      setBookingToDelete(null);
      setDeleteModalOpen(false);
    }
  };

  const handleApprovePending = async (id, phone) => {
    try {
      await bookingService.approveBooking(id);
      notify.success(`Booking approved! Fast2SMS WhatsApp ticket sent to ${phone || "player"}.`);
      fetchBookings(true);
    } catch (error) {
      notify.error(error.response?.data?.error || "Failed to approve booking");
    }
  };

  const openRefundModal = (booking) => {
    setBookingToRefund(booking);
    setRefundModalOpen(true);
  };

  // KPI summary metrics
  const kpiStats = useMemo(() => {
    const total = bookings.length;
    const activeCount = bookings.filter(
      (b) => b.status === "confirmed" || b.status === "checked_in"
    ).length;
    const pendingCount = bookings.filter((b) => b.status === "pending").length;
    const confirmedRevenue = bookings
      .filter((b) => b.status === "confirmed" || b.status === "checked_in" || b.status === "completed")
      .reduce((sum, b) => sum + (b.totalAmount !== undefined ? Number(b.totalAmount) : Number(b.estimatedCost || 0)), 0);

    return { total, activeCount, pendingCount, confirmedRevenue };
  }, [bookings]);

  // Unique station names for filter dropdown
  const stationOptions = useMemo(() => {
    const set = new Set(["Screen 1", "Screen 2", "Screen 3"]);
    bookings.forEach((b) => {
      const name = b.station || b.screen?.name;
      if (name) set.add(name);
    });
    return ["ALL", ...Array.from(set)];
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    let list = bookings;

    // 1. Tab filter (3 crisp tabs: Active, Pending, History)
    if (activeTab === "pending_whatsapp") {
      list = list.filter((b) => b.status === "pending");
    } else if (activeTab === "history") {
      list = list.filter(
        (b) =>
          b.status === "completed" ||
          b.status === "cancelled" ||
          b.status === "refunded"
      );
    } else {
      list = list.filter((b) => b.status === "confirmed" || b.status === "checked_in");
    }

    // 2. Station filter
    if (stationFilter !== "ALL") {
      list = list.filter(
        (b) => (b.station || b.screen?.name || "").toLowerCase() === stationFilter.toLowerCase()
      );
    }

    // 3. Optional Date filter (Note: when on Pending WhatsApp tab, only filter by date if explicitly set)
    if (dateFilter) {
      list = list.filter((b) => b.date === dateFilter);
    }

    // 4. Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (b) =>
          (b.customerName || "").toLowerCase().includes(q) ||
          (b.phoneNumber || "").toLowerCase().includes(q) ||
          (b.orderId || "").toLowerCase().includes(q) ||
          (b.bookingCode || "").toLowerCase().includes(q) ||
          (b.utr || "").toLowerCase().includes(q)
      );
    }

    return list;
  }, [bookings, activeTab, stationFilter, dateFilter, searchQuery]);

  // Split Active bookings into Live/Upcoming vs Expired/Past Slots (so expired tickets NEVER show "Start Session")
  const { upcomingActiveList, expiredActiveList } = useMemo(() => {
    if (activeTab !== "active") {
      return { upcomingActiveList: filteredBookings, expiredActiveList: [] };
    }
    const upcoming = [];
    const expired = [];
    filteredBookings.forEach((b) => {
      if (isBookingExpired(b, nowMs)) expired.push(b);
      else upcoming.push(b);
    });
    return { upcomingActiveList: upcoming, expiredActiveList: expired };
  }, [filteredBookings, activeTab, nowMs]);

  const buildMenuItems = (b) => {
    const isPending = b.status === "pending";
    const isConfirmed = b.status === "confirmed";
    const isExpired = isBookingExpired(b);
    const isCheckedIn = b.status === "checked_in";
    const isRefunded = b.status === "refunded";

    return [
      ...(isPending
        ? [
            {
              label: "Approve & Mark Paid",
              icon: <CheckCircle size={15} className="text-emerald-400" />,
              onClick: () => handleApprovePending(b._id, b.phoneNumber),
            },
            {
              label: "Chat with Customer",
              icon: <WhatsappLogo size={15} className="text-emerald-400" />,
              onClick: () => {
                if (b.phoneNumber) {
                  window.open(`https://wa.me/91${b.phoneNumber}`, "_blank");
                }
              },
            },
          ]
        : [
            {
              label: "Resend WhatsApp Pass",
              icon: <WhatsappLogo size={15} className="text-emerald-400" />,
              onClick: () => handleResendTicket(b._id, b.phoneNumber),
            },
            {
              label: "Copy Pass Link",
              icon: <Copy size={15} className="text-primary-cyan" />,
              onClick: () => handleCopyTicketUrl(b.ticketToken),
            },
            {
              label: "Open Public Pass",
              icon: <ArrowSquareOut size={15} className="text-sub" />,
              onClick: () => {
                if (b.ticketToken) {
                  window.open(`https://thegridgaming.fun/ticket/${b.ticketToken}`, "_blank");
                }
              },
            },
          ]),
      { type: "divider" },
      ...(isConfirmed || isPending
        ? [
            {
              label: "Edit / Reschedule",
              icon: <PencilSimple size={15} className="text-primary-cyan" />,
              onClick: () => setBookingToEdit(b),
            },
          ]
        : []),
      ...(isConfirmed || isCheckedIn
        ? [
            {
              label: "Extend Session (+Time)",
              icon: <Plus size={15} className="text-primary-cyan" />,
              onClick: () => openExtendModal(b),
            },
          ]
        : []),
      ...(isConfirmed && !isExpired
        ? [
            {
              label: "Check In & Start Session",
              icon: <Play size={15} weight="fill" className="text-emerald-400" />,
              onClick: () => handleCheckInAndStart(b),
            },
            {
              label: "Move to Another Screen",
              icon: <ArrowsLeftRight size={15} className="text-amber-300" />,
              onClick: () => setBookingToReassign(b),
            },
            {
              label: "Release Slot / No-Show",
              icon: <LockKeyOpen size={15} className="text-rose-400" />,
              onClick: () => handleReleaseSlot(b),
            },
          ]
        : []),
      ...(isConfirmed && isExpired
        ? [
            {
              label: "Mark Played & Log Revenue",
              icon: <CheckCircle size={15} className="text-available" />,
              onClick: () => handleMarkPlayed(b),
            },
            {
              label: "Mark No-Show (Cancel)",
              icon: <LockKeyOpen size={15} className="text-rose-400" />,
              onClick: () => handleReleaseSlot(b),
            },
          ]
        : []),
      ...(isCheckedIn
        ? [
            {
              label: "View Live Station",
              icon: <DesktopTower size={15} className="text-primary-cyan" />,
              onClick: () => navigate(stationsPath),
            },
            {
              label: "Mark Completed",
              icon: <Check size={15} className="text-indigo-400" />,
              onClick: () => handleStatusChange(b._id, "completed"),
            },
          ]
        : []),
      ...(!isConfirmed && !isRefunded && !isPending
        ? [
            {
              label: "Undo to Confirmed",
              icon: <ArrowUUpLeft size={15} className="text-primary-cyan" />,
              onClick: () => handleStatusChange(b._id, "confirmed"),
            },
          ]
        : []),
      ...(!isRefunded && !isPending
        ? [
            {
              label: "Process Refund",
              icon: <CurrencyInr size={15} className="text-amber-400" />,
              onClick: () => openRefundModal(b),
            },
          ]
        : []),
      ...(isConfirmed || isPending
        ? [
            {
              label: "Cancel Booking",
              icon: <XCircle size={15} className="text-rose-400" />,
              onClick: () => handleStatusChange(b._id, "cancelled"),
            },
          ]
        : []),
      ...(!isStaff
        ? [
            { type: "divider" },
            {
              label: "Delete Booking",
              icon: <Trash size={15} className="text-rose-400" />,
              danger: true,
              onClick: () => {
                setBookingToDelete(b._id);
                setDeleteModalOpen(true);
              },
            },
          ]
        : []),
    ];
  };

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  const calendarDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ day: null, dateStr: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const monthStr = String(month + 1).padStart(2, "0");
      const dayStr = String(d).padStart(2, "0");
      days.push({ day: d, dateStr: `${year}-${monthStr}-${dayStr}` });
    }
    return days;
  }, [year, month, firstDayIndex, daysInMonth]);

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Top Header & Layout Switcher */}
      <div className="flex flex-col justify-between gap-3.5 border-b border-white/[0.07] pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Bookings
            </h1>
            <span className="rounded-full border border-white/[0.08] bg-[#0b0e17] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-sub">
              {kpiStats.total}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Reservations, pending WhatsApp locks, check-ins, and refunds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {/* iOS Segmented View Mode Switcher */}
          <div
            className="flex items-center rounded-xl border border-white/[0.08] bg-[#090c14] p-1"
            role="group"
            aria-label="Booking Layout Mode"
          >
            {[
              { id: "column", label: "Cards", icon: SquaresFour },
              { id: "list", label: "Table", icon: ListBullets },
              { id: "calendar", label: "Calendar", icon: CalendarBlank },
            ].map(({ id, label, icon: Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSetViewMode(id)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    active
                      ? "border border-white/[0.1] bg-white/[0.08] text-main shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]"
                      : "text-sub hover:text-main"
                  }`}
                >
                  <Icon
                    size={13}
                    weight={active ? "fill" : "regular"}
                    className={active ? "text-primary-cyan" : ""}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => fetchBookings(false)}
            title="Refresh Bookings"
            className={`grid size-8.5 cursor-pointer place-items-center rounded-xl border border-white/[0.08] bg-[#0b0e17] text-sub transition-all hover:border-white/[0.16] hover:text-main active:scale-95 ${FOCUS}`}
          >
            <ArrowsClockwise
              size={15}
              className={loading ? "animate-spin text-primary-cyan" : ""}
            />
          </button>

          <button
            type="button"
            onClick={() => navigate("/booking/new")}
            className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] ${FOCUS}`}
          >
            <Plus size={14} weight="bold" /> New Booking
          </button>
        </div>
      </div>

      {/* Vercel 1px Hairline KPI Summary Ledger */}
      <section
        aria-label="Booking metrics"
        className="grid grid-cols-2 divide-x divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:grid-cols-4 lg:divide-y-0"
      >
        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Total Records
          </span>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-main">
            {kpiStats.total}
          </p>
        </div>

        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Active &amp; Confirmed
          </span>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-available">
            {kpiStats.activeCount}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("pending_whatsapp")}
          className={`cursor-pointer p-4 text-left transition-colors ${
            kpiStats.pendingCount > 0
              ? "bg-amber-400/[0.05] hover:bg-amber-400/[0.08]"
              : "hover:bg-white/[0.02]"
          }`}
        >
          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-300">
            Pending WhatsApp
            {kpiStats.pendingCount > 0 && (
              <span className="size-1.5 rounded-full bg-amber-400 animate-ping" />
            )}
          </span>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-300">
            {kpiStats.pendingCount}
          </p>
        </button>

        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Confirmed Revenue
          </span>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-400">
            {formatINR(kpiStats.confirmedRevenue)}
          </p>
        </div>
      </section>

      {/* Filter Tabs + Search & Station/Date Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-3 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] xl:flex-row xl:items-center">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.07] bg-[#070910] p-1 no-scrollbar">
          {TABS.map((tab) => {
            const count =
              tab.id === "active"
                ? bookings.filter(
                    (b) => b.status === "confirmed" || b.status === "checked_in"
                  ).length
                : tab.id === "pending_whatsapp"
                ? bookings.filter((b) => b.status === "pending").length
                : bookings.filter(
                    (b) =>
                      b.status === "completed" ||
                      b.status === "cancelled" ||
                      b.status === "refunded"
                  ).length;

            const isPendingTab = tab.id === "pending_whatsapp";
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (searchParams.has("tab")) {
                    searchParams.delete("tab");
                    setSearchParams(searchParams, { replace: true });
                  }
                }}
                className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 font-mono text-[11px] font-semibold transition-all ${
                  active
                    ? isPendingTab
                      ? "bg-amber-400/20 text-amber-300 font-bold"
                      : "border border-white/[0.1] bg-white/[0.08] text-main font-bold"
                    : "text-sub hover:text-main"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                    isPendingTab && count > 0
                      ? "bg-amber-400 text-[#05070E] font-bold"
                      : "bg-white/[0.06] text-sub"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-64">
            <MagnifyingGlass
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sub"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone, #GRID..."
              className="h-9 w-full rounded-xl border border-border-divider bg-app-bg pl-8 pr-7 text-xs text-main placeholder:text-sub/60 focus:border-primary-cyan focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sub hover:text-main cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Station Filter */}
          <div className="w-36">
            <Select
              size="sm"
              ariaLabel="Filter by station"
              value={stationFilter}
              onChange={(val) => setStationFilter(val)}
              icon={<DesktopTower size={13} className="text-primary-cyan" />}
              options={stationOptions.map((st) => ({
                value: st,
                label: st === "ALL" ? "All Screens" : st,
              }))}
            />
          </div>

          {/* Quick IST Date Pills + Picker */}
          <div className="flex items-center gap-1 rounded-xl border border-border-divider bg-app-bg p-1 h-9">
            {[
              { label: "Today", value: getTodayISTDateStr() },
              { label: "Tomorrow", value: getTomorrowISTDateStr() },
              { label: "All", value: "" },
            ].map((pill) => {
              const active = dateFilter === pill.value;
              return (
                <button
                  key={pill.label}
                  type="button"
                  onClick={() => setDateFilter(pill.value)}
                  className={`h-7 cursor-pointer rounded-lg px-2.5 font-mono text-[10px] font-semibold transition-colors ${
                    active
                      ? "bg-primary-cyan/20 text-primary-cyan"
                      : "text-sub hover:text-main"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-border-divider bg-app-bg px-2.5 h-9">
            <Calendar size={13} className="text-primary-cyan shrink-0" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="bg-transparent text-xs font-mono text-main focus:outline-none cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === "history" ? (
        <HistoryView
          bookings={bookings}
          onUndo={handleStatusChange}
          onOpenRefund={openRefundModal}
        />
      ) : viewMode === "calendar" ? (
        /* Month Calendar View */
        <div className="bg-card-panel border border-border-divider rounded-2xl p-4 sm:p-6 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-border-divider mb-4">
            <h2 className="text-base font-bold text-main">
              {monthNames[month]} {year} <span className="text-xs font-normal text-sub ml-2">(IST)</span>
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(year, month - 1, 1))}
                className="p-1.5 rounded-xl border border-border-divider bg-app-bg text-main hover:border-primary-cyan cursor-pointer"
              >
                <CaretLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date())}
                className="px-2.5 py-1 rounded-xl border border-border-divider bg-app-bg text-xs font-semibold text-main cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(year, month + 1, 1))}
                className="p-1.5 rounded-xl border border-border-divider bg-app-bg text-main hover:border-primary-cyan cursor-pointer"
              >
                <CaretRight size={14} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider text-sub pb-2">
            <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((item, idx) => {
              if (!item.day) return <div key={`e-${idx}`} className="h-24 rounded-xl bg-app-bg/20 opacity-30" />;

              const dayBookings = allBookingsForMonth.filter((b) => b.date === item.dateStr);
              const isToday = item.dateStr === todayISO();

              return (
                <div
                  key={`d-${item.dateStr}`}
                  onClick={() => {
                    setDateFilter(item.dateStr);
                    handleSetViewMode("column");
                    setActiveTab("active");
                  }}
                  className={`flex flex-col h-24 rounded-xl border p-2 cursor-pointer transition-all overflow-hidden ${
                    isToday
                      ? "border-primary-cyan bg-primary-cyan/10"
                      : "border-border-divider bg-app-bg hover:border-primary-cyan/40"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-bold ${isToday ? "text-primary-cyan" : "text-main"}`}>
                      {item.day}
                    </span>
                    {dayBookings.length > 0 && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-primary-cyan/20 text-primary-cyan">
                        {dayBookings.length}
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5 overflow-y-auto no-scrollbar">
                    {dayBookings.slice(0, 2).map((b) => (
                      <div
                        key={b._id}
                        className="text-[9px] truncate bg-card-panel px-1 py-0.5 rounded border border-border-divider/60 text-main font-semibold"
                      >
                        {b.customerName}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : loading ? (
        viewMode === "column" ? (
          <Loader variant="skeleton-card" lines={6} text="Loading reservations..." />
        ) : (
          <Loader variant="skeleton-table" lines={5} text="Loading reservations..." />
        )
      ) : filteredBookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-border-divider bg-card-panel/30 space-y-3">
          <BookmarkSimple size={28} className="text-sub" />
          <div>
            <h3 className="text-sm font-bold text-main">No reservations found</h3>
            <p className="text-xs text-sub mt-0.5">
              {searchQuery || dateFilter || stationFilter !== "ALL"
                ? "Try clearing your search or date filter."
                : "No bookings match this tab."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(searchQuery || dateFilter || stationFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setDateFilter("");
                  setStationFilter("ALL");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-border-divider bg-app-bg text-xs font-semibold text-main hover:border-primary-cyan cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/booking/new")}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary-cyan/15 border border-primary-cyan/30 text-primary-cyan hover:bg-primary-cyan/25 text-xs font-semibold cursor-pointer"
            >
              <Plus size={13} weight="bold" /> New Reservation
            </button>
          </div>
        </div>
      ) : viewMode === "list" ? (
        /* COMPACT LIST / TABLE MODE */
        <div className="bg-card-panel border border-border-divider rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-divider bg-app-bg/60 text-[10px] font-mono font-bold uppercase tracking-wider text-sub">
                  <th className="py-3 px-4">Order / Station</th>
                  <th className="py-3 px-4">Player &amp; WhatsApp</th>
                  <th className="py-3 px-4">Date &amp; Slot</th>
                  <th className="py-3 px-4">Mode &amp; Duration</th>
                  <th className="py-3 px-4">Amount &amp; UTR</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-divider/60 text-xs">
                {filteredBookings.map((b) => {
                  const isPending = b.status === "pending";
                  const isConfirmed = b.status === "confirmed";
                  const isExpired = isBookingExpired(b);
                  const isCheckedIn = b.status === "checked_in";
                  const isCompleted = b.status === "completed";
                  const isRefunded = b.status === "refunded";
                  const gta6 = isGta6Booking(b);
                  const finalCost =
                    b.totalAmount !== undefined ? b.totalAmount : b.estimatedCost || 0;
                  const menuItems = buildMenuItems(b);

                  return (
                    <tr
                      key={b._id}
                      className={`transition-colors ${
                        isPending
                          ? "bg-amber-500/[0.04] hover:bg-amber-500/[0.08]"
                          : "hover:bg-app-bg/40"
                      }`}
                    >
                      {/* Station & Order ID */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-primary-cyan uppercase tracking-wide">
                              {b.station || b.screen?.name || "Station"}
                            </span>
                            {gta6 && (
                              <span className="rounded bg-fuchsia-500/15 border border-fuchsia-500/30 px-1.5 py-0.2 font-mono text-[9px] font-bold uppercase text-fuchsia-300">
                                GTA VI
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {b.orderId && (
                              <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.2 rounded border border-amber-400/30">
                                {b.orderId}
                              </span>
                            )}
                            {b.bookingCode && (
                              <span className="text-[10px] font-mono text-sub">{b.bookingCode}</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Player & Phone */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-main flex items-center gap-1.5">
                          <User size={13} className="text-primary-cyan shrink-0" />
                          <span>{b.customerName}</span>
                        </div>
                        <div className="text-[11px] text-sub font-mono flex items-center gap-1 mt-0.5">
                          <Phone size={11} className="text-emerald-400" />
                          <span>{b.phoneNumber}</span>
                        </div>
                      </td>

                      {/* Date & Time Slot */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-main flex items-center gap-1">
                          <Clock size={12} className="text-primary-cyan" />
                          <span>{format12HourTime(b.startTime)}</span>
                        </div>
                        <div className="text-[11px] font-mono text-sub mt-0.5">{b.date}</div>
                      </td>

                      {/* Mode & Duration */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono text-main font-semibold">
                          {b.duration}m • {formatBookingMode(b.mode)}
                        </div>
                        {b.extensionDuration > 0 && (
                          <span className="text-[10px] font-mono text-primary-cyan">
                            +{b.extensionDuration}m extension
                          </span>
                        )}
                      </td>

                      {/* Amount & UTR */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-available">{formatINR(finalCost)}</div>
                        {b.utr && (
                          <div className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 mt-0.5">
                            <Receipt size={10} /> UTR: {b.utr}
                          </div>
                        )}
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg border ${
                            isPending
                              ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                              : isExpired
                              ? "border-amber-400/35 bg-amber-400/10 text-amber-300"
                              : isConfirmed
                              ? "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan"
                              : isCheckedIn
                              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-400"
                              : isCompleted
                              ? "border-indigo-400/30 bg-indigo-400/10 text-indigo-400"
                              : isRefunded
                              ? "border-amber-400/30 bg-amber-400/10 text-amber-400"
                              : "border-rose-400/30 bg-rose-400/10 text-rose-400"
                          }`}
                        >
                          {isPending
                            ? "Pending"
                            : isExpired
                            ? "Slot Ended"
                            : b.status.replace("_", " ")}
                        </span>
                      </td>

                      {/* Quick Actions - Single Clear Primary CTA + Edit + Overflow */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {isPending && (
                            <button
                              type="button"
                              onClick={() => handleApprovePending(b._id, b.phoneNumber)}
                              className="flex items-center gap-1 bg-available hover:brightness-110 text-[#05070E] text-xs px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer"
                            >
                              <CheckCircle size={13} weight="bold" /> Approve
                            </button>
                          )}

                          {isConfirmed && !isExpired && (
                            <button
                              type="button"
                              disabled={checkingInId === b._id}
                              onClick={() => handleCheckInAndStart(b)}
                              title={`Check in & start session for ${b.customerName} on ${b.station}`}
                              className="flex items-center gap-1 bg-white text-[#05070E] hover:bg-white/90 text-xs px-2.5 py-1 rounded-lg font-bold cursor-pointer disabled:opacity-50"
                            >
                              <Play size={11} weight="fill" />{" "}
                              {checkingInId === b._id ? "Starting..." : "Start Session"}
                            </button>
                          )}

                          {isConfirmed && isExpired && (
                            <button
                              type="button"
                              disabled={loggingPlayedId === b._id}
                              onClick={() => handleMarkPlayed(b)}
                              title="Log as played to record revenue into Activity Logs"
                              className="flex items-center gap-1 bg-available/15 border border-available/35 text-available hover:bg-available/25 text-xs px-2.5 py-1 rounded-lg font-bold cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle size={12} weight="bold" />{" "}
                              {loggingPlayedId === b._id ? "Logging..." : "Log Played"}
                            </button>
                          )}

                          {isCheckedIn && (
                            <button
                              type="button"
                              onClick={() => navigate(stationsPath)}
                              className="flex items-center gap-1.5 bg-primary-cyan/15 border border-primary-cyan/35 text-primary-cyan hover:bg-primary-cyan/25 text-xs px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                            >
                              <span className="size-1.5 rounded-full bg-primary-cyan animate-pulse" />
                              Live Station
                            </button>
                          )}

                          {(isConfirmed || isPending) && (
                            <button
                              type="button"
                              onClick={() => setBookingToEdit(b)}
                              className="p-1.5 rounded-lg border border-white/[0.09] bg-[#070910] text-sub hover:border-white/[0.22] hover:text-main transition-colors cursor-pointer"
                              title={isExpired ? "Reschedule to a future slot" : "Edit / Reschedule"}
                            >
                              <PencilSimple size={13} weight="bold" />
                            </button>
                          )}

                          <Dropdown
                            trigger={
                              <button
                                type="button"
                                className="p-1.5 rounded-lg text-sub hover:text-main hover:bg-app-bg transition-colors cursor-pointer"
                                title="More Options"
                              >
                                <DotsThreeVertical size={16} weight="bold" />
                              </button>
                            }
                            items={menuItems}
                            align="right"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* COLUMN / CARD GRID MODE - Crisp iOS / Vercel Hairline Cards (Active vs Past / Needs Action) */
        <div className="space-y-6">
          {upcomingActiveList.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {upcomingActiveList.map((b) => {
                const isPending = b.status === "pending";
                const isConfirmed = b.status === "confirmed";
                const isCheckedIn = b.status === "checked_in";
                const isCompleted = b.status === "completed";
                const isRefunded = b.status === "refunded";
                const gta6 = isGta6Booking(b);
                const finalCost =
                  b.totalAmount !== undefined ? b.totalAmount : b.estimatedCost || 0;
                const refCode = b.orderId || b.bookingCode || "";
                const menuItems = buildMenuItems(b);
                const isHighlighted = highlightId && String(b._id) === String(highlightId);

                const statusBadge = isPending
                  ? { label: "Pending", cls: "border-amber-400/35 bg-amber-400/10 text-amber-300" }
                  : isConfirmed
                  ? { label: "Confirmed", cls: "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan" }
                  : isCheckedIn
                  ? { label: "In Session", cls: "border-available/35 bg-available/10 text-available" }
                  : isCompleted
                  ? { label: "Completed", cls: "border-white/[0.12] bg-white/[0.05] text-sub" }
                  : isRefunded
                  ? { label: "Refunded", cls: "border-amber-400/30 bg-amber-400/10 text-amber-300" }
                  : { label: "Cancelled", cls: "border-occupied/35 bg-occupied/10 text-occupied" };

                return (
                  <article
                    key={b._id}
                    className={`relative flex flex-col justify-between rounded-2xl border bg-[#0b0e17] p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-colors duration-150 ${
                      isHighlighted
                        ? "border-primary-cyan ring-2 ring-primary-cyan/35"
                        : isPending
                        ? "border-amber-400/40"
                        : isCheckedIn
                        ? "border-available/30"
                        : gta6
                        ? "border-fuchsia-400/30 hover:border-fuchsia-400/50"
                        : "border-white/[0.08] hover:border-white/[0.16]"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-sub">
                              {b.station || b.screen?.name || "Station"}
                            </span>
                            {gta6 && (
                              <span className="rounded border border-fuchsia-400/35 bg-fuchsia-500/15 px-1.5 py-0.2 font-mono text-[9px] font-bold uppercase text-fuchsia-300">
                                GTA 6
                              </span>
                            )}
                          </div>
                          <p className="mt-1 font-mono text-xl font-bold tabular-nums tracking-tight text-main">
                            {format12HourTime(b.startTime)}
                          </p>
                          <p className="font-mono text-[10px] text-sub">
                            {formatBookingDateLabel(b.date)} · {b.duration}m{" "}
                            {formatBookingMode(b.mode)}
                            {b.extensionDuration ? ` (+${b.extensionDuration}m)` : ""}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${statusBadge.cls}`}
                          >
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                            {statusBadge.label}
                          </span>

                          <Dropdown
                            trigger={
                              <button
                                type="button"
                                className={`grid size-7 cursor-pointer place-items-center rounded-lg border border-white/[0.08] bg-[#070910] text-sub transition-colors hover:border-white/[0.2] hover:text-main ${FOCUS}`}
                                title="More options"
                              >
                                <DotsThreeVertical size={15} weight="bold" />
                              </button>
                            }
                            items={menuItems}
                            align="right"
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/[0.07] bg-[#070910] px-3 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-sm font-semibold text-main">
                            {b.customerName}
                          </h3>
                          <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-available">
                            {formatINR(finalCost)}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[11px] text-sub">
                          {b.phoneNumber ? (
                            <a
                              href={`tel:${b.phoneNumber}`}
                              className="inline-flex min-w-0 items-center gap-1 truncate transition-colors hover:text-main"
                            >
                              <Phone size={11} className="shrink-0 text-available/80" />
                              <span className="truncate">{b.phoneNumber}</span>
                            </a>
                          ) : (
                            <span />
                          )}
                          {refCode && (
                            <span className="shrink-0 text-[10px] text-sub/80">
                              {refCode}
                            </span>
                          )}
                        </div>

                        {b.utr && (
                          <p className="mt-1.5 truncate border-t border-white/[0.05] pt-1.5 font-mono text-[10px] text-available/85">
                            UTR · {b.utr}
                          </p>
                        )}
                      </div>

                      {isPending && (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3 py-1.5 font-mono text-[10px] text-amber-200">
                          <span>Awaiting WhatsApp payment</span>
                          {b.expiresAt && (
                            <span className="tabular-nums text-amber-300">
                              Exp{" "}
                              {new Date(b.expiresAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-3.5 border-t border-white/[0.06] pt-3">
                      {isPending ? (
                        <div className="grid grid-cols-[1fr_auto] gap-2">
                          <button
                            type="button"
                            onClick={() => handleApprovePending(b._id, b.phoneNumber)}
                            className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-available px-3 text-xs font-bold text-[#05070E] transition-all hover:brightness-110 active:scale-[0.98] ${FOCUS}`}
                          >
                            <CheckCircle size={14} weight="bold" />
                            <span>Approve &amp; Paid</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookingToEdit(b)}
                            title="Edit / Reschedule"
                            className={`grid size-9 cursor-pointer place-items-center rounded-xl border border-white/[0.09] bg-[#070910] text-sub transition-colors hover:border-white/[0.2] hover:text-main ${FOCUS}`}
                          >
                            <PencilSimple size={14} weight="bold" />
                          </button>
                        </div>
                      ) : isConfirmed ? (
                        <div className="grid grid-cols-[1fr_auto] gap-2">
                          <button
                            type="button"
                            disabled={checkingInId === b._id}
                            onClick={() => handleCheckInAndStart(b)}
                            title={`Check in & start session for ${b.customerName}`}
                            className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] disabled:opacity-60 ${FOCUS}`}
                          >
                            <Play size={12} weight="fill" />
                            <span>
                              {checkingInId === b._id ? "Starting..." : "Start Session"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookingToEdit(b)}
                            title="Reschedule or edit booking"
                            className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#070910] px-3 text-xs font-semibold text-main transition-colors hover:border-white/[0.2] hover:bg-white/[0.04] active:scale-[0.98] ${FOCUS}`}
                          >
                            <PencilSimple size={13} weight="bold" />
                            <span>Edit</span>
                          </button>
                        </div>
                      ) : isCheckedIn ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(stationsPath)}
                            className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary-cyan px-3 text-xs font-bold text-[#05070E] transition-all hover:brightness-110 active:scale-[0.98] ${FOCUS}`}
                          >
                            <span className="size-1.5 rounded-full bg-[#05070E] animate-pulse" />
                            <span>Live Station</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openExtendModal(b)}
                            className={`flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/[0.09] bg-[#070910] px-3 text-xs font-semibold text-main transition-colors hover:border-white/[0.2] hover:bg-white/[0.04] active:scale-[0.98] ${FOCUS}`}
                          >
                            <Plus size={13} weight="bold" />
                            <span>Extend</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Expired / Past Confirmed Bookings - Separated cleanly with plain-English resolution */}
          {expiredActiveList.length > 0 && (
            <section className="space-y-3 border-t border-white/[0.07] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-sm font-bold text-main">
                      Past Slots · Needs Action
                    </h2>
                    <span className="rounded-md border border-amber-400/35 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {expiredActiveList.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-sub">
                    Slot time has passed. Tap <strong className="text-main">Log Played</strong> if the player already played (adds revenue to Logs), <strong className="text-main">Reschedule</strong> to move their time, or mark No-Show in ⋯.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {expiredActiveList.map((b) => {
                  const finalCost =
                    b.totalAmount !== undefined ? b.totalAmount : b.estimatedCost || 0;
                  const refCode = b.orderId || b.bookingCode || "";
                  const menuItems = buildMenuItems(b);
                  const isHighlighted = highlightId && String(b._id) === String(highlightId);

                  return (
                    <article
                      key={b._id}
                      className={`relative flex flex-col justify-between rounded-2xl border bg-[#0b0e17]/85 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.4),inset_0_1px_0_0_rgba(255,255,255,0.05)] ${
                        isHighlighted
                          ? "border-primary-cyan ring-2 ring-primary-cyan/35"
                          : "border-amber-400/25"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-sub">
                              {b.station || b.screen?.name || "Station"}
                            </span>
                            <p className="mt-1 font-mono text-xl font-bold tabular-nums tracking-tight text-main/80">
                              {format12HourTime(b.startTime)}
                            </p>
                            <p className="font-mono text-[10px] text-sub">
                              {formatBookingDateLabel(b.date)} · {b.duration}m{" "}
                              {formatBookingMode(b.mode)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-amber-300">
                              Slot Ended
                            </span>
                            <Dropdown
                              trigger={
                                <button
                                  type="button"
                                  className={`grid size-7 cursor-pointer place-items-center rounded-lg border border-white/[0.08] bg-[#070910] text-sub transition-colors hover:border-white/[0.2] hover:text-main ${FOCUS}`}
                                  title="More options"
                                >
                                  <DotsThreeVertical size={15} weight="bold" />
                                </button>
                              }
                              items={menuItems}
                              align="right"
                            />
                          </div>
                        </div>

                        <div className="rounded-xl border border-white/[0.07] bg-[#070910] px-3 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate text-sm font-semibold text-main">
                              {b.customerName}
                            </h3>
                            <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-available">
                              {formatINR(finalCost)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[11px] text-sub">
                            {b.phoneNumber ? (
                              <a
                                href={`tel:${b.phoneNumber}`}
                                className="inline-flex min-w-0 items-center gap-1 truncate transition-colors hover:text-main"
                              >
                                <Phone size={11} className="shrink-0 text-available/80" />
                                <span className="truncate">{b.phoneNumber}</span>
                              </a>
                            ) : (
                              <span />
                            )}
                            {refCode && (
                              <span className="shrink-0 text-[10px] text-sub/80">
                                {refCode}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* NO "Start Session" - only Log Played or Reschedule */}
                      <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3">
                        <button
                          type="button"
                          disabled={loggingPlayedId === b._id}
                          onClick={() => handleMarkPlayed(b)}
                          title="Player already played - log revenue to Activity Logs and close booking"
                          className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-available/15 border border-available/35 px-2.5 text-xs font-bold text-available transition-colors hover:bg-available/25 active:scale-[0.98] disabled:opacity-50 ${FOCUS}`}
                        >
                          <CheckCircle size={13} weight="bold" />
                          <span>
                            {loggingPlayedId === b._id ? "Logging..." : "Log Played"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBookingToEdit(b)}
                          title="Move this booking to an upcoming slot"
                          className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#070910] px-2.5 text-xs font-semibold text-main transition-colors hover:border-white/[0.22] active:scale-[0.98] ${FOCUS}`}
                        >
                          <PencilSimple size={13} weight="bold" />
                          <span>Reschedule</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Edit / Reschedule Booking Modal */}
      <EditBookingModal
        isOpen={Boolean(bookingToEdit)}
        onClose={() => setBookingToEdit(null)}
        booking={bookingToEdit}
        screens={screens}
        onSaved={() => fetchBookings(true)}
      />

      {/* Extend Session Modal (Synced with DB Pricing Service) */}
      <ExtendBookingModal
        isOpen={extendModalOpen}
        onClose={() => {
          setExtendModalOpen(false);
          setBookingToExtend(null);
        }}
        booking={bookingToExtend}
        onExtended={() => fetchBookings(true)}
      />

      {/* Refund Processing Modal */}
      <RefundModal
        isOpen={refundModalOpen}
        onClose={() => {
          setRefundModalOpen(false);
          setBookingToRefund(null);
        }}
        booking={bookingToRefund}
        onRefundProcessed={() => fetchBookings(true)}
      />

      {/* Reassign Screen Modal */}
      <ReassignScreenModal
        isOpen={Boolean(bookingToReassign)}
        onClose={() => setBookingToReassign(null)}
        booking={bookingToReassign}
        screens={screens}
        onSuccess={() => fetchBookings(true)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Reservation"
        message="Permanently delete this reservation record?"
        confirmText="Delete"
        danger={true}
      />
    </div>
  );
}
