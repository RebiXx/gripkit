/** Binary STL from a triangle soup (three corners per triangle). */
export function toStl(positions: Float32Array): ArrayBuffer {
  const count = positions.length / 9;
  const buffer = new ArrayBuffer(84 + count * 50);
  const view = new DataView(buffer);
  view.setUint32(80, count, true);
  for (let t = 0; t < count; t++) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.subarray(t * 9, t * 9 + 9);
    const u = [bx - ax, by - ay, bz - az];
    const v = [cx - ax, cy - ay, cz - az];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n) || 1;
    const values = [...n.map((x) => x / length), ax, ay, az, bx, by, bz, cx, cy, cz];
    values.forEach((value, i) => view.setFloat32(84 + t * 50 + i * 4, value, true));
  }
  return buffer;
}
