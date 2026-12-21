import { Info } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Guide {
  id: string;
  name: string;
  method: string;
  steps: React.ReactNode[];
  notes?: React.ReactNode[];
}

export const INSTALL_GUIDES: Guide[] = [
  {
    id: "gmail",
    name: "Gmail",
    method: "Copy signature",
    steps: [
      <>In SignatureStudio, click <strong>Copy signature</strong>.</>,
      <>Open Gmail in a browser, click the <strong>gear icon</strong> → <strong>See all settings</strong>.</>,
      <>On the <strong>General</strong> tab, scroll to <strong>Signature</strong> and click <strong>Create new</strong>. Give it a name.</>,
      <>Click inside the signature box and paste with <bdi dir="ltr"><kbd>Ctrl</kbd>+<kbd>V</kbd></bdi> (<bdi dir="ltr"><kbd>⌘</kbd>+<kbd>V</kbd></bdi> on Mac).</>,
      <>Under <strong>Signature defaults</strong>, choose it for new emails and replies.</>,
      <>Scroll to the bottom and click <strong>Save Changes</strong>.</>,
    ],
    notes: [
      "Gmail limits signatures to 10,000 characters. SignatureStudio shows the current size and warns you if you go over.",
      "Signatures set on the web are used by the Gmail mobile apps too, but the apps may simplify formatting.",
      "If images appear as broken icons, make sure each image URL opens directly in a browser and starts with https://.",
    ],
  },
  {
    id: "outlook",
    name: "Outlook",
    method: "Copy signature",
    steps: [
      <>Click <strong>Copy signature</strong> in SignatureStudio.</>,
      <><strong>New Outlook / Outlook on the web:</strong> Settings (gear) → <strong>Accounts</strong> → <strong>Signatures</strong> → <strong>+ New signature</strong>.</>,
      <><strong>Classic Outlook for Windows:</strong> File → Options → <strong>Mail</strong> → <strong>Signatures…</strong> → <strong>New</strong>.</>,
      <><strong>Outlook for Mac:</strong> Outlook → Settings → <strong>Signatures</strong> → <strong>+</strong>.</>,
      <>Paste into the editor with <bdi dir="ltr"><kbd>Ctrl</kbd>+<kbd>V</kbd></bdi> / <bdi dir="ltr"><kbd>⌘</kbd>+<kbd>V</kbd></bdi>, set it as the default for new messages and replies, then <strong>Save</strong>.</>,
    ],
    notes: [
      "Outlook for Windows uses Microsoft Word to render email: rounded corners are shown square and some spacing may differ slightly. The layout stays intact because it is built from tables.",
      "If Outlook strips formatting on paste, try pasting from the downloaded .html file: open it in a browser, select all, copy and paste.",
    ],
  },
  {
    id: "apple",
    name: "Apple Mail",
    method: "Copy signature",
    steps: [
      <>Open the downloaded file with Safari, or click <strong>Copy signature</strong> in SignatureStudio using Safari.</>,
      <>In Mail, go to <strong>Mail → Settings → Signatures</strong>.</>,
      <>Select your account and click <strong>+</strong> to create a new signature.</>,
      <><strong>Uncheck</strong> “Always match my default message font” — otherwise Mail overrides your fonts.</>,
      <>Click into the preview area on the right, select the placeholder text and paste with <bdi dir="ltr"><kbd>⌘</kbd>+<kbd>V</kbd></bdi>.</>,
      <>Close settings and choose the signature in the <strong>Choose Signature</strong> menu of each account.</>,
    ],
    notes: [
      "Images may not show in the settings preview until Mail downloads them — send yourself a test email to check.",
      "On iPhone/iPad: Settings → Apps → Mail → Signature. iOS only supports simple formatting; paste, then shake to undo if it gets restyled.",
    ],
  },
  {
    id: "thunderbird",
    name: "Thunderbird",
    method: "HTML source or file",
    steps: [
      <>Click <strong>Download HTML</strong> in SignatureStudio and save the file somewhere permanent (Thunderbird reads it each time).</>,
      <>Open <strong>☰ → Account Settings</strong> and select your email address.</>,
      <>Option A: tick <strong>Use HTML</strong> and paste the code from <strong>Copy HTML source</strong> into the signature text box.</>,
      <>Option B: tick <strong>Attach the signature from a file instead</strong> and choose the downloaded .html file.</>,
      <>Close the tab — settings save automatically. Compose a new message to check it.</>,
    ],
    notes: [
      "Make sure you compose in HTML mode (Account Settings → Composition & Addressing → Compose messages in HTML format).",
    ],
  },
];

export function InstallGuide({ defaultTab = "gmail" }: { defaultTab?: string }) {
  return (
    <Tabs defaultValue={defaultTab} className="w-full">
      <TabsList className="grid h-auto w-full grid-cols-2 sm:grid-cols-4">
        {INSTALL_GUIDES.map((g) => (
          <TabsTrigger key={g.id} value={g.id} className="py-1.5">
            {g.name}
          </TabsTrigger>
        ))}
      </TabsList>
      {INSTALL_GUIDES.map((g) => (
        <TabsContent key={g.id} value={g.id} className="mt-3">
          <p className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">Method: {g.method}</p>
          <ol className="grid gap-2.5">
            {g.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {i + 1}
                </span>
                <span className="pt-0.5 [&_kbd]:rounded [&_kbd]:border [&_kbd]:bg-muted [&_kbd]:px-1 [&_kbd]:font-mono [&_kbd]:text-[11px]">
                  {step}
                </span>
              </li>
            ))}
          </ol>
          {g.notes && (
            <div className="mt-4 grid gap-2 rounded-lg border bg-muted/40 p-3">
              {g.notes.map((n, i) => (
                <p key={i} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0" />
                  <span>{n}</span>
                </p>
              ))}
            </div>
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}

export function CompatibilityNote() {
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      Every email client renders HTML differently. SignatureStudio uses table layouts, inline styles and hosted images —
      the most compatible approach available — but small differences in spacing, fonts or rounded corners are normal,
      especially in Outlook for Windows and mobile apps. Always send a test email to yourself and to a colleague on a
      different client.
    </p>
  );
}
