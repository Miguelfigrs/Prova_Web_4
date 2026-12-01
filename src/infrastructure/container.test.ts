import { beforeEach, describe, expect, it, vi } from "vitest";
import { RelogioFixo } from "@/domain/__fakes__/RelogioFixo";
import { AssinadorFalso } from "@/application/__fakes__/servicos";
import { criarContainer } from "./container";

describe("Composition Root", () => {
  beforeEach(() => localStorage.clear());

  it("modo local: seed + login + agendamento ponta a ponta, com sessão prefixada", async () => {
    const c = criarContainer({ storage: localStorage, fonte: "local", apiUrl: "", relogio: new RelogioFixo(), assinador: new AssinadorFalso() });
    await c.pronto;
    const sessao = await c.casos.autenticarUsuario.execute({ email: "paciente@av04.test", senha: "Av04@2026" });
    c.sessao.salvar(sessao);
    expect(localStorage.getItem("av04:2:sessao")).toContain("paciente@av04.test");
    expect(c.sessao.ler()).toEqual(sessao);

    const ator = { usuarioId: sessao.usuarioId, perfil: sessao.perfil };
    const avisos: string[] = [];
    c.inscreverNotificacoes((n) => avisos.push(n.mensagem));
    const a = await c.casos.agendarConsulta.execute({ ator, profissionalId: "prof-1", data: "2026-12-02", hora: "08:00", procedimentos: ["CONSULTA"] });
    await c.casos.cancelarAgendamento.execute({ ator, agendamentoId: a.id });
    expect(avisos[0]).toContain("R$ 45,00");
    expect(await c.casos.listarNotificacoes.execute({ ator })).toHaveLength(1);

    c.sessao.limpar();
    expect(c.sessao.ler()).toBeNull();
  });

  it("modo http: profissionais vêm de {API}/profissionais", async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ items: [{ id: "h1", nome: "Dr. Http", especialidade: "Clínica" }] }), { status: 200 }),
    );
    const c = criarContainer({ storage: localStorage, fonte: "http", apiUrl: "http://api", fetchFn, assinador: new AssinadorFalso() });
    await c.pronto;
    const lista = await c.casos.listarProfissionais.execute();
    expect(lista.map((p) => p.nome)).toEqual(["Dr. Http"]);
    expect(fetchFn).toHaveBeenCalledWith("http://api/profissionais", expect.anything());
  });
});
