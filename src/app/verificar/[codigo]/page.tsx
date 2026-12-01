import type { Metadata } from "next";
import Link from "next/link";
import { VerificarComprovante, type ResultadoVerificacaoDTO } from "@/application/casos-de-uso/VerificarComprovante";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AssinadorHmacServidor, SegredoAusenteError } from "@/infrastructure/seguranca/hmac";
import { formatarData } from "@/shared/formatacao";

export const metadata: Metadata = {
  title: "Verificar comprovante",
  description: "Confere no servidor se um comprovante de agendamento é autêntico.",
};

interface Props {
  readonly params: Promise<{ codigo: string }>;
}

/** Página pública, Server Component: a verificação HMAC roda só no servidor. */
export default async function VerificarPage({ params }: Props) {
  const { codigo } = await params;
  let resultado: ResultadoVerificacaoDTO | null = null;
  let falhaServidor: string | null = null;
  try {
    resultado = await new VerificarComprovante({ assinador: new AssinadorHmacServidor() }).execute({
      codigo: decodeURIComponent(codigo),
    });
  } catch (e) {
    falhaServidor = e instanceof SegredoAusenteError ? e.message : "Não foi possível verificar o comprovante.";
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Verificação de comprovante</h1>
      {falhaServidor ? (
        <p role="alert" className="text-destructive">
          {falhaServidor}
        </p>
      ) : resultado?.autentico && resultado.dados ? (
        <Card role="status" className="border-green-600/40">
          <CardHeader>
            <CardTitle>
              <h2 className="text-lg font-semibold text-green-700 dark:text-green-400">Comprovante autêntico</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <dt className="text-muted-foreground">Agendamento</dt>
              <dd className="break-all">{resultado.dados.id}</dd>
              <dt className="text-muted-foreground">Data e hora</dt>
              <dd>
                {formatarData(resultado.dados.data)} às {resultado.dados.hora}
              </dd>
              <dt className="text-muted-foreground">Paciente (CPF)</dt>
              <dd>{resultado.dados.cpfMascarado}</dd>
            </dl>
          </CardContent>
        </Card>
      ) : (
        <Card role="alert" className="border-destructive/40">
          <CardHeader>
            <CardTitle>
              <h2 className="text-lg font-semibold text-destructive">Comprovante adulterado ou inválido</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">A assinatura não confere com o conteúdo informado.</CardContent>
        </Card>
      )}
      <Link className="text-sm underline underline-offset-4" href="/">
        Ir para a ClínicaVida
      </Link>
    </>
  );
}
