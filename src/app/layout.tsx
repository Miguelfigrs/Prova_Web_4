import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cabecalho } from "@/presentation/componentes/Cabecalho";
import { Providers } from "@/presentation/Providers";
import { ROTULO_PROVA } from "@/shared/prova";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ClínicaVida", template: "%s | ClínicaVida" },
  description: "Agendamento de consultas e exames da ClínicaVida.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Providers>
          <Cabecalho />
          <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6">{children}</main>
        </Providers>
        <footer className="border-t py-4 text-center text-sm text-muted-foreground">{ROTULO_PROVA}</footer>
      </body>
    </html>
  );
}
