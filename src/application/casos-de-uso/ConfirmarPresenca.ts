import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import type { Relogio } from "@/domain/ports/Relogio";
import { carregarAutorizado } from "../autorizacao";
import { paraAgendamentoDTO, type AgendamentoDTO, type Ator } from "../dtos";

export interface AcaoSobreAgendamentoInput {
  readonly ator: Ator;
  readonly agendamentoId: string;
}

export class ConfirmarPresenca {
  constructor(private readonly deps: { readonly agendamentos: AgendamentoRepository; readonly relogio: Relogio }) {}

  async execute(input: AcaoSobreAgendamentoInput): Promise<AgendamentoDTO> {
    const agendamento = await carregarAutorizado(this.deps.agendamentos, input.ator, input.agendamentoId);
    agendamento.confirmarPresenca(this.deps.relogio);
    await this.deps.agendamentos.salvar(agendamento);
    return paraAgendamentoDTO(agendamento);
  }
}
