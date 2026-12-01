"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "../auth/AuthProvider";
import { LoginForm } from "../formularios/LoginForm";

export function LoginTela() {
  const { sessao, entrar, carregando } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!carregando && sessao) router.replace("/");
  }, [carregando, sessao, router]);

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>Acesse sua conta</CardTitle>
        <CardDescription>Use um dos usuários de demonstração (senha Av04@2026).</CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm onEntrar={entrar} onSucesso={() => router.replace("/")} />
      </CardContent>
    </Card>
  );
}
