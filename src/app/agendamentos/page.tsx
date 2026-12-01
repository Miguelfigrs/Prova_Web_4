import type { Metadata } from "next";
import { AgendamentosTela } from "@/presentation/telas/AgendamentosTela";

export const metadata: Metadata = { title: "Agendamentos", description: "Lista de agendamentos." };

export default function AgendamentosPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Agendamentos</h1>
      <AgendamentosTela />
    </>
  );
}
