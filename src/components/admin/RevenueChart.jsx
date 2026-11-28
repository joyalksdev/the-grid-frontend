// src/components/admin/RevenueChart.jsx
import { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { formatINR } from "../../utils/format";

function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="rounded-xl border border-white/[0.12] bg-[#070910] p-2.5 shadow-2xl">
        <p className="mb-1 font-mono text-[10px] text-sub">
          {data.date || label}
        </p>
        <div className="space-y-0.5 font-mono">
          <p className="text-xs font-bold text-main">
            {formatINR(data.revenue)}
          </p>
          {data.gta6Revenue > 0 && (
            <p className="text-[10px] font-semibold text-fuchsia-300">
              GTA 6: {formatINR(data.gta6Revenue)} ({data.gta6Sessions}s)
            </p>
          )}
          <p className="text-[10px] text-sub">
            {data.sessions} {data.sessions === 1 ? "session" : "sessions"}
          </p>
        </div>
      </div>
    );
  }
  return null;
}

export default function RevenueChart({ data }) {
  const [metricView, setMetricView] = useState("revenue"); // "revenue" | "gta6" | "sessions"

  const chartData = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data.map((item) => ({
      label: item.label || item.date,
      revenue: Number(item.revenue) || 0,
      sessions: Number(item.sessions) || 0,
      gta6Revenue: Number(item.gta6Revenue) || 0,
      gta6Sessions: Number(item.gta6Sessions) || 0,
      date: item.date,
    }));
  }, [data]);

  const hasData =
    chartData.length > 0 &&
    chartData.some((d) => d.revenue > 0 || d.sessions > 0);

  if (!hasData) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-white/[0.06] bg-[#070910] font-mono text-xs text-sub">
        No revenue data recorded for this timeframe
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* iOS Segmented View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#070910] p-0.5">
          {[
            { id: "revenue", label: "All + GTA 6" },
            { id: "gta6", label: "GTA 6" },
            { id: "sessions", label: "Sessions" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMetricView(tab.id)}
              className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                metricView === tab.id
                  ? tab.id === "gta6"
                    ? "bg-fuchsia-500/20 text-fuchsia-300"
                    : "bg-white/[0.09] text-main"
                  : "text-sub hover:text-main"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {metricView !== "sessions" && (
          <div className="flex items-center gap-3 font-mono text-[10px] text-sub">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-primary-cyan" />
              Total
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-fuchsia-400" />
              GTA 6
            </span>
          </div>
        )}
      </div>

      <div className="h-60 w-full pt-1 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00F6FF" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#00F6FF" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="gta6Gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#e879f9" stopOpacity={0.38} />
                <stop offset="95%" stopColor="#e879f9" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="sessionsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34d399" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#34d399" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="rgba(255,255,255,0.05)"
            />

            <XAxis
              dataKey="label"
              stroke="#8E9BAE"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              dy={8}
            />

            <YAxis
              stroke="#8E9BAE"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tickFormatter={(val) =>
                metricView === "sessions"
                  ? val
                  : `₹${val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}`
              }
            />

            <Tooltip content={<CustomTooltip />} />

            {metricView === "revenue" && (
              <>
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#00F6FF"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#revenueGradient)"
                />
                <Area
                  type="monotone"
                  dataKey="gta6Revenue"
                  stroke="#e879f9"
                  strokeWidth={1.75}
                  fillOpacity={1}
                  fill="url(#gta6Gradient)"
                />
              </>
            )}

            {metricView === "gta6" && (
              <Area
                type="monotone"
                dataKey="gta6Revenue"
                stroke="#e879f9"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#gta6Gradient)"
              />
            )}

            {metricView === "sessions" && (
              <Area
                type="monotone"
                dataKey="sessions"
                stroke="#34d399"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#sessionsGradient)"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
