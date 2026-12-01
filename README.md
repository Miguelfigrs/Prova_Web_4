# ClínicaVida — AV04 (código **2**)

Agendamento de consultas e exames com agenda de profissionais, confirmação de presença, reagendamento,
falta e cancelamento com taxa. Next.js 16 (App Router) · React 19 · TypeScript estrito · Tailwind CSS 4 ·
shadcn/ui · TanStack Query · Zod · Vitest + Testing Library · Clean Architecture + DDD tático.

## Como rodar

Requisitos: **Node.js 22** e (opcional) **Docker**. Nenhuma conta ou serviço externo é necessário.

```bash
npm ci
```

```bash
cp .env.example .env
```

```bash
npm run dev
```

Abra http://localhost:3000.

| Script | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` / `npm start` | build de produção (`output: 'standalone'`) e execução |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (domínio, aplicação, infraestrutura, componentes, route handlers) |
| `npm run test:coverage` | cobertura; **falha se < 80%** (lines/functions/branches/statements) em `src/domain/**` e `src/application/**` |

### Docker

```bash
cp .env.example .env
```

```bash
docker compose up --build
```

A imagem é multi-stage (`deps` → `builder` → `runner`), baseada em `node:22-alpine`, roda como usuário
não-root `nextjs` e copia `public/` e `.next/static/` para servir estilos e arquivos estáticos.
O `healthcheck` do serviço `web` chama `GET /api/health` (responde `200 {"status":"ok"}`).

**Como `NEXT_PUBLIC_*` chega à imagem:** variáveis `NEXT_PUBLIC_*` são **embutidas no JavaScript do navegador
durante o `next build`** — defini-las só em tempo de execução não tem efeito no cliente. Por isso o
`docker-compose.yml` as repassa como `build.args` (lidas do `.env`), e o `Dockerfile` as transforma em `ENV`
no estágio `builder`, antes do `npm run build`. Para mudar `NEXT_PUBLIC_DATA_SOURCE` é preciso **rebuildar**
a imagem. Já `ASSINATURA_SECRET` é segredo de servidor: é lido em tempo de execução (`env_file`/`environment`),
nunca é embutido na imagem nem exposto ao navegador.

### Variáveis (`.env.example` — valores de demonstração)

| Variável | Uso |
|---|---|
| `NEXT_PUBLIC_DATA_SOURCE` | `local` (padrão, `localStorage`) ou `http` |
| `NEXT_PUBLIC_API_URL` | base da API quando `http` |
| `ASSINATURA_SECRET` | segredo HMAC dos comprovantes (somente servidor) |

## Usuários de demonstração

Senha de todos: **`Av04@2026`** (armazenada apenas como hash SHA-256 com salt). Não há cadastro público.

| E-mail | Perfil | CPF (válido, exibido sempre mascarado) |
|---|---|---|
| `paciente@av04.test` | paciente | `***.***.247-25` |
| `paciente2@av04.test` | paciente | `***.***.777-35` |
| `recepcionista@av04.test` | recepcionista | `***.***.789-09` |
| `recepcionista2@av04.test` | recepcionista | `***.***.350-09` |

Profissionais do seed: Dra. Ana Souza (Cardiologia, consulta R$ 150,00 / exame R$ 80,00), Dr. Bruno Lima
(Dermatologia, R$ 120,00 / R$ 60,00), Dra. Carla Mendes (Pediatria, R$ 100,00 / R$ 50,00).
O seed é idempotente (insere apenas o que falta, por id).

## Arquitetura

```
src/
  domain/          TypeScript puro: entidades, value objects, serviços de domínio, erros, ports
  application/     casos de uso (uma classe por intenção, execute(input)), DTOs readonly, autorização
  infrastructure/  localStorage + Zod, HTTP, Web Crypto, HMAC (servidor), seed, container.ts (composition root)
  presentation/    componentes React, telas, formulários, AuthProvider/RotaProtegida, providers
  shared/          utilitários puros (formatação pt-BR, base64url, código da prova)
  app/             rotas do Next.js 16 (Server Components por padrão) e Route Handlers
```

- **Regra de dependência:** `domain` não importa React/Next/Zod nem usa `window`, `localStorage`, `fetch`,
  `crypto`, `Date.now()` ou `new Date()` sem argumento. `application` só depende de `domain` e `shared`.
  A hora vem sempre do port `Relogio` (`RelogioSistema` em produção, `RelogioFixo` em testes).
- **Agregado `Agendamento`** (com `ProcedimentoAgendado`): estado só muda por métodos de comportamento;
  invariantes lançam subclasses nomeadas de `DomainError`.
- **Composition Root único:** `src/infrastructure/container.ts` escolhe a fonte via `NEXT_PUBLIC_DATA_SOURCE`
  e injeta `Relogio`, `Notificador` (persiste em `/notificacoes` + toast), `HashDeSenha` (Web Crypto),
  `Assinador` (via `/api/assinatura`) e executa o seed.
- **Armazenamento:** toda chave é prefixada com `av04:2:` (`usuarios`, `profissionais`, `agendamentos`,
  `notificacoes`, `sessao`). Leitura validada com Zod; dado corrompido é descartado sem derrubar o app;
  `QuotaExceededError` vira `ArmazenamentoCheioError` com mensagem clara.
- **HTTP (`NEXT_PUBLIC_DATA_SOURCE=http`):** `GET {API}/profissionais` → `{ items: [...] }`,
  `POST {API}/agendamentos` (upsert por id), `GET {API}/agendamentos[/:id]`. Cliente tipado, Zod em tempo de
  execução, tipo de transporte separado da entidade e `ErroHttp` para status fora de 2xx. Testado com `fetch` mockado.
- **Padrão de erro (decisão 5A):** **exceções tipadas** em toda a aplicação — `DomainError` (domínio) e
  `ErroDeAplicacao` (`AcessoNegadoError`, `NaoEncontradoError`, `CredenciaisInvalidasError`, `DadosInvalidosError`).
  A interface traduz com `mensagemDeErro()` e nunca mostra stack trace.

## Decisões

| # | Ponto em aberto | Escolhida | Descartada | Motivo | Teste que protege |
|---|---|---|---|---|---|
| 1 | Cancelar a **exatamente 24h** | Gratuito (taxa só com < 24h) | Cobrar 30% | Leitura literal de "24h ou mais cobra 0" | `CalculadoraTaxaCancelamento.test.ts` › "exatamente 24h → sem taxa (decisão 1A)" |
| 2 | Arredondamento dos 30% | `Math.floor` (R$ 33,33 → R$ 9,99) | `Math.round`, `Math.ceil` | Favorece o paciente; nunca cobra fração a mais | `CalculadoraTaxaCancelamento.test.ts` › "Math.floor = 999 (decisão 2B)"; `Dinheiro.test.ts` › "percentual com Math.floor" |
| 3a | Reagendamento com < 24h | Cobra 30% (como cancelamento tardio) | Gratuito; proibir | Decisão do usuário | `Agendamento.test.ts` › "reagendamento tardio (< 24h) cobra 30%"; `Transicoes.test.ts` › "reagendamento tardio cobra 30%" |
| 3b | Novo horário passa pelo conflito? | Sim | Não | Evita dois ativos no mesmo slot | `Transicoes.test.ts` › "novo horário passa pela regra de conflito (decisão 3b)" |
| 4 | Taxa ao marcar `FALTOU` | 50% do total, `Math.floor` | 0%; 30%; 100% | Decisão do usuário | `CalculadoraTaxaCancelamento.test.ts` › "CalculadoraTaxaFalta (decisão 4)"; `Agendamento.test.ts` › "marca falta … 50%" |
| 5 | Padrão de erro aplicação ↔ UI | Exceções tipadas | `Result` discriminado | Combina com `toThrow(Classe)` e `onError` do TanStack Query | todos os testes `rejects.toThrow(...)` dos casos de uso |
| 6 | Onde vive a sessão | `localStorage` (`av04:2:sessao`) + `RotaProtegida` | Cookie + proxy/middleware | Coerente com a fonte `local`; menos partes móveis | `container.test.ts` › "sessão prefixada" |
| 7 | Código da prova | `2` | — | Informado pelo usuário | `container.test.ts` (chave `av04:2:sessao`); `repositorios-local.test.ts` (prefixo `av04:2:`) |
| 8 | Como chegar a `REALIZADO` | Caso de uso `MarcarRealizado` (recepção, a partir do início do horário) | Só no tipo | Estado precisa ser alcançável | `Transicoes.test.ts` › "recepcionista marca realizado"; `Agendamento.test.ts` › "recusa marcar realizado antes do horário" |
| 9 | Preço do exame | `valorConsulta` + `valorExame` por profissional | Mesmo valor; catálogo fixo | Seed só tinha valor de consulta | `Profissional.test.ts` › "decisão 9" |
| 10 | Estados de origem / cancelar após horário | `FALTOU` a partir de `AGENDADO`/`CONFIRMADO`; não cancela (nem reagenda) após o início | Permitir | Após o início, a situação é falta/realizado | `Agendamento.test.ts` › "recusa cancelar após o início (decisão 10)", "recusa reagendar depois que o horário começou" |
| 11 | Reagendar um `CONFIRMADO` | Volta a `AGENDADO` | Manter `CONFIRMADO` | Presença deve ser reconfirmada | `Agendamento.test.ts` › "decisão 11" |
| 12 | Confirmação com exatamente 2h | Permitida (`>=`) | Recusar | "Pelo menos 2h" | `Agendamento.test.ts` › "exatamente 2h (decisão 12)" |
| 13 | Agendar no passado | Recusa horário `<=` agora | Sem restrição | Coerência temporal | `Agendamento.test.ts` › "decisão 13" |
| 14 | Quem agenda | Paciente (para si) e recepcionista (em nome do paciente) | Só paciente | Recepção gerencia a agenda | `AgendarConsulta.test.ts` › "decisão 14"; `ListarPacientes.test.ts` |
| 15a | Upload: o que guardar | Só metadados (nome, tipo, tamanho) | Conteúdo base64 | Cota do `localStorage` | `PedidoMedico.test.ts` › "guarda só metadados" |
| 15b | Como validar PDF | MIME + extensão `.pdf` + bytes `%PDF`; até 512000 bytes inclusive | Só MIME/extensão | Evita arquivo renomeado | `PedidoMedico.test.ts` › "não é PDF de verdade", "exatamente 512000 bytes" |
| 16 | Modo HTTP | Profissionais e agendamentos via HTTP; usuários/notificações locais | Só os 2 endpoints | Agregado principal completo | `repositorios-http.test.ts`; `container.test.ts` › "modo http" |
| 17 | Conteúdo do comprovante | `base64url(JSON {id, profissionalId, data, hora, cpfMascarado})` + `.` + HMAC hex | Texto simples | Legível na verificação, sem CPF completo | `AgendarConsulta.test.ts` › "comprovante assinado"; `Consultas.test.ts` › "VerificarComprovante" |
| 18 | Fuso | Offset fixo `-03:00` | Cálculo via `Intl` | São Paulo sem horário de verão; igual ao relógio do enunciado | `Horario.test.ts` › "fuso fixo -03:00 (decisão 18)" |
| 19 | `/notificacoes` | Paciente vê as suas; recepção vê todas | Cada um só as suas | Recepção acompanha avisos | `Consultas.test.ts` › "ListarNotificacoes (decisão 19)" |
| — | Falta exatamente no início do horário | Recusada (estritamente após o início) | Só após o fim do slot | "Depois do horário" | `Agendamento.test.ts` › "recusa marcar falta em … 10:00" |

## Segurança

- **Login** contra os usuários do seed com `HashDeSenha` (SHA-256 + salt aleatório via Web Crypto); erro sempre
  genérico: `"Credenciais inválidas."`.
- **401 ≠ 403:** sem sessão em rota protegida → redireciona para `/login`; com sessão sem permissão (perfil, ou
  agendamento de outro paciente) → tela **Acesso negado**. A autorização é verificada **nos casos de uso**
  (`carregarAutorizado`, `garantirRecepcionista`), não só escondendo botões.
- **HMAC-SHA256 no servidor:** `POST /api/assinatura` `{corpo}` → `{assinatura}` (hex minúsculo) e
  `POST /api/assinatura/verificar` `{corpo, assinatura}` → `{valido}` com `crypto.timingSafeEqual`.
  `400` para corpo malformado; `500` com erro claro se `ASSINATURA_SECRET` faltar. Vetor conferido em teste:
  `Jefe` + `what do ya want for nothing?` = `5bdcc146…ec3843`.
- `/verificar/[codigo]` é pública e **Server Component**: valida a assinatura no servidor e informa
  "autêntico" ou "adulterado".
- Cabeçalhos (`next.config.ts`): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `Permissions-Policy`.
  Sem `dangerouslySetInnerHTML`.
- **CPF** validado (dígitos verificadores, rejeita sequências repetidas) e exibido **sempre mascarado**
  (`***.***.247-25`) na UI, notificações, comprovante e logs (`Cpf.toString()` também mascara).

## Limitações

- **A autenticação desta prova não é segura para produção.** Usuários, hashes e sessão ficam no `localStorage`
  do navegador: qualquer script na página (ex.: XSS, extensão) lê e altera tudo; o usuário pode editar a sessão
  e "virar" recepcionista no próprio navegador. A autorização roda no cliente, que é controlado pelo usuário.
  SHA-256 com salt é rápido demais para senhas (produção: Argon2id/bcrypt no servidor), e não há expiração
  de sessão, limitação de tentativas nem cookie `HttpOnly`/`Secure`.
- **A assinatura** usa HMAC corretamente no servidor, mas o Route Handler `/api/assinatura` é aberto: qualquer
  um pode assinar qualquer corpo. Em produção a assinatura seria emitida apenas pelo servidor que cria o
  agendamento, autenticado, com segredo gerenciado (KMS) e rotacionado.
- **O que o armazenamento do navegador não protege:** confidencialidade (dados — inclusive CPF completo, usado
  para mascarar — ficam em texto puro no disco do usuário), integridade (podem ser editados manualmente),
  disponibilidade (o usuário/navegador pode apagar; cota de ~5 MB) e isolamento entre pessoas que usam o mesmo
  navegador. Por isso o pedido médico guarda só metadados.
- Os dados são por navegador: dois navegadores não compartilham a agenda (o modo `http` resolve isso com um
  servidor real, que não faz parte desta entrega).
- O fuso é fixo em `-03:00` (decisão 18); se o Brasil voltar a adotar horário de verão, `Horario.instante()`
  precisará usar regras de fuso.

## Entrega

ZIP `av04-miguel-figueiredo.zip` mantendo `.git/` e sem `node_modules/`, `.next/` e `.env`:

```bash
zip -r ../av04-miguel-figueiredo.zip . -x "node_modules/*" ".next/*" ".env" "coverage/*"
```
