import { describe, expect, it } from "vitest";
import { RelogioFixo } from "../__fakes__/RelogioFixo";
import {
  AgendamentoEncerradoError,
  AgendamentoJaIniciadoError,
  ArquivoNaoPdfError,
  ComprovanteInvalidoError,
  ConfirmacaoForaDoPrazoError,
  FaltaAntesDoHorarioError,
  HorarioNoPassadoError,
  QuantidadeDeProcedimentosInvalidaError,
  RealizacaoAntesDoHorarioError,
  ReagendamentoJaRealizadoError,
  TransicaoDeEstadoInvalidaError,
} from "../erros";
import { Dinheiro } from "../value-objects/Dinheiro";
import { Horario } from "../value-objects/Horario";
import { PedidoMedico } from "../value-objects/PedidoMedico";
import { Agendamento } from "./Agendamento";
import { ProcedimentoAgendado } from "./ProcedimentoAgendado";

const relogio = new RelogioFixo(); // 2026-12-01 09:00 -03:00 (terça)
const em = (dataHora: string) => new RelogioFixo(`${dataHora}:00-03:00`);
const ASSINATURA = "a".repeat(64);

const consulta = (centavos = 15000, id = "proc-1") =>
  ProcedimentoAgendado.create({ id, tipo: "CONSULTA", valor: Dinheiro.create(centavos) });
const exame = (centavos = 8000, id = "proc-2") =>
  ProcedimentoAgendado.create({ id, tipo: "EXAME", valor: Dinheiro.create(centavos) });

function novo(data = "2026-12-02", hora = "10:00", procedimentos = [consulta()]) {
  return Agendamento.agendar({
    id: "ag-1",
    pacienteId: "paciente-1",
    profissionalId: "prof-1",
    horario: Horario.create(data, hora),
    procedimentos,
    relogio,
  });
}

describe("Agendamento — criação", () => {
  it("nasce AGENDADO, sem reagendamentos e com valor total somado", () => {
    const a = novo("2026-12-02", "10:00", [consulta(15000), exame(8000)]);
    expect(a.estado).toBe("AGENDADO");
    expect(a.reagendamentos).toBe(0);
    expect(a.valorTotal().centavos).toBe(23000);
    expect(a.procedimentos).toHaveLength(2);
    expect(a.estaAtivo()).toBe(true);
  });

  it.each([[0], [4]])("recusa %i procedimentos (invariante 1..3)", (qtd) => {
    const procs = Array.from({ length: qtd }, (_, i) => consulta(1000, `p${i}`));
    expect(() => novo("2026-12-02", "10:00", procs)).toThrow(QuantidadeDeProcedimentosInvalidaError);
  });

  it("aceita 3 procedimentos ocupando um único slot de 30 minutos", () => {
    const a = novo("2026-12-02", "10:00", [consulta(1, "a"), exame(1, "b"), exame(1, "c")]);
    expect(a.fimDoSlot() - a.horario.instante()).toBe(30 * 60 * 1000);
  });

  it.each([["08:30"], ["09:00"]])("recusa horário no passado ou igual a agora: 2026-12-01 %s (decisão 13)", (hora) => {
    expect(() => novo("2026-12-01", hora)).toThrow(HorarioNoPassadoError);
  });

  it("não expõe setters nem permite mutar a lista de procedimentos", () => {
    const a = novo();
    expect(() => {
      (a as unknown as { estado: string }).estado = "REALIZADO";
    }).toThrow();
    expect(Object.isFrozen(a.procedimentos)).toBe(true);
  });
});

