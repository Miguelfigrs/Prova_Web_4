import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConflitoDeAgendaError } from "@/domain/erros";
import { AgendarForm } from "./AgendarForm";

const profissionais = [
  { id: "prof-1", nome: "Dra. Ana Souza", especialidade: "Cardiologia", valorConsultaCentavos: 15000, valorExameCentavos: 8000 },
  { id: "prof-2", nome: "Dr. Bruno Lima", especialidade: "Dermatologia", valorConsultaCentavos: 12000, valorExameCentavos: 6000 },
];

function renderizar(over: Partial<Parameters<typeof AgendarForm>[0]> = {}) {
  const props = {
    profissionais,
    consultarHorarios: vi.fn().mockResolvedValue(["09:30", "10:00"]),
    onAgendar: vi.fn().mockResolvedValue(undefined),
    ...over,
  };
  render(<AgendarForm {...props} />);
  return props;
}

describe("AgendarForm", () => {
  it.each([
    ["2026-12-02", "08:15", "Escolha um horário entre 08:00 e 17:30, em intervalos de 30 minutos."],
    ["2026-12-02", "18:00", "Escolha um horário entre 08:00 e 17:30, em intervalos de 30 minutos."],
    ["2026-12-05", "09:00", "Atendemos apenas de segunda a sexta-feira."],
  ])("mostra erro de horário inválido em português para %s %s sem enviar", async (data, hora, mensagem) => {
    const user = userEvent.setup();
    const props = renderizar();
    await user.type(screen.getByLabelText("Data"), data);
    await user.type(screen.getByLabelText("Hora"), hora);
    await user.click(screen.getByRole("button", { name: "Confirmar agendamento" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(mensagem);
    expect(props.onAgendar).not.toHaveBeenCalled();
  });

  it("consulta horários livres e preenche a hora ao escolher um slot", async () => {
    const user = userEvent.setup();
    const props = renderizar();
    await user.selectOptions(screen.getByLabelText("Profissional"), "prof-2");
    await user.type(screen.getByLabelText("Data"), "2026-12-02");
    await user.click(screen.getByRole("button", { name: "Ver horários livres" }));

    expect(props.consultarHorarios).toHaveBeenCalledWith("prof-2", "2026-12-02");
    const lista = await screen.findByRole("list", { name: "Horários livres" });
    await user.click(within(lista).getByRole("button", { name: "10:00" }));
    expect(screen.getByLabelText("Hora")).toHaveValue("10:00");
  });

  it("envia profissional, data, hora e procedimentos selecionados", async () => {
    const user = userEvent.setup();
    const props = renderizar();
    await user.type(screen.getByLabelText("Data"), "2026-12-02");
    await user.type(screen.getByLabelText("Hora"), "10:00");
    await user.selectOptions(screen.getByLabelText("Procedimento 2"), "EXAME");
    await user.click(screen.getByRole("button", { name: "Confirmar agendamento" }));

    expect(props.onAgendar).toHaveBeenCalledWith({
      profissionalId: "prof-1",
      pacienteId: undefined,
      data: "2026-12-02",
      hora: "10:00",
      procedimentos: ["CONSULTA", "EXAME"],
    });
  });

  it("exibe erro de domínio vindo do caso de uso (conflito)", async () => {
    const user = userEvent.setup();
    renderizar({ onAgendar: vi.fn().mockRejectedValue(new ConflitoDeAgendaError()) });
    await user.type(screen.getByLabelText("Data"), "2026-12-02");
    await user.type(screen.getByLabelText("Hora"), "10:00");
    await user.click(screen.getByRole("button", { name: "Confirmar agendamento" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("O profissional já possui um agendamento ativo neste horário.");
  });

  it("recepcionista escolhe o paciente (CPF mascarado na lista)", async () => {
    const user = userEvent.setup();
    const props = renderizar({ pacientes: [{ id: "pac-2", nome: "Paciente Dois", cpfMascarado: "***.***.777-35" }] });
    expect(screen.getByRole("option", { name: "Paciente Dois — ***.***.777-35" })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Paciente"), "pac-2");
    await user.type(screen.getByLabelText("Data"), "2026-12-02");
    await user.type(screen.getByLabelText("Hora"), "10:00");
    await user.click(screen.getByRole("button", { name: "Confirmar agendamento" }));
    expect(props.onAgendar).toHaveBeenCalledWith(expect.objectContaining({ pacienteId: "pac-2" }));
  });
});
