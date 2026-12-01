"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Ator, SessaoDTO } from "@/application/dtos";
import { obterContainer, type Container } from "@/infrastructure/container";

interface ValorAuth {
  readonly container: Container | null;
  readonly sessao: SessaoDTO | null;
  readonly ator: Ator | null;
  readonly carregando: boolean;
  entrar(email: string, senha: string): Promise<void>;
  sair(): void;
}

const AuthContext = createContext<ValorAuth | null>(null);

/** Sessão em localStorage (`av04:2:sessao`) — decisão 6A. */
export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const [container, setContainer] = useState<Container | null>(null);
  const [sessao, setSessao] = useState<SessaoDTO | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const c = obterContainer();
    let ativo = true;
    c.pronto
      .catch(() => undefined)
      .finally(() => {
        if (!ativo) return;
        setContainer(c);
        setSessao(c.sessao.ler());
        setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const entrar = useCallback(
    async (email: string, senha: string) => {
      const c = container ?? obterContainer();
      await c.pronto;
      const nova = await c.casos.autenticarUsuario.execute({ email, senha });
      c.sessao.salvar(nova);
      setSessao(nova);
    },
    [container],
  );

  const sair = useCallback(() => {
    container?.sessao.limpar();
    setSessao(null);
  }, [container]);

  const valor = useMemo<ValorAuth>(
    () => ({
      container,
      sessao,
      ator: sessao ? { usuarioId: sessao.usuarioId, perfil: sessao.perfil } : null,
      carregando,
      entrar,
      sair,
    }),
    [container, sessao, carregando, entrar, sair],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): ValorAuth {
  const valor = useContext(AuthContext);
  if (!valor) throw new Error("useAuth deve ser usado dentro de <AuthProvider>.");
  return valor;
}
