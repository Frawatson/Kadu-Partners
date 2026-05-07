/**
 * Forgot Password page — Figma 1080:591.
 *
 * Submits the partner's email; on success, swaps the form for an in-page
 * "check your email" state with a Resend action. Stays on /forgot-password
 * (no separate "sent" route).
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { KaduLogo } from "@/components/ui/kadu-logo";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { KaduPillButton } from "@/components/ui/kadu-pill-button";
import type { AppError } from "@/types/api";

/**
 * Cheap "looks like an email" check — one `@` after at least one char,
 * one `.` at least 2 chars after `@`, and the dot is not the last char.
 * Avoids the sonarjs/slow-regex flag on `^[^\s@]+@[^\s@]+\.[^\s@]+$` while
 * being good enough for client-side validation; the backend has the final say.
 */
function isLikelyEmail(value: string): boolean {
  if (value.includes(" ")) return false;
  const at = value.indexOf("@");
  const lastAt = value.lastIndexOf("@");
  if (at < 1 || at !== lastAt) return false;
  const dot = value.lastIndexOf(".");
  return dot >= at + 2 && dot < value.length - 1;
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sentToEmail, setSentToEmail] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (payload: { email: string }) => {
      const res = await apiClient.post<{ sent: boolean }>(
        "/auth/partner/forgot-password",
        payload,
      );
      return res.data;
    },
    onSuccess: (_data, variables) => {
      setSentToEmail(variables.email);
    },
    onError: (err: AppError) => {
      setError(err.message ?? "We couldn't send the reset link. Please try again.");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const trimmed = email.trim();
    if (!isLikelyEmail(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    mutation.mutate({ email: trimmed });
  }

  // ── Success / "check your email" state ────────────────────────────────────
  if (sentToEmail !== null) {
    return (
      <div className="flex w-full max-w-[499px] flex-col items-center gap-[24px]">
        <KaduLogo
          title="Check your email"
          subtitle={
            <>
              If an account exists for <strong>{sentToEmail}</strong>, we've
              sent a password reset link.
            </>
          }
        />
        <div className="flex w-full flex-col gap-[16px]">
          <KaduPillButton
            type="button"
            onClick={() => {
              setError("");
              mutation.mutate({ email: sentToEmail });
            }}
            isLoading={mutation.isPending}
            disabled={mutation.isPending}
          >
            Resend
          </KaduPillButton>
          <Link
            to="/login"
            className="block text-center font-satoshi text-[14px] text-kadu-navy hover:opacity-70 transition-opacity"
          >
            Back to log in
          </Link>
        </div>
      </div>
    );
  }

  // ── Entry form ────────────────────────────────────────────────────────────
  return (
    <div className="flex w-full max-w-[499px] flex-col items-center gap-[24px]">
      <KaduLogo
        title="Forgot Password?"
        subtitle="Enter your email to receive a password reset link"
      />
      <form
        onSubmit={handleSubmit}
        className="flex w-full flex-col gap-[30px]"
        noValidate
      >
        <KaduPillInput
          id="forgot-email"
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Email"
          value={email}
          onValueChange={setEmail}
          hasError={!!error}
          required
        />
        {error && (
          <p
            role="alert"
            className="-mt-[14px] flex items-center gap-1.5 font-satoshi text-[13px] text-kadu-danger"
          >
            <span className="inline-block size-1.5 rounded-full bg-kadu-danger shrink-0" />
            {error}
          </p>
        )}
        <KaduPillButton
          disabled={!email.trim() || mutation.isPending}
          isLoading={mutation.isPending}
        >
          Get Password Reset Link
        </KaduPillButton>
        <Link
          to="/login"
          className="block text-center font-satoshi text-[14px] text-kadu-navy hover:opacity-70 transition-opacity"
        >
          Back to log in
        </Link>
      </form>
    </div>
  );
}
