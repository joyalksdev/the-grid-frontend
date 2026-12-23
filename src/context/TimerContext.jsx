// @refresh reload
// src/context/TimerContext.jsx - Live gaming station state, Socket sync, 15s self-heal poll, and 5m/0m alerts
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { notify } from "../utils/toastController";
import { screenService } from "../services/screenService";
import { ensureSocketConnected } from "../services/socket";
import { useSocket } from "./SocketContext";
import { sendBrowserNotification } from "../utils/browserNotifications";

const TimerContext = createContext();

function isSameScreen(a, b) {
  if (!a || !b) return false;
  if (
    a.screenId !== undefined &&
    b.screenId !== undefined &&
    String(a.screenId) === String(b.screenId)
  ) {
    return true;
  }
  const aId = a._id ?? a.id;
  const bId = b._id ?? b.id;
  return Boolean(aId && bId && String(aId) === String(bId));
}

export function TimerProvider({ children }) {
  const [screens, setScreens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => Date.now());
  const alertedSessions = useRef(new Set());
  const warningAlertedSessions = useRef(new Set());
  const recentlyCancelledIds = useRef(new Set());

  const socketContext = useSocket();
  const socket = socketContext?.socket;

  const fetchScreens = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      }
      ensureSocketConnected();
      const response = await screenService.getAllScreens();

      const screensData = Array.isArray(response)
        ? response
        : response?.screens || response?.data || [];

      setScreens(screensData);
      setLastSyncedAt(Date.now());
      return screensData;
    } catch (err) {
      console.error("Error fetching screens:", err);
      if (!silent) {
        setScreens([]);
        notify.error(
          err.response?.data?.error ||
            err.message ||
            "Failed to fetch station statuses"
        );
      }
      return null;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    let active = true;
    screenService
      .getAllScreens()
      .then((response) => {
        if (!active) return;
        const screensData = Array.isArray(response)
          ? response
          : response?.screens || response?.data || [];
        setScreens(screensData);
        setLastSyncedAt(Date.now());
      })
      .catch((err) => {
        if (!active) return;
        console.error("Error fetching screens:", err);
        setScreens([]);
        notify.error(
          err.response?.data?.error ||
            err.message ||
            "Failed to fetch station statuses"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Mobile PWA & Multi-Device Resilience:
  // Re-sync screens automatically when socket reconnects, app returns from background (iOS/Android),
  // window regains focus, network comes back online, and every 15s while visible.
  useEffect(() => {
    const syncSilently = () => {
      ensureSocketConnected();
      screenService
        .getAllScreens()
        .then((response) => {
          const screensData = Array.isArray(response)
            ? response
            : response?.screens || response?.data || [];
          setScreens(screensData);
          setLastSyncedAt(Date.now());
        })
        .catch(() => {});
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncSilently();
      }
    };

    const handleFocus = () => syncSilently();
    const handleOnline = () => syncSilently();
    const handlePageShow = () => syncSilently();
    const handleCustomAppRefresh = () => {
      fetchScreens(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("online", handleOnline);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("grid:refresh-app", handleCustomAppRefresh);

    // 15-second heartbeat poll while app is visible so missed socket packets on mobile networks self-heal
    const pollInterval = setInterval(() => {
      if (document.visibilityState === "visible") {
        syncSilently();
      }
    }, 15000);

    return () => {
      clearInterval(pollInterval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("grid:refresh-app", handleCustomAppRefresh);
    };
  }, [fetchScreens]);

  // Real-time WebSocket event handling & notifications
  useEffect(() => {
    if (!socket) return;

    const handleSocketConnect = () => {
      // Whenever socket connects or reconnects after iOS/Android sleep, immediately pull latest screens
      screenService
        .getAllScreens()
        .then((response) => {
          const screensData = Array.isArray(response)
            ? response
            : response?.screens || response?.data || [];
          setScreens(screensData);
          setLastSyncedAt(Date.now());
        })
        .catch(() => {});
    };

    const handleSessionTransferred = (payload) => {
      if (!payload) return;
      const fromKey = String(payload.fromScreenId ?? "");
      const toKey = String(payload.toScreenId ?? "");
      if (fromKey) {
        recentlyCancelledIds.current.add(fromKey);
        setTimeout(() => recentlyCancelledIds.current.delete(fromKey), 4000);
      }
      if (toKey) {
        recentlyCancelledIds.current.add(toKey);
        setTimeout(() => recentlyCancelledIds.current.delete(toKey), 4000);
      }
      notify.success(
        `Transferred ${payload.player || "session"}: ${payload.fromName || "Screen"} → ${payload.toName || "Screen"}`
      );
    };

    const handleSessionCancelled = (payload) => {
      if (!payload) return;
      const key = String(payload.screenId ?? "");
      if (key) {
        recentlyCancelledIds.current.add(key);
        setTimeout(() => {
          recentlyCancelledIds.current.delete(key);
        }, 4000);
      }
      const name = payload.name || "Station";
      const player = payload.player || "Session";
      notify.success(`Cancelled ${player}'s session on ${name}`);
    };

    const handleScreenUpdated = (updatedScreen) => {
      if (!updatedScreen) return;
      setLastSyncedAt(Date.now());

      setScreens((prevScreens) => {
        const oldScreen = prevScreens.find((s) =>
          isSameScreen(s, updatedScreen)
        );

        if (oldScreen) {
          const name = updatedScreen.name || oldScreen.name || "Station";
          const screenKey = String(updatedScreen.screenId ?? oldScreen.screenId ?? "");

          // 1. Session Started (OS push is dispatched by backend Web Push when app is backgrounded)
          if (
            oldScreen.status !== "occupied" &&
            updatedScreen.status === "occupied"
          ) {
            if (!recentlyCancelledIds.current.has(screenKey)) {
              const player = updatedScreen.activeSession?.player || "Guest";
              notify.success(`Session started for ${player} on ${name}`);
            }
          }
          // 2. Session Checked Out / Ended (skip checkout toast if it was just cancelled)
          else if (
            oldScreen.status === "occupied" &&
            updatedScreen.status !== "occupied"
          ) {
            if (!recentlyCancelledIds.current.has(screenKey)) {
              notify.checkout(
                `${name} Checkout`,
                "Station has been checked out."
              );
            }
          }
          // 3. Session Extended
          else if (
            oldScreen.status === "occupied" &&
            updatedScreen.status === "occupied" &&
            oldScreen.activeSession?.endTime &&
            updatedScreen.activeSession?.endTime &&
            new Date(updatedScreen.activeSession.endTime) >
              new Date(oldScreen.activeSession.endTime)
          ) {
            const oldEnd = new Date(
              oldScreen.activeSession.endTime
            ).getTime();
            const newEnd = new Date(
              updatedScreen.activeSession.endTime
            ).getTime();
            const addedMins = Math.round((newEnd - oldEnd) / 60000);
            notify.success(`+${addedMins} Mins added to ${name}`);
          }
          // 4. Early Payment Recorded or Updated
          else if (
            oldScreen.status === "occupied" &&
            updatedScreen.status === "occupied" &&
            updatedScreen.activeSession?.isPrepaid &&
            (!oldScreen.activeSession?.isPrepaid ||
              oldScreen.activeSession?.paidAmount !== updatedScreen.activeSession?.paidAmount ||
              oldScreen.activeSession?.paymentType !== updatedScreen.activeSession?.paymentType)
          ) {
            const paid = updatedScreen.activeSession?.paidAmount ?? 0;
            const method = updatedScreen.activeSession?.paymentType || "Cash";
            notify.success(`Payment received (₹${paid} · ${method}) for ${name}`);
          }
        }

        return prevScreens.map((screen) =>
          isSameScreen(screen, updatedScreen) ? updatedScreen : screen
        );
      });
    };

    const handleScreensUpdated = (updatedScreens) => {
      if (Array.isArray(updatedScreens)) {
        setScreens(updatedScreens);
        setLastSyncedAt(Date.now());
      }
    };

    socket.on("connect", handleSocketConnect);
    socket.on("screen_session_cancelled", handleSessionCancelled);
    socket.on("screen_session_transferred", handleSessionTransferred);
    socket.on("screen_updated", handleScreenUpdated);
    socket.on("screens_updated", handleScreensUpdated);

    return () => {
      socket.off("connect", handleSocketConnect);
      socket.off("screen_session_cancelled", handleSessionCancelled);
      socket.off("screen_session_transferred", handleSessionTransferred);
      socket.off("screen_updated", handleScreenUpdated);
      socket.off("screens_updated", handleScreensUpdated);
    };
  }, [socket]);

  // Local 1s timer loop for 5-minute ending warnings and completion alerts
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const nowMs = now.getTime();
      const FIVE_MINS_MS = 5 * 60 * 1000;

      screens.forEach((screen) => {
        if (screen.status === "occupied" && screen.activeSession?.endTime) {
          const endTime = new Date(screen.activeSession.endTime);
          const endMs = endTime.getTime();
          const remainingMs = endMs - nowMs;
          const player = screen.activeSession?.player || "Player";
          const sessionKey = `${screen.screenId || screen._id}-${screen.activeSession.endTime}`;

          // 5-Minute Ending Soon Warning
          if (
            remainingMs > 0 &&
            remainingMs <= FIVE_MINS_MS &&
            !warningAlertedSessions.current.has(sessionKey)
          ) {
            warningAlertedSessions.current.add(sessionKey);
            if (document.visibilityState === "visible") {
              sendBrowserNotification(`Ending Soon · ${screen.name}`, {
                body: `${player}'s session on ${screen.name} has 5 minutes remaining.`,
                tag: `session-warn-${sessionKey}`,
                url: "/screens",
              });
            }
          }

          // Time Up Alert
          if (endMs <= nowMs && !alertedSessions.current.has(sessionKey)) {
            alertedSessions.current.add(sessionKey);
            notify.timeUp(screen.name, "Ready for checkout.");
            if (document.visibilityState === "visible") {
              sendBrowserNotification(`Time Up · ${screen.name}`, {
                body: `${player}'s session on ${screen.name} has ended and is ready for checkout.`,
                tag: `session-timeup-${sessionKey}`,
                url: "/screens",
              });
            }
          }
        }
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [screens]);

  const startSession = async (sessionData) => {
    try {
      const res = await screenService.startSession(
        sessionData.screenId,
        sessionData
      );
      if (res?.screen) {
        setScreens((prev) =>
          prev.map((s) => (isSameScreen(s, res.screen) ? res.screen : s))
        );
        return res.screen;
      }
      await fetchScreens(true);
      return null;
    } catch (err) {
      await fetchScreens(true);
      notify.error(
        err.response?.data?.error || err.message || "Could not start session"
      );
      throw err;
    }
  };

  const recordEarlyPayment = async ({
    screenId,
    finalCost,
    discountAmount,
    paymentType,
    splitDetails,
  }) => {
    try {
      const res = await screenService.recordEarlyPayment(screenId, {
        finalCost,
        discountAmount,
        paymentType,
        splitDetails,
      });
      if (res?.screen) {
        setScreens((prev) =>
          prev.map((s) => (isSameScreen(s, res.screen) ? res.screen : s))
        );
        return res.screen;
      }
      await fetchScreens(true);
      return null;
    } catch (err) {
      await fetchScreens(true);
      notify.error(
        err.response?.data?.error ||
          err.message ||
          "Could not record early payment"
      );
      throw err;
    }
  };

  const cancelSession = async (screenId, reason = "Started by mistake") => {
    const key = String(screenId ?? "");
    if (key) {
      recentlyCancelledIds.current.add(key);
      setTimeout(() => {
        recentlyCancelledIds.current.delete(key);
      }, 4000);
    }
    try {
      const res = await screenService.cancelSession(screenId, { reason });
      if (res?.screen) {
        setScreens((prev) =>
          prev.map((s) => (isSameScreen(s, res.screen) ? res.screen : s))
        );
        return res.screen;
      }
      await fetchScreens(true);
      return null;
    } catch (err) {
      await fetchScreens(true);
      const errMsg = err.response?.data?.error || err.message || "";
      if (/no active session/i.test(errMsg)) {
        notify.success("Station is already available - synced live status");
        return null;
      }
      notify.error(errMsg || "Could not cancel session");
      throw err;
    }
  };

  const extendSession = async (screenId, additionalMinutes = 30) => {
    try {
      const res = await screenService.extendSession(screenId, {
        additionalMinutes,
      });
      if (res?.screen) {
        setScreens((prev) =>
          prev.map((s) => (isSameScreen(s, res.screen) ? res.screen : s))
        );
      } else {
        await fetchScreens(true);
      }
    } catch (err) {
      await fetchScreens(true);
      notify.error(
        err.response?.data?.error || err.message || "Could not extend session"
      );
      throw err;
    }
  };

  const transferSession = async (sourceScreenId, targetScreenId) => {
    try {
      const res = await screenService.transferSession(sourceScreenId, targetScreenId);
      if (res?.sourceScreen && res?.targetScreen) {
        setScreens((prev) =>
          prev.map((s) => {
            if (isSameScreen(s, res.sourceScreen)) return res.sourceScreen;
            if (isSameScreen(s, res.targetScreen)) return res.targetScreen;
            return s;
          })
        );
      } else {
        await fetchScreens(true);
      }
      return res;
    } catch (err) {
      await fetchScreens(true);
      notify.error(
        err.response?.data?.error || err.message || "Could not transfer session"
      );
      throw err;
    }
  };

  const checkoutSession = async ({
    screenId,
    finalCost,
    paymentType,
    splitDetails,
  }) => {
    try {
      const res = await screenService.checkoutSession(screenId, {
        finalCost,
        paymentType,
        splitDetails,
      });
      if (res?.screen) {
        setScreens((prev) =>
          prev.map((s) => (isSameScreen(s, res.screen) ? res.screen : s))
        );
      } else {
        await fetchScreens(true);
      }
    } catch (err) {
      const errMsg = err.response?.data?.error || err.message || "";
      // Always resync live screens immediately if another device already checked out this station
      await fetchScreens(true);

      if (/no active session/i.test(errMsg)) {
        notify.success(
          "Station was already checked out on another device - synced live status"
        );
        return;
      }

      notify.error(errMsg || "Checkout failed");
      throw err;
    }
  };

  return (
    <TimerContext.Provider
      value={{
        screens,
        loading,
        refreshing,
        lastSyncedAt,
        fetchScreens,
        startSession,
        extendSession,
        transferSession,
        recordEarlyPayment,
        cancelSession,
        checkoutSession,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTimers() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error("useTimers must be used within a TimerProvider");
  }
  return context;
}
