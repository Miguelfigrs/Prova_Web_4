import { describe, expect, it, vi } from "vitest";
import { RelogioFixo } from "@/domain/__fakes__/RelogioFixo";
import { Agendamento } from "@/domain/entities/Agendamento";
import { ProcedimentoAgendado } from "@/domain/entities/ProcedimentoAgendado";
import { Dinheiro } from "@/domain/value-objects/Dinheiro";
import { Horario } from "@/domain/value-objects/Horario";
import { ClienteHttp, ErroHttp, RespostaInvalidaError } from "./ClienteHttp";
import { AgendamentoRepositoryHttp, ProfissionalRepositoryHttp } from "./repositorios";

const API = "http://api.teste";
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("ProfissionalRepositoryHttp", () => {
  it("GET {API}/profissionais mapeia { items } para entidades de domínio", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      json(200, { items: [{ id: "p1", nome: "Dra. Ana", especialidade: "Cardiologia", valorConsultaCentavos: 15000 }] }),
    );
    const repo = new ProfissionalRepositoryHttp(new ClienteHttp(API, fetchMock));
    const lista = await repo.listar();
    expect(fetchMock).toHaveBeenCalledWith(`${API}/profissionais`, expect.objectContaining({ method: "GET" }));
    expect(lista[0]?.nome).toBe("Dra. Ana");
    expect(lista[0]?.valorConsulta.centavos).toBe(15000);
    expect(lista[0]?.valorExame.centavos).toBe(0);
  });

  it("lança ErroHttp tipado para status fora de 2xx", async () => {
    const repo = new ProfissionalRepositoryHttp(new ClienteHttp(API, vi.fn().mockResolvedValue(json(503, { erro: "fora" }))));
    const erro = await repo.listar().catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroHttp);
    expect((erro as ErroHttp).status).toBe(503);
  });

  it("lança RespostaInvalidaError quando o contrato não é respeitado (Zod)", async () => {
    const repo = new ProfissionalRepositoryHttp(new ClienteHttp(API, vi.fn().mockResolvedValue(json(200, { itens: [] }))));
    await expect(repo.listar()).rejects.toThrow(RespostaInvalidaError);
  });

  it("buscarPorId devolve null em 404", async () => {
    const repo = new ProfissionalRepositoryHttp(new ClienteHttp(API, vi.fn().mockResolvedValue(json(404, {}))));
    expect(await repo.buscarPorId("x")).toBeNull();
  });
});

describe("AgendamentoRepositoryHttp", () => {
  it("POST {API}/agendamentos envia o DTO de transporte (não a entidade)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(201, {}));
    const repo = new AgendamentoRepositoryHttp(new ClienteHttp(API, fetchMock));
    const a = Agendamento.agendar({
      id: "ag-1",
      pacienteId: "pac-1",
      profissionalId: "p1",
      horario: Horario.create("2026-12-02", "10:00"),
      procedimentos: [ProcedimentoAgendado.create({ id: "x", tipo: "CONSULTA", valor: Dinheiro.create(15000) })],
      relogio: new RelogioFixo(),
    });
    await repo.salvar(a);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API}/agendamentos`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toMatchObject({ id: "ag-1", data: "2026-12-02", hora: "10:00", estado: "AGENDADO" });
  });

  it("listar valida e reconstitui; erro 500 vira ErroHttp", async () => {
    const snap = {
      id: "ag-1", pacienteId: "pac-1", profissionalId: "p1", data: "2026-12-02", hora: "10:00", estado: "AGENDADO",
      reagendamentos: 0, procedimentos: [{ id: "x", tipo: "CONSULTA", valorCentavos: 100 }], comprovante: null,
      pedidoMedico: null, taxaReagendamentoCentavos: null, taxaEncerramentoCentavos: null,
    };
    const fetchMock = vi.fn().mockResolvedValueOnce(json(200, { items: [snap] })).mockResolvedValueOnce(json(500, {}));
    const repo = new AgendamentoRepositoryHttp(new ClienteHttp(API, fetchMock));
    const lista = await repo.listar({ pacienteId: "pac-1", data: "2026-12-02" });
    expect(lista[0]?.horario.chave()).toBe("2026-12-02 10:00");
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API}/agendamentos?pacienteId=pac-1&data=2026-12-02`);
    await expect(repo.buscarPorId("ag-1")).rejects.toThrow(ErroHttp);
  });
});
