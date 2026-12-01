"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "../auth/AuthProvider";

const LINKS = [
  { href: "/", rotulo: "Início" },
  { href: "/agendar", rotulo: "Agendar" },
  { href: "/agendamentos", rotulo: "Agendamentos" },
  { href: "/profissionais", rotulo: "Profissionais" },
  { href: "/notificacoes", rotulo: "Notificações" },
] as const;

export function Cabecalho() {
  const { sessao, sair } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-semibold">
          ClínicaVida
        </Link>
        {sessao && (
          <nav aria-label="Navegação principal" className="flex flex-wrap items-center gap-1 text-sm">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-md px-2 py-1 hover:bg-muted">
                {l.rotulo}
              </Link>
            ))}
            <span className="px-2 text-muted-foreground">
              {sessao.nome} ({sessao.perfil})
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                sair();
                queryClient.clear();
                router.replace("/login");
              }}
            >
              Sair
            </Button>
          </nav>
        )}
      </div>
    </header>
  );
}
