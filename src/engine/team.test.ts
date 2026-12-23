import { describe, expect, it } from "vitest";
import { renderSignature } from "./render";
import { wren } from "./fixture";
import { commaOf, csvFile, csvLine, decodeBytes, parseTable } from "./table";
import { emptyTeam, fieldsCalled, fileStems, fromDesign, MOST_PEOPLE, normalizeTeam, peopleOf, signatureFor, teamOf, troubles, withCell, withColumn, withNewColumn, withoutRow, withPerson } from "./team";
import { languageOf } from "./words";

const utf16 = (text: string, big = false) => Uint8Array.from([...(big ? [0xfe, 0xff] : [0xff, 0xfe]), ...Array.from(text).flatMap((c) => (big ? [c.charCodeAt(0) >> 8, c.charCodeAt(0) & 255] : [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8]))]);

describe("tables", () => {
  it.each([
    ["commas", "Name,Title\nWren,Pilot", [["Name", "Title"], ["Wren", "Pilot"]]],
    ["semicolons with commas inside", "Name;Ort\r\nWren;Köln, Deutz\r\n", [["Name", "Ort"], ["Wren", "Köln, Deutz"]]],
    ["tabs from a spreadsheet", "Name\tTitle\nWren\tPilot, first class", [["Name", "Title"], ["Wren", "Pilot, first class"]]],
    ["quotes, commas and line breaks", '"Name","Address"\n"Halloway, ""Wren""","3 Roost Lane\nNorwich"', [["Name", "Address"], ['Halloway, "Wren"', "3 Roost Lane\nNorwich"]]],
    ["the line Excel adds", "sep=;\nName;Title\nWren;Pilot", [["Name", "Title"], ["Wren", "Pilot"]]],
    ["a mark at the start", "\uFEFFName,Title\nWren,Pilot", [["Name", "Title"], ["Wren", "Pilot"]]],
    ["empty rows and short rows", "Name,Title,Phone\n\nWren,Pilot\n,,\n", [["Name", "Title", "Phone"], ["Wren", "Pilot", ""]]],
    ["one column", "Name\nWren\nBo", [["Name"], ["Wren"], ["Bo"]]],
    ["old line ends", "Name,Title\rWren,Pilot", [["Name", "Title"], ["Wren", "Pilot"]]],
    ["nothing", "", []],
  ])("reads %s", (_, text, rows) => expect(parseTable(text)).toEqual(rows));

  it("reads files in the encodings Excel uses", () => {
    expect(decodeBytes(new TextEncoder().encode("Zoë"))).toBe("Zoë");
    expect(decodeBytes(Uint8Array.from([0xef, 0xbb, 0xbf, 0x5a]))).toBe("Z");
    expect(decodeBytes(Uint8Array.from([0x5a, 0x6f, 0xeb]))).toBe("Zoë");
    expect(decodeBytes(utf16("Name\tZoë"))).toBe("Name\tZoë");
    expect(decodeBytes(utf16("Name\tZoë", true))).toBe("Name\tZoë");
  });

  it("writes files that Excel opens in every country, and that come back", () => {
    expect([commaOf("en"), commaOf("de"), commaOf("ja"), commaOf("pt")]).toEqual([",", ";", ",", ";"]);
    const rows = [["Näme", "Title"], ["Bo", 'a "b"; c, d']];
    for (const comma of [",", ";"]) {
      const file = csvFile(rows, comma);
      expect(file.startsWith("\uFEFFNäme")).toBe(true);
      expect(parseTable(file)).toEqual(rows);
    }
  });
  it("writes lines that come back", () => {
    const cells = ['a "b"', "c,d", "e\nf", "g"];
    expect(parseTable(`${csvLine(cells)}\n${csvLine(cells)}`)).toEqual([cells, cells]);
  });
});

