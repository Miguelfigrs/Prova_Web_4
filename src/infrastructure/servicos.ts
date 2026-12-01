import type { GeradorDeId } from "@/application/ports/GeradorDeId";
import type { Relogio } from "@/domain/ports/Relogio";

/** Único ponto que lê a hora real do sistema. */
export class RelogioSistema implements Relogio {
  agora(): Date {
    return new Date();
  }
}

export class GeradorDeIdUuid implements GeradorDeId {
  gerar(): string {
    return globalThis.crypto.randomUUID();
  }
}
