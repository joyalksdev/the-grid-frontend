// src/components/common/SeasonalCardDecor.jsx - Interactive Growing Snow Cap (catches real flakes, grows taller if untouched, brush off on hover) + Seamless Frosted Glass
import { useEffect, useId, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useBranding } from "../../context/BrandingContext";
import { useWinterPrefs } from "../../utils/winterPrefs";

const BINS = 54;
const CANVAS_H = 30;
const MAX_GROWN_H = 24;

function createInitialDrift() {
  const arr = new Float32Array(BINS);
  for (let i = 0; i < BINS; i += 1) {
    const t = i / (BINS - 1);
    const edgeEnvelope = Math.pow(Math.sin(t * Math.PI), 0.72);
    const drift =
      0.56 +
      0.24 * Math.sin(t * Math.PI * 2.5 + 0.4) +
      0.16 * Math.sin(t * Math.PI * 5.1 - 0.8);
    arr[i] = Math.max(0, Math.min(11, edgeEnvelope * drift * 10.5));
  }
  return arr;
}

function getEdgeCap(binIdx) {
  const t = binIdx / (BINS - 1);
  return Math.pow(Math.sin(t * Math.PI), 0.65) * MAX_GROWN_H;
}

/**
 * Interactive height-field snowbank resting ON TOP of a card border.
 * Catches falling snowflakes and gradually grows deeper/plusher if left untouched;
 * hovering or swiping across it brushes snow off into the foreground gravity canvas.
 */