describe("columns", () => {
  it.each([
    ["Display name", "details.fullName"],
    ["First Name [Required]", "first"],
    ["Last name", "last"],
    ["Nachname", "last"],
    ["E-Mail (geschäftlich)", "details.email"],
    ["E-Mail dienstlich", "details.email"],
    ["User principal name", "details.email"],
    ["Business Phone", "details.phone"],
    ["Mobile Phone", "details.mobile"],
    ["Titre", "details.jobTitle"],
    ["Должность", "details.jobTitle"],
    ["氏名", "details.fullName"],
    ["LinkedIn profile", "social.linkedin"],
    ["Favourite biscuit", ""],
    ["", ""],
  ])("knows %s", (name, field) => expect(fieldsCalled([name])).toEqual([field]));

  it("takes the best column when an export has several for the same thing", () => {
    // The users of Microsoft 365, as the admin centre saves them.
    const microsoft = ["Block credential", "City", "Department", "DirSyncEnabled", "Display name", "Fax", "First name", "Last name", "Licenses", "Mobile Phone", "Office", "Phone number", "Preferred language", "Proxy addresses", "Street address", "Title", "User principal name", "When created"];
    const found = (names: readonly string[]) => Object.fromEntries(fieldsCalled(names).flatMap((field, i) => (field ? [[field, names[i]]] : [])));
    expect(found(microsoft)).toEqual({
      "details.department": "Department",
      "details.fullName": "Display name",
      first: "First name",
      last: "Last name",
      "details.mobile": "Mobile Phone",
      "details.phone": "Phone number",
      language: "Preferred language",
      "details.address": "Street address",
      "details.jobTitle": "Title",
      "details.email": "User principal name",
    });
    // And those of Google Workspace. The number to reset a password with belongs into no signature.
    const google = ["First Name [Required]", "Last Name [Required]", "Email Address [Required]", "Password [Required]", "Org Unit Path [Required]", "Recovery Email", "Home Secondary Email", "Work Secondary Email", "Recovery Phone [MUST BE IN THE E.164 FORMAT]", "Work Phone", "Home Phone", "Mobile Phone", "Work Address", "Home Address", "Employee ID", "Employee Title", "Manager Email", "Department"];
    expect(found(google)).toEqual({
      first: "First Name [Required]",
      last: "Last Name [Required]",
      "details.email": "Email Address [Required]",
      "details.phone": "Work Phone",
      "details.mobile": "Mobile Phone",
      "details.address": "Work Address",
      "details.jobTitle": "Employee Title",
      "details.department": "Department",
    });
  });

  it.each(["Recovery Phone", "Home phone", "Private Handynummer", "Emergency phone", "Manager Email", "Personal mail"])("leaves %s alone", (name) => expect(fieldsCalled([name])).toEqual([""]));

  it("guesses from the cells when there are no names", () => {
    const team = teamOf([["Wren Halloway", "Pilot", "wren@pigeon.example", "+44 20 7946 0118"], ["Bo Marlowe", "Baker", "bo@pigeon.example", "+44 20 7946 0119"]]);
    expect(team.header).toBe(false);
    expect(team.columns).toEqual(["details.fullName", "details.jobTitle", "details.email", "details.phone"]);
    expect(peopleOf(team)).toHaveLength(2);
  });

  it("knows the names this app gives them in its present language", () => {
    expect(fieldsCalled(["Anschrift der Buchung"])).toEqual([""]);
    expect(teamOf([["Anschrift der Buchung", "Name"], ["x", "Bo"]], "Liste", [{ field: "meeting.url", name: "Anschrift der Buchung" }])).toMatchObject({ title: "Liste", header: true, columns: ["meeting.url", "details.fullName"] });
  });

  it("takes as many people as fit, with and without names above the columns", () => {
    const many = Array.from({ length: MOST_PEOPLE + 5 }, (_, i) => [`Bo ${i}`, "Baker"]);
    expect(peopleOf(teamOf([["Name", "Title"], ...many]))).toHaveLength(MOST_PEOPLE);
    expect(peopleOf(teamOf(many))).toHaveLength(MOST_PEOPLE);
  });

  it("can be told what a column is, and written into", () => {
    const team = teamOf([["Name", "Email", "Room"], ["Bo", "bo@pigeon.example", "7"]]);
    const told = withColumn(team, 2, "details.email");
    expect(told.columns).toEqual(["details.fullName", "", "details.email"]);
    expect(withColumn(told, 2, "").columns).toEqual(["details.fullName", "", ""]);
    const next = withCell(team, 1, 0, "Bo Marlowe");
    expect(peopleOf(next)[0].name).toBe("Bo Marlowe");
    expect(peopleOf(team)[0].name).toBe("Bo");
  });

  it("can be written by hand from the first person on", () => {
    let team = emptyTeam("", [{ field: "details.jobTitle", name: "Title" }]);
    expect(peopleOf(team)).toEqual([]);
    team = withPerson(team, "Bo", "Name");
    expect(team).toMatchObject({ columns: ["details.jobTitle", "details.fullName"], rows: [["Title", "Name"], ["", "Bo"]] });
    team = withNewColumn(withPerson(team, "Ida", "Name"), "details.phone", "Phone");
    expect(withNewColumn(team, "details.phone", "Phone")).toBe(team);
    expect(peopleOf(withCell(team, 2, 2, "+44 20 7946 0119")).map((one) => [one.name, one.values["details.phone"]])).toEqual([["Bo", ""], ["Ida", "+44 20 7946 0119"]]);
    expect(peopleOf(withoutRow(team, 1)).map((one) => one.name)).toEqual(["Ida"]);
    expect(normalizeTeam(JSON.parse(JSON.stringify(team)))).toEqual(team);
    // Whose name has just been deleted to write another one is still there.
    const empty = withCell(team, 1, 1, "");
    expect(peopleOf(empty).map((one) => one.name)).toEqual(["Ida"]);
    expect(peopleOf(empty, 1).map((one) => one.name)).toEqual(["", "Ida"]);
    // With a column for first names, that is where a new name goes.
    expect(peopleOf(withPerson(teamOf([["First name", "Last name"], ["Bo", "Marlowe"]]), "New person", "Name")).map((one) => one.name)).toEqual(["Bo Marlowe", "New person"]);
  });

  it("knows which lines of the design are still in everybody's signature", () => {
    const team = teamOf([["Name", "Phone"], ["Bo", "+44 20 7946 0119"]]);
    expect(fromDesign(team, ["details.fullName", "details.phone", "details.email", "details.company", "banner.imageUrl"])).toEqual(["details.company", "banner.imageUrl"]);
  });

  it("gives each field to one column only", () => expect(teamOf([["Email", "E-mail"], ["a@b.example", "c@d.example"]]).columns).toEqual(["details.email", ""]));
});

