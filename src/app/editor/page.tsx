import type { Metadata } from "next";
import { EditorLoader } from "@/components/editor/editor-loader";

export const metadata: Metadata = {
  title: "Signature Editor",
  description:
    "Design your HTML email signature with live preview. Choose a template, add your details, social icons, CTA and banner, then copy it to Gmail, Outlook, Apple Mail or Thunderbird.",
  alternates: { canonical: "/editor" },
};

export default function EditorPage() {
  return <EditorLoader />;
}
