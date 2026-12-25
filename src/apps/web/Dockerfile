FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN CI=true pnpm install --frozen-lockfile
RUN pnpm --filter @libtrack/web... build

FROM node:22-alpine AS runner
WORKDIR /app
RUN corepack enable
ENV NODE_ENV=production
COPY --from=build /app /app
WORKDIR /app/src/apps/web
EXPOSE 3000
CMD ["pnpm", "start"]
