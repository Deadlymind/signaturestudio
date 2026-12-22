import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Check,
  ClipboardCopy,
  Code2,
  FileJson,
  Layers,
  Lock,
  Megaphone,
  MessageCircle,
  MonitorSmartphone,
  Moon,
  Palette,
  Share2,
  ShieldCheck,
  Sparkles,
  Table2,
  Zap,
} from "lucide-react";
import { HeroDemo } from "@/components/landing/hero-demo";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { TemplateCard } from "@/components/template-card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FAQ } from "@/lib/faq";
import { TEMPLATES } from "@/lib/signature/constants";
import { createDefaultConfig } from "@/lib/signature/defaults";
import { SITE } from "@/lib/site";

const FEATURES = [
  { icon: Layers, title: "10 professional templates", text: "Corporate, minimalist and modern layouts, each fully customisable." },
  { icon: Palette, title: "Your brand, your style", text: "Accent and text colours, email-safe fonts, sizes, spacing and alignment." },
  { icon: Share2, title: "14 social networks", text: "Brand, accent, mono, badge or text-only icons in the order you choose." },
  { icon: MessageCircle, title: "WhatsApp click-to-chat", text: "A wa.me link with an optional pre-filled message." },
  { icon: CalendarClock, title: "CTA & meeting buttons", text: "Link a button to your website, special offer or booking page." },
  { icon: Megaphone, title: "Promotional banners", text: "Clickable campaign banners with alt text and width control." },
  { icon: ShieldCheck, title: "Legal disclaimer", text: "Optional confidentiality notice, styled small and unobtrusive." },
  { icon: Moon, title: "Light & dark preview", text: "Check logos and colours on both backgrounds, desktop and mobile widths." },
];

const COMPAT = [
  { icon: Table2, text: "Table-based layout — no flexbox or grid that clients strip out" },
  { icon: Code2, text: "100% inline CSS, no <style> blocks, no JavaScript" },
  { icon: Lock, text: "Absolute https:// image URLs, PNG icons (SVG is blocked by Gmail)" },
  { icon: BadgeCheck, text: "Email-safe font stacks that fall back gracefully" },
  { icon: Zap, text: "Live Gmail 10,000-character limit meter" },
  { icon: Sparkles, text: "Built-in checks for broken, insecure or unsupported images" },
];

