"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { readField } from "@/engine/fields";
import { isOurs } from "@/engine/links";
import { hasColumn, SHAREABLE, type Team, TEAM_FIELDS, type TeamField, withColumn } from "@/engine/team";
import type { FieldPath, SignatureConfig } from "@/engine/types";
import { t } from "@/i18n";
import { SelectField, Switch } from "@/parts/Fields";

interface ColumnsProps {
  team: Team;
  design: SignatureConfig;
  /** Fields that have no column yet. */
  free: readonly { field: TeamField; name: string }[];
  onChange: (team: Team) => void;
  onAdd: (field: TeamField) => void;
}

const nameOf = (path: FieldPath): string => TEAM_FIELDS.find((one) => one.field === path)?.name ?? path;

/** What each column of the list is, and what everybody takes from the design. */
export function Columns({ team, design, free, onChange, onAdd }: ColumnsProps) {
  const used = team.columns.filter(Boolean).length;
  // Without a name nothing works, so that is where one has to look first.
  const [open, setOpen] = useState(() => !hasColumn(team, "details.fullName"));
  const body = team.header ? team.rows.slice(1) : team.rows;
  const common = SHAREABLE.filter(
    (path) => !hasColumn(team, path) && readField(design, path).trim() && !(path === "whatsapp.number" && !design.whatsapp.enabled) && !(path === "meeting.url" && !design.meeting.enabled),
  );
  return (
    <details className="columns" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <ChevronDown size={19} strokeWidth={2} aria-hidden="true" />
        <span>
          <strong>What the columns are</strong>
          <span translate="no">
            {t("In use: {used} of {all}", { used, all: team.columns.length })}
          </span>
        </span>
      </summary>
      <div className="columns-body">
        <div className="fields-two" translate="no">
          {team.columns.map((field, index) => {
            const name = team.header ? team.rows[0][index] : "";
            const inside = body.flatMap((row) => row[index] || []).slice(0, 2);
            return (
              <SelectField
                // Columns have no other name than their place.
                key={index}
                label={name || t("Column {number}", { number: index + 1 })}
                hint={inside.join(", ").slice(0, 60) || t("Empty")}
                value={field || "none"}
                options={[{ value: "none", label: t("Not used") }, ...TEAM_FIELDS.map((one) => ({ value: one.field, label: t(one.name) }))]}
                onChange={(next) => onChange(withColumn(team, index, next === "none" ? "" : (next as TeamField)))}
              />
            );
          })}
          <SelectField label={t("Another column")} value="" options={[{ value: "", label: t("Choose what it holds") }, ...free.map((one) => ({ value: one.field, label: t(one.name) }))]} onChange={(field) => field && onAdd(field as TeamField)} />
        </div>
        <Switch label="The first row holds the names of the columns" value={team.header} onChange={(header) => onChange({ ...team, header })} />
        {common.length > 0 && (
          <>
            <h3>The same for everybody</h3>
            <p className="field-hint">These lines are in the design but not in the list. Switched off, they are left out.</p>
            <div className="columns-common" translate="no">
              {common.map((path) => (
                <Switch
                  key={path}
                  label={t(nameOf(path))}
                  hint={isOurs(readField(design, path)) ? t("The picture of the example") : <span data-user-content="">{readField(design, path)}</span>}
                  value={team.shared.includes(path)}
                  onChange={(on) => onChange({ ...team, shared: on ? [...team.shared, path] : team.shared.filter((one) => one !== path) })}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </details>
  );
}
