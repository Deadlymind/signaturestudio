export const SITE = {
  name: "SignatureStudio",
  title: "SignatureStudio: the last thing in every letter",
  description:
    "Make an email signature built from tables, the way Gmail, Outlook and Apple Mail want it: ten layouts, checks for pictures, links and dark mode, and signatures for a whole team from one list. Free, without an account, and everything stays in your browser.",
  source: "https://github.com/Deadlymind/signaturestudio",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
};
