import { bothWays } from "@/engine/dark";

interface ViewProps {
  html: string;
  /** What somebody hears who cannot see it. Without one it is a small picture beside words that say the same. */
  label?: string;
  className?: string;
  /** Takes on the light or dark colours of the page. Otherwise it is always as given. */
  follows?: boolean;
}

/** The HTML of a signature, drawn the way a mail program draws it: no style of this page reaches in. */
export function SignatureView({ html, label, className = "", follows = false }: ViewProps) {
  const heard = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  return <div className={`sig ${className}`} translate="no" data-user-content="" data-preview="" {...heard} dangerouslySetInnerHTML={{ __html: follows ? bothWays(html) : html }} />;
}
