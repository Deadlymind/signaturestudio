import { isOurs } from "@/engine/links";
import { type Program, programOf } from "@/engine/programs";
import { renderPlainText, renderSignature } from "@/engine/render";
import type { SignatureConfig } from "@/engine/types";
import { t } from "@/i18n";
import { copy, toast } from "@/kit";

/**
 * Puts formatted text on the clipboard. Call it straight from a click.
 * The copy event takes the HTML letter by letter. The newer interface lets the browser rewrite it
 * first, so it only gets its turn where the event is refused.
 */
export async function copyRich(html: string, plain: string): Promise<boolean> {
  const active = document.activeElement;
  // Some browsers only copy when something is selected.
  const mark = document.createElement("span");
  mark.textContent = ".";
  mark.setAttribute("aria-hidden", "true");
  mark.style.cssText = "position:fixed;top:0;opacity:0;user-select:text;-webkit-user-select:text;";
  (document.querySelector("dialog:modal") ?? document.body).append(mark);
  getSelection()?.selectAllChildren(mark);
  let given = false;
  const give = (event: ClipboardEvent) => {
    if (!event.clipboardData) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    event.clipboardData.setData("text/html", html);
    event.clipboardData.setData("text/plain", plain);
    given = true;
  };
  window.addEventListener("copy", give, true);
  try {
    given = document.execCommand("copy") && given;
  } catch {
    given = false;
  } finally {
    window.removeEventListener("copy", give, true);
    mark.remove();
    if (active instanceof HTMLElement && active !== document.body) active.focus({ preventScroll: true });
  }
  if (given) return true;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plain], { type: "text/plain" }) })]);
    return true;
  } catch {
    return false;
  }
}

/** What is said about the last copy takes the place of what was said about the one before. */
const SAID = "copied";

/** Whether there is anything to copy or to save. Nothing at all must not take the place of what is on the clipboard. */
export function filled(html: string): boolean {
  if (!html) toast.error(t("Your signature is still empty"), { id: SAID, description: t("Write your name first.") });
  return html !== "";
}

/** Whether pictures of the example are shown, which stay behind. */
const hasOurs = ({ details, banner }: SignatureConfig): boolean => [details.photoUrl, details.logoUrl, banner.enabled ? banner.imageUrl : ""].some(isOurs);

/** Copies a signature the way a program wants it, and says what comes next. */
export async function copySignature(config: SignatureConfig, language: string, program: Program = programOf("gmail"), warning = ""): Promise<boolean> {
  const html = renderSignature(config, { language });
  if (!filled(html)) return false;
  if (program.way === "code") return copy(html, t("Copied the code for {program}", { program: t(program.name) }));
  const done = await copyRich(html, renderPlainText(config, { language }));
  const next = hasOurs(config) ? t("Without the pictures of the example. They are only here to look at.") : t("Now paste it into the signature settings of your mail program.");
  if (!done) toast.error(t("The browser refused to copy"), { id: SAID, description: t("Download the HTML instead, open the file, select everything and copy it.") });
  else if (warning) toast.warning(t("Copied, but look at this first"), { id: SAID, description: warning, duration: 12_000 });
  else toast.success(t("Copied the signature"), { id: SAID, description: next });
  return done;
}
