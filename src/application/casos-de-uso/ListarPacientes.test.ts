import { describe, expect, it } from "vitest";
import { CPF_PACIENTE_1, criarCenario } from "../__fakes__/cenario";
import { AcessoNegadoError } from "../erros";
import { ListarPacientes } from "./ListarPacientes";

describe("ListarPacientes (auxiliar para a recepção agendar — decisão 14)", () => {
  it("recepcionista vê pacientes com CPF mascarado", async () => {
    const c = await criarCenario();
    const lista = await new ListarPacientes({ usuarios: c.usuarios }).execute({ ator: c.atores.recepcionista });
    expect(lista.map((p) => p.id)).toEqual(["pac-1", "pac-2"]);
    expect(lista[0]?.cpfMascarado).toBe("***.***.247-25");
    expect(JSON.stringify(lista)).not.toContain(CPF_PACIENTE_1);
  });

  it("paciente não pode listar pacientes", async () => {
    const c = await criarCenario();
    await expect(new ListarPacientes({ usuarios: c.usuarios }).execute({ ator: c.atores.paciente1 })).rejects.toThrow(
      AcessoNegadoError,
    );
  });
});
