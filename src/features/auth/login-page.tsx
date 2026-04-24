/**
 * Login Page — email or phone + password.
 * Partners use password-based auth (not OTP).
 * Supports shared tablet use by shop employees.
 */

import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore } from "@/stores/location.store";
import { cn } from "@/lib/utils";
import type { PartnerProfile } from "@/types/partner";

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  partner: PartnerProfile;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: Location })?.from?.pathname ?? "/dashboard";

  const setSession = useAuthStore((s) => s.setSession);
  const setLocations = useLocationStore((s) => s.setLocations);

  const [credential, setCredential] = useState(""); // email or phone
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const loginMutation = useMutation({
    mutationFn: async (payload: { credential: string; password: string }) => {
      const res = await apiClient.post<LoginResponse>("/auth/partner/login", payload);
      return res.data;
    },
    onSuccess: (data) => {
      setSession({ accessToken: data.accessToken, refreshToken: data.refreshToken }, data.partner);
      setLocations(data.partner.locations, data.partner.activeLocationId);
      navigate(from, { replace: true });
    },
    onError: (err: { message?: string }) => {
      setError(err.message ?? "Invalid email or password. Please try again.");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!credential.trim() || !password) return;
    loginMutation.mutate({ credential: credential.trim(), password });
  }

  return (
    <div className="w-full max-w-[420px]">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="font-geist text-[26px] font-semibold text-kadu-text">Welcome back</h1>
        <p className="mt-1.5 font-satoshi text-sm text-kadu-gray">
          Sign in to your Kadû Partners account
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Credential */}
        <div className="space-y-1.5">
          <label className="font-satoshi text-sm font-medium text-kadu-text" htmlFor="credential">
            Email or phone number
          </label>
          <input
            id="credential"
            type="text"
            autoComplete="username"
            value={credential}
            onChange={(e) => setCredential(e.target.value)}
            placeholder="info@yourshop.com or +231 77 000 1234"
            className={cn(
              "w-full rounded-xl border px-4 py-3 font-satoshi text-sm text-kadu-text placeholder:text-kadu-gray/60 outline-none transition-colors",
              "border-kadu-border bg-kadu-surface focus:border-kadu-navy",
              error && "border-kadu-danger",
            )}
            required
          />
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="font-satoshi text-sm font-medium text-kadu-text" htmlFor="password">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="font-satoshi text-sm text-kadu-navy underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={cn(
                "w-full rounded-xl border px-4 py-3 pr-11 font-satoshi text-sm text-kadu-text placeholder:text-kadu-gray/60 outline-none transition-colors",
                "border-kadu-border bg-kadu-surface focus:border-kadu-navy",
                error && "border-kadu-danger",
              )}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-kadu-gray hover:text-kadu-text"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 font-satoshi text-sm text-kadu-danger">
            {error}
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loginMutation.isPending || !credential.trim() || !password}
          className={cn(
            "flex w-full items-center justify-center rounded-full bg-kadu-navy py-3 font-satoshi text-sm font-medium text-white transition-colors",
            "hover:bg-[#0d2050] disabled:cursor-not-allowed disabled:opacity-50",
          )}
        >
          {loginMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>
    </div>
  );
}
