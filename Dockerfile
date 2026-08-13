FROM oven/bun:1 AS base
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
COPY src ./src
COPY drizzle ./drizzle
COPY tsconfig.json ./
USER bun
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["bun", "-e", "const response = await fetch('http://localhost:3001/api/v1/health/ready'); if (!response.ok) process.exit(1)"]
CMD ["bun", "src/index.ts"]
