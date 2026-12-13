// src/components/ui/ScreenCard.jsx
import { useState, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowCounterClockwise,
  BellRinging,
  CheckCircle,
  Clock,
  DotsThreeVertical,
  GameController,
  Plus,
  Receipt,
} from "@phosphor-icons/react";
import { playTimerAlertSound } from "../../utils/audioAlert";
import { formatINR } from "../../utils/format";
import Dropdown from "./Dropdown";
import SeasonalCardDecor from "../common/SeasonalCardDecor";
import { useBranding } from "../../context/BrandingContext";
import { useWinterPrefs } from "../../utils/winterPrefs";

const WARNING_MS = 10 * 60 * 1000;

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e17]";

const BTN_BASE = `flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold cursor-pointer touch-manipulation transition-[background-color,border-color,color,filter,transform] duration-150 motion-reduce:transition-none active:scale-[0.98] sm:h-10 ${FOCUS}`;
const BTN_PRIMARY = `${BTN_BASE} bg-primary-cyan text-[#05070E] font-bold shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)] hover:brightness-110`;
const BTN_OUTLINE = `${BTN_BASE} border border-white/[0.09] bg-[#070910] text-main hover:border-white/[0.2] hover:bg-white/[0.04]`;

function formatRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function formatTime(isoString) {
  if (!isoString) return "--:--";
  return new Date(isoString).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

const BADGE_STYLES = {
  available: "border-available/30 bg-available/10 text-available",
  running: "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan",
  gta6: "border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-300",
  warning: "border-warning/30 bg-warning/10 text-warning",
  timeup: "border-occupied/40 bg-occupied/15 text-occupied",
};

const BADGE_LABELS = {
  available: "Available",
  running: "In Session",
  gta6: "GTA 6 Live",
  warning: "Ending Soon",
  timeup: "Time Up",
};

function isGta6Mode(mode) {
  return mode === "GTA 6" || mode === "GTA6_Launch" || mode === "GTA6";
}

function formatModeName(mode) {
  if (isGta6Mode(mode)) return "GTA 6";
  return mode || "Single";
}

export default function ScreenCard({
  screen,
  onStartSession,
  onCheckoutPrompt,
  onExtendPrompt,
  onEarlyPaymentPrompt,
  onCancelPrompt,
}) {
  const { name, type, status, activeSession } = screen;
  const screenIdentifier = screen.screenId || screen.id || screen._id;

  const reduceMotion = useReducedMotion();
  const { ambientEffect } = useBranding();
  const [winterPrefs] = useWinterPrefs();
  const isSnowGlass = ambientEffect === "snow" && winterPrefs.cardSnow;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const sawRunning = useRef(false);
  const alertedFor = useRef(null);

  const isOccupied = status === "occupied";
  const endTime = activeSession?.endTime;
  const startTime = activeSession?.startTime;

  useEffect(() => {
    if (!isOccupied || !endTime) {
      sawRunning.current = false;
      return;
    }

    const end = new Date(endTime).getTime();

    const tick = () => {
      const current = Date.now();
      setNowMs(current);

      if (end > current) {
        sawRunning.current = true;
        return false;
      }

      if (sawRunning.current && alertedFor.current !== endTime) {
        alertedFor.current = endTime;
        playTimerAlertSound();
      }
      return true;
    };

    if (tick()) return;
    const id = setInterval(() => {
      if (tick()) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [isOccupied, endTime]);

  const isGta6 = isOccupied && isGta6Mode(activeSession?.mode);
  const endMs = endTime ? new Date(endTime).getTime() : 0;
  const msLeft = isOccupied ? Math.max(0, endMs - nowMs) : 0;
  const timeUp = isOccupied && msLeft === 0;
  const isWarning = isOccupied && !timeUp && msLeft <= WARNING_MS;
  const state = !isOccupied
    ? "available"
    : timeUp
    ? "timeup"
    : isWarning
    ? "warning"
    : isGta6
    ? "gta6"
    : "running";

  const startMs = startTime ? new Date(startTime).getTime() : null;
  const totalMs =
    startMs && endMs > startMs
      ? endMs - startMs
      : activeSession?.duration
      ? activeSession.duration * 60 * 1000
      : null;
  const progress = totalMs ? Math.min(1, Math.max(0, msLeft / totalMs)) : null;

  const isPrepaid = isOccupied && Boolean(activeSession?.isPrepaid);
  const paidAmount = Number(activeSession?.paidAmount || 0);
  const discountAmount = Number(activeSession?.discountAmount || 0);
  const estimatedCost = Number(activeSession?.estimatedCost || 0);
  const extensionDue = isPrepaid
    ? Math.max(0, estimatedCost - (paidAmount + discountAmount))
    : 0;

  const menuItems = [
    {
      label: isPrepaid ? "Update Early Payment" : "Payment Received",
      icon: <Receipt size={15} weight="duotone" />,
      onClick: () => onEarlyPaymentPrompt?.(screenIdentifier),
    },
    {
      label: "Extend Session",
      icon: <Clock size={15} weight="duotone" />,
      onClick: () => onExtendPrompt?.(screenIdentifier),
    },
    { type: "divider" },
    {
      label: "Cancel / Undo Session",
      icon: <ArrowCounterClockwise size={15} weight="bold" />,
      danger: true,
      onClick: () => onCancelPrompt?.(screenIdentifier),
    },
  ];

  const timerColor = timeUp
    ? "text-occupied"
    : isWarning
    ? "text-warning"
    : isGta6
    ? "text-fuchsia-300"
    : "text-main";
  const barColor = isWarning
    ? "bg-warning"
    : isGta6
    ? "bg-fuchsia-400"
    : "bg-primary-cyan";

  return (
    <article
      className={`relative flex min-h-64 flex-col rounded-2xl border p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-colors duration-150 motion-reduce:transition-none sm:p-5 ${
        isSnowGlass
          ? "bg-[#0b0e17]/72 backdrop-blur-xl"
          : "bg-[#0b0e17]"
      } ${
        timeUp
          ? "border-occupied/60"
          : isGta6
          ? "border-fuchsia-400/40"
          : isOccupied
          ? isSnowGlass
            ? "border-sky-200/30"
            : "border-primary-cyan/25"
          : isSnowGlass
          ? "border-sky-100/[0.16] hover:border-sky-100/[0.26]"
          : "border-white/[0.08] hover:border-white/[0.16]"
      }`}
    >
      {timeUp && !reduceMotion && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-2xl border-2 border-occupied"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 1.2, repeat: 3, ease: "easeInOut" }}
        />
      )}

      <SeasonalCardDecor />

      <p role="status" className="sr-only">
        {timeUp ? `Time is up on ${name}.` : ""}
      </p>

      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-mono text-[10px] uppercase tracking-wider text-sub">
            {type}
          </p>
          <h3 className="mt-0.5 truncate font-heading text-lg font-bold tracking-wide text-main">
            {name}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${BADGE_STYLES[state]}`}
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {BADGE_LABELS[state]}
          </span>

          {isOccupied && (
            <Dropdown
              align="right"
              items={menuItems}
              trigger={
                <button
                  type="button"
                  aria-label={`Session options for ${name}`}
                  title="Session options"
                  className={`grid size-7 place-items-center rounded-lg border border-white/[0.08] bg-[#070910] text-sub transition-colors duration-150 hover:border-white/[0.2] hover:bg-white/[0.05] hover:text-main active:scale-95 touch-manipulation ${FOCUS}`}
                >
                  <DotsThreeVertical size={16} weight="bold" aria-hidden="true" />
                </button>
              }
            />
          )}
        </div>
      </div>

      {/* Body */}
      {isOccupied ? (
        <div className="mt-3 flex flex-1 flex-col justify-between gap-3 sm:mt-4">
          <div>
            <div className="flex h-4 items-center gap-1.5">
              {timeUp ? (
                <>
                  <motion.span
                    aria-hidden="true"
                    className="inline-flex text-occupied"
                    style={{ transformOrigin: "50% 0%" }}
                    animate={
                      reduceMotion
                        ? undefined
                        : { rotate: [0, -16, 14, -10, 8, -4, 0] }
                    }
                    transition={{ duration: 1, repeat: 2, repeatDelay: 0.5 }}
                  >
                    <BellRinging size={14} weight="fill" />
                  </motion.span>
                  <span className="font-mono text-[11px] font-semibold text-occupied">
                    Session Ended
                  </span>
                </>
              ) : (
                <span className="font-mono text-[11px] text-sub">Time Remaining</span>
              )}
            </div>

            <motion.p
              key={timeUp ? "timeup" : "running"}
              role="timer"
              initial={timeUp && !reduceMotion ? { scale: 1.04 } : false}
              animate={{ scale: 1 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              style={{ transformOrigin: "left center" }}
              className={`mt-1 font-mono text-3xl font-bold tabular-nums tracking-tight sm:text-4xl ${timerColor}`}
            >
              {formatRemaining(msLeft)}
            </motion.p>

            {progress !== null && (
              <div
                aria-hidden="true"
                className="mt-2.5 h-1 overflow-hidden rounded-full bg-border-divider"
              >
                <div
                  className={`h-full w-full origin-left rounded-full transition-transform duration-1000 ease-linear motion-reduce:transition-none ${barColor}`}
                  style={{ transform: `scaleX(${progress})` }}
                />
              </div>
            )}
          </div>

          <div className="space-y-2.5 border-t border-white/[0.07] pt-3">
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="min-w-0">
                <dt className="text-[11px] text-sub">Player</dt>
                <dd className="truncate font-semibold text-main">
                  {activeSession?.player}
                </dd>
              </div>
              <div className="min-w-0 text-right">
                <dt className="text-[11px] text-sub">Mode</dt>
                <dd className="inline-flex items-center justify-end gap-1.5 truncate font-mono font-medium text-main">
                  {isGta6 && (
                    <img
                      src="/gta-6-logo.png"
                      alt="GTA 6"
                      className="h-4 w-auto object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  )}
                  <span className={isGta6 ? "font-bold text-fuchsia-300" : ""}>
                    {formatModeName(activeSession?.mode)}
                  </span>
                </dd>
              </div>
            </dl>

            {isPrepaid && (
              <button
                type="button"
                onClick={() => onEarlyPaymentPrompt?.(screenIdentifier)}
                title="Click to view or update early payment"
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left transition-colors touch-manipulation ${FOCUS} ${
                  extensionDue > 0
                    ? "border-warning/30 bg-warning/[0.07] hover:border-warning/50"
                    : "border-available/30 bg-available/[0.07] hover:border-available/50"
                }`}
              >
                <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-[11px] font-semibold text-available">
                  <CheckCircle
                    size={13}
                    weight="fill"
                    aria-hidden="true"
                    className="shrink-0"
                  />
                  <span className="truncate tabular-nums">
                    Paid {formatINR(paidAmount)}
                    {activeSession?.paymentType
                      ? ` · ${activeSession.paymentType}`
                      : ""}
                  </span>
                </span>
                {extensionDue > 0 ? (
                  <span className="shrink-0 font-mono text-[10px] font-bold tabular-nums text-warning">
                    Due {formatINR(extensionDue)}
                  </span>
                ) : discountAmount > 0 ? (
                  <span className="shrink-0 font-mono text-[10px] font-medium tabular-nums text-available/80">
                    -{formatINR(discountAmount)}
                  </span>
                ) : (
                  <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-available">
                    Settled
                  </span>
                )}
              </button>
            )}

            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-white/[0.07] bg-[#070910] px-3 py-2">
              <div className="min-w-0">
                <dt className="font-mono text-[9px] uppercase tracking-wider text-sub">
                  Start
                </dt>
                <dd className="mt-0.5 truncate font-mono text-xs font-semibold tabular-nums text-main">
                  {formatTime(startTime)}
                </dd>
              </div>
              <div className="min-w-0 text-right">
                <dt className="font-mono text-[9px] uppercase tracking-wider text-sub">
                  End
                </dt>
                <dd className="mt-0.5 truncate font-mono text-xs font-semibold tabular-nums text-main">
                  {formatTime(endTime)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ) : (
        <div className="mt-3.5 flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/[0.08] bg-[#070910]/70 px-4 py-5 text-center">
          <GameController size={22} weight="duotone" aria-hidden="true" className="mb-0.5 text-sub" />
          <p className="text-xs font-semibold text-main">Ready for Session</p>
          <p className="text-[11px] text-sub">Assign player and duration to begin</p>
        </div>
      )}

      {/* Actions */}
      <div className="mt-3.5">
        {isOccupied ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onExtendPrompt(screenIdentifier)}
              className={BTN_OUTLINE}
            >
              <Clock size={14} aria-hidden="true" />
              Extend
            </button>
            <button
              type="button"
              onClick={() => onCheckoutPrompt(screenIdentifier)}
              className={
                isGta6
                  ? `${BTN_BASE} bg-fuchsia-500 text-white font-bold hover:bg-fuchsia-400 active:scale-[0.99]`
                  : BTN_PRIMARY
              }
            >
              {isPrepaid && extensionDue === 0 ? "End Session" : "Checkout"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onStartSession(screenIdentifier)}
            className={`${BTN_PRIMARY} w-full`}
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            Start Session
          </button>
        )}
      </div>
    </article>
  );
}
