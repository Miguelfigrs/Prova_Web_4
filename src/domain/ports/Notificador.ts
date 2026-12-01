export interface Notificacao {
  readonly id: string;
  readonly destinatarioId: string;
  readonly mensagem: string;
  readonly criadaEm: string;
}

export interface Notificador {
  notificar(notificacao: Notificacao): Promise<void>;
}
