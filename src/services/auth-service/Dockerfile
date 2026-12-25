FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN CI=true pnpm install --frozen-lockfile
RUN pnpm --filter @libtrack/auth-service... build

FROM node:22-alpine AS runner
WORKDIR /app
RUN corepack enable
ENV NODE_ENV=production
COPY --from=build /app /app
WORKDIR /app/src/services/auth-service
EXPOSE 3001
CMD ["node", "dist/main.js"]
