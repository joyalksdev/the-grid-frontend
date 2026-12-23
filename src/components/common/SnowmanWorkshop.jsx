// src/components/common/SnowmanWorkshop.jsx - Alive, draggable snowmen that greet the user by name + sleek side-click Snowman Builder drawer
import { useState, useEffect, useRef, useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowCounterClockwise,
  Eye,
  EyeSlash,
  HandWaving,
  MapPin,
  Plus,
  Snowflake,
  Trash,
  X,
} from "@phosphor-icons/react";
import { useBranding } from "../../context/BrandingContext";
import { useAuth } from "../../context/AuthContext";
import { useWinterPrefs } from "../../utils/winterPrefs";

const STORAGE_KEY = "grid_snowmen_v1";

const SCARF_COLORS = [
  { id: "cyan", label: "Grid Cyan", main: "#00F6FF", tail: "#06B6D4" },
  { id: "crimson", label: "Holiday Red", main: "#F43F5E", tail: "#BE123C" },
  { id: "gold", label: "Warm Gold", main: "#FBBF24", tail: "#D97706" },
  { id: "violet", label: "Vice Violet", main: "#C084FC", tail: "#9333EA" },
  { id: "emerald", label: "Pine Green", main: "#34D399", tail: "#059669" },
];

const HAT_OPTIONS = [
  { id: "beanie", label: "Beanie" },
  { id: "santa", label: "Santa" },
  { id: "tophat", label: "Top Hat" },
  { id: "earmuffs", label: "Earmuffs" },
];

const SIZE_OPTIONS = [
  { id: "sm", label: "Mini", scale: 0.82 },
  { id: "md", label: "Classic", scale: 1.04 },
  { id: "lg", label: "Big Buddy", scale: 1.24 },
];

const DEFAULT_SNOWMEN = [
  {
    id: "snowy-default",
    name: "Snowy",
    hat: "beanie",
    scarf: "cyan",
    size: "md",
    xPct: 88,
    yPct: 86,
  },
];

function loadSavedSnowmen() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SNOWMEN;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_SNOWMEN;
  } catch {
    return DEFAULT_SNOWMEN;
  }
}

function buildGreeting(snowmanName, user, index) {
  const firstName =
    (user?.name || "").trim().split(/\s+/)[0] ||
    (user?.username ? `@${user.username}` : "friend");
  const handle = user?.username ? `@${user.username}` : firstName;
  const lines = [
    `Hi ${firstName}! ${snowmanName} says hi!`,
    `Hey ${handle}, brush the snow off the cards!`,
    `Stay frosty, ${firstName}! Drag me anywhere.`,
    `${snowmanName} is watching the floor with you!`,
    `Brr! Merry shift, ${handle}!`,
  ];
  return lines[index % lines.length];
}

/**
 * Expressive animated vector snowman with blinking eyes, carrot cone nose, customizable hat & scarf, and waving arm.
 */
