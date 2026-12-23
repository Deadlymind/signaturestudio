import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/shell/Footer";
import { Header } from "@/shell/Header";
import { QUESTIONS } from "./questions";
import "../article.css";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers about SignatureStudio: pictures in signatures, dark mode, Outlook, size limits, signatures for a team, and where your data is kept.",
  alternates: { canonical: "/faq/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: QUESTIONS.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

export default function FaqPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Header />
      <main id="content" className="wrap article">
        <h1>Before you paste</h1>
        <dl className="questions">
          {QUESTIONS.map(({ id, q, a }) => (
            <div key={id} id={id}>
              <dt>{q}</dt>
              <dd>
                <p>{a}</p>
              </dd>
            </div>
          ))}
        </dl>
        <div className="article-actions">
          <Link href="/editor/" className="btn btn-main">
            Open the editor
          </Link>
          <Link href="/guides/" className="btn">
            Install guides
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
