import assert from "node:assert/strict";
import test from "node:test";
import {
  createResetSession,
  generateOtp,
  hashOtp,
  verifyOtpHash,
  verifyResetSession,
} from "@/lib/password-reset";

process.env.PASSWORD_RESET_SECRET = "test-password-reset-secret";

test("generates six-digit OTP values", () => {
  for (let index = 0; index < 100; index += 1) {
    assert.match(generateOtp(), /^\d{6}$/);
  }
});

test("verifies OTP hashes without storing the raw OTP", () => {
  const otp = "123456";
  const storedHash = hashOtp(otp);

  assert.notEqual(storedHash, otp);
  assert.equal(verifyOtpHash(otp, storedHash), true);
  assert.equal(verifyOtpHash("654321", storedHash), false);
});

test("creates and verifies password reset sessions", () => {
  const email = "user@example.com";
  const token = createResetSession(email);

  assert.equal(verifyResetSession(token), email);
  assert.equal(verifyResetSession("invalid-token"), null);
});
