# dhtrawl Web UI

Standalone React + Vite + TypeScript + Tailwind CSS v4 SPA for `dhtrawl`.

## Features

- Login via OIDC (LazyCat SSO), local username/password, or API Token when enabled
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

The UI supports the decoupled core API in `dhtrawl-core` PR #1 (commit `215617a5907ef5254d3ce1a04e50df54f622f40a`). It runs as a standalone frontend; core no longer hosts or proxies plugins.

When core has `API_TOKEN` configured, `/auth/providers` advertises `apiTokenEnabled` and the login page offers API Token login. The token is validated using `/api/v1/auth/me` before it is saved in localStorage, then sent as a Bearer token on subsequent requests. Logging out removes the browser's saved token; it does not revoke the core's static token. Older cores without `apiTokenEnabled` continue to use the existing login methods.

For a separately hosted API, set `VITE_API_BASE` at build time or `window.__DHTRAWL_API_BASE__` before the app loads. The core API must allow that origin. OIDC uses cookies and should be deployed behind the same-origin gateway shown in `Caddyfile`.
