// src/pages/admin/UserManagementPage.jsx
import { useState, useEffect, useId, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Archive,
  ArrowCounterClockwise,
  PencilSimple,
  MagnifyingGlass,
  DotsThreeVertical,
  Eye,
  EyeSlash,
  X,
  ArrowClockwise,
} from "@phosphor-icons/react";
import { userService } from "../../services/userService";
import { useSocket } from "../../context/SocketContext";
import { notify } from "../../utils/toastController";
import Sheet, { INPUT_CLASS, PRIMARY_BTN, FOCUS } from "../../components/ui/Sheet";
import Dropdown from "../../components/ui/Dropdown";
import Select from "../../components/ui/Select";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Loader from "../../components/ui/Loader";
import Tooltip from "../../components/ui/Tooltip";
import StaffProfileModal from "../../components/ui/StaffProfileModal";

const ROLE_FILTERS = [
  { value: "all", label: "Active Directory" },
  { value: "admin", label: "Admins" },
  { value: "operator", label: "Operators" },
  { value: "archived", label: "Archive" },
];

const EMPTY_FORM = {
  name: "",
  username: "",
  email: "",
  password: "",
  role: "operator",
};

const FALLBACK_AVATAR_STYLES = [
  "border-primary-cyan/30 bg-primary-cyan/12 text-primary-cyan",
  "border-fuchsia-400/30 bg-fuchsia-500/12 text-fuchsia-300",
  "border-emerald-400/30 bg-emerald-500/12 text-emerald-300",
  "border-amber-400/30 bg-amber-500/12 text-amber-300",
];

function isAdminOrOwnerRole(role) {
  const r = String(role || "").toLowerCase();
  return r === "admin" || r === "owner";
}

function formatHandle(user) {
  const raw = user?.username || user?.userId || user?.role || "member";
  return `@${String(raw).replace(/^@/, "").toLowerCase()}`;
}

function formatRelativeActive(isoString, isSocketOnline = false, nowMs = Date.now()) {
  if (isSocketOnline) {
    return {
      label: "Online now",
      isOnlineNow: true,
      exact: "Connected via live WebSocket session",
    };
  }
  if (!isoString) {
    return {
      label: "Never active",
      isOnlineNow: false,
      exact: "No activity recorded yet",
    };
  }
  const date = new Date(isoString);
  const ms = date.getTime();
  if (isNaN(ms)) {
    return {
      label: "Never active",
      isOnlineNow: false,
      exact: "No activity recorded yet",
    };
  }

  const diffSec = Math.max(0, Math.floor((nowMs - ms) / 1000));
  const exact = `Last active ${date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })}`;

  if (diffSec < 60) {
    return { label: "Last active just now", isOnlineNow: false, exact };
  }
  if (diffSec < 3600) {
    return {
      label: `Last active ${Math.floor(diffSec / 60)}m ago`,
      isOnlineNow: false,
      exact,
    };
  }
  if (diffSec < 86400) {
    return {
      label: `Last active ${Math.floor(diffSec / 3600)}h ago`,
      isOnlineNow: false,
      exact,
    };
  }
  const days = Math.floor(diffSec / 86400);
  if (days === 1) {
    return { label: "Last active yesterday", isOnlineNow: false, exact };
  }
  if (days < 30) {
    return { label: `Last active ${days}d ago`, isOnlineNow: false, exact };
  }
  return {
    label: `Last active ${date.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
    })}`,
    isOnlineNow: false,
    exact,
  };
}

function Avatar({ photoUrl, name, sizeClass = "size-10" }) {
  const [imgErr, setImgErr] = useState(false);
  const initial = (name?.trim()?.[0] || "?").toUpperCase();
  const colorStyle =
    FALLBACK_AVATAR_STYLES[
      name ? name.charCodeAt(0) % FALLBACK_AVATAR_STYLES.length : 0
    ];

  return (
    <span
      className={`grid ${sizeClass} shrink-0 place-items-center overflow-hidden rounded-full border ${
        photoUrl && !imgErr ? "border-white/[0.12] bg-[#070910]" : colorStyle
      }`}
    >
      {photoUrl && !imgErr ? (
        <img
          src={photoUrl}
          alt={name || "Team member"}
          onError={() => setImgErr(true)}
          className="size-full object-cover"
        />
      ) : (
        <span className="font-mono text-xs font-bold">{initial}</span>
      )}
    </span>
  );
}

