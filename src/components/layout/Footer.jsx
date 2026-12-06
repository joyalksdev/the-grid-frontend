// src/components/layout/Footer.jsx
import { GitCommit } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext";
import { APP_VERSION_LABEL, openWhatsNewModal } from "../../config/releases";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { user } = useAuth();
  const isAdmin = ["admin", "owner"].includes(user?.role);

  return (
    <footer className="mt-auto w-full border-t border-white/[0.06] bg-app-bg/85">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 text-xs text-sub sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 select-none">
          <span translate="no" className="font-heading text-xs font-bold tracking-tight text-main">
            The Grid
          </span>
          <span aria-hidden="true" className="text-white/15">
            /
          </span>
          <span className="font-mono text-[11px] tabular-nums text-sub/80">
            &copy; {currentYear}
          </span>
          <button
            type="button"
            onClick={openWhatsNewModal}
            title="View release notes"
            className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/[0.08] bg-[#0b0e17] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-sub transition-colors hover:border-primary-cyan/35 hover:text-primary-cyan active:scale-[0.98]"
          >
            <GitCommit size={12} weight="bold" aria-hidden="true" />
            {APP_VERSION_LABEL}
          </button>
        </div>

        <div className="flex items-center gap-3.5">
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-sub">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-available" />
            Operational
          </span>
          <span aria-hidden="true" className="hidden text-white/15 sm:inline">
            /
          </span>
          <span className="hidden font-mono text-[10px] uppercase tracking-wider text-sub/75 sm:inline">
            {isAdmin ? "Admin Console" : "Operator Console"}
          </span>
        </div>
      </div>
    </footer>
  );
}
