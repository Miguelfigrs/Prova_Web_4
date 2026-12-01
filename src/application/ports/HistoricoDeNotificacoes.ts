import type { Notificacao } from "@/domain/ports/Notificador";

/** Leitura das notificações já enviadas (para /notificacoes). */
export interface HistoricoDeNotificacoes {
  listar(destinatarioId?: string): Promise<readonly Notificacao[]>;
}