export default function HomePage() {
  const sampleConfig = createDefaultConfig();

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE.name,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any (web browser)",
      description: SITE.description,
      url: SITE.url,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
            <div>
              <Badge variant="outline" className="mb-5 h-auto max-w-full gap-1.5 rounded-full px-3 py-1 text-xs whitespace-normal">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Free forever · No sign-up · Private by design
              </Badge>
              <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Email signatures that look{" "}
                <span className="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent">professional everywhere.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
                Design a polished HTML email signature in minutes. Pick a template, add your details, and copy it straight into
                Gmail, Outlook, Apple Mail or Thunderbird.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" asChild className="h-auto min-h-11 max-w-full px-5 py-2 text-center text-base whitespace-normal">
                  <Link href="/editor">
                    Create your signature <ArrowRight className="rtl:rotate-180" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="h-auto min-h-11 max-w-full px-5 py-2 text-center text-base whitespace-normal">
                  <Link href="#templates">Browse templates</Link>
                </Button>
              </div>
              <ul className="mt-8 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                {["Copy as rich text in one click", "Download HTML or copy source", "Saved locally in your browser", "Export & import configurations"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="size-4 text-emerald-500" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <HeroDemo />
          </div>
        </section>

        {/* Works with */}
        <section aria-label="Supported email clients" className="border-y bg-muted/30">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 py-6 text-sm font-medium text-muted-foreground sm:px-6">
            <span className="text-xs tracking-widest uppercase">Works with</span>
            {["Gmail", "Outlook", "Apple Mail", "Thunderbird", "Yahoo Mail", "iOS Mail"].map((c) => (
              <span key={c} className="text-foreground/70">
                {c}
              </span>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Everything a modern signature needs</h2>
              <p className="mt-4 text-muted-foreground">
                From a simple name and number to a full marketing footer with banner and booking link — without touching a line of code.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-xl border bg-card p-5 transition-shadow hover:shadow-md">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <f.icon className="size-4.5" />
                  </span>
                  <h3 className="mt-4 font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Templates */}
        <section id="templates" className="scroll-mt-20 border-y bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Template gallery</h2>
                <p className="mt-4 text-muted-foreground">
                  Ten layouts for every kind of sender — corporate teams, freelancers, creators and executives. Click one to start editing.
                </p>
              </div>
              <Button variant="outline" asChild>
                <Link href="/editor">
                  Open editor <ArrowRight className="rtl:rotate-180" />
                </Link>
              </Button>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TEMPLATES.map((t) => (
                <TemplateCard key={t.id} template={t} config={sampleConfig} href={`/editor?template=${t.id}`} />
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Ready in three steps</h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { icon: Layers, title: "Pick a template", text: "Start from one of ten professionally designed layouts." },
              { icon: Palette, title: "Make it yours", text: "Add your details, links and brand colours. The preview updates as you type." },
              { icon: ClipboardCopy, title: "Copy & install", text: "Copy the signature and paste it into your email client using our guides." },
            ].map((s, i) => (
              <li key={s.title} className="relative rounded-xl border bg-card p-6">
                <span className="absolute top-5 end-5 font-mono text-sm text-muted-foreground">0{i + 1}</span>
                <s.icon className="size-6 text-primary" />
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Compatibility & privacy */}
        <section className="border-y bg-muted/30">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">Designed for popular email apps</h2>
              <p className="mt-4 text-muted-foreground">
                Email clients are not browsers. SignatureStudio generates HTML the way email developers do, so your signature survives
                Gmail&apos;s sanitiser and Outlook&apos;s Word engine.
              </p>
              <ul className="mt-6 grid gap-3">
                {COMPAT.map((c) => (
                  <li key={c.text} className="flex items-start gap-3 text-sm">
                    <c.icon className="mt-0.5 size-4 shrink-0 text-primary" />
                    {c.text}
                  </li>
                ))}
              </ul>
              <p className="mt-6 rounded-lg border bg-background p-4 text-xs leading-relaxed text-muted-foreground">
                Every email client renders HTML a little differently. Expect minor variations — for example square photos in Outlook for
                Windows or simplified styling in some mobile apps. Always send a test email before rolling a signature out.
              </p>
            </div>
            <div className="grid content-start gap-4">
              {[
                { icon: Lock, title: "Your data never leaves your device", text: "No backend, no database, no analytics on your content. Everything is processed in your browser." },
                { icon: FileJson, title: "Portable configurations", text: "Export a JSON file to back up your signature or share a brand template with your team." },
                { icon: MonitorSmartphone, title: "Works on any device", text: "A responsive editor for desktop, tablet and phone, in light or dark mode." },
                { icon: Code2, title: "Works without the app", text: "The exported HTML is self-contained and keeps working without this app." },
              ].map((c) => (
                <div key={c.title} className="flex gap-4 rounded-xl border bg-card p-5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <c.icon className="size-4.5" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{c.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Frequently asked questions</h2>
          <Accordion type="single" collapsible className="mt-10">
            {FAQ.map((f, i) => (
              <AccordionItem key={f.q} value={`faq-${i}`}>
                <AccordionTrigger className="text-start text-base">{f.q}</AccordionTrigger>
                <AccordionContent className="leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* CTA */}
        <section className="px-4 pb-20 sm:px-6">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 px-6 py-14 text-center text-white sm:px-12">
            <div className="absolute inset-0 bg-grid opacity-20" />
            <h2 className="relative text-3xl font-semibold tracking-tight sm:text-4xl">Make every email count</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-white/80">
              Create a signature you&apos;re proud of in less time than it takes to write an email.
            </p>
            <Button size="lg" variant="secondary" asChild className="relative mt-8 h-auto min-h-11 max-w-full px-6 py-2 text-center text-base whitespace-normal">
              <Link href="/editor">
                Start designing — it&apos;s free <ArrowRight className="rtl:rotate-180" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
