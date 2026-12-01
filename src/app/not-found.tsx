import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Página não encontrada</h1>
      <p>O endereço acessado não existe.</p>
      <Link className="underline underline-offset-4" href="/">
        Voltar ao início
      </Link>
    </div>
  );
}
