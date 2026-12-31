import { brand } from "@/lib/brand";

export function emailVerificationTemplate(otp: string, expiryMinutes: number) {
  const subject = `${brand.name} email verification code`;
  const text = [
    `Use this one-time code to verify your ${brand.name} email address: ${otp}`,
    `This code expires in ${expiryMinutes} minutes.`,
    "If you did not create this account, ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6; max-width: 560px">
      <h1 style="font-size: 22px; margin-bottom: 16px">${brand.name} email verification</h1>
      <p>Use the one-time code below to verify your email address:</p>
      <div style="font-size: 28px; font-weight: 700; letter-spacing: 8px; background: #f3f4f6; border-radius: 8px; padding: 16px; text-align: center">
        ${otp}
      </div>
      <p>This code expires in ${expiryMinutes} minutes.</p>
      <p>If you did not create this account, ignore this email.</p>
    </div>
  `;

  return { subject, text, html };
}
