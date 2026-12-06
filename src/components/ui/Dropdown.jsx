// src/components/ui/Dropdown.jsx
import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export default function Dropdown({
  trigger,
  items,
  align = "right",
  className = "inline-block",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [coords, setCoords] = useState({ top: 0, left: 0, ready: false });

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const dropdownWidth = 224; // w-56
    const padding = 12;

    let left = align === "right" ? rect.right - dropdownWidth : rect.left;
    if (left + dropdownWidth > window.innerWidth - padding) {
      left = window.innerWidth - dropdownWidth - padding;
    }
    if (left < padding) left = padding;

    const estimatedHeight = Math.min(items.length * 40 + 20, 320);
    let top = rect.bottom + 8;
    if (top + estimatedHeight > window.innerHeight - padding) {
      top = Math.max(padding, rect.top - estimatedHeight - 8);
    }

    setCoords({ top, left, ready: true });
  }, [align, items.length]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event) {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(event.target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <div
        ref={triggerRef}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`cursor-pointer select-none ${className}`}
      >
        {trigger}
      </div>

      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              ref={dropdownRef}
              role="menu"
              data-lenis-prevent
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: -4 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, y: -4 }
              }
              transition={
                reduceMotion
                  ? { duration: 0.08 }
                  : { type: "spring", damping: 30, stiffness: 440 }
              }
              style={{
                position: "fixed",
                top: `${coords.top}px`,
                left: `${coords.left}px`,
                visibility: coords.ready ? "visible" : "hidden",
                transformOrigin: align === "right" ? "top right" : "top left",
              }}
              className="z-[1050] max-h-80 w-56 overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#0b0e17]/95 p-1.5 font-body shadow-[0_20px_50px_rgba(0,0,0,0.82),inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl focus:outline-none"
            >
              {items.map((item, index) => {
                if (item.type === "divider") {
                  return (
                    <div
                      key={index}
                      className="my-1.5 h-px bg-white/[0.07] mx-2"
                    />
                  );
                }

                return (
                  <button
                    key={index}
                    type="button"
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      item.onClick?.();
                      setIsOpen(false);
                    }}
                    className={`group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors duration-150 active:scale-[0.98] ${
                      item.danger
                        ? "text-occupied hover:bg-occupied/12"
                        : "text-main/90 hover:bg-white/[0.06] hover:text-main"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      {item.icon && (
                        <span
                          className={`shrink-0 text-base transition-colors ${
                            item.danger
                              ? "text-occupied/90"
                              : "text-sub group-hover:text-primary-cyan"
                          }`}
                        >
                          {item.icon}
                        </span>
                      )}
                      <span className="truncate">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
