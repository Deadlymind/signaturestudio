"use client";

import { CalendarPlus, X } from "lucide-react";
import { useId } from "react";
import { reminder } from "@/engine/letters";
import { isDay, LIMITS } from "@/engine/normal";
import { today } from "@/engine/render";
import { FIELDS } from "@/engine/types";
import { locale, plural, t } from "@/i18n";
import { fileName, save } from "@/kit";
import { Group, SliderField } from "@/parts/Fields";
import { Line, PictureLine } from "./Line";
import { useEditing } from "./editing";

const longDay = (day: string): string => new Date(`${day}T12:00:00Z`).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function LastDay() {
  const { config, change } = useEditing();
  const { until, alt } = config.banner;
  const id = useId();
  const over = until !== "" && today() > until;
  const remind = () => {
    const title = t("Change your email signature: the banner has ended");
    const text = t("The banner “{banner}” was to be shown until {day}. Open SignatureStudio, copy your signature again and paste it over the old one.", { banner: alt.trim() || t("Banner"), day: longDay(until) });
    save(new Blob([reminder({ until, title, text, now: new Date() })], { type: "text/calendar" }), fileName(t("Banner ends"), "ics", "banner"), { quiet: false, next: [] });
  };
  return (
    <div className="field">
      <div className="field-head">
        <label htmlFor={id}>Last day</label>
        {until && (
          <button type="button" className="icon-button" aria-label={t("Remove the last day")} title={t("Remove the last day")} onClick={() => change((now) => ({ ...now, banner: { ...now.banner, until: "" } }))}>
            <X size={17} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
      <input
        // A date typed key by key is incomplete in between. The browser keeps it until it is whole.
        key={until ? "set" : "free"}
        id={id}
        type="date"
        data-path="banner.until"
        defaultValue={until}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const day = event.target.value;
          if (isDay(day) && Number(day.slice(0, 4)) > 1999) change((now) => ({ ...now, banner: { ...now.banner, until: day } }), "banner.until");
        }}
      />
      <p className="field-hint" id={`${id}-hint`}>
        {until === ""
          ? "After it, the banner is left out of what you copy. A signature that is already pasted cannot change by itself."
          : over
            ? "This day is over, so the banner is left out."
            : "After it, the banner is left out. Put a reminder into your calendar to paste the new version."}
      </p>
      {until && !over && (
        <button type="button" className="btn btn-small" onClick={remind}>
          <CalendarPlus size={18} strokeWidth={1.9} aria-hidden="true" />
          Save a reminder
        </button>
      )}
    </div>
  );
}

export function ExtrasPanel() {
  const { config, change } = useEditing();
  const { banner, disclaimer } = config;
  const letters = disclaimer.text.trim().length;
  return (
    <div className="groups">
      <Group title="Banner" hint="A picture with a link below your signature, for a while." on={banner.enabled} path="banner" onChange={(enabled) => change((now) => ({ ...now, banner: { ...now.banner, enabled } }))}>
        <PictureLine kind="banner" label="Address of the picture" example="https://…/banner.png" choose="Choose a banner" />
        <Line path="banner.linkUrl" label="Where it leads" type="url" ltr example="https://" />
        <Line path="banner.alt" label="Words for blocked pictures" hint="Say what the banner says." />
        <SliderField label="Width" value={banner.width} limits={LIMITS.bannerWidth} onChange={(width) => change((now) => ({ ...now, banner: { ...now.banner, width } }), "banner.width")} />
        <LastDay />
      </Group>
      <Group title="Notice" hint="The small print of your company, if it needs one." on={disclaimer.enabled} path="disclaimer" onChange={(enabled) => change((now) => ({ ...now, disclaimer: { ...now.disclaimer, enabled } }))}>
        <Line
          path="disclaimer.text"
          label="Text"
          area
          rows={7}
          aside={
            <span className="field-count" translate="no">
              {plural(letters, "{count} of {most} letter", "{count} of {most} letters", { most: FIELDS["disclaimer.text"].toLocaleString(locale()) })}
            </span>
          }
        />
      </Group>
    </div>
  );
}
