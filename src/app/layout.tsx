import type { Metadata, Viewport } from "next";
import { Ancizar_Sans, Ancizar_Serif, Story_Script } from "next/font/google";
import { DesignArrives } from "@/design/arrive";
import { Arrive } from "@/kit/Arrive";
import { Shell } from "@/shell/Shell";
import { SITE } from "@/site";
import { LanguageRuntime } from "./language";
import "./globals.css";

// Two faces of one family, drawn at the national university of Colombia. The pen writes one line on a page.
const serif = Ancizar_Serif({ subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-ancizar-serif" });
const sans = Ancizar_Sans({ subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-ancizar" });
const pen = Story_Script({ subsets: ["latin", "latin-ext"], weight: "400", display: "swap", variable: "--font-story" });

const card = { url: "/social/en.png", width: 1200, height: 630 };

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  alternates: { canonical: "/" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml", sizes: "any" }], apple: "/icons/apple.png" },
  openGraph: { type: "website", siteName: SITE.name, title: SITE.title, description: SITE.description, url: "/", images: [card] },
  twitter: { card: "summary_large_image", title: SITE.title, description: SITE.description, images: [card.url] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  // The bar and the form at the bottom of the editor move up with the keyboard of a phone.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9f0fa" },
    { media: "(prefers-color-scheme: dark)", color: "#111c30" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${serif.variable} ${sans.variable} ${pen.variable}`}>
      <head>
        <DesignArrives here="new" />
      </head>
      <body>
        <Arrive />
        <Shell>{children}</Shell>
        <LanguageRuntime />
      </body>
    </html>
  );
}
