import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import { paraAgendamentoDTO, type AgendamentoDTO, type Ator } from "../dtos";

export interface ListarMeusAgendamentosInput {
  readonly ator: Ator;
  readonly data?: string;
}

/** Paciente: apenas os próprios. Recepcionista: todos, com filtro opcional por data. */
export class ListarMeusAgendamentos {
  constructor(private readonly deps: { readonly agendamentos: AgendamentoRepository }) {}

  async execute(input: ListarMeusAgendamentosInput): Promise<readonly AgendamentoDTO[]> {
    const pacienteId = input.ator.perfil === "paciente" ? input.ator.usuarioId : undefined;
    const lista = await this.deps.agendamentos.listar({ pacienteId, data: input.data || undefined });
    return lista
      .map(paraAgendamentoDTO)
      .sort((a, b) => `${a.data} ${a.hora}`.localeCompare(`${b.data} ${b.hora}`));
  }
}
