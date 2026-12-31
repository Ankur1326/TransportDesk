import type { Metadata } from "next";
import { Story } from "@/components/public/home/Story";
import { Faq } from "@/components/public/home/Faq";
import { CtaSection } from "@/components/public/CtaSection";
import { home } from "@/lib/marketing";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: { absolute: `${brand.name} | Transport management software` },
  description: brand.description,
  openGraph: {
    title: `${brand.name} | Transport management software`,
    description: brand.description,
    type: "website",
  },
};

export default function HomePage() {
  return (
    <>
      <Story />
      <Faq />
      <CtaSection title={home.closing.headline} description={home.closing.body} />
    </>
  );
}
