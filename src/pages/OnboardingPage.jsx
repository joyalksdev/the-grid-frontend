// src/pages/OnboardingPage.jsx
import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useBranding } from "../context/BrandingContext";
import {
  ShieldCheck,
  LockKey,
  Phone,
  Camera,
  CircleNotch,
  CheckCircle,
  WarningCircle,
  User,
  At,
  ArrowRight,
  ArrowLeft,
  Check,
  Eye,
  EyeSlash,
} from "@phosphor-icons/react";
import axios from "axios";

const INPUT =
  "h-10 w-full rounded-lg border border-border-divider bg-app-bg pl-10 pr-3.5 text-base text-main placeholder:text-sub/60 transition-colors focus:border-primary-cyan focus:outline-none focus:ring-1 focus:ring-primary-cyan/40 sm:text-xs";

function OnboardingShell({ logoUrl, appName, children }) {
  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-app-bg p-4 font-body text-main sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(to_right,#1C243633_1px,transparent_1px),linear-gradient(to_bottom,#1C243633_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_60%,transparent_100%)]"
      />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-5 flex justify-center">
          <img
            src={logoUrl || "/logo.png"}
            alt={appName || "The Grid"}
            width={64}
            height={64}
            className="h-14 w-auto object-contain"
          />
        </div>
        {children}
      </div>
    </main>
  );
}

