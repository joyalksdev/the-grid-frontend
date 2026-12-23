// src/components/ui/TransferScreenModal.jsx - Mid-game station transfer (preserves timer, payment & linked booking)
import { useState } from "react";
import {
  ArrowsLeftRight,
  CheckCircle,
  DesktopTower,
  Gauge,
  WarningCircle,
} from "@phosphor-icons/react";
import Sheet, { PRIMARY_BTN, FOCUS } from "./Sheet";
import {
  bookingMatchesScreen,
  checkExtensionConflict,
  format12HourTime,
  normalizeBookingMode,
} from "../../utils/bookingSlots";

export default function TransferScreenModal({
  isOpen,
  onClose,
  screen,
  screens = [],
  todaysBookings = [],
  onConfirm,
}) {
  const [targetScreenId, setTargetScreenId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [nowMs] = useState(() => Date.now());

  const session = screen?.activeSession;
  if (!screen || !session) return null;

  const sourceId = screen.screenId || screen.id || screen._id;
  const normalizedMode = normalizeBookingMode(session.mode);
  const isGta6 = normalizedMode === "GTA 6";
  const isSimMode = normalizedMode === "SimDrive";
  const endMs = session.endTime ? new Date(session.endTime).getTime() : nowMs + 30 * 60000;
  const remainingMins = Math.max(1, Math.ceil((endMs - nowMs) / 60000));

  const handleConfirm = async () => {
    if (!targetScreenId || submitting) return;
    setSubmitting(true);
    try {
      await onConfirm(sourceId, targetScreenId);
      setTargetScreenId("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Transfer Active Session"
      description={`${session.player} · ${normalizedMode} · ~${remainingMins}m remaining`}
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
            <span>{submitting ? "Transferring..." : "Confirm Transfer"}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sub">Moving From</span>
            <span className="font-mono font-bold text-main">{screen.name}</span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="text-sub">Carries Over</span>
            <span className="font-mono text-[11px] font-semibold text-available">
              Timer · {session.isPrepaid ? "Prepaid Status" : "Billing"}
              {session.bookingId ? " · Booking Link" : ""}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
            Select Destination Station
          </p>

          <div className="space-y-2">
            {screens.map((scr) => {
              const scrKey = String(scr._id || scr.screenId);
              const isSource =
                String(scr._id || "") === String(screen._id || "") ||
                Number(scr.screenId) === Number(screen.screenId);
              const targetIsSim =
                scr.type === "SimDrive" || /simdrive/i.test(scr.name || "");
              const incompatible =
                (isGta6 && targetIsSim) || (isSimMode && !targetIsSim);
              const isBusy = scr.status === "occupied";

              // Check if remaining time conflicts with an upcoming booking on the target screen
              const targetBookings = todaysBookings.filter((b) =>
                bookingMatchesScreen(b, scr)
              );
              const conflict =
                !isSource && !isBusy && !incompatible
                  ? checkExtensionConflict(
                      nowMs,
                      remainingMins,
                      targetBookings,
                      session.bookingId || null,
                      nowMs
                    )
                  : null;

              const disabled = isSource || isBusy || incompatible || Boolean(conflict);
              const selected = targetScreenId === scrKey;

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
                      {targetIsSim ? (
                        <Gauge size={15} weight="duotone" />
                      ) : (
                        <DesktopTower size={15} weight="duotone" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-main">
                        {scr.name}
                        {isSource && (
                          <span className="ml-2 font-mono text-[10px] font-normal text-sub">
                            (Current)
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-[10px] text-sub">
                        {incompatible
                          ? isGta6
                            ? "GTA 6 cannot run on SimDrive"
                            : "SimDrive requires wheel rig"
                          : isBusy
                          ? `Occupied (${scr.activeSession?.player || "In Session"})`
                          : conflict
                          ? `Booked by ${conflict.booking.customerName} at ${format12HourTime(conflict.booking.startTime)}`
                          : "Free · Ready for instant transfer"}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {selected ? (
                      <CheckCircle size={18} weight="fill" className="text-primary-cyan" />
                    ) : conflict ? (
                      <span className="rounded-md border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-amber-300">
                        Booked
                      </span>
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
            {screen.name} unlocks immediately and the remaining timer continues uninterrupted on the new station without creating a duplicate log.
          </span>
        </div>
      </div>
    </Sheet>
  );
}
