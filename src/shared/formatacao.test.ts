import { describe, expect, it } from "vitest";
import { formatarCentavos, formatarData, formatarDataHora } from "./formatacao";

describe("formatação pt-BR", () => {
  it("exibe AAAA-MM-DD como DD/MM/AAAA", () => {
    expect(formatarData("2026-12-01")).toBe("01/12/2026");
    expect(formatarData("invalida")).toBe("invalida");
  });

  it("exibe data e hora no fuso de São Paulo", () => {
    expect(formatarDataHora("2026-12-01T12:00:00.000Z")).toBe("01/12/2026, 09:00");
  });

  it("formata centavos em reais", () => {
    expect(formatarCentavos(4500)).toBe("R$ 45,00");
  });
});
