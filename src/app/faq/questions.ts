/** What people ask before they paste. Every answer is about what the app really does. */
export const QUESTIONS: readonly { id: string; q: string; a: string }[] = [
  {
    id: "free",
    q: "Is SignatureStudio really free?",
    a: "Yes, all of it, without an account and without a line of advertising in your signature. The app runs in your browser, so there is no server that has to be paid for.",
  },
  {
    id: "storage",
    q: "Where is my data stored?",
    a: "Only in the storage of this browser, on this device. Nothing you write is uploaded. If you clear the browser data it is gone, so download a settings file if you want a copy or need it on another computer.",
  },
  {
    id: "programs",
    q: "Which mail programs does it work with?",
    a: "The HTML is written for the rules that Gmail, Outlook, Apple Mail and Thunderbird have published or are known for: tables, styles on every line, pictures with fixed sizes. The previews are simulations. Send yourself a letter before you use a signature for real.",
  },
  {
    id: "outlook",
    q: "Why does it look a little different in Outlook?",
    a: "Outlook for Windows draws letters with Microsoft Word. It ignores rounded corners, so a round photo becomes square, and some gaps differ by a few pixels. The columns stay in place because they are tables.",
  },
  {
    id: "dark",
    q: "What happens to my signature in dark mode?",
    a: "Every program has its own way. Some turn light paper dark and dark words light, some turn every colour over, some change nothing. The editor shows the first two and measures the contrast in both. Pictures stay as they are, so use a logo that also works on a dark ground.",
  },
  {
    id: "pictures",
    q: "How do I add my photo or logo?",
    a: "A picture in a signature needs a public address, because the reader’s program fetches it when the letter is opened. Choose a picture in the editor to cut it to the right size, save it, put it on your website and enter its address. Until then it is shown in your previews, and the copy leaves it out.",
  },
  {
    id: "missing",
    q: "Why is my picture missing in the letter?",
    a: "Usually the address leads to a page about the picture and not to the picture itself, as links from Google Drive or Dropbox do. SVG and WebP are also a problem in some programs. The checks at the bottom of the editor look for all of this.",
  },
  {
    id: "depends",
    q: "Does my signature need SignatureStudio later on?",
    a: "No. The HTML carries its layout and styles with it. Only pictures are fetched from where they are: yours from the addresses you entered, and the small ones for networks and contact lines from img.icons8.com, if you chose them. Written labels need no pictures at all.",
  },
  {
    id: "limit",
    q: "Is there a size limit?",
    a: "Gmail takes 10,000 characters of HTML. The editor counts them all the time and offers a lighter version when it gets close.",
  },
  {
    id: "team",
    q: "Can I make signatures for my whole team?",
    a: "Yes. Open an Excel or CSV file on the team page, or paste the rows. Everybody gets the same design with their own lines, and you download one ZIP with a page for each person that has a copy button.",
  },
  {
    id: "fonts",
    q: "Can I use my company’s typeface?",
    a: "Not safely. Most programs load no typefaces and put another one in its place. That is why you can choose from the ones nearly every computer already has.",
  },
  {
    id: "banner",
    q: "Can a banner disappear by itself?",
    a: "Not from a signature that is already pasted: nobody can change that from outside. You can set a last day. After it the app leaves the banner out, and a reminder for your calendar tells you when to paste the new version.",
  },
];
