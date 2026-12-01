import { RelogioFixo } from "@/domain/__fakes__/RelogioFixo";
import { Profissional } from "@/domain/entities/Profissional";
import { Usuario, type Perfil } from "@/domain/entities/Usuario";
import { Cpf } from "@/domain/value-objects/Cpf";
import { Dinheiro } from "@/domain/value-objects/Dinheiro";
import type { Ator } from "../dtos";
import {
  AgendamentoRepositoryEmMemoria,
  ProfissionalRepositoryEmMemoria,
  UsuarioRepositoryEmMemoria,
} from "./repositorios";
import { AssinadorFalso, GeradorDeIdSequencial, HashDeSenhaFalso, NotificadorEspiao } from "./servicos";

export const CPF_PACIENTE_1 = "529.982.247-25";

function usuario(id: string, email: string, cpf: string, perfil: Perfil) {
  return Usuario.create({ id, nome: email.split("@")[0] ?? id, email, cpf: Cpf.create(cpf), perfil, senhaHash: "falso:Av04@2026" });
}

/** Mundo de teste: 2 pacientes, 1 recepcionista, 2 profissionais, relógio em 2026-12-01 09:00. */
export async function criarCenario() {
  const agendamentos = new AgendamentoRepositoryEmMemoria();
  const profissionais = new ProfissionalRepositoryEmMemoria();
  const usuarios = new UsuarioRepositoryEmMemoria();
  const notificador = new NotificadorEspiao();
  const assinador = new AssinadorFalso();
  const hash = new HashDeSenhaFalso();
  const ids = new GeradorDeIdSequencial("ag");
  const relogio = new RelogioFixo();

  await usuarios.salvar(usuario("pac-1", "paciente@av04.test", CPF_PACIENTE_1, "paciente"));
  await usuarios.salvar(usuario("pac-2", "paciente2@av04.test", "111.444.777-35", "paciente"));
  await usuarios.salvar(usuario("rec-1", "recepcionista@av04.test", "123.456.789-09", "recepcionista"));
  await profissionais.salvar(
    Profissional.create({ id: "prof-1", nome: "Dra. Ana", especialidade: "Cardiologia", valorConsulta: Dinheiro.create(15000), valorExame: Dinheiro.create(8000) }),
  );
  await profissionais.salvar(
    Profissional.create({ id: "prof-2", nome: "Dr. Bruno", especialidade: "Dermatologia", valorConsulta: Dinheiro.create(3333), valorExame: Dinheiro.create(5000) }),
  );

  const atores = {
    paciente1: { usuarioId: "pac-1", perfil: "paciente" } as Ator,
    paciente2: { usuarioId: "pac-2", perfil: "paciente" } as Ator,
    recepcionista: { usuarioId: "rec-1", perfil: "recepcionista" } as Ator,
  };

  return { agendamentos, profissionais, usuarios, notificador, assinador, hash, ids, relogio, atores };
}

export type Cenario = Awaited<ReturnType<typeof criarCenario>>;
