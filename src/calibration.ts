/** Test print that shows how much clearance a printer needs: one pin and six holes. */
import type { Manifold, ManifoldToplevel } from 'manifold-3d';

export const CHOICES = [0.1, 0.2, 0.3, 0.4, 0.6, 0.8];
export const PIN = 10;

/** Hole number n (marked with n dots) is PIN + CHOICES[n - 1] millimetres wide. */
export function buildCalibration(wasm: ManifoldToplevel, keep: <T extends { delete(): void }>(o: T) => T): Manifold {
  const hole = (height: number, diameter: number, x: number, y: number) =>
    keep(keep(wasm.Manifold.cylinder(height, diameter / 2, diameter / 2, 96)).translate([x, y, -1]));
  let plate = keep(wasm.Manifold.cube([CHOICES.length * 18, 24, 6]));
  CHOICES.forEach((clearance, i) => {
    const x = 9 + i * 18;
    plate = keep(plate.subtract(hole(8, PIN + clearance, x, 15)));
    for (let dot = 0; dot <= i; dot++) {
      plate = keep(plate.subtract(hole(8, 1.8, x + (dot - i / 2) * 2.6, 4)));
    }
  });
  const pin = keep(keep(wasm.Manifold.cylinder(18, PIN / 2, PIN / 2, 96)).translate([9, -10, 0]));
  return keep(plate.add(pin));
}
