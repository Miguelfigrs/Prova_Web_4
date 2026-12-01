import type { z } from "zod";

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

/** Status HTTP fora de 2xx. */
export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    readonly metodo: string,
    readonly caminho: string,
  ) {
    super(`Falha na comunicação com o servidor (HTTP ${status}).`);
    this.name = "ErroHttp";
  }
}

/** Resposta 2xx que não respeita o contrato (validação Zod). */
export class RespostaInvalidaError extends Error {
  constructor(readonly caminho: string) {
    super("O servidor respondeu em um formato inesperado.");
    this.name = "RespostaInvalidaError";
  }
}

export class ClienteHttp {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: FetchLike = (url, init) => fetch(url, init),
  ) {}

  async get<T>(caminho: string, schema: z.ZodType<T>): Promise<T> {
    const res = await this.enviar("GET", caminho);
    return this.validar(res, caminho, schema);
  }

  async post(caminho: string, corpo: unknown): Promise<void> {
    await this.enviar("POST", caminho, corpo);
  }

  private async enviar(metodo: string, caminho: string, corpo?: unknown): Promise<Response> {
    const res = await this.fetchFn(`${this.baseUrl.replace(/\/$/, "")}${caminho}`, {
      method: metodo,
      headers: { accept: "application/json", ...(corpo === undefined ? {} : { "content-type": "application/json" }) },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    if (!res.ok) throw new ErroHttp(res.status, metodo, caminho);
    return res;
  }

  private async validar<T>(res: Response, caminho: string, schema: z.ZodType<T>): Promise<T> {
    const json: unknown = await res.json().catch(() => undefined);
    const r = schema.safeParse(json);
    if (!r.success) throw new RespostaInvalidaError(caminho);
    return r.data;
  }
}
