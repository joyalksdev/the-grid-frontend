// src/components/layout/Footer.jsx
import React from "react";
import { useAuth } from "../../context/AuthContext";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { user } = useAuth();
  const isAdmin = ["admin", "owner"].includes(user?.role);

  return (
    <footer className="mt-auto w-full border-t border-border-divider/70 bg-app-bg/80">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 text-xs text-sub sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 select-none">
          <span translate="no" className="font-semibold text-main">
            The Grid
          </span>
          <span aria-hidden="true" className="text-border-divider">
            ·
          </span>
          <span className="font-mono text-[11px]">&copy; {currentYear}</span>
        </div>

        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-sub">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-available" />
            System Online
          </span>
          <span aria-hidden="true" className="hidden text-border-divider sm:inline">
            ·
          </span>
          <span className="hidden font-mono text-[11px] uppercase tracking-wider text-sub sm:inline">
            {isAdmin ? "Admin Workspace" : "Operator Workspace"}
          </span>
        </div>
      </div>
    </footer>
  );
}
