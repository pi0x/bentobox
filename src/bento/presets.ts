import type { BentoCard, BentoConfig } from "./types";

export const canvasPresets = [
  { id: "og", label: "OG image · 1200×630", width: 1200, height: 630 },
  { id: "wide", label: "Slide · 1600×900", width: 1600, height: 900 },
  { id: "square", label: "Square · 1080×1080", width: 1080, height: 1080 },
  { id: "story", label: "Story · 1080×1350", width: 1080, height: 1350 },
] as const;

export function newId(): string {
  return Math.random().toString(36).slice(2, 9);
}

export function blankCard(): BentoCard {
  return {
    id: newId(),
    colSpan: 1,
    rowSpan: 1,
    kind: "text",
    variant: "surface",
    title: "New card",
    body: "A short supporting line.",
  };
}

const cards = (list: Omit<BentoCard, "id">[]): BentoCard[] =>
  list.map((card) => ({ ...card, id: newId() }));

export const templates: { id: string; label: string; config: BentoConfig }[] = [
  {
    id: "product",
    label: "Product launch",
    config: {
      width: 1200,
      height: 630,
      columns: 4,
      rows: 3,
      gap: 16,
      padding: 32,
      radius: 26,
      cornerShape: "squircle",
      material: "solid",
      themeId: "light",
      accent: "#0071e3",
      cards: cards([
        {
          colSpan: 2,
          rowSpan: 2,
          kind: "feature",
          variant: "contrast",
          icon: "✨",
          eyebrow: "Introducing",
          title: "Bentobox",
          body: "Compose an Apple-style bento grid and export it as a crisp image.",
        },
        { colSpan: 1, rowSpan: 1, kind: "stat", variant: "accent", eyebrow: "Faster", stat: "12", unit: "×", title: "" },
        { colSpan: 1, rowSpan: 2, kind: "text", variant: "surface", icon: "🎛️", title: "Full control", body: "Spans, gaps, radius, theme." },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "outline", icon: "⚡️", title: "Instant render" },
        { colSpan: 2, rowSpan: 1, kind: "text", variant: "gradient", title: "No headless browser", body: "Rendered by Takumi in WebAssembly." },
        { colSpan: 2, rowSpan: 1, kind: "stat", variant: "surface", eyebrow: "Export", stat: "PNG", unit: "· SVG", title: "" },
      ]),
    },
  },
  {
    id: "metrics",
    label: "Metrics board",
    config: {
      width: 1200,
      height: 630,
      columns: 4,
      rows: 2,
      gap: 18,
      padding: 36,
      radius: 20,
      cornerShape: "squircle",
      material: "glass",
      themeId: "dark",
      accent: "#2997ff",
      cards: cards([
        { colSpan: 2, rowSpan: 1, kind: "stat", variant: "accent", eyebrow: "Monthly revenue", stat: "$48.2", unit: "k", title: "" },
        { colSpan: 1, rowSpan: 1, kind: "stat", variant: "surface", eyebrow: "Active users", stat: "12.4", unit: "k", title: "" },
        { colSpan: 1, rowSpan: 2, kind: "text", variant: "gradient", icon: "📈", title: "Up and to the right", body: "Every metric beat its target this quarter." },
        { colSpan: 1, rowSpan: 1, kind: "stat", variant: "surface", eyebrow: "Churn", stat: "1.2", unit: "%", title: "" },
        { colSpan: 2, rowSpan: 1, kind: "stat", variant: "outline", eyebrow: "Uptime", stat: "99.98", unit: "%", title: "" },
      ]),
    },
  },
  {
    id: "features",
    label: "Feature wall",
    config: {
      width: 1080,
      height: 1080,
      columns: 3,
      rows: 4,
      gap: 20,
      padding: 40,
      radius: 26,
      cornerShape: "squircle",
      material: "glass",
      themeId: "warm",
      accent: "#e8703a",
      cards: cards([
        { colSpan: 3, rowSpan: 1, kind: "feature", variant: "contrast", eyebrow: "What's new", title: "Everything in one box", body: "Six ideas, one composition." },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "surface", icon: "🍱", title: "Bento layout" },
        { colSpan: 2, rowSpan: 1, kind: "text", variant: "accent", icon: "🎨", title: "Themed palettes", body: "Light, dark, warm, mono." },
        { colSpan: 2, rowSpan: 2, kind: "feature", variant: "gradient", icon: "🧩", title: "Drag-free spans", body: "Resize any card by its column and row span." },
        { colSpan: 1, rowSpan: 1, kind: "stat", variant: "surface", eyebrow: "Presets", stat: "4", title: "" },
        { colSpan: 1, rowSpan: 1, kind: "text", variant: "outline", icon: "⬇️", title: "Export" },
      ]),
    },
  },
];

export const defaultConfig: BentoConfig = templates[0].config;
