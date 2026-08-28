import { useEffect, useRef, useState } from "react";
import type { ExportFormat } from "../bento/render";

const formats: { id: ExportFormat; label: string; hint: string }[] = [
  { id: "png", label: "Download PNG", hint: "2× raster" },
  { id: "webp", label: "Download WebP", hint: "2× smaller" },
  { id: "svg", label: "Download SVG", hint: "vector" },
];

/**
 * Split button: copying to the clipboard is the default action, the chevron
 * opens the download formats. Keeps the header to two controls' worth of width
 * no matter how many formats `render.tsx` grows.
 */
export function ExportButton({
  busy,
  copied,
  onCopy,
  onExport,
}: {
  busy: ExportFormat | "copy" | null;
  copied: boolean;
  onCopy: () => void;
  onExport: (format: ExportFormat) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const disabled = busy !== null;
  const label = busy === "copy" ? "Copying…" : copied ? "Copied ✓" : "Copy image";
  // A download started from the menu shows its progress on the primary button,
  // which is the only part still visible once the menu closes.
  const rendering = busy !== null && busy !== "copy";

  return (
    <div ref={root} className="relative flex shrink-0">
      <button
        type="button"
        disabled={disabled}
        onClick={onCopy}
        className="rounded-l-lg border border-zinc-900 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {rendering ? `Rendering ${busy.toUpperCase()}…` : label}
      </button>

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Other export formats"
        onClick={() => setOpen((value) => !value)}
        className="-ml-px flex items-center rounded-r-lg border border-zinc-900 bg-zinc-900 px-1.5 py-1.5 text-white disabled:opacity-50 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className={open ? "rotate-180" : undefined}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-20 mt-1.5 w-60 overflow-hidden rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
          {formats.map((format) => (
            <button
              key={format.id}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onExport(format.id);
              }}
              className="flex w-full items-baseline justify-between gap-3 whitespace-nowrap px-3 py-1.5 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {format.label}
              <span className="shrink-0 text-[10px] font-normal text-zinc-400 dark:text-zinc-500">
                {format.hint}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
