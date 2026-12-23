// src/components/common/SeasonalAmbientOverlay.jsx - Crisp 60fps Offscreen Sprite Snowfall (real collision landing on card snow caps) + Foreground Shed Snow Physics
import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import { useBranding } from "../../context/BrandingContext";
import { useWinterPrefs } from "../../utils/winterPrefs";

function buildSnowSprites() {
  const makeCanvas = (size) => {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    return c;
  };

  // Sprite 0: Detailed 6-point branched crystalline snowflake
  const crystal = makeCanvas(32);
  const cCtx = crystal.getContext("2d");
  if (cCtx) {
    cCtx.translate(16, 16);
    cCtx.strokeStyle = "rgba(246, 251, 255, 0.96)";
    cCtx.lineCap = "round";
    for (let arm = 0; arm < 6; arm += 1) {
      cCtx.save();
      cCtx.rotate((arm * Math.PI) / 3);
      cCtx.lineWidth = 1.15;
      cCtx.beginPath();
      cCtx.moveTo(0, 0);
      cCtx.lineTo(0, -12.5);
      cCtx.stroke();

      cCtx.lineWidth = 0.85;
      cCtx.beginPath();
      cCtx.moveTo(0, -5.5);
      cCtx.lineTo(-3.2, -8.4);
      cCtx.moveTo(0, -5.5);
      cCtx.lineTo(3.2, -8.4);
      cCtx.moveTo(0, -9.2);
      cCtx.lineTo(-2.4, -11.4);
      cCtx.moveTo(0, -9.2);
      cCtx.lineTo(2.4, -11.4);
      cCtx.stroke();
      cCtx.restore();
    }
    const grad = cCtx.createRadialGradient(0, 0, 0, 0, 0, 5);
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(1, "rgba(219,234,254,0)");
    cCtx.fillStyle = grad;
    cCtx.beginPath();
    cCtx.arc(0, 0, 5, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Sprite 1: Delicate 6-point ice star snowflake
  const star = makeCanvas(24);
  const sCtx = star.getContext("2d");
  if (sCtx) {
    sCtx.translate(12, 12);
    sCtx.strokeStyle = "rgba(238, 248, 255, 0.92)";
    sCtx.lineWidth = 1;
    sCtx.lineCap = "round";
    for (let arm = 0; arm < 6; arm += 1) {
      sCtx.save();
      sCtx.rotate((arm * Math.PI) / 3);
      sCtx.beginPath();
      sCtx.moveTo(0, 0);
      sCtx.lineTo(0, -8.5);
      sCtx.moveTo(0, -4.5);
      sCtx.lineTo(-2.1, -6.5);
      sCtx.moveTo(0, -4.5);
      sCtx.lineTo(2.1, -6.5);
      sCtx.stroke();
      sCtx.restore();
    }
  }

  // Sprite 2: Soft feathery snow flurry / clump
  const flurry = makeCanvas(18);
  const fCtx = flurry.getContext("2d");
  if (fCtx) {
    const grad = fCtx.createRadialGradient(9, 9, 0.6, 9, 9, 8.5);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    grad.addColorStop(0.48, "rgba(224, 242, 254, 0.5)");
    grad.addColorStop(1, "rgba(224, 242, 254, 0)");
    fCtx.fillStyle = grad;
    fCtx.beginPath();
    fCtx.arc(9, 9, 8.5, 0, Math.PI * 2);
    fCtx.fill();
  }

  return [crystal, star, flurry];
}

function buildGlowSprite(innerRgba, midRgba) {
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = 24;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(12, 12, 0.6, 12, 12, 11.5);
    g.addColorStop(0, innerRgba);
    g.addColorStop(0.38, midRgba);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(12, 12, 11.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function createParticles(effect, width, height) {
  const isMobile = width < 768;

  if (effect === "snow") {
    const count = isMobile ? 42 : 76;
    return Array.from({ length: count }, (_, i) => {
      const kind = i % 5 === 0 ? 0 : i % 2 === 0 ? 1 : 2;
      const size =
        kind === 0
          ? 11 + Math.random() * 5.5
          : kind === 1
          ? 7.5 + Math.random() * 3.5
          : 4.5 + Math.random() * 3.2;
      const depthFactor = kind === 0 ? 1.12 : kind === 1 ? 0.8 : 0.52;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        spriteIdx: kind,
        vy: (0.48 + Math.random() * 0.45) * depthFactor,
        windFactor: (0.72 + Math.random() * 0.48) * depthFactor,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot:
          kind === 2
            ? 0
            : (Math.random() > 0.5 ? 1 : -1) * (0.005 + Math.random() * 0.011),
        opacity:
          kind === 0
            ? 0.64 + Math.random() * 0.26
            : kind === 1
            ? 0.44 + Math.random() * 0.24
            : 0.26 + Math.random() * 0.2,
        // ~55% of flakes interact & visibly land on top of card snowbanks; the rest drift gently behind
        canLandOnCards: i % 9 !== 0 && i % 9 !== 4,
      };
    });
  }

  if (effect === "sparkle") {
    const count = isMobile ? 20 : 34;
    return Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 6 + Math.random() * 8,
      spriteIdx: idx % 2,
      vy: -(0.18 + Math.random() * 0.34),
      vx: (Math.random() - 0.5) * 0.16,
      phase: Math.random() * Math.PI * 2,
      flickerSpeed: 0.018 + Math.random() * 0.022,
    }));
  }

  const count = isMobile ? 22 : 36;
  return Array.from({ length: count }, (_, idx) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 5 + Math.random() * 6,
    spriteIdx: idx % 2,
    vy: 0.22 + Math.random() * 0.32,
    vx: (Math.random() - 0.5) * 0.22,
    phase: Math.random() * Math.PI * 2,
    flickerSpeed: 0.022 + Math.random() * 0.02,
  }));
}

