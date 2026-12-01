import { Profissional } from "@/domain/entities/Profissional";
import { Usuario, type Perfil } from "@/domain/entities/Usuario";
import type { HashDeSenha } from "@/domain/ports/HashDeSenha";
import type { ProfissionalRepository } from "@/domain/ports/ProfissionalRepository";
import type { UsuarioRepository } from "@/domain/ports/UsuarioRepository";
import { Cpf } from "@/domain/value-objects/Cpf";
import { Dinheiro } from "@/domain/value-objects/Dinheiro";

/** Senha de demonstração — gravada apenas como hash com salt. */
export const SENHA_DEMO = "Av04@2026";

const USUARIOS: readonly { id: string; nome: string; email: string; cpf: string; perfil: Perfil }[] = [
  { id: "pac-1", nome: "Paciente Demo", email: "paciente@av04.test", cpf: "529.982.247-25", perfil: "paciente" },
  { id: "pac-2", nome: "Paciente Dois", email: "paciente2@av04.test", cpf: "111.444.777-35", perfil: "paciente" },
  { id: "rec-1", nome: "Recepção Demo", email: "recepcionista@av04.test", cpf: "123.456.789-09", perfil: "recepcionista" },
  { id: "rec-2", nome: "Recepção Dois", email: "recepcionista2@av04.test", cpf: "168.995.350-09", perfil: "recepcionista" },
];

const PROFISSIONAIS = [
  { id: "prof-1", nome: "Dra. Ana Souza", especialidade: "Cardiologia", consulta: 15000, exame: 8000 },
  { id: "prof-2", nome: "Dr. Bruno Lima", especialidade: "Dermatologia", consulta: 12000, exame: 6000 },
  { id: "prof-3", nome: "Dra. Carla Mendes", especialidade: "Pediatria", consulta: 10000, exame: 5000 },
] as const;

/** Idempotente: só insere o que ainda não existe (por id). */
export async function executarSeed(deps: {
  readonly usuarios: UsuarioRepository;
  readonly profissionais: ProfissionalRepository | null;
  readonly hash: HashDeSenha;
}): Promise<void> {
  for (const u of USUARIOS) {
    if (await deps.usuarios.buscarPorId(u.id)) continue;
    await deps.usuarios.salvar(
      Usuario.create({ ...u, cpf: Cpf.create(u.cpf), senhaHash: await deps.hash.gerar(SENHA_DEMO) }),
    );
  }
  if (!deps.profissionais) return;
  for (const p of PROFISSIONAIS) {
    if (await deps.profissionais.buscarPorId(p.id)) continue;
    await deps.profissionais.salvar(
      Profissional.create({
        id: p.id,
        nome: p.nome,
        especialidade: p.especialidade,
        valorConsulta: Dinheiro.create(p.consulta),
        valorExame: Dinheiro.create(p.exame),
      }),
    );
  }
}
