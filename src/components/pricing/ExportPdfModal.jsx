// src/components/pricing/ExportPdfModal.jsx - Clean Share or Download modal for Customer Rate Card PDF
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  CircleNotch,
  DownloadSimple,
  FilePdf,
  Printer,
  ShareNetwork,
} from "@phosphor-icons/react";
import Sheet, { FOCUS } from "../ui/Sheet";
import { useBranding } from "../../context/BrandingContext";
import { usePricing } from "../../context/PricingContext";
import { exportRatesAsPdf } from "../../utils/exportPricingPdf";
import { notify } from "../../utils/toastController";

export default function ExportPdfModal({
  isOpen,
  onClose,
  modeKeys = [],
  getTiers,
}) {
  const navigate = useNavigate();
  const { appName, logoUrl } = useBranding();
  const { getActiveOffers, calculateSessionPricing } = usePricing();
  const [busyAction, setBusyAction] = useState(null); // "download" | "share" | null

  const handleAction = async (action) => {
    if (busyAction) return;
    setBusyAction(action);
    try {
      const result = await exportRatesAsPdf({
        modeKeys,
        getTiers,
        activeOffers: getActiveOffers(),
        calculateSessionPricing,
        appName,
        logoUrl,
        action,
      });

      if (result === "downloaded") {
        notify.success("Rate card PDF downloaded");
        onClose();
      } else if (result === "shared") {
        notify.success("Rate card PDF shared");
        onClose();
      } else if (result === "shared_fallback_downloaded") {
        notify.success("Direct file sharing unsupported here. PDF downloaded instead.");
        onClose();
      }
    } catch {
      notify.error("Failed to generate PDF");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Export Rate Card PDF"
      description="Share with customers or download to your device"
    >
      <div className="space-y-4">
        {/* Document Summary Card */}
        <div className="flex items-center gap-3.5 rounded-xl border border-white/[0.08] bg-[#070910] p-3.5">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary-cyan/25 bg-primary-cyan/10 text-primary-cyan">
            <FilePdf size={22} weight="duotone" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-main">
              {appName || "THE GRID"} | Official Rate Card
            </p>
            <p className="mt-0.5 truncate font-mono text-[11px] text-sub">
              A4 PDF · {modeKeys.length} console modes · Standard &amp; Extensions
            </p>
          </div>
        </div>

        {/* Share or Download Actions */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => handleAction("share")}
            className={`group flex cursor-pointer flex-col items-start gap-2 rounded-2xl border border-primary-cyan/35 bg-primary-cyan/[0.08] p-4 text-left transition-all hover:border-primary-cyan/60 hover:bg-primary-cyan/[0.13] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="grid size-9 place-items-center rounded-xl border border-primary-cyan/30 bg-primary-cyan/15 text-primary-cyan">
                {busyAction === "share" ? (
                  <CircleNotch size={18} className="animate-spin" />
                ) : (
                  <ShareNetwork size={18} weight="duotone" />
                )}
              </span>
              <span className="rounded-md bg-primary-cyan/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-primary-cyan">
                WhatsApp / App
              </span>
            </div>
            <div>
              <p className="text-sm font-bold text-main">
                {busyAction === "share" ? "Preparing..." : "Share PDF"}
              </p>
              <p className="mt-0.5 text-[11px] text-sub">
                Send directly via WhatsApp or native share sheet
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => handleAction("download")}
            className={`group flex cursor-pointer flex-col items-start gap-2 rounded-2xl border border-white/[0.1] bg-[#070910] p-4 text-left transition-all hover:border-white/[0.22] hover:bg-white/[0.04] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="grid size-9 place-items-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-main">
                {busyAction === "download" ? (
                  <CircleNotch size={18} className="animate-spin text-primary-cyan" />
                ) : (
                  <DownloadSimple size={18} weight="duotone" />
                )}
              </span>
              <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-sub">
                .PDF File
              </span>
            </div>
            <div>
              <p className="text-sm font-bold text-main">
                {busyAction === "download" ? "Saving..." : "Download PDF"}
              </p>
              <p className="mt-0.5 text-[11px] text-sub">
                Save a copy straight to your phone or computer
              </p>
            </div>
          </button>
        </div>

        {/* Open Interactive A4 Poster Preview & Vector Print Page */}
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate("/pricing/poster");
          }}
          className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 py-2.5 text-left transition-colors hover:border-primary-cyan/40 hover:bg-white/[0.03] active:scale-[0.99] ${FOCUS}`}
        >
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg border border-white/[0.08] bg-[#0b0e17] text-primary-cyan">
              <Printer size={15} weight="duotone" />
            </span>
            <div>
              <p className="text-xs font-semibold text-main">
                Preview &amp; Print A4 Poster
              </p>
              <p className="text-[10px] text-sub">
                View full designer poster layout &amp; print or save vector PDF
              </p>
            </div>
          </div>
          <ArrowUpRight size={15} className="text-sub" />
        </button>
      </div>
    </Sheet>
  );
}
