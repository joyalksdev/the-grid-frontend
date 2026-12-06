// src/components/ui/Loader.jsx
import { CircleNotch } from "@phosphor-icons/react";

/**
 * Vercel / Figma Structural Skeleton Block
 * Uses crisp border outlines + multi-contrast bone fills so users can clearly
 * see where cards, buttons, pills, avatars, and charts will appear.
 */
function Bone({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-white/[0.08] ${className}`}
    />
  );
}

function SoftBone({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-white/[0.04] ${className}`}
    />
  );
}

export default function Loader({
  variant = "spinner",
  className = "",
  lines = 3,
  text = "Loading...",
}) {
  // 1. VERCEL / FIGMA DASHBOARD SKELETON (Matches Overview Layout: Live Floor + 4-Cell Ledger + Hero ROI + Chart Split)
  if (variant === "skeleton-dashboard") {
    return (
      <div
        role="status"
        aria-label={text}
        className={`w-full space-y-5 sm:space-y-6 ${className}`}
      >
        {/* Live Floor Section Header + 3 Console Cards */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-2 rounded-full bg-emerald-400/40 animate-pulse" />
              <Bone className="h-3 w-28" />
            </div>
            <SoftBone className="h-3 w-20" />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bone className="h-4 w-20" />
                    <SoftBone className="h-3 w-12" />
                  </div>
                  {/* Status Pill Outline */}
                  <div className="flex h-5 w-16 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.04]">
                    <Bone className="h-2 w-10 rounded-full" />
                  </div>
                </div>

                <div className="mt-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <SoftBone className="h-3 w-24" />
                    <Bone className="h-4 w-14" />
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                    <Bone className="h-full w-2/3 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4-Cell Vercel Hairline Metrics Ledger */}
        <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:grid-cols-4 lg:divide-y-0">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col justify-between p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <SoftBone className="h-3 w-20" />
                <div className="h-4 w-11 rounded-full border border-white/[0.08] bg-white/[0.04]" />
              </div>
              <Bone className="mt-3 h-7 w-28 sm:h-8" />
              <div className="mt-3.5 space-y-1.5">
                {i === 0 ? (
                  <>
                    <div className="h-1 w-full rounded-full bg-white/[0.06]">
                      <Bone className="h-full w-3/5 rounded-full" />
                    </div>
                    <div className="flex justify-between">
                      <SoftBone className="h-2.5 w-12" />
                      <SoftBone className="h-2.5 w-12" />
                    </div>
                  </>
                ) : (
                  <SoftBone className="h-3 w-24" />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* GTA 6 Setup ROI Panel Blueprint */}
        <div className="overflow-hidden rounded-2xl border border-fuchsia-500/25 bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(232,121,249,0.18)] sm:p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 animate-pulse" />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Bone className="h-4 w-44" />
                  <div className="h-4 w-20 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10" />
                </div>
                <SoftBone className="h-3 w-56" />
              </div>
            </div>
            {/* Action Buttons Blueprint */}
            <div className="flex items-center gap-2">
              <div className="flex h-7.5 w-28 items-center justify-center rounded-lg border border-white/[0.1] bg-[#070910]">
                <SoftBone className="h-2.5 w-20" />
              </div>
              <div className="flex h-7.5 w-20 items-center justify-center rounded-lg border border-white/[0.1] bg-[#070910]">
                <SoftBone className="h-2.5 w-12" />
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#070910] p-4">
            <div className="flex items-baseline justify-between">
              <div className="space-y-1.5">
                <SoftBone className="h-2.5 w-24" />
                <Bone className="h-7 w-32" />
              </div>
              <div className="space-y-1.5 text-right">
                <SoftBone className="ml-auto h-2.5 w-24" />
                <Bone className="ml-auto h-5 w-20" />
              </div>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <Bone className="h-full w-1/2 rounded-full" />
            </div>
          </div>
        </div>

        {/* Chart & Breakdown Row Blueprint */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-5 lg:col-span-8">
            <div className="flex items-center justify-between pb-4">
              <div className="space-y-1.5">
                <Bone className="h-4 w-40" />
                <SoftBone className="h-3 w-52" />
              </div>
              <div className="flex gap-1 rounded-lg border border-white/[0.08] bg-[#070910] p-1">
                <Bone className="h-5 w-16 rounded" />
                <SoftBone className="h-5 w-12 rounded" />
                <SoftBone className="h-5 w-14 rounded" />
              </div>
            </div>
            {/* Chart Bars / Wave Wireframe */}
            <div className="flex h-52 items-end justify-between gap-2 rounded-xl border border-white/[0.05] bg-[#070910] p-4">
              {[35, 55, 45, 70, 60, 85, 50, 75, 65, 90, 72, 80].map((h, idx) => (
                <div
                  key={idx}
                  style={{ height: `${h}%` }}
                  className="flex-1 animate-pulse rounded-t bg-white/[0.06]"
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-5 lg:col-span-4">
            <div className="space-y-1.5">
              <Bone className="h-4 w-36" />
              <SoftBone className="h-3 w-44" />
            </div>
            <div className="my-5 space-y-4">
              {[0, 1].map((idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between">
                    <SoftBone className="h-3 w-24" />
                    <Bone className="h-3.5 w-16" />
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.05]">
                    <Bone className="h-full w-3/5 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 divide-x divide-white/[0.06] rounded-xl border border-white/[0.06] bg-[#070910] p-3">
              <Bone className="mx-auto h-4 w-12" />
              <Bone className="mx-auto h-4 w-12" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. VERCEL / FIGMA TABLE & LIST SKELETON (Clear Header + Avatar + Text + Badge + Action Button Wireframes)
  if (variant === "skeleton-table") {
    return (
      <div
        role="status"
        aria-label={text}
        className={`w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] ${className}`}
      >
        {/* Table Column Header Wireframe */}
        <div className="hidden items-center justify-between border-b border-white/[0.06] bg-[#070910] px-5 py-3 sm:flex">
          <SoftBone className="h-2.5 w-24" />
          <SoftBone className="h-2.5 w-16" />
          <SoftBone className="h-2.5 w-20" />
          <SoftBone className="h-2.5 w-14" />
        </div>

        <div className="divide-y divide-white/[0.06]">
          {Array.from({ length: lines }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5"
            >
              {/* Avatar + Name + @username handle */}
              <div className="flex min-w-0 items-center gap-3">
                <div className="size-9 shrink-0 animate-pulse rounded-full border border-white/[0.12] bg-white/[0.07]" />
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Bone className="h-3.5 w-28 sm:w-36" />
                    <div className="h-4 w-14 rounded-full border border-white/[0.09] bg-white/[0.04]" />
                  </div>
                  <SoftBone className="h-2.5 w-20" />
                </div>
              </div>

              {/* Right Side Metadata Pill & Action Button Outline */}
              <div className="flex shrink-0 items-center gap-3">
                <SoftBone className="hidden h-3 w-24 sm:block" />
                <div className="flex h-6 w-16 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.03]">
                  <SoftBone className="h-2 w-10 rounded-full" />
                </div>
                <div className="grid size-8 place-items-center rounded-lg border border-white/[0.08] bg-[#070910]">
                  <SoftBone className="size-3.5 rounded-sm" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. VERCEL / FIGMA STATION CARD SKELETON (Clear Header + Badge + Timer Display + Bottom CTA Button Outline)
  if (variant === "skeleton-card") {
    return (
      <div
        role="status"
        aria-label={text}
        className={`grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 ${className}`}
      >
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="flex min-h-60 flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5"
          >
            {/* Card Header + Status Badge Pill */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <SoftBone className="h-2.5 w-14" />
                <Bone className="h-5 w-28" />
              </div>
              <div className="flex h-5.5 w-20 items-center justify-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.04] px-2">
                <div className="size-1.5 rounded-full bg-white/30" />
                <SoftBone className="h-2 w-11 rounded-full" />
              </div>
            </div>

            {/* Inner Telemetry Box */}
            <div className="my-4 space-y-3 rounded-xl border border-white/[0.06] bg-[#070910] p-3.5">
              <div className="flex items-baseline justify-between">
                <Bone className="h-7 w-28" />
                <SoftBone className="h-3.5 w-14" />
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                <Bone className="h-full w-1/2 rounded-full" />
              </div>
              <div className="flex justify-between pt-1">
                <SoftBone className="h-2.5 w-20" />
                <SoftBone className="h-2.5 w-16" />
              </div>
            </div>

            {/* Explicit Button Wireframes at Bottom */}
            <div className="grid grid-cols-2 gap-2">
              <div className="flex h-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#070910]">
                <SoftBone className="h-3 w-14" />
              </div>
              <div className="flex h-9 items-center justify-center rounded-lg border border-primary-cyan/25 bg-primary-cyan/10">
                <Bone className="h-3 w-16 bg-primary-cyan/30" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // 3B. GAMES CATALOG POSTER GRID SKELETON (Matches 2/3/4/5-column 3:4 Cover Art Layout)
  if (variant === "skeleton-games") {
    return (
      <div
        role="status"
        aria-label={text}
        className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 ${className}`}
      >
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
          >
            {/* 3:4 Poster Artwork Bone */}
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#070910]">
              <div className="absolute inset-0 animate-pulse bg-white/[0.04]" />
            </div>

            {/* Metadata Body */}
            <div className="flex flex-1 flex-col gap-2.5 p-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Bone className="h-3.5 w-2/3" />
                  <SoftBone className="h-3.5 w-8 rounded" />
                </div>
                <SoftBone className="h-2.5 w-4/5" />
              </div>

              <div className="flex gap-1">
                <SoftBone className="h-4 w-11 rounded" />
                <SoftBone className="h-4 w-9 rounded" />
              </div>

              <div className="mt-auto flex gap-1.5 border-t border-white/[0.06] pt-2">
                <SoftBone className="h-3.5 w-14 rounded" />
                <SoftBone className="h-3.5 w-14 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // 4. FORM SKELETON (Clear Input Labels + Input Fields + Bottom Submit CTA Button)
  if (variant === "skeleton-form") {
    return (
      <div
        role="status"
        aria-label={text}
        className={`space-y-5 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-6 ${className}`}
      >
        <div className="space-y-1.5 border-b border-white/[0.06] pb-4">
          <Bone className="h-5 w-40" />
          <SoftBone className="h-3 w-64" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: lines * 2 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <SoftBone className="h-3 w-24" />
              <div className="flex h-10 w-full items-center rounded-xl border border-white/[0.08] bg-[#070910] px-3">
                <SoftBone className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end border-t border-white/[0.06] pt-4">
          <div className="flex h-9 w-32 items-center justify-center rounded-xl border border-white/[0.15] bg-white/[0.1]">
            <Bone className="h-3 w-20" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center space-y-2.5 py-8 ${className}`}
    >
      <CircleNotch size={24} className="animate-spin text-primary-cyan" />
      <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-sub">
        {text}
      </span>
    </div>
  );
}
