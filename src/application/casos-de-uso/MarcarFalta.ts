import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import { carregarAutorizado } from "../autorizacao";
import { paraAgendamentoDTO, type ResultadoComTaxaDTO } from "../dtos";
import { avisarPaciente, type DepsAviso } from "../notificacao";
import type { AcaoSobreAgendamentoInput } from "./ConfirmarPresenca";

/** Somente recepcionista; só após o horário (regra no agregado). */
export class MarcarFalta {
  constructor(private readonly deps: DepsAviso & { readonly agendamentos: AgendamentoRepository }) {}

  async execute(input: AcaoSobreAgendamentoInput): Promise<ResultadoComTaxaDTO> {
    const agendamento = await carregarAutorizado(this.deps.agendamentos, input.ator, input.agendamentoId, true);
    const taxa = agendamento.marcarFalta(this.deps.relogio);
    await this.deps.agendamentos.salvar(agendamento);
    await avisarPaciente(this.deps, agendamento, `falta registrada. Taxa de falta: ${taxa.formatar()}.`);
    return { agendamento: paraAgendamentoDTO(agendamento), taxaCentavos: taxa.centavos, taxaFormatada: taxa.formatar() };
  }
}
