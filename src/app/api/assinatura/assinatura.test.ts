// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as assinar } from "./route";
import { POST as verificar } from "./verificar/route";

const VETOR = "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843";
const req = (url: string, corpo: unknown) =>
  new Request(`http://localhost${url}`, { method: "POST", headers: { "content-type": "application/json" }, body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) });

describe("Route Handlers /api/assinatura (HMAC-SHA256)", () => {
  const original = process.env.ASSINATURA_SECRET;
  beforeEach(() => {
    process.env.ASSINATURA_SECRET = "Jefe";
  });
  afterEach(() => {
    process.env.ASSINATURA_SECRET = original;
  });

  it("assina o vetor de conferência Jefe / 'what do ya want for nothing?' em hex minúsculo", async () => {
    const res = await assinar(req("/api/assinatura", { corpo: "what do ya want for nothing?" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ assinatura: VETOR });
  });

  it("verifica assinatura válida e recusa adulterada", async () => {
    const ok = await verificar(req("/api/assinatura/verificar", { corpo: "what do ya want for nothing?", assinatura: VETOR }));
    expect(await ok.json()).toEqual({ valido: true });
    const adulterado = await verificar(req("/api/assinatura/verificar", { corpo: "what do ya want for nothing!", assinatura: VETOR }));
    expect(await adulterado.json()).toEqual({ valido: false });
    const tamanhoErrado = await verificar(req("/api/assinatura/verificar", { corpo: "x", assinatura: "abc" }));
    expect(await tamanhoErrado.json()).toEqual({ valido: false });
  });

  it.each([["{nao-json"], [{}], [{ corpo: 1 }], [{ corpo: "x".repeat(10_001) }]])("retorna 400 para corpo malformado %#", async (corpo) => {
    expect((await assinar(req("/api/assinatura", corpo))).status).toBe(400);
    expect((await verificar(req("/api/assinatura/verificar", corpo))).status).toBe(400);
  });

  it("retorna 500 com erro claro quando ASSINATURA_SECRET está ausente", async () => {
    delete process.env.ASSINATURA_SECRET;
    const res = await assinar(req("/api/assinatura", { corpo: "abc" }));
    expect(res.status).toBe(500);
    expect((await res.json()).erro).toMatch(/ASSINATURA_SECRET/);
  });
});
