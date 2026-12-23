// One design, many people: a list becomes signatures.
import { VARIANT_FIELDS, writeField } from "./fields";
import { isEmail, safeImage } from "./links";
import { NETWORK_ORDER, NETWORKS } from "./networks";
import { cleanText, isObj } from "./normal";
import { FIELDS, type FieldPath, type SignatureConfig, type SocialNetwork } from "./types";
import { languageOf } from "./words";

/** What a column can hold. */
export type TeamField = "first" | "last" | "language" | PersonPath | `social.${SocialNetwork}`;
type PersonPath =
  | "details.fullName"
  | "details.pronouns"
  | "details.jobTitle"
  | "details.department"
  | "details.company"
  | "details.email"
  | "details.phone"
  | "details.mobile"
  | "details.website"
  | "details.address"
  | "details.photoUrl"
  | "whatsapp.number"
  | "meeting.url";

export const TEAM_FIELDS: readonly { field: TeamField; name: string }[] = [
  { field: "details.fullName", name: "Full name" },
  { field: "first", name: "First name" },
  { field: "last", name: "Last name" },
  { field: "details.pronouns", name: "Pronouns" },
  { field: "details.jobTitle", name: "Job title" },
  { field: "details.department", name: "Department" },
  { field: "details.company", name: "Company" },
  { field: "details.email", name: "Email" },
  { field: "details.phone", name: "Phone" },
  { field: "details.mobile", name: "Mobile" },
  { field: "details.website", name: "Website" },
  { field: "details.address", name: "Address" },
  { field: "details.photoUrl", name: "Photo address" },
  { field: "whatsapp.number", name: "WhatsApp number" },
  { field: "meeting.url", name: "Booking address" },
  { field: "language", name: "Language" },
  ...NETWORK_ORDER.map((network) => ({ field: `social.${network}` as const, name: NETWORKS[network].label })),
];

/** More people than this do not fit into one list. */
export const MOST_PEOPLE = 2000;

/** The list as somebody works on it. */
export interface Team {
  /** Usually the name of the file. */
  title: string;
  rows: string[][];
  /** The first row holds the names of the columns. */
  header: boolean;
  /** What each column is. */
  columns: (TeamField | "")[];
  /** Fields without a column that everybody takes from the design. The others are left out. */
  shared: FieldPath[];
}

export interface Person {
  /** Place in `rows`. */
  row: number;
  name: string;
  values: Partial<Record<TeamField, string>>;
}

/* ------------------------------------------------- what the columns are */

const flat = (text: string): string =>
  text
    .replace(/\[[^\]]*\]|\([^)]*\)/g, "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]/gu, "");

