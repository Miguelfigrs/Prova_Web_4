/** Assina/verifica um corpo. O domínio nunca conhece o segredo. */
export interface Assinador {
  assinar(corpo: string): Promise<string>;
  verificar(corpo: string, assinatura: string): Promise<boolean>;
}
