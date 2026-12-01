import type { Metadata } from "next";
import { NotificacoesTela } from "@/presentation/telas/NotificacoesTela";

export const metadata: Metadata = { title: "Notificações", description: "Histórico de avisos enviados." };

export default function NotificacoesPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Notificações</h1>
      <NotificacoesTela />
    </>
  );
}
