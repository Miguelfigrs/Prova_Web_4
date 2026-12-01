import type { ReactNode } from "react";
import type { EstadoAgendamento } from "@/domain/entities/Agendamento";
import { Badge } from "@/components/ui/badge";
import { mensagemDeErro } from "../erros";

export function Carregando({ texto = "Carregando…" }: { readonly texto?: string }) {
  return (
    <p role="status" aria-live="polite" className="py-6 text-sm text-muted-foreground">
      {texto}
    </p>
  );
}

export function Vazio({ children }: { readonly children: ReactNode }) {
  return <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">{children}</p>;
}

export function MensagemErro({ erro }: { readonly erro: unknown }) {
  if (!erro) return null;
  return (
    <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
      {typeof erro === "string" ? erro : mensagemDeErro(erro)}
    </p>
  );
}

const VARIANTE: Record<EstadoAgendamento, "default" | "secondary" | "destructive" | "outline"> = {
  AGENDADO: "secondary",
  CONFIRMADO: "default",
  REALIZADO: "outline",
  CANCELADO: "destructive",
  FALTOU: "destructive",
};

export function BadgeEstado({ estado }: { readonly estado: EstadoAgendamento }) {
  return <Badge variant={VARIANTE[estado]}>{estado}</Badge>;
}
