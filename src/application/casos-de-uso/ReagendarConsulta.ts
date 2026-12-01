import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import type { Assinador } from "@/domain/ports/Assinador";
import { ValidadorConflitoDeAgenda } from "@/domain/services/ValidadorConflitoDeAgenda";
import { Horario } from "@/domain/value-objects/Horario";
import { carregarAutorizado } from "../autorizacao";
import { emitirComprovante } from "../comprovante";
import { paraAgendamentoDTO, type ResultadoComTaxaDTO } from "../dtos";
import { NaoEncontradoError } from "../erros";
import { avisarPaciente, type DepsAviso } from "../notificacao";
import type { AcaoSobreAgendamentoInput } from "./ConfirmarPresenca";

export interface ReagendarConsultaInput extends AcaoSobreAgendamentoInput {
  readonly data: string;
  readonly hora: string;
}

export class ReagendarConsulta {
  private readonly validador = new ValidadorConflitoDeAgenda();

  constructor(
    private readonly deps: DepsAviso & { readonly agendamentos: AgendamentoRepository; readonly assinador: Assinador },
  ) {}

  async execute(input: ReagendarConsultaInput): Promise<ResultadoComTaxaDTO> {
    const agendamento = await carregarAutorizado(this.deps.agendamentos, input.ator, input.agendamentoId);
    const novoHorario = Horario.create(input.data, input.hora);
    const existentes = await this.deps.agendamentos.listar({ profissionalId: agendamento.profissionalId, data: novoHorario.data });
    this.validador.garantirLivre(existentes, agendamento.profissionalId, novoHorario, agendamento.id);

    const taxa = agendamento.reagendar(novoHorario, this.deps.relogio);
    const paciente = await this.deps.usuarios.buscarPorId(agendamento.pacienteId);
    if (!paciente) throw new NaoEncontradoError("Paciente");
    await emitirComprovante(agendamento, paciente.cpf, this.deps.assinador);
    await this.deps.agendamentos.salvar(agendamento);
    await avisarPaciente(this.deps, agendamento, `reagendado. Taxa de reagendamento: ${taxa.formatar()}.`);
    return { agendamento: paraAgendamentoDTO(agendamento), taxaCentavos: taxa.centavos, taxaFormatada: taxa.formatar() };
  }
}
