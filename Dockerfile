FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json ./
COPY vendor ./vendor
RUN bun install --registry=https://registry.npmmirror.com

COPY . .

ARG VITE_BASE=/kmarket/
ENV VITE_BASE=${VITE_BASE}
RUN bun run build

ENV NODE_ENV=production
ENV PORT=3710

EXPOSE 3710

CMD ["bun", "server/index.ts"]
