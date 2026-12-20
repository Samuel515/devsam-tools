// Declares which AdSense account may sell ads on devsamtools.com. Independent of whether ads are on.
import { adsense } from "@devsam/ui/config.ts";

export function GET() {
  const pub = adsense.publisherId.trim();
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : "# No ad networks configured yet.\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
