// src/components/admin/StaffPerformancePanel.jsx
import { formatINR } from "../../utils/format";

export default function StaffPerformancePanel({ staffAnalytics = [] }) {
  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5">
      <div className="flex items-center justify-between pb-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-main">
            Operator Collections
          </h2>
          <p className="text-xs text-sub">
            Cash &amp; UPI logged per staff member
          </p>
        </div>
        <span className="font-mono text-[11px] text-sub">
          {staffAnalytics.length} active
        </span>
      </div>

      {!staffAnalytics || staffAnalytics.length === 0 ? (
        <div className="my-auto flex h-44 items-center justify-center rounded-xl border border-white/[0.06] bg-[#070910] font-mono text-xs text-sub">
          No operator transactions in range
        </div>
      ) : (
        <>
          {/* Mobile iOS Grouped List View (< 640px) */}
          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910] sm:hidden">
            {staffAnalytics.map((staff, index) => {
              const hours = Math.round(((staff.totalMinutes || 0) / 60) * 10) / 10;
              const handle = staff.username ? `@${staff.username}` : null;
              return (
                <div key={staff.userId || staff.name || index} className="space-y-2 p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-white/[0.07] font-mono text-[10px] font-bold text-main">
                        {staff.photoUrl ? (
                          <img
                            src={staff.photoUrl}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : (
                          (staff.name || "S").charAt(0).toUpperCase()
                        )}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-main">
                          {handle || staff.name}
                          {handle && staff.name && (
                            <span className="ml-1 font-normal text-sub">
                              · {staff.name}
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-[10px] text-sub">
                          {staff.sessionsLogged} sessions · {hours}h
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-emerald-400">
                      {formatINR(staff.totalRevenue || 0)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-white/[0.06] rounded-lg bg-[#0b0e17] py-1.5 text-center font-mono text-[10px]">
                    <div>
                      <span className="text-sub">Cash </span>
                      <strong className="text-emerald-400">
                        {formatINR(staff.cashCollected || 0)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-sub">UPI </span>
                      <strong className="text-sky-400">
                        {formatINR(staff.upiCollected || 0)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-sub">Avg </span>
                      <strong className="text-main">
                        {formatINR(staff.avgPerSession || 0)}
                      </strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Vercel Hairline Table (>= 640px) */}
          <div className="hidden overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910] sm:block">
            <table className="w-full text-left text-xs text-sub">
              <thead className="border-b border-white/[0.06] font-mono text-[10px] uppercase tracking-wider text-sub">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">Operator</th>
                  <th className="px-3 py-2.5 font-medium">Sessions</th>
                  <th className="px-3 py-2.5 font-medium">Cash</th>
                  <th className="px-3 py-2.5 font-medium">UPI</th>
                  <th className="px-3 py-2.5 font-medium">Avg</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {staffAnalytics.map((staff, index) => {
                  const hours = Math.round(((staff.totalMinutes || 0) / 60) * 10) / 10;
                  const handle = staff.username ? `@${staff.username}` : null;
                  return (
                    <tr
                      key={staff.userId || staff.name || index}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-white/[0.07] font-mono text-[10px] font-bold text-main">
                            {staff.photoUrl ? (
                              <img
                                src={staff.photoUrl}
                                alt=""
                                className="size-full object-cover"
                              />
                            ) : (
                              (staff.name || "S").charAt(0).toUpperCase()
                            )}
                          </span>
                          <div>
                            <p className="font-mono text-xs font-semibold text-main">
                              {handle || staff.name}
                            </p>
                            <p className="font-mono text-[10px] text-sub">
                              {handle && staff.name ? `${staff.name} · ` : ""}
                              {hours}h logged
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold tabular-nums text-main">
                        {staff.sessionsLogged}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-emerald-400">
                        {formatINR(staff.cashCollected || 0)}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-sky-400">
                        {formatINR(staff.upiCollected || 0)}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-sub">
                        {formatINR(staff.avgPerSession || 0)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-bold tabular-nums text-main">
                        {formatINR(staff.totalRevenue || 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
