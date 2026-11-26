// src/pages/admin/PricingManagerPage.jsx
import React, { useState, useEffect, useMemo } from "react";
import {
  Clock,
  Lock,
  FloppyDisk,
  Sliders,
  ArrowsCounterClockwise,
  Timer,
  Lightbulb,
  Sparkle
} from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext";
import { usePricing } from "../../context/PricingContext";
import { pricingService } from "../../services/pricingService";
import { notify } from "../../utils/toastController";
import Loader from "../../components/ui/Loader";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Tooltip from "../../components/ui/Tooltip";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

export default function PricingManagerPage() {
  const { user } = useAuth();
  const { matrix, loading, fetchPricing } = usePricing();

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

  const readOnlyTooltip = "Only owner and authorized admins can edit pricing matrix";

  const [localMatrix, setLocalMatrix] = useState(matrix);
  const [activeTab, setActiveTab] = useState("Single");
  const [savingMatrix, setSavingMatrix] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  useEffect(() => {
    if (matrix) {
      setLocalMatrix(JSON.parse(JSON.stringify(matrix)));
    }
  }, [matrix]);

  const modeKeys = Object.keys(localMatrix || { Single: {} });

  const handleDurationKeyChange = (mode, category, oldDurationKey, newDurationVal) => {
    if (!canEdit) return;
    const newKey = Math.max(1, parseInt(newDurationVal, 10) || 0);
    const existingPrice = localMatrix[mode][category][oldDurationKey];

    setLocalMatrix((prev) => {
      const categoryCopy = { ...prev[mode][category] };
      delete categoryCopy[oldDurationKey];
      categoryCopy[newKey] = existingPrice;

      return {
        ...prev,
        [mode]: {
          ...prev[mode],
          [category]: categoryCopy,
        },
      };
    });
  };

  const handleRateChange = (mode, category, durationKey, val) => {
    if (!canEdit) return;
    const num = Math.max(0, parseInt(val, 10) || 0);
    setLocalMatrix((prev) => ({
      ...prev,
      [mode]: {
        ...prev[mode],
        [category]: {
          ...prev[mode]?.[category],
          [durationKey]: num,
        },
      },
    }));
  };

  const handleSaveMatrix = async () => {
    if (!canEdit) return;
    setSavingMatrix(true);
    try {
      await pricingService.updatePricing(localMatrix);
      notify.success("Base rate matrix and durations saved successfully!");
      fetchPricing();
    } catch (err) {
      notify.error(err.response?.data?.error || "Failed to update pricing rates");
    } finally {
      setSavingMatrix(false);
    }
  };

  const handleResetDefaultsConfirm = async () => {
    if (!canEdit) return;
    setResetting(true);
    try {
      await pricingService.resetPricing();
      notify.success("Pricing matrix reset to default rates");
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
      <div className="py-20">
        <Loader variant="spinner" text="Loading pricing configuration from DB..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-body text-main">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 border-b border-border-divider pb-5 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-main">
              Pricing Matrix
            </h1>
            {!canEdit && (
              <span
                title={readOnlyTooltip}
                className="inline-flex items-center gap-1 rounded-md border border-warning/30 bg-warning/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-warning"
              >
                <Lock size={11} /> Read-Only
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Configure base session durations and extension rates per gaming mode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit ? (
            <>
              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-divider bg-card-panel px-3.5 text-xs font-semibold text-sub transition-colors hover:border-sub hover:text-main ${FOCUS}`}
              >
                <ArrowsCounterClockwise size={14} />
                <span>Reset Defaults</span>
              </button>

              <button
                type="button"
                onClick={handleSaveMatrix}
                disabled={savingMatrix}
                className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary-cyan px-4 text-xs font-bold text-app-bg transition-all hover:brightness-110 disabled:opacity-50 ${FOCUS}`}
              >
                <FloppyDisk size={15} weight="bold" />
                {savingMatrix ? "Saving..." : "Save Changes"}
              </button>
            </>
          ) : (
            <Tooltip content={readOnlyTooltip}>
              <button
                type="button"
                disabled
                className="flex h-9 cursor-not-allowed items-center gap-1.5 rounded-lg border border-border-divider bg-card-panel/50 px-4 text-xs font-semibold text-sub/50"
              >
                <Lock size={13} /> Save Changes
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Mode Selector Tabs */}
      <div className="flex overflow-x-auto border-b border-border-divider gap-2 pb-3 no-scrollbar">
        {modeKeys.map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setActiveTab(mode)}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-mono font-bold transition-all shrink-0 cursor-pointer ${FOCUS} ${
              activeTab === mode
                ? "border-primary-cyan/60 bg-primary-cyan/15 text-primary-cyan shadow-sm"
                : "border-border-divider bg-card-panel text-sub hover:text-main"
            }`}
          >
            <Sliders size={15} />
            {mode} Mode
          </button>
        ))}
      </div>

      {/* Inputs Configuration Grid */}
      <div className="rounded-2xl border border-border-divider bg-card-panel p-5 sm:p-8 shadow-xl backdrop-blur-xl space-y-6">
        <div className="flex items-center justify-between border-b border-border-divider/60 pb-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-main">{activeTab} Mode Pricing Matrix</h2>
            <p className="text-xs text-sub">Modify duration tiers and associated pricing blocks.</p>
          </div>
          <span className="rounded-md border border-border-divider bg-app-bg px-2.5 py-1 font-mono text-[11px] font-bold text-primary-cyan">
            Active Configuration
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Standard Sessions Column */}
          <div className="space-y-4 rounded-xl border border-border-divider/70 bg-app-bg/50 p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-border-divider/60 pb-3">
              <h4 className="font-heading text-sm font-bold text-main flex items-center gap-2">
                <Clock size={17} className="text-primary-cyan" /> Standard Sessions
              </h4>
              <div className="flex gap-16 font-mono text-[10px] uppercase tracking-wider text-sub">
                <span>Duration</span>
                <span>Rate (₹)</span>
              </div>
            </div>

            <div className="space-y-3">
              {Object.keys(localMatrix?.[activeTab]?.sessions || {})
                .sort((a, b) => Number(a) - Number(b))
                .map((durKey) => {
                  const currentPrice = localMatrix[activeTab].sessions[durKey];
                  const rowContent = (
                    <div key={`session-${durKey}`} className="flex items-center justify-between gap-4 bg-card-panel/60 p-2.5 rounded-xl border border-border-divider/60">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          disabled={!canEdit}
                          value={durKey}
                          onChange={(e) =>
                            handleDurationKeyChange(activeTab, "sessions", durKey, e.target.value)
                          }
                          className={`h-10 w-24 rounded-lg border border-border-divider bg-app-bg px-2 font-mono text-sm font-bold text-main text-center ${
                            !canEdit ? "cursor-not-allowed opacity-60" : "focus:border-primary-cyan"
                          } ${FOCUS}`}
                        />
                        <span className="text-xs font-semibold text-sub font-mono">Mins</span>
                      </div>

                      <div className="relative flex items-center w-36">
                        <span className="absolute left-3 font-mono text-xs text-sub font-bold">₹</span>
                        <input
                          type="number"
                          min={0}
                          disabled={!canEdit}
                          value={currentPrice}
                          onChange={(e) =>
                            handleRateChange(activeTab, "sessions", durKey, e.target.value)
                          }
                          className={`h-10 w-full rounded-lg border border-border-divider bg-app-bg pl-7 pr-3 font-mono text-sm font-bold text-emerald-400 ${
                            !canEdit ? "cursor-not-allowed opacity-60" : "focus:border-primary-cyan"
                          } ${FOCUS}`}
                        />
                      </div>
                    </div>
                  );

                  return canEdit ? rowContent : <Tooltip key={`session-${durKey}`} content={readOnlyTooltip}>{rowContent}</Tooltip>;
                })}
            </div>
          </div>

          {/* Extension Rates Column */}
          <div className="space-y-4 rounded-xl border border-border-divider/70 bg-app-bg/50 p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-border-divider/60 pb-3">
              <h4 className="font-heading text-sm font-bold text-main flex items-center gap-2">
                <Timer size={17} className="text-primary-cyan" /> Extension Rates
              </h4>
              <div className="flex gap-16 font-mono text-[10px] uppercase tracking-wider text-sub">
                <span>Duration</span>
                <span>Rate (₹)</span>
              </div>
            </div>

            <div className="space-y-3">
              {Object.keys(localMatrix?.[activeTab]?.extensions || {})
                .sort((a, b) => Number(a) - Number(b))
                .map((durKey) => {
                  const currentPrice = localMatrix[activeTab].extensions[durKey];
                  const rowContent = (
                    <div key={`ext-${durKey}`} className="flex items-center justify-between gap-4 bg-card-panel/60 p-2.5 rounded-xl border border-border-divider/60">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          disabled={!canEdit}
                          value={durKey}
                          onChange={(e) =>
                            handleDurationKeyChange(activeTab, "extensions", durKey, e.target.value)
                          }
                          className={`h-10 w-24 rounded-lg border border-border-divider bg-app-bg px-2 font-mono text-sm font-bold text-main text-center ${
                            !canEdit ? "cursor-not-allowed opacity-60" : "focus:border-primary-cyan"
                          } ${FOCUS}`}
                        />
                        <span className="text-xs font-semibold text-sub font-mono">Mins</span>
                      </div>

                      <div className="relative flex items-center w-36">
                        <span className="absolute left-3 font-mono text-xs text-sub font-bold">₹</span>
                        <input
                          type="number"
                          min={0}
                          disabled={!canEdit}
                          value={currentPrice}
                          onChange={(e) =>
                            handleRateChange(activeTab, "extensions", durKey, e.target.value)
                          }
                          className={`h-10 w-full rounded-lg border border-border-divider bg-app-bg pl-7 pr-3 font-mono text-sm font-bold text-emerald-400 ${
                            !canEdit ? "cursor-not-allowed opacity-60" : "focus:border-primary-cyan"
                          } ${FOCUS}`}
                        />
                      </div>
                    </div>
                  );

                  return canEdit ? rowContent : <Tooltip key={`ext-${durKey}`} content={readOnlyTooltip}>{rowContent}</Tooltip>;
                })}
            </div>
          </div>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      <ConfirmModal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={handleResetDefaultsConfirm}
        title="Reset Rates to System Defaults"
        message="Are you sure you want to reset all session durations and rate matrix configurations to default standard values?"
        confirmText="Reset to Defaults"
        danger={true}
      />
    </div>
  );
}