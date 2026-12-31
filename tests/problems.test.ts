import { expect, it } from 'vitest';
import { AIDS } from '../src/aids';
import { PROBLEMS } from '../src/problems';

it('offers every aid exactly once in the problem finder', () => {
  expect(PROBLEMS.map((p) => p.aid).sort()).toEqual(AIDS.map((a) => a.id).sort());
});
