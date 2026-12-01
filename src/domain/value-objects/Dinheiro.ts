import { DinheiroInvalidoError } from "../erros";

const formatador = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Valor monetário em centavos inteiros (BRL). Imutável. */
export class Dinheiro {
  private constructor(readonly centavos: number) {
    Object.freeze(this);
  }

  static create(centavos: number): Dinheiro {
    if (!Number.isSafeInteger(centavos) || centavos < 0) throw new DinheiroInvalidoError();
    return new Dinheiro(centavos);
  }

  static deReais(reais: number): Dinheiro {
    if (!Number.isFinite(reais)) throw new DinheiroInvalidoError();
    return Dinheiro.create(Math.round(reais * 100));
  }

  static zero(): Dinheiro {
    return new Dinheiro(0);
  }

  somar(outro: Dinheiro): Dinheiro {
    return Dinheiro.create(this.centavos + outro.centavos);
  }

  multiplicar(fator: number): Dinheiro {
    if (!Number.isSafeInteger(fator) || fator < 0) {
      throw new DinheiroInvalidoError("O fator de multiplicação deve ser um inteiro não negativo.");
    }
    return Dinheiro.create(this.centavos * fator);
  }

  /** Percentual inteiro com arredondamento para baixo (decisão 2B). */
  percentual(pct: number): Dinheiro {
    if (!Number.isSafeInteger(pct) || pct < 0) throw new DinheiroInvalidoError("Percentual inválido.");
    return Dinheiro.create(Math.floor((this.centavos * pct) / 100));
  }

  igual(outro: Dinheiro): boolean {
    return this.centavos === outro.centavos;
  }

  /** "R$ 10,00" — troca o espaço não separável do Intl por espaço comum. */
  formatar(): string {
    return formatador.format(this.centavos / 100).replace(/ /g, " ");
  }
}