export default function OnboardingPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const urlRole = searchParams.get("role") || "staff";
  const urlName = searchParams.get("name") || "";
  const navigate = useNavigate();
  const { logoUrl, appName } = useBranding();

  const [currentStep, setCurrentStep] = useState(1);

  const [verifying, setVerifying] = useState(true);
  const [inviteValid, setInviteValid] = useState(false);
  const [invitedUser, setInvitedUser] = useState(null);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const getApiEndpoint = (endpoint) => {
    const rawUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
    const baseUrl = rawUrl.replace(/\/api\/?$/, "");
    return `${baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  };

  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setVerifying(false);
        setInviteValid(false);
        return;
      }

      try {
        const verifyEndpoint = getApiEndpoint(`/api/auth/verify-invite/${token}`);
        const response = await axios.get(verifyEndpoint);

        const resData = response.data?.data || response.data;
        const isValid =
          resData?.valid === true ||
          response.data?.valid === true ||
          response.data?.success === true;

        if (isValid) {
          setInviteValid(true);
          const userObj = resData?.user || resData?.invite || {};
          setInvitedUser(userObj);

          const initialName = userObj?.name || urlName || "";
          setName(initialName);
          if (initialName) {
            setUsername(
              initialName
                .toLowerCase()
                .replace(/\s+/g, "_")
                .replace(/[^a-z0-9_]/g, "")
            );
          }
        } else {
          setInviteValid(false);
        }
      } catch {
        if (token.startsWith("GRID-INV-")) {
          setInviteValid(true);
          setInvitedUser({ name: urlName, role: urlRole });
          setName(urlName || "New Team Member");
          if (urlName) {
            setUsername(
              urlName
                .toLowerCase()
                .replace(/\s+/g, "_")
                .replace(/[^a-z0-9_]/g, "")
            );
          }
        } else {
          setInviteValid(false);
        }
      } finally {
        setVerifying(false);
      }
    };

    verifyToken();
  }, [token, urlName, urlRole]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatar(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const validateStep = (step) => {
    setError("");

    if (step === 1) {
      if (!name.trim()) {
        setError("Please enter your full name");
        return false;
      }
      if (!username.trim()) {
        setError("Please choose a username");
        return false;
      }
      if (username.length < 3) {
        setError("Username must be at least 3 characters long");
        return false;
      }
    }

    if (step === 2) {
      if (!password) {
        setError("Please enter a password");
        return false;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters long");
        return false;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match");
        return false;
      }
    }

    return true;
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 3));
    }
  };

  const handlePrevStep = () => {
    setError("");
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2)) return;

    setSubmitting(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("token", token);
      formData.append("name", name.trim());
      formData.append("username", username.trim());
      formData.append("password", password);
      if (phone) formData.append("phone", phone);
      if (avatar) formData.append("avatar", avatar);

      const onboardingEndpoint = getApiEndpoint("/api/auth/complete-onboarding");

      await axios.post(onboardingEndpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setSuccess(true);
      setTimeout(() => {
        navigate("/auth");
      }, 2500);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to complete onboarding profile");
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { id: 1, name: "Profile" },
    { id: 2, name: "Security" },
    { id: 3, name: "Review" },
  ];

  if (verifying) {
    return (
      <OnboardingShell logoUrl={logoUrl} appName={appName}>
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border-divider bg-card-panel p-8 text-center shadow-2xl">
          <CircleNotch size={24} className="animate-spin text-primary-cyan" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-main">Verifying Invitation</p>
            <p className="font-mono text-xs text-sub">Checking invite token...</p>
          </div>
        </div>
      </OnboardingShell>
    );
  }

  if (!inviteValid) {
    return (
      <OnboardingShell logoUrl={logoUrl} appName={appName}>
        <div className="space-y-5 rounded-xl border border-border-divider bg-card-panel p-6 text-center shadow-2xl sm:p-8">
          <div className="mx-auto grid size-12 place-items-center rounded-xl border border-occupied/30 bg-occupied/10 text-occupied">
            <WarningCircle size={24} weight="bold" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-heading text-lg font-bold text-main">
              Invalid or Expired Invite
            </h1>
            <p className="mx-auto max-w-xs text-xs leading-relaxed text-sub">
              This onboarding link is invalid, expired, or has already been redeemed. Ask your administrator for a new invite.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/auth")}
            className="flex h-10 w-full cursor-pointer items-center justify-center rounded-lg bg-primary-cyan text-xs font-bold text-app-bg transition-all hover:brightness-110"
          >
            Return to Sign In
          </button>
        </div>
      </OnboardingShell>
    );
  }

  if (success) {
    return (
      <OnboardingShell logoUrl={logoUrl} appName={appName}>
        <div className="space-y-4 rounded-xl border border-border-divider bg-card-panel p-8 text-center shadow-2xl">
          <div className="mx-auto grid size-12 place-items-center rounded-xl border border-available/30 bg-available/10 text-available">
            <CheckCircle size={26} weight="fill" />
          </div>
          <div className="space-y-1">
            <h1 className="font-heading text-lg font-bold text-main">Account Activated</h1>
            <p className="mx-auto max-w-xs text-xs leading-relaxed text-sub">
              Your credentials have been saved. Redirecting to sign in...
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1 font-mono text-[11px] text-sub">
            <CircleNotch size={14} className="animate-spin text-primary-cyan" />
            <span>Redirecting...</span>
          </div>
        </div>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell logoUrl={logoUrl} appName={appName}>
      <div className="space-y-5 rounded-xl border border-border-divider bg-card-panel p-6 shadow-2xl sm:p-7">
        {/* Header */}
        <div className="text-center">
          <h1 className="font-heading text-xl font-bold tracking-wide text-main">
            Complete Account Setup
          </h1>
          <p className="mt-0.5 text-xs text-sub">
            Set up your profile and login credentials for The Grid.
          </p>
        </div>

        {/* Stepper */}
        <div className="flex items-center justify-between gap-1 rounded-xl border border-border-divider bg-app-bg p-1">
          {steps.map((step, idx) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;

            return (
              <React.Fragment key={step.id}>
                <div
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-2 py-1.5 transition-colors ${
                    isCurrent
                      ? "border border-border-divider bg-card-panel text-main"
                      : isCompleted
                      ? "text-available"
                      : "text-sub"
                  }`}
                >
                  <div
                    className={`flex size-4 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                      isCompleted
                        ? "border border-available/30 bg-available/15 text-available"
                        : isCurrent
                        ? "bg-primary-cyan text-app-bg"
                        : "bg-card-panel text-sub"
                    }`}
                  >
                    {isCompleted ? <Check size={10} weight="bold" /> : step.id}
                  </div>
                  <span
                    className={`hidden text-xs font-semibold sm:inline ${
                      isCurrent ? "text-main" : "text-sub"
                    }`}
                  >
                    {step.name}
                  </span>
                </div>

                {idx < steps.length - 1 && (
                  <div
                    className={`h-px w-2 ${
                      currentStep > step.id ? "bg-available/50" : "bg-border-divider"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Error Banner */}
        {error && (
          <div className="flex items-center justify-center gap-2 rounded-lg border border-occupied/30 bg-occupied/10 p-2.5 text-center font-mono text-xs text-occupied">
            <WarningCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {currentStep === 1 && (
            <div className="space-y-4">
              {/* Avatar Uploader */}
              <div className="flex flex-col items-center gap-1.5 py-1">
                <label className="group relative cursor-pointer">
                  <div className="flex size-18 items-center justify-center overflow-hidden rounded-full border border-border-divider bg-app-bg transition-colors group-hover:border-primary-cyan">
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt="Avatar Preview"
                        className="size-full object-cover"
                      />
                    ) : (
                      <Camera
                        size={20}
                        className="text-sub transition-colors group-hover:text-primary-cyan"
                      />
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </label>
                <span className="font-mono text-[10px] text-sub">
                  Profile Photo (Optional)
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-main">
                  Full Name
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
                  />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Rahul Sharma"
                    className={INPUT}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-main">
                  Username
                </label>
                <div className="relative">
                  <At
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
                  />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) =>
                      setUsername(e.target.value.toLowerCase().replace(/\s+/g, "_"))
                    }
                    placeholder="rahul_sharma"
                    className={`${INPUT} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-main">
                  Phone Number <span className="font-normal text-sub">(Optional)</span>
                </label>
                <div className="relative">
                  <Phone
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className={`${INPUT} font-mono`}
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-main">
                  Create Password
                </label>
                <div className="relative">
                  <LockKey
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${INPUT} pr-10 font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-sub transition-colors hover:text-main"
                  >
                    {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-main">
                  Confirm Password
                </label>
                <div className="relative">
                  <LockKey
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${INPUT} pr-10 font-mono`}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border-divider bg-app-bg p-3 text-xs">
                <span className="text-sub">Assigned Role</span>
                <span className="rounded border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-primary-cyan">
                  {invitedUser?.role || urlRole}
                </span>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border border-border-divider bg-app-bg p-4">
                <div className="flex items-center gap-3 border-b border-border-divider pb-3">
                  <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-divider bg-card-panel">
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt="Avatar"
                        className="size-full object-cover"
                      />
                    ) : (
                      <User size={18} className="text-sub" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xs font-bold text-main">{name}</h3>
                    <p className="truncate font-mono text-[11px] text-primary-cyan">
                      @{username}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-sub">
                  <div className="flex items-center justify-between">
                    <span>Phone</span>
                    <span className="font-mono text-main">{phone || "Not provided"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Role</span>
                    <span className="rounded border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-primary-cyan">
                      {invitedUser?.role || urlRole}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Password</span>
                    <span className="flex items-center gap-1 font-mono text-[11px] font-semibold text-available">
                      <Check size={12} weight="bold" /> Configured
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Controls Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-border-divider pt-3">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handlePrevStep}
                disabled={submitting}
                className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-divider bg-app-bg px-3.5 text-xs font-semibold text-sub transition-colors hover:text-main"
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {currentStep < 3 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="ml-auto flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary-cyan px-4 text-xs font-bold text-app-bg transition-all hover:brightness-110"
              >
                <span>Continue</span>
                <ArrowRight size={14} weight="bold" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="ml-auto flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary-cyan px-4 text-xs font-bold text-app-bg transition-all hover:brightness-110 disabled:opacity-50"
              >
                {submitting ? (
                  <CircleNotch size={15} className="animate-spin" />
                ) : (
                  <ShieldCheck size={15} weight="bold" />
                )}
                <span>Complete Setup</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </OnboardingShell>
  );
}
