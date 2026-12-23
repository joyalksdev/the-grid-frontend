// src/pages/admin/CreateBookingPage.jsx - Clean iOS/Vercel-grade booking composer synced with live pricing & slot checks
import { useState, useEffect, useId, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { bookingService } from "../../services/bookingService";
import { customerService } from "../../services/customerService";
import { screenService } from "../../services/screenService";
import { gameService } from "../../services/gameService";
import { usePricing } from "../../context/PricingContext";
import { notify } from "../../utils/toastController";
import { formatINR } from "../../utils/format";
import {
  format12HourTime,
  getNextAvailableSlot24,
  getTodayISTDateStr,
  isSlotInPast,
  to24HourTime,
} from "../../utils/bookingSlots";
import { INPUT_CLASS, FOCUS } from "../../components/ui/Sheet";
import {
  ArrowLeft,
  ArrowsClockwise,
  CalendarBlank,
  CaretDown,
  Check,
  Clock,
  DesktopTower,
  GameController,
  Gauge,
  Plus,
  Receipt,
  User,
  WhatsappLogo,
} from "@phosphor-icons/react";

const MODE_METADATA = {
  Single: { label: "Single", detail: "1P" },
  Dual: { label: "Dual", detail: "2P" },
  Triple: { label: "Triple", detail: "3P" },
  Big: { label: "Big Mode", detail: "4P" },
  SimDrive: { label: "SimDrive", detail: "Wheel" },
  "GTA 6": { label: "GTA 6", detail: "PS5", isGta6: true },
  GTA6: { label: "GTA 6", detail: "PS5", isGta6: true },
  GTA6_Launch: { label: "GTA 6", detail: "PS5", isGta6: true },
};

function getModeMeta(modeKey) {
  if (MODE_METADATA[modeKey]) return MODE_METADATA[modeKey];
  return { label: modeKey, detail: "Custom" };
}

const BASE_TIME_SLOTS = [
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
  "22:00",
];

function buildUpcomingDatePills() {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const list = [];
  const baseMs = Date.now() + 5.5 * 60 * 60 * 1000;

  for (let i = 0; i < 6; i++) {
    const d = new Date(baseMs + i * 24 * 60 * 60 * 1000);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    const dateStr = `${yyyy}-${mm}-${dd}`;
    const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : days[d.getUTCDay()];
    const sub = `${months[d.getUTCMonth()]} ${d.getUTCDate()}`;
    list.push({ dateStr, label, sub });
  }
  return list;
}

function timeToMinutes(timeStr) {
  const norm = to24HourTime(timeStr);
  const [h, m] = norm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function checkOverlap(start1, dur1, start2, dur2) {
  const s1 = timeToMinutes(start1);
  const e1 = s1 + Number(dur1 || 60);
  const s2 = timeToMinutes(start2);
  const e2 = s2 + Number(dur2 || 60);
  return Math.max(s1, s2) < Math.min(e1, e2);
}

export default function CreateBookingPage() {
  const navigate = useNavigate();
  const nameId = useId();
  const phoneId = useId();
  const utrId = useId();
  const amountId = useId();
  const datePickerId = useId();
  const notesId = useId();

  const { matrix, calculateSessionPricing, fetchPricing } = usePricing();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [screens, setScreens] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [gamesList, setGamesList] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const [existingDateBookings, setExistingDateBookings] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [customTimeActive, setCustomTimeActive] = useState(false);
  const [showOptionalGames, setShowOptionalGames] = useState(false);

  const todayStr = getTodayISTDateStr();
  const quickDates = useMemo(() => buildUpcomingDatePills(), []);

  const dynamicModes = useMemo(() => {
    const keys = Object.keys(matrix || {});
    if (keys.length === 0) {
      return ["Single", "Dual", "Triple", "Big", "SimDrive"].map((k) => ({
        value: k,
        ...getModeMeta(k),
      }));
    }
    return keys.map((k) => ({ value: k, ...getModeMeta(k) }));
  }, [matrix]);

  const [formData, setFormData] = useState(() => ({
    customerName: "",
    phoneNumber: "",
    screenId: "",
    mode: "Single",
    date: getTodayISTDateStr(),
    startTime: getNextAvailableSlot24(),
    duration: 60,
    extensionDuration: 0,
    amountPaid: "",
    utr: "",
    selectedGames: [],
    customGameInput: "",
    notes: "",
  }));

  useEffect(() => {
    if (fetchPricing) fetchPricing();

    screenService
      .getScreens()
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setScreens(list);
        if (list.length > 0) {
          setFormData((f) => ({ ...f, screenId: f.screenId || list[0]._id }));
        }
      })
      .catch(() => {});

    gameService
      .getGames()
      .then((data) => setGamesList(Array.isArray(data) ? data : []))
      .catch(() => setGamesList([]));
  }, [fetchPricing]);

  useEffect(() => {
    if (!formData.date) return;
    let active = true;
    bookingService
      .getBookings({ date: formData.date })
      .then((data) => {
        if (active) setExistingDateBookings(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setExistingDateBookings([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [formData.date]);

  const currentScreen = useMemo(
    () => screens.find((s) => String(s._id) === String(formData.screenId)) || screens[0],
    [screens, formData.screenId]
  );

  const isSimScreen =
    currentScreen?.type === "SimDrive" || /simdrive/i.test(currentScreen?.name || "");
  const isGta6Mode =
    formData.mode === "GTA 6" ||
    formData.mode === "GTA6" ||
    formData.mode === "GTA6_Launch";

  const availableDurations = useMemo(() => {
    const sessionTable = matrix?.[formData.mode]?.sessions || {};
    const keys = Object.keys(sessionTable).map(Number).sort((a, b) => a - b);
    return keys.length > 0 ? keys : [15, 30, 60, 120];
  }, [matrix, formData.mode]);

  const availableExtensions = useMemo(() => {
    const gtaExtTable =
      matrix?.["GTA 6"]?.extensions ||
      matrix?.GTA6_Launch?.extensions || { 30: 130, 60: 230 };
    const keys = Object.keys(gtaExtTable)
      .map(Number)
      .filter((n) => n === 30 || n === 60)
      .sort((a, b) => a - b);
    return keys.length > 0 ? keys : [30, 60];
  }, [matrix]);

  const effectiveDuration = availableDurations.includes(Number(formData.duration))
    ? Number(formData.duration)
    : availableDurations.includes(60)
    ? 60
    : availableDurations[0] || 60;

  const effectiveExtDuration =
    isGta6Mode && availableExtensions.includes(Number(formData.extensionDuration || 0))
      ? Number(formData.extensionDuration || 0)
      : 0;

  const totalSessionDuration = effectiveDuration + effectiveExtDuration;

  const currentPricing = useMemo(() => {
    const base = calculateSessionPricing(formData.mode, effectiveDuration, false) || {
      basePrice: 0,
      finalPrice: 0,
      discountAmount: 0,
      activeOffer: null,
      hasDiscount: false,
    };
    const ext =
      effectiveExtDuration > 0
        ? calculateSessionPricing("GTA 6", effectiveExtDuration, true) || {
            basePrice: 0,
            finalPrice: 0,
            discountAmount: 0,
            activeOffer: null,
            hasDiscount: false,
          }
        : { basePrice: 0, finalPrice: 0, discountAmount: 0, activeOffer: null, hasDiscount: false };

    return {
      basePrice: base.basePrice + ext.basePrice,
      finalPrice: base.finalPrice + ext.finalPrice,
      discountAmount: base.discountAmount + ext.discountAmount,
      hasDiscount: base.hasDiscount || ext.hasDiscount,
      activeOffer: base.activeOffer || ext.activeOffer,
    };
  }, [calculateSessionPricing, formData.mode, effectiveDuration, effectiveExtDuration]);

  const handleSelectScreen = (scr) => {
    const isSim = scr.type === "SimDrive" || /simdrive/i.test(scr.name);
    setFormData((prev) => {
      let nextMode = prev.mode;
      if (isSim && (prev.mode === "GTA 6" || prev.mode === "GTA6" || prev.mode === "GTA6_Launch")) {
        nextMode = "SimDrive";
      } else if (!isSim && prev.mode === "SimDrive") {
        nextMode = "Single";
      }
      return {
        ...prev,
        screenId: scr._id,
        mode: nextMode,
        extensionDuration: nextMode === "GTA 6" ? prev.extensionDuration : 0,
      };
    });
  };

  const handleSelectMode = (modeVal) => {
    if (modeVal === "SimDrive") {
      const simScreen = screens.find((s) => s.type === "SimDrive" || /simdrive/i.test(s.name));
      if (simScreen) {
        setFormData((prev) => ({
          ...prev,
          screenId: simScreen._id,
          mode: modeVal,
          extensionDuration: 0,
        }));
        return;
      }
    }
    if (
      (modeVal === "GTA 6" || modeVal === "GTA6" || modeVal === "GTA6_Launch") &&
      isSimScreen
    ) {
      const consoleScreen = screens.find(
        (s) => s.type !== "SimDrive" && !/simdrive/i.test(s.name)
      );
      if (consoleScreen) {
        setFormData((prev) => ({ ...prev, screenId: consoleScreen._id, mode: modeVal }));
        return;
      }
    }
    setFormData((prev) => ({
      ...prev,
      mode: modeVal,
      extensionDuration:
        modeVal === "GTA 6" || modeVal === "GTA6" || modeVal === "GTA6_Launch"
          ? prev.extensionDuration
          : 0,
    }));
  };

  const computedSlots = useMemo(() => {
    if (!currentScreen) return [];
    const screenBookings = existingDateBookings.filter(
      (b) =>
        (String(b.screen?._id || b.screen) === String(currentScreen._id) ||
          b.station === currentScreen.name) &&
        (b.status === "confirmed" || b.status === "checked_in")
    );

    return BASE_TIME_SLOTS.map((slot24) => {
      const isPast = isSlotInPast(formData.date, slot24);
      const isBooked = screenBookings.some((b) =>
        checkOverlap(slot24, totalSessionDuration, b.startTime, b.duration)
      );
      return {
        slot24,
        slot12: format12HourTime(slot24),
        isPast,
        isBooked,
      };
    });
  }, [currentScreen, existingDateBookings, totalSessionDuration, formData.date]);

  const handleDateChange = (nextDate) => {
    setLoadingSlots(true);
    setFormData((prev) => ({
      ...prev,
      date: nextDate,
      startTime:
        nextDate === todayStr && isSlotInPast(nextDate, prev.startTime)
          ? getNextAvailableSlot24()
          : prev.startTime,
    }));
  };

  // Customer auto-complete
  useEffect(() => {
    const query = formData.customerName.trim() || formData.phoneNumber.trim();
    if (query.length < 2) return;
    const timer = setTimeout(async () => {
      try {
        const results = await customerService.searchCustomers(query);
        setCustomers(Array.isArray(results) ? results : []);
        setShowDropdown(Array.isArray(results) && results.length > 0);
      } catch {
        setCustomers([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [formData.customerName, formData.phoneNumber]);

  const selectCustomer = (cust) => {
    setFormData((f) => ({
      ...f,
      customerName: cust.name,
      phoneNumber: cust.phoneNumber,
    }));
    setShowDropdown(false);
  };

  const toggleGameSelection = (gameTitle) => {
    setFormData((prev) => ({
      ...prev,
      selectedGames: prev.selectedGames.includes(gameTitle)
        ? prev.selectedGames.filter((g) => g !== gameTitle)
        : [...prev.selectedGames, gameTitle],
    }));
  };

  const handleAddCustomGame = () => {
    const val = formData.customGameInput.trim();
    if (!val) return;
    if (!formData.selectedGames.includes(val)) {
      setFormData((prev) => ({
        ...prev,
        selectedGames: [...prev.selectedGames, val],
        customGameInput: "",
      }));
    }
  };

  const displayTotal =
    formData.amountPaid !== "" ? Number(formData.amountPaid) : currentPricing.finalPrice;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!formData.customerName.trim()) {
      notify.error("Player name is required");
      return;
    }
    const cleanPhone = formData.phoneNumber.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      notify.error("Enter a valid 10-digit phone number");
      return;
    }
    if (!formData.screenId) {
      notify.error("Select a station");
      return;
    }
    if (!formData.startTime) {
      notify.error("Select a booking time slot");
      return;
    }
    if (isSlotInPast(formData.date, formData.startTime)) {
      notify.error("Cannot book a past time slot. Choose an upcoming time.");
      return;
    }

    const gamesToSubmit = [...formData.selectedGames];
    const customVal = formData.customGameInput.trim();
    if (customVal && !gamesToSubmit.includes(customVal)) {
      gamesToSubmit.push(customVal);
    }

    setIsSubmitting(true);
    try {
      const res = await bookingService.createBooking({
        customerName: formData.customerName.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        screenId: formData.screenId,
        mode: formData.mode,
        date: formData.date,
        startTime: formData.startTime,
        duration: totalSessionDuration,
        baseSessionDuration: effectiveDuration,
        extensionDuration: effectiveExtDuration,
        amountPaid: displayTotal,
        estimatedCost: displayTotal,
        utr: formData.utr ? formData.utr.trim() : "",
        selectedGames: gamesToSubmit,
        notes: formData.notes.trim(),
      });

      notify.success(
        `Booked ${res.bookingCode || "slot"} · WhatsApp pass sent to ${formData.phoneNumber}`
      );
      navigate("/booking");
    } catch (error) {
      notify.error(error.response?.data?.error || "Failed to create booking");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 pb-24 font-body text-main lg:pb-6">
      {/* Minimal Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.07] pb-4">
        <div>
          <button
            type="button"
            onClick={() => navigate("/booking")}
            className="mb-1.5 inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] font-semibold text-sub transition-colors hover:text-main"
          >
            <ArrowLeft size={13} weight="bold" />
            <span>Bookings</span>
          </button>
          <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
            New Booking
          </h1>
          <p className="mt-0.5 text-xs text-sub">
            Lock a station slot and dispatch the player&apos;s WhatsApp pass.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 py-1.5 font-mono text-xs">
          <span className="text-[10px] uppercase tracking-wider text-sub">Matrix Rate</span>
          {currentPricing.hasDiscount && (
            <span className="text-[11px] text-sub line-through">
              {formatINR(currentPricing.basePrice)}
            </span>
          )}
          <span className="font-bold tabular-nums text-available">
            {formatINR(currentPricing.finalPrice)}
          </span>
        </div>
      </div>

      <form id="create-booking-page-form" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* LEFT 8 COLUMNS */}
          <div className="space-y-4 lg:col-span-8">
            {/* 1. Station, Mode & Duration */}
            <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[0_12px_32px_rgba(0,0,0,0.4),inset_0_1px_0_0_rgba(255,255,255,0.06)] sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-sub">
                  1 · Station &amp; Session
                </h2>
                <span className="font-mono text-[10px] text-sub">
                  {currentScreen?.name || "Select screen"}
                </span>
              </div>

              {/* Station Picker */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {screens.map((scr) => {
                  const selected = String(scr._id) === String(formData.screenId);
                  const isSim = scr.type === "SimDrive" || /simdrive/i.test(scr.name);
                  const isBusy = scr.status === "occupied";
                  return (
                    <button
                      key={scr._id}
                      type="button"
                      onClick={() => handleSelectScreen(scr)}
                      className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${FOCUS} ${
                        selected
                          ? "border-primary-cyan/60 bg-primary-cyan/[0.08] shadow-[inset_0_1px_0_0_rgba(34,211,238,0.18)]"
                          : "border-white/[0.08] bg-[#070910] hover:border-white/[0.18]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-main">{scr.name}</span>
                        {isSim ? (
                          <Gauge
                            size={16}
                            weight="duotone"
                            className={selected ? "text-primary-cyan" : "text-sub"}
                          />
                        ) : (
                          <DesktopTower
                            size={16}
                            weight="duotone"
                            className={selected ? "text-primary-cyan" : "text-sub"}
                          />
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between font-mono text-[10px]">
                        <span className="text-sub">{isSim ? "Wheel Rig" : "PS5 Console"}</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isBusy ? "text-warning" : "text-available"
                          }`}
                        >
                          <span className="size-1.5 rounded-full bg-current" />
                          {isBusy ? "Busy" : "Free"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Mode Pills */}
              <div className="space-y-2 border-t border-white/[0.06] pt-3.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
                  Mode
                </span>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {dynamicModes.map((m) => {
                    const selected = formData.mode === m.value;
                    return (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => handleSelectMode(m.value)}
                        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-colors ${FOCUS} ${
                          selected
                            ? m.isGta6
                              ? "border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-200"
                              : "border-primary-cyan/60 bg-primary-cyan/12 text-primary-cyan"
                            : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.18] hover:text-main"
                        }`}
                      >
                        <span className="text-xs font-bold">{m.label}</span>
                        <span className="font-mono text-[9px] opacity-75">{m.detail}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Duration Pills */}
              <div className="space-y-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
                  Duration
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {availableDurations.map((mins) => {
                    const selected = effectiveDuration === mins;
                    const tierPrice = calculateSessionPricing(formData.mode, mins, false);
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setFormData((f) => ({ ...f, duration: mins }))}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 transition-colors ${FOCUS} ${
                          selected
                            ? "border-white/70 bg-white text-[#05070E]"
                            : "border-white/[0.08] bg-[#070910] text-main hover:border-white/[0.2]"
                        }`}
                      >
                        <span className="font-mono text-xs font-bold tabular-nums">
                          {mins >= 60 && mins % 60 === 0 ? `${mins / 60} hr` : `${mins} min`}
                        </span>
                        <span
                          className={`font-mono text-xs font-bold tabular-nums ${
                            selected ? "text-[#05070E]" : "text-available"
                          }`}
                        >
                          {formatINR(tierPrice?.finalPrice || 0)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* GTA 6 Add-On Extension Tiers (only when GTA 6 is selected) */}
              {isGta6Mode && (
                <div className="space-y-2 border-t border-white/[0.06] pt-3">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-fuchsia-300">
                    Optional GTA 6 Extension
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData((f) => ({ ...f, extensionDuration: 0 }))}
                      className={`h-9 cursor-pointer rounded-xl border font-mono text-xs font-semibold transition-colors ${
                        effectiveExtDuration === 0
                          ? "border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-200"
                          : "border-white/[0.08] bg-[#070910] text-sub hover:text-main"
                      }`}
                    >
                      None
                    </button>
                    {availableExtensions.map((extMins) => {
                      const selected = effectiveExtDuration === extMins;
                      const extPrice = calculateSessionPricing("GTA 6", extMins, true);
                      return (
                        <button
                          key={extMins}
                          type="button"
                          onClick={() =>
                            setFormData((f) => ({ ...f, extensionDuration: extMins }))
                          }
                          className={`flex h-9 cursor-pointer items-center justify-between rounded-xl border px-3 font-mono text-xs font-bold transition-colors ${
                            selected
                              ? "border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-200"
                              : "border-white/[0.08] bg-[#070910] text-sub hover:text-main"
                          }`}
                        >
                          <span>+{extMins}m</span>
                          <span className="text-available">
                            +{formatINR(extPrice?.finalPrice || 0)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* 2. Date & Time Slot */}
            <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[0_12px_32px_rgba(0,0,0,0.4),inset_0_1px_0_0_rgba(255,255,255,0.06)] sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-sub">
                  <CalendarBlank size={13} />
                  2 · Date &amp; Time Slot
                </h2>
                <div className="flex items-center gap-3 font-mono text-[10px] text-sub">
                  <span className="inline-flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-white" /> Picked
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-occupied" /> Booked
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-white/25" /> Past
                  </span>
                </div>
              </div>

              {/* Date Strip */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {quickDates.map((d) => {
                  const selected = formData.date === d.dateStr;
                  return (
                    <button
                      key={d.dateStr}
                      type="button"
                      onClick={() => handleDateChange(d.dateStr)}
                      className={`shrink-0 cursor-pointer rounded-xl border px-3.5 py-2 text-center transition-colors ${FOCUS} ${
                        selected
                          ? "border-primary-cyan/60 bg-primary-cyan/12 text-primary-cyan"
                          : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.18] hover:text-main"
                      }`}
                    >
                      <p className="font-mono text-[10px] font-bold uppercase">{d.label}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-main">{d.sub}</p>
                    </button>
                  );
                })}

                <input
                  id={datePickerId}
                  type="date"
                  min={todayStr}
                  value={formData.date}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className={`h-[50px] shrink-0 cursor-pointer rounded-xl border border-white/[0.08] bg-[#070910] px-3 font-mono text-xs text-main ${FOCUS}`}
                />
              </div>

              {/* 30-Min Slot Grid */}
              {loadingSlots ? (
                <div className="flex items-center justify-center gap-2 py-8 font-mono text-xs text-sub">
                  <ArrowsClockwise size={14} className="animate-spin text-primary-cyan" />
                  <span>Checking availability...</span>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 md:grid-cols-6">
                  {computedSlots.map(({ slot24, slot12, isPast, isBooked }) => {
                    const disabled = isPast || isBooked;
                    const selected = !disabled && !customTimeActive && formData.startTime === slot24;
                    return (
                      <button
                        key={slot24}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setFormData((f) => ({ ...f, startTime: slot24 }));
                          setCustomTimeActive(false);
                        }}
                        title={
                          isPast
                            ? `${slot12} has passed`
                            : isBooked
                            ? `${slot12} is already booked`
                            : `Select ${slot12}`
                        }
                        className={`flex h-10 flex-col items-center justify-center rounded-xl border font-mono text-[11px] tabular-nums transition-colors ${FOCUS} ${
                          isPast
                            ? "cursor-not-allowed border-white/[0.04] bg-[#070910]/40 text-sub/35 line-through"
                            : isBooked
                            ? "cursor-not-allowed border-occupied/25 bg-occupied/[0.07] text-occupied/70 line-through"
                            : selected
                            ? "cursor-pointer border-white bg-white font-bold text-[#05070E]"
                            : "cursor-pointer border-white/[0.08] bg-[#070910] font-semibold text-main hover:border-white/[0.22]"
                        }`}
                      >
                        <span>{slot12}</span>
                        {isBooked && (
                          <span className="text-[8px] font-bold uppercase leading-none">
                            Booked
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Custom Time Fallback */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => setCustomTimeActive((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] font-semibold text-sub transition-colors hover:text-primary-cyan"
                >
                  <Clock size={13} />
                  <span>{customTimeActive ? "Hide custom time" : "Need a custom time?"}</span>
                </button>
                {customTimeActive && (
                  <input
                    type="time"
                    required
                    value={formData.startTime}
                    onChange={(e) => setFormData((f) => ({ ...f, startTime: e.target.value }))}
                    className={`h-8 rounded-lg border border-white/[0.12] bg-[#070910] px-2.5 font-mono text-xs text-main ${FOCUS}`}
                  />
                )}
              </div>
            </section>

            {/* 3. Player & Payment */}
            <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[0_12px_32px_rgba(0,0,0,0.4),inset_0_1px_0_0_rgba(255,255,255,0.06)] sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-sub">
                  <User size={13} />
                  3 · Player &amp; Payment
                </h2>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-available">
                  <WhatsappLogo size={12} weight="fill" />
                  Paid before locking
                </span>
              </div>

              <div className="relative grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor={nameId} className="mb-1.5 block text-xs font-medium text-main">
                    Player Name
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    required
                    autoComplete="off"
                    value={formData.customerName}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, customerName: e.target.value }))
                    }
                    onFocus={() => customers.length > 0 && setShowDropdown(true)}
                    onBlur={() => setTimeout(() => setShowDropdown(false), 160)}
                    placeholder="e.g., Arjun"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor={phoneId} className="mb-1.5 block text-xs font-medium text-main">
                    Phone (WhatsApp Pass)
                  </label>
                  <input
                    id={phoneId}
                    type="tel"
                    required
                    value={formData.phoneNumber}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, phoneNumber: e.target.value }))
                    }
                    placeholder="10-digit mobile number"
                    className={INPUT_CLASS}
                  />
                </div>

                {showDropdown && customers.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-44 overflow-y-auto rounded-xl border border-white/[0.12] bg-[#0b0e17]/95 p-1 shadow-2xl backdrop-blur-xl">
                    {customers.map((c) => (
                      <button
                        key={c._id}
                        type="button"
                        onMouseDown={() => selectCustomer(c)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-white/[0.06]"
                      >
                        <span className="font-semibold text-main">{c.name}</span>
                        <span className="font-mono text-[11px] text-sub">
                          {c.phoneNumber} · {c.totalVisits || 1} visits
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 border-t border-white/[0.06] pt-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor={amountId} className="mb-1.5 block text-xs font-medium text-main">
                    Amount Received (₹)
                  </label>
                  <input
                    id={amountId}
                    type="number"
                    min="0"
                    value={formData.amountPaid}
                    onChange={(e) => setFormData((f) => ({ ...f, amountPaid: e.target.value }))}
                    placeholder={`${currentPricing.finalPrice} (Matrix rate)`}
                    className={`${INPUT_CLASS} font-mono font-bold text-available`}
                  />
                </div>

                <div>
                  <label htmlFor={utrId} className="mb-1.5 flex items-center justify-between text-xs font-medium text-main">
                    <span className="inline-flex items-center gap-1">
                      <Receipt size={13} className="text-sub" />
                      UPI / UTR Ref
                    </span>
                    <span className="font-mono text-[10px] text-sub">Optional</span>
                  </label>
                  <input
                    id={utrId}
                    type="text"
                    value={formData.utr}
                    onChange={(e) => setFormData((f) => ({ ...f, utr: e.target.value }))}
                    placeholder="Full UTR or last 4 digits"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              </div>
            </section>

            {/* 4. Optional Games & Notes (Collapsed by Default) */}
            <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17]">
              <button
                type="button"
                onClick={() => setShowOptionalGames((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/[0.02] sm:px-5"
              >
                <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-sub">
                  <GameController size={14} />
                  Games &amp; Notes (Optional)
                  {formData.selectedGames.length > 0 && (
                    <span className="rounded bg-primary-cyan/15 px-1.5 py-0.5 text-[10px] text-primary-cyan">
                      {formData.selectedGames.length}
                    </span>
                  )}
                </span>
                <CaretDown
                  size={14}
                  className={`text-sub transition-transform ${showOptionalGames ? "rotate-180" : ""}`}
                />
              </button>

              {showOptionalGames && (
                <div className="space-y-3 border-t border-white/[0.06] p-4 sm:p-5">
                  {gamesList.length > 0 && (
                    <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-white/[0.07] bg-[#070910] p-2.5">
                      {gamesList.map((g) => {
                        const title = g.title || g.name || g;
                        const selected = formData.selectedGames.includes(title);
                        return (
                          <button
                            key={g._id || title}
                            type="button"
                            onClick={() => toggleGameSelection(title)}
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                              selected
                                ? "border-primary-cyan/60 bg-primary-cyan/15 text-primary-cyan"
                                : "border-white/[0.08] bg-[#0b0e17] text-sub hover:text-main"
                            }`}
                          >
                            {selected && <Check size={11} weight="bold" />}
                            {title}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formData.customGameInput}
                      onChange={(e) =>
                        setFormData((f) => ({ ...f, customGameInput: e.target.value }))
                      }
                      placeholder="Add custom game title..."
                      className={`${INPUT_CLASS} flex-1 text-xs`}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCustomGame();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomGame}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/[0.1] bg-[#070910] px-3 text-xs font-semibold text-main hover:border-white/[0.22]"
                    >
                      <Plus size={13} weight="bold" /> Add
                    </button>
                  </div>

                  <div>
                    <label htmlFor={notesId} className="mb-1 block text-xs font-medium text-main">
                      Notes
                    </label>
                    <textarea
                      id={notesId}
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData((f) => ({ ...f, notes: e.target.value }))}
                      placeholder="Extra controller, special request..."
                      className="w-full rounded-xl border border-white/[0.1] bg-[#070910] px-3 py-2 text-xs text-main placeholder:text-sub/50 focus:border-primary-cyan focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* RIGHT 4 COLUMNS: Sticky Summary Receipt */}
          <aside className="lg:sticky lg:top-6 lg:col-span-4">
            <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.06)]">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-main">
                  Summary
                </span>
                <span className="rounded-md border border-available/30 bg-available/10 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-available">
                  Paid on Confirm
                </span>
              </div>

              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-sub">Station</dt>
                  <dd className="font-semibold text-main">
                    {currentScreen?.name || "-"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-sub">Session</dt>
                  <dd className="font-mono font-semibold text-main">
                    {formData.mode} · {totalSessionDuration}m
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-sub">Slot</dt>
                  <dd className="font-mono font-semibold text-primary-cyan">
                    {formData.date} · {format12HourTime(formData.startTime)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
                  <dt className="text-sub">Player</dt>
                  <dd className="max-w-[160px] truncate font-semibold text-main">
                    {formData.customerName || "-"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-sub">WhatsApp</dt>
                  <dd className="font-mono text-sub">{formData.phoneNumber || "-"}</dd>
                </div>
                {formData.utr && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-sub">UTR</dt>
                    <dd className="font-mono text-available">{formData.utr}</dd>
                  </div>
                )}
              </dl>

              <div className="rounded-xl border border-white/[0.07] bg-[#070910] p-3.5">
                {currentPricing.hasDiscount && (
                  <div className="mb-2 flex items-center justify-between border-b border-white/[0.06] pb-2 font-mono text-[10px] text-available">
                    <span>{currentPricing.activeOffer?.title || "Active Offer"}</span>
                    <span>-{formatINR(currentPricing.discountAmount)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
                    Total Paid
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-available">
                    {formatINR(displayTotal)}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="submit"
                  form="create-booking-page-form"
                  disabled={isSubmitting}
                  className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] disabled:opacity-50 ${FOCUS}`}
                >
                  {isSubmitting ? (
                    <>
                      <ArrowsClockwise size={14} className="animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <>
                      <WhatsappLogo size={15} weight="fill" />
                      <span>Confirm &amp; Send Pass</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/booking")}
                  disabled={isSubmitting}
                  className={`h-9 w-full cursor-pointer rounded-xl border border-white/[0.08] bg-[#070910] text-xs font-semibold text-sub transition-colors hover:border-white/[0.18] hover:text-main ${FOCUS}`}
                >
                  Cancel
                </button>
              </div>

              <p className="text-center font-mono text-[10px] text-sub">
                WhatsApp ticket dispatches automatically on confirmation.
              </p>
            </div>
          </aside>
        </div>
      </form>

      {/* Mobile Sticky Action Bar (iOS safe-area aware) */}
      <div className="fixed inset-x-0 bottom-[calc(4.1rem+env(safe-area-inset-bottom,0px))] z-30 flex items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0b0e17]/95 px-4 py-2.5 backdrop-blur-xl lg:hidden">
        <div>
          <span className="block font-mono text-[9px] uppercase tracking-wider text-sub">
            Total Paid
          </span>
          <span className="font-mono text-base font-bold tabular-nums text-available">
            {formatINR(displayTotal)}
          </span>
        </div>
        <button
          type="submit"
          form="create-booking-page-form"
          disabled={isSubmitting}
          className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <ArrowsClockwise size={14} className="animate-spin" />
              <span>Creating...</span>
            </>
          ) : (
            <>
              <WhatsappLogo size={15} weight="fill" />
              <span>Confirm Booking</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
