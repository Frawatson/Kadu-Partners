/**
 * Forgot Password Page — partner enters email to receive a reset link.
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: async (payload: { email: string }) => {
      await apiClient.post("/auth/partner/forgot-password", payload);
    },
    onSuccess: () => {
      setSubmitted(true);
    },
  });

  if (submitted) {
    return (
      <div className="w-full max-w-[420px] text-center">
        <div className="mb-4 flex justify-center">
          <CheckCircle2 className="h-12 w-12 text-kadu-success" />
        </div>
        <h1 className="font-geist text-[22px] font-semibold text-kadu-text">Check your email</h1>
        <p className="mt-2 font-satoshi text-sm text-kadu-gray">
          If an account exists for{" "}
          <span className="font-medium text-kadu-text">{email}</span>, you'll receive a
          password reset link shortly.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-flex items-center gap-2 font-satoshi text-sm text-kadu-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[420px]">
      <Link
        to="/login"
        className="mb-8 inline-flex items-center gap-1.5 font-satoshi text-sm text-kadu-gray hover:text-kadu-text"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to sign in
      </Link>

      <div className="mb-8">
        <h1 className="font-geist text-[24px] font-semibold text-kadu-text">Reset your password</h1>
        <p className="mt-1.5 font-satoshi text-sm text-kadu-gray">
          Enter the email address for your Kadû Partners account and we'll send you a reset link.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({ email: email.trim() });
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <label className="font-satoshi text-sm font-medium text-kadu-text" htmlFor="email">
            Email address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="info@yourshop.com"
            className={cn(
              "w-full rounded-xl border border-kadu-border bg-kadu-surface px-4 py-3 font-satoshi text-sm",
              "text-kadu-text placeholder:text-kadu-gray/60 outline-none focus:border-kadu-navy transition-colors",
            )}
            required
          />
        </div>

        {mutation.isError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 font-satoshi text-sm text-kadu-danger">
            Something went wrong. Please try again.
          </p>
        )}

        <button
          type="submit"
          disabled={mutation.isPending || !email.trim()}
          className="flex w-full items-center justify-center rounded-full bg-kadu-navy py-3 font-satoshi text-sm font-medium text-white transition-colors hover:bg-[#0d2050] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {mutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sending…
            </>
          ) : (
            "Send reset link"
          )}
        </button>
      </form>
    </div>
  );
}
