import { DomainError } from "@/domain/erros";
import type { Assinador } from "@/domain/ports/Assinador";
import { ComprovanteAssinado } from "@/domain/value-objects/ComprovanteAssinado";
import { decodificarBase64Url } from "@/shared/base64url";
import type { DadosComprovanteDTO } from "../dtos";

export interface ResultadoVerificacaoDTO {
  readonly autentico: boolean;
  readonly dados: DadosComprovanteDTO | null;
}

export class VerificarComprovante {
  constructor(private readonly deps: { readonly assinador: Assinador }) {}

  async execute(input: { readonly codigo: string }): Promise<ResultadoVerificacaoDTO> {
    let comprovante: ComprovanteAssinado;
    try {
      comprovante = ComprovanteAssinado.create(input.codigo);
    } catch (erro) {
      if (erro instanceof DomainError) return { autentico: false, dados: null };
      throw erro;
    }
    const valido = await this.deps.assinador.verificar(comprovante.corpo, comprovante.assinatura);
    if (!valido) return { autentico: false, dados: null };
    return { autentico: true, dados: JSON.parse(decodificarBase64Url(comprovante.corpo)) as DadosComprovanteDTO };
  }
}
