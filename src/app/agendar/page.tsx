import type { Metadata } from "next";
import { AgendarTela } from "@/presentation/telas/AgendarTela";

export const metadata: Metadata = { title: "Agendar", description: "Agende consultas e exames." };

export default function AgendarPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Agendar consulta ou exame</h1>
      <AgendarTela />
    </>
  );
}
