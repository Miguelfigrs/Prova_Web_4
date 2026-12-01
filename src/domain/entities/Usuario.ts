import { UsuarioInvalidoError } from "../erros";
import type { Cpf } from "../value-objects/Cpf";

export type Perfil = "paciente" | "recepcionista";

export interface DadosUsuario {
  readonly id: string;
  readonly nome: string;
  readonly email: string;
  readonly cpf: Cpf;
  readonly perfil: Perfil;
  readonly senhaHash: string;
}

export class Usuario {
  private constructor(
    readonly id: string,
    readonly nome: string,
    readonly email: string,
    readonly cpf: Cpf,
    readonly perfil: Perfil,
    readonly senhaHash: string,
  ) {
    Object.freeze(this);
  }

  static create(dados: DadosUsuario): Usuario {
    const email = dados.email.trim().toLowerCase();
    if (!dados.id || !dados.nome.trim() || !/^[^\s@]+@[^\s@]+$/.test(email) || !dados.senhaHash) {
      throw new UsuarioInvalidoError();
    }
    return new Usuario(dados.id, dados.nome.trim(), email, dados.cpf, dados.perfil, dados.senhaHash);
  }

  ehRecepcionista(): boolean {
    return this.perfil === "recepcionista";
  }
}
