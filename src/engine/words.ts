// The few words a signature brings along by itself, in the language of the signature.
// They are part of the product, not of the app around it: somebody with a German app may need a French signature.
export interface Words {
  /** In full and as an abbreviation with its colon. */
  phone: [string, string];
  mobile: [string, string];
  email: [string, string];
  website: [string, string];
  address: [string, string];
  photo: string;
  logo: string;
  /** Between a job and a company: "Head of Partnerships at Northwind". */
  at: string;
}

const WORDS: Record<string, Words> = {
  en: { phone: ["Phone", "T:"], mobile: ["Mobile", "M:"], email: ["Email", "E:"], website: ["Web", "W:"], address: ["Address", "A:"], photo: "Photo", logo: "Logo", at: "at" },
  ar: { phone: ["الهاتف", "هاتف:"], mobile: ["الجوال", "جوال:"], email: ["البريد الإلكتروني", "بريد:"], website: ["الموقع", "موقع:"], address: ["العنوان", "عنوان:"], photo: "صورة", logo: "شعار", at: "في" },
  bn: { phone: ["ফোন", "ফোন:"], mobile: ["মোবাইল", "মোবাইল:"], email: ["ইমেল", "ইমেল:"], website: ["ওয়েবসাইট", "ওয়েব:"], address: ["ঠিকানা", "ঠিকানা:"], photo: "ছবি", logo: "লোগো", at: "·" },
  de: { phone: ["Telefon", "Tel.:"], mobile: ["Mobil", "Mobil:"], email: ["E-Mail", "E-Mail:"], website: ["Website", "Web:"], address: ["Adresse", "Adr.:"], photo: "Foto", logo: "Logo", at: "bei" },
  es: { phone: ["Teléfono", "Tel.:"], mobile: ["Móvil", "Móvil:"], email: ["Correo", "Correo:"], website: ["Web", "Web:"], address: ["Dirección", "Dir.:"], photo: "Foto", logo: "Logotipo", at: "en" },
  fr: { phone: ["Téléphone", "Tél. :"], mobile: ["Portable", "Mob. :"], email: ["E-mail", "E-mail :"], website: ["Site", "Web :"], address: ["Adresse", "Adr. :"], photo: "Photo", logo: "Logo", at: "chez" },
  hi: { phone: ["फ़ोन", "फ़ोन:"], mobile: ["मोबाइल", "मो.:"], email: ["ईमेल", "मेल:"], website: ["वेबसाइट", "वेब:"], address: ["पता", "पता:"], photo: "फ़ोटो", logo: "लोगो", at: "·" },
  id: { phone: ["Telepon", "Tel.:"], mobile: ["Ponsel", "HP:"], email: ["Email", "Email:"], website: ["Situs web", "Web:"], address: ["Alamat", "Almt.:"], photo: "Foto", logo: "Logo", at: "di" },
  it: { phone: ["Telefono", "Tel.:"], mobile: ["Cellulare", "Cell.:"], email: ["Email", "Email:"], website: ["Sito web", "Web:"], address: ["Indirizzo", "Ind.:"], photo: "Foto", logo: "Logo", at: "presso" },
  ja: { phone: ["電話", "電話："], mobile: ["携帯電話", "携帯："], email: ["メール", "メール："], website: ["ウェブサイト", "Web："], address: ["住所", "住所："], photo: "写真", logo: "ロゴ", at: "｜" },
  ko: { phone: ["전화", "전화:"], mobile: ["휴대전화", "휴대폰:"], email: ["이메일", "메일:"], website: ["웹사이트", "웹:"], address: ["주소", "주소:"], photo: "사진", logo: "로고", at: "·" },
  nl: { phone: ["Telefoon", "Tel.:"], mobile: ["Mobiel", "Mob.:"], email: ["E-mail", "E-mail:"], website: ["Website", "Web:"], address: ["Adres", "Adr.:"], photo: "Foto", logo: "Logo", at: "bij" },
  pl: { phone: ["Telefon", "Tel.:"], mobile: ["Komórka", "Kom.:"], email: ["E-mail", "E-mail:"], website: ["Strona", "WWW:"], address: ["Adres", "Adr.:"], photo: "Zdjęcie", logo: "Logo", at: "·" },
  pt: { phone: ["Telefone", "Tel.:"], mobile: ["Celular", "Cel.:"], email: ["E-mail", "E-mail:"], website: ["Site", "Site:"], address: ["Endereço", "End.:"], photo: "Foto", logo: "Logotipo", at: "na" },
  ru: { phone: ["Телефон", "Тел.:"], mobile: ["Мобильный", "Моб.:"], email: ["Эл. почта", "Почта:"], website: ["Сайт", "Сайт:"], address: ["Адрес", "Адр.:"], photo: "Фото", logo: "Логотип", at: "·" },
  tr: { phone: ["Telefon", "Tel:"], mobile: ["Cep telefonu", "Cep:"], email: ["E-posta", "E-posta:"], website: ["Web", "Web:"], address: ["Adres", "Adr.:"], photo: "Fotoğraf", logo: "Logo", at: "·" },
  uk: { phone: ["Телефон", "Тел.:"], mobile: ["Мобільний", "Моб.:"], email: ["Ел. пошта", "Пошта:"], website: ["Сайт", "Сайт:"], address: ["Адреса", "Адр.:"], photo: "Фото", logo: "Логотип", at: "·" },
  ur: { phone: ["فون", "فون:"], mobile: ["موبائل", "موبائل:"], email: ["ای میل", "ای میل:"], website: ["ویب سائٹ", "ویب:"], address: ["پتہ", "پتہ:"], photo: "تصویر", logo: "لوگو", at: "·" },
  vi: { phone: ["Điện thoại", "ĐT:"], mobile: ["Di động", "DĐ:"], email: ["Email", "Email:"], website: ["Trang web", "Web:"], address: ["Địa chỉ", "ĐC:"], photo: "Ảnh", logo: "Logo", at: "tại" },
  zh: { phone: ["电话", "电话："], mobile: ["手机", "手机："], email: ["邮箱", "邮箱："], website: ["网站", "网址："], address: ["地址", "地址："], photo: "照片", logo: "标志", at: "·" },
};

export const signatureLanguages = Object.keys(WORDS);

export const wordsOf = (language: string): Words => WORDS[language] ?? WORDS.en;

export const isRtl = (language: string): boolean => language === "ar" || language === "ur";

/** The side on which a line begins. */
export const startOf = (language: string): "left" | "right" => (isRtl(language) ? "right" : "left");

/** The colon after a label. French sets a space before it, Japanese and Chinese have a wide one. */
export const colonOf = (language: string): string => (language === "fr" ? "\u00a0:" : language === "ja" || language === "zh" ? "：" : ":");

let called: Map<string, string> | undefined;
/** The code of a language signatures can have, from "fr", "fr-CH", "French", "Französisch" or "Français". Otherwise "". */
export function languageOf(text: string): string {
  const word = text.trim().toLowerCase();
  const [code] = word.split(/[-_]/);
  if (signatureLanguages.includes(code)) return code;
  called ??= new Map(
    signatureLanguages.flatMap((speaker) => {
      const names = new Intl.DisplayNames([speaker], { type: "language" });
      return signatureLanguages.map((one) => [(names.of(one) ?? one).toLowerCase(), one] as const);
    }),
  );
  return called.get(word) ?? "";
}
