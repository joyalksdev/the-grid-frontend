// src/pages/admin/PricingManagerPage.jsx
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Lock,
  FloppyDisk,
  ArrowsCounterClockwise,
  FilePdf,
  Tag,
  Plus,
  PencilSimple,
  Trash,
  Clock,
  Lightning,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext";
import { usePricing } from "../../context/PricingContext";
import { computeOfferBenefit } from "../../utils/offerPricing";
import { pricingService } from "../../services/pricingService";
import { notify } from "../../utils/toastController";
import { formatINR } from "../../utils/format";
import { formatMinutes } from "../../components/ui/PriceCalculator";
import Loader from "../../components/ui/Loader";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Tooltip from "../../components/ui/Tooltip";
import ExportPdfModal from "../../components/pricing/ExportPdfModal";
import OfferFormSheet from "../../components/pricing/OfferFormSheet";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

const STARTER_OFFERS = [
  {
    _presetKey: "hour-power",
    title: "Hour Power Bonus",
    subtitle: "Play 1 hour and get 15 minutes free",
    applicableModes: [],
    minDuration: 60,
    discountType: "none",
    discountValue: 0,
    bonusMinutes: 15,
    repeatPerBlock: false,
    applyToExtensions: false,
    isActive: true,
  },
  {
    _presetKey: "squad-deal",
    title: "Squad Hour Deal",
    subtitle: "4 players for 1 hour: ₹30 off + 30 min free",
    applicableModes: ["Big"],
    minDuration: 60,
    discountType: "flat",
    discountValue: 30,
    bonusMinutes: 30,
    repeatPerBlock: false,
    applyToExtensions: false,
    isActive: true,
  },
];