describe("people", () => {
  const team = teamOf(parseTable("First name,Last name,Title,Email,LinkedIn\nBo,Marlowe,Baker,bo@pigeon.example,\nIda,Finch,,ida@pigeon.example,ida-finch\n,,,,\n"));
  const [bo, ida] = peopleOf(team);

  it("puts names together", () => {
    expect(peopleOf(team).map((one) => one.name)).toEqual(["Bo Marlowe", "Ida Finch"]);
    expect(peopleOf(teamOf([["First name", "Last name"], ["健", "佐藤"]]))[0].name).toBe("佐藤健");
  });

  it("never gives one person the number, face or profile of another", () => {
    const design = { ...wren(), variants: [{ language: "fr", texts: { "details.jobTitle": "Cheffe", "details.company": "Pigeon et filles" } }], local: { photo: "data:image/png;base64,AA", logo: "", banner: "" } };
    const config = signatureFor(design, team, ida);
    expect(config.details).toMatchObject({ fullName: "Ida Finch", jobTitle: "", email: "ida@pigeon.example", phone: "", mobile: "", photoUrl: "", company: "Pigeon & Daughters", website: "https://pigeon.example" });
    expect(config.local.photo).toBe("");
    expect(config.variants[0].texts).toEqual({ "details.company": "Pigeon et filles" });
    expect(renderSignature(config)).toContain("https://www.linkedin.com/in/ida-finch");
    expect(renderSignature(signatureFor(design, team, bo))).not.toMatch(/linkedin|7946/);
    // The page of the company is everybody's.
    expect(renderSignature(signatureFor(design, team, bo))).toContain("instagram.com/pigeon.and.daughters");
  });

  it("shares what it is told to share", () => {
    const shared = { ...team, shared: ["details.phone" as const] };
    expect(signatureFor(wren(), shared, bo).details).toMatchObject({ phone: "+44 20 7946 0118", company: "", website: "" });
  });

  it("names what to look at", () => {
    const untidy = teamOf(parseTable("Name,Email,Photo\nBo,bo@pigeon.example,https://a.example/bo.png\n,ida@pigeon,me.png\nBo,BO@pigeon.example,"));
    expect(troubles(untidy, peopleOf(untidy))).toEqual([
      { row: 1, kind: "twice" },
      { row: 2, kind: "name" },
      { row: 2, kind: "email" },
      { row: 2, kind: "photo" },
      { row: 3, kind: "twice" },
    ]);
  });
});

