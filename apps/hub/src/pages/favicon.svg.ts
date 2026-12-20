import { oklchToHex } from "@devsam/ui/lib/color";
import { hub } from "../data/hub";

// Same artwork as the tool favicons, with the site mark.
export function GET() {
  const bg = oklchToHex(0.2, 0.025, hub.hue);
  const fg = oklchToHex(0.8, 0.15, hub.hue);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><rect x="1.5" y="1.5" width="61" height="61" rx="12.5" fill="none" stroke="${fg}" stroke-opacity="0.35" stroke-width="2"/><text x="32" y="41" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="26" font-weight="700" fill="${fg}">S/</text></svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
}
