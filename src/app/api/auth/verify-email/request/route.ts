import dbConnect from "@/lib/db";
import { isValidEmail, normalizeEmail } from "@/lib/auth-config";
import {
  generateOtp,
  getOtpExpiryMinutes,
  getOtpResendCooldownSeconds,
  hashOtp,
} from "@/lib/password-reset";
import { emailVerificationTemplate } from "@/lib/mail/templates/email-verification";
import { sendMail } from "@/lib/mail/mailer";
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
  if (!isValidEmail(email)) return fail("Enter a valid email address", 400);

  try {
    await dbConnect();
    const user = await UserModel.findOne({ email }).select("_id isVerified").lean();
    if (!user) return fail("No account exists for this email address.", 404);
    if (user.isVerified) return Response.json({ success: true, alreadyVerified: true });

    const now = new Date();
    const existing = await EmailVerificationModel.findOne({ email })
      .select("otpHash resendAvailableAt")
      .lean();

    if (existing?.otpHash && existing.resendAvailableAt > now) {
      return Response.json({
        success: true,
        resendAvailableAt: existing.resendAvailableAt.toISOString(),
      });
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const otpExpiryMinutes = getOtpExpiryMinutes();
    const resendAvailableAt = new Date(now.getTime() + getOtpResendCooldownSeconds() * 1_000);
    const otpExpiresAt = new Date(now.getTime() + otpExpiryMinutes * 60_000);

    await EmailVerificationModel.findOneAndUpdate(
      { email },
      {
        $set: {
          email,
          otpHash,
          otpExpiresAt,
          expiresAt: otpExpiresAt,
          resendAvailableAt,
          attempts: 0,
          verifiedAt: undefined,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const template = emailVerificationTemplate(otp, otpExpiryMinutes);
    try {
      await sendMail({
        to: email,
        subject: template.subject,
        text: template.text,
        html: template.html,
      });
    } catch (error) {
      await EmailVerificationModel.deleteOne({ email, otpHash });
      console.error("Email verification failed:", error instanceof Error ? error.message : error);
      return fail("We couldn't send the verification email. Please try again.", 502);
    }

    return Response.json({
      success: true,
      resendAvailableAt: resendAvailableAt.toISOString(),
    });
  } catch (error) {
    console.error("Email verification request failed:", error instanceof Error ? error.message : error);
    return fail("We couldn't process your request. Please try again.", 500);
  }
}
