"use client";

import { useId, useState } from "react";
import { type Layout, LAYOUT_GROUPS, LAYOUTS } from "@/engine/looks";
import { renderSignature, type RenderOptions } from "@/engine/render";
import type { SignatureConfig, TemplateId } from "@/engine/types";
import { t } from "@/i18n";
import { Segments } from "@/parts/Fields";
import { useFit, useMedia } from "@/parts/hooks";
import { SignatureView } from "@/parts/SignatureView";

function Choice({ layout, config, options, name, onChoose }: { layout: Layout; config: SignatureConfig; options: RenderOptions; name: string; onChoose: () => void }) {
  const fit = useFit(430);
  return (
    <label className="choice" title={t(layout.description)}>
      <input type="radio" name={name} value={layout.id} checked={config.templateId === layout.id} onChange={onChoose} />
      <span className="choice-picture" ref={fit}>
        <SignatureView html={renderSignature(config, { ...options, layout: layout.id })} follows />
      </span>
      <span className="choice-name">{layout.name}</span>
    </label>
  );
}

/** All ten layouts with the lines of this signature in them. */
export function Strip({ config, options, onLayout }: { config: SignatureConfig; options: RenderOptions; onLayout: (id: TemplateId) => void }) {
  const [group, setGroup] = useState<(typeof LAYOUT_GROUPS)[number]["id"]>("all");
  const name = useId();
  // The choice has no room on a low screen, and what one cannot see must not leave anything out.
  const low = useMedia("(min-width: 1161px) and (max-height: 770px)");
  const wanted = low ? "all" : group;
  return (
    <section className="strip" aria-labelledby={`${name}-title`}>
      <div className="strip-head">
        <h2 id={`${name}-title`}>Layouts</h2>
        <Segments quiet label="Show" value={group} options={LAYOUT_GROUPS.map(({ id, label }) => ({ value: id, label }))} onChange={setGroup} />
      </div>
      <div className="strip-row" role="radiogroup" aria-label={t("Layouts")}>
        {LAYOUTS.filter((layout) => wanted === "all" || layout.category === wanted).map((layout) => (
          <Choice key={layout.id} layout={layout} config={config} options={options} name={name} onChoose={() => onLayout(layout.id)} />
        ))}
      </div>
    </section>
  );
}
