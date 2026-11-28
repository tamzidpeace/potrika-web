# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 0.0.x (beta) | ✅ |

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Use GitHub's **private vulnerability reporting** (Security tab → Report a
vulnerability) — it keeps the report private until a fix ships. If that is
unavailable, contact the maintainer directly through
[GitHub](https://github.com/tamzidpeace).

You'll get an acknowledgement within a few days and a fix or mitigation
timeline once the report is triaged.

## Scope notes

Potrika Web is a directory + server-side reader:

- It stores **no user accounts, no articles, no tracking** — the main attack
  surfaces are the feed pipeline (`scripts/build-snapshot.ts`, hostile-feed
  handling), the sanitised `/read` extraction (Mozilla Readability +
  sanitize-html under a strict nonce CSP), and the refresh/health endpoints
  (`/api/refresh` requires the exact `CRON_SECRET`).
- Fixture files under `tests/fixtures/` are captured publisher pages used for
  extraction tests. Any credential-looking strings inside them are third-party
  artifacts of the capture and are redacted placeholders now; please still
  report anything that looks live.
- Dependency alerts (Dependabot) are triaged weekly; dev-chain advisories that
  never reach the production bundle are batched, production-chain ones are
  fixed immediately.
