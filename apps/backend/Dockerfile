FROM node:20-alpine
WORKDIR /app
RUN apk add --no-cache openssl && npm install -g pnpm@9.0.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/auth/package.json ./packages/auth/
COPY packages/config/package.json ./packages/config/
RUN pnpm install --frozen-lockfile --filter @jastip/backend...
COPY packages/config/tsconfig.base.json ./packages/config/
COPY packages/shared-types/tsconfig.json ./packages/shared-types/
COPY packages/shared-types/src ./packages/shared-types/src
COPY packages/shared-types/prisma/schema.prisma ./packages/shared-types/prisma/
COPY packages/auth/tsconfig.json ./packages/auth/
COPY packages/auth/src ./packages/auth/src
COPY apps/backend/tsconfig.json ./apps/backend/
COPY apps/backend/src ./apps/backend/src
COPY apps/backend/proof-decoder.mjs ./apps/backend/
COPY apps/backend/fixtures ./apps/backend/fixtures
RUN pnpm --filter @jastip/shared-types db:generate && pnpm --filter @jastip/backend... build
WORKDIR /app/apps/backend
COPY apps/backend/entrypoint.sh /entrypoint.sh
RUN mkdir uploads && chown node:node uploads && chmod 755 /entrypoint.sh
USER node
EXPOSE 8080
ENV PORT=8080 NODE_ENV=production
ENTRYPOINT ["/entrypoint.sh"]
