import { describe, expect, it } from "vitest";
import { ConflitoDeAgendaError, HorarioInvalidoError, QuantidadeDeProcedimentosInvalidaError } from "@/domain/erros";
import { decodificarBase64Url } from "@/shared/base64url";
import { CPF_PACIENTE_1, criarCenario } from "../__fakes__/cenario";
import { AcessoNegadoError, DadosInvalidosError, NaoEncontradoError } from "../erros";
import { agendar } from "./helpers.test-utils";

describe("AgendarConsulta", () => {
  it("paciente agenda para si com preços do profissional e comprovante assinado", async () => {
    const c = await criarCenario();
    const dto = await agendar(c, { procedimentos: ["CONSULTA", "EXAME"] });
    expect(dto).toMatchObject({ pacienteId: "pac-1", profissionalId: "prof-1", data: "2026-12-02", hora: "10:00", estado: "AGENDADO" });
    expect(dto.valorTotalCentavos).toBe(23000);
    expect(await c.agendamentos.buscarPorId(dto.id)).not.toBeNull();

    const [corpo, assinatura] = (dto.comprovante ?? "").split(".");
    expect(assinatura).toBe(await c.assinador.assinar(corpo ?? ""));
    const dados = JSON.parse(decodificarBase64Url(corpo ?? ""));
    expect(dados).toEqual({ id: dto.id, profissionalId: "prof-1", data: "2026-12-02", hora: "10:00", cpfMascarado: "***.***.247-25" });
    expect(dto.comprovante).not.toContain(CPF_PACIENTE_1);
  });

  it("recusa conflito de profissional e horário", async () => {
    const c = await criarCenario();
    await agendar(c);
    await expect(agendar(c, { ator: c.atores.paciente2 })).rejects.toThrow(ConflitoDeAgendaError);
  });

  it("recepcionista agenda em nome de um paciente (decisão 14)", async () => {
    const c = await criarCenario();
    const dto = await agendar(c, { ator: c.atores.recepcionista, pacienteId: "pac-2" });
    expect(dto.pacienteId).toBe("pac-2");
  });

  it("recepcionista precisa informar um paciente existente", async () => {
    const c = await criarCenario();
    await expect(agendar(c, { ator: c.atores.recepcionista })).rejects.toThrow(DadosInvalidosError);
    await expect(agendar(c, { ator: c.atores.recepcionista, pacienteId: "rec-1" })).rejects.toThrow(DadosInvalidosError);
    await expect(agendar(c, { ator: c.atores.recepcionista, pacienteId: "nao-existe" })).rejects.toThrow(NaoEncontradoError);
  });

  it("paciente não agenda em nome de outro paciente", async () => {
    const c = await criarCenario();
    await expect(agendar(c, { pacienteId: "pac-2" })).rejects.toThrow(AcessoNegadoError);
  });

  it("propaga erros de domínio: horário inválido, procedimentos e profissional", async () => {
    const c = await criarCenario();
    await expect(agendar(c, { hora: "08:15" })).rejects.toThrow(HorarioInvalidoError);
    await expect(agendar(c, { procedimentos: [] })).rejects.toThrow(QuantidadeDeProcedimentosInvalidaError);
    await expect(agendar(c, { profissionalId: "x" })).rejects.toThrow(NaoEncontradoError);
  });
});
