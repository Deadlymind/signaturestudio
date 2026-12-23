"use client";
// The fields of this app: lines to write on, as on a form for a parcel.
import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { colourOf } from "@/engine/html";
import "./parts.css";

interface FrameProps {
  label: string;
  hint?: ReactNode;
  /** What is wrong with what stands in it. */
  problem?: string;
  /** Beside the label. */
  aside?: ReactNode;
}

function Frame({ id, label, hint, problem, aside, children }: FrameProps & { id: string; children: ReactNode }) {
  return (
    <div className={`field ${problem ? "field-wrong" : ""}`}>
      <div className="field-head">
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      {children}
      {hint && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {problem && (
        <p className="field-problem" id={`${id}-problem`} translate="no">
          {problem}
        </p>
      )}
    </div>
  );
}

const described = (id: string, hint: unknown, problem: unknown): string | undefined => [hint && `${id}-hint`, problem && `${id}-problem`].filter(Boolean).join(" ") || undefined;

interface TextProps extends FrameProps {
  value: string;
  onChange: (value: string) => void;
  /** Where the checks lead to. */
  path?: string;
  most?: number;
  type?: "text" | "email" | "tel" | "url" | "search";
  /** Addresses run from left to right in every language. */
  ltr?: boolean;
  example?: string;
  complete?: string;
}

export function TextField({ label, hint, problem, aside, value, onChange, path, most, type = "text", ltr, example, complete = "off" }: TextProps) {
  const id = useId();
  return (
    <Frame id={id} label={label} hint={hint} problem={problem} aside={aside}>
      <input
        id={id}
        // The browser's own opinion about addresses is not asked: "pigeon.example" is fine here.
        type={type === "email" || type === "url" ? "text" : type}
        inputMode={type === "text" ? undefined : type}
        data-path={path}
        dir={ltr ? "ltr" : "auto"}
        value={value}
        maxLength={most}
        placeholder={example}
        autoComplete={complete}
        spellCheck={ltr ? false : undefined}
        autoCapitalize={ltr ? "none" : undefined}
        aria-invalid={problem ? true : undefined}
        aria-describedby={described(id, hint, problem)}
        data-user-content=""
        onChange={(event) => onChange(event.target.value)}
      />
    </Frame>
  );
}

export function AreaField({ label, hint, problem, aside, value, onChange, path, most, rows = 5, example, ltr }: TextProps & { rows?: number }) {
  const id = useId();
  return (
    <Frame id={id} label={label} hint={hint} problem={problem} aside={aside}>
      <textarea id={id} rows={rows} data-path={path} dir={ltr ? "ltr" : "auto"} value={value} maxLength={most} placeholder={example} aria-invalid={problem ? true : undefined} aria-describedby={described(id, hint, problem)} data-user-content="" onChange={(event) => onChange(event.target.value)} />
    </Frame>
  );
}

interface SelectProps<T extends string> extends FrameProps {
  value: T;
  options: readonly { value: T; label: string; own?: boolean }[];
  onChange: (value: T) => void;
  path?: string;
}

export function SelectField<T extends string>({ label, hint, problem, aside, value, options, onChange, path }: SelectProps<T>) {
  const id = useId();
  return (
    <Frame id={id} label={label} hint={hint} problem={problem} aside={aside}>
      <select id={id} data-path={path} value={value} aria-describedby={described(id, hint, problem)} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value} translate={option.own ? "no" : undefined}>
            {option.label}
          </option>
        ))}
      </select>
    </Frame>
  );
}

