# Security Policy

MetaNutri---AI- is a research and portfolio project. It is **not** a medical
device and ships no clinical functionality — see the disclaimer in the README.
Even so, security reports are taken seriously.

## Supported Versions

Only the latest commit on `main` is supported. There are no long-term-support
branches.

The sibling repositories `MetaNutri-Ai-RAG` and `MetaNutri-Ai-ppgr-predictor`
follow the same rule: their latest `main` is supported, nothing older.

## Reporting a Vulnerability

Please report suspected vulnerabilities **privately** — do not open a public
issue.

- Preferred: GitHub [private vulnerability reporting](https://github.com/ElijahZhao/MetaNutri---AI-/security/advisories/new)
  (repository **Security** tab → *Report a vulnerability*).
- Alternatively, email **yulinzhao04@gmail.com**.

If the finding is in `MetaNutri-Ai-RAG` or `MetaNutri-Ai-ppgr-predictor`, open the
private advisory on that repository; the email address works too if you are
unsure which repository is affected.

Please include the affected component (`frontend/` / `backend/` / `research/` /
the deployed demo), a description, reproduction steps, and the impact you see.

## What to Expect

- Acknowledgement within **7 days**.
- An assessment, and where warranted a fix, with credit in the commit message
  unless you ask to stay anonymous.
- We aim to ship a fix within **90 days** of a confirmed report.

## Hardening Notes

- **Password reset.** `/api/auth/forgot-password` returns an identical response
  whether or not the email is registered, and does **not** include the reset
  token unless `PASSWORD_RESET_RETURN_TOKEN` is explicitly enabled — a
  local-development convenience that must never be set in production. In
  production the token has to be delivered out of band (email); knowing an email
  address alone cannot reset an account.
- **CSRF.** Auth cookies are `SameSite=Lax` and the frontend proxies `/api` on
  its own origin, so cross-site writes do not carry credentials. The backend
  refuses to start with `COOKIE_SAMESITE=none` unless
  `ALLOW_INSECURE_SAMESITE_NONE=1` is set, because the cookie attribute is the
  only CSRF defence: the project has no CSRF token and no Origin/Referer check.
- **Token revocation.** Access tokens last 30 minutes, refresh tokens 14 days, and
  both carry `iat` and `jti`. Refresh tokens rotate on every use and are stored
  only as a SHA-256 hash in `refresh_sessions`, so a replayed token no longer
  matches its row and returns `401`. Logout, password change and password reset
  write the user's watermark in `token_state`, which invalidates every access
  token issued earlier. Both tables live in the application database, so a
  revocation survives restarts and covers every worker.
- **Rate limiting.** Every `/api` route passes through a fixed-window limiter
  (120 requests per minute per IP, 40 for writes). Login adds 5 attempts per
  username/IP per minute and 20 per IP per 5 minutes. Counters use Redis when it
  is reachable and an in-process dict otherwise, so without Redis — or with
  several workers — the limits hold per process rather than globally. `/health`,
  `/healthz` and `/favicon.ico` are exempt.
- **Upload limits.** Imports are capped at 5 MB. The `Content-Length` header is
  checked first, then the body is read in 64 KiB chunks so an oversized upload
  cannot fill memory. Each imported record is written in its own savepoint, so one
  bad row no longer aborts the batch. The genomic, microbiome and metabolomics
  JSON upload endpoints cap the body at 1000 records. CSV exports stream with a
  server-side cursor instead of building the file in memory.
- **Health check.** `/health` is public and unauthenticated. It reports only
  `ok` / `degraded` / `error` strings, returns `503` when the database probe fails,
  and keeps exception types and messages in the server log.
- **Content Security Policy.** Production drops `unsafe-eval` and sets
  `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` and HSTS.
  `script-src` still carries `'unsafe-inline'`: a nonce-based policy would force
  every Next.js page to render dynamically, which this deployment does not do. The
  residual risk is that CSP alone would not block an injected inline script;
  `frontend/src` currently has no XSS sink (`dangerouslySetInnerHTML`, `innerHTML`,
  `eval`, `new Function`, `document.write` — none), and that is what keeps the
  gap from being exploitable today.
- **Dependency checks.** CI runs, on every push and pull request:
  `pip-audit -r backend/requirements.txt -r backend/requirements-dev.txt`,
  `pip-audit -r research/app/requirements.txt -r research/requirements.txt`, and
  `npm audit --audit-level=high` for the frontend. Point `npm audit` at
  `--registry=https://registry.npmjs.org` explicitly — mirror registries such as
  `registry.npmmirror.com` answer the audit endpoint with `404`.
- **Configuration fail-closed.** `APP_ENV` defaults to `production`. In that mode
  the backend refuses to start on the documented default `SECRET_KEY` or on the
  default SQLite `DATABASE_URL`, and a database that cannot be initialised raises
  instead of logging and continuing. `COOKIE_SAMESITE=none` is rejected as covered
  above. The local conveniences (`PASSWORD_RESET_RETURN_TOKEN`,
  `ALLOW_INSECURE_SAMESITE_NONE`, `ALLOW_DEFAULT_SECRET_KEY`) must stay unset in
  production.

## Scope

**In scope:** the platform (`frontend/`, `backend/`), the research module
(`research/`), and the deployed demo.
**Out of scope:** the upstream datasets themselves (CGMacros, BIG IDEAs — report
issues to their maintainers) and findings that require a compromised client or
physical access.