describe("Agendamento — confirmação de presença", () => {
  it("recusa confirmar às 10:30 do mesmo dia com relógio às 09:00 (< 2h)", () => {
    const a = novo("2026-12-01", "10:30");
    expect(() => a.confirmarPresenca(relogio)).toThrow(ConfirmacaoForaDoPrazoError);
    expect(a.estado).toBe("AGENDADO");
  });

  it("aceita com exatamente 2h de antecedência (decisão 12)", () => {
    const a = novo("2026-12-01", "11:00");
    a.confirmarPresenca(relogio);
    expect(a.estado).toBe("CONFIRMADO");
  });

  it("recusa confirmar duas vezes", () => {
    const a = novo();
    a.confirmarPresenca(relogio);
    expect(() => a.confirmarPresenca(relogio)).toThrow(TransicaoDeEstadoInvalidaError);
  });
});

describe("Agendamento — reagendamento", () => {
  it("reagenda uma vez com 24h ou mais sem taxa", () => {
    const a = novo("2026-12-02", "10:00");
    const taxa = a.reagendar(Horario.create("2026-12-03", "14:00"), relogio);
    expect(taxa.centavos).toBe(0);
    expect(a.horario.chave()).toBe("2026-12-03 14:00");
    expect(a.reagendamentos).toBe(1);
  });

  it("recusa o segundo reagendamento", () => {
    const a = novo("2026-12-02", "10:00");
    a.reagendar(Horario.create("2026-12-03", "14:00"), relogio);
    expect(() => a.reagendar(Horario.create("2026-12-04", "14:00"), relogio)).toThrow(ReagendamentoJaRealizadoError);
  });

  it("reagendamento tardio (< 24h) cobra 30% com Math.floor (decisão 3a-B)", () => {
    const a = novo("2026-12-02", "08:00", [consulta(3333)]);
    const taxa = a.reagendar(Horario.create("2026-12-03", "10:00"), relogio);
    expect(taxa.centavos).toBe(999);
    expect(a.taxaReagendamento?.centavos).toBe(999);
  });

  it("reagendar um CONFIRMADO volta a AGENDADO (decisão 11)", () => {
    const a = novo("2026-12-02", "10:00");
    a.confirmarPresenca(relogio);
    a.reagendar(Horario.create("2026-12-03", "10:00"), relogio);
    expect(a.estado).toBe("AGENDADO");
  });

  it("recusa novo horário no passado", () => {
    const a = novo();
    expect(() => a.reagendar(Horario.create("2026-12-01", "08:00"), relogio)).toThrow(HorarioNoPassadoError);
    expect(a.reagendamentos).toBe(0);
  });

  it("recusa reagendar depois que o horário começou", () => {
    const a = novo("2026-12-02", "10:00");
    expect(() => a.reagendar(Horario.create("2026-12-04", "10:00"), em("2026-12-02T10:00"))).toThrow(
      AgendamentoJaIniciadoError,
    );
  });
});

describe("Agendamento — cancelamento", () => {
  it("cancela com menos de 24h cobrando 30%", () => {
    const a = novo("2026-12-02", "08:00", [consulta(15000)]);
    const taxa = a.cancelar(relogio);
    expect(a.estado).toBe("CANCELADO");
    expect(taxa.centavos).toBe(4500);
    expect(a.taxaEncerramento?.centavos).toBe(4500);
  });

  it("recusa cancelar após o início do horário (decisão 10)", () => {
    const a = novo("2026-12-02", "10:00");
    expect(() => a.cancelar(em("2026-12-02T10:15"))).toThrow(AgendamentoJaIniciadoError);
  });

  it("recusa cancelar um agendamento REALIZADO", () => {
    const a = novo("2026-12-02", "10:00");
    a.marcarRealizado(em("2026-12-02T10:00"));
    expect(a.estado).toBe("REALIZADO");
    expect(() => a.cancelar(relogio)).toThrow(AgendamentoEncerradoError);
  });
});

