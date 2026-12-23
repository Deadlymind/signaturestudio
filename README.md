![The SignatureStudio editor: a letter with a signature under it, the form on the left, an envelope with the copy button on the right, ten layouts and seven checks below](.github/screenshot.jpg)

# SignatureStudio

Make an email signature that survives Gmail, Outlook and Apple Mail. Write it straight into a letter, copy it, paste it into your mail program. For a whole team, open a list and get a signature for everybody.

[Open SignatureStudio](https://signaturestudio.deadlymind.com) or look at [the other free tools](https://deadlymind.com/en/loadout).

## What it does

- **Ten layouts, one set of lines.** Change the layout and your lines stay. Colours, typeface, sizes and spacing are yours, 14 networks come as words or as small pictures, and there is room for a button, a meeting link, WhatsApp, a banner with a last day and a notice.
- **Checks that repair.** Missing or broken links, pictures nobody can load, alt texts, contrast on white and on dark paper, the 10,000 characters of Gmail, a width that is too much for a phone. Most findings have a button that puts them right.
- **Previews.** On white, in the dark, turned over completely, on a narrow phone, with blocked pictures, and as HTML. They are simulations and say so.
- **Teams.** Open an Excel or CSV file. Columns are recognised, faults are marked, and one ZIP holds a page for each person that shows the signature, copies it and explains where it goes. Files for the Signatures folder of classic Outlook can be added.
- **Reads old signatures.** Paste the one you have. Names, numbers, links, networks and colours find their fields, and you decide about each piece.
- **Languages.** Further versions of the same signature for letters in other languages.
- **Pictures.** Crops a photo, cuts off empty edges, puts white behind a dark logo and saves a file in the right size. It also says that a picture has to be on the web before anybody else can see it.
- **Many ways out.** Copy for Gmail, Outlook, Apple Mail, Thunderbird and others, with the steps beside the button. HTML, plain text, a letter to yourself (`.eml`), a settings file.
- **Nothing lost.** The open signature and the saved ones stay on the device. Undo, redo, and a key for almost everything (press `?`).

The interface speaks 20 languages, also from right to left.

## Two designs

Two designs of this app live at the same address: the classic one, which visitors see first, and this new one. The button in the header changes between them, and a cookie remembers the choice. The branch `new-design` holds the finished state of the new design, [`main`](https://github.com/Deadlymind/signaturestudio/tree/main) the classic one. `.github/workflows/publish.yml` on `main` builds both and publishes them together, and `src/design/` explains how the change works.

A signature that the classic design has saved opens here as well, as a copy. The classic design keeps its own.

## The HTML of a signature

`src/engine/render` turns a signature into HTML that mail programs accept:

- Nested tables with `role="presentation"`, no flexbox, no floats, no `<style>`, no classes, no scripts.
- A line of words is a cell, and its typeface, size, line height and colour stand on that cell. Outlook for Windows draws letters with Word, which hands no type down from table to table.
- Pictures carry their width as an attribute and as a style, and always have words for readers who do not see them.
- Everything a person wrote is escaped, and only `https`, `http`, `mailto` and `tel` links get through. "+49 (0)30 123456" is dialled as `+4930123456`.
- Nothing in it points to this app: no picture, no link, no comment. Small pictures for networks and contact lines, if you choose them, come from `img.icons8.com`.

It has been checked in a browser, letter by letter and pixel by pixel after pasting. Real mail programs differ in small things, so send yourself a letter first.

## How it is built

A static Next.js site without a server. The interesting parts have no framework in them:

| Folder | What is in it |
| --- | --- |
| `src/engine/render` | The signature as HTML and as plain text, in ten layouts |
| `src/engine` | `checks.ts` (findings and repairs), `links.ts` (addresses and phone numbers), `dark.ts` (what a dark mode does to colours), `read.ts` (reads old signatures and contact cards), `cut.ts` (crops pictures) |
| `src/engine/team.ts`, `table.ts`, `sheet.ts` | The list of a team, CSV and Excel files |
| `src/engine/out.ts`, `parcel.ts`, `letters.ts`, `zip.ts` | Everything that leaves the app: letters, pages, Outlook files, the ZIP |
| `src/store` | What this browser keeps, and how work of the classic design is taken over |
| `src/editor`, `src/team`, `src/home` | The pages |
| `src/kit` | Undo, drafts, shortcuts and file handling shared with the other tools |

## Working on it

Use Node.js 26 and npm 11 or newer.

```sh
npm ci
npm run dev      # http://localhost:3000
npm run check    # lint, types, unit tests and the static build
npm run e2e      # the built site in a browser
```

`npm run build` writes the site to `out/`. Serve that folder at the root of a domain, and set `NEXT_PUBLIC_SITE_URL` to its address before you build. A push to `main` builds both designs, tries them in a browser and publishes them.

## Privacy

There is no upload, no account and no analytics. Signatures, prepared pictures and lists of people are kept in the browser's storage and can be cleared on the privacy page. The one cookie there is remembers the design if you change it. Pictures you enter by address are loaded from that address.
