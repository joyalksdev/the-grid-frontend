// src/pages/Pricing.jsx
import { useState } from "react";
import { Info } from "@phosphor-icons/react";
import { usePricing } from "../context/PricingContext";
import { formatINR } from "../utils/format";
import PriceCalculator, {
  Segmented,
  formatMinutes,
} from "../components/ui/PriceCalculator";
import Loader from "../components/ui/Loader";

const MODE_META = {
  Single: { subtitle: "1 Player Setup", players: 1 },
  Dual: { subtitle: "2 Players · Co-op / VS", players: 2 },
  Triple: { subtitle: "3 Players · Co-op / VS", players: 3 },
  Big: { subtitle: "Up to 4 Players Setup", players: 4 },
  SimDrive: {
    subtitle: "Logitech G923 Wheel Setup",
    players: 1,
    rules: [
      "Single-player sessions are not shared with other players.",
      "Shared SimDrive sessions have an additional ₹20 charge per extra player.",
    ],
  },
  "GTA 6": {
    subtitle: "1 Player · PS5 Session",
    players: 1,
    isGta6: true,
  },
};

const GROUPS = [
  { key: "sessions", label: "Standard Sessions", isExtension: false },
  { key: "extensions", label: "Extensions", isExtension: true },
];

export default function Pricing() {
  const { matrix, getTiers, loading } = usePricing();
  const [calcMode, setCalcMode] = useState("Single");
  const [calcType, setCalcType] = useState("sessions");

  const modeKeys = Object.keys(matrix || {});

  if (loading) {
    return (
      <Loader
        variant="skeleton-card"
        lines={4}
        text="Loading rate matrix..."
      />
    );
  }

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Header */}
      <div className="border-b border-white/[0.07] pb-4">
        <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
          Rates &amp; Calculator
        </h1>
        <p className="mt-0.5 text-xs text-sub">
          Session rates across console modes and SimDrive rigs.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        {/* Rate Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {modeKeys.map((modeKey) => {
            const meta = MODE_META[modeKey] || {
              subtitle: "Custom Setup",
              players: 1,
            };

            return (
              <article
                key={modeKey}
                className={`flex flex-col rounded-2xl border bg-[#0b0e17] p-4 sm:p-5 ${
                  meta.isGta6
                    ? "border-fuchsia-500/35 shadow-[inset_0_1px_0_0_rgba(232,121,249,0.2)]"
                    : "border-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
                }`}
              >
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <div className="flex items-center gap-2.5">
                    {meta.isGta6 && (
                      <img
                        src="/gta-6-logo.png"
                        alt="GTA 6"
                        className="h-5 w-auto object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    )}
                    <div>
                      <h2 className="text-sm font-semibold tracking-tight text-main">
                        {modeKey === "GTA 6" ? "GTA 6" : `${modeKey} Mode`}
                      </h2>
                      <p className="text-xs text-sub">{meta.subtitle}</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                      meta.isGta6
                        ? "bg-fuchsia-500/15 text-fuchsia-300"
                        : "bg-white/[0.05] text-sub"
                    }`}
                  >
                    {meta.players}P
                  </span>
                </div>

                <div className="mt-3.5 space-y-3.5">
                  {GROUPS.map(({ key, label, isExtension }) => {
                    const tiers = getTiers(modeKey, isExtension);
                    if (!tiers.length) return null;

                    return (
                      <div key={key} className="space-y-1.5">
                        <h3 className="font-mono text-[10px] uppercase tracking-wider text-sub">
                          {label}
                        </h3>
                        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
                          {tiers.map((t) => (
                            <li
                              key={t.minutes}
                              className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                            >
                              <span className="font-medium text-main">
                                {formatMinutes(t.minutes)}
                              </span>
                              <span className="text-right font-mono tabular-nums">
                                <span
                                  className={`font-bold ${
                                    meta.isGta6
                                      ? "text-fuchsia-300"
                                      : "text-emerald-400"
                                  }`}
                                >
                                  {formatINR(t.price)}
                                </span>
                                {meta.players > 1 && (
                                  <span className="ml-1.5 text-[10px] text-sub">
                                    ({formatINR(Math.round(t.price / meta.players))}
                                    /p)
                                  </span>
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}

                  {meta.rules && (
                    <div className="space-y-1 rounded-xl border border-amber-400/25 bg-amber-400/[0.05] p-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                        <Info
                          size={14}
                          aria-hidden="true"
                          className="shrink-0"
                        />
                        SimDrive Policy
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-sub marker:text-amber-300">
                        {meta.rules.map((rule) => (
                          <li key={rule}>{rule}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Sticky Price Calculator Sidebar */}
        <aside
          aria-labelledby="calc-title"
          className="space-y-3.5 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:sticky lg:top-20"
        >
          <div>
            <h2
              id="calc-title"
              className="text-sm font-semibold tracking-tight text-main"
            >
              Price Calculator
            </h2>
            <p className="mt-0.5 text-xs text-sub">
              Calculate custom durations or budgets.
            </p>
          </div>

          <Segmented
            label="Mode"
            value={calcMode}
            onChange={setCalcMode}
            options={modeKeys.map((m) => ({ value: m, label: m }))}
          />
          <Segmented
            label="Rate Type"
            value={calcType}
            onChange={setCalcType}
            options={GROUPS.map((g) => ({ value: g.key, label: g.label }))}
          />

          <div className="pt-1">
            <PriceCalculator
              mode={calcMode}
              isExtension={calcType === "extensions"}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
