// src/pages/admin/BrandingSettingsPage.jsx - Clean Theme, Logo, Favicon & Home Screen App Icon Studio (with Full-Bleed / No App BG option)
import { useState, useRef } from "react";
import {
  ArrowCounterClockwise,
  BookmarkSimple,
  Check,
  CheckCircle,
  CircleNotch,
  CloudArrowUp,
  Confetti,
  Copy,
  DeviceMobile,
  FloppyDisk,
  Globe,
  ImageSquare,
  LinkSimple,
  MoonStars,
  Prohibit,
  Snowflake,
  Sparkle,
  Trash,
} from "@phosphor-icons/react";
import confetti from "canvas-confetti";
import { useBranding } from "../../context/BrandingContext";
import { brandingService } from "../../services/brandingService";
import { notify } from "../../utils/toastController";
import SeasonalCardDecor from "../../components/common/SeasonalCardDecor";

const MAX_FILE_BYTES = 3 * 1024 * 1024;
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/70";

const THEME_MODES = [
  {
    id: "none",
    label: "Standard",
    detail: "Clean dark UI, no effects",
    occasionName: "",
    iconBgColor: "#05070E",
    icon: MoonStars,
    accent: "text-sub",
  },
  {
    id: "snow",
    label: "Christmas",
    detail: "Interactive snow caps, glass frost & snowfall",
    occasionName: "Christmas Edition",
    iconBgColor: "#0B192C",
    icon: Snowflake,
    accent: "text-sky-300",
  },
  {
    id: "confetti",
    label: "New Year",
    detail: "Confetti burst & champagne glint",
    occasionName: "New Year",
    iconBgColor: "#1B0B1E",
    icon: Confetti,
    accent: "text-fuchsia-300",
  },
  {
    id: "sparkle",
    label: "Diwali",
    detail: "Clean warm gold glow & rising motes",
    occasionName: "Diwali Edition",
    iconBgColor: "#1A1208",
    icon: Sparkle,
    accent: "text-amber-300",
  },
];

const TILE_SWATCHES = [
  { hex: "#05070E", label: "Obsidian" },
  { hex: "#0B192C", label: "Winter Blue" },
  { hex: "#1A1208", label: "Diwali Gold" },
  { hex: "#1B0B1E", label: "New Year Violet" },
  { hex: "#071B15", label: "Pine Green" },
];

function createEmptyAsset() {
  return {
    file: null,
    preview: null,
    urlInput: "",
    reset: false,
    showUrl: false,
  };
}

function formatUpdatedAt(iso) {
  if (!iso) return "Default assets";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "";
  }
}

