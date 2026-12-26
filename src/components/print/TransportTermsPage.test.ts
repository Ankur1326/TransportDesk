import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TransportTermsPage } from "./TransportTermsPage";

test("uses the configured company city in the terms", () => {
  const html = renderToStaticMarkup(
    React.createElement(TransportTermsPage, { companyCity: " Surat " })
  );

  assert.equal(html.match(/<strong>SURAT<\/strong>/g)?.length, 2);
  assert.equal(html.includes("{city}"), false);
});

test("uses a clear fallback when the company city is not configured", () => {
  const html = renderToStaticMarkup(
    React.createElement(TransportTermsPage, { companyCity: "" })
  );

  assert.equal(html.match(/the registered city/g)?.length, 2);
});
