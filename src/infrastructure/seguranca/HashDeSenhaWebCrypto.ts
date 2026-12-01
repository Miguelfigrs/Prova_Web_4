import type { HashDeSenha } from "@/domain/ports/HashDeSenha";

const paraHex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");

async function sha256Hex(texto: string): Promise<string> {
  return paraHex(await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)));
}

/** Formato: `sha256$<salt hex 16 bytes>$<sha256(salt:senha) hex>`. Demonstração — ver README/Limitações. */
export class HashDeSenhaWebCrypto implements HashDeSenha {
  async gerar(senha: string): Promise<string> {
    const salt = paraHex(globalThis.crypto.getRandomValues(new Uint8Array(16)));
    return `sha256$${salt}$${await sha256Hex(`${salt}:${senha}`)}`;
  }

  async verificar(senha: string, hashArmazenado: string): Promise<boolean> {
    const partes = /^sha256\$([0-9a-f]{32})\$([0-9a-f]{64})$/.exec(hashArmazenado);
    if (!partes) return false;
    const calculado = await sha256Hex(`${partes[1]}:${senha}`);
    const esperado = partes[2] ?? "";
    let diferenca = 0;
    for (let i = 0; i < esperado.length; i++) diferenca |= esperado.charCodeAt(i) ^ calculado.charCodeAt(i);
    return diferenca === 0;
  }
}
