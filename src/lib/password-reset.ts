import crypto from "node:crypto";
import jwt, { type JwtPayload } from "jsonwebtoken";

const OTP_LENGTH = 6;

function getSecret(): string {
  const secret = process.env.PASSWORD_RESET_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("PASSWORD_RESET_SECRET or NEXTAUTH_SECRET is required");
  return secret;
}

function parsePositiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function getOtpExpiryMinutes(): number {
  return parsePositiveInteger(process.env.OTP_TTL_MINUTES, 10);
}

export function getOtpMaxAttempts(): number {
  return parsePositiveInteger(process.env.OTP_MAX_ATTEMPTS, 5);
}

export function getOtpResendCooldownSeconds(): number {
  return parsePositiveInteger(process.env.OTP_RESEND_COOLDOWN_SECONDS, 60);
}

export function getResetSessionExpiryMinutes(): number {
  return parsePositiveInteger(process.env.PASSWORD_RESET_SESSION_TTL_MINUTES, 15);
}

export function generateOtp(): string {
  const max = 10 ** OTP_LENGTH;
  const limit = max - (max % 10);
  let value: number;
  do {
    value = crypto.randomInt(0, limit);
  } while (value >= max);
  return value.toString().padStart(OTP_LENGTH, "0");
}

export function hashOtp(otp: string): string {
  return crypto.createHmac("sha256", getSecret()).update(otp).digest("hex");
}

export function hashResetToken(token: string): string {
  return crypto.createHmac("sha256", getSecret()).update(token).digest("hex");
}

export function verifyOtpHash(otp: string, storedHash: string): boolean {
  const actual = Buffer.from(hashOtp(otp), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export function createResetSession(email: string): string {
  return jwt.sign(
    { email, purpose: "password-reset" },
    getSecret(),
    { expiresIn: `${getResetSessionExpiryMinutes()}m`, jwtid: crypto.randomUUID() }
  );
}

export function verifyResetSession(token: string): string | null {
  try {
    const payload = jwt.verify(token, getSecret()) as JwtPayload;
    if (payload.purpose !== "password-reset" || typeof payload.email !== "string") return null;
    return payload.email;
  } catch {
    return null;
  }
}
