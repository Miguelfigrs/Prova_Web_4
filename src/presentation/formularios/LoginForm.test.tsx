import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CredenciaisInvalidasError } from "@/application/erros";
import { LoginForm } from "./LoginForm";

describe("LoginForm", () => {
  it("envia e-mail e senha digitados e avisa o sucesso", async () => {
    const user = userEvent.setup();
    const onEntrar = vi.fn().mockResolvedValue(undefined);
    const onSucesso = vi.fn();
    render(<LoginForm onEntrar={onEntrar} onSucesso={onSucesso} />);

    await user.type(screen.getByLabelText("E-mail"), "paciente@av04.test");
    await user.type(screen.getByLabelText("Senha"), "Av04@2026");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(onEntrar).toHaveBeenCalledWith("paciente@av04.test", "Av04@2026");
    expect(onSucesso).toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("mostra mensagem genérica anunciada quando as credenciais são inválidas", async () => {
    const user = userEvent.setup();
    render(<LoginForm onEntrar={vi.fn().mockRejectedValue(new CredenciaisInvalidasError())} />);

    await user.type(screen.getByLabelText("E-mail"), "naoexiste@av04.test");
    await user.type(screen.getByLabelText("Senha"), "errada");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Credenciais inválidas.");
  });

  it("exige preenchimento dos campos", async () => {
    const user = userEvent.setup();
    const onEntrar = vi.fn();
    render(<LoginForm onEntrar={onEntrar} />);
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(onEntrar).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent("Informe e-mail e senha.");
  });
});
