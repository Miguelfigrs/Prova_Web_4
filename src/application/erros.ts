/** Erros da camada de aplicação (mesmo padrão de exceção tipada do domínio — decisão 5A). */
export class ErroDeAplicacao extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = new.target.name;
  }
}
export class AcessoNegadoError extends ErroDeAplicacao {
  constructor() {
    super("Acesso negado.");
  }
}
export class NaoEncontradoError extends ErroDeAplicacao {
  constructor(recurso = "Registro") {
    super(`${recurso} não encontrado.`);
  }
}
export class CredenciaisInvalidasError extends ErroDeAplicacao {
  constructor() {
    super("Credenciais inválidas.");
  }
}
export class DadosInvalidosError extends ErroDeAplicacao {}
