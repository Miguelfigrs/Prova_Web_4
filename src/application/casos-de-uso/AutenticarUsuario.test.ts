import { describe, expect, it } from "vitest";
import { criarCenario } from "../__fakes__/cenario";
import { CredenciaisInvalidasError } from "../erros";
import { AutenticarUsuario } from "./AutenticarUsuario";

describe("AutenticarUsuario", () => {
  it("autentica com e-mail (case-insensitive) e senha corretos, sem devolver hash nem CPF", async () => {
    const c = await criarCenario();
    const sessao = await new AutenticarUsuario({ usuarios: c.usuarios, hash: c.hash }).execute({
      email: " Paciente@AV04.test ",
      senha: "Av04@2026",
    });
    expect(sessao).toEqual({ usuarioId: "pac-1", nome: "paciente", email: "paciente@av04.test", perfil: "paciente" });
  });

  it.each([
    ["paciente@av04.test", "errada"],
    ["naoexiste@av04.test", "Av04@2026"],
  ])("falha com mensagem genérica para %s", async (email, senha) => {
    const c = await criarCenario();
    const caso = new AutenticarUsuario({ usuarios: c.usuarios, hash: c.hash });
    await expect(caso.execute({ email, senha })).rejects.toThrow(CredenciaisInvalidasError);
    await expect(caso.execute({ email, senha })).rejects.toThrow("Credenciais inválidas.");
  });
});
