import type { Notificacao } from "@/domain/ports/Notificador";
import type { Ator } from "../dtos";
import type { HistoricoDeNotificacoes } from "../ports/HistoricoDeNotificacoes";

/** Decisão 19A: paciente vê as suas; recepcionista vê todas. Mais recentes primeiro. */
export class ListarNotificacoes {
  constructor(private readonly deps: { readonly historico: HistoricoDeNotificacoes }) {}

  async execute(input: { readonly ator: Ator }): Promise<readonly Notificacao[]> {
    const destinatario = input.ator.perfil === "paciente" ? input.ator.usuarioId : undefined;
    const lista = await this.deps.historico.listar(destinatario);
    return [...lista].sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
  }
}
