import Image from "next/image";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
  /** "dark" for light backgrounds, "light" for dark ones. */
  tone?: "dark" | "light";
  showName?: boolean;
}

/** TransportDesk product logo. Replaces the previous generic truck mark. */
export function BrandMark({ className, tone = "dark", showName = true }: BrandMarkProps) {
  return (
    <Link href="/" className={cn("focus-ring inline-flex items-center gap-2.5 rounded-lg", className)} aria-label={`${brand.name} home`}>
      <Image
        src="/transportdesk-logo.png"
        alt={brand.name}
        width={180}
        height={48}
        priority
        className={cn(
          "h-10 w-auto max-w-[180px] object-contain",
          tone === "light" && "rounded-md bg-white px-1"
        )}
      />
      {showName && <span className="sr-only">{brand.name}</span>}
    </Link>
  );
}
