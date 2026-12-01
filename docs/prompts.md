# Histórico de prompts e revisão crítica da IA

> Registro dos principais prompts usados durante a AV04 (ClínicaVida) e da revisão
> crítica do que a IA propôs. Atualizado ao final de cada fase.

## Fase 0 — Levantamento dos pontos em aberto

**Prompt (resumo):** "Atue como pair programmer sênior (TS estrito, Next.js 16, React 19,
Clean Architecture, DDD tático, TDD). Fase 0: liste os pontos em aberto do enunciado
ClínicaVida com opções claras e aguarde minhas respostas antes de codificar."

**Resposta da IA:** listou os 6 pontos do enunciado e mais as lacunas abaixo, cada uma
com opções e uma recomendação, sem escrever código de negócio.

### Pontos do enunciado
1. Limite exato de 24h no cancelamento (cobra ou não).
2. Arredondamento dos 30% (`round` / `floor` / `ceil`).
3. Reagendamento tardio (< 24h) cobra taxa? Novo horário passa pela regra de conflito?
4. Taxa ao marcar `FALTOU`.
5. Padrão de erro aplicação ↔ interface (exceção tipada vs `Result`).
6. Onde vive a sessão (cookie vs `localStorage` + guard).

### Lacunas adicionais identificadas pela IA
7. Valor do `<CÓDIGO>` da prova (rodapé e prefixo `av04:<CÓDIGO>:`).
8. Transição para `REALIZADO`: não existe caso de uso no enunciado.
9. Preço de exame: o seed só define "valor da consulta" por profissional.
10. Estados de origem de `FALTOU` e de `CancelarAgendamento`; cancelar após o horário.
11. Reagendar um `CONFIRMADO` mantém `CONFIRMADO` ou volta a `AGENDADO`?
12. Limite exato de 2h na confirmação (`>=` ou `>`).
13. Agendar no passado / no mesmo dia.
14. Quem pode agendar (só paciente ou recepcionista em nome de paciente).
15. Upload do pedido médico: guardar só metadados ou conteúdo base64; como validar PDF.
16. Modo `http`: quais repositórios vão para HTTP e como simular sem servidor.
17. Conteúdo do corpo do comprovante e formato do `[codigo]` na URL.
18. Fuso: offset fixo `-03:00` para converter `Horario` em instante.
19. Visibilidade de `/notificacoes` por perfil.


### Respostas do usuário
1A (exatamente 24h = gratuito) · 2B (`Math.floor`) · 3a-B (reagendamento < 24h cobra 30%) ·
3b-A (novo horário passa pelo validador de conflito) · 4: falta cobra **50%** (opção nova do
usuário) · 5A (exceções tipadas) · código da prova **2** · 8A (`MarcarRealizado`) ·
9A (`valorConsulta` + `valorExame`) · 10A (`FALTOU` a partir de `AGENDADO`/`CONFIRMADO`;
não cancela após o horário) · 11A (reagendar `CONFIRMADO` volta a `AGENDADO`) · 12A (2h exatas
permitidas) · 13A (recusa horário <= agora) · 14 (paciente e recepcionista agendam) · 15a-A
(só metadados) · 15b-B (MIME + extensão + bytes `%PDF`) · 18 (offset fixo -03:00) · 4b (falta
50% com `Math.floor`) · 6A (sessão em `localStorage` + guard) · 16A (profissionais e agendamentos
via HTTP) · 17A (corpo JSON base64url) · 19A (paciente vê as suas; recepção vê todas) · 20A
(commits `test:`/`feat:` com pausa) · ZIP `av04-miguel-figueiredo`.

**Erro de condução da IA:** a IA renumerou as perguntas na segunda rodada (1..13) enquanto o
usuário respondia pela numeração original (1..20); a resposta "6" foi lida errado (era o código
da prova) e o ponto da sessão ficou sem resposta. Corrigido refazendo as perguntas como botões.

## Setup — problemas encontrados com a sugestão inicial da IA
- **`create-next-app .` falhou**: o nome da pasta (`Prova_Web_4`) viola as regras de nome do npm.
  Corrigido gerando em pasta temporária e copiando; `name` ajustado para `av04-clinicavida`.
- **`next/font/google` no layout gerado** baixa fontes no build — violaria a regra "offline após
  `npm ci`". Removido; usamos a pilha de fontes do sistema.
- **`LayoutProps<"/">`** só existe após o Next gerar tipos em `.next/`; `npm run typecheck` numa
  máquina limpa falhava. Trocado por `Readonly<{ children: ReactNode }>`.

## Fases 1 a 6 — prompts principais

| Fase | Prompt (resumo) | Resultado |
|---|---|---|
| 1 | "Entregue os testes do domínio (RED), aguarde, depois a implementação (GREEN)." | `test:` 13a5d5c → `feat:` 6e1a9a2 (110 testes) |
| 2 | "Pode seguir" — fakes + testes dos casos de uso, depois DTOs e casos de uso. | `test:` 24a9480 → `feat:` 130a1ec |
| 3 | Infra: localStorage + Zod, HTTP, hash, seed, container, route handlers HMAC. | `test:` 73d06d1 → `feat:` db6c1d2 |
| 4/5 | Formulários (Testing Library) e rotas Next 16. | `test:` f1cdb34 → `feat:` 1722061 → `feat:` cdb9869 |
| 6 | Docker, README, checklist. | build, cobertura e fluxo E2E verificados |

## Revisão crítica — casos concretos em que a IA errou, inventou ou decidiu sozinha

1. **Decidiu sozinha três regras temporais** ao escrever os testes da Fase 1: recusar reagendamento após o
   início do horário, recusar `FALTOU` exatamente no início e permitir `REALIZADO` a partir do início.
   Nada disso estava no enunciado nem nas respostas. **Correção:** o usuário exigiu confirmação; a IA
   perguntou antes do GREEN e as três viraram linhas da seção Decisões do README.
2. **API desatualizada do Next.js:** a IA ia escrever `error.tsx` com `reset()` (Next 13–15). A documentação
   instalada (`node_modules/next/dist/docs`) mostra que no Next 16.4 o boundary recebe `error: unknown` e
   `retry()`. **Correção:** conferido na doc local antes de escrever.
3. **Dockerfile copiado de template antigo:** a IA incluiu `apk add --no-cache libc6-compat`, que é
   desnecessário no Next 16 (SWC tem binário musl) e quebra a build sem acesso ao CDN do Alpine.
   **Correção:** linha removida; a imagem só precisa do registro npm no `npm ci`.
4. **Renumeração das perguntas** (já descrita acima): respostas foram associadas ao item errado.
   **Correção:** perguntas refeitas uma a uma, em botões.
5. **Contrato HTTP mínimo sem preços:** `GET /profissionais` só garante `{ id, nome, especialidade }`, mas o
   domínio exige valores. A IA **decidiu sozinha** aceitar `valorConsultaCentavos`/`valorExameCentavos`
   opcionais com padrão `0` e usar `POST /agendamentos` como upsert por id (mais `GET /agendamentos[/:id]`).
   **Ação:** documentado no README (Arquitetura) para revisão do usuário; protegido por
   `repositorios-http.test.ts`.
6. **Seletor de teste E2E errado:** o script Playwright usou `getByRole('alert')`, que também casa com o
   `__next-route-announcer__` do Next. **Correção:** seletor restrito a `main [role=alert]`.
