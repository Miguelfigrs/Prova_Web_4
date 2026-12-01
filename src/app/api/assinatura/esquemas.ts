import { z } from "zod";

export const CORPO_MAXIMO = 10_000;
export const PedidoAssinaturaSchema = z.object({ corpo: z.string().min(1).max(CORPO_MAXIMO) });
export const PedidoVerificacaoSchema = PedidoAssinaturaSchema.extend({ assinatura: z.string().max(256) });

export async function lerJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}

export const erro = (status: number, mensagem: string) => Response.json({ erro: mensagem }, { status });
