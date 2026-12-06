// src/context/NotificationContext.jsx — In-app notification drawer, critical modal queue, PWA install prompt & Web Push sync
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { notificationService } from "../services/notificationService";
import { useSocket } from "./SocketContext";
import { useAuth } from "./AuthContext";
import { notify } from "../utils/toastController";
import { playNotificationSound } from "../utils/audioAlert";
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
  syncBackgroundPushSubscription,
  isIOSDevice,
  isStandalonePWA,
} from "../utils/browserNotifications";

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { socket } = useSocket();
  const { user, isAuthenticated } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [modalQueue, setModalQueue] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isInstallGuideOpen, setIsInstallGuideOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(() => isStandalonePWA());
  const [loading, setLoading] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(() =>
    getBrowserNotificationPermission()
  );

  const userId = String(user?._id || user?.id || "");
  const isIOS = useMemo(() => isIOSDevice(), []);

  // Listen for Android / Desktop Chrome PWA beforeinstallprompt & display-mode changes
  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsStandalone(true);
      setIsInstallGuideOpen(false);
      notify.success("The Grid installed to Home Screen");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  // Automatically sync background Web Push subscription when logged in and permission is granted
  useEffect(() => {
    if (!isAuthenticated) return;
    if (permissionStatus === "granted") {
      syncBackgroundPushSubscription().catch(() => {});
    }
  }, [isAuthenticated, permissionStatus]);

  const openInstallGuide = useCallback(() => setIsInstallGuideOpen(true), []);
  const closeInstallGuide = useCallback(() => setIsInstallGuideOpen(false), []);

  const triggerInstallApp = useCallback(async () => {
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice?.outcome === "accepted") {
          setDeferredInstallPrompt(null);
          setIsStandalone(true);
        }
        return;
      } catch {
        // Fallback to manual guide sheet
      }
    }
    setIsInstallGuideOpen(true);
  }, [deferredInstallPrompt]);

  const requestPermission = useCallback(async () => {
    const result = await requestBrowserNotificationPermission();
    setPermissionStatus(result);

    if (result === "ios_install_required") {
      setIsInstallGuideOpen(true);
      return result;
    }

    if (result === "granted") {
      await syncBackgroundPushSubscription();
      notify.success("Background push alerts enabled");
      sendBrowserNotification("The Grid · Background Alerts Active", {
        body: "You will now receive booking and session alerts even when the app is closed.",
        tag: "grid-permission-granted",
      });
    } else if (result === "denied") {
      notify.error("Notifications are blocked in your device/browser settings");
    }
    return result;
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await notificationService.getNotifications();
      const list = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotifications(list);

      if (Array.isArray(data?.unacknowledgedModals)) {
        setModalQueue(data.unacknowledgedModals);
      }
    } catch {
      // Silently ignore if offline
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    notificationService
      .getNotifications()
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data?.notifications)
          ? data.notifications
          : [];
        setNotifications(list);
        if (Array.isArray(data?.unacknowledgedModals)) {
          setModalQueue(data.unacknowledgedModals);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // Real-time Socket.IO listeners
  useEffect(() => {
    if (!socket || !isAuthenticated) return;

    const handleNotificationCreated = (rawItem) => {
      if (!rawItem || !rawItem._id) return;

      const isReadByMe = Array.isArray(rawItem.readBy)
        ? rawItem.readBy.some((r) => String(r.user) === userId)
        : false;
      const isAckByMe = Array.isArray(rawItem.acknowledgedBy)
        ? rawItem.acknowledgedBy.some((a) => String(a.user) === userId)
        : false;

      const item = {
        ...rawItem,
        isRead: isReadByMe,
        isAcknowledged: isAckByMe,
        readCount: Array.isArray(rawItem.readBy) ? rawItem.readBy.length : 0,
        acknowledgedCount: Array.isArray(rawItem.acknowledgedBy)
          ? rawItem.acknowledgedBy.length
          : 0,
      };

      setNotifications((prev) => {
        if (prev.some((n) => n._id === item._id)) return prev;
        return [item, ...prev];
      });

      // Play chime, show toast, and trigger foreground notification if app is open
      if (!isReadByMe) {
        playNotificationSound();
        notify.success(item.title);
        if (document.visibilityState === "visible") {
          sendBrowserNotification(item.title, {
            body: item.message || "New floor update on The Grid.",
            tag: `notif-${item._id}`,
            url: item.actionUrl || "/",
          });
        }
      }

      // Queue for bottom-left notification modal if important/critical or modal popup
      if (
        (item.isModalPopup ||
          item.priority === "important" ||
          item.priority === "critical" ||
          item.type === "booking_pending") &&
        !isAckByMe
      ) {
        setModalQueue((prev) => {
          if (prev.some((m) => m._id === item._id)) return prev;
          return [item, ...prev];
        });
      }
    };

    const handleNotificationUpdated = (rawItem) => {
      if (!rawItem || !rawItem._id) return;
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === rawItem._id
            ? {
                ...n,
                ...rawItem,
                readCount: Array.isArray(rawItem.readBy)
                  ? rawItem.readBy.length
                  : n.readCount,
                acknowledgedCount: Array.isArray(rawItem.acknowledgedBy)
                  ? rawItem.acknowledgedBy.length
                  : n.acknowledgedCount,
              }
            : n
        )
      );
    };

    const handleNotificationDeleted = ({ id }) => {
      if (!id) return;
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      setModalQueue((prev) => prev.filter((m) => m._id !== id));
    };

    socket.on("connect", fetchNotifications);
    socket.on("notification_created", handleNotificationCreated);
    socket.on("notification_updated", handleNotificationUpdated);
    socket.on("notification_deleted", handleNotificationDeleted);
    window.addEventListener("grid:refresh-app", fetchNotifications);

    return () => {
      socket.off("connect", fetchNotifications);
      socket.off("notification_created", handleNotificationCreated);
      socket.off("notification_updated", handleNotificationUpdated);
      socket.off("notification_deleted", handleNotificationDeleted);
      window.removeEventListener("grid:refresh-app", fetchNotifications);
    };
  }, [socket, isAuthenticated, userId, fetchNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const activeModalNotification = modalQueue[0] || null;
  const modalQueueCount = modalQueue.length;

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    try {
      await notificationService.markAsRead(id);
    } catch {
      // Ignore network hiccup
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await notificationService.markAllAsRead();
    } catch {
      // Ignore network hiccup
    }
  }, []);

  const acknowledgeModal = useCallback(async (id) => {
    setModalQueue((prev) => prev.filter((m) => m._id !== id));
    setNotifications((prev) =>
      prev.map((n) =>
        n._id === id ? { ...n, isRead: true, isAcknowledged: true } : n
      )
    );
    try {
      await notificationService.acknowledgeModal(id);
    } catch {
      // Ignore network hiccup
    }
  }, []);

  const deleteNotification = useCallback(async (id) => {
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    setModalQueue((prev) => prev.filter((m) => m._id !== id));
    try {
      await notificationService.deleteNotification(id);
    } catch {
      // Ignore network hiccup
    }
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        activeModalNotification,
        modalQueueCount,
        permissionStatus,
        requestPermission,
        isIOS,
        isStandalone,
        canInstallNative: Boolean(deferredInstallPrompt),
        isInstallGuideOpen,
        openInstallGuide,
        closeInstallGuide,
        triggerInstallApp,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        acknowledgeModal,
        deleteNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useNotifications = () => useContext(NotificationContext);
