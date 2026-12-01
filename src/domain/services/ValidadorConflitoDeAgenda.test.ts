import { describe, expect, it } from "vitest";
import { RelogioFixo } from "../__fakes__/RelogioFixo";
import { Agendamento } from "../entities/Agendamento";
import { ProcedimentoAgendado } from "../entities/ProcedimentoAgendado";
import { ConflitoDeAgendaError } from "../erros";
import { Dinheiro } from "../value-objects/Dinheiro";
import { Horario } from "../value-objects/Horario";
import { ValidadorConflitoDeAgenda } from "./ValidadorConflitoDeAgenda";

const relogio = new RelogioFixo();
const validador = new ValidadorConflitoDeAgenda();
const horario = Horario.create("2026-12-02", "10:00");

function agendamento(id: string, profissionalId = "prof-1", h = horario) {
  return Agendamento.agendar({
    id,
    pacienteId: "paciente-1",
    profissionalId,
    horario: h,
    procedimentos: [ProcedimentoAgendado.create({ id: `${id}-p`, tipo: "CONSULTA", valor: Dinheiro.create(100) })],
    relogio,
  });
}

describe("ValidadorConflitoDeAgenda", () => {
  it("recusa segundo agendamento ativo do mesmo profissional no mesmo horário", () => {
    expect(() => validador.garantirLivre([agendamento("a1")], "prof-1", horario)).toThrow(ConflitoDeAgendaError);
  });

  it("recusa também quando o existente está CONFIRMADO", () => {
    const a = agendamento("a1");
    a.confirmarPresenca(relogio);
    expect(() => validador.garantirLivre([a], "prof-1", horario)).toThrow(ConflitoDeAgendaError);
  });

  it("permite quando o existente foi cancelado", () => {
    const a = agendamento("a1");
    a.cancelar(relogio);
    expect(() => validador.garantirLivre([a], "prof-1", horario)).not.toThrow();
  });

  it("permite outro profissional ou outro horário", () => {
    const existentes = [agendamento("a1")];
    expect(() => validador.garantirLivre(existentes, "prof-2", horario)).not.toThrow();
    expect(() => validador.garantirLivre(existentes, "prof-1", Horario.create("2026-12-02", "10:30"))).not.toThrow();
  });

  it("ignora o próprio agendamento (reagendamento para o mesmo slot)", () => {
    expect(() => validador.garantirLivre([agendamento("a1")], "prof-1", horario, "a1")).not.toThrow();
  });

  it("lista horários livres do dia excluindo ocupados e passados", () => {
    const livres = validador.horariosLivres([agendamento("a1")], "prof-1", "2026-12-01", relogio);
    expect(livres.map((h) => h.hora)).not.toContain("09:00");
    expect(livres[0]?.hora).toBe("09:30");
    const amanha = validador.horariosLivres([agendamento("a1")], "prof-1", "2026-12-02", relogio);
    expect(amanha).toHaveLength(19);
    expect(amanha.map((h) => h.hora)).not.toContain("10:00");
  });
});
