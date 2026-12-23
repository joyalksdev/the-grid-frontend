// src/components/bookings/EditBookingModal.jsx - Clean iOS-style Sheet to reschedule or update a booking
import { useState, useMemo } from "react";
import {
  CalendarBlank,
  CaretDown,
  Check,
  Clock,
  DesktopTower,
  FloppyDisk,
  WhatsappLogo,
} from "@phosphor-icons/react";
import Sheet, { INPUT_CLASS, PRIMARY_BTN, FOCUS } from "../ui/Sheet";
import { bookingService } from "../../services/bookingService";
import { usePricing } from "../../context/PricingContext";
import { notify } from "../../utils/toastController";
import { formatINR } from "../../utils/format";
import {
  format12HourTime,
  formatBookingRef,
  getNextAvailableSlot24,
  getTodayISTDateStr,
  getTomorrowISTDateStr,
  isBookingExpired,
  isSlotInPast,
  normalizeBookingMode,
  to24HourTime,
} from "../../utils/bookingSlots";

const QUICK_SLOTS = [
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

const DURATIONS = [15, 30, 60, 90, 120];
const MODES = ["Single", "Dual", "Triple", "Big", "SimDrive", "GTA 6"];

function EditBookingForm({ booking, screens, onSaved, onClose, submitting, setSubmitting }) {
  const { calculateSessionCost } = usePricing();
  const todayStr = getTodayISTDateStr();
  const tomorrowStr = getTomorrowISTDateStr();
  const wasExpired = isBookingExpired(booking);

  const [date, setDate] = useState(() => {
    const orig = booking.date || todayStr;
    if (wasExpired && orig < todayStr) return todayStr;
    return orig;
  });
  const [startTime, setStartTime] = useState(() => {
    const orig24 = to24HourTime(booking.startTime);
    if (wasExpired || isSlotInPast(booking.date || todayStr, orig24)) {
      return getNextAvailableSlot24();
    }
    return orig24;
  });
  const [duration, setDuration] = useState(() => Number(booking.duration || 60));
  const [mode, setMode] = useState(() => normalizeBookingMode(booking.mode));
  const [screenId, setScreenId] = useState(() =>
    String(booking.screen?._id || booking.screen || "")
  );
  const [customerName, setCustomerName] = useState(() => booking.customerName || "");
  const [phoneNumber, setPhoneNumber] = useState(() => booking.phoneNumber || "");
  const [totalAmount, setTotalAmount] = useState(() =>
    String(booking.totalAmount !== undefined ? booking.totalAmount : booking.estimatedCost || 0)
  );
  const [utr, setUtr] = useState(() => booking.utr || "");
  const [notes, setNotes] = useState(() => booking.notes || "");
  const [showDetails, setShowDetails] = useState(false);
  const [resendPass, setResendPass] = useState(false);

  const isGta6 = mode === "GTA 6";
  const suggestedCost = useMemo(
    () => calculateSessionCost(mode, duration, false),
    [calculateSessionCost, mode, duration]
  );

  const originalStart24 = to24HourTime(booking.startTime);
  const timeOrDateChanged = date !== booking.date || startTime !== originalStart24;
  const selectedSlotIsPast = isSlotInPast(date, startTime);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if ((timeOrDateChanged || wasExpired) && selectedSlotIsPast) {
      notify.error("Please pick an upcoming date and time slot (past slots are blocked).");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        date,
        startTime,
        duration: Number(duration),
        mode,
        screenId: screenId || undefined,
        customerName: customerName.trim(),
        phoneNumber: phoneNumber.trim(),
        totalAmount: totalAmount !== "" ? Number(totalAmount) : undefined,
        utr: utr.trim(),
        notes,
      };
      const res = await bookingService.updateBooking(booking._id, payload);
      notify.success(res?.message || "Booking updated");

      if (resendPass) {
        bookingService
          .resendTicket(booking._id)
          .then(() => notify.success("Updated WhatsApp pass sent"))
          .catch(() => notify.error("Saved, but WhatsApp pass resend failed"));
      }

      onSaved?.(res?.booking);
      onClose();
    } catch (err) {
      notify.error(err?.response?.data?.error || "Could not update booking");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form id="edit-booking-form" onSubmit={handleSubmit} className="space-y-4">
      {/* 1. Date */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="edit-booking-date"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sub"
          >
            <CalendarBlank size={12} />
            Date
          </label>
          <div className="flex items-center gap-1">
            {[
              { label: "Today", value: todayStr },
              { label: "Tomorrow", value: tomorrowStr },
            ].map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={() => setDate(pill.value)}
                className={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                  date === pill.value
                    ? "border-primary-cyan/50 bg-primary-cyan/15 text-primary-cyan"
                    : "border-white/[0.08] bg-[#070910] text-sub hover:text-main"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>
        <input
          id="edit-booking-date"
          type="date"
          min={todayStr}
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      {/* 2. Start Time */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="edit-booking-time"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sub"
          >
            <Clock size={12} />
            Start Time
          </label>
          <input
            id="edit-booking-time"
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className={`h-7 rounded-lg border border-white/[0.1] bg-[#070910] px-2 font-mono text-[11px] font-semibold text-main ${FOCUS}`}
          />
        </div>

        <div className="grid max-h-32 grid-cols-4 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-5">
          {QUICK_SLOTS.map((slot24) => {
            const isPast = isSlotInPast(date, slot24);
            const active = !isPast && startTime === slot24;
            return (
              <button
                key={slot24}
                type="button"
                disabled={isPast}
                title={isPast ? "Time slot has already passed" : `Select ${format12HourTime(slot24)}`}
                onClick={() => setStartTime(slot24)}
                className={`h-8 rounded-lg border font-mono text-[10px] font-semibold tabular-nums transition-colors ${FOCUS} ${
                  isPast
                    ? "cursor-not-allowed border-white/[0.04] bg-[#070910]/40 text-sub/35 line-through"
                    : active
                    ? "cursor-pointer border-primary-cyan/60 bg-primary-cyan/15 text-primary-cyan"
                    : "cursor-pointer border-white/[0.07] bg-[#070910] text-sub hover:border-white/[0.18] hover:text-main"
                }`}
              >
                {format12HourTime(slot24)}
              </button>
            );
          })}
        </div>
        {selectedSlotIsPast && (
          <p className="font-mono text-[10px] text-amber-300">
            Selected time has passed. Pick an upcoming slot above.
          </p>
        )}
      </div>

      {/* 3. Station */}
      {screens.length > 0 && (
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
            <DesktopTower size={12} />
            Station
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {screens.map((scr) => {
              const idStr = String(scr._id || scr.screenId);
              const active = screenId === idStr;
              const disabled = isGta6 && scr.type === "SimDrive";
              return (
                <button
                  key={idStr}
                  type="button"
                  disabled={disabled}
                  onClick={() => setScreenId(idStr)}
                  className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-colors ${FOCUS} ${
                    disabled
                      ? "cursor-not-allowed border-white/[0.05] bg-[#070910]/40 opacity-40"
                      : active
                      ? "cursor-pointer border-primary-cyan/60 bg-primary-cyan/12 text-main"
                      : "cursor-pointer border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.18] hover:text-main"
                  }`}
                >
                  <span className="truncate text-xs font-bold text-main">
                    {scr.name}
                  </span>
                  <span
                    className={`font-mono text-[9px] uppercase ${
                      scr.status === "occupied" ? "text-warning" : "text-available"
                    }`}
                  >
                    {scr.status === "occupied" ? "Busy" : "Free"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Duration & Mode */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
            Duration
          </span>
          <div className="grid grid-cols-5 gap-1">
            {DURATIONS.map((mins) => {
              const active = Number(duration) === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDuration(mins)}
                  className={`h-8 cursor-pointer rounded-lg border font-mono text-[10px] font-bold tabular-nums transition-colors ${
                    active
                      ? "border-primary-cyan/60 bg-primary-cyan/15 text-primary-cyan"
                      : "border-white/[0.08] bg-[#070910] text-sub hover:text-main"
                  }`}
                >
                  {mins >= 60 && mins % 60 === 0 ? `${mins / 60}h` : `${mins}m`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
            Mode
          </span>
          <div className="grid grid-cols-3 gap-1">
            {MODES.map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`h-8 cursor-pointer truncate rounded-lg border px-1.5 font-mono text-[10px] font-semibold transition-colors ${
                    active
                      ? m === "GTA 6"
                        ? "border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-300"
                        : "border-primary-cyan/60 bg-primary-cyan/15 text-primary-cyan"
                      : "border-white/[0.08] bg-[#070910] text-sub hover:text-main"
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Amount Paid (with 1-tap Sync Matrix Price) */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#070910] px-3 py-2.5">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Amount Paid
          </p>
          {suggestedCost > 0 && Number(totalAmount) !== suggestedCost && (
            <button
              type="button"
              onClick={() => setTotalAmount(String(suggestedCost))}
              className="mt-0.5 cursor-pointer font-mono text-[10px] font-semibold text-primary-cyan hover:underline"
            >
              Use matrix rate ({formatINR(suggestedCost)})
            </button>
          )}
        </div>
        <div className="relative w-28 shrink-0">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-sub">
            ₹
          </span>
          <input
            type="number"
            min="0"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            className={`h-8 w-full rounded-lg border border-white/[0.1] bg-[#0b0e17] pl-6 pr-2 text-right font-mono text-xs font-bold tabular-nums text-available ${FOCUS}`}
          />
        </div>
      </div>

      {/* 6. Collapsible Player Info & Notes */}
      <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]/70">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs font-semibold text-sub transition-colors hover:text-main"
        >
          <span>Player Name, Phone, UTR &amp; Notes</span>
          <CaretDown
            size={13}
            className={`transition-transform ${showDetails ? "rotate-180" : ""}`}
          />
        </button>

        {showDetails && (
          <div className="space-y-2.5 border-t border-white/[0.06] p-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-sub">
                  Player Name
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-sub">
                  Phone
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-sub">
                UTR / Payment Ref
              </label>
              <input
                type="text"
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="Optional UPI / transaction ref"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-sub">
                Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#0b0e17] px-3 py-2 text-xs text-main placeholder:text-sub/50 focus:border-primary-cyan focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* 7. Optional Resend WhatsApp Ticket */}
      <button
        type="button"
        role="switch"
        aria-checked={resendPass}
        onClick={() => setResendPass((v) => !v)}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
          resendPass
            ? "border-emerald-400/35 bg-emerald-400/[0.07] text-main"
            : "border-white/[0.07] bg-[#070910] text-sub hover:border-white/[0.16]"
        }`}
      >
        <span className="inline-flex items-center gap-2 font-medium">
          <WhatsappLogo size={15} weight="fill" className="text-emerald-400" />
          Re-send updated WhatsApp ticket to player
        </span>
        <span
          className={`grid size-4.5 place-items-center rounded-md border ${
            resendPass
              ? "border-emerald-400 bg-emerald-400 text-[#05070E]"
              : "border-white/[0.18] bg-[#0b0e17]"
          }`}
        >
          {resendPass && <Check size={11} weight="bold" />}
        </span>
      </button>
    </form>
  );
}

export default function EditBookingModal({
  isOpen,
  onClose,
  booking,
  screens = [],
  onSaved,
}) {
  const [submitting, setSubmitting] = useState(false);

  if (!booking) return null;
  const refCode = formatBookingRef(booking);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Edit / Reschedule Booking"
      description={`${booking.customerName}${refCode ? ` · ${refCode}` : ""}`}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`h-10 cursor-pointer rounded-xl border border-white/[0.1] bg-[#070910] px-4 text-xs font-semibold text-main transition-colors hover:border-white/[0.22] ${FOCUS}`}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="edit-booking-form"
            disabled={submitting}
            className={`${PRIMARY_BTN} px-4`}
          >
            <FloppyDisk size={14} weight="bold" />
            <span>{submitting ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      }
    >
      {isOpen && (
        <EditBookingForm
          key={`${booking._id}-${booking.updatedAt || ""}`}
          booking={booking}
          screens={screens}
          onSaved={onSaved}
          onClose={onClose}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}
    </Sheet>
  );
}
