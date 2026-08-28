import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "bentobox:sidebar-width";

export const SIDEBAR_DEFAULT_WIDTH = 420;
const MIN_WIDTH = 320;
const MAX_WIDTH = 720;
/** The preview column never gets squeezed below this, whatever the window size. */
const MIN_PREVIEW_WIDTH = 360;

function clamp(width: number) {
  const max = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, window.innerWidth - MIN_PREVIEW_WIDTH));
  return Math.round(Math.max(MIN_WIDTH, Math.min(max, width)));
}

function readInitial(): number {
  try {
    const stored = Number(localStorage.getItem(STORAGE_KEY));
    if (Number.isFinite(stored) && stored > 0) return clamp(stored);
  } catch {
    // Private mode / blocked storage: fall through to the default.
  }
  return clamp(SIDEBAR_DEFAULT_WIDTH);
}

/**
 * Owns the sidebar width, remembers it across reloads, and keeps it clamped so
 * the preview column stays usable when the window shrinks.
 */
export function useSidebarWidth() {
  const [width, setWidth] = useState(readInitial);

  const resize = useCallback((next: number) => setWidth(clamp(next)), []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(width));
    } catch {
      // Not being able to remember the width shouldn't break the session.
    }
  }, [width]);

  // A narrower window can invalidate a width that was fine when it was stored.
  useEffect(() => {
    const onResize = () => setWidth((current) => clamp(current));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return [width, resize] as const;
}

/**
 * The drag handle on the sidebar's leading edge. It sits inside the `<aside>`
 * (which is `relative`) and straddles the border, so the hit area is wider than
 * the 1px line it appears to grab.
 */
export function SidebarResizer({
  width,
  onResize,
}: {
  width: number;
  onResize: (width: number) => void;
}) {
  const [dragging, setDragging] = useState(false);

  // The board is anchored to the right edge, so the width is just the distance
  // from the pointer to that edge.
  const widthAt = (clientX: number) => window.innerWidth - clientX;

  // While dragging, the pointer owns the cursor — otherwise it flickers back to
  // a text caret every time it crosses a label in the sidebar.
  useEffect(() => {
    if (!dragging) return;
    const style = document.body.style;
    const previous = [style.cursor, style.userSelect] as const;
    style.cursor = "col-resize";
    style.userSelect = "none";
    return () => {
      style.cursor = previous[0];
      style.userSelect = previous[1];
    };
  }, [dragging]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 40 : 10;
    // Left grows the sidebar: it is on the right-hand side of the window.
    if (event.key === "ArrowLeft") onResize(width + step);
    else if (event.key === "ArrowRight") onResize(width - step);
    else if (event.key === "Home") onResize(SIDEBAR_DEFAULT_WIDTH);
    else return;
    event.preventDefault();
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize · double-click to reset"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }}
      onPointerMove={(event) => {
        if (dragging) onResize(widthAt(event.clientX));
      }}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      onDoubleClick={() => onResize(SIDEBAR_DEFAULT_WIDTH)}
      onKeyDown={onKeyDown}
      className="group absolute top-0 -left-1 z-10 h-full w-2 cursor-col-resize touch-none outline-none"
    >
      <span
        className={`absolute inset-y-0 left-1 w-px transition-colors ${
          dragging
            ? "bg-zinc-400 dark:bg-zinc-500"
            : "bg-transparent group-hover:bg-zinc-300 group-focus-visible:bg-zinc-400 dark:group-hover:bg-zinc-600 dark:group-focus-visible:bg-zinc-500"
        }`}
      />
    </div>
  );
}