/** Names of columns in the languages of the app and in the exports of Microsoft 365, Outlook and Google. The first ones fit best. */
const CALLED: readonly [TeamField, string][] = [
  ["details.fullName", "name|full name|display name|person|employee|colleague|nom complet|vollständiger name|mitarbeiter|nombre completo|nombre y apellidos|nome completo|nome e cognome|volledige naam|naam|imię i nazwisko|ad soyad|adı soyadı|фио|имя и фамилия|ім'я та прізвище|піб|氏名|名前|姓名|이름|성명|nama|nama lengkap|họ tên|họ và tên|الاسم|الاسم الكامل|नाम|पूरा नाम|নাম|نام"],
  ["first", "first name|given name|forename|vorname|prénom|nombre|nome|voornaam|imię|ad|имя|ім'я|名|nama depan|tên|الاسم الأول"],
  ["last", "last name|surname|family name|sn|nachname|familienname|nom|nom de famille|apellido|apellidos|cognome|sobrenome|achternaam|nazwisko|soyad|soyadı|фамилия|прізвище|姓|nama belakang|họ|اسم العائلة"],
  ["details.pronouns", "pronouns|pronomen|pronoms|pronombres|pronomi|pronomes|zaimki"],
  ["details.jobTitle", "title|job title|employee title|position|role|function|job|funktion|stelle|poste|fonction|titre|cargo|puesto|ruolo|qualifica|função|functie|stanowisko|unvan|görev|должность|посада|役職|職種|직책|직위|职位|职务|jabatan|chức vụ|chức danh|المسمى الوظيفي|الوظيفة|पद|পদবি|عہدہ"],
  ["details.department", "department|dept|team|division|abteilung|service|département|departamento|reparto|dipartimento|afdeling|dział|bölüm|departman|отдел|відділ|部署|部門|부서|部门|departemen|phòng ban|القسم|विभाग|বিভাগ|شعبہ"],
  ["details.company", "company|company name|organisation|organization|firma|unternehmen|entreprise|société|empresa|azienda|società|bedrijf|organisatie|şirket|компания|компанія|会社|会社名|회사|公司|perusahaan|công ty|الشركة|कंपनी|কোম্পানি|کمپنی"],
  ["details.email", "email|e mail|mail|email address|work email|user principal name|e mail adresse|courriel|adresse e mail|correo|correo electrónico|indirizzo email|endereço de email|e mailadres|adres e mail|e posta|почта|эл почта|пошта|ел пошта|メール|メールアドレス|이메일|메일|邮箱|电子邮件|surel|البريد الإلكتروني|البريد|ईमेल|ইমেল|ای میل"],
  ["details.phone", "phone|telephone|tel|work phone|business phone|phone number|office phone|direct|direct line|extension number|telefon|telefonnummer|téléphone|teléfono|telefono|telefone|telefoon|телефон|電話|電話番号|전화|전화번호|电话|telepon|điện thoại|الهاتف|फ़ोन|ফোন|فون"],
  ["details.mobile", "mobile|mobile phone|cell|cell phone|cellphone|handy|mobil|mobilnummer|móvil|portable|mobiltelefon|cellulare|celular|mobiel|gsm|komórka|cep|cep telefonu|мобильный|мобільний|携帯|携帯電話|휴대폰|휴대전화|手机|ponsel|hp|di động|الجوال|मोबाइल|মোবাইল|موبائل"],
  ["details.website", "website|web|url|web page|homepage|site|site web|webseite|sitio web|sito|sito web|strona|сайт|ウェブサイト|웹사이트|网站|situs|trang web|الموقع"],
  ["details.address", "address|work address|street address|street|office|office location|location|adresse|anschrift|dirección|indirizzo|endereço|adres|адрес|адреса|住所|주소|地址|alamat|địa chỉ|العنوان|पता|ঠিকানা|پتہ"],
  ["details.photoUrl", "photo|photo url|photo address|picture|image|avatar|headshot|foto|portrait|фото|写真|사진|照片"],
  ["whatsapp.number", "whatsapp|whatsapp number"],
  ["meeting.url", "booking|booking url|booking address|calendar|calendly|meeting|meeting link"],
  ["language", "language|lang|preferred language|sprache|langue|idioma|lingua|taal|język|dil|язык|мова|言語|언어|语言|bahasa|ngôn ngữ|اللغة|भाषा|ভাষা|زبان"],
  ...NETWORK_ORDER.map((network): [TeamField, string] => [`social.${network}`, network === "x" ? "x|twitter|x twitter" : network]),
];
const EXACT = new Map(CALLED.flatMap(([field, names]) => names.split("|").map((name, rank) => [flat(name), { field, rank }] as const)));
/** When a name is not in the list, a part of it still tells a lot: "E-Mail dienstlich", "Mobile (private)". */
const PARTLY: readonly [RegExp, TeamField][] = [
  [/linkedin/, "social.linkedin"],
  [/instagram/, "social.instagram"],
  [/github/, "social.github"],
  [/mail/, "details.email"],
  [/mobil|cell|handy|celular/, "details.mobile"],
  [/phone|telefon|telephone|telefono/, "details.phone"],
  [/firstname|givenname|vorname|prenom/, "first"],
  [/lastname|surname|nachname/, "last"],
  [/jobtitle|position/, "details.jobTitle"],
  [/department|abteilung/, "details.department"],
  [/website|homepage/, "details.website"],
  [/photo|picture|avatar/, "details.photoUrl"],
];

