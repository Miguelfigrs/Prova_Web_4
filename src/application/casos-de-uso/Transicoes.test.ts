import { describe, expect, it } from "vitest";
import { RelogioFixo } from "@/domain/__fakes__/RelogioFixo";
import {
  ConfirmacaoForaDoPrazoError,
  ConflitoDeAgendaError,
  FaltaAntesDoHorarioError,
  ReagendamentoJaRealizadoError,
} from "@/domain/erros";
import { CPF_PACIENTE_1, criarCenario, type Cenario } from "../__fakes__/cenario";
import { AcessoNegadoError, NaoEncontradoError } from "../erros";
import { CancelarAgendamento } from "./CancelarAgendamento";
import { ConfirmarPresenca } from "./ConfirmarPresenca";
import { MarcarFalta } from "./MarcarFalta";
import { MarcarRealizado } from "./MarcarRealizado";
import { ReagendarConsulta } from "./ReagendarConsulta";
import { agendar } from "./helpers.test-utils";

const depois = new RelogioFixo("2026-12-02T10:30:00-03:00");

const confirmar = (c: Cenario) => new ConfirmarPresenca({ agendamentos: c.agendamentos, relogio: c.relogio });
const cancelar = (c: Cenario) =>
  new CancelarAgendamento({ agendamentos: c.agendamentos, usuarios: c.usuarios, relogio: c.relogio, notificador: c.notificador, ids: c.ids });
const reagendar = (c: Cenario) =>
  new ReagendarConsulta({
    agendamentos: c.agendamentos,
    usuarios: c.usuarios,
    relogio: c.relogio,
    assinador: c.assinador,
    notificador: c.notificador,
    ids: c.ids,
  });
const marcarFalta = (c: Cenario, relogio = depois) =>
  new MarcarFalta({ agendamentos: c.agendamentos, usuarios: c.usuarios, relogio, notificador: c.notificador, ids: c.ids });
const marcarRealizado = (c: Cenario, relogio = depois) => new MarcarRealizado({ agendamentos: c.agendamentos, relogio });

describe("ConfirmarPresenca", () => {
  it("dono e recepcionista confirmam; persiste o novo estado", async () => {
    const c = await criarCenario();
    const a = await agendar(c);
    expect((await confirmar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id })).estado).toBe("CONFIRMADO");
    const b = await agendar(c, { hora: "11:00" });
    await confirmar(c).execute({ ator: c.atores.recepcionista, agendamentoId: b.id });
    expect((await c.agendamentos.buscarPorId(b.id))?.estado).toBe("CONFIRMADO");
  });

  it("recusa com menos de 2h", async () => {
    const c = await criarCenario();
    const a = await agendar(c, { data: "2026-12-01", hora: "10:30" });
    await expect(confirmar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id })).rejects.toThrow(ConfirmacaoForaDoPrazoError);
  });

  it("paciente@av04.test não confirma agendamento de paciente2@av04.test (403)", async () => {
    const c = await criarCenario();
    const a = await agendar(c, { ator: c.atores.paciente2 });
    await expect(confirmar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id })).rejects.toThrow(AcessoNegadoError);
  });

  it("falha para agendamento inexistente", async () => {
    const c = await criarCenario();
    await expect(confirmar(c).execute({ ator: c.atores.paciente1, agendamentoId: "x" })).rejects.toThrow(NaoEncontradoError);
  });
});

describe("CancelarAgendamento", () => {
  it("cobra 30% com < 24h e notifica o paciente com a taxa e sem CPF completo", async () => {
    const c = await criarCenario();
    const a = await agendar(c, { data: "2026-12-02", hora: "08:00" });
    const r = await cancelar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id });

    expect(r.agendamento.estado).toBe("CANCELADO");
    expect(r.taxaCentavos).toBe(4500);
    expect(r.taxaFormatada).toBe("R$ 45,00");
    expect(c.notificador.enviadas).toHaveLength(1);
    const aviso = c.notificador.enviadas[0];
    expect(aviso?.destinatarioId).toBe("pac-1");
    expect(aviso?.mensagem).toContain("R$ 45,00");
    expect(aviso?.mensagem).toContain("***.***.247-25");
    expect(aviso?.mensagem).not.toContain(CPF_PACIENTE_1);
    expect(aviso?.mensagem).not.toContain("52998224725");
    expect(aviso?.criadaEm).toBe("2026-12-01T12:00:00.000Z");
  });

  it("recepcionista cancela de qualquer paciente; aviso vai para o paciente", async () => {
    const c = await criarCenario();
    const a = await agendar(c, { ator: c.atores.paciente2, data: "2026-12-03" });
    const r = await cancelar(c).execute({ ator: c.atores.recepcionista, agendamentoId: a.id });
    expect(r.taxaCentavos).toBe(0);
    expect(c.notificador.enviadas[0]?.destinatarioId).toBe("pac-2");
  });

  it("paciente@av04.test não cancela agendamento de paciente2@av04.test e nada muda", async () => {
    const c = await criarCenario();
    const a = await agendar(c, { ator: c.atores.paciente2 });
    await expect(cancelar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id })).rejects.toThrow(AcessoNegadoError);
    expect((await c.agendamentos.buscarPorId(a.id))?.estado).toBe("AGENDADO");
    expect(c.notificador.enviadas).toHaveLength(0);
  });
});

