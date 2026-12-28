import { describe, expect, it } from 'vitest';

import { tiltToPosition } from '@/features/cards/follow-device';

describe('tiltToPosition', () => {
  it('deja el centro en la postura inicial, sea la que sea', () => {
    expect(tiltToPosition(50, 50)).toBe(0.5);
    expect(tiltToPosition(-10, -10)).toBe(0.5);
  });

  it('va hacia cada borde según el lado y no se sale', () => {
    expect(tiltToPosition(62.5, 50)).toBe(0.75);
    expect(tiltToPosition(37.5, 50)).toBe(0.25);
    expect(tiltToPosition(170, 50)).toBe(1);
    expect(tiltToPosition(-170, 50)).toBe(0);
  });
});
