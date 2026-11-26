// src/components/ui/StartSessionModal.jsx
import { useState, useEffect, useMemo } from "react";
import { usePricing } from "../../context/PricingContext";
import { formatINR } from "../../utils/format";
import Sheet, { OptionCard, INPUT_CLASS, PRIMARY_BTN } from "./Sheet";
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

export default function StartSessionModal({ screen, isOpen, onClose, onSubmit }) {
  const { matrix, calculateSessionCost } = usePricing();
  const [player, setPlayer] = useState("");
  const [mode, setMode] = useState("Single");
  const [duration, setDuration] = useState(30);
  const [custom, setCustom] = useState(null);

  const screenIdentifier = screen?.screenId || screen?.id || screen?._id;

  const isSimDriveScreen =
    Number(screenIdentifier) === 3 ||
    screen?.type?.toLowerCase() === "simdrive" ||
    screen?.type?.toLowerCase().includes("hybrid");

  const availableDurations = useMemo(() => {
    const sessionTable = matrix?.[mode]?.sessions || {};
    const keys = Object.keys(sessionTable).map(Number).sort((a, b) => a - b);
    return keys.length > 0 ? keys : [15, 30, 60];
  }, [matrix, mode]);

  useEffect(() => {
    if (isOpen && screen) {
      setPlayer("");
      const defaultMode = isSimDriveScreen ? "SimDrive" : "Single";
      setMode(defaultMode);

      const sessionTable = matrix?.[defaultMode]?.sessions || {};
      const keys = Object.keys(sessionTable).map(Number).sort((a, b) => a - b);
      const initialDuration = keys.includes(30) ? 30 : keys[0] || 30;

      setDuration(initialDuration);
      setCustom(null);
    }
  }, [isOpen, screen, isSimDriveScreen, matrix]);

  const isCustom = duration === "custom";

  const calculatedCost = useMemo(
    () => (isCustom ? custom?.cost || 0 : calculateSessionCost(mode, duration, false)),
    [isCustom, custom, mode, duration, calculateSessionCost]
  );
  const billedMinutes = isCustom ? custom?.minutes || 0 : duration;

  const modes = MODE_OPTIONS.filter((o) => !o.simOnly || isSimDriveScreen);

  const getPlayersCount = (selectedMode) => {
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
  };

  const handleModeChange = (value) => {
    setMode(value);
    const newKeys = Object.keys(matrix?.[value]?.sessions || {}).map(Number);
    if (!isCustom && !newKeys.includes(Number(duration))) {
      setDuration(newKeys.includes(30) ? 30 : newKeys[0] || 30);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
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
    });

    onClose();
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
          className={PRIMARY_BTN}
        >
          Start Session
        </button>
      }
    >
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
                    <span className="text-xs font-bold text-fuchsia-300">{o.label}</span>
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
          <div className={`grid gap-2 ${COLS[availableDurations.length + 1] || "grid-cols-4"}`}>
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

        <div className="flex items-center justify-between rounded-lg border border-border-divider bg-app-bg p-3.5">
          <span className="text-xs text-sub">Session Total</span>
          <span className="font-mono text-xl font-bold tabular-nums text-available">
            {formatINR(calculatedCost)}
          </span>
        </div>
      </form>
    </Sheet>
  );
}
