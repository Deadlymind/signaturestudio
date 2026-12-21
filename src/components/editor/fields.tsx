"use client";

import { useId, useState } from "react";
import { useLocale } from "@/use-locale";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: React.ReactNode;
  type?: string;
  icon?: React.ReactNode;
  error?: string;
  multiline?: boolean;
  rows?: number;
  className?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  type = "text",
  icon,
  error,
  multiline,
  rows = 4,
  className,
  inputMode,
  autoComplete,
}: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      {multiline ? (
        <Textarea
          id={id}
          value={value}
          dir="auto"
          rows={rows}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? hintId : undefined}
          className="resize-y text-sm"
        />
      ) : (
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-muted-foreground [&_svg]:size-3.5">
              {icon}
            </span>
          )}
          <Input
            id={id}
            type={type}
            value={value}
            inputMode={inputMode}
            dir={type === "url" || type === "email" || type === "tel" ? "ltr" : "auto"}
            autoComplete={autoComplete ?? "off"}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={hint || error ? hintId : undefined}
            className={cn("h-9", icon && "pl-8")}
          />
        </div>
      )}
      {(error || hint) && (
        <p id={hintId} className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}>
          {error ? <span translate="no">{error}</span> : hint}
        </p>
      )}
    </div>
  );
}

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export function SliderField({ label, value, min, max, step = 1, unit = "px", onChange }: SliderFieldProps) {
  const id = useId();
  const lang = useLocale();
  return (
    <div className="grid gap-2.5">
      <div className="flex items-center justify-between">
        <Label id={id} className="text-xs font-medium text-muted-foreground">
          {label}
        </Label>
        <span dir="ltr" className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-foreground">
          {value.toLocaleString(lang)}
          {unit}
        </span>
      </div>
      <Slider
        dir="ltr"
        aria-labelledby={id}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(v)}
      />
    </div>
  );
}

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  presets?: string[];
}

export function ColorField({ label, value, onChange, presets }: ColorFieldProps) {
  const id = useId();
  // Local text state so a half-typed hex does not get rejected mid-typing.
  const [draft, setDraft] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setDraft(value);
  }
  const commit = (v: string) => {
    const hex = v.startsWith("#") ? v : `#${v}`;
    if (/^#[0-9a-fA-F]{6}$/.test(hex)) onChange(hex.toUpperCase());
  };
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <label
          className="relative size-9 shrink-0 cursor-pointer overflow-hidden rounded-lg border shadow-xs"
          style={{ backgroundColor: value }}
        >
          <span className="sr-only">{`Pick ${label}`}</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
        <Input
          id={id}
          value={draft}
          dir="ltr"
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            setDraft(e.target.value);
            commit(e.target.value);
          }}
          onBlur={() => setDraft(value)}
          className="h-9 font-mono text-xs uppercase"
        />
      </div>
      {presets && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${label} presets`}>
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-label={`Use ${p}`}
              aria-pressed={p.toLowerCase() === value.toLowerCase()}
              className={cn(
                "size-6 rounded-full border border-black/10 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                p.toLowerCase() === value.toLowerCase() && "ring-2 ring-ring ring-offset-2 ring-offset-background",
              )}
              style={{ backgroundColor: p }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface SegmentedFieldProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: React.ReactNode; title?: string }[];
  onChange: (value: T) => void;
}

export function SegmentedField<T extends string>({ label, value, options, onChange }: SegmentedFieldProps<T>) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <Label id={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        spacing={0}
        aria-labelledby={id}
        value={value}
        onValueChange={(v) => v && onChange(v as T)}
        className="w-full items-stretch"
      >
        {options.map((o) => (
          <ToggleGroupItem key={o.value} value={o.value} title={o.title} aria-label={typeof o.label === "string" ? undefined : o.title} className="h-auto min-h-7 min-w-0 flex-1 py-1 text-xs whitespace-normal [overflow-wrap:anywhere]">
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

interface SectionProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  enabled?: boolean;
  onEnabledChange?: (value: boolean) => void;
  children?: React.ReactNode;
}

/** A settings group. With `onEnabledChange` it becomes a toggleable feature card. */
export function Section({ title, description, icon, enabled, onEnabledChange, children }: SectionProps) {
  const id = useId();
  const toggleable = onEnabledChange !== undefined;
  const open = !toggleable || enabled;
  return (
    <section className="rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex items-start gap-3">
        {icon && (
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary [&_svg]:size-4">
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 id={id} className="text-sm font-semibold leading-tight">
            {title}
          </h3>
          {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
        </div>
        {toggleable && <Switch aria-labelledby={id} checked={enabled} onCheckedChange={onEnabledChange} />}
      </div>
      {open && children && <div className="mt-4 grid gap-4">{children}</div>}
    </section>
  );
}
