import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import { PedidoMedico, type DadosArquivo } from "@/domain/value-objects/PedidoMedico";
import { carregarAutorizado } from "../autorizacao";
import { paraAgendamentoDTO, type AgendamentoDTO } from "../dtos";
import type { AcaoSobreAgendamentoInput } from "./ConfirmarPresenca";

export interface AnexarPedidoMedicoInput extends AcaoSobreAgendamentoInput {
  readonly arquivo: DadosArquivo;
}

export class AnexarPedidoMedico {
  constructor(private readonly deps: { readonly agendamentos: AgendamentoRepository }) {}

  async execute(input: AnexarPedidoMedicoInput): Promise<AgendamentoDTO> {
    const agendamento = await carregarAutorizado(this.deps.agendamentos, input.ator, input.agendamentoId);
    agendamento.anexarPedidoMedico(PedidoMedico.create(input.arquivo));
    await this.deps.agendamentos.salvar(agendamento);
    return paraAgendamentoDTO(agendamento);
  }
}
