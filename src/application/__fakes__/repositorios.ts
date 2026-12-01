import type { Agendamento } from "@/domain/entities/Agendamento";
import type { Profissional } from "@/domain/entities/Profissional";
import type { Usuario } from "@/domain/entities/Usuario";
import type { AgendamentoRepository, FiltroAgendamentos } from "@/domain/ports/AgendamentoRepository";
import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import type { UsuarioRepository } from "@/domain/ports/UsuarioRepository";
import { Agendamento as AgendamentoEntidade } from "@/domain/entities/Agendamento";

/** Guarda snapshots (como um banco faria) para não vazar referências mutáveis. */
export class AgendamentoRepositoryEmMemoria implements AgendamentoRepository {
  private readonly itens = new Map<string, ReturnType<Agendamento["paraSnapshot"]>>();

  async salvar(agendamento: Agendamento): Promise<void> {
    this.itens.set(agendamento.id, agendamento.paraSnapshot());
  }
  async buscarPorId(id: string): Promise<Agendamento | null> {
    const snap = this.itens.get(id);
    return snap ? AgendamentoEntidade.reconstituir(snap) : null;
  }
  async listar(filtro: FiltroAgendamentos = {}): Promise<readonly Agendamento[]> {
    return [...this.itens.values()]
      .filter((s) => !filtro.pacienteId || s.pacienteId === filtro.pacienteId)
      .filter((s) => !filtro.profissionalId || s.profissionalId === filtro.profissionalId)
      .filter((s) => !filtro.data || s.data === filtro.data)
      .map((s) => AgendamentoEntidade.reconstituir(s));
  }
}

export class ProfissionalRepositoryEmMemoria implements ProfissionalRepository {
  private readonly itens = new Map<string, Profissional>();
  async salvar(p: Profissional): Promise<void> {
    this.itens.set(p.id, p);
  }
  async buscarPorId(id: string): Promise<Profissional | null> {
    return this.itens.get(id) ?? null;
  }
  async listar(): Promise<readonly Profissional[]> {
    return [...this.itens.values()];
  }
}

export class UsuarioRepositoryEmMemoria implements UsuarioRepository {
  private readonly itens = new Map<string, Usuario>();
  async salvar(u: Usuario): Promise<void> {
    this.itens.set(u.id, u);
  }
  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.itens.get(id) ?? null;
  }
  async buscarPorEmail(email: string): Promise<Usuario | null> {
    return [...this.itens.values()].find((u) => u.email === email.trim().toLowerCase()) ?? null;
  }
  async listar(): Promise<readonly Usuario[]> {
    return [...this.itens.values()];
  }
}
