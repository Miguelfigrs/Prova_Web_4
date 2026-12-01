"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "./auth/AuthProvider";

/** Notificador → toast: escuta o container e mostra cada aviso enviado. */
function OuvinteDeNotificacoes() {
  const { container } = useAuth();
  useEffect(() => {
    if (!container) return;
    return container.inscreverNotificacoes((n) => toast.info(n.mensagem));
  }, [container]);
  return null;
}

export function Providers({ children }: { readonly children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OuvinteDeNotificacoes />
        {children}
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
