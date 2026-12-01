export interface HashDeSenha {
  gerar(senha: string): Promise<string>;
  verificar(senha: string, hashArmazenado: string): Promise<boolean>;
}