/** Exports also hold what nobody wants to read under a letter. Such a column is only used when somebody says so. */
const PRIVATE = /recovery|secondary|home(phone|mail|address|mobile)|private?|personal|emergency|manager|password|assistant|notfall|vorgesetzte/;

type Named = { field: TeamField; name: string };
/** What a column is by its name, and how well the name fits: 0 is best. */
function called(name: string, own: readonly Named[]): { field: TeamField; rank: number } | null {
  const text = flat(name);
  if (!text) return null;
  const mine = own.find((one) => flat(one.name) === text);
  if (mine) return { field: mine.field, rank: 0 };
  const known = EXACT.get(text);
  if (known) return known;
  const part = PRIVATE.test(text) ? undefined : PARTLY.find(([pattern]) => pattern.test(text));
  return part ? { field: part[1], rank: 1000 } : null;
}

/** What the columns are by their names. `own` are the names this app gives the fields in its present language, as in the empty table it hands out. */
export function fieldsCalled(names: readonly string[], own: readonly Named[] = []): (TeamField | "")[] {
  const all = names.map((name) => called(name, own));
  // Of several columns for the same thing the one with the best name counts, and the first of equals.
  return all.map((one, i) => (one && !all.some((other, k) => other?.field === one.field && (other.rank < one.rank || (other.rank === one.rank && k < i))) ? one.field : ""));
}

