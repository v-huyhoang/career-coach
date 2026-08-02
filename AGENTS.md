# Agent Instructions

## Package Managers
- PHP: **Composer** — `composer install`, `composer run dev`, `composer test`.
- JavaScript: **npm** — `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run lint`, `npm.cmd run build`.
- `composer.lock` and `package-lock.json` are authoritative; do not create another lockfile.

## File-Scoped Commands
| Task | Command |
|---|---|
| PHP syntax | `php -l path/to/file.php` |
| PHP test | `php artisan test --filter=TestName` |
| Typecheck | No reliable file scope; use `npm.cmd run lint` |

## Architecture
- Laravel 12 is the only backend and serves the React 19/Vite SPA from `src/`.
- Browser data access goes through `src/services/db/ApiRepository.ts`; never connect directly to Supabase.
- Supabase PostgreSQL is accessed through Eloquent repositories/services; keep credentials server-side.
- Laravel Reverb broadcasts public `ScamAlertBroadcast` events on channel `scam-alerts`.
- Report analysis runs through queued jobs; Gemini and Qdrant outages must degrade safely.
- Shared frontend contracts live in `src/types.ts`; preserve existing `/api` response shapes.

## Key Conventions
- Add schema changes as new migrations; never edit migrations already applied to Supabase.
- Update models, repositories/services, controllers, frontend types, and tests together when contracts change.
- Seed/demo endpoints must remain unavailable outside `local` and `testing`.
- Validate uploads, identifiers, enums, and pagination at the HTTP boundary.
- Preserve Vietnamese copy as UTF-8 and do not introduce mojibake.
- Never expose database passwords, `GEMINI_API_KEY`, Qdrant keys, or Reverb secrets in logs/responses/client bundles.

## Verification
- PHP: `php artisan test`; enable `pdo_sqlite` for the in-memory test database.
- Frontend: `npm.cmd run lint && npm.cmd run build`.
- Routes: `php artisan route:list --path=api`.
- Database: `php artisan migrate:status`; do not use destructive migration commands against Supabase.
- Realtime: start `php artisan reverb:start` and verify a demo alert reaches the UI without reload.

## Commit Attribution
- AI commits MUST include:
```text
Co-Authored-By: (the agent model's name and attribution byline)
```
