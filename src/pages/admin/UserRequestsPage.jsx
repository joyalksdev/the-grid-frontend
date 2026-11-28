// src/pages/admin/UserRequestsPage.jsx
import { useState, useEffect, useCallback } from "react";
import {
  Copy,
  Check,
  Trash,
  CheckCircle,
  XCircle,
  ArrowClockwise,
} from "@phosphor-icons/react";
import { userService } from "../../services/userService";
import { socket } from "../../services/socket";
import { notify } from "../../utils/toastController";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Loader from "../../components/ui/Loader";

export default function UserRequestsPage() {
  const [selectedRole, setSelectedRole] = useState("staff");
  const [expiryHours, setExpiryHours] = useState("24");
  const [generatedLink, setGeneratedLink] = useState("");
  const [copied, setCopied] = useState(false);

  const [pendingRequests, setPendingRequests] = useState([]);
  const [activeInvites, setActiveInvites] = useState([]);

  const [loadingPending, setLoadingPending] = useState(true);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const fetchPendingRequests = useCallback(async (silent = false) => {
    if (!silent) setLoadingPending(true);
    try {
      const response = await userService.getUsers({ status: "inactive" });
      const data = response?.users || response?.data || response || [];
      const filtered = Array.isArray(data)
        ? data.filter((u) => u.status === "inactive" || !u.isActive)
        : [];
      setPendingRequests(filtered);
    } catch {
      if (!silent) notify.error("Failed to load pending access requests");
    } finally {
      if (!silent) setLoadingPending(false);
    }
  }, []);

  const fetchActiveInvites = useCallback(async (silent = false) => {
    if (!silent) setLoadingInvites(true);
    try {
      const response = await userService.getInvites();
      const data = Array.isArray(response) ? response : response?.data || [];
      setActiveInvites(data);
    } catch {
      // silent
    } finally {
      if (!silent) setLoadingInvites(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      userService.getUsers({ status: "inactive" }).catch(() => []),
      userService.getInvites().catch(() => []),
    ]).then(([usersRes, invitesRes]) => {
      if (!active) return;
      const uData = usersRes?.users || usersRes?.data || usersRes || [];
      setPendingRequests(
        Array.isArray(uData)
          ? uData.filter((u) => u.status === "inactive" || !u.isActive)
          : []
      );
      const iData = Array.isArray(invitesRes)
        ? invitesRes
        : invitesRes?.data || [];
      setActiveInvites(iData);
      setLoadingPending(false);
      setLoadingInvites(false);
    });

    if (socket) {
      const handleUserOnboarded = (data) => {
        notify.success(
          `New request: ${data?.name || "A new user"} completed onboarding`
        );
        fetchPendingRequests(true);
        fetchActiveInvites(true);
      };

      socket.on("user:onboarded", handleUserOnboarded);
      return () => {
        active = false;
        socket.off("user:onboarded", handleUserOnboarded);
      };
    }

    return () => {
      active = false;
    };
  }, [fetchPendingRequests, fetchActiveInvites]);

  const handleGenerateLink = async (e) => {
    e.preventDefault();
    setGenerating(true);

    try {
      const payload = {
        role: selectedRole,
        expiresInHours: Number(expiryHours),
      };
      const res = await userService.inviteUser(payload);

      const inviteUrl = res?.inviteUrl || res?.data?.inviteUrl;
      const inviteObj = res?.invite || res?.data?.invite;

      if (!inviteUrl) {
        throw new Error("Invalid response format from server");
      }

      setGeneratedLink(inviteUrl);
      setCopied(false);

      if (inviteObj) {
        setActiveInvites((prev) => [inviteObj, ...prev]);
      } else {
        fetchActiveInvites(true);
      }

      notify.success("Invite link generated");
    } catch (error) {
      const errMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Failed to generate invite link";
      notify.error(errMessage);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    notify.success("Invite link copied");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApprove = async (userId, name) => {
    setActionLoadingId(userId);
    try {
      await userService.toggleUserStatus(userId);
      setPendingRequests((prev) =>
        prev.filter((r) => (r._id || r.id) !== userId)
      );
      notify.success(`Approved ${name}`);
    } catch (error) {
      const errMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        `Failed to approve ${name}`;
      notify.error(errMessage);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectTarget) return;
    const { userId, name } = rejectTarget;
    setActionLoadingId(userId);
    try {
      await userService.deleteUser(userId);
      setPendingRequests((prev) =>
        prev.filter((r) => (r._id || r.id) !== userId)
      );
      notify.error(`Rejected request from ${name}`);
    } catch (error) {
      const errMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "Failed to reject request";
      notify.error(errMessage);
    } finally {
      setActionLoadingId(null);
      setRejectTarget(null);
    }
  };

  const handleRevokeInvite = async (inviteId) => {
    setActionLoadingId(inviteId);
    try {
      await userService.revokeInvite(inviteId);
      setActiveInvites((prev) =>
        prev.filter((inv) => (inv._id || inv.id) !== inviteId)
      );
      notify.error("Invite token revoked");
    } catch {
      notify.error("Failed to revoke invite token");
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3.5 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
            Invites &amp; Access
          </h1>
          <p className="mt-0.5 text-xs text-sub">
            Single-use onboarding links and pending operator approvals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            fetchPendingRequests(false);
            fetchActiveInvites(false);
          }}
          className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 self-start rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 font-mono text-xs font-semibold text-sub transition-colors hover:border-white/[0.16] hover:text-main active:scale-95 sm:self-auto"
        >
          <ArrowClockwise
            size={14}
            className={
              loadingPending || loadingInvites
                ? "animate-spin text-primary-cyan"
                : ""
            }
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Vercel 1px Hairline Summary Ledger */}
      <section className="grid grid-cols-2 divide-x divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Pending Approvals
          </span>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-300">
            {pendingRequests.length}
          </p>
        </div>
        <div className="p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Active Invite Tokens
          </span>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-primary-cyan">
            {activeInvites.length}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Invite Link Generator */}
        <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5 lg:sticky lg:top-6 lg:col-span-4">
          <div className="border-b border-white/[0.06] pb-3">
            <h2 className="text-sm font-semibold tracking-tight text-main">
              New Invite Link
            </h2>
            <p className="text-xs text-sub">
              Single-use onboarding token for new team members
            </p>
          </div>

          <form onSubmit={handleGenerateLink} className="space-y-3.5">
            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-sub">
                Target Role
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="h-9.5 w-full cursor-pointer rounded-xl border border-white/[0.08] bg-[#070910] px-3 text-xs text-main focus:border-white/[0.2] focus:outline-none"
              >
                <option value="staff">Staff Member</option>
                <option value="operator">Floor Operator</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-sub">
                Expiration Window
              </label>
              <select
                value={expiryHours}
                onChange={(e) => setExpiryHours(e.target.value)}
                className="h-9.5 w-full cursor-pointer rounded-xl border border-white/[0.08] bg-[#070910] px-3 font-mono text-xs text-main focus:border-white/[0.2] focus:outline-none"
              >
                <option value="12">12 Hours</option>
                <option value="24">24 Hours (1 Day)</option>
                <option value="72">72 Hours (3 Days)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="flex h-9.5 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] disabled:opacity-50"
            >
              {generating ? "Generating..." : "Create Registration Link"}
            </button>
          </form>

          {generatedLink && (
            <div className="space-y-2 rounded-xl border border-primary-cyan/30 bg-[#070910] p-3">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="font-bold text-primary-cyan">
                  Ready to Share
                </span>
                <span className="text-sub">TTL: {expiryHours}h</span>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={generatedLink}
                  onFocus={(e) => e.target.select()}
                  className="h-8.5 w-full truncate rounded-lg border border-white/[0.08] bg-[#0b0e17] px-2.5 font-mono text-[11px] text-main focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`grid size-8.5 shrink-0 cursor-pointer place-items-center rounded-lg border transition-colors ${
                    copied
                      ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
                      : "border-white/[0.08] bg-[#0b0e17] text-main hover:border-white/[0.18]"
                  }`}
                  title="Copy Link"
                >
                  {copied ? (
                    <Check size={15} weight="bold" />
                  ) : (
                    <Copy size={15} />
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Pending Requests & Active Tokens */}
        <div className="space-y-5 lg:col-span-8">
          {/* Pending Access Requests */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5">
            <div className="flex items-center justify-between pb-3">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-main">
                  Pending Access Requests
                </h2>
                <p className="text-xs text-sub">
                  Accounts that completed onboarding and await authorization
                </p>
              </div>
              <span className="rounded-full bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] font-bold text-sub">
                {pendingRequests.length}
              </span>
            </div>

            {loadingPending ? (
              <Loader
                variant="skeleton-table"
                lines={3}
                text="Loading pending requests..."
              />
            ) : pendingRequests.length === 0 ? (
              <div className="rounded-xl border border-white/[0.06] bg-[#070910] py-8 text-center">
                <p className="text-xs font-medium text-main">
                  No pending requests
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-sub">
                  New onboarded staff accounts will appear here automatically
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
                {pendingRequests.map((req) => {
                  const reqId = req._id || req.id;
                  const isProcessing = actionLoadingId === reqId;
                  const handle = req.username
                    ? `@${req.username}`
                    : req.email || "new_member";

                  return (
                    <div
                      key={reqId}
                      className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-white/[0.12] bg-[#0b0e17] font-mono text-xs font-bold text-primary-cyan">
                          {req.photoUrl || req.avatar ? (
                            <img
                              src={req.photoUrl || req.avatar}
                              alt={req.name}
                              className="size-full object-cover"
                            />
                          ) : (
                            (req.name?.charAt(0) || "U").toUpperCase()
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-main">
                              {handle}
                            </span>
                            <span className="text-xs text-sub">
                              · {req.name || "Unnamed"}
                            </span>
                            <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.2 font-mono text-[9px] font-semibold capitalize text-sub">
                              {req.role || "staff"}
                            </span>
                          </div>

                          <p className="mt-0.5 truncate font-mono text-[11px] text-sub">
                            {req.email || "No email"}
                            {req.phone ? ` · ${req.phone}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleApprove(reqId, req.name)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-400/15 px-3 font-mono text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-400/25 disabled:opacity-50"
                        >
                          <CheckCircle size={14} weight="bold" />
                          <span>Approve</span>
                        </button>

                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() =>
                            setRejectTarget({ userId: reqId, name: req.name })
                          }
                          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-rose-500/15 px-3 font-mono text-xs font-bold text-rose-300 transition-colors hover:bg-rose-500/25 disabled:opacity-50"
                        >
                          <XCircle size={14} weight="bold" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Generated Tokens */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-5">
            <div className="flex items-center justify-between pb-3">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-main">
                  Active Tokens
                </h2>
                <p className="text-xs text-sub">
                  Unclaimed single-use onboarding tokens
                </p>
              </div>
              <span className="rounded-full bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] font-bold text-sub">
                {activeInvites.length}
              </span>
            </div>

            {loadingInvites ? (
              <Loader
                variant="skeleton-table"
                lines={2}
                text="Loading active tokens..."
              />
            ) : activeInvites.length === 0 ? (
              <div className="rounded-xl border border-white/[0.06] bg-[#070910] py-7 text-center font-mono text-xs text-sub">
                No active invite tokens
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#070910]">
                {activeInvites.map((inv) => {
                  const invId = inv._id || inv.id;
                  const isRevoking = actionLoadingId === invId;

                  return (
                    <div
                      key={invId}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-bold text-main">
                          {inv.token}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-sub">
                          Role:{" "}
                          <strong className="capitalize text-primary-cyan">
                            {inv.role}
                          </strong>{" "}
                          · Expires{" "}
                          {inv.expiresAt
                            ? new Date(inv.expiresAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "24h"}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isRevoking}
                        onClick={() => handleRevokeInvite(invId)}
                        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-400 transition-colors hover:bg-rose-500/20 disabled:opacity-50"
                        title="Revoke Invite Token"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleRejectConfirm}
        title="Reject Access Request"
        message={`Reject and remove the access request from ${
          rejectTarget?.name || "this user"
        }?`}
        confirmText="Reject"
        danger
      />
    </div>
  );
}
