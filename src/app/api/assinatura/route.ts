import { assinarHmac, lerSegredo, SegredoAusenteError } from "@/infrastructure/seguranca/hmac";
import { erro, lerJson, PedidoAssinaturaSchema } from "./esquemas";

/** POST { corpo } → { assinatura } (HMAC-SHA256, hex minúsculo). */
export async function POST(req: Request): Promise<Response> {
  const pedido = PedidoAssinaturaSchema.safeParse(await lerJson(req));
  if (!pedido.success) return erro(400, 'Envie um JSON no formato { "corpo": string }.');
  try {
    return Response.json({ assinatura: assinarHmac(lerSegredo(), pedido.data.corpo) });
  } catch (e) {
    if (e instanceof SegredoAusenteError) return erro(500, e.message);
    throw e;
  }
}
