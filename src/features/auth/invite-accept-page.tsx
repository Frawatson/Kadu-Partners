/**
 * Invite Accept Page — partner clicks email invite link → sets password.
 * Route: /invite/:token
 *
 * On success → redirects to /onboarding wizard.
 */

import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { cn } from "@/lib/utils";

export function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");

  const passwordsMatch = password === confirm;
  const meetsMinimum = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const isValid = meetsMinimum && hasUpper && hasLower && hasNumber && passwordsMatch && confirm.length > 0;

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<{ accessToken: string; refreshToken: string }>(
        "/auth/partner/invite/accept",
        { token, password },
      );
      return res.data;
    },
    onSuccess: (data) => {
      // Partial session — partner will complete onboarding next
      setSession(data, {
        id: "",
        businessName: "",
        businessPhone: "",
        businessType: "",
        email: "",
        ownerName: "",
        role: "OWNER",
        status: "PENDING_REVIEW",
        shopEnabled: false,
        setupProgress: {
          profileComplete: false,
          photosUploaded: false,
          catalogHasItems: false,
          payoutMethodSet: false,
          percentComplete: 0,
        },
        locations: [],
        activeLocationId: "",
        createdAt: new Date().toISOString(),
      });
      navigate("/onboarding", { replace: true });
    },
    onError: (err: { message?: string }) => {
      setError(err.message ?? "This invite link may have expired. Please contact Kadû support.");
    },
  });

  return (
    <div className="w-full max-w-[440px]">
      <div className="mb-8 text-center">
        <h1 className="font-geist text-[24px] font-semibold text-kadu-text">Create your password</h1>
        <p className="mt-1.5 font-satoshi text-sm text-kadu-gray">
          You've been invited to join Kadû Partners. Set a secure password to get started.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          mutation.mutate();
        }}
        className="space-y-4"
      >
        {/* Password */}
        <div className="space-y-1.5">
          <label className="font-satoshi text-sm font-medium text-kadu-text" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              className={cn(
                "w-full rounded-xl border border-kadu-border bg-kadu-surface px-4 py-3 pr-11 font-satoshi text-sm",
                "text-kadu-text placeholder:text-kadu-gray/60 outline-none focus:border-kadu-navy transition-colors",
              )}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-kadu-gray hover:text-kadu-text"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Requirements */}
          {password.length > 0 && (
            <ul className="mt-2 space-y-1">
              {[
                { ok: meetsMinimum, label: "At least 8 characters" },
                { ok: hasUpper, label: "One uppercase letter" },
                { ok: hasLower, label: "One lowercase letter" },
                { ok: hasNumber, label: "One number" },
              ].map(({ ok, label }) => (
                <li key={label} className={cn("font-satoshi text-xs", ok ? "text-kadu-success" : "text-kadu-gray")}>
                  {ok ? "✓" : "·"} {label}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Confirm password */}
        <div className="space-y-1.5">
          <label className="font-satoshi text-sm font-medium text-kadu-text" htmlFor="confirm">
            Confirm password
          </label>
          <div className="relative">
            <input
              id="confirm"
              type={showConfirm ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter your password"
              className={cn(
                "w-full rounded-xl border bg-kadu-surface px-4 py-3 pr-11 font-satoshi text-sm",
                "text-kadu-text placeholder:text-kadu-gray/60 outline-none transition-colors",
                confirm.length > 0 && !passwordsMatch
                  ? "border-kadu-danger focus:border-kadu-danger"
                  : "border-kadu-border focus:border-kadu-navy",
              )}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((s) => !s)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-kadu-gray hover:text-kadu-text"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {confirm.length > 0 && !passwordsMatch && (
            <p className="font-satoshi text-xs text-kadu-danger">Passwords don't match</p>
          )}
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 font-satoshi text-sm text-kadu-danger">{error}</p>
        )}

        <button
          type="submit"
          disabled={mutation.isPending || !isValid}
          className="flex w-full items-center justify-center rounded-full bg-kadu-navy py-3 font-satoshi text-sm font-medium text-white transition-colors hover:bg-[#0d2050] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {mutation.isPending ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Setting up…</>
          ) : (
            "Continue to setup"
          )}
        </button>
      </form>
    </div>
  );
}
