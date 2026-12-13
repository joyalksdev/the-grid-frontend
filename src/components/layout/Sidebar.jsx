// src/components/layout/Sidebar.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ChartBar,
  Monitor,
  CalendarBlank,
  Receipt,
  CheckCircle,
  GameController,
  Tag,
  HardDrives,
  TerminalWindow,
  Bell,
  Users,
  Key,
  SignOut,
  SidebarSimple,
  CaretUpDown,
  UserCircle,
  DeviceMobile,
  ArrowClockwise,
  DotsNine,
  Check,
  Palette,
} from "@phosphor-icons/react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { useBranding } from "../../context/BrandingContext";
import { useNotifications } from "../../context/NotificationContext";
import { useSocket } from "../../context/SocketContext";
import { notify } from "../../utils/toastController";
import Sheet from "../ui/Sheet";
import ConfirmModal from "../ui/ConfirmModal";
import Tooltip from "../ui/Tooltip";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

const FALLBACK_STYLES = [
  "bg-primary-cyan/15 text-primary-cyan border-primary-cyan/30",
  "bg-tournament-primary/15 text-tournament-primary border-tournament-primary/30",
  "bg-warning/15 text-warning border-warning/30",
  "bg-available/15 text-available border-available/30",
];

function UserAvatar({ src, name, className = "" }) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailedSrc(src)}
        className={`object-cover ${className}`}
      />
    );
  }

  const initial = name ? name.charAt(0).toUpperCase() : "?";
  const style = FALLBACK_STYLES[name ? name.charCodeAt(0) % FALLBACK_STYLES.length : 0];

  return (
    <div
      className={`flex items-center justify-center border font-mono font-bold ${style} ${className}`}
    >
      {initial}
    </div>
  );
}

