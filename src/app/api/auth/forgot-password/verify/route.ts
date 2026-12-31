import dbConnect from "@/lib/db";
import { isValidEmail, normalizeEmail } from "@/lib/auth-config";
import {
  createResetSession,
  getOtpMaxAttempts,
  getResetSessionExpiryMinutes,
  hashResetToken,
  verifyOtpHash,
} from "@/lib/password-reset";
import PasswordResetModel from "@/models/PasswordReset";

function fail(message: string, status: number) {
  return Response.json({ success: false, message }, { status });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request body", 400);
  }

  const email = normalizeEmail(body.email);
  const otp = typeof body.otp === "string" ? body.otp.trim() : "";
  if (!isValidEmail(email)) return fail("Enter a valid email address", 400);
  if (!/^\d{6}$/.test(otp)) return fail("Enter the 6-digit code from your email", 400);

  try {
    await dbConnect();
    const record = await PasswordResetModel.findOne({ email });
    const now = new Date();

    if (
      !record?.otpHash ||
      !record.otpExpiresAt ||
      record.otpExpiresAt <= now ||
      record.otpConsumedAt
    ) {
      return fail("That code is invalid or has expired", 400);
    }

    if (!verifyOtpHash(otp, record.otpHash)) {
      record.attempts += 1;
      if (record.attempts >= getOtpMaxAttempts()) {
        record.otpHash = undefined;
        record.otpExpiresAt = undefined;
        record.otpConsumedAt = now;
      }
      await record.save();
      return fail("That code is invalid", 400);
    }

    const resetToken = createResetSession(email);
    record.otpHash = undefined;
    record.otpExpiresAt = undefined;
    record.otpConsumedAt = now;
    record.resetTokenHash = hashResetToken(resetToken);
    record.resetTokenExpiresAt = new Date(
      now.getTime() + getResetSessionExpiryMinutes() * 60_000
    );
    record.expiresAt = record.resetTokenExpiresAt;
    await record.save();

    return Response.json({
      success: true,
      resetToken,
      message: "Code verified.",
    });
  } catch (error) {
    console.error("Password reset verification failed:", error instanceof Error ? error.message : error);
    return fail("We couldn't verify that code. Please try again.", 500);
  }
}
