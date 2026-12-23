// src/components/common/ErrorBoundary.jsx
import React, { useEffect } from "react";
import { WarningCircle, ArrowClockwise, House } from "@phosphor-icons/react";
import { serviceLogService } from "../../services/serviceLogService";
import { APP_VERSION_LABEL } from "../../config/releases";
import {
  isStaleChunkError,
  triggerChunkRecoveryReload,
} from "../../utils/chunkRecovery";

/**
 * Global window.onerror, unhandledrejection, and vite:preloadError listener that silently
 * recovers from stale-deploy chunks and forwards genuine uncaught errors to ServiceLog.
 */
export function GlobalErrorCatcher() {
  useEffect(() => {
    let lastErrorFingerprint = "";

    const handleVitePreloadError = (event) => {
      if (triggerChunkRecoveryReload()) {
        event?.preventDefault?.();
      }
    };

    const handleWindowError = (event) => {
      const msg = event?.message || "Uncaught window error";
      // Ignore benign ResizeObserver loop notifications
      if (/ResizeObserver loop/i.test(msg)) return;

      // Auto-recover silently from stale post-deploy JS chunk MIME/fetch errors
      if (isStaleChunkError(event?.error || msg)) {
        if (triggerChunkRecoveryReload()) return;
      }

      const fp = `${msg}:${event?.filename}:${event?.lineno}`;
      if (fp === lastErrorFingerprint) return;
      lastErrorFingerprint = fp;

      serviceLogService
        .reportClientError({
          errorName: event?.error?.name || "RuntimeError",
          message: msg,
          stack:
            event?.error?.stack ||
            `${event?.filename || ""}:${event?.lineno || 0}:${
              event?.colno || 0
            }`,
          route: window.location.pathname + window.location.search,
          userAgent: navigator.userAgent,
          appVersion: APP_VERSION_LABEL,
          source: "window_onerror",
        })
        .catch(() => {});
    };

    const handleUnhandledRejection = (event) => {
      const reason = event?.reason;
      // Ignore standard Axios 401/403/400 API responses that are already handled
      if (reason?.isAxiosError && reason?.response?.status < 500) return;

      const msg =
        reason?.message ||
        (typeof reason === "string" ? reason : "Unhandled Promise Rejection");

      if (isStaleChunkError(reason || msg)) {
        if (triggerChunkRecoveryReload()) return;
      }

      const fp = `rejection:${msg}`;
      if (fp === lastErrorFingerprint) return;
      lastErrorFingerprint = fp;

      serviceLogService
        .reportClientError({
          errorName: reason?.name || "UnhandledRejection",
          message: msg,
          stack: reason?.stack || undefined,
          route: window.location.pathname + window.location.search,
          userAgent: navigator.userAgent,
          appVersion: APP_VERSION_LABEL,
          source: "unhandledrejection",
        })
        .catch(() => {});
    };

    window.addEventListener("vite:preloadError", handleVitePreloadError);
    window.addEventListener("error", handleWindowError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      window.removeEventListener("vite:preloadError", handleVitePreloadError);
      window.removeEventListener("error", handleWindowError);
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection
      );
    };
  }, []);

  return null;
}

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, isUpdatingApp: false };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
      isUpdatingApp: isStaleChunkError(error),
    };
  }

  componentDidCatch(error, errorInfo) {
    // If a fresh deployment invalidated a lazy JS chunk, auto-refresh silently instead of logging a UI crash
    if (isStaleChunkError(error)) {
      if (triggerChunkRecoveryReload()) {
        return;
      }
    }

    serviceLogService
      .reportClientError({
        errorName: error?.name || "ReactRenderError",
        message: error?.message || "UI component failed to render",
        stack: error?.stack,
        componentStack: errorInfo?.componentStack,
        route: window.location.pathname + window.location.search,
        userAgent: navigator.userAgent,
        appVersion: APP_VERSION_LABEL,
        source: "react_error_boundary",
      })
      .catch(() => {});
  }

  render() {
    if (this.state.hasError) {
      if (this.state.isUpdatingApp) {
        return (
          <div className="flex min-h-dvh flex-col items-center justify-center bg-[#05070E] p-6 font-body text-main">
            <div className="w-full max-w-sm space-y-4 rounded-2xl border border-white/[0.1] bg-[#0b0e17] p-6 text-center shadow-2xl">
              <div className="mx-auto grid size-11 place-items-center rounded-2xl border border-primary-cyan/30 bg-primary-cyan/12 text-primary-cyan">
                <ArrowClockwise size={22} weight="bold" className="animate-spin" />
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-main">
                  Updating to the latest version
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-sub">
                  A new update for The Grid Console was just deployed. Tap below if the page doesn&apos;t refresh automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white text-xs font-bold text-[#05070E] transition-colors hover:bg-white/90"
              >
                <ArrowClockwise size={14} weight="bold" />
                Refresh App
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-[#05070E] p-6 font-body text-main">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-rose-500/30 bg-[#0b0e17] p-6 text-center shadow-2xl">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-rose-500/30 bg-rose-500/12 text-rose-400">
              <WarningCircle size={24} weight="fill" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-main">
                Something went wrong in this view
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-sub">
                The error has been automatically captured and sent to the
                Developer Console for inspection.
              </p>
            </div>
            {this.state.error?.message && (
              <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#070910] p-3 text-left font-mono text-[11px] text-rose-300">
                {this.state.error.message}
              </div>
            )}
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.href = "/";
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#070910] px-3.5 font-mono text-xs font-semibold text-main hover:border-white/[0.2]"
              >
                <House size={14} />
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 font-mono text-xs font-bold text-[#05070E] hover:bg-white/90"
              >
                <ArrowClockwise size={14} weight="bold" />
                <span>Reload View</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
