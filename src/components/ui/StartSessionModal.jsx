// src/components/ui/StartSessionModal.jsx
import { useState, useMemo } from "react";
import { ArrowRight, Receipt } from "@phosphor-icons/react";
import { usePricing } from "../../context/PricingContext";
import { formatINR } from "../../utils/format";
import Sheet, { OptionCard, INPUT_CLASS, PRIMARY_BTN, FOCUS } from "./Sheet";
import PriceCalculator from "./PriceCalculator";

const MODE_OPTIONS = [
  { value: "SimDrive", label: "SimDrive", detail: "Wheel Setup", simOnly: true },
  { value: "Single", label: "Single", detail: "1 Player" },
  { value: "Dual", label: "Dual", detail: "2 Players" },
  { value: "Triple", label: "Triple", detail: "3 Players" },
  { value: "Big", label: "Big Mode", detail: "4 Players" },
  { value: "GTA 6", label: "GTA 6", detail: "1 Player", isGta6: true },
];

const COLS = { 3: "grid-cols-3", 4: "grid-cols-4" };

function getPlayersCount(selectedMode) {
  if (
    selectedMode === "SimDrive" ||
    selectedMode === "Single" ||
    selectedMode === "GTA 6" ||
    selectedMode === "GTA6_Launch"
  )
    return 1;
  if (selectedMode === "Dual") return 2;
  if (selectedMode === "Triple") return 3;
  if (selectedMode === "Party") return 7;
  return 4;
}

function getInitialDuration(matrix, defaultMode) {
  const sessionTable = matrix?.[defaultMode]?.sessions || {};
  const keys = Object.keys(sessionTable).map(Number).sort((a, b) => a - b);
  return keys.includes(30) ? 30 : keys[0] || 30;
}

