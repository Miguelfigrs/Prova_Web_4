import { ProfissionalInvalidoError } from "../erros";
import type { Dinheiro } from "../value-objects/Dinheiro";
import type { TipoProcedimento } from "./ProcedimentoAgendado";

export interface DadosProfissional {
  readonly id: string;
  readonly nome: string;
  readonly especialidade: string;
  readonly valorConsulta: Dinheiro;
  readonly valorExame: Dinheiro;
}

export class Profissional {
  private constructor(
    readonly id: string,
    readonly nome: string,
    readonly especialidade: string,
    readonly valorConsulta: Dinheiro,
    readonly valorExame: Dinheiro,
  ) {
    Object.freeze(this);
  }

  static create(dados: DadosProfissional): Profissional {
    const nome = dados.nome.trim();
    const especialidade = dados.especialidade.trim();
    if (!dados.id.trim()) throw new ProfissionalInvalidoError();
    if (!nome) throw new ProfissionalInvalidoError("Informe o nome do profissional.");
    if (!especialidade) throw new ProfissionalInvalidoError("Informe a especialidade do profissional.");
    return new Profissional(dados.id, nome, especialidade, dados.valorConsulta, dados.valorExame);
  }

  precoDe(tipo: TipoProcedimento): Dinheiro {
    return tipo === "CONSULTA" ? this.valorConsulta : this.valorExame;
  }
}
