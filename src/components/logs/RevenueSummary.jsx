// src/components/logs/RevenueSummary.jsx
import React, { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CurrencyInr,
  QrCode,
  ChartBar,
  ShareNetwork,
  Copy,
  WhatsappLogo,
  LinkSimple,
} from "@phosphor-icons/react";
import { formatINR } from "../../utils/format";
import { notify } from "../../utils/toastController";
import Sheet from "../ui/Sheet";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

function StatPill({ icon: Icon, tone, label, value }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border-divider bg-card-panel px-3 py-2">
      <span className={`grid size-7 shrink-0 place-items-center rounded-lg bg-app-bg ${tone}`}>
        <Icon size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="font-mono text-[9px] uppercase tracking-wider text-sub">{label}</p>
        <p className="font-mono text-xs font-bold tabular-nums text-main">{value}</p>
      </div>
    </div>
  );
}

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
          <label htmlFor={inputId} className="mb-1.5 block text-xs font-medium text-main">
            Report Link
          </label>
          <div className="flex h-10 items-center gap-2 rounded-lg border border-border-divider bg-app-bg px-3">
            <LinkSimple size={15} aria-hidden="true" className="shrink-0 text-sub" />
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
            className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-divider text-xs font-semibold text-main transition-colors duration-150 hover:border-sub motion-reduce:transition-none touch-manipulation ${FOCUS}`}
          >
            <Copy size={15} aria-hidden="true" />
            Copy Link
          </button>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-available text-xs font-bold text-app-bg transition-colors duration-150 hover:bg-available/90 motion-reduce:transition-none touch-manipulation ${FOCUS}`}
          >
            <WhatsappLogo size={15} weight="fill" aria-hidden="true" />
            WhatsApp
          </a>
        </div>
      </div>
    </Sheet>
  );
}

export default function RevenueSummary({ logs = [], isOwner = false, dayClosed = true }) {
  const navigate = useNavigate();
  const [shareOpen, setShareOpen] = useState(false);

  const totalCash = logs.reduce((sum, l) => {
    const p = String(l.payment).toLowerCase();
    if (p === "cash") {
      return sum + (Number(l.cost) || 0);
    }
    if (p === "split" && l.splitDetails) {
      return sum + (Number(l.splitDetails.cashAmount) || 0);
    }
    return sum;
  }, 0);

  const totalGPay = logs.reduce((sum, l) => {
    const p = String(l.payment).toLowerCase();
    if (p.includes("upi") || p.includes("gpay")) {
      return sum + (Number(l.cost) || 0);
    }
    if (p === "split" && l.splitDetails) {
      return sum + (Number(l.splitDetails.upiAmount) || 0);
    }
    return sum;
  }, 0);

  const totalRevenue = logs.reduce((sum, l) => sum + (Number(l.cost) || 0), 0);
  const shareLink = `${window.location.origin}/logs/revenue`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatPill icon={CurrencyInr} tone="text-available" label="Cash" value={formatINR(totalCash)} />
      <StatPill icon={QrCode} tone="text-primary-cyan" label="UPI / GPay" value={formatINR(totalGPay)} />
      <StatPill icon={CurrencyInr} tone="text-main" label="Total" value={formatINR(totalRevenue)} />

      <div className="ml-auto">
        {isOwner ? (
          <button
            type="button"
            onClick={() => navigate("/logs/revenue")}
            disabled={!dayClosed}
            title={!dayClosed ? "Available after closing today's accounts" : undefined}
            className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary-cyan px-3.5 text-xs font-bold text-app-bg transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
          >
            <ChartBar size={15} weight="bold" aria-hidden="true" />
            Daily Report
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            disabled={!dayClosed}
            title={!dayClosed ? "Available after closing today's accounts" : undefined}
            className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-divider bg-card-panel px-3.5 text-xs font-semibold text-main transition-colors hover:border-sub disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
          >
            <ShareNetwork size={15} aria-hidden="true" />
            Share Summary
          </button>
        )}
      </div>

      <ShareRevenueSheet isOpen={shareOpen} onClose={() => setShareOpen(false)} link={shareLink} />
    </div>
  );
}
