// src/components/admin/TopPlayersLeaderboard.jsx
import { formatINR } from "../../utils/format";

export default function TopPlayersLeaderboard({ players }) {
  if (!players || players.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-white/[0.06] bg-[#070910] font-mono text-xs text-sub">
        No player activity recorded
      </div>
    );
  }

  return (
    <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
      {players.map((p, index) => (
        <div
          key={p.name}
          className="flex items-center justify-between px-3.5 py-2.5 transition-colors hover:bg-white/[0.02]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-md font-mono text-[11px] font-bold ${
                index === 0
                  ? "bg-amber-400/20 text-amber-300"
                  : index === 1
                  ? "bg-slate-300/15 text-slate-200"
                  : index === 2
                  ? "bg-amber-700/20 text-amber-500"
                  : "bg-white/[0.05] text-sub"
              }`}
            >
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-main">{p.name}</p>
              <p className="font-mono text-[10px] text-sub">
                {p.sessions} session{p.sessions > 1 ? "s" : ""} · {p.totalMins}m
              </p>
            </div>
          </div>
          <div className="shrink-0 font-mono text-xs font-bold tabular-nums text-emerald-400">
            {formatINR(p.spent)}
          </div>
        </div>
      ))}
    </div>
  );
}
