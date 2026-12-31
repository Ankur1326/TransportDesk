"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { AuthAlert, AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/Button";
import { TextField } from "@/components/auth/TextField";

function VerifyEmailForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialEmail = params.get("email") || "";
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendAt, setResendAt] = useState<Date | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!resendAt) return;
    const update = () => setSecondsLeft(Math.max(0, Math.ceil((resendAt.getTime() - Date.now()) / 1_000)));
    update();
    const timer = window.setInterval(update, 1_000);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  async function resend() {
    if (resending || secondsLeft > 0) return;
    setResending(true);
    setError(null);
    setSuccess(null);
    try {
      const { data } = await axios.post("/api/auth/verify-email/request", { email });
      if (data.alreadyVerified) {
        router.replace("/sign-in?verified=1");
        return;
      }
      setResendAt(new Date(data.resendAvailableAt));
      setSecondsLeft(Math.ceil((new Date(data.resendAvailableAt).getTime() - Date.now()) / 1_000));
      setSuccess("A new verification code has been sent.");
    } catch (requestError) {
      const payload = axios.isAxiosError(requestError)
        ? (requestError.response?.data as { message?: string } | undefined)
        : undefined;
      setError(payload?.message || "We couldn't send another code. Please try again.");
    } finally {
      setResending(false);
    }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await axios.post("/api/auth/verify-email/verify", { email, otp });
      router.replace("/sign-in?verified=1");
    } catch (requestError) {
      const payload = axios.isAxiosError(requestError)
        ? (requestError.response?.data as { message?: string } | undefined)
        : undefined;
      setError(payload?.message || "We couldn't verify that code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Enter the 6-digit code sent to your email address."
      footer={
        <>
          Already verified?{" "}
          <Link href="/sign-in" className="focus-ring rounded font-semibold text-brand-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {error && <div className="mb-4"><AuthAlert>{error}</AuthAlert></div>}
      {success && <div className="mb-4"><AuthAlert tone="success">{success}</AuthAlert></div>}

      <form onSubmit={verify} noValidate className="space-y-4">
        <TextField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          label="Verification code"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="6-digit code"
          value={otp}
          onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
        />
        <Button type="submit" size="lg" isLoading={submitting} className="w-full">
          Verify email
        </Button>
      </form>

      <button
        type="button"
        onClick={resend}
        disabled={resending || secondsLeft > 0}
        className="focus-ring mt-4 w-full rounded py-2 text-body-sm font-semibold text-brand-700 disabled:text-neutral-400"
      >
        {secondsLeft > 0 ? `Resend available in ${secondsLeft}s` : "Resend code"}
      </button>
    </AuthShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailForm />
    </Suspense>
  );
}
