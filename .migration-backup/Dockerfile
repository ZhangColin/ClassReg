FROM node:22-bookworm-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable \
  && corepack prepare pnpm@9.15.4 --activate

WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS builder
ENV DATABASE_URL="postgresql://wgxy:wgxy_password@db:5432/wgxy?schema=public"
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm exec prisma generate --schema prisma/postgres/schema.prisma
RUN pnpm exec next build

FROM base AS runner
ENV NODE_ENV="production"
ENV HOSTNAME="0.0.0.0"
ENV PORT="3000"
ENV DATABASE_URL="postgresql://wgxy:wgxy_password@db:5432/wgxy?schema=public"
ENV APP_BASE_URL="http://127.0.0.1:3000"

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/src ./src
COPY --from=builder /app/next.config.mjs ./next.config.mjs

EXPOSE 3000

CMD ["sh", "-c", "pnpm exec prisma migrate deploy --schema prisma/postgres/schema.prisma && pnpm exec tsx prisma/seed.ts && pnpm start"]
