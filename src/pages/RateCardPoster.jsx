// src/pages/RateCardPoster.jsx - Bold Swiss-editorial A4 Print & PDF Rate Poster
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Moon, Printer, Sun } from "@phosphor-icons/react";
import { usePricing } from "../context/PricingContext";
import { useBranding } from "../context/BrandingContext";
import { formatINR } from "../utils/format";
import { formatMinutes } from "../components/ui/PriceCalculator";
import Loader from "../components/ui/Loader";

const MODE_LABELS = {
  Single: { name: "Single", players: "1P", note: "1 Player" },
  Dual: { name: "Dual", players: "2P", note: "2 Players" },
  Triple: { name: "Triple", players: "3P", note: "3 Players" },
  Big: { name: "Big Mode", players: "4P", note: "Up to 4 Players" },
  SimDrive: {
    name: "SimDrive",
    players: "WHEEL",
    note: "Logitech G923",
    policy: "Solo play only. +₹20 per extra player if shared.",
  },
  "GTA 6": {
    name: "GTA 6",
    players: "18+",
    note: "PS5 Dedicated",
    policy: "Strictly 18+ only. Age check may apply at counter.",
  },
};

export default function RateCardPoster() {
  const navigate = useNavigate();
  const { matrix, getTiers, getActiveOffers, calculateSessionPricing, loading } =
    usePricing();
  const { appName, logoUrl } = useBranding();
  const [paperTone, setPaperTone] = useState("dark"); // "dark" | "light"
  const activeOffers = getActiveOffers();

  const isLight = paperTone === "light";
  const modeKeys = Object.keys(matrix || {});
  const consoleModes = modeKeys.filter(
    (k) => k !== "GTA 6" && k !== "SimDrive"
  );
  const simDriveTiers = getTiers("SimDrive", false);
  const simDriveExt = getTiers("SimDrive", true);
  const gta6Tiers = getTiers("GTA 6", false);
  const gta6Ext = getTiers("GTA 6", true);

  const hasSimDrive = modeKeys.includes("SimDrive");
  const hasGta6 = modeKeys.includes("GTA 6");

  const updatedLabel = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#05070E]">
        <Loader variant="spinner" text="Loading rates..." />
      </div>
    );
  }

  const borderMain = isLight ? "border-neutral-900" : "border-white/[0.16]";
  const borderSub = isLight ? "border-neutral-200" : "border-white/[0.08]";
  const textMuted = isLight ? "text-neutral-500" : "text-[#8E9BAE]";

  return (
    <div className="min-h-dvh bg-[#03050a] px-3 py-6 font-body text-main sm:px-6 sm:py-10 print:bg-transparent print:p-0">
      {/* Floating Control Toolbar (Hidden on Print / Save as PDF) */}
      <div className="mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-[#0b0e17]/90 px-4 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#070910] px-3 text-xs font-semibold text-sub transition-colors hover:border-white/[0.22] hover:text-main active:scale-[0.98]"
          >
            <ArrowLeft size={14} weight="bold" />
            <span>Back</span>
          </button>
          <div>
            <p className="text-xs font-bold text-main">A4 Rate Poster</p>
            <p className="font-mono text-[10px] text-sub">
              210mm × 297mm · Print or Save PDF
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[#070910] p-1">
            <button
              type="button"
              onClick={() => setPaperTone("dark")}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-mono text-[10px] font-semibold transition-colors ${
                !isLight
                  ? "bg-white/[0.1] text-main"
                  : "text-sub hover:text-main"
              }`}
            >
              <Moon size={12} weight="bold" />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => setPaperTone("light")}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-mono text-[10px] font-semibold transition-colors ${
                isLight ? "bg-white text-[#05070E]" : "text-sub hover:text-main"
              }`}
            >
              <Sun size={12} weight="bold" />
              <span>Light</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl bg-primary-cyan px-4 font-mono text-xs font-bold text-[#05070E] transition-all hover:brightness-110 active:scale-[0.98]"
          >
            <Printer size={15} weight="bold" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* A4 Poster Canvas (210mm x 297mm) */}
      <article
        className={`relative mx-auto flex min-h-[297mm] w-full max-w-[210mm] flex-col justify-between overflow-hidden border p-[12mm] shadow-[0_36px_110px_rgba(0,0,0,0.85)] print:min-h-[297mm] print:w-[210mm] print:max-w-none print:border-0 print:shadow-none ${
          isLight
            ? "border-neutral-300 bg-[#F6F6F3] text-[#090B10]"
            : "border-white/[0.12] bg-[#06080F] text-[#F8FAFC]"
        }`}
      >
        {/* Top Heavy Accent Rule */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-1.5 ${
            isLight ? "bg-[#090B10]" : "bg-primary-cyan"
          }`}
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between gap-7">
          {/* 1. Bold Typographic Masthead */}
          <header className={`border-b-2 pb-5 ${borderMain}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex size-12 shrink-0 items-center justify-center rounded-xl border p-2.5 ${
                    isLight
                      ? "border-neutral-900 bg-[#06080F]"
                      : "border-white/[0.14] bg-[#0B0E17]"
                  }`}
                >
                  <img
                    src={logoUrl || "/logo.png"}
                    alt={appName || "The Grid"}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div>
                  <p className="font-logo text-base font-extrabold uppercase tracking-[0.16em]">
                    {appName || "THE GRID"}
                  </p>
                  <p className={`font-mono text-[10px] uppercase tracking-wider ${textMuted}`}>
                    Gaming Lounge · Console &amp; Wheel
                  </p>
                </div>
              </div>

              <div className="text-right font-mono text-[10px] uppercase tracking-wider">
                <p className={textMuted}>Updated</p>
                <p className="font-bold">{updatedLabel}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <h1 className="font-heading text-5xl font-black uppercase leading-[0.88] tracking-[-0.04em] sm:text-6xl">
                RATES
              </h1>
              <div className="flex items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
                <span
                  className={`rounded px-2 py-1 ${
                    isLight
                      ? "bg-[#090B10] text-white"
                      : "bg-primary-cyan text-[#05070E]"
                  }`}
                >
                  INR (₹)
                </span>
                <span className={textMuted}>Walk-Ins &amp; Bookings</span>
              </div>
            </div>

            {activeOffers.length > 0 && (
              <div
                className={`mt-4 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 font-mono text-[10px] ${
                  isLight
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-available/35 bg-available/10 text-available"
                }`}
              >
                <span className="font-black uppercase tracking-wider">Offers:</span>
                {activeOffers.map((o) => {
                  const rewardParts = [];
                  if (o.discountType === "flat" && o.discountValue > 0)
                    rewardParts.push(`₹${o.discountValue} OFF`);
                  if (o.discountType === "percentage" && o.discountValue > 0)
                    rewardParts.push(`${o.discountValue}% OFF`);
                  if (Number(o.bonusMinutes) > 0)
                    rewardParts.push(`+${o.bonusMinutes}m FREE`);
                  return (
                    <span
                      key={o._id}
                      className={`rounded px-1.5 py-0.5 font-bold ${
                        isLight ? "bg-white/15 text-white" : "bg-[#06080F] text-main"
                      }`}
                    >
                      {o.title}: {rewardParts.join(" + ")}
                    </span>
                  );
                })}
              </div>
            )}
          </header>

          {/* 2. Asymmetrical Editorial Price Grid */}
          <div className="grid flex-1 grid-cols-1 gap-6 md:grid-cols-12">
            {/* LEFT 7 COLS: Console Modes Ledger */}
            <section
              aria-label="Console Modes"
              className="flex flex-col justify-between md:col-span-7"
            >
              <div>
                <div
                  className={`mb-3 flex items-center justify-between border-b pb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] ${borderSub} ${textMuted}`}
                >
                  <span>Console Stations</span>
                  <span>Session / Extend</span>
                </div>

                <div className={`divide-y ${isLight ? "divide-neutral-200" : "divide-white/[0.08]"}`}>
                  {consoleModes.map((modeKey) => {
                    const meta = MODE_LABELS[modeKey] || {
                      name: modeKey,
                      players: "1P",
                      note: "",
                    };
                    const sessions = getTiers(modeKey, false);
                    const extensions = getTiers(modeKey, true);
                    const playerCount = parseInt(meta.players, 10) || 1;

                    return (
                      <div key={modeKey} className="py-4 first:pt-2">
                        {/* Mode Title Row */}
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="flex items-baseline gap-2.5">
                            <h2 className="font-heading text-2xl font-extrabold tracking-tight">
                              {meta.name}
                            </h2>
                            <span className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${textMuted}`}>
                              {meta.note}
                            </span>
                          </div>
                          <span
                            className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${
                              isLight
                                ? "border-neutral-900 text-neutral-900"
                                : "border-white/[0.16] text-primary-cyan"
                            }`}
                          >
                            {meta.players}
                          </span>
                        </div>

                        {/* Sessions Price Grid */}
                        {sessions.length > 0 && (
                          <div className="mt-3 grid grid-cols-3 gap-2.5">
                            {sessions.map((t) => {
                              const evalRes = calculateSessionPricing(modeKey, t.minutes, false);
                              const displayPrice = evalRes.hasDiscount
                                ? evalRes.finalPrice
                                : t.price;
                              return (
                                <div
                                  key={t.minutes}
                                  className={`rounded-xl border px-3 py-2.5 ${
                                    isLight
                                      ? "border-neutral-200 bg-white"
                                      : "border-white/[0.08] bg-[#0B0E17]"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <p className={`font-mono text-[10px] font-semibold uppercase ${textMuted}`}>
                                      {formatMinutes(t.minutes)}
                                    </p>
                                    {evalRes.hasBonusTime && (
                                      <span
                                        className={`rounded px-1 py-0.5 font-mono text-[8px] font-black ${
                                          isLight
                                            ? "bg-neutral-900 text-white"
                                            : "bg-primary-cyan/20 text-primary-cyan"
                                        }`}
                                      >
                                        +{evalRes.bonusMinutes}m
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 flex items-baseline gap-1.5 font-mono tabular-nums">
                                    {evalRes.hasDiscount && (
                                      <span className={`text-[11px] line-through ${textMuted}`}>
                                        {formatINR(t.price)}
                                      </span>
                                    )}
                                    <span
                                      className={`text-xl font-extrabold tracking-tight ${
                                        isLight ? "text-[#090B10]" : "text-available"
                                      }`}
                                    >
                                      {formatINR(displayPrice)}
                                    </span>
                                  </div>
                                  {playerCount > 1 && (
                                    <p className={`font-mono text-[9px] tabular-nums ${textMuted}`}>
                                      {formatINR(Math.round(displayPrice / playerCount))} / player
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Compact Inline Extensions Strip */}
                        {extensions.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px]">
                            <span className={`text-[9px] font-bold uppercase tracking-wider ${textMuted}`}>
                              Extend:
                            </span>
                            {extensions.map((ext) => (
                              <span key={ext.minutes} className="tabular-nums">
                                <span className={textMuted}>+{formatMinutes(ext.minutes)}</span>{" "}
                                <strong className="font-bold">{formatINR(ext.price)}</strong>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* RIGHT 5 COLS: High-Contrast Feature Blocks (GTA 6 + SimDrive) */}
            <aside className="flex flex-col gap-4 md:col-span-5">
              {/* GTA 6 Bold Feature Block */}
              {hasGta6 && (
                <div
                  className={`flex flex-1 flex-col justify-between rounded-2xl border-2 p-5 ${
                    isLight
                      ? "border-[#090B10] bg-[#090B10] text-white"
                      : "border-fuchsia-400/50 bg-[#0D0A18] text-white"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <img
                        src="/gta-6-logo.png"
                        alt="GTA 6"
                        className="h-9 w-auto object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                      <span className="rounded-md bg-occupied px-2.5 py-1 font-mono text-[11px] font-black tracking-wider text-white">
                        18+ ONLY
                      </span>
                    </div>

                    <h2 className="mt-3 font-heading text-2xl font-black uppercase tracking-tight">
                      GTA 6
                    </h2>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-fuchsia-300">
                      PS5 Dedicated · 1 Player
                    </p>

                    <div className="mt-4 divide-y divide-white/[0.1] border-y border-white/[0.1]">
                      {gta6Tiers.map((t) => (
                        <div
                          key={t.minutes}
                          className="flex items-baseline justify-between py-2.5"
                        >
                          <span className="font-mono text-xs font-semibold text-white/85">
                            {formatMinutes(t.minutes)}
                          </span>
                          <span className="font-mono text-2xl font-black tabular-nums text-fuchsia-300">
                            {formatINR(t.price)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {gta6Ext.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px] text-white/80">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-white/50">
                          Extend
                        </span>
                        {gta6Ext.map((ext) => (
                          <span key={ext.minutes} className="tabular-nums">
                            +{formatMinutes(ext.minutes)}{" "}
                            <strong className="text-white">{formatINR(ext.price)}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <p className="mt-4 border-t border-white/[0.12] pt-3 font-mono text-[10px] leading-relaxed text-rose-300">
                    {MODE_LABELS["GTA 6"].policy}
                  </p>
                </div>
              )}

              {/* SimDrive Racing Block */}
              {hasSimDrive && (
                <div
                  className={`flex flex-1 flex-col justify-between rounded-2xl border p-5 ${
                    isLight
                      ? "border-neutral-900 bg-white"
                      : "border-white/[0.14] bg-[#0B0E17]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-heading text-2xl font-extrabold tracking-tight">
                          SimDrive
                        </h2>
                        <p className={`font-mono text-[10px] uppercase tracking-wider ${textMuted}`}>
                          Logitech G923 Wheel
                        </p>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                          isLight
                            ? "border-amber-600/30 bg-amber-50 text-amber-800"
                            : "border-amber-400/35 bg-amber-400/10 text-amber-300"
                        }`}
                      >
                        1 DRIVER
                      </span>
                    </div>

                    <div
                      className={`mt-4 divide-y border-y ${
                        isLight
                          ? "divide-neutral-200 border-neutral-200"
                          : "divide-white/[0.08] border-white/[0.08]"
                      }`}
                    >
                      {simDriveTiers.map((t) => (
                        <div
                          key={t.minutes}
                          className="flex items-baseline justify-between py-2"
                        >
                          <span className="font-mono text-xs font-semibold">
                            {formatMinutes(t.minutes)}
                          </span>
                          <span
                            className={`font-mono text-xl font-extrabold tabular-nums ${
                              isLight ? "text-[#090B10]" : "text-available"
                            }`}
                          >
                            {formatINR(t.price)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {simDriveExt.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px]">
                        <span className={`text-[9px] font-bold uppercase tracking-wider ${textMuted}`}>
                          Extend
                        </span>
                        {simDriveExt.map((ext) => (
                          <span key={ext.minutes} className="tabular-nums">
                            <span className={textMuted}>+{formatMinutes(ext.minutes)}</span>{" "}
                            <strong>{formatINR(ext.price)}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <p
                    className={`mt-4 border-t pt-3 font-mono text-[10px] leading-relaxed ${borderSub} ${
                      isLight ? "text-amber-800" : "text-amber-300/90"
                    }`}
                  >
                    {MODE_LABELS.SimDrive.policy}
                  </p>
                </div>
              )}
            </aside>
          </div>

          {/* 3. Bold Architectural Poster Footer */}
          <footer
            className={`flex flex-col items-start justify-between gap-2 border-t-2 pt-4 font-mono text-[10px] uppercase tracking-wider sm:flex-row sm:items-center ${borderMain}`}
          >
            <span className="font-bold">
              Custom Durations &amp; Group Sessions Available at Counter
            </span>
            <span className={textMuted}>
              {appName || "THE GRID"} · All Rates in INR
            </span>
          </footer>
        </div>
      </article>
    </div>
  );
}
