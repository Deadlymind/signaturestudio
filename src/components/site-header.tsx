import { LanguageMenu } from "../app/language";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/#features", label: "Features" },
  { href: "/#templates", label: "Templates" },
  { href: "/guides", label: "Install guides" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-background/80 backdrop-blur-lg supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Logo className="max-[480px]:[&>span]:hidden" />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1.5">
          <LanguageMenu />

          <ThemeToggle />
          {/* On a narrow phone the full label does not fit beside the logo,
              so it shortens to "Create"; the link keeps its full name. */}
          <Button asChild>
            <Link href="/editor" aria-label="Create signature">
              <span className="hidden sm:inline">Create signature</span>
              <span className="sm:hidden">Create</span>
              <ArrowRight className="hidden rtl:rotate-180 sm:block" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-[1.5fr_1fr_1fr] sm:px-6">
        <div className="grid content-start gap-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            A free, private email signature generator. Everything runs in your browser — no account, no tracking, no servers.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Product</h2>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-foreground" href="/editor">Signature editor</Link></li>
            <li><Link className="hover:text-foreground" href="/#templates">Templates</Link></li>
            <li><Link className="hover:text-foreground" href="/#features">Features</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Help</h2>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-foreground" href="/guides">Installation guides</Link></li>
            <li><Link className="hover:text-foreground" href="/guides#compatibility">Email compatibility</Link></li>
            <li><Link className="hover:text-foreground" href="/#faq">FAQ</Link></li>
            <li><a className="hover:text-foreground" href="https://deadlymind.com/loadout">More free tools</a></li>
            <li><a className="hover:text-foreground" href="https://github.com/Deadlymind/signaturestudio">Source on GitHub</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground sm:px-6">
          SignatureStudio is an independent tool. Gmail, Outlook, Apple Mail and Thunderbird are trademarks of their respective owners.
        </p>
      </div>
    </footer>
  );
}
