import { expect, it } from 'vitest';
import { measure } from '../src/measure';

it('scales the object by the card, in any direction', () => {
  expect(measure([[0, 0], [856, 0], [10, 10], [10, 110]])).toBeCloseTo(10);
});

it('gives no result when both card points are the same', () => {
  expect(measure([[1, 1], [1, 1], [0, 0], [5, 5]])).toBeUndefined();
});
