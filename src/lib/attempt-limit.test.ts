import assert from "node:assert/strict";
import test from "node:test";
import {
  SIGN_IN_MAX_ATTEMPTS,
  SIGN_IN_WINDOW_MS,
  SIGN_UP_MAX_ATTEMPTS,
  SIGN_UP_WINDOW_MS,
} from "@/lib/attempt-limit";

test("attempt limits use the configured windows", () => {
  assert.equal(SIGN_IN_MAX_ATTEMPTS, 5);
  assert.equal(SIGN_IN_WINDOW_MS, 15 * 60_000);
  assert.equal(SIGN_UP_MAX_ATTEMPTS, 5);
  assert.equal(SIGN_UP_WINDOW_MS, 60 * 60_000);
});
