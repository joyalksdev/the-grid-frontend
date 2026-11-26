// src/components/common/ScrollToTop.jsx
import React, { useState, useEffect } from "react";
import { CaretUp } from "@phosphor-icons/react";

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 360);
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Scroll to top"
      className="fixed bottom-20 right-4 z-30 grid size-9 cursor-pointer place-items-center rounded-lg border border-border-divider bg-card-panel/95 text-sub shadow-lg shadow-black/50 backdrop-blur-md transition-all duration-150 hover:border-primary-cyan/40 hover:text-primary-cyan active:scale-95 lg:bottom-6 lg:right-6"
    >
      <CaretUp size={16} weight="bold" />
    </button>
  );
}
