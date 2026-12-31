export type Point = [number, number];

/** Long edge of a bank card (ISO/IEC 7810 ID-1). */
export const CARD_WIDTH = 85.6;

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Two points on the card's long edge, then two on the object. Returns millimetres. */
export function measure([a, b, c, d]: Point[]): number | undefined {
  const card = distance(a, b);
  return card > 0 ? (distance(c, d) / card) * CARD_WIDTH : undefined;
}
