import { useEffect, useState } from "react";
import { fundraisingFetch } from "@/lib/fundraising/diagnostics-client";
import { featuredOffsets, featuredTiles } from "@/lib/money-board/featured";
import type { MoneyBoard, BoardTile } from "@/lib/money-board/contracts";

export function useFeatured(board: MoneyBoard, path: string) {
  const [browse, setBrowse] = useState(false);
  const [loaded, setLoaded] = useState<{ source: MoneyBoard; tiles: BoardTile[] | null }>();
  const eligible = !browse && featuredOffsets(board) !== null;
  useEffect(() => {
    if (!eligible) return;
    const controller = new AbortController();
    let current = true;
    const timer = setTimeout(() => controller.abort(), 3000);
    featuredTiles(board, async after => {
      const reply = await fundraisingFetch(`/fundraise/${path}/board?after=${after}`,
        { cache: "no-store", signal: controller.signal }, "board.read");
      return reply.ok ? (await reply.json()).board : null;
    }).catch(() => null).then(tiles => {
      clearTimeout(timer);
      if (current) setLoaded({ source: board, tiles });
    });
    return () => { current = false; clearTimeout(timer); controller.abort(); };
  }, [board, path, eligible]);
  const pending = eligible && loaded?.source !== board;
  return { pending, tiles: eligible && !pending ? loaded?.tiles : null, showAll: () => setBrowse(true) };
}
