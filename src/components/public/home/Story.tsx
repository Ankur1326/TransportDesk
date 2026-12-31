"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { SIGN_UP_HREF } from "@/lib/brand";
import { facts, home, lrCopies, problems, sample, workflow } from "@/lib/marketing";
import "./home.css";

const { lr, trip } = sample;
const stamps = ["BOOKED", "PRINTED", "ON ROUTE", "DELIVERED", "BILLED", "PAID"];
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Truck() {
  return (
    <svg className="hm-truck" viewBox="0 0 210 90" aria-hidden="true">
      <g className="hm-body">
        <rect x="4" y="14" width="136" height="50" rx="3" fill="#b95f25" />
        <path d="M10 22h124M10 56h124" stroke="#fbece0" strokeWidth="3" strokeDasharray="10 6" />
        <text x="72" y="44" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">
          {lr.from} → {lr.to}
        </text>
        <path d="M144 24h36l24 24v20h-60z" fill="#914817" />
        <path d="M154 30h22l16 17h-38z" fill="#dbeafe" />
      </g>
      {[32, 64, 176].map((x) => (
        <g key={x} className="hm-wheel">
          <circle cx={x} cy="72" r="14" fill="#1b1916" />
          <path d={`M${x - 8} 72h16M${x} 64v16`} stroke="#d1ccc5" strokeWidth="3" />
        </g>
      ))}
    </svg>
  );
}

