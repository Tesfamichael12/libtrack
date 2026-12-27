FROM node:22-alpine AS runner
WORKDIR /app
RUN corepack enable
COPY . .
RUN CI=true pnpm install --frozen-lockfile
RUN pnpm --filter @libtrack/database prisma:generate
ENV NODE_ENV=production
CMD ["sh", "-c", "pnpm --filter @libtrack/database prisma:deploy && pnpm --filter @libtrack/database seed"]
