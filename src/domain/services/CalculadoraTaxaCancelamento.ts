import type { Relogio } from "../ports/Relogio";
import { Dinheiro } from "../value-objects/Dinheiro";
import type { Horario } from "../value-objects/Horario";

export const PERCENTUAL_TAXA_CANCELAMENTO = 30;
export const ANTECEDENCIA_SEM_TAXA_MS = 24 * 60 * 60 * 1000;

/**
 * Menos de 24h de antecedência → 30% do total (Math.floor, decisão 2B).
 * 24h ou mais (inclusive exatamente 24h, decisão 1A) → R$ 0,00.
 */
export class CalculadoraTaxaCancelamento {
  calcular(valorTotal: Dinheiro, horario: Horario, relogio: Relogio): Dinheiro {
    const antecedencia = horario.instante() - relogio.agora().getTime();
    return antecedencia < ANTECEDENCIA_SEM_TAXA_MS ? valorTotal.percentual(PERCENTUAL_TAXA_CANCELAMENTO) : Dinheiro.zero();
  }
}
