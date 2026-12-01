import type { HistoricoDeNotificacoes } from "@/application/ports/HistoricoDeNotificacoes";
import type { Agendamento } from "@/domain/entities/Agendamento";
import type { Profissional } from "@/domain/entities/Profissional";
import type { Usuario } from "@/domain/entities/Usuario";
import type { AgendamentoRepository, FiltroAgendamentos } from "@/domain/ports/AgendamentoRepository";
import type { Notificacao, Notificador } from "@/domain/ports/Notificador";
import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import type { UsuarioRepository } from "@/domain/ports/UsuarioRepository";
import type { ArmazenamentoLocal } from "./ArmazenamentoLocal";
import { AgendamentoMapper, mapearSeguro, ProfissionalMapper, UsuarioMapper } from "./mappers";
import {
  AgendamentoPersistidoSchema,
  NotificacaoPersistidaSchema,
  ProfissionalPersistidoSchema,
  UsuarioPersistidoSchema,
} from "./schemas";

function upsert<T extends { id: string }>(lista: readonly T[], item: T): T[] {
  return [...lista.filter((x) => x.id !== item.id), item];
}

export class AgendamentoRepositoryLocal implements AgendamentoRepository {
  private static readonly COLECAO = "agendamentos";
  constructor(private readonly armazenamento: ArmazenamentoLocal) {}

  private ler(): Agendamento[] {
    const dtos = this.armazenamento.lerColecao(AgendamentoRepositoryLocal.COLECAO, AgendamentoPersistidoSchema);
    return mapearSeguro(dtos, AgendamentoMapper.paraDominio);
  }

  async salvar(agendamento: Agendamento): Promise<void> {
    const atuais = this.ler().map(AgendamentoMapper.paraPersistencia);
    this.armazenamento.gravarColecao(AgendamentoRepositoryLocal.COLECAO, upsert(atuais, AgendamentoMapper.paraPersistencia(agendamento)));
  }
  async buscarPorId(id: string): Promise<Agendamento | null> {
    return this.ler().find((a) => a.id === id) ?? null;
  }
  async listar(filtro: FiltroAgendamentos = {}): Promise<readonly Agendamento[]> {
    return this.ler().filter(
      (a) =>
        (!filtro.pacienteId || a.pacienteId === filtro.pacienteId) &&
        (!filtro.profissionalId || a.profissionalId === filtro.profissionalId) &&
        (!filtro.data || a.horario.data === filtro.data),
    );
  }
}

export class ProfissionalRepositoryLocal implements ProfissionalRepository {
  private static readonly COLECAO = "profissionais";
  constructor(private readonly armazenamento: ArmazenamentoLocal) {}

  private ler(): Profissional[] {
    return mapearSeguro(
      this.armazenamento.lerColecao(ProfissionalRepositoryLocal.COLECAO, ProfissionalPersistidoSchema),
      ProfissionalMapper.paraDominio,
    );
  }
  async salvar(p: Profissional): Promise<void> {
    const atuais = this.ler().map(ProfissionalMapper.paraPersistencia);
    this.armazenamento.gravarColecao(ProfissionalRepositoryLocal.COLECAO, upsert(atuais, ProfissionalMapper.paraPersistencia(p)));
  }
  async buscarPorId(id: string): Promise<Profissional | null> {
    return this.ler().find((p) => p.id === id) ?? null;
  }
  async listar(): Promise<readonly Profissional[]> {
    return this.ler();
  }
}

export class UsuarioRepositoryLocal implements UsuarioRepository {
  private static readonly COLECAO = "usuarios";
  constructor(private readonly armazenamento: ArmazenamentoLocal) {}

  private ler(): Usuario[] {
    return mapearSeguro(
      this.armazenamento.lerColecao(UsuarioRepositoryLocal.COLECAO, UsuarioPersistidoSchema),
      UsuarioMapper.paraDominio,
    );
  }
  async salvar(u: Usuario): Promise<void> {
    const atuais = this.ler().map(UsuarioMapper.paraPersistencia);
    this.armazenamento.gravarColecao(UsuarioRepositoryLocal.COLECAO, upsert(atuais, UsuarioMapper.paraPersistencia(u)));
  }
  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.ler().find((u) => u.id === id) ?? null;
  }
  async buscarPorEmail(email: string): Promise<Usuario | null> {
    const alvo = email.trim().toLowerCase();
    return this.ler().find((u) => u.email === alvo) ?? null;
  }
  async listar(): Promise<readonly Usuario[]> {
    return this.ler();
  }
}

/** Persiste o histórico (visível em /notificacoes) e avisa a UI (toast) via callback. */
export class NotificadorLocal implements Notificador, HistoricoDeNotificacoes {
  private static readonly COLECAO = "notificacoes";
  constructor(
    private readonly armazenamento: ArmazenamentoLocal,
    private readonly aoNotificar: (n: Notificacao) => void = () => undefined,
  ) {}

  async notificar(notificacao: Notificacao): Promise<void> {
    const atuais = this.armazenamento.lerColecao(NotificadorLocal.COLECAO, NotificacaoPersistidaSchema);
    this.armazenamento.gravarColecao(NotificadorLocal.COLECAO, [...atuais, notificacao]);
    this.aoNotificar(notificacao);
  }
  async listar(destinatarioId?: string): Promise<readonly Notificacao[]> {
    return this.armazenamento
      .lerColecao(NotificadorLocal.COLECAO, NotificacaoPersistidaSchema)
      .filter((n) => !destinatarioId || n.destinatarioId === destinatarioId);
  }
}
