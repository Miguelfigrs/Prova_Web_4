import type { Agendamento } from "@/domain/entities/Agendamento";
import type { Assinador } from "@/domain/ports/Assinador";
import type { Cpf } from "@/domain/value-objects/Cpf";
import { codificarBase64Url } from "@/shared/base64url";
import type { DadosComprovanteDTO } from "./dtos";

/** Gera `<corpo>.<assinatura>` (decisão 17A) e registra no agregado. */
export async function emitirComprovante(agendamento: Agendamento, cpf: Cpf, assinador: Assinador): Promise<void> {
  const dados: DadosComprovanteDTO = {
    id: agendamento.id,
    profissionalId: agendamento.profissionalId,
    data: agendamento.horario.data,
    hora: agendamento.horario.hora,
    cpfMascarado: cpf.mascarado(),
  };
  const corpo = codificarBase64Url(JSON.stringify(dados));
  const assinatura = await assinador.assinar(corpo);
  agendamento.registrarComprovante(`${corpo}.${assinatura}`);
}
