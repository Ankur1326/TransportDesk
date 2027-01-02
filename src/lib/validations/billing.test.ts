import assert from "node:assert/strict";
import test from "node:test";
import { billingFormSchema, buildDefaultValues } from "./billing";

test("accepts 10-digit and 11-digit bilty mobile numbers", () => {
  const values = buildDefaultValues("TEST");

  values.consignor.mobile = "9876543210";
  values.consignee.mobile = "09876543210";
  values.vehicle.driverMobile = "09876543210";

  assert.equal(billingFormSchema.safeParse(values).success, true);
});

test("rejects 11-digit bilty mobile numbers that do not start with 0", () => {
  const values = buildDefaultValues("TEST");
  values.consignor.mobile = "19876543210";

  assert.equal(billingFormSchema.safeParse(values).success, false);
});
