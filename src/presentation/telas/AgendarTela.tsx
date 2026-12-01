"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Ator } from "@/application/dtos";
import type { Container } from "@/infrastructure/container";
import { Card, CardContent } from "@/components/ui/card";
import { RotaProtegida } from "../auth/RotaProtegida";
import { Carregando, MensagemErro, Vazio } from "../componentes/Estados";
import { AgendarForm } from "../formularios/AgendarForm";

function Conteudo({ ator, container }: { ator: Ator; container: Container }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const ehRecepcao = ator.perfil === "recepcionista";
  const profissionais = useQuery({ queryKey: ["profissionais"], queryFn: () => container.casos.listarProfissionais.execute() });
  const pacientes = useQuery({
    queryKey: ["pacientes"],
    queryFn: () => container.casos.listarPacientes.execute({ ator }),
    enabled: ehRecepcao,
  });

  if (profissionais.isPending || (ehRecepcao && pacientes.isPending)) return <Carregando />;
  if (profissionais.error || pacientes.error) return <MensagemErro erro={profissionais.error ?? pacientes.error} />;
  if (profissionais.data.length === 0) return <Vazio>Nenhum profissional disponível.</Vazio>;

  return (
    <Card>
      <CardContent className="pt-6">
        <AgendarForm
          profissionais={profissionais.data}
          pacientes={ehRecepcao ? pacientes.data : undefined}
          consultarHorarios={(profissionalId, data) => container.casos.consultarHorariosLivres.execute({ profissionalId, data })}
          onAgendar={async (dados) => {
            const criado = await container.casos.agendarConsulta.execute({ ator, ...dados });
            await queryClient.invalidateQueries({ queryKey: ["agendamentos"] });
            toast.success("Agendamento realizado.");
            router.push(`/agendamentos/${criado.id}`);
          }}
        />
      </CardContent>
    </Card>
  );
}

export function AgendarTela() {
  return <RotaProtegida>{(ctx) => <Conteudo {...ctx} />}</RotaProtegida>;
}