describe("Agendamento — falta e realização", () => {
  it.each([["2026-12-02T09:59"], ["2026-12-02T10:00"]])("recusa marcar falta em %s (antes/no início)", (agora) => {
    const a = novo("2026-12-02", "10:00");
    expect(() => a.marcarFalta(em(agora))).toThrow(FaltaAntesDoHorarioError);
  });

  it("marca falta depois do horário cobrando 50% com Math.floor (decisão 4)", () => {
    const a = novo("2026-12-02", "10:00", [consulta(3333)]);
    a.confirmarPresenca(relogio);
    const taxa = a.marcarFalta(em("2026-12-02T10:01"));
    expect(a.estado).toBe("FALTOU");
    expect(taxa.centavos).toBe(1666);
  });

  it("recusa marcar realizado antes do horário", () => {
    const a = novo("2026-12-02", "10:00");
    expect(() => a.marcarRealizado(em("2026-12-02T09:59"))).toThrow(RealizacaoAntesDoHorarioError);
  });
});

describe("Agendamento — estados terminais são imutáveis", () => {
  const terminais = [
    ["CANCELADO", (a: Agendamento) => a.cancelar(relogio)],
    ["FALTOU", (a: Agendamento) => a.marcarFalta(em("2026-12-02T11:00"))],
    ["REALIZADO", (a: Agendamento) => a.marcarRealizado(em("2026-12-02T11:00"))],
  ] as const;

  it.each(terminais)("%s não aceita nenhuma transição", (_estado, encerrar) => {
    const a = novo("2026-12-02", "10:00");
    encerrar(a);
    const depois = em("2026-12-02T12:00");
    expect(() => a.confirmarPresenca(relogio)).toThrow(AgendamentoEncerradoError);
    expect(() => a.reagendar(Horario.create("2026-12-04", "10:00"), relogio)).toThrow(AgendamentoEncerradoError);
    expect(() => a.cancelar(relogio)).toThrow(AgendamentoEncerradoError);
    expect(() => a.marcarFalta(depois)).toThrow(AgendamentoEncerradoError);
    expect(() => a.marcarRealizado(depois)).toThrow(AgendamentoEncerradoError);
    expect(a.estaAtivo()).toBe(false);
  });
});

describe("Agendamento — comprovante e pedido médico", () => {
  it("registra comprovante no formato <corpo>.<assinatura>", () => {
    const a = novo();
    a.registrarComprovante(`abc.${ASSINATURA}`);
    expect(a.comprovante?.codigo).toBe(`abc.${ASSINATURA}`);
  });

  it("recusa comprovante fora do formato", () => {
    expect(() => novo().registrarComprovante("invalido")).toThrow(ComprovanteInvalidoError);
  });

  it("anexa pedido médico PDF válido e recusa em agendamento encerrado", () => {
    const pedido = PedidoMedico.create({
      nome: "pedido.pdf",
      tipo: "application/pdf",
      tamanhoEmBytes: 1000,
      cabecalho: [0x25, 0x50, 0x44, 0x46],
    });
    const a = novo();
    a.anexarPedidoMedico(pedido);
    expect(a.pedidoMedico?.nome).toBe("pedido.pdf");
    a.cancelar(relogio);
    expect(() => a.anexarPedidoMedico(pedido)).toThrow(AgendamentoEncerradoError);
    expect(ArquivoNaoPdfError).toBeDefined();
  });
});

describe("Agendamento — reconstituição (persistência)", () => {
  it("reconstitui a partir de um snapshot sem perder estado", () => {
    const a = novo("2026-12-02", "08:00");
    a.registrarComprovante(`abc.${ASSINATURA}`);
    a.cancelar(relogio);
    const copia = Agendamento.reconstituir(a.paraSnapshot());
    expect(copia.paraSnapshot()).toEqual(a.paraSnapshot());
    expect(copia.estado).toBe("CANCELADO");
    expect(copia.taxaEncerramento?.centavos).toBe(4500);
  });

  it("reconstituir também valida a invariante de procedimentos", () => {
    const snap = { ...novo().paraSnapshot(), procedimentos: [] };
    expect(() => Agendamento.reconstituir(snap)).toThrow(QuantidadeDeProcedimentosInvalidaError);
  });
});
