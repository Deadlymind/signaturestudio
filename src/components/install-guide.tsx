import { GuideLine } from "@/components/guide-line";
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
      <GuideLine text="In SignatureStudio, click {copy}." labels={{ copy: "Copy signature" }} />,
      <GuideLine text="Open Gmail in a browser. Click the {gear}, then {settings}." labels={{ gear: "gear icon", settings: "See all settings" }} />,
      <GuideLine text="On the {general} tab, find {signature}, click {create} and name your signature." labels={{ general: "General", signature: "Signature", create: "Create new" }} />,
      <GuideLine text="Click in the signature box and paste with {paste} or {macPaste} on Mac." />,
      <GuideLine text="Under {defaults}, choose your signature for new messages and replies." labels={{ defaults: "Signature defaults" }} />,
      <GuideLine text="Scroll to the bottom and click {save}." labels={{ save: "Save Changes" }} />,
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
      <GuideLine text="In SignatureStudio, click {copy}." labels={{ copy: "Copy signature" }} />,
      <><strong>New Outlook / Outlook on the web:</strong> Settings (gear) → <strong>Accounts</strong> <span className="inline-block rtl:rotate-180">→</span> <strong>Signatures</strong> <span className="inline-block rtl:rotate-180">→</span> <strong>+ New signature</strong>.</>,
      <><strong>Classic Outlook for Windows:</strong> File → Options → <strong>Mail</strong> <span className="inline-block rtl:rotate-180">→</span> <strong>Signatures…</strong> <span className="inline-block rtl:rotate-180">→</span> <strong>New</strong>.</>,
      <><strong>Outlook for Mac:</strong> Outlook → Settings → <strong>Signatures</strong> <span className="inline-block rtl:rotate-180">→</span> <strong>+</strong>.</>,
      <GuideLine text="Paste with {paste} or {macPaste} on Mac. Set the signature as the default for new messages and replies, then click {save}." labels={{ save: "Save" }} />,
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
      <GuideLine text="Open the downloaded file in Safari, or open SignatureStudio in Safari and click {copy}." labels={{ copy: "Copy signature" }} />,
      <GuideLine text="In Apple Mail, go to {settings}." labels={{ settings: "Mail → Settings → Signatures" }} />,
      <GuideLine text="Select your account and click {plus} to create a signature." labels={{ plus: "+" }} />,
      <GuideLine text="Turn off “Always match my default message font” so Mail keeps your fonts." />,
      <GuideLine text="Select the sample text in the preview pane and paste with {macPaste}." />,
      <GuideLine text="Close settings. In each account’s {menu} menu, select your signature." labels={{ menu: "Choose Signature" }} />,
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
      <GuideLine text="In SignatureStudio, click {download}. Keep the file in the same location so Thunderbird can read it each time." labels={{ download: "Download HTML" }} />,
      <GuideLine text="Open {settings} and select your email address." labels={{ settings: "☰ → Account Settings" }} />,
      <GuideLine text="Option A. Select {use}. In SignatureStudio, click {copy}, then paste the code into the signature box." labels={{ use: "Use HTML", copy: "Copy HTML" }} />,
      <GuideLine text="Option B. Select {attach} and choose the downloaded .html file." labels={{ attach: "Attach the signature from a file instead" }} />,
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
