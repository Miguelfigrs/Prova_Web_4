import type { Agendamento } from "../entities/Agendamento";
import { ConflitoDeAgendaError } from "../erros";
import type { Relogio } from "../ports/Relogio";
import { Horario } from "../value-objects/Horario";

/** Um profissional não pode ter dois agendamentos ativos no mesmo slot. */
export class ValidadorConflitoDeAgenda {
  estaLivre(
    existentes: readonly Agendamento[],
    profissionalId: string,
    horario: Horario,
    ignorarAgendamentoId?: string,
  ): boolean {
    return !existentes.some(
      (a) =>
        a.id !== ignorarAgendamentoId &&
        a.profissionalId === profissionalId &&
        a.estaAtivo() &&
        a.horario.igual(horario),
    );
  }

  garantirLivre(
    existentes: readonly Agendamento[],
    profissionalId: string,
    horario: Horario,
    ignorarAgendamentoId?: string,
  ): void {
    if (!this.estaLivre(existentes, profissionalId, horario, ignorarAgendamentoId)) throw new ConflitoDeAgendaError();
  }

  /** Slots futuros do dia sem agendamento ativo do profissional. */
  horariosLivres(existentes: readonly Agendamento[], profissionalId: string, data: string, relogio: Relogio): Horario[] {
    const agora = relogio.agora().getTime();
    return Horario.slotsDoDia(data).filter(
      (h) => h.instante() > agora && this.estaLivre(existentes, profissionalId, h),
    );
  }
}
