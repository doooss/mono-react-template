# syntax=docker/dockerfile:1
# OPTIONAL deploy artifact — apps/static 정적 빌드(build/client)를 nginx 로 서빙. 런타임 Node 없음.
# Build from repo root:  docker build -f docker/static.Dockerfile -t static:local .
# VITE_* (VITE_GTM_ID 등 트래킹 포함)는 빌드 시 번들 · HTML 에 인라인된다 — 필요하면 build 단계에 `ARG VITE_X` 를 추가
# (ARG 는 RUN 에 env 로 전달된다. `ENV X=${X}` 로 옮기면 미지정 시 빈 문자열이 인라인되니 쓰지 않는다).

ARG NODE_VERSION=24-alpine
# non-root nginx (uid 101, :8080)
ARG NGINX_IMAGE=nginxinc/nginx-unprivileged:stable-alpine

FROM node:${NODE_VERSION} AS base
RUN corepack enable
WORKDIR /repo

# 1) prune the workspace down to `static` and its internal deps
FROM base AS prune
COPY . .
# turbo 버전 = 루트 package.json devDependencies 와 맞춘다 (재현 가능한 prune)
RUN pnpm dlx turbo@2.11.13 prune static --docker

# 2) install deps from the pruned lockfile, then build (경로별 prerender HTML + 404.html + assets)
FROM base AS build
COPY --from=prune /repo/out/json/ .
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile
COPY --from=prune /repo/out/full/ .
# 트래킹(공유 설정) — 배포 파이프라인이 저장소 / environment 변수에서 build-arg 로 넘긴다. 없으면 트래킹 끔
ARG VITE_GTM_ID
ARG VITE_GTM_AUTH
ARG VITE_GTM_PREVIEW
ARG VITE_CONSENT_DEFAULT
RUN pnpm turbo run build --filter=static

# 3) runtime: static files only — 라우팅 규칙은 docker/static.nginx.conf
FROM ${NGINX_IMAGE} AS runtime
COPY docker/static.nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/static/build/client /usr/share/nginx/html
EXPOSE 8080
