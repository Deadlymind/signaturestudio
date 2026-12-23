import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/shell/Footer";
import { Header } from "@/shell/Header";
import "./article.css";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="content" className="wrap article lost">
        <div className="envelope">
          <div className="envelope-paper">
            <h1>Return to sender</h1>
            <p className="lead">Nobody lives at this address. Your signature is still where you left it.</p>
            <div className="article-actions">
              <Link href="/editor/" className="btn btn-main">
                Open the editor
              </Link>
              <Link href="/" className="btn">
                Home
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
