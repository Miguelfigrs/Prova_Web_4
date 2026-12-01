import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import { carregarAutorizado } from "../autorizacao";
import { paraAgendamentoDTO, type ResultadoComTaxaDTO } from "../dtos";
import { avisarPaciente, type DepsAviso } from "../notificacao";
import type { AcaoSobreAgendamentoInput } from "./ConfirmarPresenca";

export class CancelarAgendamento {
  constructor(private readonly deps: DepsAviso & { readonly agendamentos: AgendamentoRepository }) {}

  async execute(input: AcaoSobreAgendamentoInput): Promise<ResultadoComTaxaDTO> {
    const agendamento = await carregarAutorizado(this.deps.agendamentos, input.ator, input.agendamentoId);
    const taxa = agendamento.cancelar(this.deps.relogio);
    await this.deps.agendamentos.salvar(agendamento);
    await avisarPaciente(this.deps, agendamento, `cancelado. Taxa de cancelamento: ${taxa.formatar()}.`);
    return { agendamento: paraAgendamentoDTO(agendamento), taxaCentavos: taxa.centavos, taxaFormatada: taxa.formatar() };
  }
}
