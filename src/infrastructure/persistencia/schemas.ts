import { z } from "zod";

/** DTOs de persistência (formato gravado no localStorage / trafegado via HTTP). */
export const ProcedimentoPersistidoSchema = z.object({
  id: z.string().min(1),
  tipo: z.enum(["CONSULTA", "EXAME"]),
  valorCentavos: z.number().int().nonnegative(),
});

export const AgendamentoPersistidoSchema = z.object({
  id: z.string().min(1),
  pacienteId: z.string().min(1),
  profissionalId: z.string().min(1),
  data: z.string(),
  hora: z.string(),
  estado: z.enum(["AGENDADO", "CONFIRMADO", "REALIZADO", "CANCELADO", "FALTOU"]),
  reagendamentos: z.number().int().min(0),
  procedimentos: z.array(ProcedimentoPersistidoSchema),
  comprovante: z.string().nullable(),
  pedidoMedico: z
    .object({ nome: z.string(), tipo: z.string(), tamanhoEmBytes: z.number().int().positive() })
    .nullable(),
  taxaReagendamentoCentavos: z.number().int().nonnegative().nullable(),
  taxaEncerramentoCentavos: z.number().int().nonnegative().nullable(),
});
export type AgendamentoPersistido = z.infer<typeof AgendamentoPersistidoSchema>;

export const ProfissionalPersistidoSchema = z.object({
  id: z.string().min(1),
  nome: z.string(),
  especialidade: z.string(),
  valorConsultaCentavos: z.number().int().nonnegative(),
  valorExameCentavos: z.number().int().nonnegative(),
});
export type ProfissionalPersistido = z.infer<typeof ProfissionalPersistidoSchema>;

export const UsuarioPersistidoSchema = z.object({
  id: z.string().min(1),
  nome: z.string(),
  email: z.string(),
  cpf: z.string(),
  perfil: z.enum(["paciente", "recepcionista"]),
  senhaHash: z.string(),
});
export type UsuarioPersistido = z.infer<typeof UsuarioPersistidoSchema>;

export const NotificacaoPersistidaSchema = z.object({
  id: z.string(),
  destinatarioId: z.string(),
  mensagem: z.string(),
  criadaEm: z.string(),
});

export const SessaoSchema = z.object({
  usuarioId: z.string().min(1),
  nome: z.string(),
  email: z.string(),
  perfil: z.enum(["paciente", "recepcionista"]),
});
