import type { Metadata } from "next";
import { DashboardTela } from "@/presentation/telas/DashboardTela";

export const metadata: Metadata = { title: "Início", description: "Resumo e atalhos da ClínicaVida." };

export default function Home() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Painel da ClínicaVida</h1>
      <DashboardTela />
    </>
  );
}
