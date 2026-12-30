export interface DecodedDeckIds {
  main: number[];
  extra: number[];
  side: number[];
}

function uint32ArrayToBase64(ids: number[]): string {
  if (ids.length === 0) return '';
  const buffer = new ArrayBuffer(ids.length * 4);
  const view = new DataView(buffer);
  for (let i = 0; i < ids.length; i++) {
    view.setUint32(i * 4, ids[i] >>> 0, true); // little-endian
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const MAX_YDKE_CHARS = 16_384;
const MAX_YDK_CHARS = 256 * 1024;
const MAX_MAIN_CARDS = 60;
const MAX_EXTRA_CARDS = 15;
const MAX_SIDE_CARDS = 15;

function base64ToUint32Array(b64: string, maxCards: number): number[] {
  const cleaned = b64.trim();
  if (!cleaned) return [];
  let binary: string;
  try {
    binary = atob(cleaned);
  } catch {
    throw new Error('Bloco Base64 inválido no link YDKE.');
  }
  if (binary.length % 4 !== 0) {
    throw new Error('Tamanho de bytes inválido no link YDKE (deve ser múltiplo de 4).');
  }
  const count = binary.length / 4;
  if (count > maxCards) {
    throw new Error(`Seção YDKE excede o limite de segurança (${maxCards} cartas).`);
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const ids: number[] = [];
  for (let i = 0; i < bytes.length; i += 4) {
    const id = view.getUint32(i, true);
    if (id > 0) ids.push(id);
  }
  return ids;
}

/**
 * Encodes Main, Extra, and Side passcode lists into a standard ydke:// URL.
 */
export function encodeYdke(main: number[], extra: number[], side: number[]): string {
  return `ydke://${uint32ArrayToBase64(main)}!${uint32ArrayToBase64(extra)}!${uint32ArrayToBase64(side)}!`;
}

/**
 * Decodes a ydke:// URL into Main, Extra, and Side passcode arrays.
 */
export function decodeYdke(rawUrl: string): DecodedDeckIds {
  const trimmed = rawUrl.trim();
  if (trimmed.length > MAX_YDKE_CHARS) {
    throw new Error('Link YDKE muito grande para ser processado.');
  }
  if (!trimmed.toLowerCase().startsWith('ydke://')) {
    throw new Error('O link precisa começar com "ydke://".');
  }
  const payload = trimmed.slice(7);
  const parts = payload.split('!');
  if (parts.length < 3) {
    throw new Error('Formato YDKE incompleto. Esperado: ydke://main!extra!side!');
  }
  return {
    main: base64ToUint32Array(parts[0], MAX_MAIN_CARDS),
    extra: base64ToUint32Array(parts[1], MAX_EXTRA_CARDS),
    side: base64ToUint32Array(parts[2], MAX_SIDE_CARDS),
  };
}

/**
 * Parses a standard .ydk text file (#main, #extra, !side).
 */
export function parseYdkFile(content: string): DecodedDeckIds {
  if (content.length > MAX_YDK_CHARS) {
    throw new Error('Arquivo .ydk muito grande (limite de 256 KB).');
  }
  const main: number[] = [];
  const extra: number[] = [];
  const side: number[] = [];
  let section: 'main' | 'extra' | 'side' | null = null;

  const lines = content.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line === '#main') {
      section = 'main';
      continue;
    }
    if (line === '#extra') {
      section = 'extra';
      continue;
    }
    if (line === '!side') {
      section = 'side';
      continue;
    }
    if (line.startsWith('#')) continue;
    if (!/^\d{1,10}$/.test(line)) continue;

    const id = Number.parseInt(line, 10);
    if (Number.isSafeInteger(id) && id > 0 && id <= 0xffffffff) {
      if (section === 'main' && main.length < MAX_MAIN_CARDS) main.push(id);
      else if (section === 'extra' && extra.length < MAX_EXTRA_CARDS) extra.push(id);
      else if (section === 'side' && side.length < MAX_SIDE_CARDS) side.push(id);
    }
  }

  if (main.length === 0 && extra.length === 0 && side.length === 0) {
    throw new Error('Nenhuma carta encontrada no arquivo .ydk.');
  }

  return { main, extra, side };
}

/**
 * Serializes Main, Extra, and Side passcodes into a .ydk file string.
 */
export function exportYdkFile(main: number[], extra: number[], side: number[]): string {
  const lines = ['#created by YGO HyperGeo Studio', '#main'];
  for (const id of main) lines.push(String(id));
  lines.push('#extra');
  for (const id of extra) lines.push(String(id));
  lines.push('!side');
  for (const id of side) lines.push(String(id));
  return lines.join('\n') + '\n';
}
