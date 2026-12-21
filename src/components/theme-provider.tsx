"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Direction } from "radix-ui";
import { useLocale } from "@/use-locale";
import { rtl } from "@/i18n";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useLocale();
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <Direction.Provider dir={rtl() ? "rtl" : "ltr"}>{children}</Direction.Provider>
    </NextThemesProvider>
  );
}