function InteractiveCardSnowCap() {
  const capId = useId();
  const canvasRef = useRef(null);
  const heightsRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const lastEmitRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    heightsRef.current = createInitialDrift();

    // Register deposit handler so falling flakes in SeasonalAmbientOverlay physically pile on top!
    if (!window.__GRID_SNOW_CAPS__) window.__GRID_SNOW_CAPS__ = {};
    window.__GRID_SNOW_CAPS__[capId] = (relX, amount = 0.55) => {
      const h = heightsRef.current;
      if (!h) return;
      const center = Math.round(
        Math.max(0.04, Math.min(0.96, relX)) * (BINS - 1)
      );
      for (
        let i = Math.max(1, center - 2);
        i <= Math.min(BINS - 2, center + 2);
        i += 1
      ) {
        const w = 1 - Math.abs(i - center) * 0.34;
        const limit = getEdgeCap(i);
        h[i] = Math.min(limit, h[i] + amount * w);
      }
    };

    let width = Math.max(120, canvas.clientWidth || 320);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(120, canvas.clientWidth || 320);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(CANVAS_H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let tick = 0;

    const drawSnow = () => {
      const h = heightsRef.current;
      if (!h) return;
      tick += 1;

      if (!reduceMotion && document.visibilityState === "visible") {
        // Gentle steady background snowfall growth when left untouched
        if (tick % 12 === 0) {
          const dropBin = 2 + Math.floor(Math.random() * (BINS - 4));
          const limit = getEdgeCap(dropBin);
          if (h[dropBin] < limit) {
            h[dropBin] = Math.min(limit, h[dropBin] + 0.16);
          }
        }

        // Smooth angle-of-repose relaxation so drifts grow naturally pillowy
        if (tick % 2 === 0) {
          for (let i = 1; i < BINS - 1; i += 1) {
            const avg = (h[i - 1] + h[i] * 2 + h[i + 1]) * 0.25;
            h[i] += (avg - h[i]) * 0.2;
          }
          h[0] = 0;
          h[BINS - 1] = 0;
        }
      }

      ctx.clearRect(0, 0, width, CANVAS_H);
      const step = width / (BINS - 1);

      // Layer 1: Cool ice-blue back snow ridge for 3D depth
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H);
      for (let i = 0; i < BINS; i += 1) {
        const x = i * step;
        const y = CANVAS_H - Math.min(CANVAS_H - 2, h[i] * 1.12);
        if (i === 0) ctx.lineTo(x, y);
        else {
          const prevX = (i - 1) * step;
          const prevY = CANVAS_H - Math.min(CANVAS_H - 2, h[i - 1] * 1.12);
          ctx.quadraticCurveTo(
            prevX,
            prevY,
            (prevX + x) * 0.5,
            (prevY + y) * 0.5
          );
        }
      }
      ctx.lineTo(width, CANVAS_H);
      ctx.closePath();
      ctx.fillStyle = "rgba(186, 218, 248, 0.42)";
      ctx.fill();

      // Layer 2: Main shaded white-to-ice snowbank resting flush on top border
      const grad = ctx.createLinearGradient(0, 4, 0, CANVAS_H);
      grad.addColorStop(0, "#FFFFFF");
      grad.addColorStop(0.52, "#F0F7FF");
      grad.addColorStop(0.86, "#D5E7FA");
      grad.addColorStop(1, "#B8D3EE");

      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H);
      for (let i = 0; i < BINS; i += 1) {
        const x = i * step;
        const y = CANVAS_H - h[i];
        if (i === 0) ctx.lineTo(x, y);
        else {
          const prevX = (i - 1) * step;
          const prevY = CANVAS_H - h[i - 1];
          ctx.quadraticCurveTo(
            prevX,
            prevY,
            (prevX + x) * 0.5,
            (prevY + y) * 0.5
          );
        }
      }
      ctx.lineTo(width, CANVAS_H);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Layer 3: Soft sunlit top highlight along snow crests
      ctx.beginPath();
      for (let i = 2; i < BINS - 2; i += 1) {
        const x = i * step;
        const y = CANVAS_H - h[i] + 0.6;
        if (i === 2) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1;
      ctx.stroke();

      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(drawSnow);
      }
    };

    drawSnow();

    return () => {
      if (window.__GRID_SNOW_CAPS__) {
        delete window.__GRID_SNOW_CAPS__[capId];
      }
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [capId, reduceMotion]);

  const handleBrushSnow = (e) => {
    if (reduceMotion) return;
    const canvas = canvasRef.current;
    const h = heightsRef.current;
    if (!canvas || !h) return;

    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const centerBin = Math.round(relX * (BINS - 1));
    const brushRadius = 5;

    let totalShed = 0;
    for (
      let i = Math.max(1, centerBin - brushRadius);
      i <= Math.min(BINS - 2, centerBin + brushRadius);
      i += 1
    ) {
      const dist = Math.abs(i - centerBin) / brushRadius;
      const strength = (1 - dist * dist) * 0.72;
      if (h[i] > 0.6) {
        const removed = h[i] * strength;
        h[i] = Math.max(0.25, h[i] - removed);
        totalShed += removed;
      }
    }

    const now = performance.now();
    if (totalShed > 0.75 && now - lastEmitRef.current > 34) {
      lastEmitRef.current = now;
      window.dispatchEvent(
        new CustomEvent("grid:snow-shed", {
          detail: {
            x: e.clientX,
            y: rect.bottom - 2,
            amount: Math.min(16, Math.ceil(totalShed * 0.95)),
          },
        })
      );
    }
  };

  return (
    <canvas
      ref={canvasRef}
      data-snow-cap-id={capId}
      onPointerEnter={handleBrushSnow}
      onPointerMove={handleBrushSnow}
      aria-hidden="true"
      className="absolute bottom-[calc(100%-1px)] inset-x-3 z-20 h-[30px] w-[calc(100%-1.5rem)] cursor-default touch-pan-y"
    />
  );
}

/**
 * Renders subtle seasonal surface treatment on dark cards.
 * Returns null in normal ("none") mode for zero DOM overhead.
 */
