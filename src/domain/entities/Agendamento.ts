import {
  AgendamentoEncerradoError,
  AgendamentoJaIniciadoError,
  ConfirmacaoForaDoPrazoError,
  FaltaAntesDoHorarioError,
  HorarioNoPassadoError,
  QuantidadeDeProcedimentosInvalidaError,
  RealizacaoAntesDoHorarioError,
  ReagendamentoJaRealizadoError,
  TransicaoDeEstadoInvalidaError,
} from "../erros";
import type { Relogio } from "../ports/Relogio";
import { CalculadoraTaxaCancelamento } from "../services/CalculadoraTaxaCancelamento";
import { CalculadoraTaxaFalta } from "../services/CalculadoraTaxaFalta";
import { ComprovanteAssinado } from "../value-objects/ComprovanteAssinado";
import { Dinheiro } from "../value-objects/Dinheiro";
import { Horario } from "../value-objects/Horario";
import { PedidoMedico, type DadosPedidoMedico } from "../value-objects/PedidoMedico";
import { ProcedimentoAgendado, type TipoProcedimento } from "./ProcedimentoAgendado";

export type EstadoAgendamento = "AGENDADO" | "CONFIRMADO" | "REALIZADO" | "CANCELADO" | "FALTOU";

export const ESTADOS_ATIVOS: readonly EstadoAgendamento[] = ["AGENDADO", "CONFIRMADO"];
export const MIN_PROCEDIMENTOS = 1;
export const MAX_PROCEDIMENTOS = 3;
export const MAX_REAGENDAMENTOS = 1;
export const ANTECEDENCIA_MINIMA_CONFIRMACAO_MS = 2 * 60 * 60 * 1000;

export interface SnapshotAgendamento {
  readonly id: string;
  readonly pacienteId: string;
  readonly profissionalId: string;
  readonly data: string;
  readonly hora: string;
  readonly estado: EstadoAgendamento;
  readonly reagendamentos: number;
  readonly procedimentos: readonly {
    readonly id: string;
    readonly tipo: TipoProcedimento;
    readonly valorCentavos: number;
  }[];
  readonly comprovante: string | null;
  readonly pedidoMedico: DadosPedidoMedico | null;
  readonly taxaReagendamentoCentavos: number | null;
  readonly taxaEncerramentoCentavos: number | null;
}

export interface NovoAgendamento {
  readonly id: string;
  readonly pacienteId: string;
  readonly profissionalId: string;
  readonly horario: Horario;
  readonly procedimentos: readonly ProcedimentoAgendado[];
  readonly relogio: Relogio;
}

interface Estado {
  readonly id: string;
  readonly pacienteId: string;
  readonly profissionalId: string;
  horario: Horario;
  estado: EstadoAgendamento;
  reagendamentos: number;
  readonly procedimentos: readonly ProcedimentoAgendado[];
  comprovante: ComprovanteAssinado | null;
  pedidoMedico: PedidoMedico | null;
  taxaReagendamento: Dinheiro | null;
  taxaEncerramento: Dinheiro | null;
}

const calculadoraCancelamento = new CalculadoraTaxaCancelamento();
const calculadoraFalta = new CalculadoraTaxaFalta();

/**
 * Aggregate root. O estado só muda pelos métodos de comportamento; não há setters.
 * Cada agendamento ocupa um único slot de 30 min, independente da quantidade de procedimentos.
 */
export class Agendamento {
  private readonly s: Estado;

  private constructor(estado: Estado) {
    this.s = estado;
  }

  static agendar(novo: NovoAgendamento): Agendamento {
    Agendamento.garantirQuantidade(novo.procedimentos.length);
    Agendamento.garantirFuturo(novo.horario, novo.relogio);
    return new Agendamento({
      id: novo.id,
      pacienteId: novo.pacienteId,
      profissionalId: novo.profissionalId,
      horario: novo.horario,
      estado: "AGENDADO",
      reagendamentos: 0,
      procedimentos: Object.freeze([...novo.procedimentos]),
      comprovante: null,
      pedidoMedico: null,
      taxaReagendamento: null,
      taxaEncerramento: null,
    });
  }

  static reconstituir(snap: SnapshotAgendamento): Agendamento {
    Agendamento.garantirQuantidade(snap.procedimentos.length);
    const centavos = (v: number | null) => (v === null ? null : Dinheiro.create(v));
    return new Agendamento({
      id: snap.id,
      pacienteId: snap.pacienteId,
      profissionalId: snap.profissionalId,
      horario: Horario.create(snap.data, snap.hora),
      estado: snap.estado,
      reagendamentos: snap.reagendamentos,
      procedimentos: Object.freeze(
        snap.procedimentos.map((p) =>
          ProcedimentoAgendado.create({ id: p.id, tipo: p.tipo, valor: Dinheiro.create(p.valorCentavos) }),
        ),
      ),
      comprovante: snap.comprovante ? ComprovanteAssinado.create(snap.comprovante) : null,
      pedidoMedico: snap.pedidoMedico ? PedidoMedico.reconstituir(snap.pedidoMedico) : null,
      taxaReagendamento: centavos(snap.taxaReagendamentoCentavos),
      taxaEncerramento: centavos(snap.taxaEncerramentoCentavos),
    });
  }

