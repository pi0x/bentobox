import { useEffect, useState } from "react";
import { iconUrl, isIconifyIcon, searchIcons } from "../bento/icons";
import { ICON_CHOICES } from "../bento/types";
import { inputClass } from "./Field";

/**
 * The card's icon: an emoji from the verified set, or any of the ~200k icons
 * Iconify hosts, found by searching its API.
 *
 * An empty query shows the emoji, because those are the ones that need no
 * network and always rasterize. Typing switches to Iconify; a pasted
 * `mdi:rocket` is offered as itself, ahead of whatever the search makes of it.
 */

/** How long typing has to settle before a search is worth a request. */
const SEARCH_DEBOUNCE_MS = 250;

type SearchState = "idle" | "loading" | "error";

function useIconSearch(query: string) {
  const [icons, setIcons] = useState<string[]>([]);
  const [state, setState] = useState<SearchState>("idle");

  useEffect(() => {
    if (!query) {
      setIcons([]);
      setState("idle");
      return;
    }

    const controller = new AbortController();
    setState("loading");

    const timer = setTimeout(async () => {
      try {
        setIcons(await searchIcons(query, controller.signal));
        setState("idle");
      } catch {
        // An abort is this effect tearing itself down, not a failure.
        if (!controller.signal.aborted) setState("error");
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  return { icons, state };
}

export function IconPicker({
  value,
  onChange,
}: {
  value?: string;
  onChange: (icon: string | undefined) => void;
}) {
  const [query, setQuery] = useState("");
  const typed = query.trim();
  const { icons, state } = useIconSearch(typed);

  // A complete name is an answer, not a search term — put it first either way.
  const exact = isIconifyIcon(typed) ? typed : null;
  const results = exact ? [exact, ...icons.filter((icon) => icon !== exact)] : icons;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-base dark:border-zinc-700">
          {value ? <IconGlyph icon={value} /> : null}
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          {value ?? "none"}
        </span>
        {value ? (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="shrink-0 text-[11px] font-medium text-zinc-400 hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-zinc-100"
          >
            Clear
          </button>
        ) : null}
      </div>

      <input
        type="search"
        className={inputClass}
        placeholder="Search Iconify — rocket, mdi:home…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      {typed ? (
        results.length ? (
          <div className="grid max-h-44 grid-cols-8 gap-1 overflow-y-auto">
            {results.map((icon) => (
              <IconChoice
                key={icon}
                title={icon}
                active={value === icon}
                onClick={() => onChange(icon)}
              >
                <IconGlyph icon={icon} />
              </IconChoice>
            ))}
          </div>
        ) : (
          <Status>
            {state === "loading"
              ? "Searching…"
              : state === "error"
                ? "Iconify is unreachable."
                : `Nothing named “${typed}”.`}
          </Status>
        )
      ) : (
        <div className="grid grid-cols-8 gap-1">
          {ICON_CHOICES.map((icon) => (
            <IconChoice key={icon} title={icon} active={value === icon} onClick={() => onChange(icon)}>
              {icon}
            </IconChoice>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * An icon at chrome scale. The emoji is its own glyph; an Iconify SVG is used
 * as a mask over `currentColor`, so it follows the sidebar into dark mode
 * without a second request. (A multicolour set reads monochrome here — on the
 * board it keeps its own colours.)
 */
function IconGlyph({ icon }: { icon: string }) {
  if (!isIconifyIcon(icon)) return <>{icon}</>;

  const mask = `url("${iconUrl(icon)}") center / contain no-repeat`;
  return <span aria-hidden className="block h-5 w-5 bg-current" style={{ mask, WebkitMask: mask }} />;
}

function IconChoice({
  active,
  title,
  onClick,
  children,
}: {
  active: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-8 w-full items-center justify-center rounded-lg border text-base ${
        active
          ? "border-zinc-900 bg-zinc-50 dark:border-zinc-100 dark:bg-zinc-800"
          : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
      }`}
    >
      {children}
    </button>
  );
}

function Status({ children }: { children: React.ReactNode }) {
  return <p className="py-1 text-[11px] text-zinc-400 dark:text-zinc-500">{children}</p>;
}
