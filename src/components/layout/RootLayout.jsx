// src/components/layout/RootLayout.jsx
import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import Lenis from "lenis";
import ScrollToTop from "../common/ScrollToTop";

export default function RootLayout() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 0.6,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let frameId;
    function raf(time) {
      lenis.raf(time);
      frameId = requestAnimationFrame(raf);
    }
    frameId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frameId);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="relative min-h-dvh bg-app-bg font-body text-main selection:bg-primary-cyan/25 selection:text-primary-cyan">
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

      {/* Staff Workspace */}
      <div className="relative z-10 flex min-h-dvh flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
        <Navbar />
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
