import { describe, expect, it } from 'vitest';
import { decodeYdke, encodeYdke, exportYdkFile, parseYdkFile } from '../ydke';

describe('YDKE & .ydk Codec', () => {
  it('round-trips real Yu-Gi-Oh! passcodes through YDKE URL', () => {
    const main = [71645463, 71645463, 14558127, 14558127, 14558127, 84192580];
    const extra = [44508094, 70902743];
    const side = [27204311, 27204311];

    const url = encodeYdke(main, extra, side);
    expect(url.startsWith('ydke://')).toBe(true);
    expect(url.endsWith('!')).toBe(true);

    const decoded = decodeYdke(url);
    expect(decoded.main).toEqual(main);
    expect(decoded.extra).toEqual(extra);
    expect(decoded.side).toEqual(side);
  });

  it('handles empty extra and side sections in YDKE', () => {
    const url = encodeYdke([46986414], [], []);
    const decoded = decodeYdke(url);
    expect(decoded.main).toEqual([46986414]);
    expect(decoded.extra).toEqual([]);
    expect(decoded.side).toEqual([]);
  });

  it('throws clear errors on malformed YDKE strings', () => {
    expect(() => decodeYdke('https://example.com')).toThrow(/ydke:\/\//i);
    expect(() => decodeYdke('ydke://onlyonepart')).toThrow(/incompleto/i);
  });

  it('round-trips .ydk text files and enforces security limits', () => {
    const ydkText = exportYdkFile([71645463, 71645463, 14558127], [44508094], [27204311]);
    const parsed = parseYdkFile(ydkText);
    expect(parsed.main).toEqual([71645463, 71645463, 14558127]);
    expect(parsed.extra).toEqual([44508094]);
    expect(parsed.side).toEqual([27204311]);

    const hugeMain = Array.from({ length: 120 }, () => 14558127);
    const hugeYdke = encodeYdke(hugeMain, [], []);
    expect(() => decodeYdke(hugeYdke)).toThrow(/limite de segurança/i);
  });
});
