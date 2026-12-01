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

_(Decisões do usuário e casos de erro da IA serão registrados nas próximas fases.)_

### Respostas do usuário (parciais)
1A (exatamente 24h = gratuito) · 2B (`Math.floor`) · 3a-B (reagendamento < 24h cobra 30%) ·
3b-A (novo horário passa pelo validador de conflito) · 4: falta cobra **50%** (opção nova do
usuário) · 5A (exceções tipadas) · código da prova **2** · 8A (`MarcarRealizado`) ·
9A (`valorConsulta` + `valorExame`) · 10A (`FALTOU` a partir de `AGENDADO`/`CONFIRMADO`;
não cancela após o horário).

## Setup — problemas encontrados com a sugestão inicial da IA
- **`create-next-app .` falhou**: o nome da pasta (`Prova_Web_4`) viola as regras de nome do npm.
  Corrigido gerando em pasta temporária e copiando; `name` ajustado para `av04-clinicavida`.
- **`next/font/google` no layout gerado** baixa fontes no build — violaria a regra "offline após
  `npm ci`". Removido; usamos a pilha de fontes do sistema.
- **`LayoutProps<"/">`** só existe após o Next gerar tipos em `.next/`; `npm run typecheck` numa
  máquina limpa falhava. Trocado por `Readonly<{ children: ReactNode }>`.
