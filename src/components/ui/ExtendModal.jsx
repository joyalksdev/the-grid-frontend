// src/components/ui/ExtendModal.jsx
import { useState } from "react";
import { usePricing } from "../../context/PricingContext";
import { formatINR } from "../../utils/format";
import Sheet, { OptionCard, PRIMARY_BTN } from "./Sheet";
import PriceCalculator from "./PriceCalculator";

const DEFAULT_EXTENSIONS = { 15: 50, 30: 80, 60: 130 };
const COLS = { 3: "grid-cols-3", 4: "grid-cols-4" };

function ExtendForm({ screen, onConfirm, submitting }) {
  const { matrix, calculateSessionCost } = usePricing();

  const session = screen?.activeSession;
  const rawMode = session?.mode || "Single";
  const mode =
    rawMode === "GTA6_Launch" || rawMode === "GTA6" ? "GTA 6" : rawMode;

  const extensionOptions =
    matrix[mode]?.extensions ||
    matrix.GTA6_Launch?.extensions ||
    DEFAULT_EXTENSIONS;
  const optionKeys = Object.keys(extensionOptions);

  const [selectedMinutes, setSelectedMinutes] = useState(() => {
    const keys = optionKeys.map(Number);
    return keys.includes(30) ? 30 : keys[0] || 30;
  });
  const [custom, setCustom] = useState(null);

  const isCustom = selectedMinutes === "custom";
  const additionalMinutes = isCustom ? custom?.minutes || 0 : selectedMinutes;
  const additionalCost = isCustom
    ? custom?.cost || 0
    : calculateSessionCost(mode, selectedMinutes, true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting) return;
    if (
      !additionalMinutes ||
      additionalMinutes <= 0 ||
      !additionalCost ||
      additionalCost <= 0
    ) {
      return;
    }

    onConfirm({
      screenId: screen.screenId || screen.id || screen._id,
      additionalMinutes,
      additionalCost,
    });
  };

  return (
    <form id="extend-form" onSubmit={handleSubmit} className="space-y-4">
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-main">
          Additional Duration
        </legend>
        <div
          className={`grid gap-2 ${COLS[optionKeys.length + 1] || "grid-cols-4"}`}
        >
          {optionKeys.map((minsStr) => {
            const mins = Number(minsStr);
            const cost = extensionOptions[mins];

            return (
              <OptionCard
                key={`ext-option-${mins}`}
                name="extend-minutes"
                value={mins}
                checked={selectedMinutes === mins}
                onChange={() => setSelectedMinutes(mins)}
              >
                <span className="font-mono text-xs font-bold tabular-nums">
                  +{mins}&nbsp;min
                </span>
                <span className="font-mono text-[11px] tabular-nums text-sub">
                  {formatINR(cost)}
                </span>
              </OptionCard>
            );
          })}
          <OptionCard
            key="ext-option-custom"
            name="extend-minutes"
            value="custom"
            checked={isCustom}
            onChange={() => setSelectedMinutes("custom")}
          >
            <span className="text-xs font-semibold">Custom</span>
          </OptionCard>
        </div>
      </fieldset>

      {isCustom && (
        <PriceCalculator mode={mode} isExtension onChange={setCustom} />
      )}

      <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#070910] p-3.5">
        <span className="text-xs text-sub">Additional Fee</span>
        <span className="font-mono text-xl font-bold tabular-nums text-available">
          {formatINR(additionalCost)}
        </span>
      </div>
    </form>
  );
}

export default function ExtendModal({
  screen,
  isOpen,
  onClose,
  onConfirm,
  modalKey = 0,
}) {
  const [submitting, setSubmitting] = useState(false);
  const session = screen?.activeSession;
  const screenIdentifier = screen?.screenId || screen?.id || screen?._id;

  const handleConfirm = async (payload) => {
    try {
      setSubmitting(true);
      await onConfirm(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen && !!session}
      onClose={onClose}
      title="Extend Session"
      description={
        session ? `${screen.name} · ${session.player}` : screen?.name
      }
      footer={
        <button
          type="submit"
          form="extend-form"
          disabled={submitting}
          className={PRIMARY_BTN}
        >
          {submitting ? "Extending..." : "Confirm Extension"}
        </button>
      }
    >
      {isOpen && session && (
        <ExtendForm
          key={`${screenIdentifier ?? "none"}-${modalKey}`}
          screen={screen}
          onConfirm={handleConfirm}
          submitting={submitting}
        />
      )}
    </Sheet>
  );
}
