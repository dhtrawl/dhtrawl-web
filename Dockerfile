FROM oven/bun:1-alpine AS build
WORKDIR /src
COPY package.json bun.lock ./
RUN PUPPETEER_SKIP_DOWNLOAD=true bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /src/dist /srv
EXPOSE 80
