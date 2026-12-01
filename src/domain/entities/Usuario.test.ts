import { describe, expect, it } from "vitest";
import { UsuarioInvalidoError } from "../erros";
import { Cpf } from "../value-objects/Cpf";
import { Usuario } from "./Usuario";

const base = {
  id: "u1",
  nome: "Paciente Um",
  email: "Paciente@AV04.test",
  cpf: Cpf.create("529.982.247-25"),
  perfil: "paciente" as const,
  senhaHash: "salt:hash",
};

describe("Usuario", () => {
  it("normaliza o e-mail e identifica o perfil", () => {
    const u = Usuario.create(base);
    expect(u.email).toBe("paciente@av04.test");
    expect(u.ehRecepcionista()).toBe(false);
    expect(Usuario.create({ ...base, perfil: "recepcionista" }).ehRecepcionista()).toBe(true);
  });

  it.each([[{ email: "sem-arroba" }], [{ nome: "" }], [{ senhaHash: "" }]])("recusa %o", (parcial) => {
    expect(() => Usuario.create({ ...base, ...parcial })).toThrow(UsuarioInvalidoError);
  });
});
