import dbConnect from "@/lib/db";
import { isValidEmail, normalizeEmail } from "@/lib/auth-config";
import { getOtpMaxAttempts, verifyOtpHash } from "@/lib/password-reset";
import EmailVerificationModel from "@/models/EmailVerification";
import UserModel from "@/models/User";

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
    const record = await EmailVerificationModel.findOne({ email });
    const now = new Date();

    if (!record?.otpHash || !record.otpExpiresAt || record.otpExpiresAt <= now || record.verifiedAt) {
      return fail("That code is invalid or has expired", 400);
    }

    if (!verifyOtpHash(otp, record.otpHash)) {
      record.attempts += 1;
      if (record.attempts >= getOtpMaxAttempts()) {
        record.otpHash = undefined;
        record.otpExpiresAt = undefined;
      }
      await record.save();
      return fail("That code is invalid", 400);
    }

    const user = await UserModel.findOneAndUpdate(
      { email },
      { $set: { isVerified: true } },
      { new: true }
    ).select("_id");
    if (!user) return fail("No account exists for this email address.", 404);

    record.otpHash = undefined;
    record.otpExpiresAt = undefined;
    record.verifiedAt = now;
    record.expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1_000);
    await record.save();

    return Response.json({ success: true, message: "Email verified." });
  } catch (error) {
    console.error("Email verification failed:", error instanceof Error ? error.message : error);
    return fail("We couldn't verify that code. Please try again.", 500);
  }
}