function StartSessionForm({
  screenIdentifier,
  isSimDriveScreen,
  onSubmit,
  collectNow,
  onToggleCollectNow,
  submitting,
}) {
  const { matrix, calculateSessionCost } = usePricing();

  const [player, setPlayer] = useState("");
  const [mode, setMode] = useState(() =>
    isSimDriveScreen ? "SimDrive" : "Single"
  );
  const [duration, setDuration] = useState(() =>
    getInitialDuration(matrix, isSimDriveScreen ? "SimDrive" : "Single")
  );
  const [custom, setCustom] = useState(null);

  const availableDurations = useMemo(() => {
    const sessionTable = matrix?.[mode]?.sessions || {};
    const keys = Object.keys(sessionTable).map(Number).sort((a, b) => a - b);
    return keys.length > 0 ? keys : [15, 30, 60];
  }, [matrix, mode]);

  const isCustom = duration === "custom";

  const calculatedCost = useMemo(
    () =>
      isCustom
        ? custom?.cost || 0
        : calculateSessionCost(mode, duration, false),
    [isCustom, custom, mode, duration, calculateSessionCost]
  );
  const billedMinutes = isCustom ? custom?.minutes || 0 : duration;

  const modes = MODE_OPTIONS.filter((o) => !o.simOnly || isSimDriveScreen);

  const handleModeChange = (value) => {
    setMode(value);
    const newKeys = Object.keys(matrix?.[value]?.sessions || {})
      .map(Number)
      .sort((a, b) => a - b);
    if (!isCustom && newKeys.length > 0 && !newKeys.includes(Number(duration))) {
      setDuration(newKeys.includes(30) ? 30 : newKeys[0] || 30);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting) return;
    const finalCost = calculatedCost > 0 ? calculatedCost : 0;
    const finalMinutes = billedMinutes > 0 ? billedMinutes : 30;

    const now = new Date();
    const endTime = new Date(now.getTime() + finalMinutes * 60 * 1000);

    onSubmit({
      screenId: screenIdentifier,
      player: player.trim() || "Guest",
      mode,
      playersCount: getPlayersCount(mode),
      duration: finalMinutes,
      cost: finalCost,
      startTime: now.toISOString(),
      endTime: endTime.toISOString(),
      openEarlyPayment: collectNow,
    });
  };

  return (
    <form
      id="start-session-form"
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <div>
        <label
          htmlFor="start-player-name"
          className="mb-1.5 block text-xs font-medium text-main"
        >
          Player Name
        </label>
        <input
          id="start-player-name"
          name="player"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={player}
          onChange={(e) => setPlayer(e.target.value)}
          placeholder="e.g., Rahul (optional, defaults to Guest)"
          className={INPUT_CLASS}
        />
      </div>

      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-main">
          Gaming Mode
        </legend>
        <div
          className={`grid gap-2 ${
            modes.length >= 4 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-3"
          }`}
        >
          {modes.map((o) => (
            <OptionCard
              key={`mode-option-${o.value}`}
              name="start-mode"
              value={o.value}
              variant={o.isGta6 ? "gta6" : "default"}
              checked={mode === o.value}
              onChange={() => handleModeChange(o.value)}
            >
              {o.isGta6 ? (
                <span className="inline-flex items-center justify-center gap-1.5">
                  <img
                    src="/gta-6-logo.png"
                    alt="GTA 6"
                    className="h-4 w-auto object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <span className="text-xs font-bold text-fuchsia-300">
                    {o.label}
                  </span>
                </span>
              ) : (
                <span className="text-xs font-semibold">{o.label}</span>
              )}
              <span className="text-[11px] text-sub">{o.detail}</span>
            </OptionCard>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-main">
          Duration
        </legend>
        <div
          className={`grid gap-2 ${
            COLS[availableDurations.length + 1] || "grid-cols-4"
          }`}
        >
          {availableDurations.map((mins) => (
            <OptionCard
              key={`dur-option-${mins}`}
              name="start-duration"
              value={mins}
              checked={duration === mins}
              onChange={() => setDuration(mins)}
            >
              <span className="font-mono text-xs font-bold tabular-nums">
                {mins >= 60 && mins % 60 === 0
                  ? `${mins / 60}\u00A0hr`
                  : `${mins}\u00A0min`}
              </span>
            </OptionCard>
          ))}
          <OptionCard
            key="dur-option-custom"
            name="start-duration"
            value="custom"
            checked={isCustom}
            onChange={() => setDuration("custom")}
          >
            <span className="text-xs font-semibold">Custom</span>
          </OptionCard>
        </div>
      </fieldset>

      {isCustom && <PriceCalculator mode={mode} onChange={setCustom} />}

      <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 py-3">
        <span className="text-xs font-medium text-sub">Session Total</span>
        <span className="font-mono text-xl font-bold tabular-nums text-available">
          {formatINR(calculatedCost)}
        </span>
      </div>

      {/* Early Payment Toggle — summons Checkout / Payment Sheet right after starting */}
      <button
        type="button"
        role="switch"
        aria-checked={collectNow}
        onClick={onToggleCollectNow}
        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150 touch-manipulation ${FOCUS} ${
          collectNow
            ? "border-available/35 bg-available/[0.07]"
            : "border-white/[0.08] bg-[#070910] hover:border-white/[0.16]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-lg border transition-colors ${
              collectNow
                ? "border-available/30 bg-available/15 text-available"
                : "border-white/[0.07] bg-white/[0.03] text-sub"
            }`}
          >
            <Receipt size={16} weight="duotone" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-main">
              Payment Received Early
            </p>
            <p className="truncate text-[11px] text-sub">
              Open payment &amp; discount sheet right after starting
            </p>
          </div>
        </div>

        <span
          aria-hidden="true"
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
            collectNow
              ? "border-available/45 bg-available/25"
              : "border-white/[0.12] bg-[#0b0e17]"
          }`}
        >
          <span
            className={`inline-block size-3.5 rounded-full transition-transform ${
              collectNow
                ? "translate-x-4 bg-available"
                : "translate-x-0.5 bg-sub/60"
            }`}
          />
        </span>
      </button>
    </form>
  );
}

export default function StartSessionModal({
  screen,
  isOpen,
  onClose,
  onSubmit,
  modalKey = 0,
}) {
  const [collectNowByKey, setCollectNowByKey] = useState({ key: null, value: false });
  const [submitting, setSubmitting] = useState(false);

  const screenIdentifier = screen?.screenId || screen?.id || screen?._id;
  const instanceKey = `${screenIdentifier ?? "none"}-${modalKey}`;
  const collectNow =
    collectNowByKey.key === instanceKey ? collectNowByKey.value : false;

  const isSimDriveScreen =
    Number(screenIdentifier) === 3 ||
    screen?.type?.toLowerCase() === "simdrive" ||
    screen?.type?.toLowerCase().includes("hybrid");

  const handleToggleCollectNow = () => {
    setCollectNowByKey({
      key: instanceKey,
      value: !collectNow,
    });
  };

  const handleFormSubmit = async (payload) => {
    try {
      setSubmitting(true);
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Start Session"
      description={screen?.name}
      footer={
        <button
          type="submit"
          form="start-session-form"
          disabled={submitting}
          className={
            collectNow
              ? `flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-available text-xs font-bold text-[#05070E] shadow-[0_1px_0_0_rgba(255,255,255,0.28)_inset] cursor-pointer touch-manipulation transition-[filter,transform,opacity] duration-150 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS} focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e17]`
              : PRIMARY_BTN
          }
        >
          {submitting ? (
            "Starting..."
          ) : collectNow ? (
            <>
              Start &amp; Record Payment
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </>
          ) : (
            "Start Session"
          )}
        </button>
      }
    >
      {isOpen && screen && (
        <StartSessionForm
          key={instanceKey}
          screenIdentifier={screenIdentifier}
          isSimDriveScreen={isSimDriveScreen}
          onSubmit={handleFormSubmit}
          collectNow={collectNow}
          onToggleCollectNow={handleToggleCollectNow}
          submitting={submitting}
        />
      )}
    </Sheet>
  );
}
