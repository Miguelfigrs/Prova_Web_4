/** Base64url (RFC 4648 §5) de texto UTF-8, em TypeScript puro (sem btoa/Buffer). */
const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function paraUtf8(texto: string): number[] {
  const bytes: number[] = [];
  for (const ch of texto) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp < 0x80) bytes.push(cp);
    else if (cp < 0x800) bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  return bytes;
}

function deUtf8(bytes: readonly number[]): string {
  let out = "";
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i] ?? 0;
    const cont = (k: number) => (bytes[i + k] ?? 0) & 63;
    let cp: number;
    if (b < 0x80) [cp, i] = [b, i + 1];
    else if (b < 0xe0) [cp, i] = [((b & 31) << 6) | cont(1), i + 2];
    else if (b < 0xf0) [cp, i] = [((b & 15) << 12) | (cont(1) << 6) | cont(2), i + 3];
    else [cp, i] = [((b & 7) << 18) | (cont(1) << 12) | (cont(2) << 6) | cont(3), i + 4];
    out += String.fromCodePoint(cp);
  }
  return out;
}

export function codificarBase64Url(texto: string): string {
  const bytes = paraUtf8(texto);
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [a = 0, b = 0, c = 0] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    const n = (a << 16) | (b << 8) | c;
    out += ALFABETO[(n >> 18) & 63]! + ALFABETO[(n >> 12) & 63]!;
    if (i + 1 < bytes.length) out += ALFABETO[(n >> 6) & 63]!;
    if (i + 2 < bytes.length) out += ALFABETO[n & 63]!;
  }
  return out;
}

export function decodificarBase64Url(codigo: string): string {
  if (!/^[A-Za-z0-9_-]*$/.test(codigo) || codigo.length % 4 === 1) throw new Error("base64url inválido");
  const bytes: number[] = [];
  for (let i = 0; i < codigo.length; i += 4) {
    const v = [0, 1, 2, 3].map((k) => (i + k < codigo.length ? ALFABETO.indexOf(codigo[i + k]!) : 0));
    const n = (v[0]! << 18) | (v[1]! << 12) | (v[2]! << 6) | v[3]!;
    bytes.push((n >> 16) & 255);
    if (i + 2 < codigo.length) bytes.push((n >> 8) & 255);
    if (i + 3 < codigo.length) bytes.push(n & 255);
  }
  return deUtf8(bytes);
}
