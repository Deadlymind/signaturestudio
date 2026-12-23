"use client";

import { CalendarPlus, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { reminder } from "@/engine/letters";
import { isDay, LIMITS } from "@/engine/normal";
import { today } from "@/engine/render";
import { FIELDS } from "@/engine/types";
import { locale, plural, t } from "@/i18n";
import { fileName } from "@/kit";
import { Group, SliderField } from "@/parts/Fields";
import { save } from "@/parts/saving";
import { Line, PictureLine } from "./Line";
import { useEditing } from "./editing";

const longDay = (day: string): string => new Date(`${day}T12:00:00Z`).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function LastDay() {
  const { config, change } = useEditing();
  const { until, alt } = config.banner;
  const id = useId();
  const box = useRef<HTMLInputElement>(null);
  const over = until !== "" && today() > until;
  const setDay = (day: string) => change((now) => ({ ...now, banner: { ...now.banner, until: day } }), "banner.until");
  // A date typed key by key is incomplete in between, so the browser keeps what is in the field, and here it only changes from outside.
  useEffect(() => {
    if (box.current && box.current.value !== until) box.current.value = until;
  }, [until]);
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
          <button
            type="button"
            className="icon-button"
            aria-label={t("Remove the last day")}
            title={t("Remove the last day")}
            onClick={() => {
              setDay("");
              box.current?.focus();
            }}
          >
            <X size={17} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
      <input
        ref={box}
        id={id}
        type="date"
        data-path="banner.until"
        defaultValue={until}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const { value, validity } = event.target;
          if (value === "" ? !validity.badInput : isDay(value) && Number(value.slice(0, 4)) > 1999) setDay(value);
        }}
        // Half a date counts for nothing, so it does not stay in the field either.
        onBlur={(event) => {
          event.target.value = until;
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
