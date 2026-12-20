// The bold fills of the neo-brutalist palette. Each tool gets the one nearest its hue.
export const fills = {
  yellow: "#FFE14D",
  pink: "#FF8FB8",
  blue: "#7CC4FF",
  green: "#7EE0B8",
  orange: "#FFA45C",
  purple: "#C3A6FF",
} as const;

const anchors: [number, string][] = [
  [95, fills.yellow],
  [55, fills.orange],
  [350, fills.pink],
  [300, fills.purple],
  [220, fills.blue],
  [165, fills.green],
];

const distance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

export function fillFor(hue: number): string {
  return anchors.reduce((best, a) => (distance(hue, a[0]) < distance(hue, best[0]) ? a : best))[1];
}