function FadeLabel({ show, children, className = "" }) {
  const reduceMotion = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.span
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12, ease: "easeOut" }}
          className={`overflow-hidden whitespace-nowrap ${className}`}
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem("grid_sidebar_collapsed") === "true";
  });

  const [mobileMenuSheetOpen, setMobileMenuSheetOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const profileMenuRef = useRef(null);

  const { user, logout } = useAuth();
  const { logoUrl, appName } = useBranding();
  const {
    unreadCount,
    openDrawer,
    isStandalone,
    triggerInstallApp,
    permissionStatus,
    requestPermission,
  } = useNotifications();
  const { isRefreshingApp, triggerGlobalRefresh } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("grid_sidebar_collapsed", String(next));
      return next;
    });
  };

  useEffect(() => {
    function onPointerDown(e) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === "Escape") setProfileMenuOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    notify.error("Signing out…");
    await logout();
    navigate("/auth");
  };

  const displayName = user?.name || user?.username || "Admin";
  const userHandle = user?.username ? `@${user.username}` : user?.email || user?.userId || "admin";
  const userRole = user?.role || "admin";
  const photoUrl = user?.photoUrl;

  const mainNavItems = [
    { label: "Overview", path: "/", icon: ChartBar },
    { label: "Stations", path: "/screens", icon: Monitor },
    { label: "Bookings", path: "/booking", icon: CalendarBlank },
    { label: "Session Logs", path: "/logs", icon: Receipt },
    { label: "Tasks", path: "/tasks", icon: CheckCircle },
    { label: "Games Catalog", path: "/games", icon: GameController },
    { label: "Pricing Matrix", path: "/pricing", icon: Tag },
  ];

  const secondaryNavItems = [
    { label: "Hardware", path: "/hardware", icon: HardDrives },
    { label: "Developer Tools", path: "/devtools", icon: TerminalWindow },
    { label: "Notifications", path: "/notifications", icon: Bell, badge: unreadCount },
    { label: "Team Members", path: "/settings/users", icon: Users },
    { label: "Invites & Access", path: "/settings/requests", icon: Key },
    { label: "Branding & Icons", path: "/settings/branding", icon: Palette },
  ];

  const mobilePrimaryTabs = [
    { label: "Overview", path: "/", icon: ChartBar },
    { label: "Stations", path: "/screens", icon: Monitor },
    { label: "Bookings", path: "/booking", icon: CalendarBlank },
    { label: "Logs", path: "/logs", icon: Receipt },
  ];

  const mobileDrawerItems = [
    { label: "Tasks", path: "/tasks", icon: CheckCircle },
    { label: "Games Catalog", path: "/games", icon: GameController },
    { label: "Pricing Matrix", path: "/pricing", icon: Tag },
    { label: "Hardware", path: "/hardware", icon: HardDrives },
    { label: "Developer Tools", path: "/devtools", icon: TerminalWindow },
    { label: "Notifications", path: "/notifications", icon: Bell, badge: unreadCount },
    { label: "Team Members", path: "/settings/users", icon: Users },
    { label: "Invites & Access", path: "/settings/requests", icon: Key },
    { label: "Branding & Icons", path: "/settings/branding", icon: Palette },
    { label: "Account Settings", path: "/profile", icon: UserCircle },
  ];

  const isActive = (path) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  const isMoreActive = mobileDrawerItems.some((item) => isActive(item.path));

  const renderNavItem = (item) => {
    const Icon = item.icon;
    const active = isActive(item.path);

    const navContent = (
      <NavLink
        to={item.path}
        className={`group relative flex items-center gap-2.5 text-[13px] transition-colors duration-150 motion-reduce:transition-none ${FOCUS} ${
          collapsed
            ? "mx-auto size-9 justify-center rounded-xl px-0"
            : "h-9 w-full rounded-xl px-2.5"
        } ${
          active
            ? "font-semibold text-main"
            : "font-medium text-sub hover:bg-white/[0.04] hover:text-main"
        }`}
      >
        {active && (
          <motion.span
            layoutId="sidebar-active-pill"
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 420, damping: 34 }
            }
            className="absolute inset-0 rounded-xl bg-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
          />
        )}
        {active && !collapsed && (
          <span className="relative z-10 -ml-2.5 mr-0.5 h-4 w-0.5 rounded-r-full bg-primary-cyan" />
        )}
        <div className="relative z-10 flex shrink-0 items-center justify-center">
          <Icon
            size={16}
            weight={active ? "bold" : "regular"}
            aria-hidden="true"
            className={`shrink-0 transition-colors duration-150 ${
              active ? "text-primary-cyan" : "text-sub/90 group-hover:text-main"
            }`}
          />
          {collapsed && item.badge > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex size-3.5 items-center justify-center rounded-full bg-primary-cyan font-mono text-[8px] font-bold text-[#05070E]">
              {item.badge > 9 ? "9+" : item.badge}
            </span>
          )}
        </div>
        <FadeLabel show={!collapsed} className="relative z-10 flex-1 truncate">
          {item.label}
        </FadeLabel>
        {!collapsed && item.badge > 0 && (
          <span className="relative z-10 ml-auto rounded-full bg-primary-cyan/15 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-primary-cyan">
            {item.badge > 99 ? "99+" : item.badge}
          </span>
        )}
      </NavLink>
    );

    return collapsed ? (
      <Tooltip key={item.path} content={item.label} position="right" delay={0.1}>
        {navContent}
      </Tooltip>
    ) : (
      <React.Fragment key={item.path}>{navContent}</React.Fragment>
    );
  };

  return (
    <>
      {/* Mobile Top Header Bar (iOS Notch & Dynamic Island Safe-Area Aware) */}
      <header className="sticky top-0 z-50 w-full border-b border-border-divider/80 bg-app-bg/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-xl select-none lg:hidden">
        <div className="flex h-13 w-full items-center justify-between px-4">
          <Link
            to="/"
            className="flex min-h-10 items-center gap-2.5 py-1 touch-manipulation"
          >
            <img
              src={logoUrl || "/logo.png"}
              alt={appName || "The Grid"}
              width={22}
              height={22}
              className="h-5.5 w-auto object-contain"
            />
            <div className="flex items-center gap-2">
              <span
                translate="no"
                className="font-logo text-xs font-bold uppercase tracking-wider text-main"
              >
                {appName && appName.toUpperCase() !== "THE GRID" ? (
                  appName
                ) : (
                  <>
                    THE <span className="text-primary-cyan">GRID</span>
                  </>
                )}
              </span>
              <span className="rounded border border-border-divider bg-card-panel px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-sub">
                Admin
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerGlobalRefresh}
              aria-label="Sync and refresh app"
              title="Sync live data"
              className={`grid size-9 cursor-pointer place-items-center rounded-xl border border-border-divider bg-card-panel text-sub transition-colors hover:border-sub/60 hover:text-main active:scale-95 touch-manipulation ${FOCUS}`}
            >
              <ArrowClockwise
                size={16}
                weight="bold"
                className={
                  isRefreshingApp ? "animate-spin text-primary-cyan" : ""
                }
              />
            </button>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open notifications"
              className={`relative grid size-9 cursor-pointer place-items-center rounded-xl border border-border-divider bg-card-panel text-sub transition-colors hover:border-sub/60 hover:text-main active:scale-95 touch-manipulation ${FOCUS}`}
            >
              <Bell
                size={16}
                weight={unreadCount > 0 ? "fill" : "regular"}
                className={unreadCount > 0 ? "text-primary-cyan" : ""}
              />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-cyan px-1 font-mono text-[9px] font-bold text-app-bg">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            <Link
              to="/profile"
              aria-label="Account Settings"
              className={`grid size-9 place-items-center rounded-full active:scale-95 touch-manipulation ${FOCUS}`}
            >
              <UserAvatar
                src={photoUrl}
                name={displayName}
                className="size-8 rounded-full text-xs"
              />
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Admin Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-divider/80 bg-app-bg/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl select-none lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-1">
          {mobilePrimaryTabs.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 transition-colors duration-150 ${FOCUS} ${
                  active ? "font-semibold text-main" : "text-sub hover:text-main"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="mobileActiveTabAdmin"
                    className="absolute inset-0 rounded-lg bg-white/[0.07]"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                  />
                )}
                <Icon
                  size={18}
                  weight={active ? "bold" : "regular"}
                  className={`z-10 ${active ? "text-primary-cyan" : ""}`}
                  aria-hidden="true"
                />
                <span className="z-10 text-[10px] tracking-tight">{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuSheetOpen(true)}
            aria-label="Open full navigation menu"
            className={`relative flex flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 transition-colors duration-150 touch-manipulation ${FOCUS} ${
              isMoreActive || mobileMenuSheetOpen
                ? "font-semibold text-main"
                : "text-sub hover:text-main"
            }`}
          >
            {isMoreActive && (
              <motion.div
                layoutId="mobileActiveTabAdmin"
                className="absolute inset-0 rounded-lg bg-white/[0.07]"
                transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
              />
            )}
            <DotsNine
              size={18}
              weight={isMoreActive ? "bold" : "regular"}
              className={`z-10 ${isMoreActive ? "text-primary-cyan" : ""}`}
              aria-hidden="true"
            />
            <span className="z-10 text-[10px] tracking-tight">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Full Navigation Drawer */}
      <Sheet
        isOpen={mobileMenuSheetOpen}
        onClose={() => setMobileMenuSheetOpen(false)}
        title="Workspace Menu"
      >
        <div className="space-y-4">
          <Link
            to="/profile"
            onClick={() => setMobileMenuSheetOpen(false)}
            className="flex items-center justify-between gap-3 rounded-xl border border-border-divider bg-app-bg p-3 transition-colors hover:border-sub/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar src={photoUrl} name={displayName} className="size-10 rounded-full text-sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-main">{displayName}</p>
                  <span className="rounded border border-primary-cyan/30 bg-primary-cyan/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-primary-cyan">
                    {userRole}
                  </span>
                </div>
                <p className="truncate font-mono text-[11px] text-sub">{userHandle}</p>
              </div>
            </div>
            <span className="font-mono text-[11px] text-sub">Settings →</span>
          </Link>

          <div className="grid grid-cols-2 gap-2">
            {mobileDrawerItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuSheetOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-medium transition-colors ${FOCUS} ${
                    active
                      ? "border-primary-cyan/40 bg-primary-cyan/10 font-semibold text-main"
                      : "border-border-divider bg-app-bg/60 text-sub hover:border-sub/50 hover:text-main"
                  }`}
                >
                  <Icon
                    size={16}
                    weight={active ? "bold" : "regular"}
                    className={active ? "text-primary-cyan" : "text-sub"}
                  />
                  <span className="truncate">{item.label}</span>
                  {item.badge > 0 && (
                    <span className="ml-auto rounded-full bg-primary-cyan px-1.5 py-0.5 font-mono text-[9px] font-bold leading-none text-app-bg">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-border-divider pt-3">
            {(!isStandalone || permissionStatus !== "granted") && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuSheetOpen(false);
                  if (!isStandalone) {
                    triggerInstallApp();
                  } else {
                    requestPermission();
                  }
                }}
                className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary-cyan/30 bg-primary-cyan/10 px-3 text-xs font-semibold text-primary-cyan transition-colors hover:bg-primary-cyan/20 ${FOCUS}`}
              >
                <DeviceMobile size={15} weight="bold" aria-hidden="true" />
                <span>
                  {!isStandalone
                    ? "Install as Native App & Alerts"
                    : "Enable Background Push Alerts"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileMenuSheetOpen(false);
                setLogoutModalOpen(true);
              }}
              className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-occupied/25 bg-occupied/10 px-3 text-xs font-semibold text-occupied transition-colors hover:bg-occupied/20 ${FOCUS}`}
            >
              <SignOut size={15} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </Sheet>

      {/* Desktop Vercel-Style Sidebar */}
      <aside
        className={`sticky top-0 z-40 hidden h-dvh shrink-0 flex-col justify-between border-r border-border-divider/80 bg-[#0b0d14] px-2.5 py-3 select-none transition-[width] duration-200 ease-out lg:flex ${
          collapsed ? "w-15" : "w-60"
        }`}
      >
        <div className="space-y-4 overflow-y-auto overflow-x-hidden no-scrollbar">
          {/* Top Workspace Switcher Header */}
          <div
            className={`flex h-11 items-center ${
              collapsed ? "justify-center" : "justify-between px-1.5"
            }`}
          >
            <Link
              to="/"
              className={`flex min-w-0 items-center gap-2.5 rounded-lg ${FOCUS} ${
                collapsed ? "justify-center" : ""
              }`}
            >
              <img
                src={logoUrl || "/logo.png"}
                alt={appName || "The Grid"}
                width={28}
                height={28}
                className="h-7 w-auto shrink-0 object-contain"
              />
              <FadeLabel show={!collapsed} className="flex flex-col leading-none">
                <span
                  translate="no"
                  className="font-logo text-sm font-bold uppercase tracking-wider text-main"
                >
                  {appName && appName.toUpperCase() !== "THE GRID" ? (
                    appName
                  ) : (
                    <>
                      THE <span className="text-primary-cyan">GRID</span>
                    </>
                  )}
                </span>
              </FadeLabel>
            </Link>

            {!collapsed && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={openDrawer}
                  title="Notifications"
                  className={`relative grid size-7 cursor-pointer place-items-center rounded-md text-sub transition-colors hover:bg-white/[0.05] hover:text-main ${FOCUS}`}
                >
                  <Bell
                    size={15}
                    weight={unreadCount > 0 ? "fill" : "regular"}
                    className={unreadCount > 0 ? "text-primary-cyan" : ""}
                  />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 size-1.5 rounded-full bg-primary-cyan" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleCollapse}
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                  className={`grid size-7 cursor-pointer place-items-center rounded-md text-sub transition-colors hover:bg-white/[0.05] hover:text-main ${FOCUS}`}
                >
                  <SidebarSimple size={15} />
                </button>
              </div>
            )}
          </div>

          {collapsed && (
            <div className="flex flex-col items-center gap-1 border-b border-border-divider/60 pb-2.5">
              <Tooltip content="Expand sidebar" position="right" delay={0.1}>
                <button
                  type="button"
                  onClick={toggleCollapse}
                  aria-label="Expand sidebar"
                  className={`grid size-8 cursor-pointer place-items-center rounded-lg text-sub transition-colors hover:bg-white/[0.05] hover:text-main ${FOCUS}`}
                >
                  <SidebarSimple size={16} />
                </button>
              </Tooltip>

              <Tooltip content="Notifications" position="right" delay={0.1}>
                <button
                  type="button"
                  onClick={openDrawer}
                  aria-label="Notifications"
                  className={`relative grid size-8 cursor-pointer place-items-center rounded-lg text-sub transition-colors hover:bg-white/[0.05] hover:text-main ${FOCUS}`}
                >
                  <Bell
                    size={16}
                    weight={unreadCount > 0 ? "fill" : "regular"}
                    className={unreadCount > 0 ? "text-primary-cyan" : ""}
                  />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-primary-cyan" />
                  )}
                </button>
              </Tooltip>
            </div>
          )}

          {/* Navigation Groups */}
          <div className="space-y-4">
            <div>
              <FadeLabel show={!collapsed}>
                <span className="mb-1.5 block px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider text-sub/70">
                  Operations
                </span>
              </FadeLabel>
              <nav className="flex flex-col gap-0.5" aria-label="Operations Navigation">
                {mainNavItems.map(renderNavItem)}
              </nav>
            </div>

            <div className="border-t border-border-divider/60 pt-3">
              <FadeLabel show={!collapsed}>
                <span className="mb-1.5 block px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider text-sub/70">
                  Workspace
                </span>
              </FadeLabel>
              <nav className="flex flex-col gap-0.5" aria-label="Workspace Navigation">
                {secondaryNavItems.map(renderNavItem)}
              </nav>
            </div>
          </div>
        </div>

        {/* Footer Vercel-Style Account Popover */}
        <div className="relative shrink-0 border-t border-border-divider/80 pt-2.5" ref={profileMenuRef}>
          <AnimatePresence>
            {profileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 6 }}
                transition={{ duration: reduceMotion ? 0 : 0.12, ease: "easeOut" }}
                className={`absolute bottom-full z-50 mb-2 w-56 overflow-hidden rounded-xl border border-border-divider bg-card-panel p-1.5 shadow-2xl shadow-black/80 ${
                  collapsed ? "left-0" : "inset-x-0 w-full"
                }`}
              >
                <div className="border-b border-border-divider/70 px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-main">{displayName}</p>
                  <p className="truncate font-mono text-[11px] text-sub">{userHandle}</p>
                </div>

                <div className="py-1">
                  <Link
                    to="/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-sub transition-colors hover:bg-white/[0.05] hover:text-main"
                  >
                    <span className="flex items-center gap-2">
                      <UserCircle size={15} />
                      Account Settings
                    </span>
                    {location.pathname === "/profile" && (
                      <Check size={12} className="text-primary-cyan" />
                    )}
                  </Link>
                </div>

                <div className="border-t border-border-divider/70 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setLogoutModalOpen(true);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-occupied transition-colors hover:bg-occupied/10"
                  >
                    <SignOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => setProfileMenuOpen((o) => !o)}
            aria-expanded={profileMenuOpen}
            className={`group flex w-full cursor-pointer items-center gap-2.5 rounded-lg transition-colors duration-150 hover:bg-white/[0.04] ${FOCUS} ${
              collapsed ? "mx-auto size-9 justify-center p-0" : "px-2 py-1.5 text-left"
            }`}
          >
            <div className="relative shrink-0">
              <UserAvatar
                src={photoUrl}
                name={displayName}
                className="size-7 rounded-full text-xs"
              />
              <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full border border-[#0b0d14] bg-available" />
            </div>

            <FadeLabel show={!collapsed} className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-main leading-tight">
                {displayName}
              </p>
              <p className="truncate font-mono text-[10px] text-sub leading-tight">
                {userHandle}
              </p>
            </FadeLabel>

            {!collapsed && (
              <CaretUpDown
                size={13}
                className="shrink-0 text-sub transition-colors group-hover:text-main"
              />
            )}
          </button>
        </div>
      </aside>

      <ConfirmModal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleLogout}
        title="Sign Out"
        message="Are you sure you want to sign out of your workspace?"
        confirmText="Sign Out"
        danger
      />
    </>
  );
}