describe("ReagendarConsulta", () => {
  it("reagendamento tardio cobra 30%, gera novo comprovante e notifica (decisão 3a-B)", async () => {
    const c = await criarCenario();
    const a = await agendar(c, { data: "2026-12-02", hora: "08:00" });
    const r = await reagendar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id, data: "2026-12-03", hora: "09:00" });
    expect(r.taxaCentavos).toBe(4500);
    expect(r.agendamento).toMatchObject({ data: "2026-12-03", hora: "09:00", reagendamentos: 1 });
    expect(r.agendamento.comprovante).not.toBe(a.comprovante);
    expect(c.notificador.enviadas[0]?.mensagem).toContain("R$ 45,00");
  });

  it("novo horário passa pela regra de conflito (decisão 3b)", async () => {
    const c = await criarCenario();
    await agendar(c, { ator: c.atores.paciente2, data: "2026-12-03", hora: "09:00" });
    const a = await agendar(c);
    await expect(
      reagendar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id, data: "2026-12-03", hora: "09:00" }),
    ).rejects.toThrow(ConflitoDeAgendaError);
  });

  it("recusa o segundo reagendamento", async () => {
    const c = await criarCenario();
    const a = await agendar(c);
    await reagendar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id, data: "2026-12-03", hora: "09:00" });
    await expect(
      reagendar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id, data: "2026-12-04", hora: "09:00" }),
    ).rejects.toThrow(ReagendamentoJaRealizadoError);
  });

  it("paciente@av04.test não reagenda agendamento de paciente2@av04.test", async () => {
    const c = await criarCenario();
    const a = await agendar(c, { ator: c.atores.paciente2 });
    await expect(
      reagendar(c).execute({ ator: c.atores.paciente1, agendamentoId: a.id, data: "2026-12-03", hora: "09:00" }),
    ).rejects.toThrow(AcessoNegadoError);
  });
});

describe("MarcarFalta e MarcarRealizado (somente recepcionista)", () => {
  it("recepcionista marca falta após o horário cobrando 50% e notifica", async () => {
    const c = await criarCenario();
    const a = await agendar(c, { profissionalId: "prof-2" });
    const r = await marcarFalta(c).execute({ ator: c.atores.recepcionista, agendamentoId: a.id });
    expect(r.agendamento.estado).toBe("FALTOU");
    expect(r.taxaCentavos).toBe(1666);
    expect(c.notificador.enviadas[0]?.mensagem).toContain("R$ 16,66");
    expect(c.notificador.enviadas[0]?.mensagem).not.toContain(CPF_PACIENTE_1);
  });

  it("recusa falta antes do horário", async () => {
    const c = await criarCenario();
    const a = await agendar(c);
    await expect(marcarFalta(c, c.relogio).execute({ ator: c.atores.recepcionista, agendamentoId: a.id })).rejects.toThrow(
      FaltaAntesDoHorarioError,
    );
  });

  it.each([["marcarFalta"], ["marcarRealizado"]])("paciente dono não pode usar %s (403)", async (acao) => {
    const c = await criarCenario();
    const a = await agendar(c);
    const caso = acao === "marcarFalta" ? marcarFalta(c) : marcarRealizado(c);
    await expect(caso.execute({ ator: c.atores.paciente1, agendamentoId: a.id })).rejects.toThrow(AcessoNegadoError);
  });

  it("recepcionista marca realizado a partir do horário", async () => {
    const c = await criarCenario();
    const a = await agendar(c);
    const dto = await marcarRealizado(c).execute({ ator: c.atores.recepcionista, agendamentoId: a.id });
    expect(dto.estado).toBe("REALIZADO");
  });
});
