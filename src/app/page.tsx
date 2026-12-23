import { Story_Script } from "next/font/google";
import { Home } from "@/home/Home";
import { Footer } from "@/shell/Footer";
import { Header } from "@/shell/Header";
import { SITE } from "@/site";

/** Writes one line, on this page alone. */
const pen = Story_Script({ subsets: ["latin"], weight: "400", display: "swap", variable: "--font-story" });

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE.name,
  url: SITE.url,
  description: SITE.description,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Header />
      <main id="content" className={pen.variable}>
        <Home />
      </main>
      <Footer />
    </>
  );
}
