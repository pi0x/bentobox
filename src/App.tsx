import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppearanceToggle, useAppearance } from "./ui/AppearanceToggle";
import { ExportButton } from "./ui/ExportButton";
import { Preview } from "./ui/Preview";
import { Sidebar, type SidebarTab } from "./ui/Sidebar";
import { blankCard, defaultConfig, newId, templates } from "./bento/presets";
import { boardFromHash, boardToHash } from "./bento/share";
import {
  copyBentoToClipboard,
  downloadBlob,
  exportBento,
  type ExportFormat,
} from "./bento/render";
import type { BentoCard, BentoConfig } from "./bento/types";

export function App() {
  const [config, setConfig] = useState<BentoConfig>(
    () => boardFromHash(window.location.hash, defaultConfig) ?? defaultConfig,
  );
  const [selectedId, setSelectedId] = useState<string | null>(() => config.cards[0]?.id ?? null);
  const [templateId, setTemplateId] = useState(templates[0].id);
  const [tab, setTab] = useState<SidebarTab>("cards");
  const [busy, setBusy] = useState<ExportFormat | "copy" | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appearance, setAppearance] = useAppearance();

  /** The last hash this app wrote, so it can tell its own echo from a real one. */
  const written = useRef<string | null>(null);

  /**
   * The board lives in the URL fragment, so a reload keeps it and a copied link
   * carries it to someone else.
   *
   * `location.replace` rather than assigning `location.hash`: a fragment-only
   * replace stays on the page and leaves the history stack alone, while an
   * assignment would push an entry per edit and turn Back into an undo stack
   * nobody asked for. Debounced because every keystroke in the Markdown tab is
   * a new board, and a browser will start throttling a page that navigates on
   * each one.
   */
  useEffect(() => {
    const timer = setTimeout(() => {
      const hash = boardToHash(config);
      if (hash === window.location.hash) return;
      const { pathname, search } = window.location;
      written.current = hash;
      window.location.replace(hash || `${pathname}${search}`);
    }, 300);
    return () => clearTimeout(timer);
  }, [config]);

  /**
   * A board pasted into the address bar, or arrived at with Back. The replace
   * above fires this too, so anything this app just wrote is skipped — decoding
   * it would mint new card ids and drop the selection mid-edit.
   */
  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === written.current) return;
      const board = boardFromHash(window.location.hash, config);
      if (!board) return;
      setConfig(board);
      setSelectedId(board.cards[0]?.id ?? null);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [config]);

  const selected = useMemo(
    () => config.cards.find((card) => card.id === selectedId) ?? null,
    [config.cards, selectedId],
  );

  /** Picking a card on the board jumps the sidebar to its editor. */
  const selectCard = useCallback((id: string) => {
    setSelectedId(id);
    setTab("cards");
  }, []);

  const patchConfig = useCallback((patch: Partial<BentoConfig>) => {
    setConfig((current) => {
      const next = { ...current, ...patch };
      // A card can never span more tracks than the grid has.
      next.cards = next.cards.map((card) => ({
        ...card,
        colSpan: Math.min(card.colSpan, next.columns),
        rowSpan: Math.min(card.rowSpan, next.rows),
      }));
      return next;
    });
  }, []);

  const patchCard = useCallback((id: string, patch: Partial<BentoCard>) => {
    setConfig((current) => ({
      ...current,
      cards: current.cards.map((card) => (card.id === id ? { ...card, ...patch } : card)),
    }));
  }, []);

  const addCard = useCallback(() => {
    const card = blankCard();
    setConfig((current) => ({ ...current, cards: [...current.cards, card] }));
    setSelectedId(card.id);
    setTab("cards");
  }, []);

  const duplicateCard = useCallback((id: string) => {
    setConfig((current) => {
      const index = current.cards.findIndex((card) => card.id === id);
      if (index < 0) return current;
      const copy = { ...current.cards[index], id: newId() };
      const cards = [...current.cards];
      cards.splice(index + 1, 0, copy);
      return { ...current, cards };
    });
  }, []);

  const removeCard = useCallback((id: string) => {
    setConfig((current) => ({
      ...current,
      cards: current.cards.filter((card) => card.id !== id),
    }));
    setSelectedId((current) => (current === id ? null : current));
  }, []);

  const moveCard = useCallback((id: string, direction: -1 | 1) => {
    setConfig((current) => {
      const index = current.cards.findIndex((card) => card.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.cards.length) return current;
      const cards = [...current.cards];
      [cards[index], cards[target]] = [cards[target], cards[index]];
      return { ...current, cards };
    });
  }, []);

  const run = useCallback(async (job: ExportFormat | "copy", task: () => Promise<void>) => {
    setBusy(job);
    setError(null);
    try {
      await task();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(null);
    }
  }, []);

  const applyTemplate = useCallback((id: string) => {
    const template = templates.find((entry) => entry.id === id);
    if (!template) return;
    setTemplateId(template.id);
    setConfig(template.config);
    setSelectedId(template.config.cards[0]?.id ?? null);
  }, []);

  const handleExport = useCallback(
    (format: ExportFormat) =>
      run(format, async () => downloadBlob(await exportBento(config, format))),
    [config, run],
  );

  const handleCopy = useCallback(
    () =>
      run("copy", async () => {
        await copyBentoToClipboard(config);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }),
    [config, run],
  );

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="flex items-center gap-4 border-b border-zinc-200 bg-white px-5 py-3 dark:border-zinc-800 dark:bg-zinc-900">
        <a href="/" className="flex shrink-0 select-none items-center gap-2">
          <span className="text-lg leading-none">🍱</span>
          <h1 className="text-sm leading-none font-semibold text-zinc-900 dark:text-zinc-50">
            Bentobox
          </h1>
        </a>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {error ? (
            <span className="max-w-72 truncate text-xs text-red-600 dark:text-red-400">{error}</span>
          ) : null}

          <a
            href="https://github.com/pi0x/bentobox"
            target="_blank"
            rel="noreferrer"
            title="Source on GitHub"
            aria-label="Source on GitHub"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <GitHubIcon />
          </a>

          <AppearanceToggle value={appearance} onChange={setAppearance} />

          <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />

          <ExportButton
            busy={busy}
            copied={copied}
            onCopy={handleCopy}
            onExport={handleExport}
          />
        </div>
      </header>

      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <Preview config={config} selectedId={selectedId} onSelect={selectCard} />
        <Sidebar
          config={config}
          templateId={templateId}
          tab={tab}
          onTemplate={applyTemplate}
          onTab={setTab}
          selected={selected}
          onConfig={patchConfig}
          onCard={patchCard}
          onSelect={setSelectedId}
          onAdd={addCard}
          onDuplicate={duplicateCard}
          onRemove={removeCard}
          onMove={moveCard}
          onBoard={setConfig}
        />
      </div>
    </div>
  );
}

/** The GitHub mark, inline so it inherits `currentColor` in both themes. */
function GitHubIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.4 7.4 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}
