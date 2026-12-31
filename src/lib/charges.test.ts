import assert from "node:assert/strict";
import test from "node:test";
import { billingFormSchema } from "@/lib/validations/billing";

test("keeps printHidden when billing form data is parsed", () => {
  const result = billingFormSchema.parse({
    consignmentNumber: "1",
    bookingDate: "2026-12-31",
    consignor: { name: "A", address: "", mobile: "" },
    consignee: { name: "B", address: "", mobile: "" },
    from: { location: "Bikaner" },
    to: { location: "Ahmedabad" },
    shipment: { packages: "1", actualWeight: "1", chargeWeight: "1" },
    charges: { freight: 42000, printHidden: true },
    vehicle: {},
    tax: {},
    payment: {},
    insurance: {},
  });

  assert.equal(result.charges.printHidden, true);
});