function SnowmanFigure({
  hat = "beanie",
  scarf = "cyan",
  waving = false,
  blinking = false,
  width = 64,
  height = 76,
}) {
  const uid = useId().replace(/:/g, "");
  const scarfMeta =
    SCARF_COLORS.find((s) => s.id === scarf) || SCARF_COLORS[0];

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 64 76"
      fill="none"
      className="overflow-visible drop-shadow-[0_8px_18px_rgba(0,0,0,0.68)]"
    >
      <defs>
        <radialGradient id={`sm-snow-${uid}`} cx="36%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="62%" stopColor="#EAF4FF" />
          <stop offset="100%" stopColor="#B6D2EE" />
        </radialGradient>
        <linearGradient id={`sm-carrot-${uid}`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>

      {/* Soft snow shadow base */}
      <ellipse cx="32" cy="70" rx="20" ry="4.5" fill="rgba(186,224,255,0.22)" />

      {/* Left twig arm */}
      <path
        d="M17 48 L5 40 M9 43 L6 37 M11 44.5 L6 45"
        stroke="#94A3B8"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Right waving twig arm */}
      <motion.g
        style={{ transformOrigin: "47px 48px" }}
        animate={waving ? { rotate: [0, -24, 14, -20, 8, 0] } : { rotate: 0 }}
        transition={{ duration: 0.75, ease: "easeInOut" }}
      >
        <path
          d="M47 48 L59 38 M55 41.5 L57 35.5 M53.5 43 L59 43"
          stroke="#94A3B8"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </motion.g>

      {/* Bottom plush snowball */}
      <circle cx="32" cy="54" r="17.5" fill={`url(#sm-snow-${uid})`} />

      {/* Coal buttons */}
      <circle cx="32" cy="49" r="1.7" fill="#0F172A" />
      <circle cx="32" cy="55.5" r="1.7" fill="#0F172A" />
      <circle cx="32" cy="62" r="1.5" fill="#0F172A" />

      {/* Head snowball */}
      <circle cx="32" cy="29.5" r="12.2" fill={`url(#sm-snow-${uid})`} />

      {/* Rosy winter cheeks */}
      <circle cx="24.5" cy="31.8" r="2.2" fill="rgba(251,113,133,0.26)" />
      <circle cx="39.5" cy="31.8" r="2.2" fill="rgba(251,113,133,0.26)" />

      {/* Scarf */}
      <rect
        x="21.2"
        y="38"
        width="21.6"
        height="4.8"
        rx="2.4"
        fill={scarfMeta.main}
      />
      <path
        d="M36.5 41.5 L40.5 52.5 L35.2 52.5 L33.5 41.5 Z"
        fill={scarfMeta.tail}
      />

      {/* Blinking coal eyes */}
      {blinking ? (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round">
          <path d="M25.8 27.5 Q27.5 28.8 29.2 27.5" />
          <path d="M34.8 27.5 Q36.5 28.8 38.2 27.5" />
        </g>
      ) : (
        <g>
          <circle cx="27.5" cy="27.5" r="1.65" fill="#0F172A" />
          <circle cx="36.5" cy="27.5" r="1.65" fill="#0F172A" />
          <circle cx="28" cy="26.9" r="0.5" fill="#FFFFFF" />
          <circle cx="37" cy="26.9" r="0.5" fill="#FFFFFF" />
        </g>
      )}

      {/* Carrot cone nose */}
      <path d="M32 29.2 L42.8 31.3 L32 33 Z" fill={`url(#sm-carrot-${uid})`} />

      {/* Friendly smile */}
      <path
        d="M27.6 34.4 Q32 37.3 36.2 34.4"
        stroke="#1E293B"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Customizable Hat */}
      {hat === "beanie" && (
        <g>
          <path
            d="M21 22 C22.2 12.5 41.8 12.5 43 22 Z"
            fill="#0F172A"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="0.9"
          />
          <rect
            x="19.5"
            y="20"
            width="25"
            height="4"
            rx="2"
            fill={scarfMeta.main}
          />
          <circle cx="32" cy="11.5" r="3.6" fill="#F8FAFC" />
        </g>
      )}

      {hat === "santa" && (
        <g>
          <path
            d="M20.5 21.5 C23 11 36 8 46.5 16.5 C40.5 16.5 39 19 42.5 21.5 Z"
            fill="#E11D48"
          />
          <rect x="19" y="19.5" width="26" height="4.2" rx="2.1" fill="#F8FAFC" />
          <circle cx="46.5" cy="16.5" r="3.4" fill="#FFFFFF" />
        </g>
      )}

      {hat === "tophat" && (
        <g>
          <rect
            x="22.5"
            y="8.5"
            width="19"
            height="12"
            rx="2"
            fill="#0F172A"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="0.9"
          />
          <rect x="22.5" y="17.2" width="19" height="2.6" fill={scarfMeta.main} />
          <rect
            x="17"
            y="19.8"
            width="30"
            height="3.2"
            rx="1.6"
            fill="#0F172A"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="0.8"
          />
        </g>
      )}

      {hat === "earmuffs" && (
        <g>
          <path
            d="M19.5 27 C19.5 14 44.5 14 44.5 27"
            stroke="#334155"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <rect x="16.5" y="24.5" width="4.8" height="8.2" rx="2.4" fill={scarfMeta.main} />
          <rect x="42.7" y="24.5" width="4.8" height="8.2" rx="2.4" fill={scarfMeta.main} />
        </g>
      )}
    </svg>
  );
}

