import { describe, expect, it } from 'vitest';
import { filterProfanity } from '@shatoronj/shared';

describe('filterProfanity', () => {
  it('filters English and Bangla profanity while preserving normal text', () => {
    expect(filterProfanity('Good game!')).toBe('Good game!');
    expect(filterProfanity('What the fuck')).toBe('What the ****');
    expect(filterProfanity('তুমি হারামি')).toBe('তুমি ******');
  });
});
