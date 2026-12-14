FROM oven/bun:1 AS builder

WORKDIR  /app

COPY . . 
RUN bun install --frozen-lockfile


FROM oven/bun:1 AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json /app/tsconfig.json ./
COPY --from=builder /app/src ./src
COPY --from=builder /app/plugins ./plugins

USER bun
CMD  ["bun", "src/index.ts"]