export default function SeasonalAmbientOverlay() {
  const { ambientEffect } = useBranding();
  const [winterPrefs] = useWinterPrefs();
  const reduceMotion = useReducedMotion();
  const bgCanvasRef = useRef(null);
  const fgCanvasRef = useRef(null);
  const lastBurstEffectRef = useRef(null);

  const isSnowfallDisabled =
    ambientEffect === "snow" && !winterPrefs.snowfall;
  const shouldRender =
    !reduceMotion &&
    Boolean(ambientEffect) &&
    ambientEffect !== "none" &&
    !isSnowfallDisabled;

  useEffect(() => {
    if (reduceMotion) return;
    if (
      ambientEffect === "confetti" &&
      lastBurstEffectRef.current !== "confetti"
    ) {
      lastBurstEffectRef.current = "confetti";
      confetti({
        particleCount: 40,
        spread: 66,
        startVelocity: 26,
        ticks: 150,
        origin: { x: 0.5, y: 0.12 },
        colors: ["#FDE68A", "#F59E0B", "#00F6FF", "#F8FAFC", "#E879F9"],
        disableForReducedMotion: true,
        scalar: 0.82,
      });
    } else if (ambientEffect !== "confetti") {
      lastBurstEffectRef.current = ambientEffect;
    }
  }, [ambientEffect, reduceMotion]);

  useEffect(() => {
    if (!shouldRender) return;

    const bgCanvas = bgCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!bgCanvas) return;
    const bgCtx = bgCanvas.getContext("2d", { alpha: true });
    const fgCtx = fgCanvas ? fgCanvas.getContext("2d", { alpha: true }) : null;
    if (!bgCtx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      bgCanvas.width = Math.floor(width * dpr);
      bgCanvas.height = Math.floor(height * dpr);
      bgCanvas.style.width = `${width}px`;
      bgCanvas.style.height = `${height}px`;
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (fgCanvas && fgCtx) {
        fgCanvas.width = Math.floor(width * dpr);
        fgCanvas.height = Math.floor(height * dpr);
        fgCanvas.style.width = `${width}px`;
        fgCanvas.style.height = `${height}px`;
        fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    resize();

    const sprites =
      ambientEffect === "snow"
        ? buildSnowSprites()
        : ambientEffect === "sparkle"
        ? [
            buildGlowSprite("rgba(254,243,199,0.92)", "rgba(251,191,36,0.34)"),
            buildGlowSprite("rgba(253,224,71,0.85)", "rgba(245,158,11,0.28)"),
          ]
        : [
            buildGlowSprite("rgba(254,243,199,0.88)", "rgba(251,191,36,0.26)"),
            buildGlowSprite("rgba(224,247,255,0.88)", "rgba(0,246,255,0.26)"),
          ];

    let particles = createParticles(ambientEffect, width, height);
    const shedFlakes = [];
    const landingPuffs = [];

    // Cached card snow-cap rects so snowflakes visibly land right ON TOP of cards and grow their snow!
    let cachedCaps = [];
    const refreshCapRects = () => {
      if (ambientEffect !== "snow") {
        cachedCaps = [];
        return;
      }
      const nodes = document.querySelectorAll("[data-snow-cap-id]");
      const list = [];
      nodes.forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.width > 20 && rect.bottom > 0 && rect.top < height) {
          list.push({
            id: node.getAttribute("data-snow-cap-id"),
            left: rect.left,
            right: rect.right,
            width: rect.width,
            landingY: rect.bottom - 5,
          });
        }
      });
      cachedCaps = list;
    };

    const handleSnowShed = (event) => {
      if (ambientEffect !== "snow") return;
      const {
        x,
        y,
        amount = 6,
        upward = false,
        vxBias = 0,
      } = event.detail || {};
      if (typeof x !== "number" || typeof y !== "number") return;
      const count = Math.min(20, Math.max(3, amount));
      for (let i = 0; i < count; i += 1) {
        if (shedFlakes.length > 200) shedFlakes.shift();
        shedFlakes.push({
          x: x + (Math.random() - 0.5) * 28,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * (upward ? 3.2 : 1.9) + vxBias,
          vy: upward
            ? -(1.4 + Math.random() * 2.4)
            : 0.6 + Math.random() * 1.5,
          size: 4.5 + Math.random() * 6.5,
          spriteIdx: Math.random() > 0.35 ? 2 : 1,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.08,
          opacity: 0.8 + Math.random() * 0.2,
        });
      }
    };

    window.addEventListener("grid:snow-shed", handleSnowShed);
    window.addEventListener("scroll", refreshCapRects, { passive: true });
    refreshCapRects();

    let rafId = 0;
    let tick = 0;

    const renderFrame = () => {
      if (document.visibilityState === "visible") {
        tick += 1;
        if (ambientEffect === "snow" && tick % 20 === 0) {
          refreshCapRects();
        }

        bgCtx.clearRect(0, 0, width, height);
        if (fgCtx) fgCtx.clearRect(0, 0, width, height);

        if (ambientEffect === "snow") {
          const breeze =
            0.3 +
            Math.sin(tick * 0.0045) * 0.22 +
            Math.sin(tick * 0.011) * 0.08;

          const capRegistry = window.__GRID_SNOW_CAPS__;

          // 1. Crisp falling snowflakes (background + flakes that visibly collide & pile onto card tops!)
          for (let i = 0; i < particles.length; i += 1) {
            const p = particles[i];
            const prevY = p.y;
            p.y += p.vy;
            p.x +=
              breeze * p.windFactor +
              Math.sin(tick * 0.015 + p.phase) * 0.2 * p.windFactor;
            p.rot += p.vrot;

            let landedOnCard = false;
            if (p.canLandOnCards && capRegistry && cachedCaps.length > 0) {
              for (let c = 0; c < cachedCaps.length; c += 1) {
                const cap = cachedCaps[c];
                if (
                  p.x >= cap.left + 8 &&
                  p.x <= cap.right - 8 &&
                  prevY <= cap.landingY &&
                  p.y >= cap.landingY
                ) {
                  const depositFn = capRegistry[cap.id];
                  if (depositFn) {
                    const relX = (p.x - cap.left) / cap.width;
                    depositFn(relX, p.size * 0.11);
                  }
                  if (landingPuffs.length < 40) {
                    landingPuffs.push({
                      x: p.x,
                      y: cap.landingY,
                      r: 2.5,
                      alpha: 0.7,
                    });
                  }
                  landedOnCard = true;
                  break;
                }
              }
            }

            if (landedOnCard || p.y > height + p.size) {
              if (!landedOnCard && p.y > height + p.size && Math.random() < 0.25) {
                window.dispatchEvent(
                  new CustomEvent("grid:snow-landed", {
                    detail: { x: p.x, amount: 0.14 },
                  })
                );
              }
              p.y = -p.size;
              p.x = Math.random() * width;
            }
            if (p.x > width + p.size) p.x = -p.size;
            if (p.x < -p.size) p.x = width + p.size;

            const sprite = sprites[p.spriteIdx];
            // Flakes that land on cards draw cleanly in foreground above the snow cap until impact
            const targetCtx = p.canLandOnCards && fgCtx ? fgCtx : bgCtx;
            targetCtx.globalAlpha = p.opacity;

            if (p.vrot !== 0) {
              targetCtx.save();
              targetCtx.translate(p.x, p.y);
              targetCtx.rotate(p.rot);
              targetCtx.drawImage(
                sprite,
                -p.size / 2,
                -p.size / 2,
                p.size,
                p.size
              );
              targetCtx.restore();
            } else {
              targetCtx.drawImage(
                sprite,
                p.x - p.size / 2,
                p.y - p.size / 2,
                p.size,
                p.size
              );
            }
          }
          bgCtx.globalAlpha = 1;

          // 2. Soft micro-puffs where flakes land on top of card snow + tumbling shed snow chunks
          if (fgCtx) {
            for (let i = landingPuffs.length - 1; i >= 0; i -= 1) {
              const puff = landingPuffs[i];
              puff.r += 0.32;
              puff.alpha -= 0.045;
              if (puff.alpha <= 0) {
                landingPuffs.splice(i, 1);
                continue;
              }
              fgCtx.globalAlpha = puff.alpha;
              fgCtx.drawImage(
                sprites[2],
                puff.x - puff.r,
                puff.y - puff.r,
                puff.r * 2,
                puff.r * 2
              );
            }

            for (let i = shedFlakes.length - 1; i >= 0; i -= 1) {
              const s = shedFlakes[i];
              s.vy = Math.min(6.4, s.vy + 0.13);
              s.vx = s.vx * 0.984 + breeze * 0.05;
              s.x += s.vx;
              s.y += s.vy;
              s.rot += s.vrot;

              if (s.y >= height - 14 && s.vy > 0) {
                window.dispatchEvent(
                  new CustomEvent("grid:snow-landed", {
                    detail: { x: s.x, amount: s.size * 0.08 },
                  })
                );
                shedFlakes.splice(i, 1);
                continue;
              }

              const sprite = sprites[s.spriteIdx];
              fgCtx.globalAlpha = s.opacity;
              fgCtx.save();
              fgCtx.translate(s.x, s.y);
              fgCtx.rotate(s.rot);
              fgCtx.drawImage(
                sprite,
                -s.size / 2,
                -s.size / 2,
                s.size,
                s.size
              );
              fgCtx.restore();
            }
            fgCtx.globalAlpha = 1;
          }
        } else {
          for (let i = 0; i < particles.length; i += 1) {
            const p = particles[i];
            p.y += p.vy;
            p.x += p.vx + Math.sin(tick * 0.014 + p.phase) * 0.18;

            if (ambientEffect === "sparkle" && p.y < -p.size) {
              p.y = height + p.size;
              p.x = Math.random() * width;
            } else if (ambientEffect === "confetti" && p.y > height + p.size) {
              p.y = -p.size;
              p.x = Math.random() * width;
            }
            if (p.x > width + p.size) p.x = -p.size;
            if (p.x < -p.size) p.x = width + p.size;

            const pulse =
              0.24 +
              0.52 * (0.5 + 0.5 * Math.sin(tick * p.flickerSpeed + p.phase));
            bgCtx.globalAlpha = pulse;
            const sprite = sprites[p.spriteIdx];
            bgCtx.drawImage(
              sprite,
              p.x - p.size / 2,
              p.y - p.size / 2,
              p.size,
              p.size
            );
          }
          bgCtx.globalAlpha = 1;
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const handleResize = () => {
      resize();
      refreshCapRects();
      particles = createParticles(ambientEffect, width, height);
    };

    window.addEventListener("resize", handleResize);
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.removeEventListener("grid:snow-shed", handleSnowShed);
      window.removeEventListener("scroll", refreshCapRects);
      window.removeEventListener("resize", handleResize);
      window.cancelAnimationFrame(rafId);
    };
  }, [ambientEffect, shouldRender]);

  if (!shouldRender) {
    return null;
  }

  return (
    <>
      {/* Crisp unblurred background snowfall */}
      <canvas
        ref={bgCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] opacity-85"
      />
      {/* Foreground snow landing on top of cards + interactive brushed snow chunks */}
      {ambientEffect === "snow" && (
        <canvas
          ref={fgCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[35]"
        />
      )}
    </>
  );
}
