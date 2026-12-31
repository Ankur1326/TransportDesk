import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TruckTypeIcon } from "../TruckTypeIcon";
import { TRUCK_TYPE_CATALOG } from "@/lib/lorry-hire/truck-types";

const render = (type: string | null) => renderToStaticMarkup(createElement(TruckTypeIcon, { type }));

test("every truck type draws its own icon", () => {
  const seen = new Set<string>();
  for (const t of TRUCK_TYPE_CATALOG) {
    const svg = render(t.label);
    assert.match(svg, new RegExp(`data-truck-type="${t.key}"`), t.label);
    assert.ok(svg.includes("<circle"), `${t.label} has wheels`);
    seen.add(svg);
  }
  assert.equal(seen.size, TRUCK_TYPE_CATALOG.length, "each icon is different");
});

test("icons are self-contained so they print and render in the PDF", () => {
  for (const t of TRUCK_TYPE_CATALOG) {
    const svg = render(t.label);
    assert.ok(!/(<image|<use|href=|url\(|<style|\sid=)/.test(svg), `${t.label} uses only inline shapes`);
  }
});

test("values saved by the old form still show the right icon, and unknown ones a plain truck", () => {
  assert.match(render("Pickup"), /data-truck-type="pickup"/);
  assert.match(render("Open Truck"), /data-truck-type="half-body"/);
  assert.match(render("Other"), /data-truck-type="generic"/);
  assert.match(render(null), /data-truck-type="generic"/);
});

test("icons use a single non-yellow colour and remain distinct", () => {
  const rendered = new Set<string>();
  for (const t of TRUCK_TYPE_CATALOG) {
    const svg = render(t.label);
    assert.match(svg, /text-\[#1B2559\]/);
    assert.doesNotMatch(svg, /yellow/i);
    rendered.add(svg);
  }
  assert.equal(rendered.size, TRUCK_TYPE_CATALOG.length);
});