function RoleBadge({ role }) {
  const isAdmin = isAdminOrOwnerRole(role);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold capitalize ${
        isAdmin
          ? "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan"
          : "border-white/[0.08] bg-white/[0.04] text-sub"
      }`}
    >
      {role || "operator"}
    </span>
  );
}

function StatusToggle({ checked, onChange, label }) {
  return (
    <Tooltip content={checked ? "Tap to revoke access" : "Tap to grant access"} position="top">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
          onChange();
        }}
        className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 touch-manipulation ${FOCUS} ${
          checked
            ? "border-emerald-400/50 bg-emerald-400"
            : "border-white/[0.12] bg-[#070910]"
        }`}
      >
        <motion.span
          aria-hidden="true"
          className={`inline-block size-3.5 rounded-full shadow ${
            checked ? "bg-[#05070E]" : "bg-sub"
          }`}
          animate={{ x: checked ? 20 : 3 }}
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
        />
      </button>
    </Tooltip>
  );
}

function UserFormSheet({ isOpen, onClose, editingUser, onSaved }) {
  const nameId = useId();
  const usernameId = useId();
  const roleId = useId();
  const emailId = useId();
  const passwordId = useId();

  const [formData, setFormData] = useState(() =>
    editingUser
      ? {
          name: editingUser.name || "",
          username: editingUser.username || "",
          email: editingUser.email || "",
          password: "",
          role: editingUser.role || "operator",
        }
      : EMPTY_FORM
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) =>
    setFormData((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = { ...formData };
      if (editingUser && !payload.password) delete payload.password;

      if (editingUser) {
        await userService.updateUser(editingUser._id, payload);
        notify.success(`Updated ${payload.name}`);
      } else {
        await userService.createUser(payload);
        notify.success(`Created account for ${payload.name}`);
      }
      onSaved();
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to save account details");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={editingUser ? "Edit Member" : "Add Team Member"}
      footer={
        <button
          type="submit"
          form="user-form"
          disabled={submitting}
          className={PRIMARY_BTN}
        >
          {submitting
            ? "Saving…"
            : editingUser
            ? "Save Changes"
            : "Create Member"}
        </button>
      }
    >
      <form id="user-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor={nameId}
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Display Name
          </label>
          <input
            id={nameId}
            type="text"
            required
            autoComplete="name"
            value={formData.name}
            onChange={set("name")}
            placeholder="e.g., Joyal"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={usernameId}
              className="mb-1.5 block text-xs font-medium text-main"
            >
              Handle (@username)
            </label>
            <input
              id={usernameId}
              type="text"
              required
              disabled={Boolean(editingUser)}
              autoComplete="off"
              autoCapitalize="none"
              value={formData.username}
              onChange={set("username")}
              placeholder="dev"
              className={`${INPUT_CLASS} font-mono disabled:cursor-not-allowed disabled:opacity-50`}
            />
          </div>

          <div>
            <label
              htmlFor={roleId}
              className="mb-1.5 block text-xs font-medium text-main"
            >
              Workspace Role
            </label>
            <Select
              id={roleId}
              value={formData.role}
              onChange={(val) => setFormData((f) => ({ ...f, role: val }))}
              options={[
                { value: "operator", label: "Operator" },
                { value: "admin", label: "Admin" },
              ]}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={emailId}
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Email <span className="font-normal text-sub">(optional)</span>
          </label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            value={formData.email}
            onChange={set("email")}
            placeholder="member@thegridgaming.fun"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor={passwordId}
            className="mb-1.5 block text-xs font-medium text-main"
          >
            {editingUser ? (
              <>
                New Password{" "}
                <span className="font-normal text-sub">
                  (leave blank to keep current)
                </span>
              </>
            ) : (
              "Password"
            )}
          </label>
          <div className="relative">
            <input
              id={passwordId}
              type={showPassword ? "text" : "password"}
              required={!editingUser}
              autoComplete="new-password"
              value={formData.password}
              onChange={set("password")}
              placeholder="••••••••"
              className={`${INPUT_CLASS} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className={`absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-sub transition-colors hover:text-main touch-manipulation ${FOCUS}`}
            >
              {showPassword ? (
                <EyeSlash size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </form>
    </Sheet>
  );
}

export default function UserManagementPage() {
  const socketCtx = useSocket();
  const socket = socketCtx?.socket;
  const onlineUserSet = useMemo(
    () => socketCtx?.onlineUserSet || new Set(),
    [socketCtx?.onlineUserSet]
  );

  const [users, setUsers] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [selectedProfile, setSelectedProfile] = useState(null);

  // Live 30s ticker so relative "Last active Xm ago" labels stay fresh
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const fetchUsers = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      const data = await userService.getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      notify.error(
        err.response?.data?.message || "Failed to load team accounts"
      );
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Subscribe directly to socket presence changes (login / logout) & global refresh
  useEffect(() => {
    const onGlobalRefresh = () => fetchUsers(true);
    window.addEventListener("grid:refresh-app", onGlobalRefresh);

    if (!socket) {
      return () => {
        window.removeEventListener("grid:refresh-app", onGlobalRefresh);
      };
    }

    const onPresenceChange = (payload) => {
      if (!payload?.userId) return;
      setUsers((prev) =>
        prev.map((u) =>
          String(u._id) === String(payload.userId)
            ? {
                ...u,
                isOnline: Boolean(payload.isOnline),
                lastActiveAt:
                  payload.lastActiveAt || new Date().toISOString(),
              }
            : u
        )
      );
    };
    socket.on("user_presence_changed", onPresenceChange);
    return () => {
      window.removeEventListener("grid:refresh-app", onGlobalRefresh);
      socket.off("user_presence_changed", onPresenceChange);
    };
  }, [socket, fetchUsers]);

  useEffect(() => {
    let active = true;
    userService
      .getUsers()
      .then((data) => {
        if (active) setUsers(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) {
          notify.error(
            err.response?.data?.message || "Failed to load team accounts"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openCreate = () => {
    setEditingUser(null);
    setFormOpen(true);
  };
  const openEdit = (user) => {
    setEditingUser(user);
    setFormOpen(true);
  };
  const handleSaved = () => {
    setFormOpen(false);
    setEditingUser(null);
    fetchUsers(true);
  };

  const handleToggleStatus = async (user) => {
    if (isAdminOrOwnerRole(user.role)) return;
    try {
      await userService.toggleUserStatus(user._id);
      notify.success(`Access updated for ${formatHandle(user)}`);
      fetchUsers(true);
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to toggle access");
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;
    const isRestoring = Boolean(archiveTarget.isArchived);
    try {
      await userService.toggleArchiveUser(archiveTarget._id, !isRestoring);
      notify.success(
        isRestoring
          ? `Restored ${formatHandle(archiveTarget)} to active directory`
          : `Archived ${formatHandle(archiveTarget)}`
      );
      fetchUsers(true);
    } catch (err) {
      notify.error(
        err.response?.data?.message || "Failed to update archive status"
      );
    } finally {
      setArchiveTarget(null);
    }
  };

  const handleDirectArchiveToggle = async (member, nextArchivedState) => {
    try {
      await userService.toggleArchiveUser(member._id, nextArchivedState);
      notify.success(
        nextArchivedState
          ? `Archived ${formatHandle(member)}`
          : `Restored ${formatHandle(member)} to active directory`
      );
      fetchUsers(true);
    } catch (err) {
      notify.error(
        err.response?.data?.message || "Failed to update archive status"
      );
    }
  };

  const {
    activeTotalCount,
    adminCount,
    operatorCount,
    activeOperatorCount,
    onlineOperatorCount,
    archiveCount,
  } = useMemo(() => {
    const activeMembers = users.filter((u) => !u.isArchived);
    const admins = activeMembers.filter((u) => isAdminOrOwnerRole(u.role));
    const operators = activeMembers.filter((u) => !isAdminOrOwnerRole(u.role));
    const activeOps = operators.filter((u) => u.isActive !== false);
    const onlineOps = operators.filter(
      (u) => onlineUserSet.has(String(u._id)) || u.isOnline
    );
    const archivedOrDormant = users.filter(
      (u) => u.isArchived || u.isInactiveTwoMonths
    );
    return {
      activeTotalCount: activeMembers.length,
      adminCount: admins.length,
      operatorCount: operators.length,
      activeOperatorCount: activeOps.length,
      onlineOperatorCount: onlineOps.length,
      archiveCount: archivedOrDormant.length,
    };
  }, [users, onlineUserSet]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        u.name?.toLowerCase().includes(q) ||
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (roleFilter === "archived") {
        return Boolean(u.isArchived || u.isInactiveTwoMonths);
      }

      if (u.isArchived) return false;

      const isElevated = isAdminOrOwnerRole(u.role);
      const matchesRole =
        roleFilter === "all" ||
        (roleFilter === "admin" && isElevated) ||
        (roleFilter === "operator" && !isElevated);

      return matchesRole;
    });
  }, [users, searchQuery, roleFilter]);

  const rowActions = (user) => [
    {
      label: "View Profile",
      onClick: () => setSelectedProfile(user),
    },
    {
      label: "Edit Member",
      icon: <PencilSimple size={14} />,
      onClick: () => openEdit(user),
    },
    { type: "divider" },
    user.isArchived
      ? {
          label: "Restore Member",
          icon: <ArrowCounterClockwise size={14} />,
          onClick: () => handleDirectArchiveToggle(user, false),
        }
      : {
          label: "Archive Member",
          icon: <Archive size={14} />,
          danger: true,
          onClick: () => setArchiveTarget(user),
        },
  ];

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Vercel / iOS Top Bar */}
      <div className="flex flex-col gap-3.5 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Team Members
            </h1>
            <span className="rounded-full border border-white/[0.08] bg-[#0b0e17] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-sub">
              {users.length}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Workspace directory, `@username` handles, and operator activity telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchUsers(true)}
            title="Refresh team directory"
            aria-label="Refresh team directory"
            className={`grid size-8.5 cursor-pointer place-items-center rounded-xl border border-white/[0.08] bg-[#0b0e17] text-sub transition-all hover:border-white/[0.16] hover:text-main active:scale-95 ${FOCUS}`}
          >
            <ArrowClockwise
              size={15}
              className={refreshing ? "animate-spin text-primary-cyan" : ""}
            />
          </button>

          <button
            type="button"
            onClick={openCreate}
            className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] ${FOCUS}`}
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Vercel 1px Hairline Summary Ledger */}
      <section
        aria-label="Team summary"
        className="grid grid-cols-2 divide-x divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:grid-cols-4 sm:divide-y-0"
      >
        <div className="p-3.5 sm:p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Active Directory
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-main sm:text-2xl">
            {activeTotalCount}
          </p>
        </div>

        <div className="p-3.5 sm:p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Admins &amp; Owners
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-primary-cyan sm:text-2xl">
            {adminCount}
          </p>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
              Floor Operators
            </span>
            {onlineOperatorCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.2 font-mono text-[9px] font-bold text-emerald-300">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {onlineOperatorCount} live
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-400 sm:text-2xl">
            {activeOperatorCount}
            <span className="ml-1 text-xs font-normal text-sub">
              / {operatorCount}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setRoleFilter((prev) => (prev === "archived" ? "all" : "archived"))
          }
          className="cursor-pointer p-3.5 text-left transition-colors hover:bg-white/[0.02] sm:p-4"
        >
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Archive &amp; Dormant
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-400 sm:text-2xl">
            {archiveCount}
          </p>
        </button>
      </section>

      {/* Search + iOS Segmented Role Switcher */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <MagnifyingGlass
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
          />
          <input
            type="search"
            placeholder="Search by name, @username, or email…"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`h-9.5 w-full rounded-xl border border-white/[0.08] bg-[#0b0e17] pl-9.5 pr-9 text-xs text-main placeholder:text-sub/60 transition-colors focus:border-white/[0.2] focus:outline-none ${FOCUS}`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-sub hover:text-main"
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* iOS Segmented Role Filter */}
        <div
          role="tablist"
          aria-label="Filter by role"
          className="inline-flex flex-wrap items-center gap-0.5 self-start rounded-xl border border-white/[0.08] bg-[#090c14] p-1 sm:self-auto"
        >
          {ROLE_FILTERS.map((r) => {
            const active = roleFilter === r.value;
            return (
              <button
                key={r.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRoleFilter(r.value)}
                className={`relative flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  active ? "text-main" : "text-sub hover:text-main"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="teamRoleFilterPill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-lg border border-white/[0.1] bg-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]"
                  />
                )}
                <span className="relative z-10">{r.label}</span>
                {r.value === "archived" && archiveCount > 0 && (
                  <span className="relative z-10 rounded-full border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.2 font-mono text-[9px] font-bold text-amber-300">
                    {archiveCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Directory List / Table */}
      {loading ? (
        <Loader variant="skeleton-table" lines={5} text="Loading team members..." />
      ) : filteredUsers.length === 0 ? (
        <div className="flex flex-col items-center justify-center space-y-2 rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17] p-12 text-center">
          <p className="text-sm font-semibold text-main">No team members found</p>
          <p className="max-w-xs text-xs text-sub">
            {searchQuery || roleFilter !== "all"
              ? "No members match your current filter."
              : "Add your first team member to get started."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
          {/* Desktop Column Header */}
          <div className="hidden grid-cols-12 items-center border-b border-white/[0.06] bg-[#070910] px-5 py-2.5 font-mono text-[10px] uppercase tracking-wider text-sub md:grid">
            <div className="col-span-5">Profile &amp; Handle</div>
            <div className="col-span-2">Role</div>
            <div className="col-span-3">Last Active</div>
            <div className="col-span-2 text-right">Access / Actions</div>
          </div>

          <div className="divide-y divide-white/[0.06]">
            <AnimatePresence initial={false}>
              {filteredUsers.map((member) => {
                const isElevated = isAdminOrOwnerRole(member.role);
                const handle = formatHandle(member);
                const isSocketOnline =
                  !isElevated &&
                  (onlineUserSet.has(String(member._id)) ||
                    Boolean(member.isOnline));
                const activity = !isElevated
                  ? formatRelativeActive(
                      member.lastActiveAt,
                      isSocketOnline,
                      nowMs
                    )
                  : null;

                return (
                  <motion.div
                    key={member._id}
                    layout
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    onClick={() => setSelectedProfile(member)}
                    className="group cursor-pointer px-4 py-3.5 transition-colors hover:bg-white/[0.02] sm:px-5"
                  >
                    {/* Desktop & Mobile Unified Row */}
                    <div className="flex items-center justify-between gap-3 md:grid md:grid-cols-12">
                      {/* Col 1: Avatar + @handle + Name/Email */}
                      <div className="flex min-w-0 items-center gap-3 md:col-span-5">
                        <div className="relative shrink-0">
                          <Avatar
                            photoUrl={member.photoUrl}
                            name={member.name || member.username}
                          />
                          {/* Online indicator dot ONLY for non-admin/non-owner operators */}
                          {!isElevated && activity?.isOnlineNow && (
                            <span
                              title="Active now"
                              className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-[#0b0e17] bg-emerald-400"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate font-mono text-xs font-bold text-main">
                              {handle}
                            </span>
                            <span className="truncate text-xs text-sub">
                              · {member.name}
                            </span>
                            {member.isArchived && (
                              <span className="inline-flex items-center rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-rose-300">
                                Archived
                              </span>
                            )}
                            {!member.isArchived && member.isInactiveTwoMonths && (
                              <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-amber-300">
                                Inactive 60d+
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-sub/80">
                            {member.email || "No email linked"}
                            {!isElevated && member.sessionsLogged > 0 && (
                              <span className="ml-2 text-sub">
                                · {member.sessionsLogged} sessions logged
                              </span>
                            )}
                          </p>

                          {/* Mobile-Only Operator Last Active Subline (Hidden for Admins/Owners) */}
                          {!isElevated && activity && (
                            <div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] md:hidden">
                              <span
                                className={`size-1.5 rounded-full ${
                                  activity.isOnlineNow
                                    ? "bg-emerald-400 animate-pulse"
                                    : "bg-white/25"
                                }`}
                              />
                              <span
                                className={
                                  activity.isOnlineNow
                                    ? "font-semibold text-emerald-400"
                                    : "text-sub"
                                }
                              >
                                {activity.label}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Col 2: Role Pill */}
                      <div className="hidden md:col-span-2 md:block">
                        <RoleBadge role={member.role} />
                      </div>

                      {/* Col 3: Last Active (Strictly hidden for Admins & Owners) */}
                      <div className="hidden md:col-span-3 md:block">
                        {!isElevated && activity ? (
                          <div title={activity.exact}>
                            <div className="flex items-center gap-1.5 font-mono text-xs">
                              <span
                                className={`size-1.5 rounded-full ${
                                  activity.isOnlineNow
                                    ? "bg-emerald-400 animate-pulse"
                                    : "bg-white/25"
                                }`}
                              />
                              <span
                                className={
                                  activity.isOnlineNow
                                    ? "font-semibold text-emerald-400"
                                    : "text-main"
                                }
                              >
                                {activity.label}
                              </span>
                            </div>
                            <p className="mt-0.5 font-mono text-[10px] text-sub">
                              {activity.exact}
                            </p>
                          </div>
                        ) : (
                          <span className="font-mono text-[11px] text-sub/40">
                            -
                          </span>
                        )}
                      </div>

                      {/* Col 4: Access Toggle (Operators only) + Actions Dropdown */}
                      <div
                        className="flex shrink-0 items-center justify-end gap-2.5 md:col-span-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="md:hidden">
                          <RoleBadge role={member.role} />
                        </div>

                        {/* Quick Archive / Restore CTA or StatusToggle */}
                        {member.isArchived ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleDirectArchiveToggle(member, false)
                            }
                            className={`inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 font-mono text-[10px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-400/20 ${FOCUS}`}
                          >
                            <ArrowCounterClockwise size={12} weight="bold" />
                            <span>Restore</span>
                          </button>
                        ) : roleFilter === "archived" &&
                          member.isInactiveTwoMonths ? (
                          <button
                            type="button"
                            onClick={() => setArchiveTarget(member)}
                            className={`inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 font-mono text-[10px] font-semibold text-amber-300 transition-colors hover:bg-amber-400/20 ${FOCUS}`}
                          >
                            <Archive size={12} weight="bold" />
                            <span>Archive</span>
                          </button>
                        ) : (
                          !isElevated && (
                            <StatusToggle
                              checked={member.isActive !== false}
                              onChange={() => handleToggleStatus(member)}
                              label={`Toggle access for ${handle}`}
                            />
                          )
                        )}

                        <Dropdown
                          align="right"
                          trigger={
                            <button
                              type="button"
                              aria-label="Member options"
                              className={`grid size-8 cursor-pointer place-items-center rounded-lg border border-transparent text-sub transition-colors hover:border-white/[0.08] hover:bg-[#070910] hover:text-main touch-manipulation ${FOCUS}`}
                            >
                              <DotsThreeVertical
                                size={16}
                                weight="bold"
                                aria-hidden="true"
                              />
                            </button>
                          }
                          items={rowActions(member)}
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}

      <StaffProfileModal
        isOpen={Boolean(selectedProfile)}
        onClose={() => setSelectedProfile(null)}
        staff={selectedProfile}
      />

      <UserFormSheet
        key={editingUser?._id || (formOpen ? "new-member" : "closed")}
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingUser(null);
        }}
        editingUser={editingUser}
        onSaved={handleSaved}
      />

      <ConfirmModal
        isOpen={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchiveConfirm}
        title="Archive Team Member"
        message={`Move ${
          archiveTarget ? formatHandle(archiveTarget) : "this member"
        } to the workspace archive? Their account login will be revoked while all historical session logs and task links remain safely preserved.`}
        confirmText="Archive Member"
        danger
      />
    </div>
  );
}
