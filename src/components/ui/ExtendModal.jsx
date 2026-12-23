// src/components/ui/ExtendModal.jsx - Smart booking-aware session extension sheet
import { useState, useMemo } from "react";
import { ArrowsLeftRight, LockKey, WarningCircle } from "@phosphor-icons/react";
import { usePricing } from "../../context/PricingContext";
import { formatINR } from "../../utils/format";
import {
  checkExtensionConflict,
  format12HourTime,
  getNextBlockingBooking,
} from "../../utils/bookingSlots";
import Sheet, { OptionCard, PRIMARY_BTN, FOCUS } from "./Sheet";
import PriceCalculator from "./PriceCalculator";

const DEFAULT_EXTENSIONS = { 15: 50, 30: 80, 60: 130 };
const COLS = { 3: "grid-cols-3", 4: "grid-cols-4" };

function ExtendForm({
  screen,
  screenBookings = [],
  onConfirm,
  onTransferRequested,
  submitting,
}) {
  const { matrix, calculateSessionCost } = usePricing();

  const session = screen?.activeSession;
  const rawMode = session?.mode || "Single";
  const mode =
    rawMode === "GTA6_Launch" || rawMode === "GTA6" ? "GTA 6" : rawMode;

  const extensionOptions =
    matrix[mode]?.extensions ||
    matrix.GTA6_Launch?.extensions ||
    DEFAULT_EXTENSIONS;
  const optionKeys = Object.keys(extensionOptions);

  const [nowMs] = useState(() => Date.now());
  const currentEndMs = session?.endTime
    ? new Date(session.endTime).getTime()
    : nowMs;
  const excludeBookingId = session?.bookingId || null;

  // Next confirmed booking on this screen after current end time
  const nextBookingInfo = useMemo(
    () =>
      getNextBlockingBooking(
        screenBookings,
        Math.max(nowMs, currentEndMs),
        excludeBookingId
      ),
    [screenBookings, nowMs, currentEndMs, excludeBookingId]
  );

  // Pick the first non-conflicting extension option by default
  const [selectedMinutes, setSelectedMinutes] = useState(() => {
    const keys = optionKeys.map(Number).sort((a, b) => a - b);
    const preferred = keys.includes(30) ? [30, ...keys] : keys;
    for (const mins of preferred) {
      if (!checkExtensionConflict(currentEndMs, mins, screenBookings, excludeBookingId, nowMs)) {
        return mins;
      }
    }
    return keys[0] || 30;
  });
  const [custom, setCustom] = useState(null);

  const isCustom = selectedMinutes === "custom";
  const additionalMinutes = isCustom ? custom?.minutes || 0 : selectedMinutes;
  const additionalCost = isCustom
    ? custom?.cost || 0
    : calculateSessionCost(mode, selectedMinutes, true);

  const activeConflict = useMemo(() => {
    if (!additionalMinutes || additionalMinutes <= 0) return null;
    return checkExtensionConflict(
      currentEndMs,
      additionalMinutes,
      screenBookings,
      excludeBookingId,
      nowMs
    );
  }, [currentEndMs, additionalMinutes, screenBookings, excludeBookingId, nowMs]);

  const isBlocked = Boolean(activeConflict);

  const allStandardBlocked = optionKeys.every((m) =>
    Boolean(checkExtensionConflict(currentEndMs, Number(m), screenBookings, excludeBookingId, nowMs))
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting || isBlocked) return;
    if (
      !additionalMinutes ||
      additionalMinutes <= 0 ||
      !additionalCost ||
      additionalCost <= 0
    ) {
      return;
    }

    onConfirm({
      screenId: screen.screenId || screen.id || screen._id,
      additionalMinutes,
      additionalCost,
    });
  };

  return (
    <form id="extend-form" onSubmit={handleSubmit} className="space-y-4">
      {/* Smart Upcoming Booking Awareness Banner */}
      {nextBookingInfo && (
        <div
          className={`space-y-2.5 rounded-xl border p-3 text-xs ${
            allStandardBlocked || isBlocked
              ? "border-amber-400/40 bg-amber-400/[0.07]"
              : "border-white/[0.1] bg-[#070910]"
          }`}
        >
          <div className="flex items-start gap-2">
            {allStandardBlocked || isBlocked ? (
              <LockKey
                size={15}
                weight="fill"
                className="mt-0.5 shrink-0 text-amber-300"
              />
            ) : (
              <WarningCircle
                size={15}
                weight="fill"
                className="mt-0.5 shrink-0 text-primary-cyan"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-main">
                {screen.name} is booked by{" "}
                <span className="text-amber-200">
                  {nextBookingInfo.booking.customerName}
                </span>{" "}
                at {format12HourTime(nextBookingInfo.booking.startTime)}
              </p>
              <p className="mt-0.5 text-[11px] text-sub">
                {nextBookingInfo.freeMinutesBefore > 0
                  ? `Max ${nextBookingInfo.freeMinutesBefore}m available before this booking starts. Longer options are locked.`
                  : "No extension time remains on this station without overlapping the booking."}
              </p>
            </div>
          </div>

          {onTransferRequested && (
            <button
              type="button"
              onClick={onTransferRequested}
              className={`inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-primary-cyan/35 bg-primary-cyan/12 px-3 font-mono text-[11px] font-bold text-primary-cyan transition-colors hover:bg-primary-cyan/20 ${FOCUS}`}
            >
              <ArrowsLeftRight size={13} weight="bold" />
              <span>Transfer {session.player} to a Free Screen</span>
            </button>
          )}
        </div>
      )}

      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-main">
          Additional Duration
        </legend>
        <div
          className={`grid gap-2 ${COLS[optionKeys.length + 1] || "grid-cols-4"}`}
        >
          {optionKeys.map((minsStr) => {
            const mins = Number(minsStr);
            const cost = extensionOptions[mins];
            const conflict = checkExtensionConflict(
              currentEndMs,
              mins,
              screenBookings,
              excludeBookingId,
              nowMs
            );
            const blocked = Boolean(conflict);

            return (
              <OptionCard
                key={`ext-option-${mins}`}
                name="extend-minutes"
                value={mins}
                disabled={blocked}
                checked={!blocked && selectedMinutes === mins}
                onChange={() => !blocked && setSelectedMinutes(mins)}
              >
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    blocked ? "line-through opacity-50" : ""
                  }`}
                >
                  +{mins}&nbsp;min
                </span>
                {blocked ? (
                  <span className="font-mono text-[9px] font-bold uppercase text-amber-300">
                    Booked
                  </span>
                ) : (
                  <span className="font-mono text-[11px] tabular-nums text-sub">
                    {formatINR(cost)}
                  </span>
                )}
              </OptionCard>
            );
          })}
          <OptionCard
            key="ext-option-custom"
            name="extend-minutes"
            value="custom"
            disabled={nextBookingInfo && nextBookingInfo.freeMinutesBefore < 5}
            checked={isCustom}
            onChange={() => setSelectedMinutes("custom")}
          >
            <span className="text-xs font-semibold">Custom</span>
          </OptionCard>
        </div>
      </fieldset>

      {isCustom && (
        <PriceCalculator mode={mode} isExtension onChange={setCustom} />
      )}

      {isBlocked && (
        <p className="rounded-xl border border-occupied/35 bg-occupied/10 px-3 py-2 font-mono text-[11px] font-semibold text-occupied">
          Blocked: +{additionalMinutes}m overlaps {activeConflict.booking.customerName}&apos;s{" "}
          {format12HourTime(activeConflict.booking.startTime)} booking.
        </p>
      )}

      <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#070910] p-3.5">
        <span className="text-xs text-sub">Additional Fee</span>
        <span className="font-mono text-xl font-bold tabular-nums text-available">
          {formatINR(additionalCost)}
        </span>
      </div>

      {/* Inline Submit Action inside form so disabled state tracks conflict accurately */}
      <button
        type="submit"
        disabled={submitting || isBlocked || !additionalMinutes || additionalMinutes <= 0}
        className={PRIMARY_BTN}
      >
        {submitting
          ? "Extending..."
          : isBlocked
          ? "Blocked by Upcoming Booking"
          : "Confirm Extension"}
      </button>
    </form>
  );
}

export default function ExtendModal({
  screen,
  screenBookings = [],
  isOpen,
  onClose,
  onConfirm,
  onTransferRequested,
  modalKey = 0,
}) {
  const [submitting, setSubmitting] = useState(false);
  const session = screen?.activeSession;
  const screenIdentifier = screen?.screenId || screen?.id || screen?._id;

  const handleConfirm = async (payload) => {
    try {
      setSubmitting(true);
      await onConfirm(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen && !!session}
      onClose={onClose}
      title="Extend Session"
      description={
        session ? `${screen.name} · ${session.player}` : screen?.name
      }
    >
      {isOpen && session && (
        <ExtendForm
          key={`${screenIdentifier ?? "none"}-${modalKey}`}
          screen={screen}
          screenBookings={screenBookings}
          onConfirm={handleConfirm}
          onTransferRequested={onTransferRequested}
          submitting={submitting}
        />
      )}
    </Sheet>
  );
}
