"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Error boundary (Next 16: recebe `error: unknown` e `retry`). Nunca exibe stack trace. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("[av04] erro de renderização", error instanceof Error ? error.name : "desconhecido");
  }, [error]);

  return (
    <div role="alert" className="space-y-4">
      <h1 className="text-2xl font-semibold">Algo deu errado</h1>
      <p>Não foi possível carregar esta página. Tente novamente.</p>
      <Button onClick={() => retry()}>Tentar novamente</Button>
    </div>
  );
}
