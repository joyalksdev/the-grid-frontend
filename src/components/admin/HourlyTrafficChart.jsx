// src/components/admin/HourlyTrafficChart.jsx
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import { formatINR } from "../../utils/format";

function HourlyTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="rounded-xl border border-white/[0.12] bg-[#070910] p-2.5 shadow-2xl">
        <p className="mb-1 font-mono text-[10px] text-sub">
          {data.label} Slot (IST)
        </p>
        <p className="font-mono text-xs font-bold text-main">
          {data.sessions} {data.sessions === 1 ? "session" : "sessions"}
        </p>
        <p className="font-mono text-[10px] text-emerald-400">
          {formatINR(data.revenue || 0)}
        </p>
      </div>
    );
  }
  return null;
}

export default function HourlyTrafficChart({ data = [] }) {
  const hasActivity = Array.isArray(data) && data.some((d) => d.sessions > 0);

  if (!hasActivity) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-white/[0.06] bg-[#070910] font-mono text-xs text-sub">
        No hourly traffic recorded for this timeframe
      </div>
    );
  }

  const maxSessions = Math.max(...data.map((d) => d.sessions || 0), 1);

  return (
    <div className="h-52 w-full pt-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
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
            dy={6}
          />
          <YAxis
            stroke="#8E9BAE"
            fontSize={10}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip content={<HourlyTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Bar dataKey="sessions" radius={[4, 4, 0, 0]}>
            {data.map((entry) => {
              const isPeak = entry.sessions === maxSessions && entry.sessions > 0;
              return (
                <Cell
                  key={`hour-${entry.hour}`}
                  fill={isPeak ? "#FFB800" : "#00F6FF"}
                  fillOpacity={isPeak ? 0.95 : 0.6}
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
