import type { HistoricoDeNotificacoes } from "../ports/HistoricoDeNotificacoes";
import type { GeradorDeId } from "../ports/GeradorDeId";
import type { Assinador } from "@/domain/ports/Assinador";
import type { HashDeSenha } from "@/domain/ports/HashDeSenha";
import type { Notificacao, Notificador } from "@/domain/ports/Notificador";

export class NotificadorEspiao implements Notificador, HistoricoDeNotificacoes {
  readonly enviadas: Notificacao[] = [];
  async notificar(n: Notificacao): Promise<void> {
    this.enviadas.push(n);
  }
  async listar(destinatarioId?: string): Promise<readonly Notificacao[]> {
    return this.enviadas.filter((n) => !destinatarioId || n.destinatarioId === destinatarioId);
  }
}

/** Assinatura determinística, 64 hex: soma simples do corpo — só para testes. */
export class AssinadorFalso implements Assinador {
  async assinar(corpo: string): Promise<string> {
    let h = 0;
    for (const c of corpo) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h.toString(16).padStart(8, "0").repeat(8);
  }
  async verificar(corpo: string, assinatura: string): Promise<boolean> {
    return (await this.assinar(corpo)) === assinatura;
  }
}

export class HashDeSenhaFalso implements HashDeSenha {
  async gerar(senha: string): Promise<string> {
    return `falso:${senha}`;
  }
  async verificar(senha: string, hash: string): Promise<boolean> {
    return hash === `falso:${senha}`;
  }
}

export class GeradorDeIdSequencial implements GeradorDeId {
  private n = 0;
  constructor(private readonly prefixo = "id") {}
  gerar(): string {
    this.n += 1;
    return `${this.prefixo}-${this.n}`;
  }
}
