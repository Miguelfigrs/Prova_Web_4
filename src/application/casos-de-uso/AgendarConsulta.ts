import { Agendamento } from "@/domain/entities/Agendamento";
import { ProcedimentoAgendado, type TipoProcedimento } from "@/domain/entities/ProcedimentoAgendado";
import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import type { Assinador } from "@/domain/ports/Assinador";
import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import type { Relogio } from "@/domain/ports/Relogio";
import type { UsuarioRepository } from "@/domain/ports/UsuarioRepository";
import { ValidadorConflitoDeAgenda } from "@/domain/services/ValidadorConflitoDeAgenda";
import { Horario } from "@/domain/value-objects/Horario";
import { emitirComprovante } from "../comprovante";
import { paraAgendamentoDTO, type AgendamentoDTO, type Ator } from "../dtos";
import { AcessoNegadoError, DadosInvalidosError, NaoEncontradoError } from "../erros";
import type { GeradorDeId } from "../ports/GeradorDeId";

export interface AgendarConsultaInput {
  readonly ator: Ator;
  /** Obrigatório quando o ator é recepcionista (agenda em nome do paciente). */
  readonly pacienteId?: string;
  readonly profissionalId: string;
  readonly data: string;
  readonly hora: string;
  readonly procedimentos: readonly TipoProcedimento[];
}

export class AgendarConsulta {
  private readonly validador = new ValidadorConflitoDeAgenda();

  constructor(
    private readonly deps: {
      readonly agendamentos: AgendamentoRepository;
      readonly profissionais: ProfissionalRepository;
      readonly usuarios: UsuarioRepository;
      readonly relogio: Relogio;
      readonly assinador: Assinador;
      readonly ids: GeradorDeId;
    },
  ) {}

  async execute(input: AgendarConsultaInput): Promise<AgendamentoDTO> {
    const pacienteId = this.resolverPaciente(input);
    const paciente = await this.deps.usuarios.buscarPorId(pacienteId);
    if (!paciente) throw new NaoEncontradoError("Paciente");
    if (paciente.perfil !== "paciente") throw new DadosInvalidosError("Selecione um paciente válido.");

    const profissional = await this.deps.profissionais.buscarPorId(input.profissionalId);
    if (!profissional) throw new NaoEncontradoError("Profissional");

    const horario = Horario.create(input.data, input.hora);
    const existentes = await this.deps.agendamentos.listar({ profissionalId: profissional.id, data: horario.data });
    this.validador.garantirLivre(existentes, profissional.id, horario);

    const agendamento = Agendamento.agendar({
      id: this.deps.ids.gerar(),
      pacienteId,
      profissionalId: profissional.id,
      horario,
      procedimentos: input.procedimentos.map((tipo) =>
        ProcedimentoAgendado.create({ id: this.deps.ids.gerar(), tipo, valor: profissional.precoDe(tipo) }),
      ),
      relogio: this.deps.relogio,
    });
    await emitirComprovante(agendamento, paciente.cpf, this.deps.assinador);
    await this.deps.agendamentos.salvar(agendamento);
    return paraAgendamentoDTO(agendamento);
  }

  private resolverPaciente(input: AgendarConsultaInput): string {
    if (input.ator.perfil === "recepcionista") {
      if (!input.pacienteId) throw new DadosInvalidosError("Selecione o paciente do agendamento.");
      return input.pacienteId;
    }
    if (input.pacienteId && input.pacienteId !== input.ator.usuarioId) throw new AcessoNegadoError();
    return input.ator.usuarioId;
  }
}
