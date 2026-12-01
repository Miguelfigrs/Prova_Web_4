import { describe, expect, it } from "vitest";
import { CpfInvalidoError } from "../erros";
import { Cpf } from "./Cpf";

describe("Cpf", () => {
  it.each([["529.982.247-25"], ["52998224725"]])("aceita %s", (texto) => {
    expect(Cpf.create(texto).valor).toBe("52998224725");
  });

  it.each([["529.982.247-24"], ["111.111.111-11"], ["000.000.000-00"], ["123"], [""], ["529.982.247-2a"]])(
    "recusa %s",
    (texto) => {
      expect(() => Cpf.create(texto)).toThrow(CpfInvalidoError);
    },
  );

  it("mascara sem expor o CPF completo", () => {
    const cpf = Cpf.create("529.982.247-25");
    expect(cpf.mascarado()).toBe("***.***.247-25");
    expect(cpf.mascarado()).not.toContain("529.982");
    expect(cpf.formatado()).toBe("529.982.247-25");
  });

  it("toString nunca expõe o CPF completo (logs)", () => {
    expect(String(Cpf.create("52998224725"))).toBe("***.***.247-25");
  });
});
