import { checksum, fnv1a, signature } from './sig';

describe('checksum', () => {
  it('matches the published FNV-1a values', () => {
    expect(fnv1a('')).toBe(0x811c9dc5);
    expect(fnv1a('a')).toBe(0xe40c292c);
    expect(fnv1a('foobar')).toBe(0xbf9cf968);
  });

  it('is always eight hex digits and changes with the text', () => {
    expect(checksum('')).toBe('811c9dc5');
    expect(checksum('a')).toMatch(/^[0-9a-f]{8}$/);
    expect(checksum('report')).not.toBe(checksum('report.'));
  });
});

describe('signature', () => {
  it('has the requested size', () => {
    const lines = signature('LifeOS', 17, 7);
    expect(lines).toHaveLength(7);
    for (const line of lines) expect(line).toHaveLength(17);
  });

  it('is the same for the same name and different for another', () => {
    expect(signature('TEPO', 15, 5)).toEqual(signature('TEPO', 15, 5));
    expect(signature('TEPO', 15, 5)).not.toEqual(signature('LaundryBot', 15, 5));
  });

  it('is mirrored left to right', () => {
    for (const line of signature('Quant-Tech-Rotator', 16, 6)) {
      expect(line).toBe([...line].reverse().join(''));
    }
  });

  it('uses the ramp only and is not blank', () => {
    const lines = signature('PdfMerger', 17, 7);
    for (const line of lines) expect(line).toMatch(/^[ .,:;=+*#%@-]+$/);
    expect(lines.join('').trim().length).toBeGreaterThan(10);
  });
});
