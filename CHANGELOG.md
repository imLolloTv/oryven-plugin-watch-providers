# Changelog

## [2.1.0] - 2026-12-20
- Moved Watch Providers server endpoint completely into the plugin (`GET /api/v1/p/oryven-plugin-watch-providers/providers`) using Oryven's generic mediated `ctx.tmdb.get()` API (`tmdb.read` + `api.routes`), removing plugin-specific logic from Oryven core (Oryven #178).

## [2.0.0] - 2026-12-20
- Uses Oryven's server-side TMDB API key via `/api/v1/catalog/watch-providers` (no separate TMDB key needed in plugin settings).
- Migrated settings page to Oryven Declarative UI (native design-system region dropdown).
- Upgraded inline region switcher to Oryven custom dropdown UI kit.

## [1.2.0] - 2026-12-20
- Updated for Oryven Plugin SDK v0.2.0 with repository metadata and CHANGELOG.md.
