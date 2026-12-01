import type { Profissional } from "../entities/Profissional";

export interface ProfissionalRepository {
  salvar(profissional: Profissional): Promise<void>;
  buscarPorId(id: string): Promise<Profissional | null>;
  listar(): Promise<readonly Profissional[]>;
}
