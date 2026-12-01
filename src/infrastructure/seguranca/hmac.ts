import { createHmac, timingSafeEqual } from "node:crypto";
import type { Assinador } from "@/domain/ports/Assinador";

const HEX_64 = /^[0-9a-f]{64}$/;

export class SegredoAusenteError extends Error {
  constructor() {
    super("ASSINATURA_SECRET não configurado no servidor.");
    this.name = "SegredoAusenteError";
  }
}

/** Segredo lido exclusivamente de process.env.ASSINATURA_SECRET (nunca NEXT_PUBLIC_*). Só no servidor. */
export function lerSegredo(): string {
  const segredo = process.env.ASSINATURA_SECRET;
  if (!segredo) throw new SegredoAusenteError();
  return segredo;
}

export function assinarHmac(segredo: string, corpo: string): string {
  return createHmac("sha256", segredo).update(corpo, "utf8").digest("hex");
}

/** Comparação em tempo constante com crypto.timingSafeEqual. */
export function verificarHmac(segredo: string, corpo: string, assinatura: string): boolean {
  if (!HEX_64.test(assinatura)) return false;
  return timingSafeEqual(Buffer.from(assinarHmac(segredo, corpo), "hex"), Buffer.from(assinatura, "hex"));
}

/** Assinador para uso no servidor (ex.: página /verificar/[codigo]). */
export class AssinadorHmacServidor implements Assinador {
  async assinar(corpo: string): Promise<string> {
    return assinarHmac(lerSegredo(), corpo);
  }
  async verificar(corpo: string, assinatura: string): Promise<boolean> {
    return verificarHmac(lerSegredo(), corpo, assinatura);
  }
}
