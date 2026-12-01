/** Base de todo erro de regra de domínio. A mensagem já é legível em português. */
export class DomainError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = new.target.name;
  }
}

// Value objects
export class HorarioInvalidoError extends DomainError {
  constructor(mensagem = "Horário inválido. Use data AAAA-MM-DD e hora HH:MM.") {
    super(mensagem);
  }
}
export class DiaNaoUtilError extends HorarioInvalidoError {
  constructor() {
    super("Atendemos apenas de segunda a sexta-feira.");
  }
}
export class HorarioForaDaGradeError extends HorarioInvalidoError {
  constructor() {
    super("Escolha um horário entre 08:00 e 17:30, em intervalos de 30 minutos.");
  }
}
export class DinheiroInvalidoError extends DomainError {
  constructor(mensagem = "Valor monetário inválido: use centavos inteiros e não negativos.") {
    super(mensagem);
  }
}
export class CpfInvalidoError extends DomainError {
  constructor() {
    super("CPF inválido.");
  }
}
export class ComprovanteInvalidoError extends DomainError {
  constructor() {
    super("Comprovante em formato inválido.");
  }
}
export class PedidoMedicoInvalidoError extends DomainError {
  constructor(mensagem = "Pedido médico inválido.") {
    super(mensagem);
  }
}
export class ArquivoNaoPdfError extends PedidoMedicoInvalidoError {
  constructor() {
    super("O pedido médico deve ser um arquivo PDF.");
  }
}
export class ArquivoMuitoGrandeError extends PedidoMedicoInvalidoError {
  constructor() {
    super("O pedido médico deve ter no máximo 500 KB.");
  }
}

// Entidades
export class ProfissionalInvalidoError extends DomainError {
  constructor(mensagem = "Dados do profissional inválidos.") {
    super(mensagem);
  }
}
export class UsuarioInvalidoError extends DomainError {
  constructor(mensagem = "Dados do usuário inválidos.") {
    super(mensagem);
  }
}

// Agregado Agendamento
export class QuantidadeDeProcedimentosInvalidaError extends DomainError {
  constructor() {
    super("Um agendamento deve ter de 1 a 3 procedimentos.");
  }
}
export class HorarioNoPassadoError extends DomainError {
  constructor() {
    super("Não é possível agendar em um horário que já passou.");
  }
}
export class TransicaoDeEstadoInvalidaError extends DomainError {
  constructor(mensagem = "Esta ação não é permitida no estado atual do agendamento.") {
    super(mensagem);
  }
}
export class AgendamentoEncerradoError extends TransicaoDeEstadoInvalidaError {
  constructor() {
    super("Este agendamento já foi encerrado e não pode mais ser alterado.");
  }
}
export class ConfirmacaoForaDoPrazoError extends DomainError {
  constructor() {
    super("A presença só pode ser confirmada com pelo menos 2 horas de antecedência.");
  }
}
export class ReagendamentoJaRealizadoError extends DomainError {
  constructor() {
    super("Este agendamento já foi reagendado uma vez.");
  }
}
export class AgendamentoJaIniciadoError extends DomainError {
  constructor() {
    super("O horário deste agendamento já começou.");
  }
}
export class FaltaAntesDoHorarioError extends DomainError {
  constructor() {
    super("A falta só pode ser marcada depois do horário agendado.");
  }
}
export class RealizacaoAntesDoHorarioError extends DomainError {
  constructor() {
    super("O atendimento só pode ser marcado como realizado a partir do horário agendado.");
  }
}
export class ConflitoDeAgendaError extends DomainError {
  constructor() {
    super("O profissional já possui um agendamento ativo neste horário.");
  }
}
