import type { Metadata } from "next";
import { DesignNote } from "@/design/DesignSwitch";
import { Footer } from "@/shell/Footer";
import { Header } from "@/shell/Header";
import { SITE } from "@/site";
import { ClearWork } from "./ClearWork";
import "../article.css";

export const metadata: Metadata = {
  title: "Privacy",
  description: "SignatureStudio has no server that receives your details. What this browser keeps, what is loaded from where, and how to delete everything.",
  alternates: { canonical: "/privacy/" },
};

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main id="content" className="wrap article">
        <h1>Your letters are your business</h1>
        <p className="lead">SignatureStudio runs in this browser. There is no account, no server that receives what you write, and no tracking.</p>
        <dl className="questions">
          <div>
            <dt>What this browser keeps</dt>
            <dd>
              <p>The signature you are working on with the pictures you prepared for it, the signatures you saved, the list of your team if you opened one, your mail program, the language and the light or dark colours.</p>
              <p>The classic design keeps its own signatures in this browser. You find them here as well, and nothing you do here changes them.</p>
              <p>All of it is in the storage of this browser on this device. Anyone who uses the same browser profile can open it.</p>
              <DesignNote />
            </dd>
          </div>
          <div>
            <dt>What is loaded</dt>
            <dd>
              <p>The pages, the typefaces and the translations come from the address you see in the address bar. After the first visit the app also opens without a connection.</p>
              <p>Pictures you enter are loaded from the addresses you gave, so that you can see them. If you choose small pictures for networks or contact lines, those come from img.icons8.com, a service by Icons8. Whoever keeps a picture can see that somebody has asked for it.</p>
            </dd>
          </div>
          <div>
            <dt>What your readers load</dt>
            <dd>
              <p>The same holds for everyone who opens your letters: their mail program fetches the pictures of your signature from where they are. There are no hidden pictures and no links that count clicks. With written labels and without pictures, nothing is fetched at all.</p>
            </dd>
          </div>
          <div id="clear">
            <dt>Delete everything</dt>
            <dd>
              <ClearWork />
            </dd>
          </div>
          <div>
            <dt>See for yourself</dt>
            <dd>
              <p>The source code is public.</p>
              <p>
                <a href={SITE.source}>Source on GitHub</a>
              </p>
            </dd>
          </div>
        </dl>
      </main>
      <Footer />
    </>
  );
}
