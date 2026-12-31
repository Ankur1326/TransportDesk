import dbConnect from "@/lib/db";
import UserModel from "@/models/User";
import { ensureUserCompany } from "@/lib/company-provision";
import EmailVerificationModel from "@/models/EmailVerification";
import { sendMail } from "@/lib/mail/mailer";
import { emailVerificationTemplate } from "@/lib/mail/templates/email-verification";
import {
  generateOtp,
  getOtpExpiryMinutes,
  getOtpResendCooldownSeconds,
  hashOtp,
} from "@/lib/password-reset";
import { incrementAttempt, isAttemptLimited, requestIp } from "@/lib/attempt-limit";
import {
  isStrongPassword,
  isValidEmail,
  normalizeEmail,
} from "@/lib/auth-config";

function fail(message: string, status: number, field?: string) {
  return Response.json({ success: false, message, field }, { status });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request body", 400);
  }

  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim().slice(0, 80) : "";
  if (!isValidEmail(email)) return fail("Enter a valid email address", 400, "email");
  if (!isStrongPassword(password)) {
    return fail("Password must be 8+ characters with upper and lower case letters and a number", 400, "password");
  }

  try {
    await dbConnect();
    const ip = requestIp(request);
    if (await isAttemptLimited("sign-up", ip)) {
      return fail("Too many sign-up attempts. Please try again later.", 429);
    }
    await incrementAttempt("sign-up", ip);

    const existing = await UserModel.findOne({ email }).select("_id").lean();
    if (existing) {
      return fail("An account with this email already exists. Try signing in instead.", 409, "email");
    }

    const user = await UserModel.create({
      email,
      password, // hashed by the model's pre-save hook
      fullName,
      role: "transporter",
      isVerified: false,
      isApproved: true, // self-serve SaaS: new accounts can sign in immediately
    } as never) as unknown as { _id: { toString(): string } };

    // Each new sign-up gets its own company; all of its data is scoped by it.
    await ensureUserCompany(user._id.toString(), { fresh: true, companyName: fullName });

    const otp = generateOtp();
    const otpExpiryMinutes = getOtpExpiryMinutes();
    const otpExpiresAt = new Date(Date.now() + otpExpiryMinutes * 60_000);
    const resendAvailableAt = new Date(
      Date.now() + getOtpResendCooldownSeconds() * 1_000
    );

    await EmailVerificationModel.create({
      email,
      otpHash: hashOtp(otp),
      otpExpiresAt,
      expiresAt: otpExpiresAt,
      resendAvailableAt,
      attempts: 0,
    });

    const template = emailVerificationTemplate(otp, otpExpiryMinutes);
    try {
      await sendMail({
        to: email,
        subject: template.subject,
        text: template.text,
        html: template.html,
      });
    } catch (error) {
      await EmailVerificationModel.deleteOne({ email });
      console.error("Sign-up verification email failed:", error instanceof Error ? error.message : error);
      return Response.json(
        {
          success: false,
          email,
          message: "Your account was created, but we couldn't send the verification email. Please request a new code.",
        },
        { status: 502 }
      );
    }

    return Response.json(
      {
        success: true,
        email,
        message: "Account created. Check your email for a verification code.",
      },
      { status: 201 }
    );
  } catch (error) {
    // Two simultaneous sign-ups for the same email hit the unique index.
    console.error("Error registering user:", error instanceof Error ? error.message : error);
    return fail("We couldn't create your account. Please try again.", 500);
  }
}
