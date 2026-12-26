import assert from "node:assert/strict";
import test from "node:test";

import { parseCopies, publicLrPdfPath } from "@/lib/lr-copies";

test("public transporter copy links use the BiltyX-compatible URL shape", () => {
  assert.equal(
    publicLrPdfPath("8d777c5b-02bc-472e-b031-44c8b28b8df0", "transporter"),
    "/b/8d777c5b-02bc-472e-b031-44c8b28b8df0?copy_type=transporter"
  );
});

test("transporter copy type resolves to its own copy", () => {
  assert.deepEqual(parseCopies("transporter"), { ok: true, copies: ["transporter"] });
});
