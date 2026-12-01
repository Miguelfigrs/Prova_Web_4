import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/** Estado 403: autenticado, mas sem permissão para o recurso. */
export function AcessoNegado({ detalhe }: { readonly detalhe?: string }) {
  return (
    <Card role="alert" className="border-destructive/40">
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg font-semibold">Acesso negado</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>{detalhe ?? "Você não tem permissão para acessar este recurso."}</p>
        <Link className="underline underline-offset-4" href="/">
          Voltar ao início
        </Link>
      </CardContent>
    </Card>
  );
}
