import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { CompatibilityNote, INSTALL_GUIDES, InstallGuide } from "@/components/install-guide";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "How to Install an Email Signature in Gmail, Outlook, Apple Mail & Thunderbird",
  description:
    "Step-by-step instructions to add an HTML email signature to Gmail, Outlook (Windows, Mac, web), Apple Mail and Thunderbird, plus tips for images and email client compatibility.",
  alternates: { canonical: "/guides" },
};

const SUPPORT: { feature: string; values: [boolean | string, boolean | string, boolean | string, boolean | string] }[] = [
  { feature: "Table layout", values: [true, true, true, true] },
  { feature: "Inline CSS colours & fonts", values: [true, true, true, true] },
  { feature: "Hosted PNG/JPG images", values: [true, true, true, true] },
  { feature: "Rounded corners", values: [true, "Not on Windows", true, true] },
  { feature: "SVG images", values: [false, false, true, true] },
  { feature: "Base64 embedded images", values: [false, false, "Partial", "Partial"] },
  { feature: "Web fonts", values: [false, false, true, true] },
  { feature: "JavaScript", values: [false, false, false, false] },
];

function Cell({ v }: { v: boolean | string }) {
  if (v === true) return <CheckCircle2 className="mx-auto size-4 text-emerald-500" aria-label="Supported" />;
  if (v === false) return <XCircle className="mx-auto size-4 text-muted-foreground/60" aria-label="Not supported" />;
  return <span className="text-xs text-amber-600 dark:text-amber-400">{v}</span>;
}

export default function GuidesPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Install your email signature</h1>
        <p className="mt-4 text-muted-foreground">
          Create your signature in the{" "}
          <Link href="/editor" className="font-medium text-primary underline-offset-4 hover:underline">
            editor
          </Link>
          , then follow the steps for your email client. Covered here: {INSTALL_GUIDES.map((g) => g.name).join(", ")}.
        </p>

        <div className="mt-10 rounded-2xl border bg-card p-5 sm:p-6">
          <InstallGuide />
        </div>

        <section id="compatibility" className="mt-16 scroll-mt-20">
          <h2 className="text-2xl font-semibold tracking-tight">Email client compatibility</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            What the major clients support, and why SignatureStudio generates signatures the way it does.
          </p>
          <div className="mt-6 overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-start">
                <tr>
                  <th className="px-4 py-3 font-medium">Feature</th>
                  {INSTALL_GUIDES.map((g) => (
                    <th key={g.id} className="px-3 py-3 text-center font-medium">
                      {g.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SUPPORT.map((row) => (
                  <tr key={row.feature} className="border-t">
                    <td className="px-4 py-2.5">{row.feature}</td>
                    {row.values.map((v, i) => (
                      <td key={i} className="px-3 py-2.5 text-center">
                        <Cell v={v} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-6">
            <CompatibilityNote />
          </div>
          <h3 className="mt-10 text-lg font-semibold">Image checklist</h3>
          <ul className="mt-3 grid list-disc gap-2 ps-5 text-sm text-muted-foreground">
            <li>Host images publicly and use the direct image URL (it should open just the image in a browser tab).</li>
            <li>Use https:// — insecure http:// images are blocked by many clients.</li>
            <li>Use PNG or JPG. Avoid SVG, WebP and base64 data URIs.</li>
            <li>Upload images at 2× the displayed size for sharp results on high-DPI screens, and keep each under ~100 KB.</li>
            <li>Many clients block images until the recipient allows them — that&apos;s why every image has alt text.</li>
          </ul>
        </section>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-muted/40 p-6">
          <div>
            <h2 className="font-semibold">Don&apos;t have a signature yet?</h2>
            <p className="text-sm text-muted-foreground">It takes about two minutes.</p>
          </div>
          <Button asChild>
            <Link href="/editor">
              Open the editor <ArrowRight className="rtl:rotate-180" />
            </Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
