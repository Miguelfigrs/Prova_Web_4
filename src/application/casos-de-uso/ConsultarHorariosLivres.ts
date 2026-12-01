import type { AgendamentoRepository } from "@/domain/ports/AgendamentoRepository";
import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import type { Relogio } from "@/domain/ports/Relogio";
import { ValidadorConflitoDeAgenda } from "@/domain/services/ValidadorConflitoDeAgenda";
import { NaoEncontradoError } from "../erros";

export interface ConsultarHorariosLivresInput {
  readonly profissionalId: string;
  readonly data: string;
}

export class ConsultarHorariosLivres {
  private readonly validador = new ValidadorConflitoDeAgenda();

  constructor(
    private readonly deps: {
      readonly agendamentos: AgendamentoRepository;
      readonly profissionais: ProfissionalRepository;
      readonly relogio: Relogio;
    },
  ) {}

  async execute(input: ConsultarHorariosLivresInput): Promise<readonly string[]> {
    if (!(await this.deps.profissionais.buscarPorId(input.profissionalId))) throw new NaoEncontradoError("Profissional");
    const existentes = await this.deps.agendamentos.listar({ profissionalId: input.profissionalId, data: input.data });
    return this.validador
      .horariosLivres(existentes, input.profissionalId, input.data, this.deps.relogio)
      .map((h) => h.hora);
  }
}
