import type { TipoProcedimento } from "@/domain/entities/ProcedimentoAgendado";
import type { Ator } from "../dtos";
import type { Cenario } from "../__fakes__/cenario";
import { AgendarConsulta } from "./AgendarConsulta";

export function agendarConsulta(c: Cenario) {
  return new AgendarConsulta({
    agendamentos: c.agendamentos,
    profissionais: c.profissionais,
    usuarios: c.usuarios,
    relogio: c.relogio,
    assinador: c.assinador,
    ids: c.ids,
  });
}

export function agendar(
  c: Cenario,
  opcoes: Partial<{ ator: Ator; data: string; hora: string; profissionalId: string; procedimentos: TipoProcedimento[]; pacienteId: string }> = {},
) {
  return agendarConsulta(c).execute({
    ator: opcoes.ator ?? c.atores.paciente1,
    pacienteId: opcoes.pacienteId,
    profissionalId: opcoes.profissionalId ?? "prof-1",
    data: opcoes.data ?? "2026-12-02",
    hora: opcoes.hora ?? "10:00",
    procedimentos: opcoes.procedimentos ?? ["CONSULTA"],
  });
}
