import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7", className)}>
      <defs>
        <linearGradient id="ss-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366F1" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#ss-g)" />
      <path
        d="M8 20.5c2.2-.2 3.6-2.6 4.6-5.4.8-2.3 1.8-4.6 3.2-4.6 1.6 0 .6 4.2-.6 7-1 2.4-.6 3.6.6 3.6 1.7 0 2.6-2.7 3.6-2.7.9 0 .6 2.2 1.7 2.2.8 0 1.5-.6 2.9-.6"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8 24h16" stroke="#fff" strokeOpacity=".45" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-semibold tracking-tight", className)} aria-label="SignatureStudio home">
      <LogoMark />
      <span dir="ltr" translate="no">
        Signature<span className="text-primary">Studio</span>
      </span>
    </Link>
  );
}
