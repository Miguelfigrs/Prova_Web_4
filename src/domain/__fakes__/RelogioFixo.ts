import type { Relogio } from "../ports/Relogio";

/** Relógio determinístico para testes. Padrão: terça, 2026-12-01 09:00 (-03:00). */
export class RelogioFixo implements Relogio {
  private readonly instante: number;

  constructor(iso: string = "2026-12-01T09:00:00-03:00") {
    this.instante = Date.parse(iso);
  }

  agora(): Date {
    return new Date(this.instante);
  }
}
