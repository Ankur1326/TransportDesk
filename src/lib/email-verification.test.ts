import assert from "node:assert/strict";
import test from "node:test";
import {
  canCredentialsSignIn,
  prepareGoogleAccountVerification,
} from "@/lib/email-verification";

test("blocks credentials sign-in until email verification", () => {
  assert.equal(canCredentialsSignIn(false), false);
  assert.equal(canCredentialsSignIn(true), true);
});

test("Google sign-in replaces an unverified password and marks the account verified", () => {
  const update = prepareGoogleAccountVerification();

  assert.equal(update.isVerified, true);
  assert.match(update.password, /^[a-f0-9]{48}$/);
});
