// src/components/common/ErrorBoundary.jsx
import React, { useEffect } from "react";
import { WarningCircle, ArrowClockwise, House } from "@phosphor-icons/react";
import { serviceLogService } from "../../services/serviceLogService";
import { APP_VERSION_LABEL } from "../../config/releases";

/**
 * Global window.onerror and unhandledrejection listener that silently forwards
 * uncaught client exceptions to the backend ServiceLog Error Catcher.
 */
export function GlobalErrorCatcher() {
  useEffect(() => {
    let lastErrorFingerprint = "";

    const handleWindowError = (event) => {
      const msg = event?.message || "Uncaught window error";
      // Ignore benign ResizeObserver loop notifications
      if (/ResizeObserver loop/i.test(msg)) return;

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

    window.addEventListener("error", handleWindowError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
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
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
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
