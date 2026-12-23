// Where a signature goes in each mail program, and what has to be copied for it.
export type ProgramId = "gmail" | "outlook" | "classic" | "mac" | "apple" | "ios" | "thunderbird" | "other";

/** A sentence with the names of buttons in it: "Click {save}." */
export interface Step {
  text: string;
  labels?: Readonly<Record<string, string>>;
}
export interface Program {
  id: ProgramId;
  name: string;
  /** rich: pasted as it looks. code: pasted as HTML. */
  way: "rich" | "code";
  steps: readonly Step[];
  notes: readonly string[];
}

export const PROGRAMS: readonly Program[] = [
  {
    id: "gmail",
    name: "Gmail",
    way: "rich",
    steps: [
      { text: "Open Gmail in a browser. Click the {gear}, then {settings}.", labels: { gear: "gear icon", settings: "See all settings" } },
      { text: "On the {general} tab, find {signature}, click {create} and name your signature.", labels: { general: "General", signature: "Signature", create: "Create new" } },
      { text: "Click in the signature box and paste with {paste} or {macPaste} on Mac." },
      { text: "Under {defaults}, choose your signature for new messages and replies.", labels: { defaults: "Signature defaults" } },
      { text: "Scroll to the bottom and click {save}.", labels: { save: "Save Changes" } },
    ],
    notes: ["Signatures set on the web are used by the Gmail mobile apps too, but the apps may simplify formatting."],
  },
  {
    id: "outlook",
    name: "New Outlook and Outlook.com",
    way: "rich",
    steps: [
      { text: "Click the {gear}, then {accounts} and {signatures}.", labels: { gear: "gear icon", accounts: "Accounts", signatures: "Signatures" } },
      { text: "Click {add} and give it a name.", labels: { add: "+ New signature" } },
      { text: "Paste with {paste} or {macPaste} on Mac. Set the signature as the default for new messages and replies, then click {save}.", labels: { save: "Save" } },
    ],
    notes: ["Outlook in the browser and the new Outlook for Windows share these settings."],
  },
  {
    id: "classic",
    name: "Classic Outlook for Windows",
    way: "rich",
    steps: [
      { text: "Click {file}, then {options}, {mail} and {signatures}.", labels: { file: "File", options: "Options", mail: "Mail", signatures: "Signatures…" } },
      { text: "Click {add} and give it a name.", labels: { add: "New" } },
      { text: "Click into the large box and paste with {paste}." },
      { text: "Choose it for new messages and for replies, then click {ok}.", labels: { ok: "OK" } },
    ],
    notes: [
      "Outlook for Windows uses Microsoft Word to render email: rounded corners are shown square and some spacing may differ slightly. The layout stays intact because it is built from tables.",
      "To keep every detail, use the files for the Signatures folder instead of pasting.",
    ],
  },
  {
    id: "mac",
    name: "Outlook for Mac",
    way: "rich",
    steps: [
      { text: "Open {settings} and click {plus}.", labels: { settings: "Outlook → Settings → Signatures", plus: "+" } },
      { text: "Click into the box and paste with {macPaste}." },
      { text: "Close the window to save it, then choose it for new messages and for replies." },
    ],
    notes: [],
  },
  {
    id: "apple",
    name: "Apple Mail",
    way: "rich",
    steps: [
      { text: "In Apple Mail, go to {settings}.", labels: { settings: "Mail → Settings → Signatures" } },
      { text: "Select your account and click {plus} to create a signature.", labels: { plus: "+" } },
      { text: "Turn off “Always match my default message font” so Mail keeps your fonts." },
      { text: "Select the sample text in the preview pane and paste with {macPaste}." },
      { text: "Close settings. In each account’s {menu} menu, select your signature.", labels: { menu: "Choose Signature" } },
    ],
    notes: ["Pictures may be missing in the settings window. Send yourself a letter to see them."],
  },
  {
    id: "ios",
    name: "iPhone and iPad",
    way: "rich",
    steps: [
      { text: "Open {settings}.", labels: { settings: "Settings → Apps → Mail → Signature" } },
      { text: "Delete what is there, hold a finger on the empty field and tap {paste_}.", labels: { paste_: "Paste" } },
      { text: "If it turns plain, shake the phone and tap {undo}: that brings the look back.", labels: { undo: "Undo" } },
    ],
    notes: ["Mail on the iPhone knows only simple formatting. The layouts Minimal and Compact arrive best."],
  },
  {
    id: "thunderbird",
    name: "Thunderbird",
    way: "code",
    steps: [
      { text: "Open {settings} and select your email address.", labels: { settings: "☰ → Account Settings" } },
      { text: "Tick {use} and paste the code into the signature box.", labels: { use: "Use HTML" } },
      { text: "Close the tab. The settings are saved by themselves." },
    ],
    notes: ["Make sure you compose in HTML mode (Account Settings → Composition & Addressing → Compose messages in HTML format)."],
  },
  {
    id: "other",
    name: "Another program",
    way: "rich",
    steps: [
      { text: "Look for “Signature” in the settings of your mail program." },
      { text: "Paste it with {paste} or {macPaste} on Mac." },
      { text: "If only code appears, or nothing at all, take the HTML below instead." },
    ],
    notes: [],
  },
];

export const programOf = (id: unknown): Program => PROGRAMS.find((program) => program.id === id) ?? PROGRAMS[0];