/** A number that can be typed digit by digit: it only counts once it lies within the limits. */
function NumberBox({ id, label, value, limits: [min, max], onChange }: { id?: string; label?: string; value: number; limits: readonly [number, number]; onChange: (value: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const finish = () => {
    const n = Math.round(Number(text));
    if (text?.trim() && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
    setText(null);
  };
  return (
    <input
      id={id}
      type="number"
      aria-label={label}
      min={min}
      max={max}
      value={text ?? value}
      onChange={(event) => {
        const next = event.target.value;
        const n = Number(next);
        setText(next);
        if (next.trim() && Number.isInteger(n) && n >= min && n <= max) onChange(n);
      }}
      onBlur={finish}
      onKeyDown={(event) => {
        if (event.key === "Enter") finish();
      }}
    />
  );
}

interface SliderProps extends Omit<FrameProps, "problem"> {
  value: number;
  limits: readonly [number, number];
  onChange: (value: number) => void;
  path?: string;
}

/** For pixels: a slider with the number beside it. */
export function SliderField({ label, hint, aside, value, limits, onChange, path }: SliderProps) {
  const id = useId();
  return (
    <Frame id={id} label={label} hint={hint} aside={aside}>
      <div className="slider">
        <input id={id} type="range" data-path={path} min={limits[0]} max={limits[1]} value={value} aria-describedby={described(id, hint, "")} onChange={(event) => onChange(Number(event.target.value))} />
        <NumberBox label={label} value={value} limits={limits} onChange={onChange} />
        <span aria-hidden="true">px</span>
      </div>
    </Frame>
  );
}

interface ColourProps extends FrameProps {
  value: string;
  onChange: (value: string) => void;
  path?: string;
}

/** The palette of the system and the code of the colour, which can be typed or pasted in every usual form. */
export function ColourField({ label, hint, problem, aside, value, onChange, path }: ColourProps) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const finish = () => {
    const colour = colourOf(text ?? "") || colourOf(`#${text ?? ""}`);
    if (text !== null && colour) onChange(colour.toUpperCase());
    setText(null);
  };
  return (
    <Frame id={id} label={label} hint={hint} problem={problem} aside={aside}>
      <div className="colour">
        <input type="color" aria-label={label} value={value.toLowerCase()} onChange={(event) => onChange(event.target.value.toUpperCase())} />
        <input
          id={id}
          type="text"
          dir="ltr"
          spellCheck={false}
          autoComplete="off"
          data-path={path}
          data-user-content=""
          value={text ?? value}
          aria-describedby={described(id, hint, problem)}
          onChange={(event) => {
            const next = event.target.value;
            setText(next);
            // Three letters could be the beginning of six, so they have to wait for the end.
            if (/^#?[0-9a-f]{6}$/i.test(next.trim())) onChange(`#${next.trim().replace("#", "").toUpperCase()}`);
          }}
          onBlur={finish}
          onKeyDown={(event) => {
            if (event.key === "Enter") finish();
          }}
        />
      </div>
    </Frame>
  );
}

interface SegmentsProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string; icon?: LucideIcon }[];
  onChange: (value: T) => void;
  /** The label is only heard. */
  quiet?: boolean;
  /** Icons with their words as hints, where there is no room. */
  icons?: boolean;
  path?: string;
}

export function Segments<T extends string>({ label, value, options, onChange, quiet, icons, path }: SegmentsProps<T>) {
  const name = useId();
  return (
    <fieldset className="segments">
      <legend className={quiet ? "visually-hidden" : undefined}>{label}</legend>
      <div>
        {options.map(({ value: own, label: words, icon: Icon }) => (
          <label key={own} title={icons ? words : undefined}>
            <input type="radio" name={name} checked={own === value} data-path={own === value ? path : undefined} aria-label={icons ? words : undefined} onChange={() => onChange(own)} />
            <span>
              {Icon && <Icon size={18} strokeWidth={1.9} aria-hidden="true" />}
              {!icons && <span>{words}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface SwitchProps {
  label: string;
  hint?: ReactNode;
  value: boolean;
  onChange: (value: boolean) => void;
  path?: string;
}

export function Switch({ label, hint, value, onChange, path }: SwitchProps) {
  const id = useId();
  return (
    <div className="switch">
      <label>
        <input type="checkbox" role="switch" data-path={path} checked={value} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.checked)} />
        <span className="switch-track" aria-hidden="true" />
        <span className="switch-words">{label}</span>
      </label>
      {hint && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}

/** A part of the signature that can be there or not. Its fields only show while it is there. */
export function Group({ title, hint, on, onChange, path, children }: { title: string; hint?: ReactNode; on: boolean; onChange: (on: boolean) => void; path?: string; children: ReactNode }) {
  return (
    <section className="group">
      <Switch label={title} hint={hint} value={on} onChange={onChange} path={path} />
      {on && <div className="group-fields">{children}</div>}
    </section>
  );
}
