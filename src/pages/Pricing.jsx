// src/pages/Pricing.jsx
import React, { useState } from "react";
import { User, Users, UsersThree, UsersFour, SteeringWheel, Flame, Info, Tag } from "@phosphor-icons/react";
import { usePricing } from "../context/PricingContext";
import { formatINR } from "../utils/format";
import PriceCalculator, { Segmented, formatMinutes } from "../components/ui/PriceCalculator";

const MODE_META = {
  Single: { subtitle: "1 Player Setup", icon: User, players: 1 },
  Dual: { subtitle: "2 Players · Co-op / VS", icon: Users, players: 2 },
  Triple: { subtitle: "3 Players · Co-op / VS", icon: UsersThree, players: 3 },
  Big: { subtitle: "Up to 4 Players Setup", icon: UsersFour, players: 4 },
  SimDrive: {
    subtitle: "Logitech G923 Wheel Setup",
    icon: SteeringWheel,
    players: 1,
    rules: [
      "Single-player sessions are not shared with other players.",
      "Shared SimDrive sessions have an additional ₹20 charge per extra player.",
    ],
  },
  "GTA 6": {
    subtitle: "1 Player · PS5 Session",
    icon: Flame,
    players: 1,
    isGta6: true,
  },
};

const GROUPS = [
  { key: "sessions", label: "Standard Sessions", isExtension: false },
  { key: "extensions", label: "Extensions", isExtension: true },
];

export default function Pricing() {
  const { matrix, getTiers } = usePricing();
  const [calcMode, setCalcMode] = useState("Single");
  const [calcType, setCalcType] = useState("sessions");

  const modeKeys = Object.keys(matrix || {});

  return (
    <div className="space-y-6 font-body text-main">
      {/* Header */}
      <div className="border-b border-border-divider pb-5">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-main">
          Rates & Calculator
        </h1>
        <p className="mt-0.5 text-xs text-sub">
          Session rates across console modes and SimDrive rigs.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        {/* Rate Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {modeKeys.map((modeKey) => {
            const meta = MODE_META[modeKey] || { subtitle: "Custom Setup", icon: User, players: 1 };
            const Icon = meta.icon;

            return (
              <article
                key={modeKey}
                className="flex flex-col rounded-xl border border-border-divider bg-card-panel p-4 transition-colors hover:border-sub/40"
              >
                <div className="flex items-center gap-3 border-b border-border-divider/70 pb-3.5">
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-lg border bg-app-bg ${
                      meta.isGta6
                        ? "border-fuchsia-500/30 text-fuchsia-400"
                        : "border-border-divider text-primary-cyan"
                    }`}
                  >
                    {meta.isGta6 ? (
                      <img
                        src="/gta-6-logo.png"
                        alt="GTA 6"
                        className="h-5 w-auto object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <Icon size={18} aria-hidden="true" weight="duotone" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-heading text-base font-bold tracking-wide text-main">
                      {modeKey === "GTA 6" ? "GTA 6" : `${modeKey} Mode`}
                    </h2>
                    <p className="truncate text-xs text-sub">{meta.subtitle}</p>
                  </div>
                </div>

                <div className="mt-3.5 space-y-3.5">
                  {GROUPS.map(({ key, label, isExtension }) => {
                    const tiers = getTiers(modeKey, isExtension);
                    if (!tiers.length) return null;

                    return (
                      <div key={key} className="space-y-1.5">
                        <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
                          <Tag size={12} className="text-primary-cyan" /> {label}
                        </h3>
                        <ul className="divide-y divide-border-divider/60 overflow-hidden rounded-lg border border-border-divider bg-app-bg/60">
                          {tiers.map((t) => (
                            <li key={t.minutes} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                              <span className="font-medium text-main">{formatMinutes(t.minutes)}</span>
                              <span className="text-right font-mono tabular-nums">
                                <span className="font-bold text-available">{formatINR(t.price)}</span>
                                {meta.players > 1 && (
                                  <span className="block text-[10px] text-sub">
                                    {formatINR(Math.round(t.price / meta.players))}/player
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
                    <div className="space-y-1 rounded-lg border border-warning/30 bg-warning/5 p-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-warning">
                        <Info size={14} aria-hidden="true" className="shrink-0" />
                        SimDrive Policy
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-sub marker:text-warning">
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
          className="space-y-3.5 rounded-xl border border-border-divider bg-card-panel p-4 lg:sticky lg:top-20"
        >
          <div>
            <h2 id="calc-title" className="font-heading text-base font-bold tracking-wide text-main">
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
            <PriceCalculator mode={calcMode} isExtension={calcType === "extensions"} />
          </div>
        </aside>
      </div>
    </div>
  );
}
