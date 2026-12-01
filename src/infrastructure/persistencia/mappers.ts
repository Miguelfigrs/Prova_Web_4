import { Agendamento } from "@/domain/entities/Agendamento";
import { Profissional } from "@/domain/entities/Profissional";
import { Usuario } from "@/domain/entities/Usuario";
import { Cpf } from "@/domain/value-objects/Cpf";
import { Dinheiro } from "@/domain/value-objects/Dinheiro";
import type { AgendamentoPersistido, ProfissionalPersistido, UsuarioPersistido } from "./schemas";

export const AgendamentoMapper = {
  paraPersistencia: (a: Agendamento): AgendamentoPersistido => ({
    ...a.paraSnapshot(),
    procedimentos: [...a.paraSnapshot().procedimentos],
  }),
  paraDominio: (dto: AgendamentoPersistido): Agendamento => Agendamento.reconstituir(dto),
};

export const ProfissionalMapper = {
  paraPersistencia: (p: Profissional): ProfissionalPersistido => ({
    id: p.id,
    nome: p.nome,
    especialidade: p.especialidade,
    valorConsultaCentavos: p.valorConsulta.centavos,
    valorExameCentavos: p.valorExame.centavos,
  }),
  paraDominio: (dto: ProfissionalPersistido): Profissional =>
    Profissional.create({
      id: dto.id,
      nome: dto.nome,
      especialidade: dto.especialidade,
      valorConsulta: Dinheiro.create(dto.valorConsultaCentavos),
      valorExame: Dinheiro.create(dto.valorExameCentavos),
    }),
};

export const UsuarioMapper = {
  paraPersistencia: (u: Usuario): UsuarioPersistido => ({
    id: u.id,
    nome: u.nome,
    email: u.email,
    cpf: u.cpf.valor,
    perfil: u.perfil,
    senhaHash: u.senhaHash,
  }),
  paraDominio: (dto: UsuarioPersistido): Usuario =>
    Usuario.create({ ...dto, cpf: Cpf.create(dto.cpf) }),
};

/** Converte uma lista de DTOs descartando os que violam invariantes do domínio. */
export function mapearSeguro<D, E>(itens: readonly D[], mapear: (d: D) => E): E[] {
  const saida: E[] = [];
  for (const item of itens) {
    try {
      saida.push(mapear(item));
    } catch {
      console.warn("[av04] registro inválido ignorado na leitura do armazenamento.");
    }
  }
  return saida;
}
