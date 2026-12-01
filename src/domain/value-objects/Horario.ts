import { DiaNaoUtilError, HorarioForaDaGradeError, HorarioInvalidoError } from "../erros";

const DATA_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const HORA_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const PRIMEIRO_MINUTO = 8 * 60;
const ULTIMO_MINUTO = 17 * 60 + 30;
const OFFSET_SAO_PAULO = "-03:00"; // decisão 18: offset fixo, sem horário de verão

/** Início de um slot de atendimento (data AAAA-MM-DD + hora HH:MM, fuso de São Paulo). */
export class Horario {
  static readonly DURACAO_SLOT_MINUTOS = 30;

  private constructor(
    readonly data: string,
    readonly hora: string,
  ) {
    Object.freeze(this);
  }

  static create(data: string, hora: string): Horario {
    const d = DATA_RE.exec(data);
    const h = HORA_RE.exec(hora);
    if (!d || !h) throw new HorarioInvalidoError();
    const [ano, mes, dia] = [Number(d[1]), Number(d[2]), Number(d[3])];
    const utc = new Date(Date.UTC(ano, mes - 1, dia));
    if (utc.getUTCFullYear() !== ano || utc.getUTCMonth() !== mes - 1 || utc.getUTCDate() !== dia) {
      throw new HorarioInvalidoError("Data inexistente.");
    }
    const diaDaSemana = utc.getUTCDay();
    if (diaDaSemana === 0 || diaDaSemana === 6) throw new DiaNaoUtilError();
    const minutos = Number(h[1]) * 60 + Number(h[2]);
    if (minutos < PRIMEIRO_MINUTO || minutos > ULTIMO_MINUTO || minutos % Horario.DURACAO_SLOT_MINUTOS !== 0) {
      throw new HorarioForaDaGradeError();
    }
    return new Horario(data, hora);
  }

  /** Todos os slots válidos de um dia; vazio se não for dia útil. */
  static slotsDoDia(data: string): Horario[] {
    const slots: Horario[] = [];
    for (let m = PRIMEIRO_MINUTO; m <= ULTIMO_MINUTO; m += Horario.DURACAO_SLOT_MINUTOS) {
      const hora = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      try {
        slots.push(Horario.create(data, hora));
      } catch (erro) {
        if (erro instanceof DiaNaoUtilError) return [];
        throw erro;
      }
    }
    return slots;
  }

  /** Instante (ms desde epoch) do início do slot. */
  instante(): number {
    return Date.parse(`${this.data}T${this.hora}:00${OFFSET_SAO_PAULO}`);
  }

  fimDoSlot(): number {
    return this.instante() + Horario.DURACAO_SLOT_MINUTOS * 60_000;
  }

  chave(): string {
    return `${this.data} ${this.hora}`;
  }

  igual(outro: Horario): boolean {
    return this.data === outro.data && this.hora === outro.hora;
  }
}