export default function SeasonalCardDecor({ effect: effectOverride = null }) {
  const { ambientEffect } = useBranding();
  const [winterPrefs] = useWinterPrefs();
  const activeEffect = effectOverride !== null ? effectOverride : ambientEffect;

  if (!activeEffect || activeEffect === "none") return null;
  if (
    effectOverride === null &&
    activeEffect === "snow" &&
    !winterPrefs.cardSnow
  ) {
    return null;
  }

  // CHRISTMAS / WINTER: Interactive growing physics snow cap + seamless frosted dark glass corners
  if (activeEffect === "snow") {
    return (
      <>
        <InteractiveCardSnowCap />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]"
        >
          {/* Seamless feathered corner frost gradients (strict 0 alpha before edges = zero box seams) */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 170px 110px at 100% 0%, rgba(219, 238, 255, 0.22) 0%, rgba(186, 224, 255, 0.08) 34%, rgba(186, 224, 255, 0) 68%), radial-gradient(ellipse 150px 100px at 0% 100%, rgba(219, 238, 255, 0.16) 0%, rgba(186, 224, 255, 0.05) 36%, rgba(186, 224, 255, 0) 68%), linear-gradient(155deg, rgba(224, 242, 254, 0.045) 0%, rgba(255, 255, 255, 0) 48%, rgba(186, 230, 253, 0.03) 100%)",
            }}
          />

          {/* Ultra-delicate hair-thin frost needles tucked strictly at the corner rim */}
          <svg
            viewBox="0 0 120 80"
            fill="none"
            className="absolute right-0 top-0 h-20 w-28 opacity-75"
          >
            <g
              stroke="rgba(240,249,255,0.38)"
              strokeWidth="0.45"
              strokeLinecap="round"
            >
              <path d="M119 4 L108 10 M114 7 L111 3 M112 8 L116 11" />
              <path d="M116 1 L111 14 M114 8 L118 11" />
              <path d="M120 17 L112 22 M116 19 L118 24" opacity="0.7" />
              <path d="M101 1 L98 7" opacity="0.5" />
            </g>
            <g fill="rgba(245,251,255,0.6)">
              <circle cx="113" cy="8" r="0.75" />
              <circle cx="105" cy="13" r="0.55" />
              <circle cx="115" cy="18" r="0.65" />
              <circle cx="98" cy="9" r="0.45" />
              <circle cx="109" cy="23" r="0.5" />
              <circle cx="92" cy="14" r="0.4" />
              <circle cx="116" cy="28" r="0.55" />
              <circle cx="103" cy="29" r="0.4" />
            </g>
          </svg>

          <svg
            viewBox="0 0 100 70"
            fill="none"
            className="absolute bottom-0 left-0 h-16 w-24 opacity-65"
          >
            <g
              stroke="rgba(240,249,255,0.3)"
              strokeWidth="0.45"
              strokeLinecap="round"
            >
              <path d="M1 67 L11 61 M6 64 L5 59 M8 62 L13 64" />
              <path d="M5 69 L15 65" opacity="0.7" />
            </g>
            <g fill="rgba(245,251,255,0.5)">
              <circle cx="7" cy="63" r="0.65" />
              <circle cx="15" cy="58" r="0.5" />
              <circle cx="21" cy="64" r="0.45" />
              <circle cx="5" cy="53" r="0.45" />
              <circle cx="12" cy="66" r="0.55" />
            </g>
          </svg>

          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-sky-200/15 via-white/60 to-sky-200/25" />
        </div>
      </>
    );
  }

  // DIWALI: Ultra-clean minimalist warm diya gold hairline + faint golden sheen
  if (activeEffect === "sparkle") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]"
      >
        <div className="absolute inset-x-6 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-300/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-amber-400/[0.03] via-transparent to-transparent" />
      </div>
    );
  }

  // NEW YEAR: Crisp champagne-gold & cyan hairline + faint sheen
  if (activeEffect === "confetti") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]"
      >
        <div className="absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-primary-cyan/20 via-amber-200/75 to-fuchsia-300/25" />
        <div className="absolute inset-0 bg-gradient-to-br from-amber-200/[0.025] via-transparent to-primary-cyan/[0.02]" />
      </div>
    );
  }

  return null;
}
