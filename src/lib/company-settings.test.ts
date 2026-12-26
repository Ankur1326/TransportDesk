import { test } from "node:test";
import assert from "node:assert/strict";
import { getCompanyAddressLines, normalizeCompanySettings } from "./company-settings";

test("company address lines include both street lines followed by locality", () => {
  assert.deepEqual(
    getCompanyAddressLines({
      addressLine: "Plot 104/A",
      addressLine2: "Near the industrial estate",
      city: "Cuttack",
      state: "Odisha",
      pinCode: "754001",
      country: "India",
    }),
    [
      "Plot 104/A, Cuttack, Odisha, 754001, India",
      "Near the industrial estate, Cuttack, Odisha, 754001, India",
    ]
  );
});

test("company address lines omit blanks and normalize older settings without line 2", () => {
  const settings = normalizeCompanySettings({ addressLine: "  Main Road  ", city: "  Cuttack  " });

  assert.equal(settings.addressLine2, "");
  assert.deepEqual(getCompanyAddressLines(settings), ["Main Road, Cuttack, India"]);
});

test("company locality is shown once when both street lines are blank", () => {
  assert.deepEqual(
    getCompanyAddressLines({
      addressLine: "",
      addressLine2: " ",
      city: "Cuttack",
      state: "",
      pinCode: "754001",
      country: "India",
    }),
    ["Cuttack, 754001, India"]
  );
});
