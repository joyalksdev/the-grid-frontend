// src/components/pricing/OfferFormSheet.jsx - Clean Offer Maker sheet paired with Pricing Matrix
import { useMemo, useState } from "react";
import {
  Clock,
  Sparkle,
  Tag,
  CalendarBlank,
  Lightning,
} from "@phosphor-icons/react";
import Sheet, { FOCUS, INPUT_CLASS, PRIMARY_BTN } from "../ui/Sheet";
import { Segmented, formatMinutes } from "../ui/PriceCalculator";
import { computeOfferBenefit } from "../../utils/offerPricing";
import { formatINR } from "../../utils/format";

const DAYS = [
  { id: 1, label: "Mon" },
  { id: 2, label: "Tue" },
  { id: 3, label: "Wed" },
  { id: 4, label: "Thu" },
  { id: 5, label: "Fri" },
  { id: 6, label: "Sat" },
  { id: 0, label: "Sun" },
];

const QUICK_PRESETS = [
  {
    label: "1 Hr + 15m Free",
    data: {
      title: "Hour Power Bonus",
      subtitle: "Book 1 hour and get 15 minutes free",
      applicableModes: [],
      minDuration: 60,
      discountType: "none",
      discountValue: 0,
      bonusMinutes: 15,
      repeatPerBlock: false,
      applyToExtensions: false,
    },
  },
  {
    label: "Squad 4P Deal",
    data: {
      title: "Squad Hour Deal",
      subtitle: "4 players for 1 hour: ₹30 off + 30 min free",
      applicableModes: ["Big"],
      minDuration: 60,
      discountType: "flat",
      discountValue: 30,
      bonusMinutes: 30,
      repeatPerBlock: false,
      applyToExtensions: false,
    },
  },
];

