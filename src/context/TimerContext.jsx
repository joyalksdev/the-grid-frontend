// @refresh reload
// src/context/TimerContext.jsx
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
import { useSocket } from "./SocketContext";
import { sendBrowserNotification } from "../utils/browserNotifications";

const TimerContext = createContext();

export function TimerProvider({ children }) {
  const [screens, setScreens] = useState([]);
  const [loading, setLoading] = useState(true);
  const alertedSessions = useRef(new Set());
  const warningAlertedSessions = useRef(new Set());

  const socketContext = useSocket();
  const socket = socketContext?.socket;

  const fetchScreens = useCallback(async () => {
    try {
      const response = await screenService.getAllScreens();

      const screensData = Array.isArray(response)
        ? response
        : response?.screens || response?.data || [];

      setScreens(screensData);
    } catch (err) {
      console.error("Error fetching screens:", err);
      setScreens([]);
      notify.error(
        err.response?.data?.error ||
          err.message ||
          "Failed to fetch station statuses"
      );
    } finally {
      setLoading(false);
    }
  }, []);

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

  // Real-time WebSocket event handling & notifications
  useEffect(() => {
    if (!socket) return;

    const handleScreenUpdated = (updatedScreen) => {
      setScreens((prevScreens) => {
        const oldScreen = prevScreens.find((s) => {
          const sId = s.screenId ?? s.id ?? s._id;
          const uId =
            updatedScreen.screenId ?? updatedScreen.id ?? updatedScreen._id;
          return sId === uId;
        });

        if (oldScreen) {
          const name = updatedScreen.name || oldScreen.name || "Station";

          // 1. Session Started
          if (
            oldScreen.status !== "occupied" &&
            updatedScreen.status === "occupied"
          ) {
            const player = updatedScreen.activeSession?.player || "Guest";
            notify.success(`Session started for ${player} on ${name}`);
            sendBrowserNotification(`Session Started · ${name}`, {
              body: `${player} is now active on ${name}.`,
              tag: `session-start-${updatedScreen._id || name}`,
              url: "/screens",
            });
          }
          // 2. Session Checked Out / Ended
          else if (
            oldScreen.status === "occupied" &&
            updatedScreen.status !== "occupied"
          ) {
            notify.checkout(
              `${name} Checkout`,
              "Station has been successfully checked out."
            );
            sendBrowserNotification(`${name} Checked Out`, {
              body: "Station session completed and logged.",
              tag: `session-checkout-${updatedScreen._id || name}`,
              url: "/logs",
            });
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
        }

        return prevScreens.map((screen) => {
          const sId = screen.screenId ?? screen.id ?? screen._id;
          const uId =
            updatedScreen.screenId ?? updatedScreen.id ?? updatedScreen._id;
          return sId === uId ? updatedScreen : screen;
        });
      });
    };

    const handleScreensUpdated = (updatedScreens) => {
      setScreens(updatedScreens);
    };

    socket.on("screen_updated", handleScreenUpdated);
    socket.on("screens_updated", handleScreensUpdated);

    return () => {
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
            sendBrowserNotification(`Ending Soon · ${screen.name}`, {
              body: `${player}'s session on ${screen.name} has 5 minutes remaining.`,
              tag: `session-warn-${sessionKey}`,
              url: "/screens",
            });
          }

          // Time Up Alert
          if (endMs <= nowMs && !alertedSessions.current.has(sessionKey)) {
            alertedSessions.current.add(sessionKey);
            notify.timeUp(screen.name, "Ready for checkout.");
            sendBrowserNotification(`Time Up · ${screen.name}`, {
              body: `${player}'s session on ${screen.name} has ended and is ready for checkout.`,
              tag: `session-timeup-${sessionKey}`,
              url: "/screens",
            });
          }
        }
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [screens]);

  const startSession = async (sessionData) => {
    try {
      await screenService.startSession(sessionData.screenId, sessionData);
    } catch (err) {
      notify.error(
        err.response?.data?.error || err.message || "Could not start session"
      );
      throw err;
    }
  };

  const extendSession = async (screenId, additionalMinutes = 30) => {
    try {
      await screenService.extendSession(screenId, { additionalMinutes });
    } catch (err) {
      notify.error(
        err.response?.data?.error || err.message || "Could not extend session"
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
      await screenService.checkoutSession(screenId, {
        finalCost,
        paymentType,
        splitDetails,
      });
    } catch (err) {
      notify.error(
        err.response?.data?.error || err.message || "Checkout failed"
      );
      throw err;
    }
  };

  return (
    <TimerContext.Provider
      value={{
        screens,
        loading,
        fetchScreens,
        startSession,
        extendSession,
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
