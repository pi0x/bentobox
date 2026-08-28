import { useEffect, useState } from "react";

export type Appearance = "light" | "dark";

const STORAGE_KEY = "bentobox:appearance";

/**
 * The stored choice, or the OS preference resolved to one of the two modes on
 * first run — after that the toggle is the only thing that moves it.
 */
function readInitial(): Appearance {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === "light" || value === "dark") return value;
  } catch {
    // Private mode / blocked storage: fall through to the OS preference.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Owns the appearance and mirrors it onto `data-theme` on <html>, which is the
 * only thing `app.css` and the `dark:` variants look at. The matching inline
 * script in `index.html` resolves the same value before first paint so a
 * dark-mode reload doesn't flash white.
 */
export function useAppearance() {
  const [appearance, setAppearance] = useState<Appearance>(readInitial);

  useEffect(() => {
    document.documentElement.dataset.theme = appearance;
    try {
      localStorage.setItem(STORAGE_KEY, appearance);
    } catch {
      // Not being able to remember the choice shouldn't break the session.
    }
  }, [appearance]);

  return [appearance, setAppearance] as const;
}

export function AppearanceToggle({
  value,
  onChange,
}: {
  value: Appearance;
  onChange: (value: Appearance) => void;
}) {
  const next: Appearance = value === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      title={`Appearance: ${value} — switch to ${next}`}
      aria-label={`Appearance: ${value}. Switch to ${next}.`}
      onClick={() => onChange(next)}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
    >
      <Icon appearance={value} />
    </button>
  );
}

function Icon({ appearance }: { appearance: Appearance }) {
  // Inline SVG rather than emoji: these inherit `currentColor`, so they stay
  // legible in both themes.
  const props = {
    width: 14,
    height: 14,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  if (appearance === "dark") {
    return (
      <svg {...props}>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
    );
  }

  return (
    <svg {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}
