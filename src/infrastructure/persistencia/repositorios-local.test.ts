import { beforeEach, describe, expect, it } from "vitest";
import { RelogioFixo } from "@/domain/__fakes__/RelogioFixo";
import { Agendamento } from "@/domain/entities/Agendamento";
import { ProcedimentoAgendado } from "@/domain/entities/ProcedimentoAgendado";
import { Dinheiro } from "@/domain/value-objects/Dinheiro";
import { Horario } from "@/domain/value-objects/Horario";
import { ArmazenamentoCheioError, ArmazenamentoLocal } from "./ArmazenamentoLocal";
import { AgendamentoRepositoryLocal, NotificadorLocal, ProfissionalRepositoryLocal, UsuarioRepositoryLocal } from "./repositorios";
import { HashDeSenhaWebCrypto } from "../seguranca/HashDeSenhaWebCrypto";
import { executarSeed, SENHA_DEMO } from "../seed";

const PREFIXO = "av04:2:";

function novoAgendamento(id = "ag-1") {
  return Agendamento.agendar({
    id,
    pacienteId: "pac-1",
    profissionalId: "prof-1",
    horario: Horario.create("2026-12-02", "10:00"),
    procedimentos: [ProcedimentoAgendado.create({ id: `${id}-p`, tipo: "CONSULTA", valor: Dinheiro.create(15000) })],
    relogio: new RelogioFixo(),
  });
}

describe("Repositórios localStorage", () => {
  beforeEach(() => localStorage.clear());

  it("grava agendamentos sob a chave prefixada av04:2:agendamentos e relê via mapper", async () => {
    const repo = new AgendamentoRepositoryLocal(new ArmazenamentoLocal(localStorage));
    await repo.salvar(novoAgendamento());
    expect(localStorage.getItem(`${PREFIXO}agendamentos`)).toContain('"ag-1"');
    const lido = await repo.buscarPorId("ag-1");
    expect(lido?.valorTotal().centavos).toBe(15000);
    expect(await repo.listar({ pacienteId: "outro" })).toHaveLength(0);
  });

  it("dado corrompido não derruba o app: JSON inválido vira lista vazia e itens inválidos são descartados", async () => {
    const repo = new AgendamentoRepositoryLocal(new ArmazenamentoLocal(localStorage));
    localStorage.setItem(`${PREFIXO}agendamentos`, "{isso não é json");
    expect(await repo.listar()).toEqual([]);

    await repo.salvar(novoAgendamento("ag-ok"));
    const bruto = JSON.parse(localStorage.getItem(`${PREFIXO}agendamentos`) ?? "[]") as unknown[];
    localStorage.setItem(`${PREFIXO}agendamentos`, JSON.stringify([...bruto, { id: 1, lixo: true }, { ...(bruto[0] as object), id: "ag-ruim", hora: "08:15" }]));
    const lista = await repo.listar();
    expect(lista.map((a) => a.id)).toEqual(["ag-ok"]);
  });

  it("QuotaExceededError vira ArmazenamentoCheioError com mensagem clara", async () => {
    const cheio: Pick<Storage, "getItem" | "setItem" | "removeItem"> = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("quota", "QuotaExceededError");
      },
      removeItem: () => undefined,
    };
    const repo = new AgendamentoRepositoryLocal(new ArmazenamentoLocal(cheio));
    await expect(repo.salvar(novoAgendamento())).rejects.toThrow(ArmazenamentoCheioError);
    await expect(repo.salvar(novoAgendamento())).rejects.toThrow(/armazenamento do navegador está cheio/i);
  });

  it("NotificadorLocal persiste em av04:2:notificacoes, filtra por destinatário e dispara o callback (toast)", async () => {
    const recebidas: string[] = [];
    const notificador = new NotificadorLocal(new ArmazenamentoLocal(localStorage), (n) => recebidas.push(n.mensagem));
    await notificador.notificar({ id: "n1", destinatarioId: "pac-1", mensagem: "olá", criadaEm: "2026-12-01T12:00:00.000Z" });
    await notificador.notificar({ id: "n2", destinatarioId: "pac-2", mensagem: "oi", criadaEm: "2026-12-01T12:00:00.000Z" });
    expect(recebidas).toEqual(["olá", "oi"]);
    expect(await notificador.listar("pac-1")).toHaveLength(1);
    expect(await notificador.listar()).toHaveLength(2);
    expect(localStorage.getItem(`${PREFIXO}notificacoes`)).toContain("olá");
  });
});

describe("HashDeSenhaWebCrypto (SHA-256 + salt)", () => {
  it("gera hashes diferentes para a mesma senha (salt) e verifica corretamente", async () => {
    const hash = new HashDeSenhaWebCrypto();
    const h1 = await hash.gerar("Av04@2026");
    const h2 = await hash.gerar("Av04@2026");
    expect(h1).not.toBe(h2);
    expect(h1).not.toContain("Av04@2026");
    expect(h1).toMatch(/^sha256\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(await hash.verificar("Av04@2026", h1)).toBe(true);
    expect(await hash.verificar("errada", h1)).toBe(false);
    expect(await hash.verificar("Av04@2026", "formato-invalido")).toBe(false);
  });
});

describe("Seed idempotente", () => {
  beforeEach(() => localStorage.clear());

  it("cria 3 profissionais e 4 usuários com senha só em hash; rodar de novo não duplica", async () => {
    const armazenamento = new ArmazenamentoLocal(localStorage);
    const usuarios = new UsuarioRepositoryLocal(armazenamento);
    const profissionais = new ProfissionalRepositoryLocal(armazenamento);
    const hash = new HashDeSenhaWebCrypto();

    await executarSeed({ usuarios, profissionais, hash });
    await executarSeed({ usuarios, profissionais, hash });

    expect(await profissionais.listar()).toHaveLength(3);
    const lista = await usuarios.listar();
    expect(lista.map((u) => u.email).sort()).toEqual([
      "paciente2@av04.test",
      "paciente@av04.test",
      "recepcionista2@av04.test",
      "recepcionista@av04.test",
    ]);
    expect(localStorage.getItem(`${PREFIXO}usuarios`)).not.toContain(SENHA_DEMO);
    const paciente = await usuarios.buscarPorEmail("paciente@av04.test");
    expect(await hash.verificar(SENHA_DEMO, paciente?.senhaHash ?? "")).toBe(true);
  });
});
