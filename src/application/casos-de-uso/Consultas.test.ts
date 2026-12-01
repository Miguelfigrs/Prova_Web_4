import { describe, expect, it } from "vitest";
import { ArquivoNaoPdfError } from "@/domain/erros";
import { codificarBase64Url } from "@/shared/base64url";
import { CPF_PACIENTE_1, criarCenario } from "../__fakes__/cenario";
import { AcessoNegadoError, NaoEncontradoError } from "../erros";
import { AnexarPedidoMedico } from "./AnexarPedidoMedico";
import { CancelarAgendamento } from "./CancelarAgendamento";
import { ListarMeusAgendamentos } from "./ListarMeusAgendamentos";
import { ListarNotificacoes } from "./ListarNotificacoes";
import { ObterAgendamentoPorId } from "./ObterAgendamentoPorId";
import { VerificarComprovante } from "./VerificarComprovante";
import { agendar } from "./helpers.test-utils";

const PDF = [0x25, 0x50, 0x44, 0x46];

describe("ListarMeusAgendamentos", () => {
  it("paciente vê só os seus; recepcionista vê todos e filtra por data", async () => {
    const c = await criarCenario();
    await agendar(c, { hora: "11:00" });
    await agendar(c, { hora: "10:00" });
    await agendar(c, { ator: c.atores.paciente2, data: "2026-12-03" });
    const caso = new ListarMeusAgendamentos({ agendamentos: c.agendamentos });

    const meus = await caso.execute({ ator: c.atores.paciente1 });
    expect(meus.map((a) => a.hora)).toEqual(["10:00", "11:00"]);
    expect(meus.every((a) => a.pacienteId === "pac-1")).toBe(true);
    expect(await caso.execute({ ator: c.atores.recepcionista })).toHaveLength(3);
    expect(await caso.execute({ ator: c.atores.recepcionista, data: "2026-12-03" })).toHaveLength(1);
  });
});

describe("ObterAgendamentoPorId", () => {
  it("dono vê o detalhe com CPF mascarado e nome do profissional", async () => {
    const c = await criarCenario();
    const a = await agendar(c);
    const caso = new ObterAgendamentoPorId({ agendamentos: c.agendamentos, usuarios: c.usuarios, profissionais: c.profissionais });
    const d = await caso.execute({ ator: c.atores.paciente1, agendamentoId: a.id });
    expect(d).toMatchObject({ id: a.id, pacienteCpfMascarado: "***.***.247-25", profissionalNome: "Dra. Ana", especialidade: "Cardiologia" });
    expect(JSON.stringify(d)).not.toContain(CPF_PACIENTE_1);
    expect(JSON.stringify(d)).not.toContain("52998224725");
    expect((await caso.execute({ ator: c.atores.recepcionista, agendamentoId: a.id })).id).toBe(a.id);
  });

  it("paciente@av04.test não acessa agendamento de paciente2@av04.test (403)", async () => {
    const c = await criarCenario();
    const a = await agendar(c, { ator: c.atores.paciente2 });
    const caso = new ObterAgendamentoPorId({ agendamentos: c.agendamentos, usuarios: c.usuarios, profissionais: c.profissionais });
    await expect(caso.execute({ ator: c.atores.paciente1, agendamentoId: a.id })).rejects.toThrow(AcessoNegadoError);
    await expect(caso.execute({ ator: c.atores.paciente1, agendamentoId: "x" })).rejects.toThrow(NaoEncontradoError);
  });
});

describe("AnexarPedidoMedico", () => {
  it("anexa PDF válido e recusa não-PDF e não-dono", async () => {
    const c = await criarCenario();
    const a = await agendar(c);
    const caso = new AnexarPedidoMedico({ agendamentos: c.agendamentos });
    const arquivo = { nome: "pedido.pdf", tipo: "application/pdf", tamanhoEmBytes: 2048, cabecalho: PDF };
    const dto = await caso.execute({ ator: c.atores.paciente1, agendamentoId: a.id, arquivo });
    expect(dto.pedidoMedico).toEqual({ nome: "pedido.pdf", tipo: "application/pdf", tamanhoEmBytes: 2048 });
    await expect(
      caso.execute({ ator: c.atores.paciente1, agendamentoId: a.id, arquivo: { ...arquivo, nome: "x.png", tipo: "image/png" } }),
    ).rejects.toThrow(ArquivoNaoPdfError);
    await expect(caso.execute({ ator: c.atores.paciente2, agendamentoId: a.id, arquivo })).rejects.toThrow(AcessoNegadoError);
  });
});

describe("ListarNotificacoes (decisão 19)", () => {
  it("paciente vê só as suas; recepcionista vê todas", async () => {
    const c = await criarCenario();
    const cancelar = new CancelarAgendamento({ agendamentos: c.agendamentos, usuarios: c.usuarios, relogio: c.relogio, notificador: c.notificador, ids: c.ids });
    const a1 = await agendar(c);
    const a2 = await agendar(c, { ator: c.atores.paciente2, hora: "11:00" });
    await cancelar.execute({ ator: c.atores.paciente1, agendamentoId: a1.id });
    await cancelar.execute({ ator: c.atores.paciente2, agendamentoId: a2.id });
    const caso = new ListarNotificacoes({ historico: c.notificador });
    expect(await caso.execute({ ator: c.atores.paciente1 })).toHaveLength(1);
    expect(await caso.execute({ ator: c.atores.recepcionista })).toHaveLength(2);
  });
});

describe("VerificarComprovante", () => {
  it("autêntico, adulterado e malformado", async () => {
    const c = await criarCenario();
    const a = await agendar(c);
    const caso = new VerificarComprovante({ assinador: c.assinador });

    const ok = await caso.execute({ codigo: a.comprovante ?? "" });
    expect(ok.autentico).toBe(true);
    expect(ok.dados).toMatchObject({ id: a.id, data: "2026-12-02", hora: "10:00", cpfMascarado: "***.***.247-25" });

    const [, assinatura] = (a.comprovante ?? "").split(".");
    const corpoFalso = codificarBase64Url(JSON.stringify({ id: a.id, profissionalId: "prof-1", data: "2026-12-09", hora: "10:00", cpfMascarado: "x" }));
    expect((await caso.execute({ codigo: `${corpoFalso}.${assinatura}` })).autentico).toBe(false);
    expect(await caso.execute({ codigo: "lixo" })).toEqual({ autentico: false, dados: null });
  });
});
