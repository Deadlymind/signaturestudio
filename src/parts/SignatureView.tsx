import { bothWays } from "@/engine/dark";

interface ViewProps {
  html: string;
  /** What somebody hears who cannot see it. */
  label: string;
  className?: string;
  /** Takes on the light or dark colours of the page. Otherwise it is always as given. */
  follows?: boolean;
}

/** The HTML of a signature, drawn the way a mail program draws it: no style of this page reaches in. */
export function SignatureView({ html, label, className = "", follows = false }: ViewProps) {
  return (
    <div className={`sig ${className}`} translate="no" data-user-content="" data-preview="" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: follows ? bothWays(html) : html }} />
  );
}
