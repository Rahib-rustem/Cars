import { describe, expect, it } from 'vitest';
import { statsDelta } from './statsDelta';

describe('statsDelta', () => {
  it('up / down as a rounded percentage of the previous window', () => {
    expect(statsDelta(150, 100)).toEqual({ kind: 'up', percent: 50 });
    expect(statsDelta(2, 3)).toEqual({ kind: 'down', percent: 33 });
  });

  it('same when equal, including 0 → 0', () => {
    expect(statsDelta(7, 7)).toEqual({ kind: 'same' });
    expect(statsDelta(0, 0)).toEqual({ kind: 'same' });
  });

  it('"new" instead of an infinite percentage when there was nothing before', () => {
    expect(statsDelta(5, 0)).toEqual({ kind: 'new' });
  });
});

