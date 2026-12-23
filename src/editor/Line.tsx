"use client";

import { ImagePlus, Save, Trash2 } from "lucide-react";
import type { ComponentProps } from "react";
import { readField, readIn, variantOf, variesByLanguage } from "@/engine/fields";
import { FIELDS, type FieldPath, type PictureKind } from "@/engine/types";
import { t } from "@/i18n";
import { AreaField, TextField } from "@/parts/Fields";
import { pictureFrom } from "@/parts/pictures";
import { useEditing } from "./editing";

type LineProps = Omit<ComponentProps<typeof TextField>, "value" | "onChange" | "path" | "most"> & { path: FieldPath; area?: boolean; rows?: number };

/** One text of the signature as a field. In a further language an empty line shows the text it falls back to. */
export function Line({ path, area, rows, example, ...rest }: LineProps) {
  const { main, tongue, findings, write } = useEditing();
  const further = variesByLanguage(path) && variantOf(main, tongue) !== undefined;
  const base = readField(main, path);
  const value = readIn(main, tongue, path);
  const problem = value.trim() ? findings.find((one) => one.target === path && one.level !== "note" && one.id !== "sample")?.text : undefined;
  const given = { ...rest, path, value, problem, most: FIELDS[path], example: further && base ? base : example, onChange: (next: string) => write(path, next) };
  return area ? <AreaField {...given} rows={rows} /> : <TextField {...given} />;
}

const PATHS = { photo: "details.photoUrl", logo: "details.logoUrl", banner: "banner.imageUrl" } as const;

/** The address of a picture, and the way from a file on this device to such an address. */
export function PictureLine({ kind, label, example, choose }: { kind: PictureKind; label: string; example: string; choose: string }) {
  const { config, main, change, write, pickPicture, savePicture } = useEditing();
  const path = PATHS[kind];
  const shown = pictureFrom(config.local)(kind, readField(config, path));
  const local = main.local[kind];
  const waiting = Boolean(local) && !readField(main, path).trim();
  return (
    <div className="picture-line">
      <div className={`picture-thumb picture-thumb-${kind}`} aria-hidden="true">
        {shown && (
          // eslint-disable-next-line @next/next/no-img-element -- the person's own picture, from wherever it is
          <img src={shown} alt="" />
        )}
      </div>
      <Line path={path} label={label} example={example} ltr type="url" />
      {waiting && <p className="field-hint">Only on this device so far. Save it, put it on your website and enter its address here.</p>}
      <div className="picture-ways">
        <button type="button" className="text-button" onClick={() => pickPicture(kind)}>
          <ImagePlus size={18} strokeWidth={1.9} aria-hidden="true" />
          {choose}
        </button>
        {local && (
          <button type="button" className="text-button" onClick={() => savePicture(kind)}>
            <Save size={18} strokeWidth={1.9} aria-hidden="true" />
            Save the picture
          </button>
        )}
        {shown && (
          <button
            type="button"
            className="text-button"
            aria-label={t("Remove: {what}", { what: t(label) })}
            onClick={() => {
              if (local) change((now) => ({ ...now, local: { ...now.local, [kind]: "" } }), `remove:${kind}`);
              write(path, "");
            }}
          >
            <Trash2 size={18} strokeWidth={1.9} aria-hidden="true" />
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
