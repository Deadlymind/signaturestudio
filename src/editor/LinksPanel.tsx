"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LIMITS } from "@/engine/normal";
import { NETWORK_ORDER, NETWORKS } from "@/engine/networks";
import type { SignatureConfig, SocialLink, SocialNetwork } from "@/engine/types";
import { t } from "@/i18n";
import { Group, Segments, SliderField, TextField } from "@/parts/Fields";
import { Menu, MenuItem } from "@/parts/Menu";
import { Line } from "./Line";
import { useEditing } from "./editing";

const shownOf = (socials: readonly SocialLink[]) => socials.filter((one) => one.enabled || one.url.trim());

function Networks() {
  const { config, findings, change } = useEditing();
  const list = shownOf(config.socials);
  const free = NETWORK_ORDER.filter((network) => !list.some((one) => one.network === network));
  const [added, setAdded] = useState<SocialNetwork | null>(null);
  const box = useRef<HTMLUListElement>(null);
  // A new line is there to be written in.
  useEffect(() => {
    if (added) box.current?.querySelector<HTMLElement>(`[data-network="${added}"] input`)?.focus();
  }, [added]);

  const edit = (network: SocialNetwork, next: Partial<SocialLink>, label?: string) => change((now) => ({ ...now, socials: now.socials.map((one) => (one.network === network ? { ...one, ...next } : one)) }), label);
  const move = (network: SocialNetwork, by: number) =>
    change((now): SignatureConfig => {
      const seen = shownOf(now.socials);
      const from = seen.findIndex((one) => one.network === network);
      const other = seen[from + by];
      if (!other) return now;
      const [a, b] = [now.socials.indexOf(seen[from]), now.socials.indexOf(other)];
      return { ...now, socials: now.socials.map((one, i) => (i === a ? now.socials[b] : i === b ? now.socials[a] : one)) };
    });
  return (
    <>
      <ul className="networks" ref={box} data-path="socials" tabIndex={-1}>
        {list.map(({ network, url, enabled }, i) => {
          const { label } = NETWORKS[network];
          const problem = findings.find((one) => one.id === `social-${network}`);
          return (
            <li key={network} data-network={network} className={enabled ? undefined : "networks-off"}>
              <TextField
                label={label}
                ltr
                type="url"
                value={url}
                most={2000}
                example={NETWORKS[network].profile}
                problem={url.trim() ? problem?.text : undefined}
                onChange={(next) => edit(network, { url: next, enabled: enabled || (!url.trim() && next.trim() !== "") }, `social:${network}`)}
                aside={
                  <span className="networks-ways">
                    <button type="button" className="icon-button" aria-label={t("Show {network}", { network: label })} title={enabled ? t("Hide it") : t("Show it")} aria-pressed={enabled} onClick={() => edit(network, { enabled: !enabled })}>
                      {enabled ? <Eye size={17} strokeWidth={2} aria-hidden="true" /> : <EyeOff size={17} strokeWidth={2} aria-hidden="true" />}
                    </button>
                    <button type="button" className="icon-button" aria-label={t("Move {network} up", { network: label })} title={t("Up")} disabled={i === 0} onClick={() => move(network, -1)}>
                      <ArrowUp size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button type="button" className="icon-button" aria-label={t("Move {network} down", { network: label })} title={t("Down")} disabled={i === list.length - 1} onClick={() => move(network, 1)}>
                      <ArrowDown size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button type="button" className="icon-button" aria-label={t("Remove {network}", { network: label })} title={t("Remove")} onClick={() => edit(network, { url: "", enabled: false })}>
                      <Trash2 size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </span>
                }
              />
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="field-hint">None yet. One or two that you really use are enough.</p>}
      {free.length > 0 && (
        <Menu
          className="btn btn-small"
          button={
            <>
              <Plus size={18} strokeWidth={2} aria-hidden="true" />
              Add a network
            </>
          }
        >
          {free.map((network) => (
            <MenuItem
              key={network}
              onSelect={() => {
                // At the end of those that are there, wherever it was before.
                change((now) => ({ ...now, socials: [...now.socials.filter((one) => one.network !== network), { network, url: "", enabled: true }] }));
                setAdded(network);
              }}
            >
              <span translate="no">{NETWORKS[network].label}</span>
            </MenuItem>
          ))}
        </Menu>
      )}
    </>
  );
}

export function LinksPanel() {
  const { config, change } = useEditing();
  const { cta, meeting, whatsapp } = config;
  return (
    <>
      <h3>Networks</h3>
      <Networks />
      <div className="groups">
        <Group title="Button" hint="Built from a table, so that it stays a button in Outlook." on={cta.enabled} path="cta" onChange={(enabled) => change((now) => ({ ...now, cta: { ...now.cta, enabled } }))}>
          <Line path="cta.text" label="Button text" />
          <Line path="cta.url" label="Where it leads" type="url" ltr example="https://" />
          <Segments
            label="Style"
            value={cta.variant}
            options={[
              { value: "filled", label: "Filled" },
              { value: "outline", label: "Outline" },
            ]}
            onChange={(variant) => change((now) => ({ ...now, cta: { ...now.cta, variant } }))}
          />
          <SliderField label="Round corners" hint="Outlook for Windows shows them square." value={cta.radius} limits={LIMITS.radius} onChange={(radius) => change((now) => ({ ...now, cta: { ...now.cta, radius } }), "cta.radius")} />
        </Group>
        <Group title="Meeting button" hint="For your booking page. It stands beside the other button." on={meeting.enabled} path="meeting" onChange={(enabled) => change((now) => ({ ...now, meeting: { ...now.meeting, enabled } }))}>
          <Line path="meeting.text" label="Button text" />
          <Line path="meeting.url" label="Address of your booking page" type="url" ltr example="https://" />
        </Group>
        <Group title="WhatsApp" hint="A link that opens a chat with you." on={whatsapp.enabled} path="whatsapp" onChange={(enabled) => change((now) => ({ ...now, whatsapp: { ...now.whatsapp, enabled } }))}>
          <Line path="whatsapp.number" label="Number with country code" type="tel" ltr example="+44 20 7946 0118" />
          <Line path="whatsapp.label" label="Link text" />
          <Line path="whatsapp.message" label="Message that is already written" />
        </Group>
      </div>
    </>
  );
}
