import type { BentoCard, BentoConfig } from "./types";

/**
 * Where every card lands, in grid tracks and in board pixels.
 *
 * The board is a CSS grid and both engines that draw it — the browser and
 * Takumi's Rust one — auto-place the cards themselves. But the liquid-glass
 * pass works on pixels, so it needs the rects up front. Rather than guess at
 * two auto-placement implementations agreeing, this runs the placement once and
 * `BentoCanvas` pins each card to the cell it chose: whatever this says is what
 * both engines draw, and the refraction lands exactly under the content.
 *
 * The algorithm is CSS grid's own sparse row-major auto-placement: a cursor
 * that only ever moves forward, and an item that does not fit on the rest of
 * its row starts the next one.
 */

export interface CardPlacement {
  card: BentoCard;
  /** Zero-based track indices; `gridColumn` wants them one-based. */
  column: number;
  row: number;
}

export interface CardRect extends CardPlacement {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function placeCards(config: BentoConfig): CardPlacement[] {
  const { columns } = config;
  const occupied = new Set<string>();
  const placements: CardPlacement[] = [];
  let cursorRow = 0;
  let cursorColumn = 0;

  const fits = (row: number, column: number, colSpan: number, rowSpan: number) => {
    for (let r = row; r < row + rowSpan; r++) {
      for (let c = column; c < column + colSpan; c++) {
        if (occupied.has(`${r},${c}`)) return false;
      }
    }
    return true;
  };

  for (const card of config.cards) {
    const colSpan = Math.min(Math.max(1, card.colSpan), columns);
    const rowSpan = Math.max(1, card.rowSpan);

    // Scan forward from the cursor for the first cell the card fits in. The
    // cursor never rewinds, which is what makes the packing "sparse".
    let row = cursorRow;
    let column = cursorColumn;
    while (column + colSpan > columns || !fits(row, column, colSpan, rowSpan)) {
      column += 1;
      if (column + colSpan > columns) {
        row += 1;
        column = 0;
      }
    }

    for (let r = row; r < row + rowSpan; r++) {
      for (let c = column; c < column + colSpan; c++) occupied.add(`${r},${c}`);
    }

    placements.push({ card, column, row });
    cursorRow = row;
    cursorColumn = column + colSpan;
  }

  return placements;
}

/**
 * The same placement in pixels, at `scale` (1 for the board's own CSS pixels,
 * 2 for a 2× export). Tracks are `1fr`, so every one is the same size.
 */
export function cardRects(config: BentoConfig, scale = 1): CardRect[] {
  const { columns, rows, gap, padding } = config;
  const columnWidth = (config.width - padding * 2 - gap * (columns - 1)) / columns;
  const rowHeight = (config.height - padding * 2 - gap * (rows - 1)) / rows;

  return placeCards(config).map((placement) => {
    const colSpan = Math.min(Math.max(1, placement.card.colSpan), columns);
    const rowSpan = Math.max(1, placement.card.rowSpan);

    return {
      ...placement,
      x: (padding + placement.column * (columnWidth + gap)) * scale,
      y: (padding + placement.row * (rowHeight + gap)) * scale,
      width: (colSpan * columnWidth + (colSpan - 1) * gap) * scale,
      height: (rowSpan * rowHeight + (rowSpan - 1) * gap) * scale,
    };
  });
}