/**
 * Individual draggable, talking, alive snowman placed anywhere on the screen.
 */
function DraggableSnowman({
  snowman,
  user,
  greetingTrigger,
  onMove,
}) {
  const reduceMotion = useReducedMotion();
  const [blinking, setBlinking] = useState(false);
  const [waving, setWaving] = useState(false);
  const [speechText, setSpeechText] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [boopTick, setBoopTick] = useState(0);

  const greetIndexRef = useRef(0);
  const speechTimerRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originLeft: 0,
    originTop: 0,
  });

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 720,
  }));
  const [dragPos, setDragPos] = useState(null);

  const pos = dragPos || {
    x: Math.max(
      16,
      Math.min(viewport.w - 88, ((snowman.xPct ?? 88) / 100) * viewport.w)
    ),
    y: Math.max(
      76,
      Math.min(viewport.h - 104, ((snowman.yPct ?? 86) / 100) * viewport.h)
    ),
  };

  // Keep inside viewport on window resize
  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Natural blinking loop so Snowy feels alive
  useEffect(() => {
    if (reduceMotion) return;
    let blinkTimeout;
    const interval = setInterval(() => {
      setBlinking(true);
      blinkTimeout = setTimeout(() => setBlinking(false), 150);
    }, 3400 + (snowman.id.charCodeAt(0) % 5) * 450);

    return () => {
      clearInterval(interval);
      clearTimeout(blinkTimeout);
    };
  }, [reduceMotion, snowman.id]);

  const sayHi = (screenX, screenY) => {
    const line = buildGreeting(snowman.name, user, greetIndexRef.current);
    greetIndexRef.current += 1;
    setSpeechText(line);
    setWaving(true);
    setBoopTick((n) => n + 1);

    if (!reduceMotion && typeof screenX === "number" && typeof screenY === "number") {
      window.dispatchEvent(
        new CustomEvent("grid:snow-shed", {
          detail: { x: screenX, y: screenY, amount: 14, upward: true },
        })
      );
    }

    clearTimeout(speechTimerRef.current);
    speechTimerRef.current = setTimeout(() => {
      setSpeechText(null);
      setWaving(false);
    }, 3800);
  };

  // External "Say Hi" button trigger from the Snowman Workshop drawer
  useEffect(() => {
    if (!greetingTrigger) return;
    sayHi(pos.x + 36, pos.y + 24);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [greetingTrigger]);

  // Friendly welcome greeting once shortly after spawning/appearing
  useEffect(() => {
    const t = setTimeout(() => {
      sayHi(pos.x + 36, pos.y + 24);
    }, 900);
    return () => {
      clearTimeout(t);
      clearTimeout(speechTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originLeft: pos.x,
      originTop: pos.y,
    };
    setDragging(true);
  };

  const handlePointerMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      st.moved = true;
    }
    const nextX = Math.max(8, Math.min(window.innerWidth - 82, st.originLeft + dx));
    const nextY = Math.max(64, Math.min(window.innerHeight - 96, st.originTop + dy));
    setDragPos({ x: nextX, y: nextY });
  };

  const handlePointerUp = (e) => {
    const st = dragStateRef.current;
    if (!st.active) return;
    st.active = false;
    setDragging(false);

    if (st.moved) {
      const finalPos = dragPos || pos;
      const xPct = Math.round((finalPos.x / Math.max(1, window.innerWidth)) * 100);
      const yPct = Math.round((finalPos.y / Math.max(1, window.innerHeight)) * 100);
      setDragPos(null);
      onMove(snowman.id, xPct, yPct);
      if (!reduceMotion) {
        window.dispatchEvent(
          new CustomEvent("grid:snow-shed", {
            detail: { x: e.clientX, y: e.clientY + 18, amount: 12, upward: true },
          })
        );
      }
    } else {
      setDragPos(null);
      sayHi(e.clientX, e.clientY);
    }
  };

  const sizeMeta =
    SIZE_OPTIONS.find((s) => s.id === snowman.size) || SIZE_OPTIONS[1];
  const isNearRight =
    typeof window !== "undefined" && pos.x > window.innerWidth - 210;

  return (
    <div
      style={{
        position: "fixed",
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        zIndex: dragging ? 70 : 38,
      }}
      className="select-none"
    >
      {/* Frosted Dark-Glass Speech Bubble */}
      <AnimatePresence>
        {speechText && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className={`pointer-events-none absolute bottom-full mb-2 w-max max-w-56 rounded-2xl border border-sky-200/25 bg-[#0b0e17]/92 px-3 py-2 text-[11px] font-medium leading-snug text-main shadow-[0_14px_34px_rgba(0,0,0,0.75)] backdrop-blur-xl ${
              isNearRight ? "right-0" : "left-1/2 -translate-x-1/2"
            }`}
          >
            <div className="flex items-center gap-1.5">
              <Snowflake
                size={12}
                weight="bold"
                className="shrink-0 text-primary-cyan"
              />
              <span>{speechText}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Draggable Snowman Body */}
      <motion.div
        role="button"
        tabIndex={0}
        aria-label={`${snowman.name} - tap to say hi or drag anywhere`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            sayHi(pos.x + 32, pos.y + 20);
          }
        }}
        animate={
          reduceMotion
            ? { scale: sizeMeta.scale }
            : dragging
            ? { scale: sizeMeta.scale * 1.1, rotate: -6, y: -4 }
            : boopTick > 0
            ? {
                scale: [sizeMeta.scale, sizeMeta.scale * 1.09, sizeMeta.scale],
                rotate: [0, -7, 6, -3, 0],
                y: [0, -8, 0],
              }
            : {
                scale: sizeMeta.scale,
                y: [0, -2.5, 0],
                rotate: [0, 1.4, 0, -1.4, 0],
              }
        }
        transition={
          dragging
            ? { type: "spring", stiffness: 420, damping: 26 }
            : boopTick > 0
            ? { duration: 0.55, ease: "easeOut" }
            : { duration: 4.2, repeat: Infinity, ease: "easeInOut" }
        }
        style={{ transformOrigin: "50% 85%" }}
        className={`relative touch-none ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <SnowmanFigure
          hat={snowman.hat}
          scarf={snowman.scarf}
          waving={waving}
          blinking={blinking}
          width={64}
          height={76}
        />

        {/* Subtle name tag on hover/drag */}
        <span className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/[0.1] bg-[#0b0e17]/85 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-sky-200 opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
          {snowman.name}
        </span>
      </motion.div>
    </div>
  );
}

export default function SnowmanWorkshop() {
  const { ambientEffect } = useBranding();
  const { user } = useAuth();
  const [winterPrefs, updateWinterPrefs] = useWinterPrefs();
  const reduceMotion = useReducedMotion();

  const [snowmen, setSnowmen] = useState(loadSavedSnowmen);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [greetTriggers, setGreetTriggers] = useState({});

  // Builder form state
  const [draftName, setDraftName] = useState("Frosty");
  const [draftHat, setDraftHat] = useState("santa");
  const [draftScarf, setDraftScarf] = useState("crimson");
  const [draftSize, setDraftSize] = useState("md");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snowmen));
    } catch {
      // Ignore storage errors
    }
  }, [snowmen]);

  if (ambientEffect !== "snow") return null;

  const anyWinterEnabled =
    winterPrefs.snowfall ||
    winterPrefs.cardSnow ||
    winterPrefs.footerSnow ||
    winterPrefs.showSnowmen;

  const toggleAllWinter = () => {
    const nextVal = !anyWinterEnabled;
    updateWinterPrefs({
      snowfall: nextVal,
      cardSnow: nextVal,
      footerSnow: nextVal,
      showSnowmen: nextVal,
    });
  };

  const handleMove = (id, xPct, yPct) => {
    setSnowmen((prev) =>
      prev.map((s) => (s.id === id ? { ...s, xPct, yPct } : s))
    );
  };

  const handleCreateSnowman = (e) => {
    e.preventDefault();
    if (snowmen.length >= 4) return;
    const cleanName = draftName.trim().slice(0, 18) || "Snowy";
    const offset = snowmen.length * 10;
    const newOne = {
      id: `sm-${Date.now()}`,
      name: cleanName,
      hat: draftHat,
      scarf: draftScarf,
      size: draftSize,
      xPct: Math.max(15, 82 - offset),
      yPct: 84,
    };
    updateWinterPrefs({ showSnowmen: true });
    setSnowmen((prev) => [...prev, newOne]);
    setDraftName(snowmen.length === 1 ? "Blizzard" : "Chilly");
    setDrawerOpen(false);
  };

  const handleDockToFooter = (id) => {
    setSnowmen((prev) =>
      prev.map((s, idx) =>
        s.id === id ? { ...s, xPct: Math.max(18, 88 - idx * 12), yPct: 86 } : s
      )
    );
  };

  const handleRemove = (id) => {
    setSnowmen((prev) => prev.filter((s) => s.id !== id));
  };

  const handleResetDefault = () => {
    updateWinterPrefs({
      snowfall: true,
      cardSnow: true,
      footerSnow: true,
      showSnowmen: true,
    });
    setSnowmen(DEFAULT_SNOWMEN);
  };

  const triggerSayHi = (id) => {
    setGreetTriggers((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  return createPortal(
    <>
      {/* Placed Alive Snowmen */}
      {winterPrefs.showSnowmen &&
        snowmen.map((sm) => (
          <DraggableSnowman
            key={sm.id}
            snowman={sm}
            user={user}
            greetingTrigger={greetTriggers[sm.id] || 0}
            onMove={handleMove}
          />
        ))}

      {/* Subtle Side-Edge Frosted Tab to Open Snowman Workshop */}
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-label="Open Snowman Workshop"
        title="Snowman Workshop"
        className="fixed right-0 top-1/2 z-[42] flex -translate-y-1/2 cursor-pointer flex-col items-center gap-1.5 rounded-l-2xl border border-r-0 border-sky-200/20 bg-[#0b0e17]/82 px-2 py-3 text-sky-200 shadow-[-8px_8px_28px_rgba(0,0,0,0.55)] backdrop-blur-xl transition-all hover:border-primary-cyan/45 hover:bg-[#0b0e17] hover:pr-3 hover:text-primary-cyan active:scale-95"
      >
        <Snowflake size={15} weight="duotone" className="text-primary-cyan" />
        <span
          style={{ writingMode: "vertical-rl" }}
          className="font-mono text-[9px] font-bold uppercase tracking-widest"
        >
          Snowman
        </span>
      </button>

      {/* Slide-Over Snowman Workshop Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            data-lenis-prevent
            className="fixed inset-0 z-[1060] flex justify-end font-body"
          >
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.18 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/65 backdrop-blur-xs"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Snowman Workshop"
              initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
              transition={
                reduceMotion
                  ? { duration: 0.1 }
                  : { type: "spring", damping: 32, stiffness: 360 }
              }
              className="relative z-10 flex h-dvh w-full max-w-sm flex-col border-l border-white/[0.1] bg-[#0b0e17]/95 text-main shadow-[-24px_0_70px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#070910]/90 px-5 py-4 pt-[max(1rem,env(safe-area-inset-top))]">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-xl border border-sky-200/20 bg-sky-200/10 text-sky-300">
                    <Snowflake size={16} weight="duotone" />
                  </span>
                  <div>
                    <h2 className="font-heading text-sm font-bold tracking-tight text-main">
                      Snowman Workshop
                    </h2>
                    <p className="text-[11px] text-sub">
                      Build &amp; drag snowmen anywhere on screen
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close Snowman Workshop"
                  className="grid size-8 cursor-pointer place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-sub transition-colors hover:bg-white/[0.08] hover:text-main"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                {/* Per-User Full Winter Customization Controls */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#070910] p-3.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
                      Winter Controls
                    </span>
                    <button
                      type="button"
                      onClick={toggleAllWinter}
                      className={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                        anyWinterEnabled
                          ? "border-occupied/35 bg-occupied/10 text-occupied hover:bg-occupied/20"
                          : "border-primary-cyan/35 bg-primary-cyan/10 text-primary-cyan hover:bg-primary-cyan/20"
                      }`}
                    >
                      {anyWinterEnabled ? "Turn Off All Snow" : "Enable All Snow"}
                    </button>
                  </div>

                  <div className="divide-y divide-white/[0.05]">
                    {[
                      {
                        key: "snowfall",
                        label: "Falling Snowfall",
                        hint: "Snowflakes drifting across screen",
                      },
                      {
                        key: "cardSnow",
                        label: "Card Snow & Frost",
                        hint: "Growing snow caps & frosted glass",
                      },
                      {
                        key: "footerSnow",
                        label: "Footer Snowbank",
                        hint: "Swipe sideways to plow & clear",
                      },
                      {
                        key: "showSnowmen",
                        label: "Snowmen Companions",
                        hint: "Interactive draggable buddies",
                      },
                    ].map(({ key, label, hint }) => {
                      const on = Boolean(winterPrefs[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          role="switch"
                          aria-checked={on}
                          onClick={() => updateWinterPrefs({ [key]: !on })}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 py-2 text-left transition-colors hover:text-main"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-main">
                              {label}
                            </p>
                            <p className="text-[10px] text-sub">{hint}</p>
                          </div>
                          <span
                            aria-hidden="true"
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                              on
                                ? "border-primary-cyan/40 bg-primary-cyan/25"
                                : "border-white/[0.1] bg-[#0b0e17]"
                            }`}
                          >
                            <span
                              className={`inline-block size-3.5 rounded-full transition-transform ${
                                on
                                  ? "translate-x-4 bg-primary-cyan"
                                  : "translate-x-0.5 bg-sub/60"
                              }`}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Builder Preview Card */}
                <form onSubmit={handleCreateSnowman} className="space-y-4">
                  <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-sky-200/15 bg-[#070910] py-5">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "radial-gradient(circle at 50% 25%, rgba(186,230,253,0.14), transparent 65%)",
                      }}
                    />
                    <div className="relative z-10">
                      <SnowmanFigure
                        hat={draftHat}
                        scarf={draftScarf}
                        waving
                        width={76}
                        height={90}
                      />
                    </div>
                    <p className="relative z-10 mt-2 rounded-full border border-white/[0.08] bg-[#0b0e17]/90 px-3 py-1 font-mono text-[10px] text-sky-200">
                      Hi {user?.name?.split(" ")[0] || "there"}!{" "}
                      {draftName.trim() || "Snowy"} says hi!
                    </p>
                  </div>

                  {/* Name Input */}
                  <div>
                    <label
                      htmlFor="snowman-name-input"
                      className="mb-1.5 block text-xs font-medium text-main"
                    >
                      Snowman Name
                    </label>
                    <input
                      id="snowman-name-input"
                      type="text"
                      maxLength={18}
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      placeholder="Snowy"
                      className="h-9.5 w-full rounded-xl border border-white/[0.09] bg-[#070910] px-3 text-xs font-medium text-main placeholder:text-sub/50 focus-visible:border-primary-cyan/60 focus-visible:outline-none"
                    />
                  </div>

                  {/* Hat Picker */}
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-main">
                      Hat Style
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {HAT_OPTIONS.map((opt) => {
                        const active = draftHat === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDraftHat(opt.id)}
                            className={`h-8.5 cursor-pointer rounded-xl border text-xs font-semibold transition-colors ${
                              active
                                ? "border-primary-cyan/60 bg-primary-cyan/15 text-primary-cyan"
                                : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.2] hover:text-main"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scarf Color Picker */}
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-main">
                      Scarf Color
                    </span>
                    <div className="flex items-center gap-2">
                      {SCARF_COLORS.map((c) => {
                        const active = draftScarf === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            title={c.label}
                            onClick={() => setDraftScarf(c.id)}
                            style={{ backgroundColor: c.main }}
                            className={`size-8 cursor-pointer rounded-full border-2 transition-transform active:scale-95 ${
                              active
                                ? "scale-110 border-white ring-2 ring-primary-cyan/50"
                                : "border-transparent opacity-80 hover:opacity-100"
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Size Picker */}
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-main">
                      Size
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SIZE_OPTIONS.map((opt) => {
                        const active = draftSize === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDraftSize(opt.id)}
                            className={`h-8.5 cursor-pointer rounded-xl border font-mono text-[11px] font-semibold transition-colors ${
                              active
                                ? "border-primary-cyan/60 bg-primary-cyan/15 text-primary-cyan"
                                : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.2] hover:text-main"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={snowmen.length >= 4}
                    className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary-cyan text-xs font-bold text-[#05070E] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)] transition-[filter,transform] hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Plus size={14} weight="bold" />
                    <span>
                      {snowmen.length >= 4
                        ? "Max 4 Snowmen on Screen"
                        : "Add Snowman to Screen"}
                    </span>
                  </button>
                </form>

                {/* Active Snowmen on Screen */}
                <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
                      On Screen ({snowmen.length}/4)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateWinterPrefs({
                            showSnowmen: !winterPrefs.showSnowmen,
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-sub hover:text-main"
                      >
                        {winterPrefs.showSnowmen ? (
                          <EyeSlash size={12} />
                        ) : (
                          <Eye size={12} />
                        )}
                        <span>{winterPrefs.showSnowmen ? "Hide" : "Show"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetDefault}
                        className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-sub hover:text-primary-cyan"
                      >
                        <ArrowCounterClockwise size={11} />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>

                  {snowmen.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-white/[0.08] bg-[#070910] p-3 text-center text-[11px] text-sub">
                      No snowmen placed. Build one above!
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {snowmen.map((sm) => (
                        <div
                          key={sm.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#070910] px-3 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <SnowmanFigure
                              hat={sm.hat}
                              scarf={sm.scarf}
                              width={28}
                              height={34}
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-main">
                                {sm.name}
                              </p>
                              <p className="font-mono text-[10px] capitalize text-sub">
                                {sm.hat} · {sm.size}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              title="Make him wave & say hi"
                              onClick={() => {
                                updateWinterPrefs({ showSnowmen: true });
                                triggerSayHi(sm.id);
                              }}
                              className="grid size-7.5 cursor-pointer place-items-center rounded-lg border border-white/[0.08] bg-[#0b0e17] text-sub transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan"
                            >
                              <HandWaving size={13} />
                            </button>
                            <button
                              type="button"
                              title="Dock back to footer snow"
                              onClick={() => handleDockToFooter(sm.id)}
                              className="grid size-7.5 cursor-pointer place-items-center rounded-lg border border-white/[0.08] bg-[#0b0e17] text-sub transition-colors hover:border-white/[0.22] hover:text-main"
                            >
                              <MapPin size={13} />
                            </button>
                            <button
                              type="button"
                              title={`Remove ${sm.name}`}
                              onClick={() => handleRemove(sm.id)}
                              className="grid size-7.5 cursor-pointer place-items-center rounded-lg border border-white/[0.08] bg-[#0b0e17] text-sub transition-colors hover:border-occupied/40 hover:text-occupied"
                            >
                              <Trash size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
}
