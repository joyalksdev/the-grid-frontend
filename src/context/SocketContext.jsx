// src/context/SocketContext.jsx - Socket.IO lifecycle, live staff presence, PWA wake reconnects, and global refresh bus
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useCallback,
} from "react";
import { socket, ensureSocketConnected } from "../services/socket";
import { useAuth } from "./AuthContext";
import { authService } from "../services/authService";
import { notify } from "../utils/toastController";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [isRefreshingApp, setIsRefreshingApp] = useState(false);
  const [deactivationMessage, setDeactivationMessage] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [lastPresenceEvent, setLastPresenceEvent] = useState(null);
  const { user } = useAuth();
  const userId = user?._id;

  // Broadcasts a window-level "grid:refresh-app" event so contexts/pages re-fetch live data without a full reload
  const triggerGlobalRefresh = useCallback(() => {
    setIsRefreshingApp(true);
    ensureSocketConnected();
    if (socket.connected && userId) {
      socket.emit("join_user", { userId });
    }
    window.dispatchEvent(new CustomEvent("grid:refresh-app"));
    notify.success("Synced live console state");
    setTimeout(() => {
      setIsRefreshingApp(false);
    }, 650);
  }, [userId]);

  useEffect(() => {
    function onConnect() {
      setIsConnected(true);
      if (user?._id) {
        socket.emit("join_user", { userId: user._id });
      }
    }

    function onDisconnect() {
      setIsConnected(false);
    }

    function onAccountDeactivated(data) {
      setDeactivationMessage(
        data?.message || "Your account is no longer active."
      );
    }

    function onPresenceList(payload) {
      if (Array.isArray(payload?.onlineUserIds)) {
        setOnlineUserIds(payload.onlineUserIds.map(String));
      }
    }

    function onUserPresenceChanged(payload) {
      if (!payload?.userId) return;
      const uid = String(payload.userId);
      setLastPresenceEvent({
        userId: uid,
        isOnline: Boolean(payload.isOnline),
        lastActiveAt: payload.lastActiveAt || new Date().toISOString(),
        reason: payload.reason || null,
      });

      setOnlineUserIds((prev) => {
        const exists = prev.includes(uid);
        if (payload.isOnline && !exists) return [...prev, uid];
        if (!payload.isOnline && exists) return prev.filter((id) => id !== uid);
        return prev;
      });
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("account_deactivated", onAccountDeactivated);
    socket.on("presence_list", onPresenceList);
    socket.on("user_presence_changed", onUserPresenceChanged);

    if (socket.connected && user?._id) {
      socket.emit("join_user", { userId: user._id });
    }

    // Wake up suspended socket immediately when mobile PWA comes back to foreground
    function onAppWake() {
      if (document.visibilityState === "hidden") return;
      ensureSocketConnected();
      if (socket.connected && user?._id) {
        socket.emit("join_user", { userId: user._id });
      }
    }

    document.addEventListener("visibilitychange", onAppWake);
    window.addEventListener("focus", onAppWake);
    window.addEventListener("online", onAppWake);
    window.addEventListener("pageshow", onAppWake);

    // Send periodic activity heartbeat every 45s while connected
    const heartbeatTimer = setInterval(() => {
      if (socket.connected && user?._id && document.visibilityState === "visible") {
        socket.emit("user_heartbeat", { userId: user._id });
      }
    }, 45000);

    return () => {
      clearInterval(heartbeatTimer);
      document.removeEventListener("visibilitychange", onAppWake);
      window.removeEventListener("focus", onAppWake);
      window.removeEventListener("online", onAppWake);
      window.removeEventListener("pageshow", onAppWake);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("account_deactivated", onAccountDeactivated);
      socket.off("presence_list", onPresenceList);
      socket.off("user_presence_changed", onUserPresenceChanged);
    };
  }, [user?._id]);

  const onlineUserSet = useMemo(
    () => new Set(onlineUserIds.map(String)),
    [onlineUserIds]
  );

  const handleDismiss = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors on forced logout
    } finally {
      window.location.href = "/auth";
    }
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        isRefreshingApp,
        triggerGlobalRefresh,
        onlineUserIds,
        onlineUserSet,
        lastPresenceEvent,
      }}
    >
      {children}

      {/* Real-time Deactivation Modal Popup */}
      {deactivationMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-app-bg/85 p-4 font-body backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border-divider bg-card-panel p-6 text-center shadow-2xl">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-occupied/40 bg-occupied/10 text-occupied">
              <span className="font-heading text-xl font-bold">!</span>
            </div>
            <div className="space-y-1">
              <h3 className="font-heading text-xl font-bold text-main">
                Session Revoked
              </h3>
              <p className="text-xs leading-relaxed text-sub">
                {deactivationMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              className="h-11 w-full cursor-pointer rounded-xl bg-primary-cyan font-semibold text-xs uppercase tracking-wider text-app-bg shadow-lg transition-colors hover:bg-primary-cyan/90 touch-manipulation"
            >
              Return to Login
            </button>
          </div>
        </div>
      )}
    </SocketContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSocket = () => useContext(SocketContext);
