import dbConnect from "@/lib/db";
import { isValidEmail, normalizeEmail } from "@/lib/auth-config";
import { sendMail } from "@/lib/mail/mailer";
import { passwordResetTemplate } from "@/lib/mail/templates/password-reset";
import {
  generateOtp,
  getOtpExpiryMinutes,
  getOtpResendCooldownSeconds,
  hashOtp,
} from "@/lib/password-reset";
import PasswordResetModel from "@/models/PasswordReset";
import UserModel from "@/models/User";

const SUCCESS_RESPONSE = {
  success: true,
  message: "A password reset code has been sent.",
};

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
    const user = await UserModel.exists({ email });

    if (!user) {
      return fail("No account exists for this email address.", 404);
    }

    const now = new Date();
    const existing = await PasswordResetModel.findOne({ email })
      .select("otpHash resendAvailableAt")
      .lean();

    if (existing?.otpHash && existing.resendAvailableAt > now) {
      return Response.json(SUCCESS_RESPONSE);
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const otpExpiryMinutes = getOtpExpiryMinutes();
    const resendCooldownSeconds = getOtpResendCooldownSeconds();
    const otpExpiresAt = new Date(now.getTime() + otpExpiryMinutes * 60_000);
    const resendAvailableAt = new Date(now.getTime() + resendCooldownSeconds * 1_000);

    await PasswordResetModel.findOneAndUpdate(
      { email },
      {
        $set: {
          email,
          otpHash,
          otpExpiresAt,
          expiresAt: otpExpiresAt,
          resendAvailableAt,
          attempts: 0,
          otpConsumedAt: undefined,
          resetTokenHash: undefined,
          resetTokenExpiresAt: undefined,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const template = passwordResetTemplate(otp, otpExpiryMinutes);
    try {
      await sendMail({
        to: email,
        subject: template.subject,
        text: template.text,
        html: template.html,
      });
    } catch (error) {
      await PasswordResetModel.deleteOne({ email, otpHash });
      console.error("Password reset email failed:", error instanceof Error ? error.message : error);
      return fail("We couldn't send the reset email. Please check the email address and try again.", 502);
    }

    return Response.json(SUCCESS_RESPONSE);
  } catch (error) {
    console.error("Password reset request failed:", error instanceof Error ? error.message : error);
    return fail("We couldn't process your request. Please try again.", 500);
  }
}