export default function BrandingSettingsPage() {
  const {
    appName: savedAppName,
    shortName: savedShortName,
    logoUrl: savedLogoUrl,
    faviconUrl: savedFaviconUrl,
    appIconUrl: savedAppIconUrl,
    iconBgColor: savedIconBgColor,
    occasionName: savedOccasionName,
    ambientEffect: savedAmbientEffect,
    presets,
    updatedAt,
    updatedByName,
    applyBranding,
  } = useBranding();

  const [appNameDraft, setAppNameDraft] = useState(null);
  const [shortNameDraft, setShortNameDraft] = useState(null);
  const [iconBgDraft, setIconBgDraft] = useState(null);
  const [effectDraft, setEffectDraft] = useState(null);
  const [occasionDraft, setOccasionDraft] = useState(null);

  const [logo, setLogo] = useState(createEmptyAsset);
  const [favicon, setFavicon] = useState(createEmptyAsset);
  const [appIcon, setAppIcon] = useState(createEmptyAsset);
  const [useLogoAsAppIcon, setUseLogoAsAppIcon] = useState(false);

  const [presetNameInput, setPresetNameInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [presetBusyId, setPresetBusyId] = useState(null);

  const logoInputRef = useRef(null);
  const faviconInputRef = useRef(null);
  const appIconInputRef = useRef(null);

  const effectiveAppName = appNameDraft !== null ? appNameDraft : savedAppName;
  const effectiveShortName =
    shortNameDraft !== null ? shortNameDraft : savedShortName;
  const effectiveIconBg =
    iconBgDraft !== null ? iconBgDraft : savedIconBgColor || "#05070E";
  const isNoAppBg = effectiveIconBg === "none";
  const effectiveEffect =
    effectDraft !== null ? effectDraft : savedAmbientEffect || "none";
  const effectiveOccasion =
    occasionDraft !== null ? occasionDraft : savedOccasionName || "";

  const effectiveLogo = logo.reset
    ? "/logo.png"
    : logo.preview || logo.urlInput.trim() || savedLogoUrl || "/logo.png";

  const effectiveFavicon = favicon.reset
    ? "/grid.ico"
    : favicon.preview ||
      favicon.urlInput.trim() ||
      savedFaviconUrl ||
      "/grid.ico";

  const effectiveAppIcon = appIcon.reset
    ? "/logo.png"
    : useLogoAsAppIcon
    ? effectiveLogo
    : appIcon.preview ||
      appIcon.urlInput.trim() ||
      savedAppIconUrl ||
      savedLogoUrl ||
      "/logo.png";

  const hasChanges =
    (appNameDraft !== null && appNameDraft.trim() !== savedAppName) ||
    (shortNameDraft !== null && shortNameDraft.trim() !== savedShortName) ||
    (iconBgDraft !== null &&
      iconBgDraft.toLowerCase() !==
        (savedIconBgColor || "#05070E").toLowerCase()) ||
    (effectDraft !== null && effectDraft !== (savedAmbientEffect || "none")) ||
    (occasionDraft !== null && occasionDraft !== (savedOccasionName || "")) ||
    Boolean(logo.file || logo.urlInput.trim() || logo.reset) ||
    Boolean(favicon.file || favicon.urlInput.trim() || favicon.reset) ||
    Boolean(
      appIcon.file ||
        appIcon.urlInput.trim() ||
        appIcon.reset ||
        useLogoAsAppIcon
    );

  const getAssetSetter = (kind) =>
    kind === "logo" ? setLogo : kind === "favicon" ? setFavicon : setAppIcon;

  const handleSelectTheme = (mode) => {
    setEffectDraft(mode.id);
    setOccasionDraft(mode.occasionName);
    // Preserve "No App BG" if the admin already chose full-bleed custom-bg artwork
    if (!isNoAppBg) {
      setIconBgDraft(mode.iconBgColor);
    }
    if (mode.id === "confetti") {
      confetti({
        particleCount: 36,
        spread: 60,
        startVelocity: 24,
        origin: { x: 0.5, y: 0.22 },
        colors: ["#FDE68A", "#F59E0B", "#00F6FF", "#E879F9"],
        disableForReducedMotion: true,
        scalar: 0.8,
      });
    }
  };

  const handleFileSelect = (kind, file) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      notify.error("Please choose an image under 3 MB.");
      return;
    }

    const setter = getAssetSetter(kind);
    const previewUrl = URL.createObjectURL(file);

    setter((prev) => {
      if (prev.preview) URL.revokeObjectURL(prev.preview);
      return {
        ...prev,
        file,
        preview: previewUrl,
        urlInput: "",
        reset: false,
      };
    });

    if (kind === "appIcon") setUseLogoAsAppIcon(false);
  };

  const handleResetAsset = (kind) => {
    const setter = getAssetSetter(kind);
    setter((prev) => {
      if (prev.preview) URL.revokeObjectURL(prev.preview);
      return {
        ...createEmptyAsset(),
        reset: true,
      };
    });
    if (kind === "appIcon") setUseLogoAsAppIcon(false);
  };

  const handleDiscard = () => {
    if (logo.preview) URL.revokeObjectURL(logo.preview);
    if (favicon.preview) URL.revokeObjectURL(favicon.preview);
    if (appIcon.preview) URL.revokeObjectURL(appIcon.preview);
    setAppNameDraft(null);
    setShortNameDraft(null);
    setIconBgDraft(null);
    setEffectDraft(null);
    setOccasionDraft(null);
    setLogo(createEmptyAsset());
    setFavicon(createEmptyAsset());
    setAppIcon(createEmptyAsset());
    setUseLogoAsAppIcon(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!hasChanges || saving) return;

    const formData = new FormData();
    if (effectiveAppName && effectiveAppName.trim()) {
      formData.append("appName", effectiveAppName.trim());
    }
    if (effectiveShortName && effectiveShortName.trim()) {
      formData.append("shortName", effectiveShortName.trim());
    }
    formData.append("occasionName", effectiveOccasion.trim());
    formData.append("iconBgColor", effectiveIconBg);
    formData.append("ambientEffect", effectiveEffect);

    if (logo.reset) formData.append("resetLogo", "true");
    else if (logo.file) formData.append("logo", logo.file);
    else if (logo.urlInput.trim()) formData.append("logoUrl", logo.urlInput.trim());

    if (favicon.reset) formData.append("resetFavicon", "true");
    else if (favicon.file) formData.append("favicon", favicon.file);
    else if (favicon.urlInput.trim())
      formData.append("faviconUrl", favicon.urlInput.trim());

    if (appIcon.reset) formData.append("resetAppIcon", "true");
    else if (useLogoAsAppIcon) formData.append("useLogoAsAppIcon", "true");
    else if (appIcon.file) formData.append("appIcon", appIcon.file);
    else if (appIcon.urlInput.trim())
      formData.append("appIconUrl", appIcon.urlInput.trim());

    try {
      setSaving(true);
      const res = await brandingService.updateBranding(formData);
      if (res?.branding) applyBranding(res.branding);
      handleDiscard();
      notify.success("Theme & icons published to all devices");
    } catch (err) {
      notify.error(
        err.response?.data?.error || err.message || "Failed to save theme"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreset = async () => {
    const cleanName = (presetNameInput || effectiveOccasion || "").trim();
    if (!cleanName) {
      notify.error("Enter a kit name first (e.g. Christmas 2026)");
      return;
    }
    if (hasChanges) {
      notify.error("Click Save & Publish first, then save it as a kit.");
      return;
    }
    try {
      setPresetBusyId("saving");
      const res = await brandingService.savePreset(cleanName);
      if (res?.branding) applyBranding(res.branding);
      setPresetNameInput("");
      notify.success(`Saved "${cleanName}" kit`);
    } catch (err) {
      notify.error(
        err.response?.data?.error || err.message || "Could not save kit"
      );
    } finally {
      setPresetBusyId(null);
    }
  };

  const handleApplyPreset = async (presetId) => {
    try {
      setPresetBusyId(presetId);
      const res = await brandingService.applyPreset(presetId);
      if (res?.branding) applyBranding(res.branding);
      handleDiscard();
      notify.success(res?.message || "Kit activated");
    } catch (err) {
      notify.error(
        err.response?.data?.error || err.message || "Failed to activate kit"
      );
    } finally {
      setPresetBusyId(null);
    }
  };

  const handleDeletePreset = async (presetId) => {
    try {
      setPresetBusyId(presetId);
      const res = await brandingService.deletePreset(presetId);
      if (res?.branding) applyBranding(res.branding);
      notify.success("Kit deleted");
    } catch (err) {
      notify.error(
        err.response?.data?.error || err.message || "Failed to delete kit"
      );
    } finally {
      setPresetBusyId(null);
    }
  };

  const isSnowPreview = effectiveEffect === "snow";

  const renderHomeIconTile = (src, roundedClass, sizeClass = "size-13") => (
    <div
      style={isNoAppBg ? undefined : { backgroundColor: effectiveIconBg }}
      className={`flex ${sizeClass} items-center justify-center overflow-hidden ${roundedClass} border border-white/[0.14] shadow-lg ${
        isNoAppBg ? "p-0" : "p-3"
      }`}
    >
      <img
        src={src}
        alt="Home screen app icon"
        className={
          isNoAppBg
            ? "size-full object-cover"
            : "max-h-full max-w-full object-contain"
        }
      />
    </div>
  );

  const renderAssetCard = ({
    kind,
    title,
    hint,
    previewSrc,
    state,
    inputRef,
    accept,
    isHomeIcon = false,
  }) => (
    <div
      key={kind}
      className={`flex flex-col justify-between rounded-2xl border bg-[#0b0e17] p-4 shadow-[0_12px_32px_rgba(0,0,0,0.4)] ${
        isHomeIcon ? "border-primary-cyan/20" : "border-white/[0.08]"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-main">{title}</h3>
            <p className="mt-0.5 text-[11px] text-sub">{hint}</p>
          </div>
          <button
            type="button"
            onClick={() => handleResetAsset(kind)}
            title="Reset to default asset"
            className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.08] bg-[#070910] px-2 font-mono text-[10px] font-semibold text-sub transition-colors hover:border-white/[0.2] hover:text-main ${FOCUS}`}
          >
            <ArrowCounterClockwise size={11} weight="bold" />
            Reset
          </button>
        </div>

        {/* Preview Well */}
        <div className="mt-3.5 flex h-24 w-full items-center justify-center gap-4 overflow-hidden rounded-xl border border-white/[0.08] bg-[#070910] p-3">
          {isHomeIcon ? (
            <>
              {renderHomeIconTile(previewSrc, "rounded-[16px]", "size-16")}
              <button
                type="button"
                onClick={() => {
                  setAppIcon(createEmptyAsset());
                  setUseLogoAsAppIcon(true);
                }}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${FOCUS} ${
                  useLogoAsAppIcon
                    ? "border-primary-cyan/50 bg-primary-cyan/15 text-primary-cyan"
                    : "border-white/[0.1] bg-[#0b0e17] text-sub hover:border-white/[0.25] hover:text-main"
                }`}
              >
                <Copy size={12} />
                <span>Match Logo</span>
              </button>
            </>
          ) : kind === "favicon" ? (
            <div className="flex items-center gap-5">
              <img
                src={previewSrc}
                alt={title}
                className="size-10 object-contain"
              />
              <div className="flex flex-col items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0b0e17] px-2.5 py-1.5">
                <img
                  src={previewSrc}
                  alt=""
                  aria-hidden="true"
                  className="size-4 object-contain"
                />
                <span className="font-mono text-[9px] text-sub">16px</span>
              </div>
            </div>
          ) : (
            <img
              src={previewSrc}
              alt={title}
              className="max-h-16 max-w-full object-contain"
            />
          )}
        </div>

        {/* Upload Button */}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFileSelect(kind, e.target.files?.[0])}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`mt-3 flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.18] bg-[#070910] px-3 text-xs font-semibold text-main transition-colors hover:border-primary-cyan/50 hover:bg-primary-cyan/[0.06] active:scale-[0.98] ${FOCUS}`}
        >
          {isHomeIcon ? (
            <DeviceMobile size={15} weight="duotone" className="text-primary-cyan" />
          ) : kind === "favicon" ? (
            <ImageSquare size={15} weight="duotone" className="text-primary-cyan" />
          ) : (
            <CloudArrowUp size={15} weight="duotone" className="text-primary-cyan" />
          )}
          <span className="truncate">
            {state.file ? state.file.name : `Upload ${title}`}
          </span>
        </button>

        {/* Subtle optional URL toggle */}
        <div className="mt-2.5">
          {!state.showUrl ? (
            <button
              type="button"
              onClick={() =>
                getAssetSetter(kind)((prev) => ({ ...prev, showUrl: true }))
              }
              className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-sub/75 transition-colors hover:text-main"
            >
              <LinkSimple size={11} />
              <span>Or paste image URL</span>
            </button>
          ) : (
            <input
              type="url"
              value={state.urlInput}
              onChange={(e) => {
                const val = e.target.value;
                getAssetSetter(kind)((prev) => ({
                  ...prev,
                  urlInput: val,
                  file: null,
                  preview: null,
                  reset: false,
                }));
                if (kind === "appIcon") setUseLogoAsAppIcon(false);
              }}
              placeholder="https://..."
              className="h-8 w-full rounded-lg border border-white/[0.08] bg-[#070910] px-2.5 font-mono text-[11px] text-main placeholder:text-sub/50 focus-visible:border-primary-cyan/60 focus-visible:outline-none"
            />
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 font-body text-main">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
            Theme &amp; Branding
          </h1>
          <p className="mt-1 text-xs text-sub">
            Switch seasonal themes and customize your workspace logo, browser favicon, and Home Screen app icon.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 py-1.5 font-mono text-[10px] text-sub sm:self-auto">
          <CheckCircle size={13} weight="fill" className="text-available" />
          <span>
            {updatedAt
              ? `Live · ${formatUpdatedAt(updatedAt)}${
                  updatedByName ? ` (${updatedByName})` : ""
                }`
              : "Live · Default"}
          </span>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* STEP 1: Active Theme */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sub">
              1. Active Theme
            </h2>
            {isSnowPreview && (
              <span className="font-mono text-[10px] text-sky-300/90">
                Hover over the snow cap below to brush snow off
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {THEME_MODES.map((mode) => {
              const Icon = mode.icon;
              const active = effectiveEffect === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleSelectTheme(mode)}
                  className={`flex cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left transition-all active:scale-[0.98] ${FOCUS} ${
                    active
                      ? "border-primary-cyan/60 bg-primary-cyan/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
                      : "border-white/[0.08] bg-[#0b0e17] hover:border-white/[0.18]"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`grid size-8 place-items-center rounded-xl border ${
                        active
                          ? "border-primary-cyan/35 bg-primary-cyan/15"
                          : "border-white/[0.08] bg-[#070910]"
                      }`}
                    >
                      <Icon
                        size={17}
                        weight="duotone"
                        className={active ? "text-primary-cyan" : mode.accent}
                      />
                    </span>
                    {active && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-cyan/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-primary-cyan">
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm font-bold text-main">
                    {mode.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-sub">
                    {mode.detail}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Live Preview Strip */}
          <div className="grid grid-cols-1 gap-4 pt-3 lg:grid-cols-2">
            {/* Live Frosted Card Preview */}
            <div
              className={`relative rounded-2xl border p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-colors ${
                isSnowPreview
                  ? "border-sky-100/[0.18] bg-[#0b0e17]/72 backdrop-blur-xl"
                  : "border-white/[0.08] bg-[#0b0e17]"
              }`}
            >
              <SeasonalCardDecor effect={effectiveEffect} />
              <div className="relative z-10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
                    <Globe size={13} />
                    Live Card &amp; Tab Preview
                  </span>
                  <span className="rounded-md border border-available/30 bg-available/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase text-available">
                    Preview
                  </span>
                </div>

                <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#070910]/90">
                  <div className="flex items-center gap-2 border-b border-white/[0.06] bg-[#0d111b] px-3 pt-2">
                    <div className="flex items-center gap-1 pb-2">
                      <span className="size-1.5 rounded-full bg-white/15" />
                      <span className="size-1.5 rounded-full bg-white/15" />
                      <span className="size-1.5 rounded-full bg-white/15" />
                    </div>
                    <div className="flex max-w-52 items-center gap-2 rounded-t-lg border border-b-0 border-white/[0.08] bg-[#070910] px-2.5 py-1">
                      <img
                        src={effectiveFavicon}
                        alt=""
                        className="size-3.5 shrink-0 object-contain"
                      />
                      <span className="truncate font-mono text-[10px] text-main">
                        {effectiveAppName || "THE GRID"} | Console
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={effectiveLogo}
                        alt="Logo preview"
                        className="h-6 w-auto max-w-16 object-contain"
                      />
                      <span className="font-logo text-xs font-bold uppercase tracking-wider text-main">
                        {effectiveAppName || "THE GRID"}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-sub">
                      Screen 1 · Ready
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Home Screen Icon Preview */}
            <div
              className={`relative rounded-2xl border p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-colors ${
                isSnowPreview
                  ? "border-sky-100/[0.18] bg-[#0b0e17]/72 backdrop-blur-xl"
                  : "border-white/[0.08] bg-[#0b0e17]"
              }`}
            >
              <SeasonalCardDecor effect={effectiveEffect} />
              <div className="relative z-10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sub">
                    <DeviceMobile size={13} />
                    Add to Home Screen Preview
                  </span>
                  <span className="font-mono text-[10px] text-sub/75">
                    {isNoAppBg ? "Full-Bleed (No App BG)" : "Padded Tile"}
                  </span>
                </div>

                <div className="flex items-center justify-around rounded-xl border border-white/[0.08] bg-[#070910]/90 px-4 py-3">
                  <div className="flex flex-col items-center gap-1.5">
                    {renderHomeIconTile(effectiveAppIcon, "rounded-[14px]")}
                    <span className="max-w-20 truncate text-[10px] font-medium text-main">
                      {effectiveShortName || "The Grid"}
                    </span>
                  </div>

                  <div className="h-12 w-px bg-white/[0.07]" />

                  <div className="flex flex-col items-center gap-1.5">
                    {renderHomeIconTile(effectiveAppIcon, "rounded-full")}
                    <span className="max-w-20 truncate text-[10px] font-medium text-main">
                      {effectiveShortName || "The Grid"}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-sub">
                  <span className="font-semibold text-main">Android:</span>{" "}
                  Installed Chrome apps auto-refresh their Home Screen icon on the next sync (no reinstall).{" "}
                  <span className="font-semibold text-main">iOS Safari:</span>{" "}
                  New installs grab this icon live; Apple locks already-installed Home Screen icons until re-added.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* STEP 2: Brand Assets */}
        <section className="space-y-3">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sub">
            2. Logos &amp; App Icons
          </h2>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            {renderAssetCard({
              kind: "logo",
              title: "App Logo",
              hint: "Shown in Sidebar, Navbar & Sign In (SVG, PNG, WEBP)",
              previewSrc: effectiveLogo,
              state: logo,
              inputRef: logoInputRef,
              accept: ".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp",
            })}

            {renderAssetCard({
              kind: "favicon",
              title: "Browser Favicon",
              hint: "Shown in browser tabs & bookmarks (SVG, PNG, ICO)",
              previewSrc: effectiveFavicon,
              state: favicon,
              inputRef: faviconInputRef,
              accept:
                ".svg,.ico,.png,.webp,.jpg,.jpeg,image/svg+xml,image/png,image/x-icon,image/vnd.microsoft.icon,image/webp,image/jpeg",
            })}

            {renderAssetCard({
              kind: "appIcon",
              title: "Home Screen Icon",
              hint: "Used when installed via Add to Home Screen (PNG, SVG)",
              previewSrc: effectiveAppIcon,
              state: appIcon,
              inputRef: appIconInputRef,
              accept: ".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp",
              isHomeIcon: true,
            })}
          </div>
        </section>

        {/* STEP 3: App Labels & Home Screen Icon Background (with No App BG option!) */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 sm:p-5">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sub">
            3. App Name &amp; Home Screen Icon Background
          </h2>

          <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="brand-app-name"
                className="mb-1.5 block text-xs font-medium text-main"
              >
                Workspace Title
              </label>
              <input
                id="brand-app-name"
                type="text"
                maxLength={48}
                value={effectiveAppName}
                onChange={(e) => setAppNameDraft(e.target.value)}
                placeholder="THE GRID"
                className="h-9.5 w-full rounded-xl border border-white/[0.09] bg-[#070910] px-3 text-xs font-medium text-main placeholder:text-sub/50 focus-visible:border-primary-cyan/60 focus-visible:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="brand-short-name"
                className="mb-1.5 block text-xs font-medium text-main"
              >
                Home Screen Label
              </label>
              <input
                id="brand-short-name"
                type="text"
                maxLength={20}
                value={effectiveShortName}
                onChange={(e) => setShortNameDraft(e.target.value)}
                placeholder="The Grid"
                className="h-9.5 w-full rounded-xl border border-white/[0.09] bg-[#070910] px-3 text-xs font-medium text-main placeholder:text-sub/50 focus-visible:border-primary-cyan/60 focus-visible:outline-none"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-main">
                Home Screen Tile Background
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {/* Explicit No App BG option so custom designed icons with their own background render full-bleed */}
                <button
                  type="button"
                  onClick={() => setIconBgDraft("none")}
                  title="Do not add an app background color - use my icon image edge-to-edge"
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[10px] font-semibold transition-colors active:scale-95 ${FOCUS} ${
                    isNoAppBg
                      ? "border-primary-cyan bg-primary-cyan/15 text-primary-cyan ring-1 ring-primary-cyan/40"
                      : "border-white/[0.12] bg-[#070910] text-sub hover:border-white/[0.28] hover:text-main"
                  }`}
                >
                  <Prohibit size={12} weight="bold" />
                  <span>No App BG</span>
                </button>

                {TILE_SWATCHES.map((swatch) => {
                  const active =
                    !isNoAppBg &&
                    effectiveIconBg.toUpperCase() === swatch.hex.toUpperCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={`Set tile color to ${swatch.label}`}
                      onClick={() => setIconBgDraft(swatch.hex)}
                      style={{ backgroundColor: swatch.hex }}
                      className={`grid size-8 cursor-pointer place-items-center rounded-lg border transition-transform active:scale-95 ${FOCUS} ${
                        active
                          ? "border-primary-cyan ring-2 ring-primary-cyan/40"
                          : "border-white/[0.16] hover:border-white/[0.35]"
                      }`}
                    >
                      {active && (
                        <Check size={12} weight="bold" className="text-white" />
                      )}
                    </button>
                  );
                })}

                <label
                  title="Pick a custom tile color"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#070910] px-2 font-mono text-[10px] text-sub hover:text-main"
                >
                  <input
                    type="color"
                    value={isNoAppBg ? "#05070E" : effectiveIconBg}
                    onChange={(e) =>
                      setIconBgDraft(e.target.value.toUpperCase())
                    }
                    className="size-4 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span>{isNoAppBg ? "Custom" : effectiveIconBg}</span>
                </label>
              </div>
              <p className="mt-1.5 text-[10px] text-sub/80">
                Choose <strong>No App BG</strong> if your uploaded icon already has its own designed background.
              </p>
            </div>
          </div>
        </section>

        {/* Publish Bar */}
        <div className="flex flex-col-reverse items-stretch justify-between gap-2.5 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 font-mono text-[11px] text-sub">
            <span
              className={`size-2 rounded-full ${
                hasChanges ? "bg-warning animate-pulse" : "bg-available"
              }`}
            />
            <span>
              {hasChanges
                ? "Unsaved changes ready to publish"
                : "All devices synced"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {hasChanges && (
              <button
                type="button"
                onClick={handleDiscard}
                disabled={saving}
                className={`h-9.5 flex-1 cursor-pointer rounded-xl border border-white/[0.09] bg-[#070910] px-4 text-xs font-semibold text-sub transition-colors hover:border-white/[0.2] hover:text-main sm:flex-initial ${FOCUS}`}
              >
                Discard
              </button>
            )}

            <button
              type="submit"
              disabled={!hasChanges || saving}
              className={`inline-flex h-9.5 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary-cyan px-5 text-xs font-bold text-[#05070E] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)] transition-[filter,transform,opacity] hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:flex-initial ${FOCUS}`}
            >
              {saving ? (
                <>
                  <CircleNotch size={15} className="animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <FloppyDisk size={15} weight="bold" />
                  <span>Save &amp; Publish</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Saved Theme Kits */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-bold text-main">Saved Theme Kits</h2>
            <p className="mt-0.5 text-[11px] text-sub">
              Save your Default, Christmas, New Year, or Diwali setup and switch in 1 click anytime.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={40}
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              placeholder="Kit name (e.g. Christmas)"
              className="h-9 w-44 rounded-xl border border-white/[0.09] bg-[#070910] px-3 text-xs text-main placeholder:text-sub/50 focus-visible:border-primary-cyan/60 focus-visible:outline-none sm:w-52"
            />
            <button
              type="button"
              onClick={handleSavePreset}
              disabled={presetBusyId === "saving"}
              className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#070910] px-3 text-xs font-semibold text-main transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan active:scale-[0.98] disabled:opacity-50 ${FOCUS}`}
            >
              <BookmarkSimple size={14} weight="duotone" />
              <span>Save Current</span>
            </button>
          </div>
        </div>

        {presets.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-white/[0.08] bg-[#070910]/60 px-4 py-5 text-center text-xs text-sub">
            Publish a theme above, then save it here for 1-click switching later.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {presets.map((preset) => {
              const busy = presetBusyId === preset._id;
              const presetNoBg = preset.iconBgColor === "none";
              return (
                <div
                  key={preset._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#070910] p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      style={
                        presetNoBg
                          ? undefined
                          : { backgroundColor: preset.iconBgColor || "#05070E" }
                      }
                      className={`grid size-10 shrink-0 place-items-center overflow-hidden rounded-[11px] border border-white/[0.12] ${
                        presetNoBg ? "p-0" : "p-1.5"
                      }`}
                    >
                      <img
                        src={preset.appIconUrl || preset.logoUrl || "/logo.png"}
                        alt={preset.name}
                        className={
                          presetNoBg
                            ? "size-full object-cover"
                            : "size-full object-contain"
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-main">
                        {preset.name}
                      </p>
                      <p className="truncate font-mono text-[10px] text-sub">
                        {preset.shortName || "The Grid"}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleApplyPreset(preset._id)}
                      className={`h-8 cursor-pointer rounded-lg border border-primary-cyan/35 bg-primary-cyan/10 px-2.5 font-mono text-[10px] font-bold text-primary-cyan transition-colors hover:bg-primary-cyan/20 active:scale-95 disabled:opacity-50 ${FOCUS}`}
                    >
                      {busy ? "..." : "Apply"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeletePreset(preset._id)}
                      aria-label={`Delete ${preset.name}`}
                      className={`grid size-8 cursor-pointer place-items-center rounded-lg border border-white/[0.07] bg-white/[0.02] text-sub transition-colors hover:border-occupied/40 hover:bg-occupied/10 hover:text-occupied active:scale-95 disabled:opacity-50 ${FOCUS}`}
                    >
                      <Trash size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
