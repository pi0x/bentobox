import { Fragment, useEffect, useMemo, useState } from "react";
import { DocEditor } from "./DocEditor";
import { IconPicker } from "./IconPicker";
import { fromMarkdown, initMarkdown, toMarkdown } from "../bento/markdown";
import { canvasPresets, templates } from "../bento/presets";
import { accentPresets, themeList, themes } from "../bento/themes";
import { APPLE_RADII, LIMITS } from "../bento/types";
import type { BentoCard, BentoConfig, CardKind, CardVariant, ThemeId } from "../bento/types";
import { Field, FieldGroup, NumberField, SegmentedControl, inputClass } from "./Field";
import { SidebarResizer, useSidebarWidth } from "./SidebarResizer";

/** Apple's name for a radius on the scale; anything off it is the slider's. */
function radiusName(radius: number): string {
  return APPLE_RADII.find((step) => step.value === radius)?.name ?? "Custom";
}

const variants: { value: CardVariant; label: string }[] = [
  { value: "surface", label: "Surface" },
  { value: "accent", label: "Accent" },
  { value: "contrast", label: "Contrast" },
  { value: "outline", label: "Outline" },
  { value: "gradient", label: "Gradient" },
];

const kinds: { value: CardKind; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "stat", label: "Stat" },
  { value: "feature", label: "Feature" },
];

export type SidebarTab = "cards" | "style" | "markdown";

const tabs: { id: SidebarTab; label: string }[] = [
  { id: "cards", label: "Cards" },
  { id: "style", label: "Style" },
  { id: "markdown", label: "Markdown" },
];

export interface SidebarProps {
  config: BentoConfig;
  templateId: string;
  tab: SidebarTab;
  selected: BentoCard | null;
  onTemplate: (id: string) => void;
  onTab: (tab: SidebarTab) => void;
  onConfig: (patch: Partial<BentoConfig>) => void;
  onCard: (id: string, patch: Partial<BentoCard>) => void;
  onSelect: (id: string | null) => void;
  onAdd: () => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onBoard: (config: BentoConfig) => void;
}