export default function PricingManagerPage() {
  const { user } = useAuth();
  const { matrix, offers, loading, fetchPricing, getTiers } = usePricing();
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const canEdit = useMemo(() => {
    if (!user) return false;
    const role = (user.role || "").toLowerCase();
    const uname = (user.username || "").toLowerCase();
    const email = (user.email || "").toLowerCase();

    return (
      role === "owner" ||
      role === "admin" ||
      uname.includes("owner") ||
      uname.includes("admin") ||
      email.includes("owner")
    );
  }, [user]);

  const readOnlyTooltip =
    "Only owner and authorized admins can edit pricing matrix";

  const [section, setSection] = useState("matrix"); // "matrix" | "offers"
  const [localMatrix, setLocalMatrix] = useState(null);
  const [activeTab, setActiveTab] = useState("Single");
  const [savingMatrix, setSavingMatrix] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  // Offer Maker state
  const [offerSheetOpen, setOfferSheetOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState(null);
  const [savingOffer, setSavingOffer] = useState(false);
  const [togglingOfferId, setTogglingOfferId] = useState(null);
  const [deleteOfferTarget, setDeleteOfferTarget] = useState(null);

  const workingMatrix = localMatrix || matrix;
  const modeKeys = Object.keys(workingMatrix || { Single: {} });
  const activeOffersCount = useMemo(
    () => (offers || []).filter((o) => o.isActive).length,
    [offers]
  );

  const handleDurationKeyChange = (
    mode,
    category,
    oldDurationKey,
    newDurationVal
  ) => {
    if (!canEdit) return;
    const newKey = Math.max(1, parseInt(newDurationVal, 10) || 0);
    const base = localMatrix || JSON.parse(JSON.stringify(matrix || {}));
    const existingPrice = base[mode][category][oldDurationKey];

    const categoryCopy = { ...base[mode][category] };
    delete categoryCopy[oldDurationKey];
    categoryCopy[newKey] = existingPrice;

    setLocalMatrix({
      ...base,
      [mode]: {
        ...base[mode],
        [category]: categoryCopy,
      },
    });
  };

  const handleRateChange = (mode, category, durationKey, val) => {
    if (!canEdit) return;
    const num = Math.max(0, parseInt(val, 10) || 0);
    const base = localMatrix || JSON.parse(JSON.stringify(matrix || {}));
    setLocalMatrix({
      ...base,
      [mode]: {
        ...base[mode],
        [category]: {
          ...base[mode]?.[category],
          [durationKey]: num,
        },
      },
    });
  };

  const handleSaveMatrix = async () => {
    if (!canEdit) return;
    setSavingMatrix(true);
    try {
      await pricingService.updatePricing(workingMatrix);
      notify.success("Rate matrix saved");
      setLocalMatrix(null);
      fetchPricing();
    } catch (err) {
      notify.error(
        err.response?.data?.error || "Failed to update pricing rates"
      );
    } finally {
      setSavingMatrix(false);
    }
  };

  const handleResetDefaultsConfirm = async () => {
    if (!canEdit) return;
    setResetting(true);
    try {
      await pricingService.resetPricing();
      notify.success("Pricing matrix reset to defaults");
      setLocalMatrix(null);
      fetchPricing();
    } catch (err) {
      notify.error(err.response?.data?.error || "Failed to reset pricing");
    } finally {
      setResetting(false);
      setResetModalOpen(false);
    }
  };

  const handleSaveOffer = async (payload) => {
    if (!canEdit) return;
    setSavingOffer(true);
    try {
      if (editingOffer?._id) {
        await pricingService.updateOffer(editingOffer._id, payload);
        notify.success("Offer updated");
      } else {
        await pricingService.createOffer(payload);
        notify.success("Offer published live");
      }
      setOfferSheetOpen(false);
      setEditingOffer(null);
      fetchPricing();
    } catch (err) {
      notify.error(err.response?.data?.error || "Failed to save offer");
    } finally {
      setSavingOffer(false);
    }
  };

  const handleToggleOfferActive = async (offer) => {
    if (!canEdit || togglingOfferId) return;
    setTogglingOfferId(offer._id);
    try {
      await pricingService.updateOffer(offer._id, {
        isActive: !offer.isActive,
      });
      notify.success(offer.isActive ? "Offer paused" : "Offer activated");
      fetchPricing();
    } catch (err) {
      notify.error(err.response?.data?.error || "Failed to toggle offer");
    } finally {
      setTogglingOfferId(null);
    }
  };

  const handleDeleteOfferConfirm = async () => {
    if (!canEdit || !deleteOfferTarget) return;
    try {
      await pricingService.deleteOffer(deleteOfferTarget._id);
      notify.success("Offer removed");
      setDeleteOfferTarget(null);
      fetchPricing();
    } catch (err) {
      notify.error(err.response?.data?.error || "Failed to delete offer");
    }
  };

  if (loading) {
    return (
      <Loader
        variant="skeleton-form"
        lines={3}
        text="Loading pricing matrix..."
      />
    );
  }

  const isGta6Tab = /gta\s*(6|vi)/i.test(activeTab);

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-3.5 border-b border-white/[0.07] pb-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Pricing &amp; Offers
            </h1>
            {!canEdit && (
              <span
                title={readOnlyTooltip}
                className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300"
              >
                <Lock size={10} /> Read-Only
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Manage console rates, extension add-ons, and live promotional deals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 font-mono text-xs font-semibold text-main transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan ${FOCUS}`}
          >
            <FilePdf size={14} weight="duotone" className="text-primary-cyan" />
            <span>Export PDF</span>
          </button>

          {section === "offers" ? (
            canEdit && (
              <button
                type="button"
                onClick={() => {
                  setEditingOffer(null);
                  setOfferSheetOpen(true);
                }}
                className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] ${FOCUS}`}
              >
                <Plus size={14} weight="bold" />
                <span>New Offer</span>
              </button>
            )
          ) : canEdit ? (
            <>
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetModalOpen(true)}
                className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 font-mono text-xs font-semibold text-sub transition-colors hover:border-white/[0.16] hover:text-main ${FOCUS}`}
              >
                <ArrowsCounterClockwise size={14} />
                <span>Reset Defaults</span>
              </button>

              <button
                type="button"
                onClick={handleSaveMatrix}
                disabled={savingMatrix}
                className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] disabled:opacity-50 ${FOCUS}`}
              >
                <FloppyDisk size={14} weight="bold" />
                {savingMatrix ? "Saving..." : "Save Matrix"}
              </button>
            </>
          ) : (
            <Tooltip content={readOnlyTooltip}>
              <button
                type="button"
                disabled
                className="flex h-8.5 cursor-not-allowed items-center gap-1.5 rounded-xl border border-white/[0.06] bg-[#0b0e17] px-3.5 font-mono text-xs font-semibold text-sub/50"
              >
                <Lock size={13} /> Save Matrix
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Top Section Switch: Rate Matrix vs Offers & Deals */}
      <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#090c14] p-1">
        <button
          type="button"
          onClick={() => setSection("matrix")}
          className={`flex h-8.5 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors ${FOCUS} ${
            section === "matrix"
              ? "bg-white/[0.1] text-main shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]"
              : "text-sub hover:text-main"
          }`}
        >
          <span>Rate Matrix</span>
        </button>

        <button
          type="button"
          onClick={() => setSection("offers")}
          className={`flex h-8.5 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors ${FOCUS} ${
            section === "offers"
              ? "bg-white/[0.1] text-main shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]"
              : "text-sub hover:text-main"
          }`}
        >
          <Tag size={13} weight="duotone" className="text-available" />
          <span>Offers &amp; Deals</span>
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
              activeOffersCount > 0
                ? "bg-available/15 text-available"
                : "bg-white/[0.06] text-sub"
            }`}
          >
            {activeOffersCount}
          </span>
        </button>
      </div>

      {section === "matrix" ? (
        <>
          {/* iOS Segmented Mode Selector Tabs */}
          <div
            role="tablist"
            aria-label="Gaming modes"
            className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#090c14] p-1 no-scrollbar"
          >
            {modeKeys.map((mode) => {
              const active = activeTab === mode;
              const isGta6 = /gta\s*(6|vi)/i.test(mode);
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(mode)}
                  className={`relative shrink-0 cursor-pointer rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    active
                      ? isGta6
                        ? "text-fuchsia-300"
                        : "text-main"
                      : "text-sub hover:text-main"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pricingModeSegment"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className={`absolute inset-0 rounded-lg border ${
                        isGta6
                          ? "border-fuchsia-500/40 bg-fuchsia-500/15"
                          : "border-white/[0.1] bg-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]"
                      }`}
                    />
                  )}
                  <span className="relative z-10">{mode}</span>
                </button>
              );
            })}
          </div>

          {/* Inputs Configuration Grid */}
          <div
            className={`overflow-hidden rounded-2xl border bg-[#0b0e17] p-4 sm:p-6 ${
              isGta6Tab
                ? "border-fuchsia-500/30 shadow-[inset_0_1px_0_0_rgba(232,121,249,0.2)]"
                : "border-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-main sm:text-base">
                  {activeTab} Mode Tiers
                </h2>
                <p className="text-xs text-sub">
                  Configure duration blocks and INR rates
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                  isGta6Tab
                    ? "bg-fuchsia-500/15 text-fuchsia-300"
                    : "bg-white/[0.05] text-sub"
                }`}
              >
                {isGta6Tab ? "Vice City Tier" : "Live Rates"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Standard Sessions Column */}
              <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#070910] p-4">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                  <h3 className="text-xs font-semibold text-main">
                    Base Sessions
                  </h3>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
                    Mins → INR
                  </span>
                </div>

                <div className="space-y-2.5">
                  {Object.keys(workingMatrix?.[activeTab]?.sessions || {})
                    .sort((a, b) => Number(a) - Number(b))
                    .map((durKey) => {
                      const currentPrice = workingMatrix[activeTab].sessions[durKey];
                      return (
                        <div
                          key={`session-${durKey}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0b0e17] p-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={1}
                              disabled={!canEdit}
                              value={durKey}
                              onChange={(e) =>
                                handleDurationKeyChange(
                                  activeTab,
                                  "sessions",
                                  durKey,
                                  e.target.value
                                )
                              }
                              className={`h-9 w-20 rounded-lg border border-white/[0.08] bg-[#070910] px-2 text-center font-mono text-xs font-bold text-main ${
                                !canEdit
                                  ? "cursor-not-allowed opacity-60"
                                  : "focus:border-white/[0.2]"
                              } ${FOCUS}`}
                            />
                            <span className="font-mono text-xs text-sub">min</span>
                          </div>

                          <div className="relative flex w-32 items-center">
                            <span className="absolute left-3 font-mono text-xs font-bold text-sub">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={0}
                              disabled={!canEdit}
                              value={currentPrice}
                              onChange={(e) =>
                                handleRateChange(
                                  activeTab,
                                  "sessions",
                                  durKey,
                                  e.target.value
                                )
                              }
                              className={`h-9 w-full rounded-lg border border-white/[0.08] bg-[#070910] pl-7 pr-3 font-mono text-xs font-bold text-emerald-400 ${
                                !canEdit
                                  ? "cursor-not-allowed opacity-60"
                                  : "focus:border-white/[0.2]"
                              } ${FOCUS}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Extension Rates Column */}
              <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#070910] p-4">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                  <h3 className="text-xs font-semibold text-main">
                    Extension Add-Ons
                  </h3>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
                    +Mins → INR
                  </span>
                </div>

                <div className="space-y-2.5">
                  {Object.keys(workingMatrix?.[activeTab]?.extensions || {})
                    .sort((a, b) => Number(a) - Number(b))
                    .map((durKey) => {
                      const currentPrice =
                        workingMatrix[activeTab].extensions[durKey];
                      return (
                        <div
                          key={`ext-${durKey}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0b0e17] p-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={1}
                              disabled={!canEdit}
                              value={durKey}
                              onChange={(e) =>
                                handleDurationKeyChange(
                                  activeTab,
                                  "extensions",
                                  durKey,
                                  e.target.value
                                )
                              }
                              className={`h-9 w-20 rounded-lg border border-white/[0.08] bg-[#070910] px-2 text-center font-mono text-xs font-bold text-main ${
                                !canEdit
                                  ? "cursor-not-allowed opacity-60"
                                  : "focus:border-white/[0.2]"
                              } ${FOCUS}`}
                            />
                            <span className="font-mono text-xs text-sub">min</span>
                          </div>

                          <div className="relative flex w-32 items-center">
                            <span className="absolute left-3 font-mono text-xs font-bold text-sub">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={0}
                              disabled={!canEdit}
                              value={currentPrice}
                              onChange={(e) =>
                                handleRateChange(
                                  activeTab,
                                  "extensions",
                                  durKey,
                                  e.target.value
                                )
                              }
                              className={`h-9 w-full rounded-lg border border-white/[0.08] bg-[#070910] pl-7 pr-3 font-mono text-xs font-bold text-emerald-400 ${
                                !canEdit
                                  ? "cursor-not-allowed opacity-60"
                                  : "focus:border-white/[0.2]"
                              } ${FOCUS}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Offers & Deals Manager */
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 sm:flex-row sm:items-center sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-main">
                Active Lounge Offers
              </h2>
              <p className="mt-0.5 text-xs text-sub">
                Best matching offer auto-applies in Start Session with strikethrough pricing and bonus time. Staff can skip or switch any offer in 1 tap.
              </p>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  setEditingOffer(null);
                  setOfferSheetOpen(true);
                }}
                className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-primary-cyan/40 bg-primary-cyan/10 px-3.5 font-mono text-xs font-bold text-primary-cyan transition-colors hover:bg-primary-cyan/20 ${FOCUS}`}
              >
                <Plus size={14} weight="bold" />
                <span>Create Offer</span>
              </button>
            )}
          </div>

          {(!offers || offers.length === 0) ? (
            <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#0b0e17] p-6 text-center sm:p-8">
              <div className="mx-auto mb-3 grid size-11 place-items-center rounded-2xl border border-white/[0.08] bg-[#070910] text-available">
                <Tag size={20} weight="duotone" />
              </div>
              <h3 className="text-sm font-bold text-main">No offers configured yet</h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-sub">
                Create free-time bonuses, squad discounts, or combo deals. Pick a ready template below or build your own.
              </p>

              {canEdit && (
                <div className="mx-auto mt-5 grid max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTER_OFFERS.map((tpl) => (
                    <button
                      key={tpl._presetKey}
                      type="button"
                      onClick={() => {
                        setEditingOffer(tpl);
                        setOfferSheetOpen(true);
                      }}
                      className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border border-white/[0.09] bg-[#070910] p-3.5 text-left transition-colors hover:border-primary-cyan/45 ${FOCUS}`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-main">
                        <Lightning size={13} weight="fill" className="text-primary-cyan" />
                        {tpl.title}
                      </span>
                      <span className="text-[11px] text-sub">{tpl.subtitle}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {offers.map((offer) => {
                const sampleMode =
                  offer.applicableModes?.length > 0
                    ? offer.applicableModes[0]
                    : modeKeys[0] || "Single";
                const sampleMin = Math.max(15, Number(offer.minDuration) || 60);
                const sampleBase =
                  Number(workingMatrix?.[sampleMode]?.sessions?.[sampleMin]) ||
                  Number(workingMatrix?.[sampleMode]?.sessions?.[60]) ||
                  0;
                const preview = computeOfferBenefit(offer, sampleBase, sampleMin);

                return (
                  <article
                    key={offer._id}
                    className={`flex flex-col justify-between gap-3.5 rounded-2xl border bg-[#0b0e17] p-4 transition-colors ${
                      offer.isActive
                        ? "border-white/[0.1] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                        : "border-white/[0.05] opacity-65"
                    }`}
                  >
                    <div className="space-y-2.5">
                      {/* Header + Toggle */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`size-2 shrink-0 rounded-full ${
                                offer.isActive ? "bg-available" : "bg-sub/40"
                              }`}
                            />
                            <h3 className="truncate font-heading text-sm font-bold text-main">
                              {offer.title}
                            </h3>
                          </div>
                          {offer.subtitle && (
                            <p className="mt-0.5 text-xs text-sub">{offer.subtitle}</p>
                          )}
                        </div>

                        {canEdit && (
                          <button
                            type="button"
                            role="switch"
                            aria-checked={offer.isActive}
                            aria-label={`Toggle ${offer.title}`}
                            disabled={togglingOfferId === offer._id}
                            onClick={() => handleToggleOfferActive(offer)}
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${FOCUS} ${
                              offer.isActive
                                ? "border-available/50 bg-available/25"
                                : "border-white/[0.12] bg-[#070910]"
                            }`}
                          >
                            <span
                              className={`inline-block size-3.5 rounded-full transition-transform ${
                                offer.isActive
                                  ? "translate-x-4 bg-available"
                                  : "translate-x-0.5 bg-sub/60"
                              }`}
                            />
                          </button>
                        )}
                      </div>

                      {/* Reward & Scope Chips */}
                      <div className="flex flex-wrap gap-1.5">
                        {offer.discountType === "flat" && offer.discountValue > 0 && (
                          <span className="rounded-md border border-available/30 bg-available/10 px-2 py-0.5 font-mono text-[10px] font-bold text-available">
                            ₹{offer.discountValue} OFF
                          </span>
                        )}
                        {offer.discountType === "percentage" && offer.discountValue > 0 && (
                          <span className="rounded-md border border-available/30 bg-available/10 px-2 py-0.5 font-mono text-[10px] font-bold text-available">
                            {offer.discountValue}% OFF
                          </span>
                        )}
                        {Number(offer.bonusMinutes) > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 font-mono text-[10px] font-bold text-primary-cyan">
                            <Clock size={10} weight="bold" />+{offer.bonusMinutes}m FREE
                          </span>
                        )}
                        <span className="rounded-md border border-white/[0.08] bg-[#070910] px-2 py-0.5 font-mono text-[10px] font-semibold text-sub">
                          {offer.applicableModes?.length
                            ? offer.applicableModes.join(", ")
                            : "All Modes"}
                        </span>
                        <span className="rounded-md border border-white/[0.08] bg-[#070910] px-2 py-0.5 font-mono text-[10px] font-semibold text-sub">
                          {Number(offer.minDuration) > 0
                            ? `Min ${formatMinutes(offer.minDuration)}`
                            : "Any Duration"}
                        </span>
                        {offer.repeatPerBlock && Number(offer.minDuration) > 0 && (
                          <span className="rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                            Repeats / {offer.minDuration}m
                          </span>
                        )}
                        {offer.applyToExtensions && (
                          <span className="rounded-md border border-white/[0.08] bg-[#070910] px-2 py-0.5 font-mono text-[10px] font-semibold text-sub">
                            + Extensions
                          </span>
                        )}
                      </div>

                      {/* Real-Rate Live Preview Strip */}
                      {sampleBase > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#070910] px-3 py-2 text-xs">
                          <span className="font-mono text-[10px] text-sub">
                            Example: {sampleMode} {formatMinutes(sampleMin)}
                          </span>
                          <div className="flex items-center gap-1.5 font-mono tabular-nums">
                            {preview.discountAmount > 0 && (
                              <span className="text-[11px] text-sub/60 line-through">
                                {formatINR(sampleBase)}
                              </span>
                            )}
                            <span className="font-bold text-available">
                              {formatINR(preview.finalPrice)}
                            </span>
                            {preview.bonusMinutes > 0 && (
                              <span className="text-[10px] font-semibold text-primary-cyan">
                                ({formatMinutes(preview.totalMinutes)} play)
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {canEdit && (
                      <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] pt-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOffer(offer);
                            setOfferSheetOpen(true);
                          }}
                          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#070910] px-2.5 font-mono text-[11px] font-semibold text-sub transition-colors hover:border-white/[0.18] hover:text-main ${FOCUS}`}
                        >
                          <PencilSimple size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteOfferTarget(offer)}
                          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#070910] px-2.5 font-mono text-[11px] font-semibold text-sub transition-colors hover:border-occupied/40 hover:text-occupied ${FOCUS}`}
                        >
                          <Trash size={12} /> Remove
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <OfferFormSheet
        isOpen={offerSheetOpen}
        onClose={() => {
          setOfferSheetOpen(false);
          setEditingOffer(null);
        }}
        initialOffer={editingOffer}
        modeKeys={modeKeys}
        matrix={workingMatrix}
        submitting={savingOffer}
        onSave={handleSaveOffer}
      />

      <ConfirmModal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={handleResetDefaultsConfirm}
        title="Reset Rates to Defaults"
        message="Reset all session durations, rate matrix configurations, and offers to default standard values?"
        confirmText="Reset"
        danger={true}
      />

      <ConfirmModal
        isOpen={Boolean(deleteOfferTarget)}
        onClose={() => setDeleteOfferTarget(null)}
        onConfirm={handleDeleteOfferConfirm}
        title="Remove Offer"
        message={`Delete "${deleteOfferTarget?.title || ""}"? It will immediately stop applying to new sessions.`}
        confirmText="Remove"
        danger={true}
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
