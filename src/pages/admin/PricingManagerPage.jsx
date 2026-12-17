// src/pages/admin/PricingManagerPage.jsx
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Lock,
  FloppyDisk,
  ArrowsCounterClockwise,
  FilePdf,
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext";
import { usePricing } from "../../context/PricingContext";
import { pricingService } from "../../services/pricingService";
import { notify } from "../../utils/toastController";
import Loader from "../../components/ui/Loader";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Tooltip from "../../components/ui/Tooltip";
import ExportPdfModal from "../../components/pricing/ExportPdfModal";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

export default function PricingManagerPage() {
  const { user } = useAuth();
  const { matrix, loading, fetchPricing, getTiers } = usePricing();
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

  const [localMatrix, setLocalMatrix] = useState(null);
  const [activeTab, setActiveTab] = useState("Single");
  const [savingMatrix, setSavingMatrix] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const workingMatrix = localMatrix || matrix;
  const modeKeys = Object.keys(workingMatrix || { Single: {} });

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
              Pricing Matrix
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
            Base session durations and extension rates per console mode.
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

          {canEdit ? (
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

      <ConfirmModal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={handleResetDefaultsConfirm}
        title="Reset Rates to Defaults"
        message="Reset all session durations and rate matrix configurations to default standard values?"
        confirmText="Reset"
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
