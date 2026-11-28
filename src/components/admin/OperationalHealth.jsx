// src/components/admin/OperationalHealth.jsx
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "@phosphor-icons/react";
import { formatINR } from "../../utils/format";

export default function OperationalHealth({ hardwareStats, taskStats }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Hardware Health Metrics */}
      <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:col-span-6">
        <div className="flex items-center justify-between pb-3">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-main">
              Hardware &amp; Devices
            </h2>
            <p className="text-xs text-sub">
              {hardwareStats.activeDevices} active assets on floor
            </p>
          </div>
          <Link
            to="/hardware"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-sub transition-colors hover:text-main"
          >
            <span>Manage</span>
            <ArrowUpRight size={12} />
          </Link>
        </div>

        <div className="grid grid-cols-2 divide-x divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
          <div className="p-3.5">
            <span className="font-mono text-[10px] text-sub">Repair Costs</span>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-rose-400">
              {formatINR(hardwareStats.totalRepairExpenses)}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-sub">
              Service expenses
            </p>
          </div>

          <div className="p-3.5">
            <span className="font-mono text-[10px] text-sub">In Maintenance</span>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-400">
              {hardwareStats.maintenanceDevices}
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-sub">
              {hardwareStats.totalIssuesReported} issues logged
            </p>
          </div>
        </div>
      </div>

      {/* Staff Task Completion */}
      <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:col-span-6">
        <div className="flex items-center justify-between pb-3">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-main">
              Checklist Compliance
            </h2>
            <p className="text-xs text-sub">
              Daily &amp; scheduled staff task completion
            </p>
          </div>
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-sub transition-colors hover:text-main"
          >
            <span>Tasks</span>
            <ArrowUpRight size={12} />
          </Link>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#070910] p-3.5">
          <div className="flex items-baseline justify-between font-mono">
            <span className="text-lg font-bold tabular-nums text-emerald-400">
              {taskStats.completionRatePct}%
            </span>
            <span className="text-[11px] text-sub">
              <strong className="text-main">{taskStats.completed}</strong> done ·{" "}
              <strong className="text-main">{taskStats.pending}</strong> pending
            </span>
          </div>

          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${taskStats.completionRatePct}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="h-full rounded-full bg-emerald-400"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
