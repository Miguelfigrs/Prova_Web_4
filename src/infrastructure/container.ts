import type { SessaoDTO } from "@/application/dtos";
import { AgendarConsulta } from "@/application/casos-de-uso/AgendarConsulta";
import { AnexarPedidoMedico } from "@/application/casos-de-uso/AnexarPedidoMedico";
import { AutenticarUsuario } from "@/application/casos-de-uso/AutenticarUsuario";
import { CadastrarProfissional } from "@/application/casos-de-uso/CadastrarProfissional";
import { CancelarAgendamento } from "@/application/casos-de-uso/CancelarAgendamento";
import { ConfirmarPresenca } from "@/application/casos-de-uso/ConfirmarPresenca";
import { ConsultarHorariosLivres } from "@/application/casos-de-uso/ConsultarHorariosLivres";
import { ListarMeusAgendamentos } from "@/application/casos-de-uso/ListarMeusAgendamentos";
import { ListarNotificacoes } from "@/application/casos-de-uso/ListarNotificacoes";
import { ListarPacientes } from "@/application/casos-de-uso/ListarPacientes";
import { ListarProfissionais } from "@/application/casos-de-uso/ListarProfissionais";
import { MarcarFalta } from "@/application/casos-de-uso/MarcarFalta";
import { MarcarRealizado } from "@/application/casos-de-uso/MarcarRealizado";
import { ObterAgendamentoPorId } from "@/application/casos-de-uso/ObterAgendamentoPorId";
import { ReagendarConsulta } from "@/application/casos-de-uso/ReagendarConsulta";
import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import type { Assinador } from "@/domain/ports/Assinador";
import type { Notificacao } from "@/domain/ports/Notificador";
import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import type { Relogio } from "@/domain/ports/Relogio";
import { ClienteHttp, type FetchLike } from "./http/ClienteHttp";
import { AgendamentoRepositoryHttp, ProfissionalRepositoryHttp } from "./http/repositorios";
import { ArmazenamentoLocal, type StorageLike } from "./persistencia/ArmazenamentoLocal";
import {
  AgendamentoRepositoryLocal,
  NotificadorLocal,
  ProfissionalRepositoryLocal,
  UsuarioRepositoryLocal,
} from "./persistencia/repositorios";
import { SessaoSchema } from "./persistencia/schemas";
import { executarSeed } from "./seed";
import { AssinadorHttp } from "./seguranca/AssinadorHttp";
import { HashDeSenhaWebCrypto } from "./seguranca/HashDeSenhaWebCrypto";
import { GeradorDeIdUuid, RelogioSistema } from "./servicos";

export type FonteDeDados = "local" | "http";

export interface OpcoesContainer {
  readonly storage: StorageLike;
  readonly fonte: FonteDeDados;
  readonly apiUrl: string;
  readonly fetchFn?: FetchLike;
  readonly relogio?: Relogio;
  readonly assinador?: Assinador;
}

/** Composition Root único: escolhe a fonte de dados e injeta todos os ports nos casos de uso. */
export function criarContainer(opcoes: OpcoesContainer) {
  const armazenamento = new ArmazenamentoLocal(opcoes.storage);
  const relogio = opcoes.relogio ?? new RelogioSistema();
  const ids = new GeradorDeIdUuid();
  const hash = new HashDeSenhaWebCrypto();
  const assinador = opcoes.assinador ?? new AssinadorHttp(opcoes.fetchFn);
  const usuarios = new UsuarioRepositoryLocal(armazenamento);

  let agendamentos: AgendamentoRepository;
  let profissionais: ProfissionalRepository;
  if (opcoes.fonte === "http") {
    const http = new ClienteHttp(opcoes.apiUrl, opcoes.fetchFn);
    agendamentos = new AgendamentoRepositoryHttp(http);
    profissionais = new ProfissionalRepositoryHttp(http);
  } else {
    agendamentos = new AgendamentoRepositoryLocal(armazenamento);
    profissionais = new ProfissionalRepositoryLocal(armazenamento);
  }

  const ouvintes = new Set<(n: Notificacao) => void>();
  const notificador = new NotificadorLocal(armazenamento, (n) => ouvintes.forEach((f) => f(n)));
  const deps = { agendamentos, profissionais, usuarios, relogio, assinador, ids, notificador };

  const pronto = executarSeed({ usuarios, profissionais: opcoes.fonte === "local" ? profissionais : null, hash });

  return {
    pronto,
    fonte: opcoes.fonte,
    relogio,
    inscreverNotificacoes(fn: (n: Notificacao) => void): () => void {
      ouvintes.add(fn);
      return () => ouvintes.delete(fn);
    },
    sessao: {
      ler: (): SessaoDTO | null => armazenamento.lerValor("sessao", SessaoSchema),
      salvar: (s: SessaoDTO): void => armazenamento.gravarValor("sessao", s),
      limpar: (): void => armazenamento.remover("sessao"),
    },
    casos: {
      autenticarUsuario: new AutenticarUsuario({ usuarios, hash }),
      cadastrarProfissional: new CadastrarProfissional(deps),
      listarProfissionais: new ListarProfissionais(deps),
      consultarHorariosLivres: new ConsultarHorariosLivres(deps),
      agendarConsulta: new AgendarConsulta(deps),
      confirmarPresenca: new ConfirmarPresenca(deps),
      cancelarAgendamento: new CancelarAgendamento(deps),
      reagendarConsulta: new ReagendarConsulta(deps),
      marcarFalta: new MarcarFalta(deps),
      marcarRealizado: new MarcarRealizado(deps),
      listarMeusAgendamentos: new ListarMeusAgendamentos(deps),
      obterAgendamentoPorId: new ObterAgendamentoPorId(deps),
      anexarPedidoMedico: new AnexarPedidoMedico(deps),
      listarNotificacoes: new ListarNotificacoes({ historico: notificador }),
      listarPacientes: new ListarPacientes(deps),
    },
  };
}

export type Container = ReturnType<typeof criarContainer>;

let instancia: Container | null = null;

/** Instância única no navegador, configurada por NEXT_PUBLIC_DATA_SOURCE (padrão: local). */
export function obterContainer(): Container {
  if (!instancia) {
    instancia = criarContainer({
      storage: window.localStorage,
      fonte: process.env.NEXT_PUBLIC_DATA_SOURCE === "http" ? "http" : "local",
      apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
    });
  }
  return instancia;
}
