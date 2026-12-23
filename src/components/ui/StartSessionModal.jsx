// src/components/ui/StartSessionModal.jsx
import { useState, useMemo } from "react";
import {
  ArrowRight,
  BookmarkSimple,
  CheckCircle,
  Clock,
  Receipt,
  Tag,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { usePricing } from "../../context/PricingContext";
import { formatINR } from "../../utils/format";
import {
  checkWalkInOverlap,
  format12HourTime,
  formatBookingRef,
  normalizeBookingMode,
} from "../../utils/bookingSlots";
import Sheet, { OptionCard, INPUT_CLASS, PRIMARY_BTN, FOCUS } from "./Sheet";
import PriceCalculator, { formatMinutes } from "./PriceCalculator";

const MODE_OPTIONS = [
  { value: "SimDrive", label: "SimDrive", detail: "Wheel Setup", simOnly: true },
  { value: "Single", label: "Single", detail: "1 Player" },
  { value: "Dual", label: "Dual", detail: "2 Players" },
  { value: "Triple", label: "Triple", detail: "3 Players" },
  { value: "Big", label: "Big Mode", detail: "4 Players" },
  { value: "GTA 6", label: "GTA 6", detail: "1 Player", isGta6: true },
];

const COLS = { 3: "grid-cols-3", 4: "grid-cols-4" };

function getPlayersCount(selectedMode) {
  if (
    selectedMode === "SimDrive" ||
    selectedMode === "Single" ||
    selectedMode === "GTA 6" ||
    selectedMode === "GTA6_Launch"
  )
    return 1;
  if (selectedMode === "Dual") return 2;
  if (selectedMode === "Triple") return 3;
  if (selectedMode === "Party") return 7;
  return 4;
}

function getInitialDuration(matrix, defaultMode) {
  const sessionTable = matrix?.[defaultMode]?.sessions || {};
  const keys = Object.keys(sessionTable).map(Number).sort((a, b) => a - b);
  return keys.includes(30) ? 30 : keys[0] || 30;
}

function StartSessionForm({
  screenIdentifier,
  isSimDriveScreen,
  screenBookings = [],
  onSubmit,
  collectNow,
  onToggleCollectNow,
  submitting,
}) {
  const { matrix, calculateSessionPricing } = usePricing();

  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [player, setPlayer] = useState("");
  const [mode, setMode] = useState(() =>
    isSimDriveScreen ? "SimDrive" : "Single"
  );
  const [duration, setDuration] = useState(() =>
    getInitialDuration(matrix, isSimDriveScreen ? "SimDrive" : "Single")
  );
  const [custom, setCustom] = useState(null);
  // null = auto-pick best offer; "none" = skip offer; offerId = specific offer
  const [preferredOfferId, setPreferredOfferId] = useState(null);

  const selectedBooking = useMemo(
    () =>
      selectedBookingId
        ? screenBookings.find((b) => String(b._id) === String(selectedBookingId)) || null
        : null,
    [screenBookings, selectedBookingId]
  );

  const availableDurations = useMemo(() => {
    const sessionTable = matrix?.[mode]?.sessions || {};
    const keys = Object.keys(sessionTable).map(Number).sort((a, b) => a - b);
    return keys.length > 0 ? keys : [15, 30, 60];
  }, [matrix, mode]);

  const isCustom = duration === "custom";

  const pricingBreakdown = useMemo(() => {
    if (selectedBooking) {
      const bookingTotal = Number(
        selectedBooking.totalAmount !== undefined
          ? selectedBooking.totalAmount
          : selectedBooking.estimatedCost || 0
      );
      const mins = Number(selectedBooking.duration || 60);
      return {
        basePrice: bookingTotal,
        finalPrice: bookingTotal,
        discountAmount: 0,
        bonusMinutes: 0,
        billedMinutes: mins,
        totalMinutes: mins,
        activeOffer: null,
        matchingOffers: [],
        hasDiscount: false,
        hasBonusTime: false,
        hasOffer: false,
      };
    }

    if (isCustom) {
      const mins = custom?.minutes || 0;
      const bonus = custom?.bonusMinutes || 0;
      const base = custom?.baseCost ?? custom?.cost ?? 0;
      const finalP = custom?.cost ?? 0;
      const disc = Math.max(0, base - finalP);
      return {
        basePrice: base,
        finalPrice: finalP,
        discountAmount: disc,
        bonusMinutes: bonus,
        billedMinutes: mins,
        totalMinutes: mins + bonus,
        activeOffer: custom?.activeOffer || null,
        matchingOffers: custom?.matchingOffers || [],
        hasDiscount: disc > 0,
        hasBonusTime: bonus > 0,
        hasOffer: Boolean(custom?.activeOffer),
      };
    }

    const res = calculateSessionPricing(mode, duration, false, preferredOfferId);
    return {
      ...res,
      billedMinutes: Number(duration) || 0,
      totalMinutes: (Number(duration) || 0) + (res.bonusMinutes || 0),
    };
  }, [
    selectedBooking,
    isCustom,
    custom,
    mode,
    duration,
    preferredOfferId,
    calculateSessionPricing,
  ]);

  const walkInOverlap = useMemo(() => {
    if (selectedBooking || !screenBookings.length) return null;
    return checkWalkInOverlap(pricingBreakdown.totalMinutes, screenBookings);
  }, [selectedBooking, pricingBreakdown.totalMinutes, screenBookings]);

  const modes = MODE_OPTIONS.filter((o) => !o.simOnly || isSimDriveScreen);

  const handleSelectBooking = (booking) => {
    if (!booking) {
      setSelectedBookingId(null);
      setPlayer("");
      return;
    }
    const normalizedMode = normalizeBookingMode(booking.mode);
    setSelectedBookingId(booking._id);
    setPlayer(booking.customerName || "");
    setMode(normalizedMode);
    const dur = Number(booking.duration || 60);
    const modeKeys = Object.keys(matrix?.[normalizedMode]?.sessions || {}).map(Number);
    if (modeKeys.includes(dur)) {
      setDuration(dur);
    } else {
      setDuration("custom");
      setCustom({
        minutes: dur,
        bonusMinutes: 0,
        totalMinutes: dur,
        cost: Number(
          booking.totalAmount !== undefined ? booking.totalAmount : booking.estimatedCost || 0
        ),
        baseCost: Number(
          booking.totalAmount !== undefined ? booking.totalAmount : booking.estimatedCost || 0
        ),
      });
    }
  };

  const handleModeChange = (value) => {
    setMode(value);
    setPreferredOfferId(null);
    const newKeys = Object.keys(matrix?.[value]?.sessions || {})
      .map(Number)
      .sort((a, b) => a - b);
    if (!isCustom && newKeys.length > 0 && !newKeys.includes(Number(duration))) {
      setDuration(newKeys.includes(30) ? 30 : newKeys[0] || 30);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting || walkInOverlap) return;
    if (isCustom && pricingBreakdown.billedMinutes <= 0) return;

    const finalCost = pricingBreakdown.finalPrice > 0 ? pricingBreakdown.finalPrice : 0;
    const finalMinutes = pricingBreakdown.totalMinutes > 0 ? pricingBreakdown.totalMinutes : 30;

    const now = new Date();
    const endTime = new Date(now.getTime() + finalMinutes * 60 * 1000);

    onSubmit({
      screenId: screenIdentifier,
      player: player.trim() || selectedBooking?.customerName || "Guest",
      mode,
      playersCount: getPlayersCount(mode),
      duration: finalMinutes,
      cost: finalCost,
      baseCost: pricingBreakdown.basePrice,
      bonusMinutes: pricingBreakdown.bonusMinutes || 0,
      offerId: pricingBreakdown.activeOffer?._id || null,
      offerTitle: pricingBreakdown.activeOffer?.title || null,
      startTime: now.toISOString(),
      endTime: endTime.toISOString(),
      bookingId: selectedBooking ? selectedBooking._id : undefined,
      openEarlyPayment: selectedBooking ? false : collectNow,
    });
  };

  const matchingOffers = pricingBreakdown.matchingOffers || [];
  const offerSkipped = preferredOfferId === "none";

  return (
    <form
      id="start-session-form"
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      {/* Link to Today's Confirmed Booking on this Screen */}
      {screenBookings.length > 0 && (
        <div className="space-y-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.04] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
              <BookmarkSimple size={12} weight="fill" />
              Booked Today on This Screen
            </span>
            {selectedBooking && (
              <button
                type="button"
                onClick={() => handleSelectBooking(null)}
                className="cursor-pointer font-mono text-[10px] font-semibold text-sub hover:text-main"
              >
                Switch to Walk-In
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {screenBookings.map((b) => {
              const active = String(selectedBookingId) === String(b._id);
              const refCode = formatBookingRef(b);
              return (
                <button
                  key={b._id}
                  type="button"
                  onClick={() => handleSelectBooking(active ? null : b)}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-all ${FOCUS} ${
                    active
                      ? "border-primary-cyan/60 bg-primary-cyan/15 text-main"
                      : "border-white/[0.1] bg-[#070910] text-sub hover:border-amber-400/40 hover:text-main"
                  }`}
                >
                  <span className="font-semibold text-main">{b.customerName}</span>
                  <span className="font-mono text-[10px] text-amber-300">
                    {format12HourTime(b.startTime)}
                  </span>
                  <span className="font-mono text-[10px] text-sub">
                    {normalizeBookingMode(b.mode)} {b.duration}m
                  </span>
                  {refCode && (
                    <span className="font-mono text-[9px] text-sub/80">{refCode}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedBooking && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-available/30 bg-available/[0.07] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-available">
            <CheckCircle size={14} weight="fill" />
            Starting for {selectedBooking.customerName} (Booking Linked · Prepaid)
          </span>
          <span className="font-mono text-[11px] font-bold text-available">
            {formatINR(pricingBreakdown.finalPrice)}
          </span>
        </div>
      )}

      {walkInOverlap && (
        <div className="flex items-start gap-2 rounded-xl border border-occupied/40 bg-occupied/[0.09] px-3 py-2 text-[11px] text-rose-200">
          <WarningCircle size={15} weight="fill" className="mt-0.5 shrink-0 text-occupied" />
          <span>
            Cannot start {pricingBreakdown.totalMinutes}m walk-in (overlaps{" "}
            <strong className="text-main">{walkInOverlap.booking.customerName}</strong>&apos;s{" "}
            {format12HourTime(walkInOverlap.booking.startTime)} booking
            {walkInOverlap.minsUntilStart > 0
              ? `, starts in ${walkInOverlap.minsUntilStart}m`
              : ", active now"}
            ). Pick a shorter duration, skip bonus time, or tap their booking above.
          </span>
        </div>
      )}

      <div>
        <label
          htmlFor="start-player-name"
          className="mb-1.5 block text-xs font-medium text-main"
        >
          Player Name
        </label>
        <input
          id="start-player-name"
          name="player"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={player}
          onChange={(e) => setPlayer(e.target.value)}
          placeholder="e.g., Rahul (optional, defaults to Guest)"
          className={INPUT_CLASS}
        />
      </div>

      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-main">
          Gaming Mode
        </legend>
        <div
          className={`grid gap-2 ${
            modes.length >= 4 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-3"
          }`}
        >
          {modes.map((o) => (
            <OptionCard
              key={`mode-option-${o.value}`}
              name="start-mode"
              value={o.value}
              variant={o.isGta6 ? "gta6" : "default"}
              checked={mode === o.value}
              onChange={() => handleModeChange(o.value)}
            >
              {o.isGta6 ? (
                <span className="inline-flex items-center justify-center gap-1.5">
                  <img
                    src="/gta-6-logo.png"
                    alt="GTA 6"
                    className="h-4 w-auto object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <span className="text-xs font-bold text-fuchsia-300">
                    {o.label}
                  </span>
                </span>
              ) : (
                <span className="text-xs font-semibold">{o.label}</span>
              )}
              <span className="text-[11px] text-sub">{o.detail}</span>
            </OptionCard>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-main">
          Duration
        </legend>
        <div
          className={`grid gap-2 ${
            COLS[availableDurations.length + 1] || "grid-cols-4"
          }`}
        >
          {availableDurations.map((mins) => {
            const tierPricing = !selectedBooking
              ? calculateSessionPricing(mode, mins, false, null)
              : null;
            const checkMins = mins;
            const blockedByBooking =
              !selectedBooking &&
              Boolean(checkWalkInOverlap(checkMins, screenBookings));

            const hasDeal = !blockedByBooking && tierPricing?.hasOffer;
            const dealBadge = tierPricing?.hasDiscount && tierPricing?.hasBonusTime
              ? `-₹${tierPricing.discountAmount} +${tierPricing.bonusMinutes}m`
              : tierPricing?.hasBonusTime
              ? `+${tierPricing.bonusMinutes}m FREE`
              : tierPricing?.hasDiscount
              ? `-₹${tierPricing.discountAmount}`
              : null;

            return (
              <OptionCard
                key={`dur-option-${mins}`}
                name="start-duration"
                value={mins}
                disabled={blockedByBooking}
                checked={!blockedByBooking && duration === mins}
                onChange={() => {
                  if (!blockedByBooking) {
                    setDuration(mins);
                    setPreferredOfferId(null);
                  }
                }}
              >
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    blockedByBooking ? "line-through opacity-50" : ""
                  }`}
                >
                  {mins >= 60 && mins % 60 === 0
                    ? `${mins / 60}\u00A0hr`
                    : `${mins}\u00A0min`}
                </span>
                {blockedByBooking ? (
                  <span className="font-mono text-[9px] font-bold uppercase text-amber-300">
                    Booked
                  </span>
                ) : hasDeal && dealBadge ? (
                  <span className="font-mono text-[9px] font-bold text-available">
                    {dealBadge}
                  </span>
                ) : tierPricing?.basePrice > 0 ? (
                  <span className="font-mono text-[10px] text-sub tabular-nums">
                    {formatINR(tierPricing.basePrice)}
                  </span>
                ) : null}
              </OptionCard>
            );
          })}
          <OptionCard
            key="dur-option-custom"
            name="start-duration"
            value="custom"
            checked={isCustom}
            onChange={() => {
              setDuration("custom");
              setPreferredOfferId(null);
            }}
          >
            <span className="text-xs font-semibold">Custom</span>
            <span className="font-mono text-[10px] text-sub">Any min</span>
          </OptionCard>
        </div>
      </fieldset>

      {isCustom && (
        <PriceCalculator
          mode={mode}
          preferredOfferId={preferredOfferId}
          allowPriceOverride={true}
          onChange={setCustom}
        />
      )}

      {/* Active Offer Control Bar (Auto-applied best deal with 1-tap Skip / Switch) */}
      {!selectedBooking && matchingOffers.length > 0 && (
        <div
          className={`space-y-2 rounded-xl border p-3 transition-colors ${
            offerSkipped
              ? "border-white/[0.08] bg-[#070910]"
              : "border-available/30 bg-available/[0.06]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Tag
                size={13}
                weight="fill"
                className={offerSkipped ? "text-sub" : "text-available"}
              />
              <span
                className={`truncate font-mono text-[10px] font-bold uppercase tracking-wider ${
                  offerSkipped ? "text-sub" : "text-available"
                }`}
              >
                {offerSkipped
                  ? "Offer Skipped"
                  : pricingBreakdown.activeOffer?.title || "Offer Applied"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setPreferredOfferId(offerSkipped ? null : "none")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${FOCUS} ${
                offerSkipped
                  ? "border-available/40 bg-available/10 text-available hover:bg-available/20"
                  : "border-white/[0.1] bg-[#0b0e17] text-sub hover:border-white/[0.2] hover:text-main"
              }`}
            >
              {offerSkipped ? (
                "Apply Offer"
              ) : (
                <>
                  <X size={10} weight="bold" /> Skip
                </>
              )}
            </button>
          </div>

          {/* Switcher if multiple offers qualify */}
          {!offerSkipped && matchingOffers.length > 1 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {matchingOffers.map((item) => {
                const isSelected =
                  String(pricingBreakdown.activeOffer?._id) ===
                  String(item.offer._id);
                return (
                  <button
                    key={item.offer._id}
                    type="button"
                    onClick={() => setPreferredOfferId(item.offer._id)}
                    className={`cursor-pointer rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                      isSelected
                        ? "border-available/50 bg-available/15 text-available"
                        : "border-white/[0.08] bg-[#0b0e17] text-sub hover:text-main"
                    }`}
                  >
                    {item.offer.title}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Amazon-style Session Total Box */}
      <div className="space-y-1.5 rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-medium text-sub">Session Total</span>
            {pricingBreakdown.hasBonusTime && (
              <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold text-primary-cyan">
                <Clock size={11} weight="bold" />
                {formatMinutes(pricingBreakdown.billedMinutes)} +{" "}
                {pricingBreakdown.bonusMinutes}m FREE ={" "}
                {formatMinutes(pricingBreakdown.totalMinutes)}
              </p>
            )}
          </div>

          <div className="flex flex-col items-end">
            <div className="flex items-baseline gap-2">
              {pricingBreakdown.hasDiscount && (
                <span className="font-mono text-sm font-medium text-sub/60 line-through tabular-nums">
                  {formatINR(pricingBreakdown.basePrice)}
                </span>
              )}
              <span className="font-mono text-xl font-bold tabular-nums text-available">
                {formatINR(pricingBreakdown.finalPrice)}
              </span>
            </div>
            {pricingBreakdown.hasDiscount && (
              <span className="mt-0.5 rounded bg-available/15 px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-wider text-available">
                Save {formatINR(pricingBreakdown.discountAmount)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Early Payment Toggle (hidden when linked booking is already prepaid) */}
      {!selectedBooking && (
        <button
          type="button"
          role="switch"
          aria-checked={collectNow}
          onClick={onToggleCollectNow}
          className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150 touch-manipulation ${FOCUS} ${
            collectNow
              ? "border-available/35 bg-available/[0.07]"
              : "border-white/[0.08] bg-[#070910] hover:border-white/[0.16]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-lg border transition-colors ${
                collectNow
                  ? "border-available/30 bg-available/15 text-available"
                  : "border-white/[0.07] bg-white/[0.03] text-sub"
              }`}
            >
              <Receipt size={16} weight="duotone" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-main">
                Payment Received Early
              </p>
              <p className="truncate text-[11px] text-sub">
                Open payment &amp; discount sheet right after starting
              </p>
            </div>
          </div>

          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
              collectNow
                ? "border-available/45 bg-available/25"
                : "border-white/[0.12] bg-[#0b0e17]"
            }`}
          >
            <span
              className={`inline-block size-3.5 rounded-full transition-transform ${
                collectNow
                  ? "translate-x-4 bg-available"
                  : "translate-x-0.5 bg-sub/60"
              }`}
            />
          </span>
        </button>
      )}
    </form>
  );
}

export default function StartSessionModal({
  screen,
  screenBookings = [],
  isOpen,
  onClose,
  onSubmit,
  modalKey = 0,
}) {
  const [collectNowByKey, setCollectNowByKey] = useState({ key: null, value: false });
  const [submitting, setSubmitting] = useState(false);

  const screenIdentifier = screen?.screenId || screen?.id || screen?._id;
  const instanceKey = `${screenIdentifier ?? "none"}-${modalKey}`;
  const collectNow =
    collectNowByKey.key === instanceKey ? collectNowByKey.value : false;

  const isSimDriveScreen =
    Number(screenIdentifier) === 3 ||
    screen?.type?.toLowerCase() === "simdrive" ||
    screen?.type?.toLowerCase().includes("hybrid");

  const handleToggleCollectNow = () => {
    setCollectNowByKey({
      key: instanceKey,
      value: !collectNow,
    });
  };

  const handleFormSubmit = async (payload) => {
    try {
      setSubmitting(true);
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Start Session"
      description={screen?.name}
      footer={
        <button
          type="submit"
          form="start-session-form"
          disabled={submitting}
          className={
            collectNow
              ? `flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-available text-xs font-bold text-[#05070E] shadow-[0_1px_0_0_rgba(255,255,255,0.28)_inset] cursor-pointer touch-manipulation transition-[filter,transform,opacity] duration-150 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS} focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e17]`
              : PRIMARY_BTN
          }
        >
          {submitting ? (
            "Starting..."
          ) : collectNow ? (
            <>
              Start &amp; Record Payment
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </>
          ) : (
            "Start Session"
          )}
        </button>
      }
    >
      {isOpen && screen && (
        <StartSessionForm
          key={instanceKey}
          screenIdentifier={screenIdentifier}
          isSimDriveScreen={isSimDriveScreen}
          screenBookings={screenBookings}
          onSubmit={handleFormSubmit}
          collectNow={collectNow}
          onToggleCollectNow={handleToggleCollectNow}
          submitting={submitting}
        />
      )}
    </Sheet>
  );
}
