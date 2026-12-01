import { ErroDeAplicacao } from "@/application/erros";
import { DomainError } from "@/domain/erros";
import { ErroHttp, RespostaInvalidaError } from "@/infrastructure/http/ClienteHttp";
import { ArmazenamentoCheioError } from "@/infrastructure/persistencia/ArmazenamentoLocal";

/** Traduz qualquer erro para português claro. Nunca exibe stack trace. */
export function mensagemDeErro(erro: unknown): string {
  if (
    erro instanceof DomainError ||
    erro instanceof ErroDeAplicacao ||
    erro instanceof ArmazenamentoCheioError ||
    erro instanceof ErroHttp ||
    erro instanceof RespostaInvalidaError
  ) {
    return erro.message;
  }
  return "Ocorreu um erro inesperado. Tente novamente.";
}
