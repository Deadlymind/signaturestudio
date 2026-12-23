import type { Metadata } from "next";
import { Editor } from "@/editor/Editor";
import { Header } from "@/shell/Header";

export const metadata: Metadata = {
  title: "Editor",
  description: "Write your signature right in the letter, choose from ten layouts, check pictures, links and dark mode, and copy it for your mail program.",
  alternates: { canonical: "/editor/" },
};

export default function EditorPage() {
  return (
    <>
      <Header />
      <main id="content" className="workspace">
        <Editor />
      </main>
    </>
  );
}
