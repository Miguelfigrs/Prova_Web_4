import { describe, expect, it } from "vitest";
import { DiaNaoUtilError, HorarioForaDaGradeError, HorarioInvalidoError } from "../erros";
import { Horario } from "./Horario";

describe("Horario", () => {
  it.each([
    ["2026-12-02", "08:00"],
    ["2026-12-04", "17:30"],
    ["2026-12-01", "12:30"],
  ])("aceita %s %s (dia útil, grade de 30 min entre 08:00 e 17:30)", (data, hora) => {
    const horario = Horario.create(data, hora);
    expect(horario.data).toBe(data);
    expect(horario.hora).toBe(hora);
  });

  it.each([
    ["2026-12-05", "09:00", DiaNaoUtilError],
    ["2026-12-06", "09:00", DiaNaoUtilError],
    ["2026-12-02", "08:15", HorarioForaDaGradeError],
    ["2026-12-02", "18:00", HorarioForaDaGradeError],
    ["2026-12-02", "07:30", HorarioForaDaGradeError],
  ])("recusa %s %s", (data, hora, Erro) => {
    expect(() => Horario.create(data, hora)).toThrow(Erro);
    expect(() => Horario.create(data, hora)).toThrow(HorarioInvalidoError);
  });

  it.each([
    ["02/12/2026", "08:00"],
    ["2026-02-30", "08:00"],
    ["2026-12-02", "8:00"],
    ["2026-12-02", "25:00"],
  ])("recusa formato inválido %s %s", (data, hora) => {
    expect(() => Horario.create(data, hora)).toThrow(HorarioInvalidoError);
  });

  it("converte para instante usando o fuso fixo -03:00 (decisão 18)", () => {
    expect(Horario.create("2026-12-02", "08:00").instante()).toBe(Date.parse("2026-12-02T08:00:00-03:00"));
  });

  it("ocupa exatamente um slot de 30 minutos", () => {
    const h = Horario.create("2026-12-02", "17:30");
    expect(Horario.DURACAO_SLOT_MINUTOS).toBe(30);
    expect(h.fimDoSlot() - h.instante()).toBe(30 * 60 * 1000);
  });

  it("é imutável e comparável por valor", () => {
    const a = Horario.create("2026-12-02", "08:00");
    expect(a.igual(Horario.create("2026-12-02", "08:00"))).toBe(true);
    expect(a.igual(Horario.create("2026-12-02", "08:30"))).toBe(false);
    expect(Object.isFrozen(a)).toBe(true);
    expect(a.chave()).toBe("2026-12-02 08:00");
  });

  it("gera os 20 slots de um dia útil e nenhum em fim de semana", () => {
    const slots = Horario.slotsDoDia("2026-12-02");
    expect(slots).toHaveLength(20);
    expect(slots[0]?.hora).toBe("08:00");
    expect(slots.at(-1)?.hora).toBe("17:30");
    expect(Horario.slotsDoDia("2026-12-05")).toEqual([]);
  });
});
