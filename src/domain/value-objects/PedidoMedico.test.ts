import { describe, expect, it } from "vitest";
import { ArquivoMuitoGrandeError, ArquivoNaoPdfError, PedidoMedicoInvalidoError } from "../erros";
import { PedidoMedico, TAMANHO_MAXIMO_PEDIDO_BYTES } from "./PedidoMedico";

const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d];

describe("PedidoMedico (decisões 15a e 15b)", () => {
  it("limite é 500 KB = 512000 bytes", () => {
    expect(TAMANHO_MAXIMO_PEDIDO_BYTES).toBe(512000);
  });

  it("aceita PDF com exatamente 512000 bytes e guarda só metadados", () => {
    const p = PedidoMedico.create({ nome: "pedido.pdf", tipo: "application/pdf", tamanhoEmBytes: 512000, cabecalho: PDF });
    expect(p.paraDados()).toEqual({ nome: "pedido.pdf", tipo: "application/pdf", tamanhoEmBytes: 512000 });
  });

  it("recusa arquivo acima de 512000 bytes", () => {
    expect(() =>
      PedidoMedico.create({ nome: "a.pdf", tipo: "application/pdf", tamanhoEmBytes: 512001, cabecalho: PDF }),
    ).toThrow(ArquivoMuitoGrandeError);
  });

  it.each([
    ["foto.png", "image/png", PDF],
    ["pedido.txt", "application/pdf", PDF],
    ["pedido.pdf", "text/plain", PDF],
    ["falso.pdf", "application/pdf", [0x89, 0x50, 0x4e, 0x47]],
    ["curto.pdf", "application/pdf", [0x25]],
  ])("recusa %s (%s) que não é PDF de verdade", (nome, tipo, cabecalho) => {
    expect(() => PedidoMedico.create({ nome, tipo, tamanhoEmBytes: 100, cabecalho })).toThrow(ArquivoNaoPdfError);
  });

  it("recusa arquivo vazio ou sem nome", () => {
    expect(() => PedidoMedico.create({ nome: "a.pdf", tipo: "application/pdf", tamanhoEmBytes: 0, cabecalho: PDF })).toThrow(
      PedidoMedicoInvalidoError,
    );
    expect(() => PedidoMedico.create({ nome: " ", tipo: "application/pdf", tamanhoEmBytes: 10, cabecalho: PDF })).toThrow(
      PedidoMedicoInvalidoError,
    );
  });

  it("aceita extensão .PDF maiúscula", () => {
    expect(PedidoMedico.create({ nome: "X.PDF", tipo: "application/pdf", tamanhoEmBytes: 10, cabecalho: PDF }).nome).toBe("X.PDF");
  });
});
