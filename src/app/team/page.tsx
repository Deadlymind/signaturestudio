import type { Metadata } from "next";
import { Footer } from "@/shell/Footer";
import { Header } from "@/shell/Header";
import { Team } from "@/team/Team";
import "../article.css";

export const metadata: Metadata = {
  title: "Signatures for a team",
  description: "Open a list of people from Excel or as CSV and get an email signature for everybody, in one design and one ZIP file. The list never leaves your browser.",
  alternates: { canonical: "/team/" },
};

export default function TeamPage() {
  return (
    <>
      <Header />
      <main id="content" className="wrap article">
        <h1>One list, and everybody signs alike</h1>
        <p className="lead">Open the list of your people. Each of them gets the same design with their own lines, and you get one ZIP file to hand out. The list never leaves this browser.</p>
        <Team />
      </main>
      <Footer />
    </>
  );
}
