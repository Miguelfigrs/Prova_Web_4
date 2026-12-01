"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Ator } from "@/application/dtos";
import type { Container } from "@/infrastructure/container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatarCentavos } from "@/shared/formatacao";
import { RotaProtegida } from "../auth/RotaProtegida";
import { Carregando, MensagemErro, Vazio } from "../componentes/Estados";

/** "150,00" → 15000. Valor inválido → NaN (o domínio recusa). */
function reaisParaCentavos(texto: string): number {
  const normalizado = texto.trim().replace(/\./g, "").replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(normalizado) ? Math.round(Number(normalizado) * 100) : Number.NaN;
}

function FormCadastro({ ator, container }: { ator: Ator; container: Container }) {
  const id = useId();
  const queryClient = useQueryClient();
  const [campos, setCampos] = useState({ nome: "", especialidade: "", consulta: "", exame: "" });
  const mutation = useMutation({
    mutationFn: () =>
      container.casos.cadastrarProfissional.execute({
        ator,
        nome: campos.nome,
        especialidade: campos.especialidade,
        valorConsultaCentavos: reaisParaCentavos(campos.consulta),
        valorExameCentavos: reaisParaCentavos(campos.exame),
      }),
    onSuccess: (p) => {
      toast.success(`${p.nome} cadastrado(a).`);
      setCampos({ nome: "", especialidade: "", consulta: "", exame: "" });
      void queryClient.invalidateQueries({ queryKey: ["profissionais"] });
    },
  });

  const campo = (chave: keyof typeof campos, rotulo: string, extra: Record<string, string> = {}) => (
    <div className="space-y-2">
      <Label htmlFor={`${id}-${chave}`}>{rotulo}</Label>
      <Input id={`${id}-${chave}`} value={campos[chave]} onChange={(e) => setCampos({ ...campos, [chave]: e.target.value })} {...extra} />
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Cadastrar profissional</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          {campo("nome", "Nome")}
          {campo("especialidade", "Especialidade")}
          {campo("consulta", "Valor da consulta (R$)", { inputMode: "decimal", placeholder: "150,00" })}
          {campo("exame", "Valor do exame (R$)", { inputMode: "decimal", placeholder: "80,00" })}
          <div className="space-y-3 sm:col-span-2">
            <MensagemErro erro={mutation.error} />
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Salvando…" : "Cadastrar"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Lista({ ator, container }: { ator: Ator; container: Container }) {
  const query = useQuery({ queryKey: ["profissionais"], queryFn: () => container.casos.listarProfissionais.execute() });

  return (
    <div className="space-y-6">
      {ator.perfil === "recepcionista" && <FormCadastro ator={ator} container={container} />}
      {query.isPending ? (
        <Carregando />
      ) : query.error ? (
        <MensagemErro erro={query.error} />
      ) : query.data.length === 0 ? (
        <Vazio>Nenhum profissional cadastrado.</Vazio>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Nome</TableHead>
              <TableHead scope="col">Especialidade</TableHead>
              <TableHead scope="col">Consulta</TableHead>
              <TableHead scope="col">Exame</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.data.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.nome}</TableCell>
                <TableCell>{p.especialidade}</TableCell>
                <TableCell>{formatarCentavos(p.valorConsultaCentavos)}</TableCell>
                <TableCell>{formatarCentavos(p.valorExameCentavos)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

export function ProfissionaisTela() {
  return <RotaProtegida>{(ctx) => <Lista {...ctx} />}</RotaProtegida>;
}
