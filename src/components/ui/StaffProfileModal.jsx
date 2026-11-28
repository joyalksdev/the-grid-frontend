// src/components/ui/StaffProfileModal.jsx
import Sheet from "./Sheet";

function isAdminOrOwnerRole(role) {
  const r = String(role || "").toLowerCase();
  return r === "admin" || r === "owner";
}

function formatHandle(staff) {
  const raw = staff?.username || staff?.userId || staff?.role || "member";
  return `@${String(raw).replace(/^@/, "").toLowerCase()}`;
}

export default function StaffProfileModal({ isOpen, onClose, staff }) {
  if (!staff) return null;

  const displayName = staff.name || staff.username || "Team Member";
  const handle = formatHandle(staff);
  const initial = (displayName.trim()?.[0] || "S").toUpperCase();
  const isElevated = isAdminOrOwnerRole(staff.role);

  const lastActiveFormatted =
    !isElevated && (staff.lastActiveAt || staff.lastLogin)
      ? new Date(staff.lastActiveAt || staff.lastLogin).toLocaleString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      : null;

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Member Profile"
      description="Workspace identity and role details."
    >
      <div className="space-y-4 py-1">
        {/* Vercel / iOS Profile Card */}
        <div className="flex flex-col items-center rounded-2xl border border-white/[0.08] bg-[#070910] p-6 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
          <div className="grid size-18 place-items-center overflow-hidden rounded-full border border-white/[0.14] bg-[#0b0e17]">
            {staff.photoUrl ? (
              <img
                src={staff.photoUrl}
                alt={displayName}
                className="size-full object-cover"
              />
            ) : (
              <span className="font-mono text-xl font-bold text-primary-cyan">
                {initial}
              </span>
            )}
          </div>

          <p className="mt-3 font-mono text-sm font-bold text-main">{handle}</p>
          <h3 className="mt-0.5 text-xs text-sub">{displayName}</h3>

          <div className="mt-3">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold capitalize ${
                isElevated
                  ? "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan"
                  : "border-white/[0.1] bg-white/[0.04] text-sub"
              }`}
            >
              {staff.role || "operator"}
            </span>
          </div>
        </div>

        {/* Hairline Metadata Ledger */}
        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070910] text-xs">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sub">Handle</span>
            <span className="font-mono font-semibold text-main">{handle}</span>
          </div>

          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sub">Display Name</span>
            <span className="font-medium text-main">{displayName}</span>
          </div>

          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sub">Email</span>
            <span className="font-mono text-main">
              {staff.email || "Not linked"}
            </span>
          </div>

          {/* Activity & Access status shown ONLY for Operators / Staff (hidden for Admins/Owners) */}
          {!isElevated && (
            <>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sub">Last Active</span>
                <span className="font-mono text-main">
                  {lastActiveFormatted || "Never active"}
                </span>
              </div>

              {staff.sessionsLogged !== undefined && (
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-sub">Sessions Logged</span>
                  <span className="font-mono font-bold text-main">
                    {staff.sessionsLogged}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sub">Workspace Access</span>
                <span
                  className={`font-mono font-semibold ${
                    staff.isActive !== false
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {staff.isActive !== false ? "Authorized" : "Revoked"}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </Sheet>
  );
}