describe("languages", () => {
  it.each([["fr", "fr"], ["fr-CH", "fr"], ["pt_BR", "pt"], ["French", "fr"], ["Français", "fr"], ["Französisch", "fr"], ["Deutsch", "de"], [" 日本語 ", "ja"], ["Klingon", ""], ["", ""]])("reads %s", (text, code) => expect(languageOf(text)).toBe(code));

  it("gives everybody the version in their language", () => {
    const design = { ...wren(), variants: [{ language: "fr", texts: { "details.company": "Pigeon et filles" } }] };
    const team = teamOf([["Name", "Phone", "Language"], ["Bo", "+44 20 7946 0119", ""], ["Ida", "+33 1 99 00 12 34", "Français"], ["Magda", "", "Klingon"]]);
    const [bo, ida, magda] = peopleOf(team).map((one) => renderSignature(signatureFor(design, team, one), { language: "en" }));
    expect(bo).toContain("Pigeon &amp; Daughters");
    expect(ida).toContain("Pigeon et filles");
    expect(ida).toContain("Tél. :");
    expect(magda).toContain("Pigeon &amp; Daughters");
    expect(troubles(team, peopleOf(team))).toEqual([{ row: 3, kind: "language" }]);
  });
});

it("sees when Excel has eaten the front of a number", () => {
  const team = teamOf([["Name", "Phone"], ["Bo", "442079460118"], ["Ida", "02079460118"], ["Magda", "+442079460118"], ["Otis", "(555) 010-0118"], ["Bertram", "4021"]]);
  expect(troubles(team, peopleOf(team))).toEqual([{ row: 1, kind: "digits" }]);
});

it("gives every file a name of its own that every system takes", () => {
  expect(fileStems(["Bo Marlowe", "bo marlowe", "AC/DC: <Bo>", "", "...", "CON", "Zoë Ångström", "a".repeat(200)], "Signature")).toEqual(["Bo Marlowe", "bo marlowe 2", "AC DC Bo", "Signature", "Signature 2", "Signature CON", "Zoë Ångström", "a".repeat(80)]);
});

it("checks a stored list before using it", () => {
  const team = teamOf([["Name", "Email"], ["Bo", "bo@pigeon.example"]]);
  expect(normalizeTeam(JSON.parse(JSON.stringify(team)))).toEqual(team);
  for (const bad of [null, 1, {}, { rows: "x" }, { rows: [] }, { rows: [[]] }]) expect(normalizeTeam(bad)).toBeNull();
  expect(normalizeTeam({ rows: [["a", 1], ["b"]], columns: ["details.email", "evil"], shared: ["evil"], header: 1 })).toEqual({ title: "", rows: [["a", ""], ["b", ""]], columns: ["details.email", ""], shared: [], header: false });
});
