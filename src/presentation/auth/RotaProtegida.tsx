"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import type { Ator } from "@/application/dtos";
import type { Container } from "@/infrastructure/container";
import type { Perfil } from "@/domain/entities/Usuario";
import { AcessoNegado } from "../componentes/AcessoNegado";
import { Carregando } from "../componentes/Estados";
import { useAuth } from "./AuthProvider";

interface Props {
  /** Perfis autorizados; omitido = qualquer usuário autenticado. */
  readonly perfis?: readonly Perfil[];
  readonly children: (ctx: { ator: Ator; container: Container }) => ReactNode;
}

/** Sem sessão → /login (equivale a 401). Sessão sem perfil permitido → Acesso negado (403). */
export function RotaProtegida({ perfis, children }: Props) {
  const { sessao, ator, container, carregando } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!carregando && !sessao) router.replace("/login");
  }, [carregando, sessao, router]);

  if (carregando || !container) return <Carregando />;
  if (!sessao || !ator) return <Carregando texto="Redirecionando para o login…" />;
  if (perfis && !perfis.includes(sessao.perfil)) return <AcessoNegado />;
  return <>{children({ ator, container })}</>;
}
