// src/components/layout/Navbar.jsx
import { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Monitor,
  CheckCircle,
  Receipt,
  CalendarBlank,
  GameController,
  Tag,
  HardDrives,
  UserCircle,
  SignOut,
  CaretUpDown,
  Bell,
  DeviceMobile,
  ArrowClockwise,
  DotsNine,
  Check,
} from "@phosphor-icons/react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { useBranding } from "../../context/BrandingContext";
import { useNotifications } from "../../context/NotificationContext";
import { useSocket } from "../../context/SocketContext";
import { notify } from "../../utils/toastController";
import Sheet from "../ui/Sheet";
import ConfirmModal from "../ui/ConfirmModal";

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
  const colorClass = FALLBACK_STYLES[name ? name.charCodeAt(0) % FALLBACK_STYLES.length : 0];

  return (
    <div
      className={`flex items-center justify-center border font-mono font-bold ${colorClass} ${className}`}
    >
      {initial}
    </div>
  );
}

function AccountCard({ photoUrl, displayName, userHandle, roleBadgeClass, role }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#070910] p-2.5">
      <div className="relative shrink-0">
        <UserAvatar
          src={photoUrl}
          name={displayName}
          className="size-9 shrink-0 overflow-hidden rounded-full text-xs"
        />
        <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-[#070910] bg-available" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-xs font-semibold text-main leading-tight">
            {displayName}
          </span>
          <span className={roleBadgeClass}>{role}</span>
        </div>
        <span className="mt-0.5 truncate font-mono text-[10px] text-sub leading-tight">
          {userHandle}
        </span>
      </div>
    </div>
  );
}

