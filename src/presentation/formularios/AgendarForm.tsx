"use client";

import { useId, useState, type FormEvent } from "react";
import type { PacienteResumoDTO } from "@/application/casos-de-uso/ListarPacientes";
import type { ProfissionalDTO } from "@/application/dtos";
import type { TipoProcedimento } from "@/domain/entities/ProcedimentoAgendado";
import { Horario } from "@/domain/value-objects/Horario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatarCentavos } from "@/shared/formatacao";
import { MensagemErro } from "../componentes/Estados";

export interface DadosAgendamento {
  readonly profissionalId: string;
  readonly pacienteId: string | undefined;
  readonly data: string;
  readonly hora: string;
  readonly procedimentos: readonly TipoProcedimento[];
}

interface Props {
  readonly profissionais: readonly ProfissionalDTO[];
  /** Presente apenas para a recepção (agenda em nome do paciente). */
  readonly pacientes?: readonly PacienteResumoDTO[];
  consultarHorarios(profissionalId: string, data: string): Promise<readonly string[]>;
  onAgendar(dados: DadosAgendamento): Promise<void>;
}

type OpcaoProcedimento = TipoProcedimento | "";
const SELECT =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export function AgendarForm({ profissionais, pacientes, consultarHorarios, onAgendar }: Props) {
  const id = useId();
  const [profissionalId, setProfissionalId] = useState(profissionais[0]?.id ?? "");
  const [pacienteId, setPacienteId] = useState(pacientes?.[0]?.id ?? "");
  const [data, setData] = useState("");
  const [hora, setHora] = useState("");
  const [procedimentos, setProcedimentos] = useState<OpcaoProcedimento[]>(["CONSULTA", "", ""]);
  const [livres, setLivres] = useState<readonly string[] | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [ocupado, setOcupado] = useState(false);

  const profissional = profissionais.find((p) => p.id === profissionalId);
  const selecionados = procedimentos.filter((p): p is TipoProcedimento => p !== "");
  const total = selecionados.reduce(
    (soma, p) => soma + (p === "CONSULTA" ? (profissional?.valorConsultaCentavos ?? 0) : (profissional?.valorExameCentavos ?? 0)),
    0,
  );

  async function verHorarios() {
    setErro(null);
    setLivres(null);
    if (!data) {
      setErro("Informe a data para consultar os horários.");
      return;
    }
    try {
      setLivres(await consultarHorarios(profissionalId, data));
    } catch (err) {
      setErro(err);
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      Horario.create(data, hora); // mesma regra do domínio, antes de enviar
    } catch (err) {
      setErro(err);
      return;
    }
    setOcupado(true);
    try {
      await onAgendar({ profissionalId, pacienteId: pacientes ? pacienteId : undefined, data, hora, procedimentos: selecionados });
    } catch (err) {
      setErro(err);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      {pacientes && (
        <div className="space-y-2">
          <Label htmlFor={`${id}-paciente`}>Paciente</Label>
          <select id={`${id}-paciente`} className={SELECT} value={pacienteId} onChange={(e) => setPacienteId(e.target.value)}>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>{`${p.nome} — ${p.cpfMascarado}`}</option>
            ))}
          </select>
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor={`${id}-profissional`}>Profissional</Label>
        <select
          id={`${id}-profissional`}
          className={SELECT}
          value={profissionalId}
          onChange={(e) => {
            setProfissionalId(e.target.value);
            setLivres(null);
          }}
        >
          {profissionais.map((p) => (
            <option key={p.id} value={p.id}>{`${p.nome} — ${p.especialidade}`}</option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Procedimentos (1 a 3, ocupam um único horário de 30 min)</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {procedimentos.map((valor, i) => (
            <div key={i} className="space-y-1">
              <Label htmlFor={`${id}-proc-${i}`}>{`Procedimento ${i + 1}`}</Label>
              <select
                id={`${id}-proc-${i}`}
                className={SELECT}
                value={valor}
                onChange={(e) =>
                  setProcedimentos((atual) => atual.map((v, j) => (j === i ? (e.target.value as OpcaoProcedimento) : v)))
                }
              >
                <option value="">Nenhum</option>
                <option value="CONSULTA">Consulta</option>
                <option value="EXAME">Exame</option>
              </select>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">Total estimado: {formatarCentavos(total)}</p>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${id}-data`}>Data</Label>
          <Input
            id={`${id}-data`}
            type="date"
            value={data}
            onChange={(e) => {
              setData(e.target.value);
              setLivres(null);
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${id}-hora`}>Hora</Label>
          <Input id={`${id}-hora`} type="time" step={1800} value={hora} onChange={(e) => setHora(e.target.value)} />
        </div>
      </div>

      <Button type="button" variant="outline" onClick={verHorarios}>
        Ver horários livres
      </Button>

      {livres && (
        <div aria-live="polite" className="space-y-2">
          {livres.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum horário livre nesta data.</p>
          ) : (
            <ul aria-label="Horários livres" className="flex flex-wrap gap-2">
              {livres.map((h) => (
                <li key={h}>
                  <Button type="button" size="sm" variant={h === hora ? "default" : "secondary"} aria-pressed={h === hora} onClick={() => setHora(h)}>
                    {h}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <MensagemErro erro={erro} />
      <Button type="submit" disabled={ocupado}>
        {ocupado ? "Agendando…" : "Confirmar agendamento"}
      </Button>
    </form>
  );
}
