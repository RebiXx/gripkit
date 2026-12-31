import { crc32 as nodeCrc } from 'node:zlib';
import Module from 'manifold-3d';
import { expect, it } from 'vitest';
import { toMeshData, withKernel } from '../src/aids';
import { buildCalibration, CHOICES, PIN } from '../src/calibration';
import { crc32, to3mf } from '../src/threemf';

it('writes a 3MF archive with shared corners', () => {
  expect(crc32(new TextEncoder().encode('GripKit'))).toBe(nodeCrc('GripKit'));
  // Two triangles with a common edge.
  const out = to3mf(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]));
  const text = new TextDecoder().decode(out);
  expect(text.startsWith('PK\x03\x04')).toBe(true);
  expect(text).toContain('unit="millimeter"');
  expect(text.match(/<vertex /g)).toHaveLength(4);
  expect(text.match(/<triangle /g)).toHaveLength(2);
  expect(new DataView(out.buffer).getUint16(out.length - 12, true)).toBe(3);
});

it('builds a calibration plate and a separate pin', async () => {
  const wasm = await Module();
  wasm.setup();
  withKernel((keep) => {
    const solid = buildCalibration(wasm, keep);
    expect(solid.decompose().map(keep)).toHaveLength(2);
    expect(solid.boundingBox().min[2]).toBeCloseTo(0);
    expect(toMeshData(solid).size[0]).toBeCloseTo(CHOICES.length * 18);
  });
  expect(Math.min(...CHOICES)).toBeGreaterThan(0);
  expect(PIN).toBe(10);
});
