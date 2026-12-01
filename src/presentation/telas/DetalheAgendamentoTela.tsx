"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import type { AgendamentoDetalheDTO, Ator } from "@/application/dtos";
import { AcessoNegadoError, NaoEncontradoError } from "@/application/erros";
import { CalculadoraTaxaCancelamento } from "@/domain/services/CalculadoraTaxaCancelamento";
import { Dinheiro } from "@/domain/value-objects/Dinheiro";
import { Horario } from "@/domain/value-objects/Horario";
import { PedidoMedico, TAMANHO_MAXIMO_PEDIDO_BYTES } from "@/domain/value-objects/PedidoMedico";
import type { Container } from "@/infrastructure/container";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatarCentavos, formatarData } from "@/shared/formatacao";
import { RotaProtegida } from "../auth/RotaProtegida";
import { AcessoNegado } from "../componentes/AcessoNegado";
import { BadgeEstado, Carregando, MensagemErro } from "../componentes/Estados";
import { mensagemDeErro } from "../erros";

type Acao = "confirmar" | "cancelar" | "falta" | "realizado";

function Info({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{rotulo}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

function ReagendarDialog({ aberto, aoFechar, aoConfirmar, pendente, erro }: {
  aberto: boolean;
  aoFechar(): void;
  aoConfirmar(data: string, hora: string): void;
  pendente: boolean;
  erro: unknown;
}) {
  const id = useId();
  const [data, setData] = useState("");
  const [hora, setHora] = useState("");
  const [erroLocal, setErroLocal] = useState<unknown>(null);
  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reagendar</DialogTitle>
          <DialogDescription>
            Permitido uma única vez. Com menos de 24 horas de antecedência, cobra 30% do valor total.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${id}-data`}>Nova data</Label>
            <Input id={`${id}-data`} type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-hora`}>Nova hora</Label>
            <Input id={`${id}-hora`} type="time" step={1800} value={hora} onChange={(e) => setHora(e.target.value)} />
          </div>
        </div>
        <MensagemErro erro={erroLocal ?? erro} />
        <DialogFooter>
          <Button variant="outline" onClick={aoFechar}>
            Voltar
          </Button>
          <Button
            disabled={pendente}
            onClick={() => {
              try {
                Horario.create(data, hora);
                setErroLocal(null);
                aoConfirmar(data, hora);
              } catch (e) {
                setErroLocal(e);
              }
            }}
          >
            Confirmar reagendamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PedidoMedicoForm({ aoEnviar, pendente, erro }: { aoEnviar(p: PedidoMedico): void; pendente: boolean; erro: unknown }) {
  const id = useId();
  const [pedido, setPedido] = useState<PedidoMedico | null>(null);
  const [erroLocal, setErroLocal] = useState<unknown>(null);

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    setPedido(null);
    setErroLocal(null);
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    try {
      const cabecalho = new Uint8Array(await arquivo.slice(0, 4).arrayBuffer());
      // Mesma regra do domínio (PDF, ≤ 500 KB) antes de gravar.
      setPedido(PedidoMedico.create({ nome: arquivo.name, tipo: arquivo.type, tamanhoEmBytes: arquivo.size, cabecalho }));
    } catch (err) {
      setErroLocal(err);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={`${id}-pdf`}>Pedido médico (PDF de até {TAMANHO_MAXIMO_PEDIDO_BYTES / 1024} KB)</Label>
      <Input id={`${id}-pdf`} type="file" accept="application/pdf,.pdf" onChange={escolher} />
      {pedido && (
        <p aria-live="polite" className="text-sm">
          Arquivo aceito: <strong>{pedido.nome}</strong> ({(pedido.tamanhoEmBytes / 1024).toFixed(1)} KB)
        </p>
      )}
      <MensagemErro erro={erroLocal ?? erro} />
      <Button variant="secondary" disabled={!pedido || pendente} onClick={() => pedido && aoEnviar(pedido)}>
        Enviar pedido médico
      </Button>
    </div>
  );
}

function Detalhe({ id, ator, container }: { id: string; ator: Ator; container: Container }) {
  const queryClient = useQueryClient();
  const [acaoPendente, setAcaoPendente] = useState<Acao | null>(null);
  const [reagendando, setReagendando] = useState(false);
  const query = useQuery({
    queryKey: ["agendamento", id, ator.usuarioId],
    queryFn: () => container.casos.obterAgendamentoPorId.execute({ ator, agendamentoId: id }),
  });

  const atualizar = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["agendamento", id] }),
      queryClient.invalidateQueries({ queryKey: ["agendamentos"] }),
      queryClient.invalidateQueries({ queryKey: ["notificacoes"] }),
    ]);
  };

  const acao = useMutation({
    mutationFn: async (tipo: Acao) => {
      const input = { ator, agendamentoId: id };
      switch (tipo) {
        case "confirmar":
          await container.casos.confirmarPresenca.execute(input);
          return "Presença confirmada.";
        case "cancelar":
          return `Agendamento cancelado. Taxa: ${(await container.casos.cancelarAgendamento.execute(input)).taxaFormatada}.`;
        case "falta":
          return `Falta registrada. Taxa: ${(await container.casos.marcarFalta.execute(input)).taxaFormatada}.`;
        case "realizado":
          await container.casos.marcarRealizado.execute(input);
          return "Atendimento marcado como realizado.";
      }
    },
    onSuccess: async (msg) => {
      toast.success(msg);
      setAcaoPendente(null);
      await atualizar();
    },
    onError: (e) => {
      setAcaoPendente(null);
      toast.error(mensagemDeErro(e));
    },
  });

  const reagendar = useMutation({
    mutationFn: (v: { data: string; hora: string }) => container.casos.reagendarConsulta.execute({ ator, agendamentoId: id, ...v }),
    onSuccess: async (r) => {
      toast.success(`Reagendado. Taxa: ${r.taxaFormatada}.`);
      setReagendando(false);
      await atualizar();
    },
  });

  const anexar = useMutation({
    mutationFn: (p: PedidoMedico) =>
      container.casos.anexarPedidoMedico.execute({
        ator,
        agendamentoId: id,
        arquivo: { nome: p.nome, tipo: p.tipo, tamanhoEmBytes: p.tamanhoEmBytes, cabecalho: [0x25, 0x50, 0x44, 0x46] },
      }),
    onSuccess: async () => {
      toast.success("Pedido médico anexado.");
      await atualizar();
    },
  });

  if (query.isPending) return <Carregando />;
  if (query.error instanceof AcessoNegadoError)
    return <AcessoNegado detalhe="Este agendamento pertence a outro paciente." />;
  if (query.error instanceof NaoEncontradoError)
    return (
      <p role="alert" className="text-sm">
        Agendamento não encontrado. <Link className="underline" href="/agendamentos">Voltar à lista</Link>
      </p>
    );
  if (query.error) return <MensagemErro erro={query.error} />;

  const a: AgendamentoDetalheDTO = query.data;
  const ativo = a.estado === "AGENDADO" || a.estado === "CONFIRMADO";
  const ehRecepcao = ator.perfil === "recepcionista";
  const taxaPrevista = ativo
    ? new CalculadoraTaxaCancelamento()
        .calcular(Dinheiro.create(a.valorTotalCentavos), Horario.create(a.data, a.hora), container.relogio)
        .formatar()
    : null;

  const textos: Record<Acao, { titulo: string; descricao: string }> = {
    confirmar: { titulo: "Confirmar presença?", descricao: "Exige pelo menos 2 horas de antecedência." },
    cancelar: { titulo: "Cancelar agendamento?", descricao: `Taxa prevista agora: ${taxaPrevista ?? "R$ 0,00"}. Esta ação não pode ser desfeita.` },
    falta: { titulo: "Marcar falta?", descricao: "Só após o horário marcado. Cobra 50% do valor total." },
    realizado: { titulo: "Marcar como realizado?", descricao: "Encerra o agendamento." },
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold">
              {formatarData(a.data)} às {a.hora}
            </h2>
            <BadgeEstado estado={a.estado} />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Info rotulo="Paciente">{a.pacienteNome}</Info>
            <Info rotulo="CPF">{a.pacienteCpfMascarado}</Info>
            <Info rotulo="Profissional">
              {a.profissionalNome} ({a.especialidade})
            </Info>
            <Info rotulo="Procedimentos">
              {a.procedimentos.map((p) => `${p.tipo === "CONSULTA" ? "Consulta" : "Exame"} (${formatarCentavos(p.valorCentavos)})`).join(", ")}
            </Info>
            <Info rotulo="Valor total">{formatarCentavos(a.valorTotalCentavos)}</Info>
            <Info rotulo="Reagendamentos">{a.reagendamentos} de 1</Info>
            {a.taxaReagendamentoCentavos !== null && (
              <Info rotulo="Taxa de reagendamento">{formatarCentavos(a.taxaReagendamentoCentavos)}</Info>
            )}
            {a.taxaEncerramentoCentavos !== null && (
              <Info rotulo="Taxa cobrada no encerramento">{formatarCentavos(a.taxaEncerramentoCentavos)}</Info>
            )}
            <Info rotulo="Pedido médico">
              {a.pedidoMedico ? `${a.pedidoMedico.nome} (${(a.pedidoMedico.tamanhoEmBytes / 1024).toFixed(1)} KB)` : "Nenhum"}
            </Info>
            <Info rotulo="Comprovante">
              {a.comprovante ? (
                <Link className="break-all underline underline-offset-4" href={`/verificar/${encodeURIComponent(a.comprovante)}`}>
                  Verificar comprovante
                </Link>
              ) : (
                "—"
              )}
            </Info>
          </dl>
          {a.comprovante && (
            <p className="mt-4 break-all rounded-md bg-muted p-3 font-mono text-xs" aria-label="Código do comprovante">
              {a.comprovante}
            </p>
          )}
        </CardContent>
      </Card>

      {ativo && (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Ações</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {a.estado === "AGENDADO" && <Button onClick={() => setAcaoPendente("confirmar")}>Confirmar presença</Button>}
              {a.reagendamentos === 0 && (
                <Button variant="outline" onClick={() => setReagendando(true)}>
                  Reagendar
                </Button>
              )}
              <Button variant="destructive" onClick={() => setAcaoPendente("cancelar")}>
                Cancelar agendamento
              </Button>
              {ehRecepcao && (
                <>
                  <Button variant="secondary" onClick={() => setAcaoPendente("falta")}>
                    Marcar falta
                  </Button>
                  <Button variant="secondary" onClick={() => setAcaoPendente("realizado")}>
                    Marcar realizado
                  </Button>
                </>
              )}
            </div>
            <PedidoMedicoForm aoEnviar={(p) => anexar.mutate(p)} pendente={anexar.isPending} erro={anexar.error} />
          </CardContent>
        </Card>
      )}

      <AlertDialog open={acaoPendente !== null} onOpenChange={(v) => !v && setAcaoPendente(null)}>
        <AlertDialogContent>
          {acaoPendente && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>{textos[acaoPendente].titulo}</AlertDialogTitle>
                <AlertDialogDescription>{textos[acaoPendente].descricao}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Voltar</AlertDialogCancel>
                <AlertDialogAction disabled={acao.isPending} onClick={() => acao.mutate(acaoPendente)}>
                  Confirmar
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>

      <ReagendarDialog
        aberto={reagendando}
        aoFechar={() => setReagendando(false)}
        aoConfirmar={(data, hora) => reagendar.mutate({ data, hora })}
        pendente={reagendar.isPending}
        erro={reagendar.error}
      />
    </div>
  );
}

export function DetalheAgendamentoTela({ id }: { readonly id: string }) {
  return <RotaProtegida>{(ctx) => <Detalhe id={id} {...ctx} />}</RotaProtegida>;
}
