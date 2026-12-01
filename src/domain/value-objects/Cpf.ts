import { CpfInvalidoError } from "../erros";

function digitoVerificador(digitos: readonly number[], pesoInicial: number): number {
  const soma = digitos.reduce((acc, d, i) => acc + d * (pesoInicial - i), 0);
  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

/** CPF validado. Nunca exponha `valor` na UI, notificações ou logs — use `mascarado()`. */
export class Cpf {
  private constructor(readonly valor: string) {
    Object.freeze(this);
  }

  static create(texto: string): Cpf {
    if (!/^[\d.\-\s]+$/.test(texto)) throw new CpfInvalidoError();
    const valor = texto.replace(/\D/g, "");
    if (valor.length !== 11 || /^(\d)\1{10}$/.test(valor)) throw new CpfInvalidoError();
    const d = [...valor].map(Number);
    if (digitoVerificador(d.slice(0, 9), 10) !== d[9] || digitoVerificador(d.slice(0, 10), 11) !== d[10]) {
      throw new CpfInvalidoError();
    }
    return new Cpf(valor);
  }

  formatado(): string {
    return `${this.valor.slice(0, 3)}.${this.valor.slice(3, 6)}.${this.valor.slice(6, 9)}-${this.valor.slice(9)}`;
  }

  mascarado(): string {
    return `***.***.${this.valor.slice(6, 9)}-${this.valor.slice(9)}`;
  }

  toString(): string {
    return this.mascarado();
  }
}
