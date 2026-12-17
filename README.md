# dhtrawl Web UI

Standalone React + Vite + TypeScript + Tailwind CSS v4 SPA for `dhtrawl`.

## Features

- Login via OIDC (LazyCat SSO) or local username/password when enabled
- Torrent search and latest discovery from `/api/v1/torrents`
- Click a torrent to load `/api/v1/torrents/{infoHash}` and view its file list

## Development

```bash
bun install --frozen-lockfile
bun run start
```

The dev server listens on `http://localhost:3334` and proxies `/api`, `/auth`, `/metrics`, `/healthz`, and `/status` to `http://localhost:3333`.

## Commands

- `bun run build` — type-check and build static files into `dist/`.
- `bun run test` — run unit tests with Vitest.
- `bun run lint` — run ESLint.

The static files are served by the `web` container (Caddy) at `/webui/`, which also reverse-proxies API/auth paths to `dhtrawl-core`.
