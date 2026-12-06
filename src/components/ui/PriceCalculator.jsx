// src/components/ui/PriceCalculator.jsx
import { useEffect, useId, useMemo, useState } from "react";
import { usePricing } from "../../context/PricingContext";
import { formatINR } from "../../utils/format";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/70";

// eslint-disable-next-line react-refresh/only-export-components
export function formatMinutes(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  const parts = [];
  if (h) parts.push(`${h}\u00A0hr`);
  if (m || !h) parts.push(`${m}\u00A0min`);
  return parts.join(" ");
}

const describe = (breakdown) =>
  breakdown
    .map((b) => `${b.count > 1 ? `${b.count} × ` : ""}${formatMinutes(b.minutes)}`)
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

export default function PriceCalculator({ mode, isExtension = false, onChange }) {
  const inputId = useId();
  const {
    calculateCustomCost,
    calculateCustomTime,
    getTiers,
    MAX_CUSTOM_MINUTES,
    MAX_CUSTOM_BUDGET,
  } = usePricing();
  const [by, setBy] = useState("time");
  const [value, setValue] = useState("");

  const isTime = by === "time";
  const max = isTime ? MAX_CUSTOM_MINUTES : MAX_CUSTOM_BUDGET;
  const n = Math.floor(Number(value));
  const hasValue = value !== "" && Number.isFinite(n) && n > 0;
  const tooBig = hasValue && n > max;

  const result = useMemo(() => {
    if (!hasValue || tooBig) return null;
    return isTime
      ? calculateCustomCost(mode, n, isExtension)
      : calculateCustomTime(mode, n, isExtension);
  }, [
    hasValue,
    tooBig,
    isTime,
    mode,
    n,
    isExtension,
    calculateCustomCost,
    calculateCustomTime,
  ]);

  const ready = !!result && result.minutes > 0;
  const tiers = getTiers(mode, isExtension);
  const cheapest = tiers[0] || { price: 0, minutes: 15 };

  useEffect(() => {
    onChange?.(ready ? { minutes: result.minutes, cost: result.cost } : null);
  }, [ready, result, onChange]);

  const switchBy = (next) => {
    setBy(next);
    setValue("");
  };

  const chips = isTime ? [45, 90, 120] : [100, 200, 300];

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
          {isTime ? "Custom Duration" : "Custom Budget"}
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
            onChange={(e) => setValue(e.target.value)}
            placeholder={isTime ? "e.g., 45" : "e.g., 150"}
            aria-invalid={tooBig}
            className="w-full bg-transparent font-mono text-base font-bold tabular-nums text-main placeholder:font-normal placeholder:text-sub/55 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {isTime && (
            <span aria-hidden="true" className="font-mono text-xs text-sub">
              min
            </span>
          )}
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {chips.map((c) => {
            const selected = String(c) === value;
            return (
              <button
                key={`chip-${c}`}
                type="button"
                onClick={() => setValue(String(c))}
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
              ? "Enter minutes or pick a preset to calculate cost."
              : "Enter a budget to see playable time."}
          </p>
        ) : !ready ? (
          <p className="text-xs font-medium text-warning">
            Minimum is {formatINR(cheapest.price)} for {formatMinutes(cheapest.minutes)}.
          </p>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
                {isTime ? "Estimated Total" : "Playable Time"}
              </span>
              <span
                className={`font-mono text-2xl font-bold tabular-nums tracking-tight ${
                  isTime ? "text-available" : "text-main"
                }`}
              >
                {isTime ? formatINR(result.cost) : formatMinutes(result.minutes)}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-sub">
              {isTime ? (
                <>
                  Billed for {formatMinutes(result.minutes)} ({describe(result.breakdown)})
                  {result.minutes !== result.requested &&
                    `. Rounded up from ${formatMinutes(result.requested)} to the cheapest bundle.`}
                </>
              ) : (
                <>
                  {describe(result.breakdown)} for {formatINR(result.cost)}
                  {result.leftover > 0 && `, ${formatINR(result.leftover)} left over`}
                </>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
