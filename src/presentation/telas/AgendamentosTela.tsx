"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useState } from "react";
import type { Ator } from "@/application/dtos";
import type { Container } from "@/infrastructure/container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatarCentavos, formatarData } from "@/shared/formatacao";
import { RotaProtegida } from "../auth/RotaProtegida";
import { BadgeEstado, Carregando, MensagemErro, Vazio } from "../componentes/Estados";

function Lista({ ator, container }: { ator: Ator; container: Container }) {
  const id = useId();
  const [data, setData] = useState("");
  const ehRecepcao = ator.perfil === "recepcionista";
  const agendamentos = useQuery({
    queryKey: ["agendamentos", ator.usuarioId, data],
    queryFn: () => container.casos.listarMeusAgendamentos.execute({ ator, data: ehRecepcao ? data : undefined }),
  });
  const profissionais = useQuery({ queryKey: ["profissionais"], queryFn: () => container.casos.listarProfissionais.execute() });
  const nomeDe = (pid: string) => profissionais.data?.find((p) => p.id === pid)?.nome ?? "—";

  return (
    <div className="space-y-4">
      {ehRecepcao && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-2">
            <Label htmlFor={`${id}-data`}>Filtrar por data</Label>
            <Input id={`${id}-data`} type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          {data && (
            <Button variant="outline" onClick={() => setData("")}>
              Limpar filtro
            </Button>
          )}
        </div>
      )}
      {agendamentos.isPending ? (
        <Carregando />
      ) : agendamentos.error ? (
        <MensagemErro erro={agendamentos.error} />
      ) : agendamentos.data.length === 0 ? (
        <Vazio>Nenhum agendamento encontrado.</Vazio>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Data</TableHead>
              <TableHead scope="col">Hora</TableHead>
              <TableHead scope="col">Profissional</TableHead>
              <TableHead scope="col">Estado</TableHead>
              <TableHead scope="col">Total</TableHead>
              <TableHead scope="col">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agendamentos.data.map((a) => (
              <TableRow key={a.id}>
                <TableCell>{formatarData(a.data)}</TableCell>
                <TableCell>{a.hora}</TableCell>
                <TableCell>{nomeDe(a.profissionalId)}</TableCell>
                <TableCell>
                  <BadgeEstado estado={a.estado} />
                </TableCell>
                <TableCell>{formatarCentavos(a.valorTotalCentavos)}</TableCell>
                <TableCell>
                  <Link className="underline underline-offset-4" href={`/agendamentos/${a.id}`}>
                    Ver detalhes<span className="sr-only"> de {formatarData(a.data)} às {a.hora}</span>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

export function AgendamentosTela() {
  return <RotaProtegida>{(ctx) => <Lista {...ctx} />}</RotaProtegida>;
}
