import { ArquivoMuitoGrandeError, ArquivoNaoPdfError, PedidoMedicoInvalidoError } from "../erros";

export const TAMANHO_MAXIMO_PEDIDO_BYTES = 500 * 1024; // 512000
const ASSINATURA_PDF = [0x25, 0x50, 0x44, 0x46] as const; // "%PDF"

export interface DadosArquivo {
  readonly nome: string;
  readonly tipo: string;
  readonly tamanhoEmBytes: number;
  /** Primeiros bytes do arquivo (ao menos 4) para conferir a assinatura %PDF. */
  readonly cabecalho: ArrayLike<number>;
}

export interface DadosPedidoMedico {
  readonly nome: string;
  readonly tipo: string;
  readonly tamanhoEmBytes: number;
}

/** Metadados de um pedido médico PDF válido (decisão 15a: só metadados). */
export class PedidoMedico {
  private constructor(
    readonly nome: string,
    readonly tipo: string,
    readonly tamanhoEmBytes: number,
  ) {
    Object.freeze(this);
  }

  static create(arquivo: DadosArquivo): PedidoMedico {
    const nome = arquivo.nome.trim();
    if (!nome || !Number.isSafeInteger(arquivo.tamanhoEmBytes) || arquivo.tamanhoEmBytes <= 0) {
      throw new PedidoMedicoInvalidoError("Selecione um arquivo PDF válido.");
    }
    const ehPdf =
      arquivo.tipo === "application/pdf" &&
      nome.toLowerCase().endsWith(".pdf") &&
      ASSINATURA_PDF.every((byte, i) => arquivo.cabecalho[i] === byte);
    if (!ehPdf) throw new ArquivoNaoPdfError();
    if (arquivo.tamanhoEmBytes > TAMANHO_MAXIMO_PEDIDO_BYTES) throw new ArquivoMuitoGrandeError();
    return new PedidoMedico(nome, arquivo.tipo, arquivo.tamanhoEmBytes);
  }

  /** Reconstitui metadados já validados (persistência). */
  static reconstituir(dados: DadosPedidoMedico): PedidoMedico {
    return new PedidoMedico(dados.nome, dados.tipo, dados.tamanhoEmBytes);
  }

  paraDados(): DadosPedidoMedico {
    return { nome: this.nome, tipo: this.tipo, tamanhoEmBytes: this.tamanhoEmBytes };
  }
}
