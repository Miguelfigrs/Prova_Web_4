import { Profissional } from "@/domain/entities/Profissional";
import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import { Dinheiro } from "@/domain/value-objects/Dinheiro";
import { garantirRecepcionista } from "../autorizacao";
import { paraProfissionalDTO, type Ator, type ProfissionalDTO } from "../dtos";
import type { GeradorDeId } from "../ports/GeradorDeId";

export interface CadastrarProfissionalInput {
  readonly ator: Ator;
  readonly nome: string;
  readonly especialidade: string;
  readonly valorConsultaCentavos: number;
  readonly valorExameCentavos: number;
}

export class CadastrarProfissional {
  constructor(private readonly deps: { readonly profissionais: ProfissionalRepository; readonly ids: GeradorDeId }) {}

  async execute(input: CadastrarProfissionalInput): Promise<ProfissionalDTO> {
    garantirRecepcionista(input.ator);
    const profissional = Profissional.create({
      id: this.deps.ids.gerar(),
      nome: input.nome,
      especialidade: input.especialidade,
      valorConsulta: Dinheiro.create(input.valorConsultaCentavos),
      valorExame: Dinheiro.create(input.valorExameCentavos),
    });
    await this.deps.profissionais.salvar(profissional);
    return paraProfissionalDTO(profissional);
  }
}
