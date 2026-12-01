# syntax=docker/dockerfile:1

# ---------- deps: instala dependências exatamente como no lockfile ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- builder: gera o build standalone ----------
FROM node:22-alpine AS builder
WORKDIR /app
# Variáveis NEXT_PUBLIC_* são embutidas no bundle do cliente NO MOMENTO DO BUILD.
# Por isso chegam como build args (ver docker-compose.yml / README).
ARG NEXT_PUBLIC_DATA_SOURCE=local
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_DATA_SOURCE=${NEXT_PUBLIC_DATA_SOURCE} \
    NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- runner: imagem final mínima, usuário não-root ----------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
# ASSINATURA_SECRET é lido em tempo de execução (process.env), nunca embutido na imagem.
CMD ["node", "server.js"]
