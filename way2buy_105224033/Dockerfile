# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: deps — Pasang dependensi tanpa menjalankan postinstall prematur
# ==============================================================================
FROM node:24-slim AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

# ==============================================================================
# Stage 2: builder — Generate Prisma Client & build Next.js standalone
# ==============================================================================
FROM node:24-slim AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Nilai tiruan hanya untuk tahap build; tidak pernah menghubungi database produksi.
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:5432/build_db"
ENV BUILD_STANDALONE=1
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run db:generate
RUN npm run build
RUN rm -f /app/.next/standalone/.env*

# ==============================================================================
# Stage 3: runner — Runtime minimal, non-root (`node`), tanpa source/secret
# ==============================================================================
FROM node:24-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1

# Salin hanya artefak standalone, aset statis, dan Prisma Client hasil generate.
# Catatan: repositori ini tidak memiliki direktori public/.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/generated/prisma ./generated/prisma

# Jalankan sebagai pengguna non-root bawaan image Node.js resmi.
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "server.js"]
