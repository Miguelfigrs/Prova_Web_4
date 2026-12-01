import type { Metadata } from "next";
import { DetalheAgendamentoTela } from "@/presentation/telas/DetalheAgendamentoTela";

interface Props {
  readonly params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Agendamento ${id.slice(0, 8)}`, description: "Detalhes e ações do agendamento." };
}

export default async function DetalheAgendamentoPage({ params }: Props) {
  const { id } = await params;
  return (
    <>
      <h1 className="text-2xl font-semibold">Detalhes do agendamento</h1>
      <DetalheAgendamentoTela id={id} />
    </>
  );
}