/** What a column holds, judged by what is in it. */
function fieldLike(cells: readonly string[]): TeamField | "" {
  const filled = cells.filter(Boolean);
  const mostly = (passes: (cell: string) => boolean) => filled.length > 0 && filled.filter(passes).length > filled.length * 0.7;
  if (mostly(isEmail)) return "details.email";
  if (mostly((cell) => /linkedin\.com/i.test(cell))) return "social.linkedin";
  if (mostly((cell) => /^https?:.*\.(png|jpe?g|gif)([?#]|$)/i.test(cell))) return "details.photoUrl";
  if (mostly((cell) => /^[+(\d][\d\s().\/-]{6,}$/.test(cell))) return "details.phone";
  return "";
}

const MOST_COLUMNS = 60;
const once = (columns: readonly (TeamField | "")[]): (TeamField | "")[] => columns.map((field, i) => (field && columns.indexOf(field) < i ? "" : field));

export function teamOf(all: readonly string[][], title = "", own: readonly Named[] = []): Team {
  const shared = [...SHARED];
  const rows = all.slice(0, MOST_PEOPLE + 1).map((row) => row.slice(0, MOST_COLUMNS));
  const first = rows[0] ?? [];
  const named = fieldsCalled(first, own);
  const header = named.some(Boolean) && !first.some((cell) => isEmail(cell) || /\d{5,}/.test(cell.replace(/[\s().\/-]/g, "")));
  if (header) return { title, rows, header, columns: named, shared };
  const columns = first.map((_, i) => fieldLike(rows.map((row) => row[i] ?? "")));
  // Without names, the first column of words is nearly always the person and the second what they do.
  const words = columns.flatMap((field, i) => (field ? [] : [i]));
  (["details.fullName", "details.jobTitle"] as const).forEach((field, i) => {
    if (words[i] !== undefined) columns[words[i]] = field;
  });
  return { title, rows: rows.slice(0, MOST_PEOPLE), header, columns: once(columns), shared };
}

/** What a company has in common. Everything else belongs to one person and must not end up in the signature of another. */
const SHARED: readonly FieldPath[] = ["details.company", "details.website", "details.address"];
export const SHAREABLE: readonly PersonPath[] = ["details.company", "details.website", "details.address", "details.department", "details.jobTitle", "details.phone", "details.mobile", "details.email", "details.pronouns", "details.photoUrl", "whatsapp.number", "meeting.url"];

/* ------------------------------------------------------------ the people */

const wide = /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u;

/** Everybody in the list. Empty rows are nobody, but for the one that is being written in. */
export function peopleOf({ rows, header, columns }: Team, writing = -1): Person[] {
  return rows.flatMap((cells, row) => {
    if (header && row === 0) return [];
    const values: Person["values"] = {};
    columns.forEach((field, i) => {
      if (field) values[field] = (cells[i] ?? "").trim();
    });
    if (row !== writing && !Object.values(values).some(Boolean)) return [];
    const [first = "", last = ""] = [values.first, values.last];
    const joined = wide.test(first + last) ? last + first : `${first} ${last}`.trim();
    return [{ row, name: values["details.fullName"] || joined, values }];
  });
}

/** Tells what a column is. Another column that was this until now is free again. */
export const withColumn = (team: Team, index: number, field: TeamField | ""): Team => ({ ...team, columns: team.columns.map((now, i) => (i === index ? field : field && now === field ? "" : now)) });

/** Writes into the list. */
export const withCell = (team: Team, row: number, column: number, text: string): Team => ({ ...team, rows: team.rows.map((cells, i) => (i === row ? cells.map((cell, k) => (k === column ? text : cell)) : cells)) });

/** Adds a column for a field that has none yet. */
export function withNewColumn(team: Team, field: TeamField, name: string): Team {
  if (team.columns.includes(field)) return team;
  return { ...team, columns: [...team.columns, field], rows: team.rows.map((cells, i) => [...cells, team.header && i === 0 ? name : ""]) };
}

/** Adds somebody at the end of the list. */
export function withPerson(team: Team, name: string, column: string): Team {
  const full = team.columns.includes("details.fullName") || team.columns.includes("first") ? team : withNewColumn(team, "details.fullName", column);
  const at = full.columns.includes("details.fullName") ? full.columns.indexOf("details.fullName") : full.columns.indexOf("first");
  return { ...full, rows: [...full.rows, full.columns.map((_, i) => (i === at ? name : ""))] };
}

/** A list to write by hand, with nobody in it yet. */
export const emptyTeam = (title: string, columns: readonly Named[]): Team => ({ title, rows: [columns.map((one) => one.name)], header: true, columns: columns.map((one) => one.field), shared: [...SHARED] });

export const withoutRow = (team: Team, row: number): Team => ({ ...team, rows: team.rows.filter((_, i) => i !== row) });

export const hasColumn = (team: Team, field: TeamField): boolean => team.columns.includes(field) || (field === "details.fullName" && (team.columns.includes("first") || team.columns.includes("last")));

/** The design with one person in it. */
export function signatureFor(design: SignatureConfig, team: Team, person: Person): SignatureConfig {
  let config: SignatureConfig = writeField(design, "details.fullName", cleanText(person.name, FIELDS["details.fullName"]));
  const own = new Set<FieldPath>(["details.fullName"]);
  for (const path of SHAREABLE) {
    const listed = hasColumn(team, path);
    if (!listed && team.shared.includes(path)) continue;
    own.add(path);
    config = writeField(config, path, listed ? cleanText(person.values[path] ?? "", FIELDS[path]) : "");
  }
  const socials = config.socials.map((one) => {
    const value = person.values[`social.${one.network}`];
    if (value !== undefined) return { ...one, url: value, enabled: value !== "" };
    // A profile of the person in the design is not everybody's. A page of the company is.
    return /linkedin\.com\/in\//i.test(one.url) ? { ...one, enabled: false } : one;
  });
  return {
    ...config,
    language: languageOf(person.values.language ?? "") || config.language,
    socials,
    whatsapp: { ...config.whatsapp, enabled: config.whatsapp.number.trim() !== "" && (hasColumn(team, "whatsapp.number") || config.whatsapp.enabled) },
    meeting: { ...config.meeting, enabled: config.meeting.url.trim() !== "" && config.meeting.text.trim() !== "" && (hasColumn(team, "meeting.url") || config.meeting.enabled) },
    local: { ...config.local, photo: "" },
    // What the person of the design is called in another language says nothing about this one.
    variants: config.variants.map((one) => ({ ...one, texts: Object.fromEntries(VARIANT_FIELDS.filter((path) => !own.has(path) && one.texts[path]).map((path) => [path, one.texts[path]])) })),
  };
}

/** The fields in somebody's signature that still hold a text of the design, out of `fields`. */
export const fromDesign = (team: Team, fields: readonly FieldPath[]): FieldPath[] =>
  fields.filter((path) => path !== "details.fullName" && !hasColumn(team, path as TeamField) && (!SHAREABLE.includes(path as PersonPath) || team.shared.includes(path)));

export type Trouble = { row: number; kind: "name" | "email" | "twice" | "photo" | "digits" | "language" };

/** Bare digits without a plus or a zero at the front: Excel takes a number for a sum and drops what a phone needs. */
const cutOff = (number = ""): boolean => /^[1-9]\d{6,}$/.test(number);

/** What to look at before the files are made, person by person. */
export function troubles(team: Team, people: readonly Person[]): Trouble[] {
  const seen = new Map<string, number>();
  for (const { values } of people) if (values["details.email"]) seen.set(values["details.email"].toLowerCase(), (seen.get(values["details.email"].toLowerCase()) ?? 0) + 1);
  return people.flatMap(({ row, name, values }): Trouble[] => {
    const email = values["details.email"];
    const photo = values["details.photoUrl"];
    return [
      ...(name ? [] : [{ row, kind: "name" as const }]),
      ...(email && !isEmail(email) ? [{ row, kind: "email" as const }] : []),
      ...(email && (seen.get(email.toLowerCase()) ?? 0) > 1 ? [{ row, kind: "twice" as const }] : []),
      ...(photo && !safeImage(photo) ? [{ row, kind: "photo" as const }] : []),
      ...(cutOff(values["details.phone"]) || cutOff(values["details.mobile"]) || cutOff(values["whatsapp.number"]) ? [{ row, kind: "digits" as const }] : []),
      ...(values.language && !languageOf(values.language) ? [{ row, kind: "language" as const }] : []),
    ];
  });
}

/** What is stored, checked before it is used. */
export function normalizeTeam(input: unknown): Team | null {
  if (!isObj(input) || !Array.isArray(input.rows)) return null;
  const rows = input.rows.filter(Array.isArray).slice(0, MOST_PEOPLE + 1).map((row) => row.slice(0, MOST_COLUMNS).map((cell) => (typeof cell === "string" ? cleanText(cell, 2000) : "")));
  const width = Math.max(0, ...rows.map((row) => row.length));
  if (!width) return null;
  const known = new Set<string>(TEAM_FIELDS.map((one) => one.field));
  const columns = Array.isArray(input.columns) ? input.columns : [];
  const shared = Array.isArray(input.shared) ? input.shared : SHARED;
  return {
    title: typeof input.title === "string" ? cleanText(input.title, 120) : "",
    rows: rows.map((row) => [...row, ...Array<string>(width - row.length).fill("")]),
    header: input.header === true,
    columns: once(Array.from({ length: width }, (_, i) => (known.has(columns[i]) ? (columns[i] as TeamField) : ""))),
    shared: SHAREABLE.filter((path) => shared.includes(path)),
  };
}

/** Names for files that every system accepts, each one only once. */
export function fileStems(names: readonly string[], otherwise: string): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const clean = cleanText(name.normalize("NFC").replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, " ").replace(/\s+/g, " "), 80).replace(/^[\s.]+|[\s.]+$/g, "");
    const stem = !clean || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(clean) ? [otherwise, clean].filter(Boolean).join(" ") : clean;
    let next = stem;
    for (let n = 2; used.has(next.toLowerCase()); n += 1) next = `${stem} ${n}`;
    used.add(next.toLowerCase());
    return next;
  });
}
