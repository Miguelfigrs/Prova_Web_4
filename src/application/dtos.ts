import type { Agendamento, EstadoAgendamento } from "@/domain/entities/Agendamento";
import type { Perfil } from "@/domain/entities/Usuario";
import type { TipoProcedimento } from "@/domain/entities/ProcedimentoAgendado";
import type { Profissional } from "@/domain/entities/Profissional";
import type { DadosPedidoMedico } from "@/domain/value-objects/PedidoMedico";

/** Quem está executando o caso de uso (vem da sessão). */
export interface Ator {
  readonly usuarioId: string;
  readonly perfil: Perfil;
}

export interface SessaoDTO {
  readonly usuarioId: string;
  readonly nome: string;
  readonly email: string;
  readonly perfil: Perfil;
}

export interface ProfissionalDTO {
  readonly id: string;
  readonly nome: string;
  readonly especialidade: string;
  readonly valorConsultaCentavos: number;
  readonly valorExameCentavos: number;
}

export interface AgendamentoDTO {
  readonly id: string;
  readonly pacienteId: string;
  readonly profissionalId: string;
  readonly data: string;
  readonly hora: string;
  readonly estado: EstadoAgendamento;
  readonly reagendamentos: number;
  readonly procedimentos: readonly { readonly id: string; readonly tipo: TipoProcedimento; readonly valorCentavos: number }[];
  readonly valorTotalCentavos: number;
  readonly comprovante: string | null;
  readonly pedidoMedico: DadosPedidoMedico | null;
  readonly taxaReagendamentoCentavos: number | null;
  readonly taxaEncerramentoCentavos: number | null;
}

export interface AgendamentoDetalheDTO extends AgendamentoDTO {
  readonly profissionalNome: string;
  readonly especialidade: string;
  readonly pacienteNome: string;
  readonly pacienteCpfMascarado: string;
}

export interface ResultadoComTaxaDTO {
  readonly agendamento: AgendamentoDTO;
  readonly taxaCentavos: number;
  readonly taxaFormatada: string;
}

export interface DadosComprovanteDTO {
  readonly id: string;
  readonly profissionalId: string;
  readonly data: string;
  readonly hora: string;
  readonly cpfMascarado: string;
}

export function paraAgendamentoDTO(a: Agendamento): AgendamentoDTO {
  return Object.freeze({ ...a.paraSnapshot(), valorTotalCentavos: a.valorTotal().centavos });
}

export function paraProfissionalDTO(p: Profissional): ProfissionalDTO {
  return Object.freeze({
    id: p.id,
    nome: p.nome,
    especialidade: p.especialidade,
    valorConsultaCentavos: p.valorConsulta.centavos,
    valorExameCentavos: p.valorExame.centavos,
  });
}