function AccountActions({ isProfileActive, onNavigate, onLogoutRequest }) {
  return (
    <div className="mt-1.5 space-y-0.5 pt-1">
      <Link
        to="/profile"
        onClick={onNavigate}
        className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-sub transition-colors duration-150 hover:bg-white/[0.06] hover:text-main ${FOCUS}`}
      >
        <span className="flex items-center gap-2.5">
          <UserCircle
            size={15}
            aria-hidden="true"
            className="shrink-0 text-sub transition-colors group-hover:text-primary-cyan"
          />
          <span>Account Settings</span>
        </span>
        {isProfileActive && <Check size={12} className="text-primary-cyan" />}
      </Link>

      <div className="my-1 border-t border-white/[0.07]" />

      <button
        type="button"
        onClick={onLogoutRequest}
        className={`group flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-occupied transition-colors duration-150 hover:bg-occupied/10 ${FOCUS}`}
      >
        <SignOut size={15} aria-hidden="true" className="shrink-0" />
        <span>Sign Out</span>
      </button>
    </div>
  );
}

export default function Navbar() {
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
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
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    function onPointerDown(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key !== "Escape") return;
      if (dropdownRef.current?.contains(document.activeElement)) {
        triggerRef.current?.focus();
      }
      setProfileDropdownOpen(false);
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

  const navItems = [
    { label: "Stations", path: "/", icon: Monitor },
    { label: "Bookings", path: "/booking", icon: CalendarBlank },
    { label: "Logs", path: "/logs", icon: Receipt },
    { label: "Tasks", path: "/tasks", icon: CheckCircle },
    { label: "Games", path: "/games", icon: GameController },
    { label: "Hardware", path: "/hardware", icon: HardDrives },
    { label: "Rates", path: "/pricing", icon: Tag },
  ];

  const mobilePrimaryTabs = navItems.slice(0, 4);
  const mobileDrawerItems = [
    ...navItems.slice(4),
    { label: "Account Settings", path: "/profile", icon: UserCircle },
  ];

  const isActive = (path) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  const isMoreActive = mobileDrawerItems.some((item) => isActive(item.path));

  const displayName = user?.name || user?.username || "Operator";
  const userHandle = user?.username ? `@${user.username}` : user?.email || user?.userId || "operator";
  const role = user?.role || "staff";
  const photoUrl = user?.photoUrl;

  const roleBadgeClass = `font-mono text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded border leading-none ${
    isAdmin
      ? "bg-primary-cyan/10 text-primary-cyan border-primary-cyan/30"
      : "bg-card-panel text-sub border-border-divider"
  }`;

  return (
    <>
      {/* Desktop Top Header */}
      <header className="sticky top-0 z-40 hidden h-15 w-full select-none border-b border-white/[0.07] bg-[#05070E]/85 font-body backdrop-blur-xl lg:block">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-6 lg:px-8">
          <Link to="/" className={`group flex items-center gap-2.5 rounded-xl py-1 ${FOCUS}`}>
            <img
              src={logoUrl || "/logo.png"}
              alt={appName || "The Grid"}
              width={26}
              height={26}
              fetchPriority="high"
              className="h-6.5 w-auto shrink-0 object-contain transition-transform duration-150 group-hover:scale-105"
            />
            <div className="flex flex-col justify-center leading-none">
              <span
                translate="no"
                className="font-logo text-[14px] font-bold uppercase tracking-widest text-main"
              >
                {appName && appName.toUpperCase() !== "THE GRID" ? (
                  appName
                ) : (
                  <>
                    THE <span className="text-primary-cyan">GRID</span>
                  </>
                )}
              </span>
            </div>
          </Link>

          <nav
            aria-label="Desktop Navigation"
            className="flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#090c14]/90 p-1 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors duration-150 ${FOCUS} ${
                    active ? "font-semibold text-main" : "text-sub hover:text-main"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-0 rounded-lg bg-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.09)]"
                    />
                  )}
                  <Icon
                    size={14}
                    aria-hidden="true"
                    weight={active ? "bold" : "regular"}
                    className={`relative z-10 transition-colors ${
                      active ? "text-primary-cyan" : "text-sub/90"
                    }`}
                  />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerGlobalRefresh}
              disabled={isRefreshingApp}
              aria-label="Sync live console state"
              title="Sync live state"
              className={`grid size-9 cursor-pointer place-items-center rounded-xl border border-white/[0.08] bg-[#0b0e17] text-sub transition-colors hover:border-white/[0.18] hover:text-main active:scale-95 ${FOCUS}`}
            >
              <ArrowClockwise
                size={15}
                weight="bold"
                className={isRefreshingApp ? "animate-spin text-primary-cyan" : ""}
              />
            </button>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open notifications"
              title="Notifications"
              className={`relative grid size-9 cursor-pointer place-items-center rounded-xl border border-white/[0.08] bg-[#0b0e17] text-sub transition-colors hover:border-white/[0.18] hover:text-main active:scale-95 ${FOCUS}`}
            >
              <Bell
                size={15}
                weight={unreadCount > 0 ? "fill" : "regular"}
                className={unreadCount > 0 ? "text-primary-cyan" : ""}
              />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-cyan px-1 font-mono text-[9px] font-bold text-[#05070E]">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                ref={triggerRef}
                type="button"
                onClick={() => setProfileDropdownOpen((open) => !open)}
                aria-expanded={profileDropdownOpen}
                aria-controls="profile-menu"
                className={`group flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b0e17] pl-1.5 pr-2.5 text-left transition-colors duration-150 hover:border-white/[0.18] active:scale-[0.98] ${FOCUS}`}
              >
                <div className="relative shrink-0">
                  <UserAvatar
                    src={photoUrl}
                    name={displayName}
                    className="size-6.5 shrink-0 overflow-hidden rounded-full text-[11px]"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full border border-[#0b0e17] bg-available" />
                </div>
                <div className="min-w-0 max-w-26 leading-tight">
                  <p className="truncate text-xs font-semibold text-main">
                    {displayName}
                  </p>
                  <p className="truncate font-mono text-[10px] text-sub/85">
                    {userHandle}
                  </p>
                </div>
                <CaretUpDown
                  size={12}
                  aria-hidden="true"
                  className="shrink-0 text-sub transition-colors group-hover:text-main"
                />
              </button>

              <AnimatePresence>
                {profileDropdownOpen && (
                  <motion.div
                    id="profile-menu"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", damping: 30, stiffness: 440 }
                    }
                    style={{ transformOrigin: "top right" }}
                    className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-white/[0.1] bg-[#0b0e17]/95 p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
                  >
                    <AccountCard
                      photoUrl={photoUrl}
                      displayName={displayName}
                      userHandle={userHandle}
                      roleBadgeClass={roleBadgeClass}
                      role={role}
                    />
                    <AccountActions
                      isProfileActive={location.pathname === "/profile"}
                      onNavigate={() => setProfileDropdownOpen(false)}
                      onLogoutRequest={() => {
                        setProfileDropdownOpen(false);
                        setLogoutModalOpen(true);
                      }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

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
              width={24}
              height={24}
              className="h-6 w-auto object-contain"
            />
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
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerGlobalRefresh}
              aria-label="Sync and refresh app"
              title="Sync live data"
              className={`grid size-9 cursor-pointer place-items-center rounded-xl border border-border-divider bg-card-panel text-sub transition-colors hover:text-primary-cyan active:scale-95 touch-manipulation ${FOCUS}`}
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
              className={`relative grid size-9 cursor-pointer place-items-center rounded-xl border border-border-divider bg-card-panel text-sub transition-colors hover:text-primary-cyan active:scale-95 touch-manipulation ${FOCUS}`}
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
              aria-label="My Profile"
              className={`relative grid size-9 place-items-center rounded-full active:scale-95 touch-manipulation ${FOCUS}`}
            >
              <UserAvatar
                src={photoUrl}
                name={displayName}
                className="size-8 rounded-full text-xs"
              />
              <span className="absolute bottom-0.5 right-0.5 size-2 rounded-full border border-app-bg bg-available" />
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Navigation Bar"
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
                className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 transition-colors ${FOCUS} ${
                  active ? "font-semibold text-primary-cyan" : "text-sub hover:text-main"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="mobileActiveTabStaff"
                    className="absolute inset-0 rounded-lg bg-primary-cyan/10"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                  />
                )}
                <Icon
                  size={19}
                  weight={active ? "fill" : "regular"}
                  className="z-10"
                  aria-hidden="true"
                />
                <span className="z-10 text-[10px] tracking-tight">{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="More navigation options"
            className={`relative flex flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 transition-colors ${FOCUS} ${
              isMoreActive || mobileMenuOpen
                ? "font-semibold text-primary-cyan"
                : "text-sub hover:text-main"
            }`}
          >
            {isMoreActive && (
              <motion.div
                layoutId="mobileActiveTabStaff"
                className="absolute inset-0 rounded-lg bg-primary-cyan/10"
                transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
              />
            )}
            <DotsNine
              size={19}
              weight={isMoreActive ? "bold" : "regular"}
              className="z-10"
              aria-hidden="true"
            />
            <span className="z-10 text-[10px] tracking-tight">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Menu Sheet */}
      <Sheet
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Workspace Menu"
      >
        <div className="space-y-4">
          <AccountCard
            photoUrl={photoUrl}
            displayName={displayName}
            userHandle={userHandle}
            roleBadgeClass={roleBadgeClass}
            role={role}
          />

          <div className="grid grid-cols-2 gap-2">
            {mobileDrawerItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold transition-colors ${FOCUS} ${
                    active
                      ? "border-primary-cyan/40 bg-primary-cyan/10 text-primary-cyan"
                      : "border-border-divider bg-app-bg/60 text-main hover:border-sub/50"
                  }`}
                >
                  <Icon
                    size={17}
                    weight={active ? "fill" : "regular"}
                    className={active ? "text-primary-cyan" : "text-sub"}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-border-divider pt-3">
            {(!isStandalone || permissionStatus !== "granted") && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (!isStandalone) {
                    triggerInstallApp();
                  } else {
                    requestPermission();
                  }
                }}
                className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary-cyan/30 bg-primary-cyan/10 px-3 text-xs font-semibold text-primary-cyan transition-colors hover:bg-primary-cyan/20 ${FOCUS}`}
              >
                <DeviceMobile size={16} weight="bold" aria-hidden="true" />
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
                setMobileMenuOpen(false);
                setLogoutModalOpen(true);
              }}
              className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-occupied/25 bg-occupied/10 px-3 text-xs font-semibold text-occupied transition-colors hover:bg-occupied/20 ${FOCUS}`}
            >
              <SignOut size={16} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </Sheet>

      <ConfirmModal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleLogout}
        title="Sign Out"
        message="Are you sure you want to sign out of your account?"
        confirmText="Sign Out"
        danger={true}
      />
    </>
  );
}
