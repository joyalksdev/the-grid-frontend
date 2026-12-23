// src/components/bookings/ReassignScreenModal.jsx - Move a confirmed/pending booking to another station
import { useState } from "react";
import { ArrowsLeftRight, CheckCircle, DesktopTower, WarningCircle } from "@phosphor-icons/react";
import Sheet, { PRIMARY_BTN, FOCUS } from "../ui/Sheet";
import { bookingService } from "../../services/bookingService";
import { notify } from "../../utils/toastController";
import { formatSlotWindow, formatBookingRef, normalizeBookingMode } from "../../utils/bookingSlots";

export default function ReassignScreenModal({
  isOpen,
  onClose,
  booking,
  screens = [],
  onSuccess,
}) {
  const [targetScreenId, setTargetScreenId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!booking) return null;

  const currentScreenObjId = String(booking.screen?._id || booking.screen || "");
  const isGta6 = normalizeBookingMode(booking.mode) === "GTA 6";
  const refCode = formatBookingRef(booking);

  const handleConfirm = async () => {
    if (!targetScreenId || submitting) return;
    setSubmitting(true);
    try {
      const res = await bookingService.reassignBookingScreen(booking._id, targetScreenId);
      notify.success(res?.message || "Station updated for booking");
      onSuccess?.(res?.booking);
      setTargetScreenId("");
      onClose();
    } catch (err) {
      notify.error(err?.response?.data?.error || "Could not move booking to that screen");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Move Booking to Another Screen"
      subtitle={`${booking.customerName}${refCode ? ` · ${refCode}` : ""} · ${formatSlotWindow(booking)}`}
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
            type="button"
            disabled={!targetScreenId || submitting}
            onClick={handleConfirm}
            className={`${PRIMARY_BTN} px-4`}
          >
            <ArrowsLeftRight size={14} weight="bold" />
            <span>{submitting ? "Moving..." : "Confirm Move"}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sub">Current Station</span>
            <span className="font-mono font-bold text-main">
              {booking.station || booking.screen?.name || "Station"}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="text-sub">Mode &amp; Duration</span>
            <span className="font-mono font-semibold text-main">
              {normalizeBookingMode(booking.mode)} · {booking.duration}m
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
            Select New Station
          </p>

          <div className="space-y-2">
            {screens.map((scr) => {
              const scrKey = String(scr._id || scr.screenId);
              const isCurrent =
                (scr._id && String(scr._id) === currentScreenObjId) ||
                String(scr.name || "").toLowerCase() ===
                  String(booking.station || "").toLowerCase();
              const isRestricted = isGta6 && scr.type === "SimDrive";
              const disabled = isCurrent || isRestricted;
              const selected = targetScreenId === scrKey;
              const isBusy = scr.status === "occupied";

              return (
                <button
                  key={scrKey}
                  type="button"
                  disabled={disabled}
                  onClick={() => setTargetScreenId(scrKey)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all ${FOCUS} ${
                    disabled
                      ? "cursor-not-allowed border-white/[0.05] bg-[#070910]/40 opacity-45"
                      : selected
                      ? "cursor-pointer border-primary-cyan/70 bg-primary-cyan/[0.09] shadow-[inset_0_1px_0_0_rgba(34,211,238,0.2)]"
                      : "cursor-pointer border-white/[0.08] bg-[#070910] hover:border-white/[0.2]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-lg border ${
                        selected
                          ? "border-primary-cyan/40 bg-primary-cyan/15 text-primary-cyan"
                          : "border-white/[0.08] bg-[#0b0e17] text-sub"
                      }`}
                    >
                      <DesktopTower size={15} weight="duotone" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-main">
                        {scr.name}
                        {isCurrent && (
                          <span className="ml-2 font-mono text-[10px] font-normal text-sub">
                            (Current)
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-[10px] text-sub">
                        {scr.type}
                        {isRestricted
                          ? " · Not compatible with GTA 6"
                          : isBusy
                          ? ` · Occupied (${scr.activeSession?.player || "In Session"})`
                          : " · Free right now"}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {selected ? (
                      <CheckCircle size={18} weight="fill" className="text-primary-cyan" />
                    ) : isBusy ? (
                      <span className="rounded-md border border-warning/30 bg-warning/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-warning">
                        Busy
                      </span>
                    ) : !disabled ? (
                      <span className="rounded-md border border-available/30 bg-available/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-available">
                        Free
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] text-sub">
          <WarningCircle size={14} className="mt-0.5 shrink-0 text-primary-cyan" />
          <span>
            Conflicts on the new station are checked automatically, and the Screen Card lock moves live across all staff devices.
          </span>
        </div>
      </div>
    </Sheet>
  );
}
