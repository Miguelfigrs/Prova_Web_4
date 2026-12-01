"use client";

import { useQuery } from "@tanstack/react-query";
import type { Ator } from "@/application/dtos";
import type { Container } from "@/infrastructure/container";
import { Card, CardContent } from "@/components/ui/card";
import { formatarDataHora } from "@/shared/formatacao";
import { RotaProtegida } from "../auth/RotaProtegida";
import { Carregando, MensagemErro, Vazio } from "../componentes/Estados";

function Lista({ ator, container }: { ator: Ator; container: Container }) {
  const query = useQuery({
    queryKey: ["notificacoes", ator.usuarioId],
    queryFn: () => container.casos.listarNotificacoes.execute({ ator }),
  });
  if (query.isPending) return <Carregando />;
  if (query.error) return <MensagemErro erro={query.error} />;
  if (query.data.length === 0) return <Vazio>Nenhuma notificação por enquanto.</Vazio>;
  return (
    <ul className="space-y-3" aria-label="Histórico de notificações">
      {query.data.map((n) => (
        <li key={n.id}>
          <Card>
            <CardContent className="space-y-1 pt-6 text-sm">
              <p>{n.mensagem}</p>
              <p className="text-muted-foreground">{formatarDataHora(n.criadaEm)}</p>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function NotificacoesTela() {
  return <RotaProtegida>{(ctx) => <Lista {...ctx} />}</RotaProtegida>;
}
