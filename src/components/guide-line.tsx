"use client";

import Link from "next/link";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";

// Translate the whole instruction so actions and shortcuts can move with
// the language. Render only predefined React elements, never raw markup.
export function GuideLine({ text, labels = {} }: { text: string; labels?: Record<string, string> }) {
  useLocale();
  return (
    <span translate="no">
      {t(text).split(/(\{\w+\})/).map((part, index) => {
        if (!part.startsWith("{")) return part;
        const slot = part.slice(1, -1);
        if (slot === "paste" || slot === "macPaste") {
          return <bdi key={index} dir="ltr"><kbd>{slot === "paste" ? "Ctrl" : "⌘"}</kbd>+<kbd>V</kbd></bdi>;
        }
        if (slot === "editor") {
          return <Link key={index} href="/editor" className="font-medium text-primary underline-offset-4 hover:underline">{t("Open the editor")}</Link>;
        }
        if (!Object.hasOwn(labels, slot)) return part;
        return <strong key={index}>{t(labels[slot])}</strong>;
      })}
    </span>
  );
}
