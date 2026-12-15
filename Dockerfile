# 幕间 Interlude · 单进程镜像（前端 dist + /api 同一端口）
# 构建：docker build -t mujian .
# 运行：docker run -d --name mujian --env-file .env -p 127.0.0.1:8787:8787 mujian
# 说明：pnpm start 通过 tsx 直接运行 server/index.ts，因此运行阶段保留 devDependencies。
FROM node:22-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.34.9 --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

ENV NODE_ENV=production \
    PORT=8787

EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1 || exit 1

CMD ["pnpm", "start"]
