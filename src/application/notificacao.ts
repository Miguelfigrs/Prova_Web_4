import type { Agendamento } from "@/domain/entities/Agendamento";
import type { Notificador } from "@/domain/ports/Notificador";
import type { Relogio } from "@/domain/ports/Relogio";
import type { UsuarioRepository } from "@/domain/ports/UsuarioRepository";
import type { GeradorDeId } from "./ports/GeradorDeId";

export interface DepsAviso {
  readonly usuarios: UsuarioRepository;
  readonly notificador: Notificador;
  readonly relogio: Relogio;
  readonly ids: GeradorDeId;
}

function dataBr(data: string): string {
  const [a, m, d] = data.split("-");
  return `${d}/${m}/${a}`;
}

/** Envia aviso ao paciente. Nunca inclui CPF completo — só o mascarado. */
export async function avisarPaciente(deps: DepsAviso, agendamento: Agendamento, texto: string): Promise<void> {
  const paciente = await deps.usuarios.buscarPorId(agendamento.pacienteId);
  const cpf = paciente ? ` (CPF ${paciente.cpf.mascarado()})` : "";
  const quando = `${dataBr(agendamento.horario.data)} às ${agendamento.horario.hora}`;
  await deps.notificador.notificar({
    id: deps.ids.gerar(),
    destinatarioId: agendamento.pacienteId,
    mensagem: `Paciente${cpf}: agendamento de ${quando} — ${texto}`,
    criadaEm: deps.relogio.agora().toISOString(),
  });
}
