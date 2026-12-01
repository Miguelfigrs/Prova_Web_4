import { describe, expect, it } from "vitest";
import { ProfissionalInvalidoError } from "@/domain/erros";
import { criarCenario } from "../__fakes__/cenario";
import { AcessoNegadoError, NaoEncontradoError } from "../erros";
import { CadastrarProfissional } from "./CadastrarProfissional";
import { ConsultarHorariosLivres } from "./ConsultarHorariosLivres";
import { ListarProfissionais } from "./ListarProfissionais";
import { agendar } from "./helpers.test-utils";

const dados = { nome: "Dra. Carla", especialidade: "Pediatria", valorConsultaCentavos: 20000, valorExameCentavos: 9000 };

describe("CadastrarProfissional", () => {
  it("recepcionista cadastra e o profissional aparece na listagem", async () => {
    const c = await criarCenario();
    const dto = await new CadastrarProfissional({ profissionais: c.profissionais, ids: c.ids }).execute({
      ator: c.atores.recepcionista,
      ...dados,
    });
    expect(dto).toMatchObject({ nome: "Dra. Carla", especialidade: "Pediatria", valorConsultaCentavos: 20000, valorExameCentavos: 9000 });
    const lista = await new ListarProfissionais({ profissionais: c.profissionais }).execute();
    expect(lista.map((p) => p.nome)).toContain("Dra. Carla");
  });

  it("paciente não pode cadastrar (403)", async () => {
    const c = await criarCenario();
    await expect(
      new CadastrarProfissional({ profissionais: c.profissionais, ids: c.ids }).execute({ ator: c.atores.paciente1, ...dados }),
    ).rejects.toThrow(AcessoNegadoError);
  });

  it("propaga erro de domínio para dados inválidos", async () => {
    const c = await criarCenario();
    await expect(
      new CadastrarProfissional({ profissionais: c.profissionais, ids: c.ids }).execute({
        ator: c.atores.recepcionista,
        ...dados,
        nome: "",
      }),
    ).rejects.toThrow(ProfissionalInvalidoError);
  });
});

describe("ConsultarHorariosLivres", () => {
  it("lista slots futuros livres do profissional", async () => {
    const c = await criarCenario();
    await agendar(c, { data: "2026-12-02", hora: "10:00" });
    const caso = new ConsultarHorariosLivres({ agendamentos: c.agendamentos, profissionais: c.profissionais, relogio: c.relogio });
    const livres = await caso.execute({ profissionalId: "prof-1", data: "2026-12-02" });
    expect(livres).toHaveLength(19);
    expect(livres).not.toContain("10:00");
    expect(await caso.execute({ profissionalId: "prof-2", data: "2026-12-02" })).toContain("10:00");
    expect(await caso.execute({ profissionalId: "prof-1", data: "2026-12-05" })).toEqual([]);
  });

  it("falha para profissional inexistente", async () => {
    const c = await criarCenario();
    const caso = new ConsultarHorariosLivres({ agendamentos: c.agendamentos, profissionais: c.profissionais, relogio: c.relogio });
    await expect(caso.execute({ profissionalId: "x", data: "2026-12-02" })).rejects.toThrow(NaoEncontradoError);
  });
});
