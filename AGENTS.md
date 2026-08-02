# Agent Instructions

## Package Manager
- Use **Bun**; `bun.lock` is authoritative.
- Install: `bun install`
- Develop: `bun run dev`
- Validate: `bun run lint`
- Production build: `bun run build`

## File-Scoped Commands
| Task | Command |
|---|---|
| Inspect references | `rg "symbol" src server server.ts` |
| Typecheck | No reliable file-scoped command; use `bun run lint` |
| Tests | No test runner is configured |

## Architecture
- The runnable app is React 19/Vite in `src/` plus Express in `server.ts`.
- Shared domain types live in `src/types.ts`.
- Browser data access goes through `src/services/db/IDataRepository.ts` and `ApiRepository.ts`; components must not query Firestore directly.
- Express routes use `serverDataRepository` from `server/db/index.ts`; keep provider-specific persistence behind `IServerDataRepository`.
- Preserve `/api` response shapes, SSE event name `ScamAlertBroadcast`, and unsubscribe cleanup when changing realtime behavior.
- `app/`, `routes/`, and `database/` are a Laravel architecture prototype, not a runnable backend in this repository; there is no `composer.json` or `artisan`.
- Treat `LARAVEL_FIREBASE_REPOSITORY_GUIDE.md` as reference material, not runtime configuration.

## Key Conventions
- Follow nearby TypeScript/React patterns and the aliases in `tsconfig.json`/`vite.config.ts`; do not duplicate formatting rules here.
- Update repository interfaces, implementations, API handlers, and shared types together when contracts change.
- Keep secrets server-side. Never expose `GEMINI_API_KEY` or credentials in `src/`, responses, logs, or committed files.
- Keep Firestore database selection compatible with `firebase-applet-config.json`.
- Validate request input and preserve rate limiting on report, lookup, and screenshot-analysis endpoints.
- Do not alter the `DISABLE_HMR` behavior in `vite.config.ts` without an explicit requirement.
- Preserve Vietnamese product copy and UTF-8 encoding; do not introduce mojibake.

## Verification
- Run `bun run lint` after TypeScript changes.
- Run `bun run build` for changes affecting bundling, imports, server startup, or production behavior.
- Manually exercise affected `/api` endpoints and realtime subscribe/unsubscribe flows when no automated test covers them.
- Do not claim checks passed when Bun, credentials, Firebase, or another required service is unavailable.

## Commit Attribution
- AI commits MUST include:
```text
Co-Authored-By: (the agent model's name and attribution byline)
```
