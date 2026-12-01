import { ComprovanteInvalidoError } from "../erros";

const CORPO_RE = /^[A-Za-z0-9_-]+$/;
const ASSINATURA_RE = /^[0-9a-f]{64}$/;

/** Comprovante `<corpo>.<assinatura>`. O domínio conhece só o formato, nunca o segredo. */
export class ComprovanteAssinado {
  private constructor(
    readonly corpo: string,
    readonly assinatura: string,
  ) {
    Object.freeze(this);
  }

  static create(codigo: string): ComprovanteAssinado {
    const partes = codigo.split(".");
    if (partes.length !== 2) throw new ComprovanteInvalidoError();
    return ComprovanteAssinado.de(partes[0] ?? "", partes[1] ?? "");
  }

  static de(corpo: string, assinatura: string): ComprovanteAssinado {
    if (!CORPO_RE.test(corpo) || !ASSINATURA_RE.test(assinatura)) throw new ComprovanteInvalidoError();
    return new ComprovanteAssinado(corpo, assinatura);
  }

  get codigo(): string {
    return `${this.corpo}.${this.assinatura}`;
  }
}
