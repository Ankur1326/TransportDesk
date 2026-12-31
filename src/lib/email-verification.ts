import crypto from "node:crypto";
import { generateOtp, hashOtp, verifyOtpHash } from "@/lib/password-reset";

export interface GoogleAccountVerificationUpdate {
  isVerified: true;
  password: string;
}

export function canCredentialsSignIn(isVerified: boolean): boolean {
  return isVerified;
}

export function prepareGoogleAccountVerification(): GoogleAccountVerificationUpdate {
  return {
    isVerified: true,
    password: crypto.randomBytes(24).toString("hex"),
  };
}

export { generateOtp, hashOtp, verifyOtpHash };
