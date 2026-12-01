import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ClínicaVida", template: "%s | ClínicaVida" },
  description: "Agendamento de consultas e exames da ClínicaVida.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <div className="flex-1">{children}</div>
        <footer className="border-t py-4 text-center text-sm text-muted-foreground">AV04 - 2</footer>
      </body>
    </html>
  );
}
