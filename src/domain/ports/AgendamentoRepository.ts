import type { Agendamento } from "../entities/Agendamento";

export interface FiltroAgendamentos {
  readonly pacienteId?: string;
  readonly profissionalId?: string;
  readonly data?: string;
}

export interface AgendamentoRepository {
  salvar(agendamento: Agendamento): Promise<void>;
  buscarPorId(id: string): Promise<Agendamento | null>;
  listar(filtro?: FiltroAgendamentos): Promise<readonly Agendamento[]>;
}
