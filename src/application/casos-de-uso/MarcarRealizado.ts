import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import type { Relogio } from "@/domain/ports/Relogio";
import { carregarAutorizado } from "../autorizacao";
import { paraAgendamentoDTO, type AgendamentoDTO } from "../dtos";
import type { AcaoSobreAgendamentoInput } from "./ConfirmarPresenca";

/** Somente recepcionista; a partir do horário (decisão 8A). */
export class MarcarRealizado {
  constructor(private readonly deps: { readonly agendamentos: AgendamentoRepository; readonly relogio: Relogio }) {}

  async execute(input: AcaoSobreAgendamentoInput): Promise<AgendamentoDTO> {
    const agendamento = await carregarAutorizado(this.deps.agendamentos, input.ator, input.agendamentoId, true);
    agendamento.marcarRealizado(this.deps.relogio);
    await this.deps.agendamentos.salvar(agendamento);
    return paraAgendamentoDTO(agendamento);
  }
}
