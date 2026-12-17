"use client";

import { Building2, Globe, ImageIcon, Mail, MapPin, Phone, Smartphone, UserRound } from "lucide-react";
import { Section, TextField } from "../fields";
import { useEditor } from "../store";

export function DetailsPanel() {
  const { config, update, issues } = useEditor();
  const d = config.details;
  const set = (patch: Partial<typeof d>) => update("details", patch);
  const issueFor = (field: string) => issues.find((i) => i.field === field && i.level !== "info")?.message;

  return (
    <div className="grid gap-4">
      <Section title="Identity" description="Who you are and where you work." icon={<UserRound />}>
        <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
          <TextField label="Full name" value={d.fullName} onChange={(v) => set({ fullName: v })} placeholder="Avery Morgan" autoComplete="name" />
          <TextField label="Pronouns" value={d.pronouns} onChange={(v) => set({ pronouns: v })} placeholder="she/her" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Job title" value={d.jobTitle} onChange={(v) => set({ jobTitle: v })} placeholder="Head of Partnerships" />
          <TextField label="Department" value={d.department} onChange={(v) => set({ department: v })} placeholder="Optional" />
        </div>
        <TextField label="Company" value={d.company} onChange={(v) => set({ company: v })} placeholder="Northwind Studio" icon={<Building2 />} />
      </Section>

      <Section title="Contact" description="Each line becomes a clickable link." icon={<Phone />}>
        <TextField
          label="Email address"
          type="email"
          value={d.email}
          onChange={(v) => set({ email: v })}
          placeholder="you@company.com"
          icon={<Mail />}
          error={issueFor("email")}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Phone" type="tel" inputMode="tel" value={d.phone} onChange={(v) => set({ phone: v })} placeholder="+1 (555) 000-0000" icon={<Phone />} />
          <TextField label="Mobile" type="tel" inputMode="tel" value={d.mobile} onChange={(v) => set({ mobile: v })} placeholder="Optional" icon={<Smartphone />} />
        </div>
        <TextField
          label="Website"
          type="url"
          value={d.website}
          onChange={(v) => set({ website: v })}
          placeholder="https://company.com"
          icon={<Globe />}
          error={issueFor("website")}
        />
        <TextField label="Physical address" value={d.address} onChange={(v) => set({ address: v })} placeholder="Street, City, Country" icon={<MapPin />} hint="Links to Google Maps." />
      </Section>

      <Section
        title="Images"
        description="Paste public https:// image URLs (PNG or JPG). Email clients cannot display files from your computer."
        icon={<ImageIcon />}
      >
        <TextField
          label="Profile photo URL"
          type="url"
          value={d.photoUrl}
          onChange={(v) => set({ photoUrl: v })}
          placeholder="https://…/photo.jpg"
          error={issueFor("photoUrl")}
          hint="Square images work best. Leave empty to hide."
        />
        <TextField
          label="Company logo URL"
          type="url"
          value={d.logoUrl}
          onChange={(v) => set({ logoUrl: v })}
          placeholder="https://…/logo.png"
          error={issueFor("logoUrl")}
        />
        <TextField
          label="Logo link"
          type="url"
          value={d.logoLinkUrl}
          onChange={(v) => set({ logoLinkUrl: v })}
          placeholder="Defaults to your website"
        />
      </Section>
    </div>
  );
}
