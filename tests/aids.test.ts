import Module, { type ManifoldToplevel } from 'manifold-3d';
import { beforeAll, describe, expect, it } from 'vitest';
import { AIDS, clamp, defaults, toMeshData, withKernel, type Aid, type Values } from '../src/aids';
import { toStl } from '../src/stl';

let wasm: ManifoldToplevel;
beforeAll(async () => {
  wasm = await Module();
  wasm.setup();
});

/** Every combination of smallest and largest values, plus the defaults. */
function extremes(aid: Aid): Values[] {
  return aid.params.reduce<Values[]>(
    (list, p) => list.flatMap((v) => [p.min, p.max].map((value) => ({ ...v, [p.id]: value }))),
    [{}],
  ).concat(defaults(aid));
}

describe.each(AIDS)('$id', (aid) => {
  it('is one printable solid on the bed for all extreme measurements', () => {
    for (const v of extremes(aid)) {
      for (const clearance of [0.1, 1]) {
        withKernel((keep) => {
          const solid = aid.build(wasm, keep, v, clearance);
          expect(solid.status()).toBe('NoError');
          const pieces = solid.decompose().map(keep);
          expect(pieces.filter((s) => s.volume() > 0.01), JSON.stringify(v)).toHaveLength(1);
          expect(solid.boundingBox().min[2]).toBeCloseTo(0, 3);
          const mesh = toMeshData(solid);
          expect(toStl(mesh.positions).byteLength).toBe(84 + solid.numTri() * 50);
        });
      }
    }
  });

  it.runIf(aid.item)('fits the measured object, but not a clearly larger one', () => {
    for (const v of extremes(aid)) {
      withKernel((keep) => {
        const part = aid.build(wasm, keep, v, 0.4);
        const overlap = (grow: number) => keep(part.intersect(aid.item!(wasm, keep, v, 0.4, grow))).volume();
        expect(overlap(0), JSON.stringify(v)).toBeLessThan(0.01);
        expect(overlap(1), JSON.stringify(v)).toBeGreaterThan(0.5);
      });
    }
  });
});

it('keeps typed values in range', () => {
  const param = AIDS[0].params[0];
  expect(clamp(param, 999)).toBe(param.max);
  expect(clamp(param, -1)).toBe(param.min);
  expect(clamp(param, Number.NaN)).toBe(param.value);
});
