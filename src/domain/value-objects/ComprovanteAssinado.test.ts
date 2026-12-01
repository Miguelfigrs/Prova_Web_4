import { describe, expect, it } from "vitest";
import { ComprovanteInvalidoError } from "../erros";
import { ComprovanteAssinado } from "./ComprovanteAssinado";

const ASSINATURA = "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843";

describe("ComprovanteAssinado", () => {
  it("aceita o formato <corpo>.<assinatura> com corpo base64url e assinatura hex minúscula", () => {
    const c = ComprovanteAssinado.create(`eyJpZCI6ImExIn0.${ASSINATURA}`);
    expect(c.corpo).toBe("eyJpZCI6ImExIn0");
    expect(c.assinatura).toBe(ASSINATURA);
    expect(c.codigo).toBe(`eyJpZCI6ImExIn0.${ASSINATURA}`);
  });

  it("monta a partir das partes", () => {
    expect(ComprovanteAssinado.de("abc", ASSINATURA).codigo).toBe(`abc.${ASSINATURA}`);
  });

  it.each([
    ["sem-ponto"],
    [`.${ASSINATURA}`],
    ["abc."],
    [`abc.${ASSINATURA.toUpperCase()}`],
    ["abc.1234"],
    [`a+b.${ASSINATURA}`],
    [`a.b.${ASSINATURA}`],
  ])("recusa %s", (codigo) => {
    expect(() => ComprovanteAssinado.create(codigo)).toThrow(ComprovanteInvalidoError);
  });
});
