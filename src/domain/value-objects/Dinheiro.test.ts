import { describe, expect, it } from "vitest";
import { DinheiroInvalidoError } from "../erros";
import { Dinheiro } from "./Dinheiro";

describe("Dinheiro", () => {
  it("R$ 19,90 * 3 resulta em 5970 centavos", () => {
    const valor = Dinheiro.deReais(19.9).multiplicar(3);
    expect(valor.centavos).toBe(5970);
    expect(valor.formatar()).toBe("R$ 59,70");
  });

  it.each([
    [1000, "R$ 10,00"],
    [15000, "R$ 150,00"],
    [123456, "R$ 1.234,56"],
    [0, "R$ 0,00"],
  ])("formata %i centavos em pt-BR como %s", (centavos, esperado) => {
    expect(Dinheiro.create(centavos).formatar()).toBe(esperado);
  });

  it.each([[1.5], [-1], [Number.NaN], [Number.POSITIVE_INFINITY]])("recusa %s centavos", (centavos) => {
    expect(() => Dinheiro.create(centavos)).toThrow(DinheiroInvalidoError);
  });

  it("recusa multiplicar por fator não inteiro ou negativo", () => {
    expect(() => Dinheiro.create(100).multiplicar(1.5)).toThrow(DinheiroInvalidoError);
    expect(() => Dinheiro.create(100).multiplicar(-2)).toThrow(DinheiroInvalidoError);
  });

  it("soma e calcula percentual com Math.floor sem mutar o original (decisão 2)", () => {
    const a = Dinheiro.create(3333);
    expect(a.somar(Dinheiro.create(1)).centavos).toBe(3334);
    expect(a.percentual(30).centavos).toBe(999);
    expect(a.percentual(50).centavos).toBe(1666);
    expect(a.centavos).toBe(3333);
    expect(Object.isFrozen(a)).toBe(true);
  });

  it("compara por valor e tem zero", () => {
    expect(Dinheiro.zero().igual(Dinheiro.create(0))).toBe(true);
    expect(Dinheiro.create(1).igual(Dinheiro.create(2))).toBe(false);
  });
});
