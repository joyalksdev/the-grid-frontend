// src/components/ui/PriceCalculator.jsx
import { useEffect, useId, useMemo, useState } from "react";
import { PencilSimple, ArrowCounterClockwise, Tag } from "@phosphor-icons/react";
import { usePricing } from "../../context/PricingContext";
import { formatINR } from "../../utils/format";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/70";

// eslint-disable-next-line react-refresh/only-export-components
export function formatMinutes(total) {
  const safe = Math.max(0, Math.round(Number(total) || 0));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  const parts = [];
  if (h) parts.push(`${h}\u00A0hr`);
  if (m || !h) parts.push(`${m}\u00A0min`);
  return parts.join(" ");
}

const describe = (breakdown) =>
  breakdown
    .map((b) => {
      const label = `${b.count > 1 ? `${b.count} × ` : ""}${formatMinutes(b.minutes)}`;
      return b.isProRata ? `${label} pro-rata` : label;
    })
    .join(" + ");

export function Segmented({ label, value, onChange, options, columns }) {
  const colCount = columns || options.length;
  return (
    <div
      role="group"
      aria-label={label}
      style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
      className="grid gap-1 rounded-xl border border-white/[0.08] bg-[#070910] p-1"
    >
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={active}
            className={`h-8.5 cursor-pointer whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none active:scale-[0.98] touch-manipulation ${FOCUS} ${
              active
                ? "bg-white/[0.09] text-main shadow-[inset_0_1px_0_0_rgba(255,255,255,0.09)]"
                : "text-sub hover:bg-white/[0.03] hover:text-main"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export default function PriceCalculator({
  mode,
  isExtension = false,
  preferredOfferId = null,
  allowPriceOverride = false,
  onChange,
}) {
  const inputId = useId();
  const overrideId = useId();
  const {
    calculateCustomCost,
    calculateCustomTime,
    MAX_CUSTOM_MINUTES,
    MAX_CUSTOM_BUDGET,
  } = usePricing();

  const [by, setBy] = useState("time");
  const [value, setValue] = useState("");
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [manualPrice, setManualPrice] = useState("");

  const isTime = by === "time";
  const max = isTime ? MAX_CUSTOM_MINUTES : MAX_CUSTOM_BUDGET;
  const n = Math.floor(Number(value));
  const hasValue = value !== "" && Number.isFinite(n) && n > 0;
  const tooBig = hasValue && n > max;

  const result = useMemo(() => {
    if (!hasValue || tooBig) return null;
    return isTime
      ? calculateCustomCost(mode, n, isExtension, preferredOfferId)
      : calculateCustomTime(mode, n, isExtension);
  }, [
    hasValue,
    tooBig,
    isTime,
    mode,
    n,
    isExtension,
    preferredOfferId,
    calculateCustomCost,
    calculateCustomTime,
  ]);

  const parsedOverride =
    overrideOpen && manualPrice !== "" && Number.isFinite(Number(manualPrice)) && Number(manualPrice) >= 0
      ? Math.round(Number(manualPrice))
      : null;

  const effectiveCost =
    parsedOverride !== null ? parsedOverride : result?.cost || 0;

  const ready = Boolean(result && result.minutes > 0);

  useEffect(() => {
    if (!ready) {
      onChange?.(null);
      return;
    }
    onChange?.({
      minutes: result.minutes,
      bonusMinutes: result.bonusMinutes || 0,
      totalMinutes: result.totalMinutes || result.minutes,
      cost: effectiveCost,
      baseCost: result.baseCost ?? effectiveCost,
      discountAmount:
        parsedOverride !== null
          ? Math.max(0, (result.baseCost ?? effectiveCost) - parsedOverride)
          : result.discountAmount || 0,
      activeOffer: result.activeOffer || null,
      matchingOffers: result.matchingOffers || [],
      isManualOverride: parsedOverride !== null,
    });
  }, [ready, result, effectiveCost, parsedOverride, onChange]);

  const switchBy = (next) => {
    setBy(next);
    setValue("");
    setOverrideOpen(false);
    setManualPrice("");
  };

  const chips = isTime ? [10, 20, 45, 90] : [50, 100, 200, 300];

  return (
    <div className="space-y-3.5">
      <Segmented
        label="Calculate by"
        value={by}
        onChange={switchBy}
        options={[
          { value: "time", label: "By Time" },
          { value: "price", label: "By Budget" },
        ]}
      />

      <div>
        <label
          htmlFor={inputId}
          className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-sub"
        >
          {isTime ? "Exact Custom Minutes" : "Custom Budget"}
        </label>
        <div className="flex h-11 items-center gap-2 rounded-xl border border-white/[0.09] bg-[#070910] px-3.5 transition-colors duration-150 motion-reduce:transition-none hover:border-white/[0.16] focus-within:border-primary-cyan/60 focus-within:ring-2 focus-within:ring-primary-cyan/20">
          {!isTime && (
            <span aria-hidden="true" className="font-mono text-base font-semibold text-sub">
              ₹
            </span>
          )}
          <input
            id={inputId}
            name={isTime ? "customMinutes" : "customPrice"}
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            step={1}
            autoComplete="off"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (overrideOpen) {
                setManualPrice("");
              }
            }}
            placeholder={isTime ? "e.g., 10 for test drive, or 45" : "e.g., 150"}
            aria-invalid={tooBig}
            className="w-full bg-transparent font-mono text-base font-bold tabular-nums text-main placeholder:font-normal placeholder:text-sub/55 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {isTime && (
            <span aria-hidden="true" className="font-mono text-xs text-sub">
              min
            </span>
          )}
        </div>

        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {chips.map((c) => {
            const selected = String(c) === value;
            return (
              <button
                key={`chip-${c}`}
                type="button"
                onClick={() => {
                  setValue(String(c));
                  if (overrideOpen) setManualPrice("");
                }}
                className={`h-8 cursor-pointer rounded-lg border font-mono text-[11px] font-semibold tabular-nums transition-colors duration-150 active:scale-[0.98] motion-reduce:transition-none touch-manipulation ${FOCUS} ${
                  selected
                    ? "border-primary-cyan/40 bg-primary-cyan/10 text-primary-cyan"
                    : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.16] hover:text-main"
                }`}
              >
                {isTime ? `${c} min` : formatINR(c)}
              </button>
            );
          })}
        </div>
      </div>

      <div
        aria-live="polite"
        className="rounded-xl border border-white/[0.08] bg-[#070910] p-3.5"
      >
        {tooBig ? (
          <p className="text-xs font-medium text-occupied">
            Maximum is {isTime ? formatMinutes(MAX_CUSTOM_MINUTES) : formatINR(MAX_CUSTOM_BUDGET)}.
          </p>
        ) : !hasValue ? (
          <p className="text-xs text-sub">
            {isTime
              ? "Enter any duration (like 10 min) to start an exact timer and pro-rata price."
              : "Enter any budget to calculate exact playable time."}
          </p>
        ) : !ready ? (
          <p className="text-xs font-medium text-warning">
            Budget is too small for 1 minute of play.
          </p>
        ) : (
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
                  {isTime ? "Calculated Total" : "Playable Time"}
                </span>
                {allowPriceOverride && isTime && (
                  <button
                    type="button"
                    onClick={() => {
                      if (overrideOpen) {
                        setOverrideOpen(false);
                        setManualPrice("");
                      } else {
                        setOverrideOpen(true);
                        setManualPrice(String(result.cost));
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/[0.09] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-sub transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan"
                  >
                    {overrideOpen ? (
                      <>
                        <ArrowCounterClockwise size={10} /> Auto
                      </>
                    ) : (
                      <>
                        <PencilSimple size={10} /> Edit ₹
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="flex items-baseline gap-2">
                {isTime && result.hasDiscount && parsedOverride === null && (
                  <span className="font-mono text-xs font-medium text-sub/60 line-through tabular-nums">
                    {formatINR(result.baseCost)}
                  </span>
                )}
                <span
                  className={`font-mono text-2xl font-bold tabular-nums tracking-tight ${
                    isTime ? "text-available" : "text-main"
                  }`}
                >
                  {isTime ? formatINR(effectiveCost) : formatMinutes(result.minutes)}
                </span>
              </div>
            </div>

            {allowPriceOverride && overrideOpen && isTime && (
              <div className="flex items-center gap-2 rounded-lg border border-primary-cyan/30 bg-[#0b0e17] px-2.5 py-1.5">
                <label
                  htmlFor={overrideId}
                  className="shrink-0 font-mono text-[10px] font-semibold uppercase text-primary-cyan"
                >
                  Custom ₹
                </label>
                <input
                  id={overrideId}
                  type="number"
                  min={0}
                  step={1}
                  value={manualPrice}
                  onChange={(e) => setManualPrice(e.target.value)}
                  className="w-full bg-transparent font-mono text-sm font-bold text-main focus:outline-none"
                />
              </div>
            )}

            {isTime && result.hasOffer && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="inline-flex items-center gap-1 rounded-md border border-available/30 bg-available/10 px-2 py-0.5 font-mono text-[10px] font-bold text-available">
                  <Tag size={11} weight="fill" />
                  {result.activeOffer.title}
                </span>
                {result.bonusMinutes > 0 && (
                  <span className="rounded-md border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 font-mono text-[10px] font-bold text-primary-cyan">
                    +{result.bonusMinutes}m FREE ({formatMinutes(result.totalMinutes)} total)
                  </span>
                )}
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-sub">
              {isTime ? (
                <>
                  Exact {formatMinutes(result.minutes)} timer ({describe(result.breakdown)})
                  {result.isProRata && " · rounded to nearest ₹5"}
                  {parsedOverride !== null && " · manual rate override"}
                </>
              ) : (
                <>
                  {describe(result.breakdown)} for {formatINR(result.cost)}
                  {result.leftover > 0 && `, ${formatINR(result.leftover)} left over`}
                </>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
