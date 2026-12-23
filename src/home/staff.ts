import { t } from "@/i18n";

/** The people of the example company, as a table. Nobody of them exists. */
export const staffRows = (): string[][] => [
  ["Name", "Title", "Email", "Phone"],
  ["Wren Halloway", t("Head of Return Flights"), "wren@pigeon.example", "+44 20 7946 0118"],
  ["Otis Plume", t("Night navigator"), "otis@pigeon.example", "+44 20 7946 0124"],
  ["Magda Coo", t("Keeper of the seed fund"), "magda@pigeon.example", "+44 20 7946 0131"],
  ["Bertram Loft", t("Lost letters and found ones"), "bertram@pigeon.example", "+44 20 7946 0146"],
];
