import type { Dinheiro } from "../value-objects/Dinheiro";

export const PERCENTUAL_TAXA_FALTA = 50;

/** Falta cobra 50% do total com Math.floor (decisões 4 e 4b). */
export class CalculadoraTaxaFalta {
  calcular(valorTotal: Dinheiro): Dinheiro {
    return valorTotal.percentual(PERCENTUAL_TAXA_FALTA);
  }
}
