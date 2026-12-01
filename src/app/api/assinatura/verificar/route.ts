import { lerSegredo, SegredoAusenteError, verificarHmac } from "@/infrastructure/seguranca/hmac";
import { erro, lerJson, PedidoVerificacaoSchema } from "../esquemas";

/** POST { corpo, assinatura } → { valido } com comparação em tempo constante. */
export async function POST(req: Request): Promise<Response> {
  const pedido = PedidoVerificacaoSchema.safeParse(await lerJson(req));
  if (!pedido.success) return erro(400, 'Envie um JSON no formato { "corpo": string, "assinatura": string }.');
  try {
    return Response.json({ valido: verificarHmac(lerSegredo(), pedido.data.corpo, pedido.data.assinatura) });
  } catch (e) {
    if (e instanceof SegredoAusenteError) return erro(500, e.message);
    throw e;
  }
}
