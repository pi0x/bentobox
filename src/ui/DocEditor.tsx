import { useMemo, useRef } from "react";
import { tokenize } from "rangi";
import { mdc } from "./mdc-grammar";

/**
 * A textarea with syntax highlighting, by the usual trick: a transparent
 * textarea over a `<pre>` holding the same text in color. The two layers must
 * lay out *identically* or the caret drifts off its glyph, so every property
 * that affects wrapping lives in `layerClass` and is shared.
 *
 * The textarea keeps its own scrollbar hidden rather than absent — a visible
 * one would narrow its text box below the `<pre>`'s and skew every wrap.
 */

/** Wrapping, metrics and padding: identical on both layers, or the caret lies. */
const layerClass =
  "absolute inset-0 m-0 overflow-auto p-5 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap";

/** rangi token types, painted with the chrome's own palette. */
const tokenClass: Record<string, string> = {
  // `## Heading`, minus its hashes
  section: "font-semibold text-zinc-900 dark:text-zinc-50",
  // `##`, `---`, `{`, `}`, `=`, `:`
  oper: "text-zinc-400 dark:text-zinc-500",
  // bare attributes — spans, kinds, styles — and `**bold**`
  class: "text-violet-700 dark:text-violet-300",
  // attribute values and quoted YAML
  str: "text-emerald-700 dark:text-emerald-400",
  // frontmatter keys
  var: "text-sky-700 dark:text-sky-300",
  num: "text-amber-700 dark:text-amber-400",
  // component names
  kwd: "text-sky-700 dark:text-sky-300",
  // `> eyebrow`
  cmnt: "text-zinc-400 dark:text-zinc-500",
};

export interface DocEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function DocEditor({ value, onChange, disabled }: DocEditorProps) {
  const highlighted = useRef<HTMLPreElement>(null);
  const tokens = useMemo(() => tokenize(value, { lang: "mdc", languages: { mdc } }), [value]);

  return (
    <div className="relative min-h-0 flex-1">
      <pre
        ref={highlighted}
        aria-hidden
        className={`${layerClass} pointer-events-none text-zinc-600 dark:text-zinc-300`}
      >
        {tokens.map((token, index) => (
          <span key={index} className={token.type ? tokenClass[token.type] : undefined}>
            {token.text}
          </span>
        ))}
        {"\n"}
      </pre>

      <textarea
        spellCheck={false}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          const pre = highlighted.current;
          if (!pre) return;
          pre.scrollTop = event.currentTarget.scrollTop;
          pre.scrollLeft = event.currentTarget.scrollLeft;
        }}
        className={`${layerClass} resize-none bg-transparent text-transparent caret-zinc-900 outline-none selection:bg-sky-400/30 disabled:opacity-50 [scrollbar-width:none] dark:caret-zinc-100 [&::-webkit-scrollbar]:hidden`}
      />
    </div>
  );
}
