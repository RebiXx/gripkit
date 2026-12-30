import Module from 'manifold-3d';
import { expect, it } from 'vitest';
import { toMeshData } from '../src/aids';
import { volume } from '../src/volume';

it('matches the volume of a box', async () => {
  const wasm = await Module();
  wasm.setup();
  const cube = wasm.Manifold.cube([10, 20, 30]);
  expect(volume(toMeshData(cube).positions)).toBeCloseTo(6000);
  cube.delete();
});
