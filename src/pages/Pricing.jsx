// src/pages/Pricing.jsx
import { useState } from "react";
import {
  Info,
  Calculator,
  ArrowsOutSimple,
  WarningOctagon,
  FilePdf,
  Tag,
} from "@phosphor-icons/react";
import { usePricing } from "../context/PricingContext";
import { formatINR } from "../utils/format";
import PriceCalculator, {
  Segmented,
  formatMinutes,
} from "../components/ui/PriceCalculator";
import CustomerRatesPreview from "../components/pricing/CustomerRatesPreview";
import ExportPdfModal from "../components/pricing/ExportPdfModal";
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
    ageWarning:
      "Strictly 18+ only. Mature content requires players to be 18 years or older before starting a session.",
  },
};

const GROUPS = [
  { key: "sessions", label: "Standard Sessions", isExtension: false },
  { key: "extensions", label: "Extensions", isExtension: true },
];

export default function Pricing() {
  const { matrix, getTiers, getActiveOffers, calculateSessionPricing, loading } =
    usePricing();
  const [calcMode, setCalcMode] = useState("Single");
  const [calcType, setCalcType] = useState("sessions");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const modeKeys = Object.keys(matrix || {});
  const activeOffers = getActiveOffers();

  if (loading) {
    return (
      <Loader
        variant="skeleton-card"
        lines={6}
        text="Loading rate matrix..."
      />
    );
  }

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
            Rates &amp; Calculator
          </h1>
          <p className="mt-0.5 text-xs text-sub">
            Live session pricing across console modes and SimDrive rigs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            className="inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-xl border border-white/[0.1] bg-[#0b0e17] px-3.5 font-mono text-xs font-semibold text-main transition-colors hover:border-primary-cyan/45 hover:text-primary-cyan active:scale-[0.98]"
          >
            <FilePdf size={15} weight="duotone" className="text-primary-cyan" />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex h-9.5 w-fit cursor-pointer items-center gap-2 rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] shadow-sm transition-colors hover:bg-white/90 active:scale-[0.98]"
          >
            <ArrowsOutSimple size={14} weight="bold" aria-hidden="true" />
            <span>Customer Display</span>
          </button>
        </div>
      </div>

      {/* Active Lounge Offers Banner (only rendered when live offers exist) */}
      {activeOffers.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-available/25 bg-available/[0.05] px-4 py-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-available">
            <Tag size={13} weight="fill" />
            Live Offers
          </span>
          <div className="flex flex-wrap gap-2">
            {activeOffers.map((offer) => (
              <span
                key={offer._id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-[#0b0e17] px-2.5 py-1 text-xs"
              >
                <strong className="font-semibold text-main">{offer.title}</strong>
                {offer.discountType === "flat" && offer.discountValue > 0 && (
                  <span className="font-mono text-[10px] font-bold text-available">
                    -₹{offer.discountValue}
                  </span>
                )}
                {offer.discountType === "percentage" && offer.discountValue > 0 && (
                  <span className="font-mono text-[10px] font-bold text-available">
                    {offer.discountValue}% OFF
                  </span>
                )}
                {Number(offer.bonusMinutes) > 0 && (
                  <span className="font-mono text-[10px] font-bold text-primary-cyan">
                    +{offer.bonusMinutes}m free
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:items-start">
        {/* Rate Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {modeKeys.map((modeKey) => {
            const meta = MODE_META[modeKey] || {
              subtitle: "Custom Setup",
              players: 1,
            };
            const isSelectedInCalc = calcMode === modeKey;

            return (
              <article
                key={modeKey}
                onClick={() => setCalcMode(modeKey)}
                className={`group flex cursor-pointer flex-col rounded-2xl border bg-[#0b0e17] p-4 shadow-[0_12px_32px_rgba(0,0,0,0.4),inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-colors duration-150 sm:p-5 ${
                  meta.isGta6
                    ? isSelectedInCalc
                      ? "border-fuchsia-400/55"
                      : "border-fuchsia-500/25 hover:border-fuchsia-400/45"
                    : isSelectedInCalc
                    ? "border-primary-cyan/40"
                    : "border-white/[0.08] hover:border-white/[0.18]"
                }`}
              >
                {/* Card Header */}
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {meta.isGta6 && (
                      <img
                        src="/gta-6-logo.png"
                        alt="GTA 6"
                        className="h-5 w-auto shrink-0 object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    )}
                    <div className="min-w-0">
                      <h2 className="truncate font-heading text-sm font-bold tracking-tight text-main">
                        {modeKey === "GTA 6" ? "GTA 6" : `${modeKey} Mode`}
                      </h2>
                      <p className="truncate text-[11px] text-sub">{meta.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {meta.isGta6 && (
                      <span className="rounded-md border border-occupied/45 bg-occupied/15 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-occupied">
                        18+
                      </span>
                    )}
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                        meta.isGta6
                          ? "bg-fuchsia-500/15 text-fuchsia-300"
                          : isSelectedInCalc
                          ? "bg-primary-cyan/12 text-primary-cyan"
                          : "bg-white/[0.05] text-sub"
                      }`}
                    >
                      {meta.players}P
                    </span>
                  </div>
                </div>

                {/* Clean Hairline Rate Ledger (zero nested boxes) */}
                <div className="mt-3.5 flex flex-1 flex-col gap-4">
                  {GROUPS.map(({ key, label, isExtension }) => {
                    const tiers = getTiers(modeKey, isExtension);
                    if (!tiers.length) return null;

                    return (
                      <div key={key}>
                        <h3 className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sub/80">
                          {label}
                        </h3>
                        <ul className="divide-y divide-white/[0.05]">
                          {tiers.map((t) => {
                            const evalRes = calculateSessionPricing(
                              modeKey,
                              t.minutes,
                              isExtension
                            );
                            const displayPrice = evalRes.hasDiscount
                              ? evalRes.finalPrice
                              : t.price;
                            return (
                              <li
                                key={t.minutes}
                                className="flex items-center justify-between gap-3 py-2 text-xs first:pt-1 last:pb-0"
                              >
                                <span className="flex items-center gap-1.5 font-medium text-main/90">
                                  <span>{formatMinutes(t.minutes)}</span>
                                  {evalRes.hasBonusTime && (
                                    <span className="rounded bg-primary-cyan/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-primary-cyan">
                                      +{evalRes.bonusMinutes}m free
                                    </span>
                                  )}
                                </span>
                                <span className="text-right font-mono tabular-nums">
                                  {evalRes.hasDiscount && (
                                    <span className="mr-1.5 text-[11px] text-sub/60 line-through">
                                      {formatINR(t.price)}
                                    </span>
                                  )}
                                  <span
                                    className={`font-bold ${
                                      meta.isGta6
                                        ? "text-fuchsia-300"
                                        : "text-available"
                                    }`}
                                  >
                                    {formatINR(displayPrice)}
                                  </span>
                                  {meta.players > 1 && (
                                    <span className="ml-1.5 text-[10px] text-sub">
                                      {formatINR(Math.round(displayPrice / meta.players))}/p
                                    </span>
                                  )}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}

                  {meta.rules && (
                    <div className="mt-auto space-y-1 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3">
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        <Info size={13} aria-hidden="true" className="shrink-0" />
                        SimDrive Policy
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-sub marker:text-amber-300/70">
                        {meta.rules.map((rule) => (
                          <li key={rule}>{rule}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {meta.ageWarning && (
                    <div className="mt-auto flex items-start gap-2 rounded-xl border border-occupied/35 bg-occupied/10 p-3">
                      <WarningOctagon
                        size={15}
                        weight="fill"
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-occupied"
                      />
                      <div className="space-y-0.5">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-occupied">
                          18+ Age Warning
                        </p>
                        <p className="text-[11px] leading-relaxed text-main/80">
                          {meta.ageWarning}
                        </p>
                      </div>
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
          className="space-y-4 rounded-2xl border border-white/[0.09] bg-[#0b0e17] p-4 shadow-[0_18px_48px_rgba(0,0,0,0.55),inset_0_1px_0_0_rgba(255,255,255,0.07)] sm:p-5 lg:sticky lg:top-20"
        >
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
            <div>
              <h2
                id="calc-title"
                className="font-heading text-sm font-bold tracking-tight text-main"
              >
                Price Calculator
              </h2>
              <p className="mt-0.5 text-[11px] text-sub">
                Custom durations or budget quotes.
              </p>
            </div>
            <span className="grid size-8 place-items-center rounded-xl border border-white/[0.08] bg-[#070910] text-primary-cyan">
              <Calculator size={16} weight="duotone" aria-hidden="true" />
            </span>
          </div>

          {/* 3x2 Mode Selector Grid (prevents wrapping on GTA 6 / SimDrive) */}
          <div>
            <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
              Mode
            </span>
            <div
              role="group"
              aria-label="Mode"
              className="grid grid-cols-3 gap-1.5"
            >
              {modeKeys.map((m) => {
                const active = calcMode === m;
                const isGta = m === "GTA 6";
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCalcMode(m)}
                    aria-pressed={active}
                    className={`h-8.5 cursor-pointer whitespace-nowrap rounded-lg border px-2 text-xs font-semibold transition-colors duration-150 active:scale-[0.98] touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/70 ${
                      active
                        ? isGta
                          ? "border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200"
                          : "border-primary-cyan/45 bg-primary-cyan/12 text-primary-cyan"
                        : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.16] hover:text-main"
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
              Rate Type
            </span>
            <Segmented
              label="Rate Type"
              value={calcType}
              onChange={setCalcType}
              options={GROUPS.map((g) => ({ value: g.key, label: g.label }))}
            />
          </div>

          <div className="border-t border-white/[0.07] pt-3.5">
            <PriceCalculator
              mode={calcMode}
              isExtension={calcType === "extensions"}
            />
          </div>
        </aside>
      </div>
      {/* Fullscreen Customer-Facing Rate Board Overlay */}
      <CustomerRatesPreview
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        modeKeys={modeKeys}
        getTiers={getTiers}
      />

      <ExportPdfModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        modeKeys={modeKeys}
        getTiers={getTiers}
      />
    </div>
  );
}
