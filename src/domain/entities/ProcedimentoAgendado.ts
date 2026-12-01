import type { Dinheiro } from "../value-objects/Dinheiro";

export type TipoProcedimento = "CONSULTA" | "EXAME";

export interface DadosProcedimento {
  readonly id: string;
  readonly tipo: TipoProcedimento;
  readonly valor: Dinheiro;
}

/** Entidade filha do agregado Agendamento. */
export class ProcedimentoAgendado {
  private constructor(
    readonly id: string,
    readonly tipo: TipoProcedimento,
    readonly valor: Dinheiro,
  ) {
    Object.freeze(this);
  }

  static create(dados: DadosProcedimento): ProcedimentoAgendado {
    return new ProcedimentoAgendado(dados.id, dados.tipo, dados.valor);
  }
}
