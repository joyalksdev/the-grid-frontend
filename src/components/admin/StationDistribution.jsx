// src/components/admin/StationDistribution.jsx
import { useMemo, useState } from "react";
import { formatINR } from "../../utils/format";

const BAR_COLORS = [
  "#00F6FF", // Cyan
  "#34d399", // Emerald
  "#38bdf8", // Sky
  "#818cf8", // Indigo
  "#fbbf24", // Amber
  "#fb7185", // Rose
];

export default function StationDistribution({ stationData = [], modeData = [] }) {
  const [viewBy, setViewBy] = useState("station"); // "station" | "mode"

  const activeList = viewBy === "mode" && modeData.length > 0 ? modeData : stationData;

  const { total, formattedData } = useMemo(() => {
    if (!Array.isArray(activeList) || activeList.length === 0) {
      return { total: 0, formattedData: [] };
    }
    const sum = activeList.reduce((acc, curr) => acc + (Number(curr.value) || 0), 0);
    const withPct = activeList.map((item) => ({
      name: item.name,
      value: Number(item.value) || 0,
      sessions: Number(item.sessions) || 0,
      totalMinutes: Number(item.totalMinutes) || 0,
      hours: Math.round(((Number(item.totalMinutes) || 0) / 60) * 10) / 10,
      percentage: sum > 0 ? Number((((Number(item.value) || 0) / sum) * 100).toFixed(1)) : 0,
    }));
    return { total: sum, formattedData: withPct.filter((i) => i.value > 0) };
  }, [activeList]);

  return (
    <div className="space-y-4">
      {/* iOS Segmented Pill Switcher */}
      <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#070910] p-0.5">
        <button
          type="button"
          onClick={() => setViewBy("station")}
          className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
            viewBy === "station"
              ? "bg-white/[0.09] text-main"
              : "text-sub hover:text-main"
          }`}
        >
          By Station
        </button>
        <button
          type="button"
          onClick={() => setViewBy("mode")}
          className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
            viewBy === "mode"
              ? "bg-fuchsia-500/20 text-fuchsia-300"
              : "text-sub hover:text-main"
          }`}
        >
          By Game Mode
        </button>
      </div>

      {!formattedData || formattedData.length === 0 || total === 0 ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-white/[0.06] bg-[#070910] font-mono text-xs text-sub">
          No station activity logged yet
        </div>
      ) : (
        <div className="space-y-3">
          {/* Vercel Multi-Segment Stacked Bar */}
          <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-white/[0.05] p-0.5">
            {formattedData.map((item, idx) => {
              const isGta6 = /gta\s*(6|vi)/i.test(item.name);
              const color = isGta6
                ? "#e879f9"
                : BAR_COLORS[idx % BAR_COLORS.length];
              return (
                <div
                  key={`seg-${item.name}`}
                  style={{
                    width: `${Math.max(4, item.percentage)}%`,
                    backgroundColor: color,
                  }}
                  className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-500"
                  title={`${item.name}: ${item.percentage}%`}
                />
              );
            })}
          </div>

          {/* Hairline List Rows */}
          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
            {formattedData.map((item, idx) => {
              const isGta6 = /gta\s*(6|vi)/i.test(item.name);
              const colorHex = isGta6
                ? "#e879f9"
                : BAR_COLORS[idx % BAR_COLORS.length];
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: colorHex }}
                    />
                    <div className="min-w-0">
                      <p
                        className={`truncate text-xs font-medium ${
                          isGta6 ? "text-fuchsia-300 font-semibold" : "text-main"
                        }`}
                      >
                        {item.name}
                      </p>
                      <p className="font-mono text-[10px] text-sub">
                        {item.sessions} sessions · {item.hours}h
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-baseline gap-2.5 font-mono">
                    <span className="text-xs font-bold tabular-nums text-main">
                      {formatINR(item.value)}
                    </span>
                    <span className="w-10 text-right text-[10px] tabular-nums text-sub">
                      {item.percentage}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
