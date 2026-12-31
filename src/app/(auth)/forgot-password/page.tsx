"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { AuthAlert, AuthShell } from "@/components/auth/AuthShell";
import { PasswordField } from "@/components/auth/PasswordField";
import { TextField } from "@/components/auth/TextField";
import { Button } from "@/components/Button";
import { Check } from "@/components/icons";
import {
  PASSWORD_RULES,
  isStrongPassword,
  isValidEmail,
  normalizeEmail,
} from "@/lib/auth-config";
import { cn } from "@/lib/utils";

type Step = "request" | "verify" | "reset" | "done";

interface ApiErrorResponse {
  message?: string;
}

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  const passwordRules = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, ok: rule.test(password) })),
    [password]
  );

  function errorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
      return (error.response?.data as ApiErrorResponse | undefined)?.message ||
        "Something went wrong. Please try again.";
    }
    return "Something went wrong. Please try again.";
  }

  async function requestCode(e?: FormEvent) {
    e?.preventDefault();
    const normalized = normalizeEmail(email);
    if (!isValidEmail(normalized)) {
      setFormError("Enter a valid email address");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setSuccessMessage(null);
    try {
      await axios.post("/api/auth/forgot-password/request", { email: normalized });
      setEmail(normalized);
      setStep("verify");
      setSuccessMessage("Check your email for the 6-digit password reset code.");
      setResendSeconds(60);
      const timer = window.setInterval(() => {
        setResendSeconds((current) => {
          if (current <= 1) {
            window.clearInterval(timer);
            return 0;
          }
          return current - 1;
        });
      }, 1000);
    } catch (error) {
      setFormError(errorMessage(error));
      setSuccessMessage(null);
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyCode(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setFormError("Enter the 6-digit code from your email");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setSuccessMessage(null);
    try {
      const { data } = await axios.post("/api/auth/forgot-password/verify", {
        email,
        otp,
      });
      setResetToken(data.resetToken);
      setStep("reset");
    } catch (error) {
      setFormError(errorMessage(error));
      setSuccessMessage(null);
    } finally {
      setSubmitting(false);
    }
  }

  async function resetPassword(e: FormEvent) {
    e.preventDefault();
    if (!isStrongPassword(password)) {
      setFormError("Password doesn't meet the requirements below");
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Passwords don't match");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setSuccessMessage(null);
    try {
      await axios.post("/api/auth/forgot-password/reset", {
        resetToken,
        password,
      });
      setStep("done");
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  const titles: Record<Step, { title: string; subtitle: string }> = {
    request: {
      title: "Forgot your password?",
      subtitle: "Enter your account email and we'll send you a one-time reset code.",
    },
    verify: {
      title: "Check your email",
      subtitle: `Enter the 6-digit code sent to ${email}.`,
    },
    reset: {
      title: "Create a new password",
      subtitle: "Choose a strong password for your account.",
    },
    done: {
      title: "Password reset",
      subtitle: "Your password has been updated successfully.",
    },
  };

  return (
    <AuthShell
      title={titles[step].title}
      subtitle={titles[step].subtitle}
      footer={
        step === "done" ? (
          <Link href="/sign-in" className="font-semibold text-brand-700 hover:underline">
            Go to sign in
          </Link>
        ) : (
          <Link href="/sign-in" className="font-semibold text-brand-700 hover:underline">
            Back to sign in
          </Link>
        )
      }
    >
      {formError && <AuthAlert>{formError}</AuthAlert>}
      {successMessage && <AuthAlert tone="success">{successMessage}</AuthAlert>}

      {step === "request" && (
        <form onSubmit={requestCode} noValidate className="mt-4 space-y-4">
          <TextField
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoFocus
          />
          <Button type="submit" size="lg" isLoading={submitting} className="w-full">
            Send reset code
          </Button>
        </form>
      )}

      {step === "verify" && (
        <form onSubmit={verifyCode} noValidate className="mt-4 space-y-4">
          <TextField
            label="One-time code"
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="123456"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
            autoFocus
          />
          <Button type="submit" size="lg" isLoading={submitting} className="w-full">
            Verify code
          </Button>
          <Button
            type="button"
            variant="link"
            className="w-full"
            disabled={submitting || resendSeconds > 0}
            onClick={() => void requestCode()}
          >
            {resendSeconds > 0 ? `Resend available in ${resendSeconds}s` : "Resend code"}
          </Button>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={resetPassword} noValidate className="mt-4 space-y-4">
          <PasswordField
            label="New password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <PasswordField
            label="Confirm password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
          <ul className="space-y-1.5" aria-label="Password requirements">
            {passwordRules.map((rule) => (
              <li
                key={rule.id}
                className={cn(
                  "flex items-center gap-2 text-body-sm",
                  rule.ok ? "text-success-700" : "text-neutral-500"
                )}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {rule.label}
              </li>
            ))}
          </ul>
          <Button type="submit" size="lg" isLoading={submitting} className="w-full">
            Reset password
          </Button>
        </form>
      )}

      {step === "done" && (
        <div className="mt-4">
          <AuthAlert tone="success">You can now sign in using your new password.</AuthAlert>
        </div>
      )}
    </AuthShell>
  );
}
