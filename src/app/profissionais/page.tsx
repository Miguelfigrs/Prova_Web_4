import type { Metadata } from "next";
import { ProfissionaisTela } from "@/presentation/telas/ProfissionaisTela";

export const metadata: Metadata = { title: "Profissionais", description: "Profissionais, especialidades e valores." };

export default function ProfissionaisPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Profissionais</h1>
      <ProfissionaisTela />
    </>
  );
}
