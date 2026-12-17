export const FAQ: { q: string; a: string }[] = [
  {
    q: "Is SignatureStudio really free?",
    a: "Yes. Every template and feature is free, with no watermark, no trial and no sign-up. The app runs entirely in your browser, so there are no servers to pay for.",
  },
  {
    q: "Where is my data stored?",
    a: "Only in your browser. Your details are kept in localStorage on your device and are never uploaded. Clearing your browser data removes them — export your configuration as a JSON file to keep a backup or move it to another computer.",
  },
  {
    q: "Which email clients are supported?",
    a: "Signatures are tested against the constraints of Gmail, Outlook (Windows, Mac, web and new Outlook), Apple Mail, iOS Mail, Thunderbird, Yahoo Mail and most other modern clients. Step-by-step installation guides are included for Gmail, Outlook, Apple Mail and Thunderbird.",
  },
  {
    q: "Why does my signature look slightly different in Outlook?",
    a: "Email clients use different rendering engines. Outlook for Windows uses Microsoft Word to display email, which ignores rounded corners and some spacing rules. SignatureStudio uses table-based layouts and inline styles — the most compatible technique — so the structure stays intact, but small cosmetic differences are normal. Always send yourself a test email.",
  },
  {
    q: "How do I add my photo or logo?",
    a: "Paste a public https:// link to a PNG or JPG image. Email clients download images from the internet when the email is opened, so files on your computer or base64 images will not work. You can host images on your website, a CDN, or an image host that provides direct image links.",
  },
  {
    q: "Why are images shown as attachments or not loading?",
    a: "Usually the image URL is not a direct image link (for example a Google Drive or Dropbox page), uses http:// instead of https://, or is an SVG/WebP file. SignatureStudio checks for all of these and shows a warning in the preview.",
  },
  {
    q: "Does the exported signature depend on SignatureStudio?",
    a: "No. The exported HTML is self-contained: tables, inline CSS and absolute image URLs, with no JavaScript and no links back to this app. It keeps working even if this website disappears. Social icons are loaded from a public icon CDN; you can replace those URLs with your own hosted icons in the HTML source if you prefer.",
  },
  {
    q: "Is there a size limit?",
    a: "Gmail limits signatures to 10,000 characters of HTML. The editor shows a live size meter and warns you if you go over. Turning off unused social networks or the disclaimer usually brings it back under the limit.",
  },
  {
    q: "Can I create signatures for my whole team?",
    a: "Yes. Design one signature, export the configuration as JSON, and share it with teammates. Each person imports it, changes their name and contact details, and copies their own version — brand colours, fonts and layout stay consistent.",
  },
  {
    q: "Can I use custom fonts?",
    a: "Most email clients do not load web fonts, and Outlook replaces them with Times New Roman. That is why SignatureStudio only offers email-safe font stacks such as Arial, Helvetica, Georgia and Verdana, which display consistently for every recipient.",
  },
];
