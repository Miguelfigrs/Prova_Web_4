import { describe, expect, it } from "vitest";
import { ProfissionalInvalidoError } from "../erros";
import { Dinheiro } from "../value-objects/Dinheiro";
import { Profissional } from "./Profissional";

const base = { id: "prof-1", nome: "Dra. Ana", especialidade: "Cardiologia", valorConsulta: Dinheiro.create(15000), valorExame: Dinheiro.create(8000) };

describe("Profissional (decisão 9: valorConsulta + valorExame)", () => {
  it("cria e informa o preço por tipo de procedimento", () => {
    const p = Profissional.create(base);
    expect(p.precoDe("CONSULTA").centavos).toBe(15000);
    expect(p.precoDe("EXAME").centavos).toBe(8000);
    expect(p.nome).toBe("Dra. Ana");
    expect(p.especialidade).toBe("Cardiologia");
  });

  it.each([[{ nome: "  " }], [{ especialidade: "" }], [{ id: "" }]])("recusa dados inválidos %o", (parcial) => {
    expect(() => Profissional.create({ ...base, ...parcial })).toThrow(ProfissionalInvalidoError);
  });
});
