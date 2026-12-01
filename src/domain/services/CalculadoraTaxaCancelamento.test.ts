import { describe, expect, it } from "vitest";
import { RelogioFixo } from "../__fakes__/RelogioFixo";
import { Dinheiro } from "../value-objects/Dinheiro";
import { Horario } from "../value-objects/Horario";
import { CalculadoraTaxaCancelamento } from "./CalculadoraTaxaCancelamento";
import { CalculadoraTaxaFalta } from "./CalculadoraTaxaFalta";

const relogio = new RelogioFixo(); // 2026-12-01 09:00 -03:00
const calc = new CalculadoraTaxaCancelamento();

describe("CalculadoraTaxaCancelamento (relógio fixo em 2026-12-01 09:00)", () => {
  it.each([
    [15000, "2026-12-02", "08:00", 4500, "23h → 30% de R$ 150,00 = R$ 45,00"],
    [8000, "2026-12-02", "08:00", 2400, "23h → 30% de R$ 80,00 = R$ 24,00"],
    [15000, "2026-12-02", "10:00", 0, "25h → sem taxa"],
    [15000, "2026-12-02", "09:00", 0, "exatamente 24h → sem taxa (decisão 1A)"],
    [3333, "2026-12-02", "08:00", 999, "30% de R$ 33,33 = 999,9 → Math.floor = 999 (decisão 2B)"],
  ])("valor %i em %s %s cobra %i (%s)", (centavos, data, hora, esperado) => {
    const taxa = calc.calcular(Dinheiro.create(centavos), Horario.create(data, hora), relogio);
    expect(taxa.centavos).toBe(esperado);
  });

  it("expõe a taxa formatada em pt-BR", () => {
    expect(calc.calcular(Dinheiro.create(15000), Horario.create("2026-12-02", "08:00"), relogio).formatar()).toBe("R$ 45,00");
  });
});

describe("CalculadoraTaxaFalta (decisão 4: 50% com Math.floor)", () => {
  it.each([
    [15000, 7500],
    [3333, 1666],
  ])("valor %i cobra %i", (centavos, esperado) => {
    expect(new CalculadoraTaxaFalta().calcular(Dinheiro.create(centavos)).centavos).toBe(esperado);
  });
});
