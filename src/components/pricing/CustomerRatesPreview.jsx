// src/components/pricing/CustomerRatesPreview.jsx: Fullscreen customer-facing rate board overlay for counter display
import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  X,
  ArrowsOut,
  ArrowsIn,
  Info,
  WarningOctagon,
  Users,
  Tag,
} from "@phosphor-icons/react";
import { usePricing } from "../../context/PricingContext";
import { formatINR } from "../../utils/format";
import { formatMinutes } from "../ui/PriceCalculator";

const CUSTOMER_MODE_COPY = {
  Single: {
    title: "Single Player",
    subtitle: "Solo console station",
    playersLabel: "1 Player",
    players: 1,
  },
  Dual: {
    title: "Dual Mode",
    subtitle: "Co-op or 1v1 head-to-head",
    playersLabel: "2 Players",
    players: 2,
  },
  Triple: {
    title: "Triple Mode",
    subtitle: "3-player squad session",
    playersLabel: "3 Players",
    players: 3,
  },
  Big: {
    title: "Squad / Big Mode",
    subtitle: "4-player party setup",
    playersLabel: "Up to 4 Players",
    players: 4,
  },
  SimDrive: {
    title: "SimDrive Rig",
    subtitle: "Logitech G923 racing wheel & pedals",
    playersLabel: "1 Driver",
    players: 1,
    policy:
      "Solo sessions are private. Shared SimDrive turns add ₹20 per extra player.",
  },
  "GTA 6": {
    title: "Grand Theft Auto VI",
    subtitle: "Dedicated PS5 session",
    playersLabel: "1 Player",
    players: 1,
    isGta6: true,
    ageWarning:
      "18+ Mature Content: Strictly for players aged 18 and above. Age verification may be required at the counter.",
  },
};