  // ---- leitura ----
  get id(): string {
    return this.s.id;
  }
  get pacienteId(): string {
    return this.s.pacienteId;
  }
  get profissionalId(): string {
    return this.s.profissionalId;
  }
  get horario(): Horario {
    return this.s.horario;
  }
  get estado(): EstadoAgendamento {
    return this.s.estado;
  }
  get reagendamentos(): number {
    return this.s.reagendamentos;
  }
  get procedimentos(): readonly ProcedimentoAgendado[] {
    return this.s.procedimentos;
  }
  get comprovante(): ComprovanteAssinado | null {
    return this.s.comprovante;
  }
  get pedidoMedico(): PedidoMedico | null {
    return this.s.pedidoMedico;
  }
  get taxaReagendamento(): Dinheiro | null {
    return this.s.taxaReagendamento;
  }
  get taxaEncerramento(): Dinheiro | null {
    return this.s.taxaEncerramento;
  }

  valorTotal(): Dinheiro {
    return this.s.procedimentos.reduce((total, p) => total.somar(p.valor), Dinheiro.zero());
  }

  estaAtivo(): boolean {
    return ESTADOS_ATIVOS.includes(this.s.estado);
  }

  fimDoSlot(): number {
    return this.s.horario.fimDoSlot();
  }

  // ---- comportamento ----
  confirmarPresenca(relogio: Relogio): void {
    this.garantirAtivo();
    if (this.s.estado !== "AGENDADO") throw new TransicaoDeEstadoInvalidaError("A presença já foi confirmada.");
    if (this.antecedenciaMs(relogio) < ANTECEDENCIA_MINIMA_CONFIRMACAO_MS) throw new ConfirmacaoForaDoPrazoError();
    this.s.estado = "CONFIRMADO";
  }

  /** Reagenda uma única vez; < 24h cobra 30% (decisão 3a-B); volta a AGENDADO (decisão 11). */
  reagendar(novoHorario: Horario, relogio: Relogio): Dinheiro {
    this.garantirAtivo();
    if (this.s.reagendamentos >= MAX_REAGENDAMENTOS) throw new ReagendamentoJaRealizadoError();
    this.garantirNaoIniciado(relogio);
    Agendamento.garantirFuturo(novoHorario, relogio);
    const taxa = calculadoraCancelamento.calcular(this.valorTotal(), this.s.horario, relogio);
    this.s.horario = novoHorario;
    this.s.reagendamentos += 1;
    this.s.estado = "AGENDADO";
    this.s.taxaReagendamento = taxa;
    return taxa;
  }

  cancelar(relogio: Relogio): Dinheiro {
    this.garantirAtivo();
    this.garantirNaoIniciado(relogio);
    const taxa = calculadoraCancelamento.calcular(this.valorTotal(), this.s.horario, relogio);
    this.s.estado = "CANCELADO";
    this.s.taxaEncerramento = taxa;
    return taxa;
  }

  /** Só estritamente depois do início do horário; cobra 50% (decisão 4). */
  marcarFalta(relogio: Relogio): Dinheiro {
    this.garantirAtivo();
    if (relogio.agora().getTime() <= this.s.horario.instante()) throw new FaltaAntesDoHorarioError();
    const taxa = calculadoraFalta.calcular(this.valorTotal());
    this.s.estado = "FALTOU";
    this.s.taxaEncerramento = taxa;
    return taxa;
  }

  marcarRealizado(relogio: Relogio): void {
    this.garantirAtivo();
    if (relogio.agora().getTime() < this.s.horario.instante()) throw new RealizacaoAntesDoHorarioError();
    this.s.estado = "REALIZADO";
    this.s.taxaEncerramento = Dinheiro.zero();
  }

  registrarComprovante(codigo: string): void {
    this.s.comprovante = ComprovanteAssinado.create(codigo);
  }

  anexarPedidoMedico(pedido: PedidoMedico): void {
    this.garantirAtivo();
    this.s.pedidoMedico = pedido;
  }

  paraSnapshot(): SnapshotAgendamento {
    return {
      id: this.s.id,
      pacienteId: this.s.pacienteId,
      profissionalId: this.s.profissionalId,
      data: this.s.horario.data,
      hora: this.s.horario.hora,
      estado: this.s.estado,
      reagendamentos: this.s.reagendamentos,
      procedimentos: this.s.procedimentos.map((p) => ({ id: p.id, tipo: p.tipo, valorCentavos: p.valor.centavos })),
      comprovante: this.s.comprovante?.codigo ?? null,
      pedidoMedico: this.s.pedidoMedico?.paraDados() ?? null,
      taxaReagendamentoCentavos: this.s.taxaReagendamento?.centavos ?? null,
      taxaEncerramentoCentavos: this.s.taxaEncerramento?.centavos ?? null,
    };
  }

  // ---- invariantes ----
  private antecedenciaMs(relogio: Relogio): number {
    return this.s.horario.instante() - relogio.agora().getTime();
  }

  private garantirAtivo(): void {
    if (!this.estaAtivo()) throw new AgendamentoEncerradoError();
  }

  private garantirNaoIniciado(relogio: Relogio): void {
    if (this.antecedenciaMs(relogio) <= 0) throw new AgendamentoJaIniciadoError();
  }

  private static garantirQuantidade(qtd: number): void {
    if (qtd < MIN_PROCEDIMENTOS || qtd > MAX_PROCEDIMENTOS) throw new QuantidadeDeProcedimentosInvalidaError();
  }

  private static garantirFuturo(horario: Horario, relogio: Relogio): void {
    if (horario.instante() <= relogio.agora().getTime()) throw new HorarioNoPassadoError();
  }
}
