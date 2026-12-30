import { expect, it } from 'vitest';
import { AIDS, defaults } from '../src/aids';
import { decode, encode } from '../src/state';

it.each(AIDS)('keeps the $id design through a link', (aid) => {
  const state = { aid, values: defaults(aid), clearance: 0.6 };
  expect(decode(`#${encode(state)}`)).toEqual(state);
});

it('rejects unknown aids and limits bad values', () => {
  expect(decode('#aid=nope')).toBeUndefined();
  expect(decode('')).toBeUndefined();
  const state = decode('#aid=pen&pen=999&length=abc&clearance=-5')!;
  expect(state.values.pen).toBe(18);
  expect(state.values.length).toBe(50);
  expect(state.clearance).toBe(0.1);
});