function SwitchRow({ label, description, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${FOCUS} ${
        checked
          ? "border-primary-cyan/35 bg-primary-cyan/[0.06]"
          : "border-white/[0.08] bg-[#070910] hover:border-white/[0.15]"
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-main">{label}</p>
        <p className="mt-0.5 text-[11px] text-sub">{description}</p>
      </div>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
          checked
            ? "border-primary-cyan/50 bg-primary-cyan/25"
            : "border-white/[0.12] bg-[#0b0e17]"
        }`}
      >
        <span
          className={`inline-block size-3.5 rounded-full transition-transform ${
            checked
              ? "translate-x-4 bg-primary-cyan"
              : "translate-x-0.5 bg-sub/60"
          }`}
        />
      </span>
    </button>
  );
}

function toDateInput(val) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function OfferFormInner({
  initialOffer,
  modeKeys,
  matrix,
  onSave,
}) {
  const isEditing = Boolean(initialOffer?._id);

  const [title, setTitle] = useState(initialOffer?.title || "");
  const [subtitle, setSubtitle] = useState(initialOffer?.subtitle || "");
  const [applicableModes, setApplicableModes] = useState(
    initialOffer?.applicableModes || []
  );
  const [minDuration, setMinDuration] = useState(
    initialOffer?.minDuration !== undefined ? Number(initialOffer.minDuration) : 60
  );
  const [discountType, setDiscountType] = useState(() => {
    if (Number(initialOffer?.discountValue) > 0 && initialOffer?.discountType) {
      return initialOffer.discountType;
    }
    return "none";
  });
  const [discountValue, setDiscountValue] = useState(
    initialOffer?.discountValue !== undefined ? String(initialOffer.discountValue) : ""
  );
  const [bonusMinutes, setBonusMinutes] = useState(
    initialOffer?.bonusMinutes !== undefined ? String(initialOffer.bonusMinutes) : "0"
  );
  const [repeatPerBlock, setRepeatPerBlock] = useState(
    Boolean(initialOffer?.repeatPerBlock)
  );
  const [applyToExtensions, setApplyToExtensions] = useState(
    Boolean(initialOffer?.applyToExtensions)
  );
  const isActive =
    initialOffer?.isActive !== undefined ? Boolean(initialOffer.isActive) : true;

  const hasInitialSchedule = Boolean(
    initialOffer?.startDate ||
      initialOffer?.endDate ||
      (initialOffer?.daysOfWeek && initialOffer.daysOfWeek.length > 0) ||
      initialOffer?.startTime ||
      initialOffer?.endTime
  );
  const [scheduleEnabled, setScheduleEnabled] = useState(hasInitialSchedule);
  const [daysOfWeek, setDaysOfWeek] = useState(initialOffer?.daysOfWeek || []);
  const [startTime, setStartTime] = useState(initialOffer?.startTime || "");
  const [endTime, setEndTime] = useState(initialOffer?.endTime || "");
  const [startDate, setStartDate] = useState(toDateInput(initialOffer?.startDate));
  const [endDate, setEndDate] = useState(toDateInput(initialOffer?.endDate));
  const [errorMsg, setErrorMsg] = useState("");

  const toggleMode = (mode) => {
    setApplicableModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  const toggleDay = (dayId) => {
    setDaysOfWeek((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]
    );
  };

  const applyPreset = (preset) => {
    setTitle(preset.title);
    setSubtitle(preset.subtitle);
    setApplicableModes(preset.applicableModes);
    setMinDuration(preset.minDuration);
    setDiscountType(preset.discountType);
    setDiscountValue(preset.discountValue ? String(preset.discountValue) : "");
    setBonusMinutes(String(preset.bonusMinutes));
    setRepeatPerBlock(preset.repeatPerBlock);
    setApplyToExtensions(preset.applyToExtensions);
    setErrorMsg("");
  };

  // Live Amazon-style preview using an actual tier from the pricing matrix
  const preview = useMemo(() => {
    const sampleMode =
      applicableModes.length > 0 ? applicableModes[0] : modeKeys[0] || "Single";
    const sampleDuration = Math.max(15, Number(minDuration) || 60);
    const sessions = matrix?.[sampleMode]?.sessions || {};
    const exactRate = Number(sessions[sampleDuration]);
    const sortedTiers = Object.entries(sessions)
      .map(([m, p]) => ({ m: Number(m), p: Number(p) }))
      .filter((t) => t.m > 0 && t.p > 0)
      .sort((a, b) => a.m - b.m);

    let basePrice = exactRate || 0;
    if (!basePrice && sortedTiers.length > 0) {
      const ref = sortedTiers[sortedTiers.length - 1];
      basePrice = Math.round(((ref.p / ref.m) * sampleDuration) / 5) * 5;
    }

    const draftOffer = {
      title: title.trim() || "Your Offer",
      discountType,
      discountValue: discountType === "none" ? 0 : Math.max(0, Number(discountValue) || 0),
      bonusMinutes: Math.max(0, Number(bonusMinutes) || 0),
      minDuration: Math.max(0, Number(minDuration) || 0),
      repeatPerBlock,
      applicableModes,
    };

    const calc = computeOfferBenefit(draftOffer, basePrice, sampleDuration);
    return {
      sampleMode,
      sampleDuration,
      basePrice,
      ...calc,
    };
  }, [
    applicableModes,
    modeKeys,
    minDuration,
    matrix,
    title,
    discountType,
    discountValue,
    bonusMinutes,
    repeatPerBlock,
  ]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const numDiscount =
      discountType === "none" ? 0 : Math.max(0, Number(discountValue) || 0);
    const numBonus = Math.max(0, Math.round(Number(bonusMinutes) || 0));

    if (!cleanTitle) {
      setErrorMsg("Enter a short offer name (for example: Squad Hour Deal).");
      return;
    }
    if (numDiscount <= 0 && numBonus <= 0) {
      setErrorMsg("Add either a price discount, free bonus minutes, or both.");
      return;
    }

    setErrorMsg("");
    onSave({
      title: cleanTitle,
      subtitle: subtitle.trim(),
      applicableModes,
      minDuration: Math.max(0, Math.round(Number(minDuration) || 0)),
      // Send 'flat' with 0 value when no price cut is chosen for backward-compatible schema validation
      discountType: numDiscount > 0 ? discountType : "flat",
      discountValue: numDiscount,
      bonusMinutes: numBonus,
      repeatPerBlock,
      applyToExtensions,
      isActive,
      daysOfWeek: scheduleEnabled ? daysOfWeek : [],
      startTime: scheduleEnabled ? startTime : "",
      endTime: scheduleEnabled ? endTime : "",
      startDate: scheduleEnabled && startDate ? startDate : null,
      endDate: scheduleEnabled && endDate ? endDate : null,
    });
  };

  return (
    <form id="offer-maker-form" onSubmit={handleSubmit} className="space-y-4">
      {/* 1-Tap Starter Presets */}
      {!isEditing && (
        <div className="space-y-1.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
            Quick Start Templates
          </p>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p.data)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#070910] px-3 py-2 text-left text-xs font-semibold text-main transition-colors hover:border-primary-cyan/45 hover:text-primary-cyan ${FOCUS}`}
              >
                <Lightning size={13} weight="fill" className="shrink-0 text-primary-cyan" />
                <span className="truncate">{p.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Name & Note */}
      <div className="space-y-3">
        <div>
          <label
            htmlFor="offer-title"
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Offer Title
          </label>
          <input
            id="offer-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Squad Hour Deal or 1 Hr + 15m Free"
            className={INPUT_CLASS}
            required
          />
        </div>

        <div>
          <label
            htmlFor="offer-subtitle"
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Short Note <span className="text-sub">(optional, shown on Rate Board)</span>
          </label>
          <input
            id="offer-subtitle"
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="e.g., 4 players for 1 hour: ₹30 off + 30 min free"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {/* Mode Selector Pills */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-medium text-main">Which Modes Qualify?</span>
          <span className="font-mono text-[10px] text-sub">
            {applicableModes.length === 0 ? "All Modes" : `${applicableModes.length} selected`}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setApplicableModes([])}
            className={`h-8 cursor-pointer rounded-lg border px-2.5 font-mono text-[11px] font-semibold transition-colors ${FOCUS} ${
              applicableModes.length === 0
                ? "border-primary-cyan/50 bg-primary-cyan/15 text-primary-cyan"
                : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.16] hover:text-main"
            }`}
          >
            All Modes
          </button>
          {modeKeys.map((mode) => {
            const active = applicableModes.includes(mode);
            const isGta = /gta\s*(6|vi)/i.test(mode);
            return (
              <button
                key={mode}
                type="button"
                onClick={() => toggleMode(mode)}
                className={`h-8 cursor-pointer rounded-lg border px-2.5 font-mono text-[11px] font-semibold transition-colors ${FOCUS} ${
                  active
                    ? isGta
                      ? "border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200"
                      : "border-primary-cyan/50 bg-primary-cyan/15 text-primary-cyan"
                    : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.16] hover:text-main"
                }`}
              >
                {mode === "Big" ? "Big (4P)" : mode}
              </button>
            );
          })}
        </div>
      </div>

      {/* Minimum Duration */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="offer-min-dur" className="text-xs font-medium text-main">
            Minimum Session Duration
          </label>
          <span className="font-mono text-[10px] text-sub">
            {Number(minDuration) > 0 ? `${minDuration}+ min` : "Any duration"}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[
            { v: 0, l: "Any" },
            { v: 30, l: "30m" },
            { v: 60, l: "1 hr" },
            { v: 120, l: "2 hr" },
          ].map((opt) => {
            const active = Number(minDuration) === opt.v;
            return (
              <button
                key={opt.v}
                type="button"
                onClick={() => setMinDuration(opt.v)}
                className={`h-9 cursor-pointer rounded-lg border font-mono text-xs font-semibold transition-colors ${FOCUS} ${
                  active
                    ? "border-primary-cyan/45 bg-primary-cyan/15 text-primary-cyan"
                    : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.16] hover:text-main"
                }`}
              >
                {opt.l}
              </button>
            );
          })}
          <input
            id="offer-min-dur"
            type="number"
            min={0}
            step={5}
            value={minDuration}
            onChange={(e) => setMinDuration(Math.max(0, parseInt(e.target.value, 10) || 0))}
            aria-label="Custom minimum minutes"
            className="h-9 rounded-lg border border-white/[0.09] bg-[#070910] px-2 text-center font-mono text-xs font-bold text-main focus:border-primary-cyan/50 focus:outline-none"
          />
        </div>
      </div>

      {/* Rewards Box: Price Discount + Free Bonus Time */}
      <div className="space-y-3.5 rounded-xl border border-white/[0.08] bg-[#070910] p-3.5">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-primary-cyan">
          <Tag size={12} weight="fill" />
          <span>Offer Rewards (Use One or Both)</span>
        </div>

        {/* Price Discount */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-main">Price Discount</span>
          <Segmented
            label="Discount type"
            value={discountType}
            onChange={(val) => {
              setDiscountType(val);
              if (val === "none") setDiscountValue("");
            }}
            options={[
              { value: "none", label: "No Discount" },
              { value: "flat", label: "Flat ₹ Off" },
              { value: "percentage", label: "% Off" },
            ]}
          />
          {discountType !== "none" && (
            <div className="relative flex items-center">
              <span className="absolute left-3 font-mono text-xs font-bold text-sub">
                {discountType === "flat" ? "₹" : "%"}
              </span>
              <input
                type="number"
                min={0}
                max={discountType === "percentage" ? 100 : 5000}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === "flat" ? "e.g., 30" : "e.g., 15"}
                className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#0b0e17] pl-8 pr-3 font-mono text-sm font-bold text-available focus:border-primary-cyan/50 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Free Bonus Time */}
        <div className="space-y-2 border-t border-white/[0.06] pt-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-main">
              <Clock size={13} className="text-primary-cyan" />
              Free Extra Time
            </span>
            <span className="font-mono text-[10px] text-sub">
              Added free to timer
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[0, 15, 30, 45].map((m) => {
              const active = Number(bonusMinutes) === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBonusMinutes(String(m))}
                  className={`h-9 cursor-pointer rounded-lg border font-mono text-xs font-semibold transition-colors ${FOCUS} ${
                    active
                      ? "border-available/45 bg-available/15 text-available"
                      : "border-white/[0.08] bg-[#0b0e17] text-sub hover:border-white/[0.16] hover:text-main"
                  }`}
                >
                  {m === 0 ? "0m" : `+${m}m`}
                </button>
              );
            })}
            <input
              type="number"
              min={0}
              max={180}
              value={bonusMinutes}
              onChange={(e) => setBonusMinutes(e.target.value)}
              aria-label="Custom bonus minutes"
              className="h-9 rounded-lg border border-white/[0.09] bg-[#0b0e17] px-2 text-center font-mono text-xs font-bold text-main focus:border-primary-cyan/50 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Behavior Toggles */}
      <div className="space-y-2">
        <SwitchRow
          label="Repeat Per Duration Block"
          description={
            Number(minDuration) > 0
              ? `Every ${minDuration} min earns the reward (e.g., ${minDuration * 2}m gets 2x).`
              : "Set a minimum duration above to repeat rewards per block."
          }
          checked={repeatPerBlock}
          onChange={() => setRepeatPerBlock((v) => !v)}
        />
        <SwitchRow
          label="Apply to Extensions Too"
          description="Off by default so offers apply to new sessions only."
          checked={applyToExtensions}
          onChange={() => setApplyToExtensions((v) => !v)}
        />
        <SwitchRow
          label="Limit by Days, Hours or Dates"
          description="Optional schedule (for happy hours or weekend deals)."
          checked={scheduleEnabled}
          onChange={() => setScheduleEnabled((v) => !v)}
        />
      </div>

      {/* Collapsible Schedule Section */}
      {scheduleEnabled && (
        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#070910] p-3.5">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-sub">
            <CalendarBlank size={12} />
            <span>Active Schedule (Leave blank for no limit)</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DAYS.map((d) => {
              const active = daysOfWeek.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDay(d.id)}
                  className={`h-8 cursor-pointer rounded-lg border px-2.5 font-mono text-[11px] font-semibold transition-colors ${
                    active
                      ? "border-primary-cyan/45 bg-primary-cyan/15 text-primary-cyan"
                      : "border-white/[0.08] bg-[#0b0e17] text-sub hover:text-main"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-sub">
                From Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-sub">
                To Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-sub">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-sub">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>
      )}

      {/* Live Preview */}
      <div className="rounded-xl border border-available/25 bg-available/[0.05] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-available">
            <Sparkle size={12} weight="fill" />
            Live Checkout Preview
          </span>
          <span className="font-mono text-[10px] text-sub">
            {preview.sampleMode} · {formatMinutes(preview.sampleDuration)}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            {preview.discountAmount > 0 && (
              <span className="font-mono text-sm text-sub/65 line-through tabular-nums">
                {formatINR(preview.basePrice)}
              </span>
            )}
            <span className="font-mono text-xl font-bold text-available tabular-nums">
              {formatINR(preview.finalPrice)}
            </span>
            {preview.discountAmount > 0 && (
              <span className="rounded-md bg-available/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-available">
                SAVE {formatINR(preview.discountAmount)}
              </span>
            )}
          </div>

          {preview.bonusMinutes > 0 && (
            <span className="rounded-md border border-primary-cyan/35 bg-primary-cyan/15 px-2 py-0.5 font-mono text-[10px] font-bold text-primary-cyan">
              +{preview.bonusMinutes}m FREE · {formatMinutes(preview.totalMinutes)} total
            </span>
          )}
        </div>
      </div>

      {errorMsg && (
        <p className="rounded-xl border border-occupied/35 bg-occupied/10 px-3 py-2 text-xs font-medium text-rose-200">
          {errorMsg}
        </p>
      )}
    </form>
  );
}

export default function OfferFormSheet({
  isOpen,
  onClose,
  initialOffer = null,
  modeKeys = [],
  matrix = {},
  submitting = false,
  onSave,
}) {
  const isEditing = Boolean(initialOffer?._id);

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Offer" : "Create Offer"}
      description="Applies automatically in Start Session, Rate Board, and PDF Poster"
      footer={
        <button
          type="submit"
          form="offer-maker-form"
          disabled={submitting}
          className={PRIMARY_BTN}
        >
          {submitting
            ? "Saving Offer..."
            : isEditing
            ? "Save Offer Changes"
            : "Publish Offer"}
        </button>
      }
    >
      {isOpen && (
        <OfferFormInner
          key={initialOffer?._id || initialOffer?._presetKey || "new"}
          initialOffer={initialOffer}
          modeKeys={modeKeys}
          matrix={matrix}
          onSave={onSave}
        />
      )}
    </Sheet>
  );
}
