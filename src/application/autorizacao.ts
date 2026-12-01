import type { Agendamento } from "@/domain/entities/Agendamento";
import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import type { Ator } from "./dtos";
import { AcessoNegadoError, NaoEncontradoError } from "./erros";

export function garantirRecepcionista(ator: Ator): void {
  if (ator.perfil !== "recepcionista") throw new AcessoNegadoError();
}

export function garantirDonoOuRecepcionista(ator: Ator, agendamento: Agendamento): void {
  if (ator.perfil !== "recepcionista" && agendamento.pacienteId !== ator.usuarioId) throw new AcessoNegadoError();
}

/** Carrega o agendamento e já verifica dono/perfil (404 antes de 403). */
export async function carregarAutorizado(
  repo: AgendamentoRepository,
  ator: Ator,
  agendamentoId: string,
  somenteRecepcionista = false,
): Promise<Agendamento> {
  if (somenteRecepcionista) garantirRecepcionista(ator);
  const agendamento = await repo.buscarPorId(agendamentoId);
  if (!agendamento) throw new NaoEncontradoError("Agendamento");
  garantirDonoOuRecepcionista(ator, agendamento);
  return agendamento;
}
