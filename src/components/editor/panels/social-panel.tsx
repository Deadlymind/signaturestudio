"use client";

import { ArrowDown, ArrowUp, MessageCircle, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { NETWORKS, iconUrl } from "@/lib/signature/constants";
import type { SocialIconStyle } from "@/lib/signature/types";
import { cn } from "@/lib/utils";
import { Section, SegmentedField, SliderField, TextField } from "../fields";
import { useEditor } from "../store";

const ICON_STYLES: { value: SocialIconStyle; label: string; title: string }[] = [
  { value: "brand", label: "Brand", title: "Official brand colours" },
  { value: "accent", label: "Accent", title: "Your accent colour" },
  { value: "mono", label: "Mono", title: "Your text colour" },
  { value: "badge", label: "Badge", title: "White icon in an accent circle" },
  { value: "text", label: "Text", title: "Text links, no images" },
];

export function SocialPanel() {
  const lang = useLocale();
  const { config, update, updateSocial, moveSocial, issues } = useEditor();
  const { style, whatsapp } = config;
  const enabledCount = config.socials.filter((s) => s.enabled).length;

  return (
    <div className="grid gap-4">
      <Section title="Icon style" description="PNG icons are used because Gmail and Outlook block SVG." icon={<Share2 />}>
        <SegmentedField
          label="Style"
          value={style.socialIconStyle}
          options={ICON_STYLES}
          onChange={(v) => update("style", { socialIconStyle: v })}
        />
        {style.socialIconStyle !== "text" && (
          <SliderField
            label="Icon size"
            value={style.socialIconSize}
            min={14}
            max={36}
            onChange={(v) => update("style", { socialIconSize: v })}
          />
        )}
      </Section>

      <Section
        title="Social profiles"
        description={t("{count} enabled. Toggle a network, paste your profile URL and reorder with the arrows.", {
          count: enabledCount.toLocaleString(lang),
        })}
      >
        <ul className="grid gap-2">
          {config.socials.map((s, i) => {
            const meta = NETWORKS[s.network];
            const invalid = issues.some((x) => x.field === `social-${s.network}` && x.level === "warning");
            return (
              <li
                key={s.network}
                className={cn(
                  "rounded-lg border p-2.5 transition-colors",
                  s.enabled ? "bg-background" : "bg-muted/40",
                )}
              >
                <div className="flex items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element -- external CDN icon, mirrors the email output */}
                  <img src={iconUrl(meta.icon, meta.brand, 48)} alt="" width={22} height={22} className="size-[22px] rounded-md bg-white p-[3px] ring-1 ring-black/5" />
                  <span className="flex-1 text-sm font-medium">{meta.label}</span>
                  <div className="flex items-center">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Move ${meta.label} up`}
                      disabled={i === 0}
                      onClick={() => moveSocial(s.network, -1)}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Move ${meta.label} down`}
                      disabled={i === config.socials.length - 1}
                      onClick={() => moveSocial(s.network, 1)}
                    >
                      <ArrowDown />
                    </Button>
                  </div>
                  <Switch
                    checked={s.enabled}
                    onCheckedChange={(v) => updateSocial(s.network, { enabled: v })}
                    aria-label={`Show ${meta.label}`}
                  />
                </div>
                {s.enabled && (
                  <Input
                    className="mt-2 h-8 text-xs"
                    dir="ltr"
                    type="url"
                    value={s.url}
                    placeholder={meta.placeholder}
                    aria-label={`${meta.label} URL`}
                    aria-invalid={invalid || undefined}
                    onChange={(e) => updateSocial(s.network, { url: e.target.value })}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section
        title="WhatsApp"
        description="Adds a click-to-chat link (wa.me) to your contact details."
        icon={<MessageCircle />}
        enabled={whatsapp.enabled}
        onEnabledChange={(v) => update("whatsapp", { enabled: v })}
      >
        <TextField
          label="WhatsApp number"
          type="tel"
          inputMode="tel"
          value={whatsapp.number}
          onChange={(v) => update("whatsapp", { number: v })}
          placeholder="+1 555 123 4567"
          hint="International format with country code. Spaces and symbols are removed automatically."
          error={issues.find((x) => x.field === "whatsapp")?.message}
        />
        <TextField label="Link text" value={whatsapp.label} onChange={(v) => update("whatsapp", { label: v })} placeholder="Chat on WhatsApp" />
        <TextField
          label="Pre-filled message"
          value={whatsapp.message}
          onChange={(v) => update("whatsapp", { message: v })}
          placeholder="Optional"
        />
      </Section>
    </div>
  );
}
