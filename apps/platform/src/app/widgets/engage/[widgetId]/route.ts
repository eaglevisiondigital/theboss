import { renderWidget } from "@/lib/engage/widget";

export const dynamic = "force-dynamic";

export function GET() {
  return renderWidget(null);
}
