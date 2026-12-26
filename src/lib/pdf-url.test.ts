import { test } from "node:test";
import assert from "node:assert/strict";
import { freshPdfUrl } from "./pdf-url";

test("PDF freshness can include a company-level source revision", () => {
  const item = {
    updatedAt: "2026-12-26T00:00:00.000Z",
    pdfCache: {
      default: {
        url: "https://example.com/bill.pdf",
        sourceUpdatedAt: "2026-12-27T00:00:00.000Z",
      },
    },
  };

  assert.equal(
    freshPdfUrl(item, "default", "2026-12-27T00:00:00.000Z"),
    "https://example.com/bill.pdf"
  );
  assert.equal(freshPdfUrl(item, "default", "2026-12-28T00:00:00.000Z"), null);
  assert.equal(freshPdfUrl(item), null);
});
