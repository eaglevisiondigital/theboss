import { safeBoard, type MoneyBoard, type BoardTile } from "./contracts";

// Display real tiles only. This view never defines a price or creates a tile.
const amounts = [5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 300, 500, 750, 1000, 1500];

export function featuredOffsets(board: MoneyBoard) {
  if (board.currency !== "USD" || board.tiles[0]?.ordinal !== 1) return null;
  const offsets = new Set<number>();
  for (const dollars of amounts) {
    const index = (dollars * 100 - board.start_minor) / board.increment_minor;
    if (!Number.isInteger(index) || index < 0 || index >= board.tile_count) return null;
    if (index >= 50) offsets.add(Math.floor(index / 50) * 50);
  }
  // Bound extra work on high-resolution boards. Keep their standard ranges.
  return offsets.size <= 4 ? Array.from(offsets) : null;
}

export async function featuredTiles(board: MoneyBoard, read: (after: number) => Promise<unknown>) {
  const offsets = featuredOffsets(board);
  if (!offsets) return null;
  const byAmount = new Map<number, BoardTile>();
  for (const part of [board, ...await Promise.all(offsets.map(read))]) {
    const page = safeBoard(part);
    if (!page || page.board_id !== board.board_id || page.generation_id !== board.generation_id ||
        page.currency !== board.currency || page.start_minor !== board.start_minor ||
        page.increment_minor !== board.increment_minor || page.tile_count !== board.tile_count ||
        page.progress.net_raised_minor !== board.progress.net_raised_minor ||
        page.progress.claimed_count !== board.progress.claimed_count ||
        page.progress.reserved_count !== board.progress.reserved_count) return null;
    for (const tile of page.tiles) byAmount.set(tile.amount_minor, tile);
  }
  // Recheck the combined list, including duplicate IDs, across page boundaries.
  return safeBoard({ ...board, tiles: amounts.map(n => byAmount.get(n * 100)) })?.tiles ?? null;
}