export default function CustomerRatesPreview({
  isOpen,
  onClose,
  modeKeys,
  getTiers,
}) {
  const { getActiveOffers, calculateSessionPricing } = usePricing();
  const activeOffers = getActiveOffers();
  const reduceMotion = useReducedMotion();
  const [viewFilter, setViewFilter] = useState("both"); // "both" | "sessions" | "extensions"
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleClose = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    onClose();
  }, [onClose]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Fullscreen may be blocked by browser policy; overlay still fills viewport cleanly
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        handleClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, handleClose]);

  const visibleGroups =
    viewFilter === "sessions"
      ? [{ key: "sessions", label: "Standard Sessions", isExtension: false }]
      : viewFilter === "extensions"
      ? [{ key: "extensions", label: "Time Extensions", isExtension: true }]
      : [
          { key: "sessions", label: "Standard Sessions", isExtension: false },
          { key: "extensions", label: "Time Extensions", isExtension: true },
        ];

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Customer Rate Board"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className="fixed inset-0 z-[1200] flex flex-col overflow-y-auto bg-[#05070E] font-body text-main"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 75% 40% at 50% 0%, rgba(0, 246, 255, 0.08), transparent 65%)",
          }}
        >
          {/* Top Display Bar */}
          <header className="sticky top-0 z-10 border-b border-white/[0.08] bg-[#05070E]/90 backdrop-blur-xl">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="The Grid"
                  className="h-8 w-auto object-contain"
                />
                <div className="leading-none">
                  <span
                    translate="no"
                    className="font-logo text-base font-bold uppercase tracking-wider text-main sm:text-lg"
                  >
                    THE <span className="text-primary-cyan">GRID</span>
                  </span>
                  <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-sub">
                    Gaming Lounge Rate Board
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {/* View Filter */}
                <div
                  role="group"
                  aria-label="Rate view filter"
                  className="hidden items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0b0e17] p-1 sm:inline-flex"
                >
                  {[
                    { id: "both", label: "All Rates" },
                    { id: "sessions", label: "Sessions" },
                    { id: "extensions", label: "Extensions" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setViewFilter(tab.id)}
                      className={`h-8 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-colors ${
                        viewFilter === tab.id
                          ? "bg-white/[0.1] text-main"
                          : "text-sub hover:text-main"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0b0e17] px-3.5 font-mono text-xs font-semibold text-main transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan active:scale-[0.98]"
                >
                  {isFullscreen ? (
                    <ArrowsIn size={15} weight="bold" />
                  ) : (
                    <ArrowsOut size={15} weight="bold" />
                  )}
                  <span className="hidden md:inline">
                    {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 font-mono text-xs font-bold text-[#05070E] transition-colors hover:bg-white/90 active:scale-[0.98]"
                >
                  <X size={14} weight="bold" />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </header>

          {/* Customer-Readable Rate Showcase */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-6 sm:px-8 sm:py-8">
            <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h1 className="font-heading text-2xl font-bold tracking-tight text-main sm:text-3xl">
                  Play Rates &amp; Time Packages
                </h1>
                <p className="mt-1 text-sm text-sub">
                  Pick your setup and duration. Ask the counter to extend anytime during your session.
                </p>
              </div>
              <span className="font-mono text-xs text-sub">
                All prices in INR (₹)
              </span>
            </div>

            {/* Customer-Facing Active Offers Strip */}
            {activeOffers.length > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-2.5 rounded-2xl border border-available/30 bg-available/[0.07] px-4 py-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-available">
                  <Tag size={15} weight="fill" />
                  Special Offers
                </span>
                <div className="flex flex-wrap gap-2">
                  {activeOffers.map((offer) => (
                    <span
                      key={offer._id}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#0b0e17] px-3 py-1.5 text-xs"
                    >
                      <strong className="font-bold text-main">{offer.title}</strong>
                      {offer.subtitle && (
                        <span className="text-sub">{offer.subtitle}</span>
                      )}
                      {offer.discountType === "flat" && offer.discountValue > 0 && (
                        <span className="rounded bg-available/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-available">
                          ₹{offer.discountValue} OFF
                        </span>
                      )}
                      {offer.discountType === "percentage" && offer.discountValue > 0 && (
                        <span className="rounded bg-available/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-available">
                          {offer.discountValue}% OFF
                        </span>
                      )}
                      {Number(offer.bonusMinutes) > 0 && (
                        <span className="rounded bg-primary-cyan/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-cyan">
                          +{offer.bonusMinutes}m FREE
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {modeKeys.map((modeKey) => {
                const info = CUSTOMER_MODE_COPY[modeKey] || {
                  title: `${modeKey} Mode`,
                  subtitle: "Console gaming setup",
                  playersLabel: "1 Player",
                  players: 1,
                };

                return (
                  <article
                    key={modeKey}
                    className={`flex flex-col rounded-3xl border bg-[#0b0e17] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.55),inset_0_1px_0_0_rgba(255,255,255,0.07)] ${
                      info.isGta6
                        ? "border-fuchsia-400/40"
                        : "border-white/[0.1]"
                    }`}
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                      <div className="flex min-w-0 items-center gap-3">
                        {info.isGta6 && (
                          <img
                            src="/gta-6-logo.png"
                            alt="GTA 6"
                            className="h-7 w-auto shrink-0 object-contain"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                        <div className="min-w-0">
                          <h2 className="truncate font-heading text-lg font-bold tracking-tight text-main">
                            {info.title}
                          </h2>
                          <p className="mt-0.5 text-xs text-sub">{info.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {info.isGta6 && (
                          <span className="rounded-lg border border-occupied/50 bg-occupied/15 px-2 py-1 font-mono text-[11px] font-extrabold tracking-wide text-occupied">
                            18+
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#070910] px-2.5 py-1 font-mono text-[11px] font-semibold text-main">
                          <Users size={12} className="text-primary-cyan" />
                          {info.playersLabel}
                        </span>
                      </div>
                    </div>

                    {/* Large Customer-Friendly Price Rows */}
                    <div className="mt-5 flex flex-1 flex-col gap-5">
                      {visibleGroups.map(({ key, label, isExtension }) => {
                        const tiers = getTiers(modeKey, isExtension);
                        if (!tiers.length) return null;

                        return (
                          <div key={key}>
                            <h3 className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-sub">
                              {label}
                            </h3>
                            <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#070910]">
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
                                    className="flex items-center justify-between gap-4 px-4 py-3"
                                  >
                                    <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-main">
                                      <span>{formatMinutes(t.minutes)}</span>
                                      {evalRes.hasBonusTime && (
                                        <span className="rounded-md bg-primary-cyan/15 px-2 py-0.5 font-mono text-[10px] font-bold text-primary-cyan">
                                          +{evalRes.bonusMinutes}m FREE
                                        </span>
                                      )}
                                    </span>
                                    <div className="text-right font-mono tabular-nums">
                                      <div className="flex items-baseline justify-end gap-2">
                                        {evalRes.hasDiscount && (
                                          <span className="text-xs text-sub/60 line-through">
                                            {formatINR(t.price)}
                                          </span>
                                        )}
                                        <span
                                          className={`text-lg font-bold ${
                                            info.isGta6
                                              ? "text-fuchsia-300"
                                              : "text-available"
                                          }`}
                                        >
                                          {formatINR(displayPrice)}
                                        </span>
                                      </div>
                                      {info.players > 1 && (
                                        <p className="text-[11px] text-sub">
                                          {formatINR(Math.round(displayPrice / info.players))} / player
                                        </p>
                                      )}
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        );
                      })}

                      {/* SimDrive Policy */}
                      {info.policy && (
                        <div className="mt-auto flex items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5">
                          <Info
                            size={16}
                            weight="fill"
                            className="mt-0.5 shrink-0 text-amber-300"
                          />
                          <p className="text-xs leading-relaxed text-amber-100/90">
                            {info.policy}
                          </p>
                        </div>
                      )}

                      {/* GTA 6 18+ Age Restriction Notice */}
                      {info.ageWarning && (
                        <div className="mt-auto flex items-start gap-2.5 rounded-2xl border border-occupied/35 bg-occupied/10 p-3.5">
                          <WarningOctagon
                            size={17}
                            weight="fill"
                            className="mt-0.5 shrink-0 text-occupied"
                          />
                          <div className="space-y-0.5">
                            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-occupied">
                              Age Restricted · 18+ Only
                            </p>
                            <p className="text-xs leading-relaxed text-main/85">
                              {info.ageWarning}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </main>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
