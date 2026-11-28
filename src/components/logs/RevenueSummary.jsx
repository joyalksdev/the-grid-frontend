// src/components/logs/RevenueSummary.jsx
import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShareNetwork,
  Copy,
  WhatsappLogo,
  LinkSimple,
  ArrowUpRight,
} from "@phosphor-icons/react";
import { formatINR } from "../../utils/format";
import { notify } from "../../utils/toastController";
import Sheet from "../ui/Sheet";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

function ShareRevenueSheet({ isOpen, onClose, link }) {
  const inputId = useId();

  const copy = () => {
    navigator.clipboard.writeText(link);
    notify.success("Link copied");
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `Today's revenue summary for The Grid: ${link}`
  )}`;

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Share Daily Revenue"
      description="Share today's summary link with the owner."
    >
      <div className="space-y-4">
        <div>
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Report Link
          </label>
          <div className="flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#070910] px-3">
            <LinkSimple
              size={15}
              aria-hidden="true"
              className="shrink-0 text-sub"
            />
            <input
              id={inputId}
              readOnly
              value={link}
              onFocus={(e) => e.target.select()}
              className="w-full truncate bg-transparent font-mono text-xs text-main focus:outline-none"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={copy}
            className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b0e17] text-xs font-semibold text-main transition-colors hover:border-white/[0.16] touch-manipulation ${FOCUS}`}
          >
            <Copy size={15} aria-hidden="true" />
            Copy Link
          </button>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-available text-xs font-bold text-app-bg transition-colors hover:bg-available/90 touch-manipulation ${FOCUS}`}
          >
            <WhatsappLogo size={15} weight="fill" aria-hidden="true" />
            WhatsApp
          </a>
        </div>
      </div>
    </Sheet>
  );
}

export default function RevenueSummary({
  logs = [],
  isOwner = false,
  dayClosed = true,
}) {
  const navigate = useNavigate();
  const [shareOpen, setShareOpen] = useState(false);

  const totalCash = logs.reduce((sum, l) => {
    const p = String(l.payment).toLowerCase();
    if (p === "cash") return sum + (Number(l.cost) || 0);
    if (p === "split" && l.splitDetails)
      return sum + (Number(l.splitDetails.cashAmount) || 0);
    return sum;
  }, 0);

  const totalGPay = logs.reduce((sum, l) => {
    const p = String(l.payment).toLowerCase();
    if (p.includes("upi") || p.includes("gpay"))
      return sum + (Number(l.cost) || 0);
    if (p === "split" && l.splitDetails)
      return sum + (Number(l.splitDetails.upiAmount) || 0);
    return sum;
  }, 0);

  const totalRevenue = logs.reduce((sum, l) => sum + (Number(l.cost) || 0), 0);
  const shareLink = `${window.location.origin}/logs/revenue`;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {/* Vercel Hairline Summary Pill */}
      <div className="flex items-center divide-x divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b0e17] font-mono text-xs shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <div className="px-3 py-1.5">
          <span className="text-[10px] text-sub">Cash </span>
          <strong className="tabular-nums text-emerald-400">
            {formatINR(totalCash)}
          </strong>
        </div>
        <div className="px-3 py-1.5">
          <span className="text-[10px] text-sub">UPI </span>
          <strong className="tabular-nums text-sky-400">
            {formatINR(totalGPay)}
          </strong>
        </div>
        <div className="px-3 py-1.5">
          <span className="text-[10px] text-sub">Total </span>
          <strong className="tabular-nums text-main">
            {formatINR(totalRevenue)}
          </strong>
        </div>
      </div>

      {isOwner ? (
        <button
          type="button"
          onClick={() => navigate("/logs/revenue")}
          disabled={!dayClosed}
          className={`inline-flex h-8.5 cursor-pointer items-center gap-1 rounded-xl bg-white px-3 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
        >
          <span>Daily Report</span>
          <ArrowUpRight size={13} weight="bold" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          disabled={!dayClosed}
          className={`inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 font-mono text-xs font-semibold text-main transition-colors hover:border-white/[0.16] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
        >
          <ShareNetwork size={14} aria-hidden="true" />
          <span>Share</span>
        </button>
      )}

      <ShareRevenueSheet
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        link={shareLink}
      />
    </div>
  );
}
