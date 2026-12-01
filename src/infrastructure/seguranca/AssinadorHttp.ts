import { z } from "zod";
import type { Assinador } from "@/domain/ports/Assinador";
import { ErroHttp, RespostaInvalidaError, type FetchLike } from "../http/ClienteHttp";

const AssinaturaSchema = z.object({ assinatura: z.string().regex(/^[0-9a-f]{64}$/) });
const ValidoSchema = z.object({ valido: z.boolean() });

/** Assinador do cliente: delega aos Route Handlers /api/assinatura (o segredo fica só no servidor). */
export class AssinadorHttp implements Assinador {
  constructor(private readonly fetchFn: FetchLike = (url, init) => fetch(url, init)) {}

  async assinar(corpo: string): Promise<string> {
    return (await this.post("/api/assinatura", { corpo }, AssinaturaSchema)).assinatura;
  }

  async verificar(corpo: string, assinatura: string): Promise<boolean> {
    return (await this.post("/api/assinatura/verificar", { corpo, assinatura }, ValidoSchema)).valido;
  }

  private async post<T>(caminho: string, corpo: unknown, schema: z.ZodType<T>): Promise<T> {
    const res = await this.fetchFn(caminho, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
    if (!res.ok) throw new ErroHttp(res.status, "POST", caminho);
    const r = schema.safeParse(await res.json().catch(() => undefined));
    if (!r.success) throw new RespostaInvalidaError(caminho);
    return r.data;
  }
}
