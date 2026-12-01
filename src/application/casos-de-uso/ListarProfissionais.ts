import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import { paraProfissionalDTO, type ProfissionalDTO } from "../dtos";

export class ListarProfissionais {
  constructor(private readonly deps: { readonly profissionais: ProfissionalRepository }) {}

  async execute(): Promise<readonly ProfissionalDTO[]> {
    const lista = await this.deps.profissionais.listar();
    return lista.map(paraProfissionalDTO).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }
}
