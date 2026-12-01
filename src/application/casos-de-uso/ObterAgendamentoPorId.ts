import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import type { UsuarioRepository } from "@/domain/ports/UsuarioRepository";
import { carregarAutorizado } from "../autorizacao";
import { paraAgendamentoDTO, type AgendamentoDetalheDTO } from "../dtos";
import type { AcaoSobreAgendamentoInput } from "./ConfirmarPresenca";

export class ObterAgendamentoPorId {
  constructor(
    private readonly deps: {
      readonly agendamentos: AgendamentoRepository;
      readonly usuarios: UsuarioRepository;
      readonly profissionais: ProfissionalRepository;
    },
  ) {}

  async execute(input: AcaoSobreAgendamentoInput): Promise<AgendamentoDetalheDTO> {
    const agendamento = await carregarAutorizado(this.deps.agendamentos, input.ator, input.agendamentoId);
    const [paciente, profissional] = await Promise.all([
      this.deps.usuarios.buscarPorId(agendamento.pacienteId),
      this.deps.profissionais.buscarPorId(agendamento.profissionalId),
    ]);
    return Object.freeze({
      ...paraAgendamentoDTO(agendamento),
      profissionalNome: profissional?.nome ?? "Profissional removido",
      especialidade: profissional?.especialidade ?? "-",
      pacienteNome: paciente?.nome ?? "Paciente removido",
      pacienteCpfMascarado: paciente?.cpf.mascarado() ?? "***.***.***-**",
    });
  }
}
