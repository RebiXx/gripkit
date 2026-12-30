import Module from 'manifold-3d';
import { beforeAll, expect, it } from 'vitest';
import { AIDS, buildProbe, defaults, hasProbe, withKernel } from '../src/aids';

let wasm: Awaited<ReturnType<typeof Module>>;
beforeAll(async () => {
  wasm = await Module();
  wasm.setup();
});

for (const aid of AIDS.filter(hasProbe)) {
  it(`${aid.id}: test piece is one small solid on the bed`, () => {
    const extremes = aid.params.flatMap((q) => [q.min, q.max].map((value) => ({ ...defaults(aid), [q.id]: value })));
    for (const values of [defaults(aid), ...extremes]) {
      withKernel((keep) => {
        const probe = buildProbe(wasm, keep, aid, values, 0.4);
        const parts = probe.decompose();
        parts.forEach(keep);
        expect(parts).toHaveLength(1);
        expect(probe.boundingBox().min[2]).toBeCloseTo(0);
        expect(probe.volume()).toBeGreaterThan(0);
        expect(probe.volume()).toBeLessThan(aid.build(wasm, keep, values, 0.4).volume() / 2);
      });
    }
  });
}