export function Sidebar({
  config,
  templateId,
  tab,
  selected,
  onTemplate,
  onTab,
  onConfig,
  onCard,
  onSelect,
  onAdd,
  onDuplicate,
  onRemove,
  onMove,
  onBoard,
}: SidebarProps) {
  const [width, setWidth] = useSidebarWidth();

  return (
    <aside
      style={{ width }}
      className="relative flex shrink-0 flex-col border-l border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <SidebarResizer width={width} onResize={setWidth} />

      <nav className="flex shrink-0 gap-1 border-b border-zinc-200 px-3 pt-3 dark:border-zinc-800">
        {tabs.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => onTab(entry.id)}
            className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition ${
              tab === entry.id
                ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-50"
                : "border-transparent text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-300"
            }`}
          >
            {entry.label}
            {entry.id === "cards" ? (
              <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                {config.cards.length}
              </span>
            ) : null}
          </button>
        ))}
      </nav>

      <div
        className={`flex min-h-0 flex-1 flex-col ${
          tab === "markdown" ? "" : "gap-6 overflow-y-auto p-5"
        }`}
      >
        {tab === "cards" ? (
          <CardsTab
            config={config}
            selected={selected}
            onCard={onCard}
            onSelect={onSelect}
            onAdd={onAdd}
            onDuplicate={onDuplicate}
            onRemove={onRemove}
            onMove={onMove}
          />
        ) : null}

        {tab === "style" ? (
          <StyleTab
            config={config}
            templateId={templateId}
            onTemplate={onTemplate}
            onConfig={onConfig}
          />
        ) : null}

        {tab === "markdown" ? <MarkdownTab config={config} onBoard={onBoard} /> : null}
      </div>
    </aside>
  );
}

/** Template, canvas and grid up top; palette and card shape below. */
function StyleTab({
  config,
  templateId,
  onTemplate,
  onConfig,
}: Pick<SidebarProps, "config" | "templateId" | "onTemplate" | "onConfig">) {
  return (
    <>
      <Section
        title="Template"
        action={
          <button
            type="button"
            onClick={() => onTemplate(templateId)}
            className="text-xs font-medium text-zinc-400 hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-zinc-100"
          >
            Reset
          </button>
        }
      >
        <select
          className={inputClass}
          value={templateId}
          onChange={(event) => onTemplate(event.target.value)}
        >
          {templates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.label}
            </option>
          ))}
        </select>
      </Section>

      <Section title="Canvas">
        <Field label="Size">
          <select
            className={inputClass}
            value={`${config.width}x${config.height}`}
            onChange={(event) => {
              const [width, height] = event.target.value.split("x").map(Number);
              onConfig({ width, height });
            }}
          >
            {canvasPresets.map((preset) => (
              <option key={preset.id} value={`${preset.width}x${preset.height}`}>
                {preset.label}
              </option>
            ))}
          </select>
        </Field>
      </Section>

      <Section title="Grid">
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Columns"
            value={config.columns}
            {...LIMITS.columns}
            onChange={(columns) => onConfig({ columns })}
          />
          <NumberField
            label="Rows"
            value={config.rows}
            {...LIMITS.rows}
            onChange={(rows) => onConfig({ rows })}
          />
        </div>
        <NumberField label="Gap" value={config.gap} {...LIMITS.gap} onChange={(gap) => onConfig({ gap })} />
        <NumberField
          label="Padding"
          value={config.padding}
          {...LIMITS.padding}
          onChange={(padding) => onConfig({ padding })}
        />
      </Section>

      <Section
        title="Theme"
        action={
          <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500">
            {themes[config.themeId].label}
          </span>
        }
      >
        <ThemePicker themeId={config.themeId} onConfig={onConfig} />
        <AccentPicker accent={config.accent} onConfig={onConfig} />
      </Section>

      <Section title="Card shape">
        <Field label={`Radius · ${radiusName(config.radius)} ${config.radius}`}>
          <SegmentedControl
            value={config.radius}
            options={APPLE_RADII.map((step) => ({ value: step.value, label: step.label }))}
            onChange={(radius) => onConfig({ radius })}
          />
        </Field>
        <NumberField
          label="Custom"
          value={config.radius}
          {...LIMITS.radius}
          onChange={(radius) => onConfig({ radius })}
        />
        <Field label="Corners">
          <SegmentedControl
            value={config.cornerShape}
            options={[
              { value: "round", label: "Round" },
              { value: "squircle", label: "Squircle" },
            ]}
            onChange={(cornerShape) => onConfig({ cornerShape })}
          />
        </Field>
        <Field label="Material">
          <SegmentedControl
            value={config.material}
            options={[
              { value: "glass", label: "Liquid glass" },
              { value: "solid", label: "Solid" },
            ]}
            onChange={(material) => onConfig({ material })}
          />
        </Field>
        {config.material === "glass" ? (
          <p className="text-[11px] leading-snug text-zinc-400 dark:text-zinc-500">
            Every card refracts the theme's wallpaper. The variants become tints under
            the glass rather than fills on top of it.
          </p>
        ) : null}
      </Section>
    </>
  );
}

/** Geometry the theme and accent rows share, so the two read as one control. */
const box = "h-6 rounded-md border border-black/10 dark:border-white/15";
const ring = "outline-2 outline-offset-2 outline-zinc-900 dark:outline-zinc-100";

/**
 * Every theme on one row, each box a miniature of the board it makes: its canvas
 * behind three bars of the colours the cards are actually built from. The names
 * do not fit at this size and would not separate `Geist` from `Light` anyway —
 * the header names whichever one is selected, and each box has its own tooltip.
 */
function ThemePicker({
  themeId,
  onConfig,
}: {
  themeId: ThemeId;
  onConfig: SidebarProps["onConfig"];
}) {
  return (
    <div className="grid grid-cols-6 gap-1">
      {themeList.map((theme) => (
        <button
          key={theme.id}
          type="button"
          title={theme.label}
          aria-label={`${theme.label} theme`}
          aria-pressed={themeId === theme.id}
          onClick={() => onConfig({ themeId: theme.id, accent: theme.accent })}
          style={{ background: theme.canvas }}
          className={`flex items-stretch gap-px p-1 ${box} ${themeId === theme.id ? ring : ""}`}
        >
          {[theme.surface, theme.accent, theme.contrast].map((colour, i) => (
            <span
              // Two themes can put the same colour in two of these slots.
              key={i}
              className="flex-1 rounded-[1px]"
              style={{ background: colour }}
            />
          ))}
        </button>
      ))}
    </div>
  );
}

/** The Geist accents, plus a ninth box on the same row for anything else. */
function AccentPicker({
  accent,
  onConfig,
}: {
  accent: string;
  onConfig: SidebarProps["onConfig"];
}) {
  const value = accent.toLowerCase();
  const custom = !accentPresets.some((preset) => preset.value === value);

  return (
    <FieldGroup label="Accent">
      <div className="grid grid-cols-9 gap-1">
        {accentPresets.map((preset) => (
          <button
            key={preset.name}
            type="button"
            title={preset.name}
            aria-label={`${preset.name} accent`}
            onClick={() => onConfig({ accent: preset.value })}
            style={{ background: preset.value }}
            className={`${box} ${value === preset.value ? ring : ""}`}
          />
        ))}

        {/* The one place a forwarding `<label>` is what we want: the input is
            transparent rather than hidden, so it keeps its focus ring and the
            OS picker still opens over the box instead of off in a corner. */}
        <label
          title="Custom"
          style={{ background: custom ? value : accentWheel }}
          className={`relative cursor-pointer ${box} ${custom ? ring : ""}`}
        >
          <input
            type="color"
            value={value}
            aria-label="Custom accent"
            onChange={(event) => onConfig({ accent: event.target.value })}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      </div>
    </FieldGroup>
  );
}

/** What the ninth box shows while the accent is still one of the eight. */
const accentWheel = `conic-gradient(from 90deg, ${[
  ...accentPresets.filter((preset) => preset.name !== "Gray"),
  accentPresets[0],
]
  .map((preset) => preset.value)
  .join(", ")})`;

function CardsTab({
  config,
  selected,
  onCard,
  onSelect,
  onAdd,
  onDuplicate,
  onRemove,
  onMove,
}: Pick<
  SidebarProps,
  "config" | "selected" | "onCard" | "onSelect" | "onAdd" | "onDuplicate" | "onRemove" | "onMove"
>) {
  return (
    <>
      <Section
        title="Cards"
        action={
          <button
            type="button"
            onClick={onAdd}
            className="rounded-md bg-zinc-900 px-2 py-1 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            Add
          </button>
        }
      >
        <div className="flex flex-col gap-1">
          {config.cards.map((card, index) => (
            <div
              key={card.id}
              onClick={() => onSelect(card.id)}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm ${
                selected?.id === card.id
                  ? "border-zinc-900 bg-zinc-50 dark:border-zinc-100 dark:bg-zinc-800"
                  : "border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800"
              }`}
            >
              <span className="w-10 shrink-0 text-[11px] text-zinc-400 dark:text-zinc-500">
                {card.colSpan}×{card.rowSpan}
              </span>
              <span className="flex-1 truncate">{card.title || card.stat || "Untitled"}</span>
              <IconButton label="Move up" onClick={() => onMove(card.id, -1)} disabled={index === 0}>
                ↑
              </IconButton>
              <IconButton
                label="Move down"
                onClick={() => onMove(card.id, 1)}
                disabled={index === config.cards.length - 1}
              >
                ↓
              </IconButton>
              <IconButton label="Duplicate" onClick={() => onDuplicate(card.id)}>
                ⧉
              </IconButton>
              <IconButton label="Delete" onClick={() => onRemove(card.id)}>
                ✕
              </IconButton>
            </div>
          ))}
        </div>
      </Section>

      {selected ? (
        <Section title="Selected card">
          <Field label="Kind">
            <SegmentedControl
              value={selected.kind}
              options={kinds}
              onChange={(kind) => onCard(selected.id, { kind })}
            />
          </Field>

          <Field label="Style">
            <select
              className={inputClass}
              value={selected.variant}
              onChange={(event) =>
                onCard(selected.id, { variant: event.target.value as CardVariant })
              }
            >
              {variants.map((variant) => (
                <option key={variant.value} value={variant.value}>
                  {variant.label}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Cols"
              value={selected.colSpan}
              min={1}
              max={config.columns}
              onChange={(colSpan) => onCard(selected.id, { colSpan })}
            />
            <NumberField
              label="Rows"
              value={selected.rowSpan}
              min={1}
              max={config.rows}
              onChange={(rowSpan) => onCard(selected.id, { rowSpan })}
            />
          </div>

          <Field label="Icon">
            <IconPicker
              value={selected.icon}
              onChange={(icon) => onCard(selected.id, { icon })}
            />
          </Field>

          <Field label="Eyebrow">
            <input
              className={inputClass}
              value={selected.eyebrow ?? ""}
              onChange={(event) => onCard(selected.id, { eyebrow: event.target.value })}
            />
          </Field>

          {selected.kind === "stat" ? (
            <div className="grid grid-cols-[1fr_80px] gap-3">
              <Field label="Stat">
                <input
                  className={inputClass}
                  value={selected.stat ?? ""}
                  onChange={(event) => onCard(selected.id, { stat: event.target.value })}
                />
              </Field>
              <Field label="Unit">
                <input
                  className={inputClass}
                  value={selected.unit ?? ""}
                  onChange={(event) => onCard(selected.id, { unit: event.target.value })}
                />
              </Field>
            </div>
          ) : null}

          <Field label="Title">
            <input
              className={inputClass}
              value={selected.title}
              onChange={(event) => onCard(selected.id, { title: event.target.value })}
            />
          </Field>

          <Field label="Body">
            <textarea
              className={`${inputClass} h-20 resize-none`}
              value={selected.body ?? ""}
              onChange={(event) => onCard(selected.id, { body: event.target.value })}
            />
          </Field>
        </Section>
      ) : (
        <p className="text-sm text-zinc-400 dark:text-zinc-500">Select a card in the preview to edit it.</p>
      )}
    </>
  );
}

/** Left column is what you type, right is what the board does with it. */
const cheatsheet: [syntax: string, meaning: string][] = [
  ["--- … ---", "the board: canvas, grid, gap, padding, radius, corners, theme, accent"],
  ["## Title {2x2}", "a card, spanning 2 columns × 2 rows"],
  ["## ✨ Title", "a leading emoji is the icon"],
  ['{icon="mdi:rocket"}', "any Iconify icon, which has no glyph to lead with"],
  ["{stat} {feature}", "kind — text if left out"],
  ["{accent} {outline}", "style — surface, accent, contrast, outline, gradient"],
  ["> Eyebrow", "the small uppercase line"],
  ["A paragraph", "the body copy"],
  ["## **12** × {stat}", "a stat card: bold is the number, the rest its unit"],
  ["### Title", "titles a stat card, whose heading is spoken for"],
];

/**
 * The board as a Markdown document, live in both directions.
 *
 * Every keystroke re-parses into a board, which re-serializes into a document
 * that is usually *not* byte-identical to what is being typed. So the draft is
 * only replaced when it stops describing the board at all — that is a change
 * from another tab, and worth losing the caret over.
 */
function MarkdownTab({ config, onBoard }: Pick<SidebarProps, "config" | "onBoard">) {
  const doc = useMemo(() => toMarkdown(config), [config]);
  const [draft, setDraft] = useState(doc);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    initMarkdown().then(
      () => live && setReady(true),
      (cause: unknown) => live && setError(String(cause)),
    );
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return setDraft(doc);
    setDraft((current) => (describes(current, config, doc) ? current : doc));
  }, [doc, config, ready]);

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      {/* Collapsed, so the cheatsheet costs one line of the editor's height. */}
      <details className="shrink-0 border-b border-zinc-200 dark:border-zinc-800">
        <summary className="cursor-pointer px-5 py-1.5 text-[11px] font-semibold tracking-wide text-zinc-400 uppercase select-none dark:text-zinc-500">
          Syntax
        </summary>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 px-5 pb-3 text-[11px] leading-relaxed">
          {cheatsheet.map(([syntax, meaning]) => (
            <Fragment key={syntax}>
              <dt className="font-mono whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                {syntax}
              </dt>
              <dd className="text-zinc-400 dark:text-zinc-500">{meaning}</dd>
            </Fragment>
          ))}
        </dl>
      </details>

      <DocEditor
        value={draft}
        disabled={!ready}
        onChange={(text) => {
          setDraft(text);
          try {
            onBoard(fromMarkdown(text, config));
            setError(null);
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause));
          }
        }}
      />

      {error ? (
        <p className="shrink-0 border-t border-red-200 bg-red-50 px-5 py-2 text-xs text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
          {error}
        </p>
      ) : null}

    </section>
  );
}

/** Does this draft still describe the board, however it is formatted? */
function describes(draft: string, base: BentoConfig, doc: string): boolean {
  try {
    return toMarkdown(fromMarkdown(draft, base)) === doc;
  } catch {
    return false;
  }
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <header className="flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-wide text-zinc-900 uppercase dark:text-zinc-100">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className="rounded px-1 text-xs text-zinc-400 hover:text-zinc-900 disabled:opacity-30 dark:text-zinc-500 dark:hover:text-zinc-100"
    >
      {children}
    </button>
  );
}