function Sheet({ stamp, write = false }: { stamp: string; write?: boolean }) {
  const rows = [
    ["From → To", `${lr.from} → ${lr.to}`],
    ["Consignor", lr.consignor],
    ["Consignee", lr.consignee],
    ["Goods", lr.goods],
    ["Freight", lr.freight],
  ];
  return (
    <div className="relative rounded-lg border border-neutral-300 bg-white p-5 pb-16 shadow-lg">
      <p className="flex justify-between font-mono text-caption text-neutral-600">
        <span>LR No. {lr.number}</span>
        <span>{sample.label}</span>
      </p>
      <dl className="mt-3 divide-y divide-dashed divide-neutral-200">
        {rows.map(([label, value], i) => (
          <div key={label} className="flex justify-between gap-4 py-2 text-body-sm">
            <dt className="text-neutral-500">{label}</dt>
            <dd
              className={write ? "hm-field text-right font-semibold" : "text-right font-semibold"}
              style={write ? { animationDelay: `${1.4 + i * 0.35}s` } : undefined}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <span key={stamp} className="hm-stamp" style={write ? undefined : { animationDelay: "0s" }}>
        {stamp}
      </span>
    </div>
  );
}

export function Story() {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);
  const [freight, setFreight] = useState(42000);
  const [hire, setHire] = useState(36500);
  const profit = freight - hire;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reveal = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.setAttribute("data-seen", "");
          reveal.unobserve(e.target);
        }),
      { threshold: 0.2 }
    );
    el.querySelectorAll("[data-reveal],.hm-fan").forEach((n) => reveal.observe(n));
    el.classList.add("hm-on");
    const steps = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step));
        }),
      { rootMargin: "-45% 0px -45% 0px" }
    );
    el.querySelectorAll("[data-step]").forEach((n) => steps.observe(n));
    return () => {
      reveal.disconnect();
      steps.disconnect();
    };
  }, []);

  const words = home.hero.headline.split(/(bilty|truck|money)/);

  return (
    <div ref={root} className={paused ? "hm hm-paused" : "hm"}>
      <section className="pt-14">
        <Container className="grid items-center gap-10 pb-6 lg:grid-cols-2">
          <div>
            <p className="eyebrow">{home.hero.eyebrow}</p>
            <h1 className="mt-4">
              {words.map((w, i) =>
                i % 2 ? (
                  <span key={i} className="hm-u" style={{ animationDelay: `${i * 0.4}s` }}>{w}</span>
                ) : (
                  w
                )
              )}
            </h1>
            <p className="mt-5 text-lead text-neutral-600">{home.hero.subhead}</p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link href={SIGN_UP_HREF} className="focus-ring inline-flex h-12 items-center rounded-lg bg-brand-800 px-6 font-semibold text-white hover:bg-brand-900">
                {home.hero.primaryCta}
              </Link>
              <a href="#how-it-works" className="focus-ring rounded font-semibold text-brand-800">{home.hero.secondaryCta} ↓</a>
            </div>
            <p className="mt-4 text-caption text-neutral-500">{home.hero.reassurance.join(" · ")}</p>
          </div>
          <div className="hm-sheet">
            <Sheet stamp="DELIVERED" write />
          </div>
        </Container>
        <div className="hm-scene" aria-hidden="true">
          <div className="hm-hills" />
          <div className="hm-road" />
          <Truck />
        </div>
        <button type="button" onClick={() => setPaused(!paused)} className="hm-pause focus-ring mx-auto my-2 block min-h-11 rounded px-4 text-caption text-neutral-600 underline">
          {paused ? "Play animation" : "Pause animation"}
        </button>
      </section>

      <Section>
        <SectionHeading title={home.problemsHeading} description={home.problemsIntro} />
        <div className="mt-10 divide-y divide-neutral-200">
          {problems.map((p) => (
            <div key={p.id} data-reveal className="grid gap-3 py-7 md:grid-cols-2 md:gap-10">
              <h3>{p.moment}</h3>
              <p className="text-neutral-600">{p.answer}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section background="muted">
        <SectionHeading title={home.copiesHeading} description={home.copiesBody} />
        <div className="hm-fan mt-10 grid gap-4 md:grid-cols-4">
          {lrCopies.map((c, i) => (
            <div key={c.key} className="hm-copy rounded-lg border border-neutral-300 bg-white p-5 shadow-md" style={{ "--x": `${(1.5 - i) * 100}%`, "--r": `${(i - 1.5) * 4}deg` } as CSSProperties}>
              <p className="font-mono text-caption text-neutral-500">LR No. {lr.number}</p>
              <h3 className="mt-6">{c.label}</h3>
              <p className="mt-2 text-body-sm text-neutral-600">{c.goesTo}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="how-it-works" className="scroll-mt-16">
        <SectionHeading title={home.workflowHeading} />
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div className="hidden lg:block">
            <div className="sticky top-24">
              <Sheet stamp={stamps[step]} />
              <div className="relative mx-6 mt-10 border-t-2 border-dashed border-brand-300" aria-hidden="true">
                <span className="absolute -top-4 -translate-x-1/2 text-2xl transition-all duration-500" style={{ left: `${(step / (workflow.length - 1)) * 100}%` }}>
                  <span className="inline-block -scale-x-100">🚚</span>
                </span>
              </div>
              <p className="mt-4 flex justify-between text-caption text-neutral-500"><span>{lr.from}</span><span>{lr.to}</span></p>
            </div>
          </div>
          <ol>
            {workflow.map((w, i) => (
              <li key={w.stage} data-step={i} className={`border-l-4 py-12 pl-6 transition-colors lg:min-h-72 ${i === step ? "border-brand-700" : "border-neutral-200"}`}>
                <p className="font-mono text-caption text-brand-800">{stamps[i]}</p>
                <h3 className="mt-2">{w.stage}</h3>
                <p className="mt-2 text-neutral-600">{w.text}</p>
                <p className="mt-1 text-caption text-neutral-500">In the app: {w.where}</p>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section background="muted">
        <SectionHeading title="Did the trip make money?" description="Try it with your own numbers. Nothing is saved." />
        <div data-reveal className="mx-auto mt-8 grid max-w-2xl gap-4 sm:grid-cols-2">
          {([["LR freight (₹)", freight, setFreight], ["Hire cost (₹)", hire, setHire]] as const).map(([label, value, set]) => (
            <label key={label} className="text-body-sm font-semibold">
              {label}
              <input type="number" min={0} inputMode="numeric" value={value || ""} placeholder={label.startsWith("LR") ? String(trip.lrFreight) : String(trip.hireCost)} onChange={(e) => set(Math.max(0, Number(e.target.value)))} className="focus-ring mt-1 block h-12 w-full rounded-lg border border-neutral-300 bg-white px-3 font-mono" />
            </label>
          ))}
          <p className={`text-2xl font-bold sm:col-span-2 ${profit < 0 ? "text-red-700" : "text-green-700"}`} aria-live="polite">
            {profit < 0 ? "Loss" : "Profit"} {rupees(Math.abs(profit))}
            {freight > 0 && ` · margin ${((profit / freight) * 100).toFixed(1)}%`}
          </p>
        </div>
      </Section>

      <Section>
        <SectionHeading title={home.factsHeading} description="There is no GPS tracking. Your team updates each delivery status." />
        <ul className="mx-auto mt-8 max-w-2xl divide-y divide-neutral-200">
          {facts.map((f) => (
            <li key={f.label} data-reveal className="py-3">
              <strong>✓ {f.value} {f.label}</strong>
              <span className="block text-body-sm text-neutral-600">{f.note}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center">
          <Link href="/features" className="focus-ring rounded font-semibold text-brand-800">See all features →</Link>
        </p>
      </Section>
    </div>
  );
}
