// src/pages/Profile.jsx
import { useState, useRef, useEffect, useId } from "react";
import {
  Camera,
  PencilSimple,
  ArrowsDownUp,
  Key,
  Copy,
  Check,
} from "@phosphor-icons/react";
import { useAuth } from "../context/AuthContext";
import { userService } from "../services/userService";
import Sheet, { INPUT_CLASS, PRIMARY_BTN } from "../components/ui/Sheet";
import { notify } from "../utils/toastController";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan focus-visible:ring-offset-1 focus-visible:ring-offset-app-bg";

const initialsOf = (name) => (name?.trim()?.[0] || "U").toUpperCase();

function isAdminOrOwnerRole(role) {
  const r = String(role || "").toLowerCase();
  return r === "admin" || r === "owner";
}

const compressAvatarImage = (file, maxDimension = 800, quality = 0.88) => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image file."));
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        let { width, height } = img;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Failed to process image compression"));
              return;
            }

            const compressedFile = new File(
              [blob],
              file.name.replace(/\.[^/.]+$/, "") + ".webp",
              { type: "image/webp", lastModified: Date.now() }
            );

            resolve({
              compressedFile,
              originalSizeKb: (file.size / 1024).toFixed(1),
              compressedSizeKb: (blob.size / 1024).toFixed(1),
              savingsPct: Math.round((1 - blob.size / file.size) * 100),
            });
          },
          "image/webp",
          quality
        );
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

function Avatar({ src, name, size = "24px", onError }) {
  const [broken, setBroken] = useState(false);
  const showImage = src && !broken;

  return (
    <div
      className="grid size-full place-items-center overflow-hidden rounded-full bg-[#070910] select-none"
      style={{ fontSize: size }}
    >
      {showImage ? (
        <img
          src={src}
          alt={name || "Avatar"}
          className="size-full object-cover"
          onError={() => {
            setBroken(true);
            onError?.();
          }}
        />
      ) : (
        <span className="font-mono font-bold text-primary-cyan">
          {initialsOf(name)}
        </span>
      )}
    </div>
  );
}

function DetailRow({ label, value, isMono = false, badge, copyable = false }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <dt className="text-xs font-medium text-sub">{label}</dt>
      <dd className="flex min-w-0 items-center gap-2 sm:justify-end">
        <span
          className={`truncate text-xs font-medium text-main ${
            isMono ? "font-mono" : ""
          }`}
        >
          {value || <span className="font-normal text-sub/60">Not set</span>}
        </span>
        {copyable && value && (
          <button
            type="button"
            onClick={handleCopy}
            title="Copy value"
            className="grid size-6 cursor-pointer place-items-center rounded-md text-sub transition-colors hover:bg-white/[0.05] hover:text-main"
          >
            {copied ? (
              <Check size={12} className="text-available" />
            ) : (
              <Copy size={12} />
            )}
          </button>
        )}
        {badge}
      </dd>
    </div>
  );
}

function EditProfileSheet({ isOpen, onClose, user, avatarUrl, onSave }) {
  const nameId = useId();
  const usernameId = useId();
  const phoneId = useId();
  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);

  const [name, setName] = useState(() => user?.name || "");
  const [username, setUsername] = useState(() => user?.username || "");
  const [phone, setPhone] = useState(() => user?.phone || "");
  const [preview, setPreview] = useState(
    () => avatarUrl || user?.photoUrl || null
  );
  const [file, setFile] = useState(null);

  const [compressing, setCompressing] = useState(false);
  const [compressionStats, setCompressionStats] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(
    () => () =>
      objectUrlRef.current && URL.revokeObjectURL(objectUrlRef.current),
    []
  );

  const handlePickFile = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setCompressing(true);
    setCompressionStats(null);

    try {
      const result = await compressAvatarImage(rawFile);

      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      const url = URL.createObjectURL(result.compressedFile);
      objectUrlRef.current = url;

      setFile(result.compressedFile);
      setPreview(url);
      setCompressionStats(result);
      notify.success(`Photo compressed (${result.savingsPct}% saved)`);
    } catch (err) {
      notify.error(err.message || "Failed to compress image");
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (compressing) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("username", username.toLowerCase().replace(/\s+/g, ""));
      formData.append("phone", phone.trim());
      if (file) {
        formData.append("avatar", file);
      }

      await onSave(formData);
      onClose();
    } catch (err) {
      notify.error(
        err.response?.data?.message || err.message || "Failed to update profile"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Profile"
      description="Update your display name, @username handle, and profile photo."
      footer={
        <button
          type="submit"
          form="edit-profile-form"
          disabled={submitting || compressing}
          className={PRIMARY_BTN}
        >
          {submitting
            ? "Saving..."
            : compressing
            ? "Compressing..."
            : "Save Changes"}
        </button>
      }
    >
      <form id="edit-profile-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-4 rounded-xl border border-white/[0.08] bg-[#070910] p-3.5">
          <div className="relative shrink-0">
            <div className="size-15 rounded-full border border-white/[0.12] bg-[#0b0e17] p-0.5">
              <Avatar src={preview} name={name} size="18px" />
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload photo"
              className={`absolute -bottom-0.5 -right-0.5 grid size-6 cursor-pointer place-items-center rounded-full border border-[#0b0e17] bg-white text-[#05070E] transition-transform hover:scale-105 ${FOCUS}`}
            >
              <Camera size={12} weight="bold" />
            </button>
          </div>

          <div className="flex-1 space-y-0.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer text-xs font-semibold text-primary-cyan hover:underline ${FOCUS}`}
            >
              {preview ? "Change Avatar" : "Upload Avatar"}
            </button>
            <p className="text-[11px] text-sub">
              Automatically converted to WebP before upload.
            </p>

            {compressionStats && (
              <div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] font-semibold text-emerald-400">
                <ArrowsDownUp size={11} />
                <span>
                  {compressionStats.originalSizeKb} KB →{" "}
                  {compressionStats.compressedSizeKb} KB (-
                  {compressionStats.savingsPct}%)
                </span>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePickFile}
            className="sr-only"
          />
        </div>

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
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Joyal"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor={usernameId}
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Username Handle
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 font-mono text-xs text-sub">@</span>
            <input
              id={usernameId}
              type="text"
              required
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""))
              }
              placeholder="dev"
              className={`${INPUT_CLASS} pl-7 font-mono`}
            />
          </div>
          <p className="mt-1 text-[11px] text-sub">
            Lowercase letters and numbers only.
          </p>
        </div>

        <div>
          <label
            htmlFor={phoneId}
            className="mb-1.5 block text-xs font-medium text-main"
          >
            Phone Number
          </label>
          <input
            id={phoneId}
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className={`${INPUT_CLASS} font-mono`}
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#070910] p-3 text-xs text-sub">
          <Key size={14} className="shrink-0 text-sub" />
          <span>
            Email address and workspace roles are managed by administrators.
          </span>
        </div>
      </form>
    </Sheet>
  );
}

