import { Check, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PROGRAMS } from "@/engine/programs";
import { Steps } from "@/parts/StepLine";
import { Footer } from "@/shell/Footer";
import { Header } from "@/shell/Header";
import "../article.css";

export const metadata: Metadata = {
  title: "How to install an email signature in Gmail, Outlook, Apple Mail and Thunderbird",
  description: "Step by step: where to paste an HTML signature in Gmail, Outlook for Windows, Mac and the web, Apple Mail, iPhone and Thunderbird, and what each program can show.",
  alternates: { canonical: "/guides/" },
};

const SEEN = ["Gmail", "Outlook", "Apple Mail", "Thunderbird"] as const;
type Answer = "Yes" | "No" | "Partly" | "Not on Windows";
const SUPPORT: readonly { feature: string; answers: readonly [Answer, Answer, Answer, Answer] }[] = [
  { feature: "Layout with tables", answers: ["Yes", "Yes", "Yes", "Yes"] },
  { feature: "Colours and typefaces written on each line", answers: ["Yes", "Yes", "Yes", "Yes"] },
  { feature: "PNG and JPG pictures with a public address", answers: ["Yes", "Yes", "Yes", "Yes"] },
  { feature: "Rounded corners", answers: ["Yes", "Not on Windows", "Yes", "Yes"] },
  { feature: "SVG pictures", answers: ["No", "No", "Yes", "Yes"] },
  { feature: "Pictures written into the HTML", answers: ["No", "No", "Partly", "Partly"] },
  { feature: "Typefaces from the web", answers: ["No", "No", "Yes", "Yes"] },
  { feature: "Scripts", answers: ["No", "No", "No", "No"] },
];

export default function GuidesPage() {
  return (
    <>
      <Header />
      <main id="content" className="wrap article">
        <h1>Where to paste it</h1>
        <p className="lead">Copy your signature in the editor, then follow the steps for your mail program. Send yourself a letter at the end: that is the only real test.</p>
        <div className="guide">
          <nav className="guide-list" aria-label="Mail programs">
            <ul>
              {PROGRAMS.map((program) => (
                <li key={program.id}>
                  <a href={`#${program.id}`}>{program.name}</a>
                </li>
              ))}
              <li>
                <a href="#compatibility">What each program can show</a>
              </li>
            </ul>
          </nav>
          <div className="guide-programs">
            {PROGRAMS.map((program) => (
              <section key={program.id} id={program.id}>
                <h2>{program.name}</h2>
                <p className="guide-way">{program.way === "code" ? "Copy it as code: choose this program beside the copy button." : "Copy it as it looks: the big button in the editor does that."}</p>
                <Steps program={program} />
              </section>
            ))}
          </div>
        </div>
        <section id="compatibility" className="support">
          <h2>What each program can show</h2>
          <p>Signatures made here only use what has a “Yes” in every column. Rounded corners are the exception: where they are missing, they simply turn square.</p>
          <table>
            <thead>
              <tr>
                <th scope="col">Feature</th>
                {SEEN.map((name) => (
                  <th key={name} scope="col" translate="no">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SUPPORT.map(({ feature, answers }) => (
                <tr key={feature}>
                  <th scope="row">{feature}</th>
                  {answers.map((answer, i) => (
                    <td key={SEEN[i]} data-program={SEEN[i]}>
                      <span className={answer === "Yes" ? "yes" : "no"}>
                        {answer === "Yes" && <Check size={18} strokeWidth={2.4} aria-hidden="true" />}
                        {answer === "No" && <X size={18} strokeWidth={2.4} aria-hidden="true" />}
                        <span>{answer}</span>
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Before you use a picture</h3>
          <ul>
            <li>Put it online and use its own address. It should open just the picture in a browser tab, not a page around it.</li>
            <li>The address begins with https://. Many programs block pictures from http:// addresses.</li>
            <li>PNG and JPG are safe. SVG and WebP are not.</li>
            <li>Make it twice as wide as it is shown, so that it is sharp on good screens, and keep the file below 100 KB.</li>
            <li>Many programs show no pictures until the reader agrees. The alt text stands in for them.</li>
          </ul>
        </section>
        <div className="envelope waiting">
          <div className="envelope-paper">
            <h2>No signature yet?</h2>
            <Link href="/editor/" className="btn btn-main">
              Open the editor
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
