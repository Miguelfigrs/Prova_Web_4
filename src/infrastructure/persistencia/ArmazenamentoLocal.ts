import type { z } from "zod";
import { PREFIXO_ARMAZENAMENTO } from "@/shared/prova";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export class ArmazenamentoCheioError extends Error {
  constructor() {
    super("O armazenamento do navegador está cheio. Remova dados antigos (ou anexos) e tente novamente.");
    this.name = "ArmazenamentoCheioError";
  }
}

function ehQuotaExcedida(erro: unknown): boolean {
  return (
    erro instanceof DOMException &&
    (erro.name === "QuotaExceededError" || erro.name === "NS_ERROR_DOM_QUOTA_REACHED" || erro.code === 22)
  );
}

/** Coleções JSON no localStorage com prefixo `av04:2:`, leitura validada por Zod. */
export class ArmazenamentoLocal {
  constructor(
    private readonly storage: StorageLike,
    private readonly prefixo: string = PREFIXO_ARMAZENAMENTO,
  ) {}

  chave(nome: string): string {
    return `${this.prefixo}${nome}`;
  }

  /** Nunca lança: JSON inválido → []; itens fora do schema são descartados. */
  lerColecao<T>(nome: string, schema: z.ZodType<T>): T[] {
    let bruto: unknown;
    try {
      const texto = this.storage.getItem(this.chave(nome));
      if (texto === null) return [];
      bruto = JSON.parse(texto);
    } catch {
      console.warn(`[av04] coleção "${nome}" corrompida; usando lista vazia.`);
      return [];
    }
    if (!Array.isArray(bruto)) return [];
    return bruto.flatMap((item) => {
      const r = schema.safeParse(item);
      return r.success ? [r.data] : [];
    });
  }

  gravarColecao<T>(nome: string, itens: readonly T[]): void {
    this.gravarValor(nome, itens);
  }

  lerValor<T>(nome: string, schema: z.ZodType<T>): T | null {
    try {
      const texto = this.storage.getItem(this.chave(nome));
      if (texto === null) return null;
      const r = schema.safeParse(JSON.parse(texto));
      return r.success ? r.data : null;
    } catch {
      return null;
    }
  }

  gravarValor(nome: string, valor: unknown): void {
    try {
      this.storage.setItem(this.chave(nome), JSON.stringify(valor));
    } catch (erro) {
      if (ehQuotaExcedida(erro)) throw new ArmazenamentoCheioError();
      throw erro;
    }
  }

  remover(nome: string): void {
    this.storage.removeItem(this.chave(nome));
  }
}
