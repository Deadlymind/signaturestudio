"use client";

import { plural, rtl, t } from "@/i18n";
import { useLocale } from "@/use-locale";

// Notices may outlive the language in which the action started.
export function NamedNotice({ message, name }: { message: string; name: string }) {
  useLocale();
  const displayName = rtl() ? `\u2068${name}\u2069` : name;
  return <span translate="no">{t(message, { name: displayName })}</span>;
}

export function CopyWarning({ errors }: { errors: number }) {
  useLocale();
  return (
    <span translate="no">
      {plural(
        errors,
        "Copied, but {count} issue may break images — check the warnings.",
        "Copied, but {count} issues may break images — check the warnings.",
      )}
    </span>
  );
}
