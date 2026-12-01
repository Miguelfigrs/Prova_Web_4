import type { UsuarioRepository } from "@/domain/ports/UsuarioRepository";
import { garantirRecepcionista } from "../autorizacao";
import type { Ator } from "../dtos";

export interface PacienteResumoDTO {
  readonly id: string;
  readonly nome: string;
  readonly cpfMascarado: string;
}

/** Somente recepcionista: pacientes para agendar em nome deles (CPF sempre mascarado). */
export class ListarPacientes {
  constructor(private readonly deps: { readonly usuarios: UsuarioRepository }) {}

  async execute(input: { readonly ator: Ator }): Promise<readonly PacienteResumoDTO[]> {
    garantirRecepcionista(input.ator);
    const usuarios = await this.deps.usuarios.listar();
    return usuarios
      .filter((u) => u.perfil === "paciente")
      .map((u) => Object.freeze({ id: u.id, nome: u.nome, cpfMascarado: u.cpf.mascarado() }))
      .sort((a, b) => a.id.localeCompare(b.id));
  }
}
