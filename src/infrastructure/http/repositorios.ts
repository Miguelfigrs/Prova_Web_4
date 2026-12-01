import { z } from "zod";
import type { Agendamento } from "@/domain/entities/Agendamento";
import type { Profissional } from "@/domain/entities/Profissional";
import type { AgendamentoRepository, FiltroAgendamentos } from "@/domain/ports/AgendamentoRepository";
import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import { AgendamentoMapper, mapearSeguro, ProfissionalMapper } from "../persistencia/mappers";
import { AgendamentoPersistidoSchema } from "../persistencia/schemas";
import { ErroHttp, type ClienteHttp } from "./ClienteHttp";

/**
 * Tipo de transporte de profissional. O contrato mínimo garante { id, nome, especialidade };
 * valores são opcionais e assumem 0 quando o servidor não os envia.
 */
const ProfissionalTransporteSchema = z.object({
  id: z.string().min(1),
  nome: z.string(),
  especialidade: z.string(),
  valorConsultaCentavos: z.number().int().nonnegative().default(0),
  valorExameCentavos: z.number().int().nonnegative().default(0),
});
const ListaProfissionaisSchema = z.object({ items: z.array(ProfissionalTransporteSchema) });
const ListaAgendamentosSchema = z.object({ items: z.array(AgendamentoPersistidoSchema) });

async function nuloSe404<T>(promessa: Promise<T>): Promise<T | null> {
  try {
    return await promessa;
  } catch (erro) {
    if (erro instanceof ErroHttp && erro.status === 404) return null;
    throw erro;
  }
}

export class ProfissionalRepositoryHttp implements ProfissionalRepository {
  constructor(private readonly http: ClienteHttp) {}

  async listar(): Promise<readonly Profissional[]> {
    const { items } = await this.http.get("/profissionais", ListaProfissionaisSchema);
    return mapearSeguro(items, ProfissionalMapper.paraDominio);
  }
  async buscarPorId(id: string): Promise<Profissional | null> {
    const dto = await nuloSe404(this.http.get(`/profissionais/${encodeURIComponent(id)}`, ProfissionalTransporteSchema));
    return dto ? ProfissionalMapper.paraDominio(dto) : null;
  }
  async salvar(p: Profissional): Promise<void> {
    await this.http.post("/profissionais", ProfissionalMapper.paraPersistencia(p));
  }
}

/** POST /agendamentos cria (e, por id, atualiza) — o servidor faz upsert. */
export class AgendamentoRepositoryHttp implements AgendamentoRepository {
  constructor(private readonly http: ClienteHttp) {}

  async salvar(agendamento: Agendamento): Promise<void> {
    await this.http.post("/agendamentos", AgendamentoMapper.paraPersistencia(agendamento));
  }
  async buscarPorId(id: string): Promise<Agendamento | null> {
    const dto = await nuloSe404(this.http.get(`/agendamentos/${encodeURIComponent(id)}`, AgendamentoPersistidoSchema));
    return dto ? AgendamentoMapper.paraDominio(dto) : null;
  }
  async listar(filtro: FiltroAgendamentos = {}): Promise<readonly Agendamento[]> {
    const params = new URLSearchParams();
    if (filtro.pacienteId) params.set("pacienteId", filtro.pacienteId);
    if (filtro.profissionalId) params.set("profissionalId", filtro.profissionalId);
    if (filtro.data) params.set("data", filtro.data);
    const qs = params.toString();
    const { items } = await this.http.get(`/agendamentos${qs ? `?${qs}` : ""}`, ListaAgendamentosSchema);
    return mapearSeguro(items, AgendamentoMapper.paraDominio);
  }
}
