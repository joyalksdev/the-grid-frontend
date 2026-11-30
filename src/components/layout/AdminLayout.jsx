// src/components/layout/AdminLayout.jsx
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import ScrollToTop from "../common/ScrollToTop";

export default function AdminLayout() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-app-bg font-body text-main selection:bg-primary-cyan/25 selection:text-primary-cyan lg:flex-row">
      {/* Subtle Ambient Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(to_right,#1C243633_1px,transparent_1px),linear-gradient(to_bottom,#1C243633_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_70%_50%_at_50%_0%,#000_60%,transparent_100%)]"
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] rounded-lg bg-primary-cyan px-4 py-2 text-xs font-bold text-app-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-main"
      >
        Skip to content
      </a>

      {/* Navigation Shell (Desktop Sidebar + Mobile Header & Bottom Bar) */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="relative z-10 flex min-h-dvh min-w-0 flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7"
        >
          <Outlet />
        </main>
        <Footer />
      </div>

      <ScrollToTop />
    </div>
  );
}
