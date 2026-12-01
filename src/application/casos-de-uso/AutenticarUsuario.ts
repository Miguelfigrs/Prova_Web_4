import type { HashDeSenha } from "@/domain/ports/HashDeSenha";
import type { UsuarioRepository } from "@/domain/ports/UsuarioRepository";
import type { SessaoDTO } from "../dtos";
import { CredenciaisInvalidasError } from "../erros";

export interface AutenticarUsuarioInput {
  readonly email: string;
  readonly senha: string;
}

export class AutenticarUsuario {
  constructor(private readonly deps: { readonly usuarios: UsuarioRepository; readonly hash: HashDeSenha }) {}

  async execute(input: AutenticarUsuarioInput): Promise<SessaoDTO> {
    const usuario = await this.deps.usuarios.buscarPorEmail(input.email.trim().toLowerCase());
    // Mensagem idêntica para e-mail inexistente e senha errada (não revela quem existe).
    if (!usuario || !(await this.deps.hash.verificar(input.senha, usuario.senhaHash))) {
      throw new CredenciaisInvalidasError();
    }
    return Object.freeze({ usuarioId: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil });
  }
}
