/**
 * Login Page — email or phone + password.
 * Partners use password-based auth (not OTP) for shared tablet use.
 * Figma: 1080:481 (Email tab) + 1080:670 (Phone tab).
 */

import { useState } from "react";
import {
  useNavigate,
  useLocation,
  Link,
  type Location,
} from "react-router-dom";
import { Loader2, ChevronDown } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore } from "@/stores/location.store";
import { cn } from "@/lib/utils";
import { KaduLogo } from "@/components/ui/kadu-logo";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { KaduPillButton } from "@/components/ui/kadu-pill-button";
import { EyeToggle } from "@/components/ui/eye-toggle";
import type { PartnerProfile } from "@/types/partner";
import type { AppError } from "@/types/api";

type LoginTab = "email" | "phone";

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  partner: PartnerProfile;
}

/** Reject `from` redirect targets that are unsafe (open-redirect protection). */
function safeRedirectPath(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  if (value.length === 0) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//")) return fallback;
  return value;
}

/**
 * Wire-format the credential before sending to /auth/partner/login.
 *
 * The Phone tab shows `+231` as a *visual* prefix only, so whatever the
 * user types is just the local digits. The backend stores partners with
 * the full `+231…` businessPhone, so we need to prepend it here.
 *
 * Accepts any of: `550006666`, `+231550006666`, `231550006666`,
 * `(550) 006-666` — all normalize to `+231550006666`. Email tab passes
 * through unchanged (just trimmed).
 */
function normalizeCredential(raw: string, tab: LoginTab): string {
  const trimmed = raw.trim();
  if (tab !== "phone") return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  const local = digits.startsWith("231") ? digits.slice(3) : digits;
  return `+231${local}`;
}

export function LoginPage() {
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const fromState = (routerLocation.state as { from?: Location } | null)?.from
    ?.pathname;
  const from = safeRedirectPath(fromState, "/dashboard");

  const setSession = useAuthStore((s) => s.setSession);
  const setLocations = useLocationStore((s) => s.setLocations);

  // Capture once on first render so a successful inner navigation doesn't
  // hide the banner. The state lives in router history, so a fresh visit
  // (no state) won't show the banner. A page refresh re-shows it — that's
  // an accepted UX wart for now.
  const [showResetBanner] = useState(
    () =>
      (routerLocation.state as { resetSuccess?: boolean } | null)
        ?.resetSuccess === true,
  );

  const [tab, setTab] = useState<LoginTab>("email");
  const [credential, setCredential] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const loginMutation = useMutation({
    mutationFn: async (payload: { credential: string; password: string }) => {
      const res = await apiClient.post<LoginResponse>(
        "/auth/partner/login",
        payload,
      );
      return res.data;
    },
    onSuccess: (data) => {
      setSession(
        { accessToken: data.accessToken, refreshToken: data.refreshToken },
        data.partner,
      );
      setLocations(data.partner.locations, data.partner.activeLocationId);
      navigate(from, { replace: true });
    },
    onError: (err: AppError) => {
      setError(err.message ?? "Invalid credentials. Please try again.");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!credential.trim() || !password) return;
    loginMutation.mutate({
      credential: normalizeCredential(credential, tab),
      password,
    });
  }

  const credentialPlaceholder =
    tab === "email" ? "Email address" : "Phone number";
  const credentialLabel = tab === "email" ? "Email" : "Phone number";
  const credentialType = tab === "email" ? "email" : "tel";
  const credentialInputMode: "email" | "tel" = tab === "email" ? "email" : "tel";

  // Static +231 prefix for the Phone tab — Liberia-only target market.
  // Multi-country support would re-introduce a Radix DropdownMenu here.
  const phonePrefix =
    tab === "phone" ? (
      <div
        className="flex items-center gap-1.5"
        aria-label="Liberia, +231"
      >
        <img
          src="/flags/liberia.png"
          alt=""
          className="size-5 rounded-sm object-cover"
        />
        <span className="font-satoshi text-[14px] font-medium text-kadu-navy">
          +231
        </span>
        <ChevronDown className="size-3 text-kadu-gray" aria-hidden />
      </div>
    ) : undefined;

  return (
    <div className="flex w-full max-w-[499px] flex-col items-center gap-[24px]">
      {/* Logo + Title */}
      <KaduLogo
        title="Partner Log In"
        subtitle="Log in with your email or phone number to continue"
      />

      {/* Card */}
      <div className="flex w-full flex-col gap-[30px]">
        {/* One-time success banner after a password reset. */}
        {showResetBanner && (
          <div
            role="status"
            className="rounded-card bg-kadu-success/10 px-4 py-3 font-satoshi text-[14px] text-kadu-navy"
          >
            Password updated. Sign in with your new password.
          </div>
        )}

        {/* Tabs (toggle pattern — both tabs share a single form panel,
             so we use aria-pressed rather than the tablist/tabpanel pattern). */}
        <div className="flex h-[44px] items-end border-b border-[#E5E7EB]">
          <button
            type="button"
            aria-pressed={tab === "email"}
            onClick={() => {
              setTab("email");
              setCredential("");
            }}
            className={cn(
              "flex h-full items-center px-4 py-2 font-inter text-[14px] tracking-[-0.28px] transition-colors",
              tab === "email"
                ? "border-b-[1.5px] border-kadu-navy text-kadu-navy font-medium"
                : "text-kadu-description hover:text-kadu-navy",
            )}
          >
            Log in with Email
          </button>
          <button
            type="button"
            aria-pressed={tab === "phone"}
            onClick={() => {
              setTab("phone");
              setCredential("");
            }}
            className={cn(
              "flex h-full items-center px-4 py-2 font-inter text-[14px] tracking-[-0.28px] transition-colors",
              tab === "phone"
                ? "border-b-[1.5px] border-kadu-navy text-kadu-navy font-medium"
                : "text-kadu-description hover:text-kadu-navy",
            )}
          >
            Log in with Phone
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-[16px]">
          {/* Credential input */}
          <KaduPillInput
            id="credential"
            label={credentialLabel}
            type={credentialType}
            inputMode={credentialInputMode}
            autoComplete={tab === "email" ? "email" : "tel"}
            placeholder={credentialPlaceholder}
            value={credential}
            onValueChange={setCredential}
            hasError={!!error}
            prefix={phonePrefix}
            required
          />

          {/* Password input */}
          <KaduPillInput
            id="password"
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onValueChange={setPassword}
            hasError={!!error}
            required
            suffix={
              <EyeToggle
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
              />
            }
          />

          {/* Error */}
          {error && (
            <p
              role="alert"
              className="flex items-center gap-1.5 font-satoshi text-[13px] text-kadu-danger"
            >
              <span className="inline-block size-1.5 rounded-full bg-kadu-danger shrink-0" />
              {error}
            </p>
          )}

          {/* Submit */}
          <KaduPillButton
            disabled={
              !credential.trim() || !password || loginMutation.isPending
            }
            isLoading={loginMutation.isPending}
          >
            {loginMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              "Log In"
            )}
          </KaduPillButton>
        </form>

        {/* Forgot password */}
        <Link
          to="/forgot-password"
          className="block text-center font-satoshi text-[14px] text-kadu-navy hover:opacity-70 transition-opacity"
        >
          Forgot password?
        </Link>
      </div>
    </div>
  );
}
