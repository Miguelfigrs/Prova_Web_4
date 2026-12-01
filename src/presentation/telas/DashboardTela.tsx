"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { Ator } from "@/application/dtos";
import type { Container } from "@/infrastructure/container";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RotaProtegida } from "../auth/RotaProtegida";
import { Carregando, MensagemErro } from "../componentes/Estados";

function Resumo({ ator, container }: { ator: Ator; container: Container }) {
  const agendamentos = useQuery({
    queryKey: ["agendamentos", ator.usuarioId, ""],
    queryFn: () => container.casos.listarMeusAgendamentos.execute({ ator }),
  });
  const notificacoes = useQuery({
    queryKey: ["notificacoes", ator.usuarioId],
    queryFn: () => container.casos.listarNotificacoes.execute({ ator }),
  });

  if (agendamentos.isPending || notificacoes.isPending) return <Carregando />;
  if (agendamentos.error || notificacoes.error) return <MensagemErro erro={agendamentos.error ?? notificacoes.error} />;

  const ativos = agendamentos.data.filter((a) => a.estado === "AGENDADO" || a.estado === "CONFIRMADO").length;
  const cards = [
    { href: "/agendar", titulo: "Agendar", descricao: "Marque consultas e exames." },
    {
      href: "/agendamentos",
      titulo: ator.perfil === "recepcionista" ? "Agenda da clínica" : "Meus agendamentos",
      descricao: `${ativos} ativo(s) de ${agendamentos.data.length} no total.`,
    },
    { href: "/profissionais", titulo: "Profissionais", descricao: "Especialidades e valores." },
    { href: "/notificacoes", titulo: "Notificações", descricao: `${notificacoes.data.length} aviso(s).` },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {cards.map((c) => (
        <Link key={c.href} href={c.href} className="rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <CardTitle>{c.titulo}</CardTitle>
              <CardDescription>{c.descricao}</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        </Link>
      ))}
    </div>
  );
}

export function DashboardTela() {
  return <RotaProtegida>{(ctx) => <Resumo {...ctx} />}</RotaProtegida>;
}
