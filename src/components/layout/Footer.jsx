// src/components/layout/Footer.jsx - Dark footer with realistic snowfall-only top snowbank (swipe sideways to plow & clear snow!)
import { useEffect, useRef } from "react";
import { GitCommit } from "@phosphor-icons/react";
import { useReducedMotion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { useBranding } from "../../context/BrandingContext";
import { useWinterPrefs } from "../../utils/winterPrefs";
import { APP_VERSION_LABEL, openWhatsNewModal } from "../../config/releases";

const FOOTER_BINS = 96;
const FOOTER_SNOW_H = 38;

function createGentleFooterDrift() {
  const arr = new Float32Array(FOOTER_BINS);
  for (let i = 0; i < FOOTER_BINS; i += 1) {
    const t = i / (FOOTER_BINS - 1);
    const base =
      10 +
      4.2 * Math.sin(t * Math.PI * 2.4 + 0.5) +
      2.6 * Math.sin(t * Math.PI * 5.6 - 0.9) +
      1.6 * Math.cos(t * Math.PI * 8.4 + 1.4);
    arr[i] = Math.max(5, Math.min(18, base));
  }
  return arr;
}

/**
 * Interactive snowbank resting ON TOP of the dark footer border.
 * Grows ONLY from real falling snowflakes & snow brushed off cards (no fast artificial growth).
 * Sweeping left or right plows snow sideways and clears it off to the edges!
 */
function InteractiveFooterSnowbank() {
  const canvasRef = useRef(null);
  const heightsRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const lastPointerXRef = useRef(null);
  const lastPuffRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    heightsRef.current = createGentleFooterDrift();

    let width = Math.max(320, canvas.clientWidth || window.innerWidth);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(320, canvas.clientWidth || window.innerWidth);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(FOOTER_SNOW_H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Grow strictly from actual falling snowflakes & brushed card snow landing on the footer
    const handleSnowLanded = (event) => {
      const h = heightsRef.current;
      if (!h) return;
      const { x, amount = 0.25 } = event.detail || {};
      const rect = canvas.getBoundingClientRect();
      const relX =
        typeof x === "number"
          ? Math.max(0, Math.min(1, (x - rect.left) / Math.max(1, rect.width)))
          : Math.random();
      const bin = Math.round(relX * (FOOTER_BINS - 1));
      const scaled = Math.min(0.65, amount * 0.55);
      for (
        let i = Math.max(0, bin - 2);
        i <= Math.min(FOOTER_BINS - 1, bin + 2);
        i += 1
      ) {
        const weight = 1 - Math.abs(i - bin) * 0.34;
        h[i] = Math.min(FOOTER_SNOW_H - 5, h[i] + scaled * weight);
      }
    };

    window.addEventListener("grid:snow-landed", handleSnowLanded);

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      const h = heightsRef.current;
      if (!h) return;
      tick += 1;

      // Gentle settling only (NO artificial timer growth - strictly grows from falling snow!)
      if (!reduceMotion && document.visibilityState === "visible" && tick % 4 === 0) {
        for (let i = 1; i < FOOTER_BINS - 1; i += 1) {
          // Only smooth adjacent snow piles that have meaningful height so cleared gaps stay clear!
          if (h[i] > 0.2 || h[i - 1] > 1.2 || h[i + 1] > 1.2) {
            const avg = (h[i - 1] + h[i] * 3 + h[i + 1]) * 0.2;
            h[i] += (avg - h[i]) * 0.12;
            if (h[i] < 0.15) h[i] = 0;
          }
        }
      }

      ctx.clearRect(0, 0, width, FOOTER_SNOW_H);
      const step = width / (FOOTER_BINS - 1);

      // Back subtle ice-blue depth snowbank
      ctx.beginPath();
      ctx.moveTo(0, FOOTER_SNOW_H);
      for (let i = 0; i < FOOTER_BINS; i += 1) {
        const x = i * step;
        const y = FOOTER_SNOW_H - Math.min(FOOTER_SNOW_H - 2, h[i] * 1.14);
        if (i === 0) ctx.lineTo(x, y);
        else {
          const prevX = (i - 1) * step;
          const prevY =
            FOOTER_SNOW_H - Math.min(FOOTER_SNOW_H - 2, h[i - 1] * 1.14);
          ctx.quadraticCurveTo(
            prevX,
            prevY,
            (prevX + x) * 0.5,
            (prevY + y) * 0.5
          );
        }
      }
      ctx.lineTo(width, FOOTER_SNOW_H);
      ctx.closePath();
      ctx.fillStyle = "rgba(186, 222, 252, 0.38)";
      ctx.fill();

      // Main bright plush snowbank sitting right on top of the dark footer
      const grad = ctx.createLinearGradient(0, 4, 0, FOOTER_SNOW_H);
      grad.addColorStop(0, "#FFFFFF");
      grad.addColorStop(0.52, "#EDF6FF");
      grad.addColorStop(0.88, "#CFE4FA");
      grad.addColorStop(1, "#B2D0EE");

      ctx.beginPath();
      ctx.moveTo(0, FOOTER_SNOW_H);
      for (let i = 0; i < FOOTER_BINS; i += 1) {
        const x = i * step;
        const y = FOOTER_SNOW_H - h[i];
        if (i === 0) ctx.lineTo(x, y);
        else {
          const prevX = (i - 1) * step;
          const prevY = FOOTER_SNOW_H - h[i - 1];
          ctx.quadraticCurveTo(
            prevX,
            prevY,
            (prevX + x) * 0.5,
            (prevY + y) * 0.5
          );
        }
      }
      ctx.lineTo(width, FOOTER_SNOW_H);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Specular crest highlight only where snow actually exists
      ctx.beginPath();
      let drawingLine = false;
      for (let i = 0; i < FOOTER_BINS; i += 1) {
        if (h[i] > 1.2) {
          const x = i * step;
          const y = FOOTER_SNOW_H - h[i] + 0.5;
          if (!drawingLine) {
            ctx.moveTo(x, y);
            drawingLine = true;
          } else {
            ctx.lineTo(x, y);
          }
        } else {
          drawingLine = false;
        }
      }
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1;
      ctx.stroke();

      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.removeEventListener("grid:snow-landed", handleSnowLanded);
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [reduceMotion]);

  // Directional snow-plow: sweeping left/right shoves snow sideways and clears it completely!
  const handlePlowFooterSnow = (e) => {
    if (reduceMotion) return;
    const canvas = canvasRef.current;
    const h = heightsRef.current;
    if (!canvas || !h) return;

    const prevX = lastPointerXRef.current;
    const dx = prevX !== null ? e.clientX - prevX : 0;
    lastPointerXRef.current = e.clientX;

    const dir = dx === 0 ? 1 : Math.sign(dx);
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const center = Math.round(relX * (FOOTER_BINS - 1));
    const radius = 6;
    let movedTotal = 0;

    for (
      let i = Math.max(0, center - radius);
      i <= Math.min(FOOTER_BINS - 1, center + radius);
      i += 1
    ) {
      const dist = Math.abs(i - center) / radius;
      const clearStrength = (1 - dist * dist) * 0.78;
      if (h[i] > 0.25) {
        const scooped = h[i] * clearStrength;
        h[i] = Math.max(0, h[i] - scooped);
        movedTotal += scooped;

        // Push a portion of the scooped snow sideways in the sweep direction;
        // sweeping toward screen edges pushes it off-screen and gets rid of it!
        const pushTarget = i + dir * (radius + 2);
        if (pushTarget >= 0 && pushTarget < FOOTER_BINS) {
          h[pushTarget] = Math.min(
            FOOTER_SNOW_H - 4,
            h[pushTarget] + scooped * 0.42
          );
        }
      }
    }

    const now = performance.now();
    if (movedTotal > 0.8 && now - lastPuffRef.current > 40) {
      lastPuffRef.current = now;
      window.dispatchEvent(
        new CustomEvent("grid:snow-shed", {
          detail: {
            x: e.clientX,
            y: rect.bottom - 10,
            amount: Math.min(12, Math.ceil(movedTotal * 0.55)),
            upward: true,
            vxBias: dir * Math.min(3.5, Math.max(1.2, Math.abs(dx) * 0.14)),
          },
        })
      );
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerEnter={(e) => {
        lastPointerXRef.current = e.clientX;
        handlePlowFooterSnow(e);
      }}
      onPointerMove={handlePlowFooterSnow}
      onPointerLeave={() => {
        lastPointerXRef.current = null;
      }}
      aria-hidden="true"
      className="absolute bottom-[calc(100%-2px)] inset-x-0 z-20 h-[38px] w-full cursor-ew-resize touch-pan-y"
    />
  );
}

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { user } = useAuth();
  const { ambientEffect } = useBranding();
  const [winterPrefs] = useWinterPrefs();
  const isAdmin = ["admin", "owner"].includes(user?.role);
  const showFooterSnow = ambientEffect === "snow" && winterPrefs.footerSnow;

  return (
    <footer
      className={`relative mt-auto w-full border-t border-white/[0.08] bg-[#070910]/92 backdrop-blur-md ${
        showFooterSnow ? "mt-11" : ""
      }`}
    >
      {showFooterSnow && <InteractiveFooterSnowbank />}

      <div className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 text-xs text-sub sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 select-none">
          <span
            translate="no"
            className="font-heading text-xs font-bold tracking-tight text-main"
          >
            The Grid
          </span>
          <span aria-hidden="true" className="text-white/15">
            /
          </span>
          <span className="font-mono text-[11px] tabular-nums text-sub/80">
            &copy; {currentYear}
          </span>
          <button
            type="button"
            onClick={openWhatsNewModal}
            title="View release notes"
            className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/[0.08] bg-[#0b0e17] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-sub transition-colors hover:border-primary-cyan/35 hover:text-primary-cyan active:scale-[0.98]"
          >
            <GitCommit size={12} weight="bold" aria-hidden="true" />
            {APP_VERSION_LABEL}
          </button>
        </div>

        <div className="flex items-center gap-3.5">
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-sub">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-available"
            />
            Operational
          </span>
          <span aria-hidden="true" className="hidden text-white/15 sm:inline">
            /
          </span>
          <span className="hidden font-mono text-[10px] uppercase tracking-wider text-sub/75 sm:inline">
            {isAdmin ? "Admin Console" : "Operator Console"}
          </span>
        </div>
      </div>
    </footer>
  );
}
