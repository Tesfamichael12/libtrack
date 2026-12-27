FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN CI=true pnpm install --frozen-lockfile
RUN pnpm --filter @libtrack/fine-service... build

FROM node:22-alpine AS runner
WORKDIR /app
RUN corepack enable
ENV NODE_ENV=production
COPY --from=build /app /app
WORKDIR /app/src/services/fine-service
EXPOSE 3005
CMD ["node", "dist/main.js"]