export default function Profile() {
  const { user, setUser } = useAuth();

  const [avatarUrl, setAvatarUrl] = useState(user?.photoUrl || null);
  const [editOpen, setEditOpen] = useState(false);

  const handleSave = async (formData) => {
    const updatedUser = await userService.updateProfile(formData);
    setAvatarUrl(updatedUser.photoUrl);

    if (setUser) {
      setUser((prev) => ({ ...prev, ...updatedUser }));
    }
    notify.success("Profile updated");
  };

  const userRole = user?.role || "staff";
  const isElevated = isAdminOrOwnerRole(userRole);
  const handle = user?.username
    ? `@${user.username}`
    : `@${(user?.userId || userRole).toLowerCase()}`;

  return (
    <div className="mx-auto max-w-2xl space-y-5 font-body text-main sm:space-y-6">
      {/* Page Title */}
      <div className="flex flex-col justify-between gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
            Account Settings
          </h1>
          <p className="mt-0.5 text-xs text-sub">
            Manage your workspace identity, `@username` handle, and contact details.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className={`inline-flex h-8.5 shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] sm:self-auto ${FOCUS}`}
        >
          <PencilSimple size={13} weight="bold" />
          <span>Edit Profile</span>
        </button>
      </div>

      {/* Primary Profile Card */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-6">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="size-16 rounded-full border border-white/[0.12] bg-[#070910] p-0.5 sm:size-18">
              <Avatar
                src={avatarUrl || user?.photoUrl}
                name={user?.name}
                size="22px"
              />
            </div>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              aria-label="Change avatar"
              className={`absolute -bottom-0.5 -right-0.5 grid size-6 cursor-pointer place-items-center rounded-full border border-[#0b0e17] bg-white text-[#05070E] shadow-sm transition-transform hover:scale-105 ${FOCUS}`}
            >
              <Camera size={12} weight="bold" />
            </button>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate font-mono text-base font-bold text-main sm:text-lg">
                {handle}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold capitalize ${
                  isElevated
                    ? "border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan"
                    : "border-white/[0.08] bg-white/[0.04] text-sub"
                }`}
              >
                {userRole}
              </span>
            </div>

            <p className="truncate text-xs text-sub">
              {user?.name || "Workspace Member"}
            </p>
          </div>
        </div>
      </section>

      {/* Details Hairline Ledger */}
      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <header className="border-b border-white/[0.06] bg-[#070910] px-5 py-3">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
            Workspace Credentials
          </h3>
        </header>

        <dl className="divide-y divide-white/[0.06]">
          <DetailRow
            label="Handle"
            value={handle}
            isMono
            copyable
          />
          <DetailRow
            label="Display Name"
            value={user?.name}
          />
          <DetailRow
            label="Operator ID"
            value={user?.userId || "GRID-STAFF"}
            isMono
            copyable
          />
          <DetailRow
            label="Email Address"
            value={user?.email}
            copyable
          />
          <DetailRow
            label="Phone Number"
            value={user?.phone}
            isMono
          />
          <DetailRow
            label="Workspace Role"
            value={userRole.toUpperCase()}
            isMono
          />
        </dl>
      </section>

      <EditProfileSheet
        key={editOpen ? "edit-open" : "edit-closed"}
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        user={user}
        avatarUrl={avatarUrl || user?.photoUrl}
        onSave={handleSave}
      />
    </div>
  );
}
