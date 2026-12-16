# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- The three repositories in the ecosystem are now described by role in every
  README: this repository holds the platform plus the PPGR study,
  `MetaNutri-Ai-RAG` is an independent research repository with its own
  NutriQA benchmark and preprint, and `MetaNutri-Ai-ppgr-predictor` is the
  deployment-only demo shell.
- Repository renames across the ecosystem: the demo repository `ppgr-predictor`
  is now `MetaNutri-Ai-ppgr-predictor`, and the sibling RAG module `nutri-rag`
  is now `MetaNutri-Ai-RAG`. Old URLs redirect (HTTP 301). Documentation links
  in this repository, in the demo repository and in the RAG repository were
  updated; `handover/` and earlier entries here keep the names in use at the
  time of writing.

### Added

- Two published preprints (CC BY 4.0, Research Square, 2 Nov 2026): the PPGR
  measurement-reliability study
  ([DOI 10.21203/rs.3.rs-11558064/v1](https://doi.org/10.21203/rs.3.rs-11558064/v1),
  PDF in `preprint/`) and the NutriQA retrieval benchmark
  ([DOI 10.21203/rs.3.rs-11565315/v1](https://doi.org/10.21203/rs.3.rs-11565315/v1),
  published from `MetaNutri-Ai-RAG`).
- Dependabot version updates for pip (backend, research, demo), npm and GitHub
  Actions — one grouped PR per ecosystem per week.
- A `ruff` lint gate for `research/`, plus inference unit tests and a 90%
  coverage gate (`research/ruff.toml`, `research/pyproject.toml`,
  `research/app/tests/`). The `research` CI job now runs lint + tests instead of
  only the AppTest smoke test.
- `CITATION.cff`.
- A backend `pytest` suite (`backend/tests/`, `backend/requirements-dev.txt`)
  covering password hashing / JWT, settings validation, and the import
  endpoint's validation branches. The `backend` CI job now installs the dev
  requirements and runs it, instead of stopping at a compile check.
- An end-to-end test for the dataset download flow — list, download, success
  toast — in `frontend/tests/e2e/smoke.spec.ts`.
- Alembic migrations for the backend (`backend/alembic.ini`,
  `backend/alembic/`, `versions/0001_baseline.py`). `backend/Dockerfile` and
  `start.sh` apply them with `alembic upgrade head` before the app starts;
  `create_all` on startup stays as a fallback.
- Database-backed token invalidation: `token_state` holds a per-user
  `revoked_before` watermark and `refresh_sessions` holds the SHA-256 hash of
  every live refresh token (`backend/app/models/token.py`,
  `backend/app/services/token_store.py`).
- Backend tests for the session, health, export and rate-limit paths
  (`backend/tests/test_auth_session.py`, `test_health.py`,
  `test_export_stream.py`, `test_rate_limit.py`).
- Dependency audits and migration checks in CI: `npm audit --audit-level=high`
  for the frontend, `pip-audit` for `backend/` and `research/`, and
  `alembic upgrade head` against SQLite in the backend job.
- `frontend/src/app/session/clear/route.ts`, which clears the auth cookies when
  the logout request cannot reach the backend.

### Fixed

- Password hashing was broken on a fresh install. `passlib[bcrypt]==1.7.4` puts
  no upper bound on `bcrypt`, so `pip install` resolved bcrypt 5.x — which no
  longer truncates secrets at 72 bytes, making passlib's backend-detection
  probe raise `ValueError`. Every `get_password_hash()` call failed, so
  registration and password changes were dead while CI stayed green (the smoke
  test only imports the app). `bcrypt` is now pinned to `4.0.1`.
- `sqlalchemy==2.0.31` declares `greenlet` only under `python_version < "3.13"`,
  so `create_async_engine` failed to import on Python 3.13+. The requirement is
  now `sqlalchemy[asyncio]==2.0.31`, which pulls `greenlet` on every interpreter.
- `research/src/download_bigideas.py` cited PhysioNet's "latest version" DOI
  (`10.13026/w591-tp72`, which now resolves to 1.1.3) while fetching the 1.1.2
  tree. It now cites the version DOI `10.13026/zthx-5212`, matching the technical
  report and `research/data/README.md`.
- Two Dependabot advisories on `frontend/package-lock.json`. `source-map-js` is
  pinned to `1.2.2` (event-loop DoS in indexed source maps, CVE-2026-93749) and
  `postcss-selector-parser` to `7.1.6` (quadratic-complexity selector parsing,
  CPU exhaustion). Both are transitive (postcss / postcss-nested / tailwindcss),
  so they are forced with npm `overrides`; 7.x is required because no 6.x release
  carries the fix (6.1.4 is the last 6.x).

### Changed

- `/api/predict/nutrient-absorption` is now fully deterministic. Its absorption
  rate was jittered with `np.random.uniform`, so identical requests returned
  different numbers; it now follows a saturating dose-response curve. Both
  READMEs and `docs/API.md` were updated to drop the "random values" wording.
- `/api/metabolomics/analysis` no longer fabricates `enrichment_score` /
  `p_value` with `np.random.uniform`. Both are now deterministic functions of the
  pathway counts (still illustrative, not a statistical test), so the same
  upload always reports the same numbers. The response shape is unchanged, so the
  frontend needs no update.
- `backend/Dockerfile` now runs as a non-root user (`appuser`), matching the
  frontend image.
- `.dockerignore` now excludes `research/` and venv / build artefacts.
- Removed the unused imports and one unused local variable flagged by
  `ruff check app --select F` (backend `app/` now passes cleanly).
- Trimmed `CONTRIBUTING.md` to this project's own conventions (dropped the
  generic PEP 8 / JavaScript / commit-type boilerplate), linked the remaining
  `docs/` pages from both READMEs, and documented the duplicated demo assets in
  `research/app/assets/README.md`.
- Replaced `python-jose[cryptography]` with `PyJWT` for JWT handling. The
  Critical advisory against python-jose (algorithm confusion via DER-encoded
  public keys, CVE-2026-85394 / incomplete fix for CVE-2024-33663) has no
  released fix — `3.5.0`, still the latest on PyPI, is itself affected — so the
  dependency was swapped for the maintained `PyJWT==2.15.1`. `HS256` with a
  symmetric secret was already the only algorithm in use, so the change is
  behaviour-preserving and touches only `backend/app/core/security.py`.
- Backend dependencies: `fastapi==0.168.1`, `starlette==1.10.0`,
  `pydantic[email]==2.14.4`, `alembic==1.20.1`. `pip-audit` over
  `requirements.txt` and `requirements-dev.txt` reports no known
  vulnerabilities.
- `APP_ENV` now defaults to `production`; in that mode the backend refuses to
  start on the default `SECRET_KEY` or the default SQLite `DATABASE_URL`.
- `/health` returns `503` with `{"status": "degraded", "database": "error"}` when
  the database probe fails, and a production startup that cannot initialise the
  database raises instead of logging and continuing.
- Import uploads are read in 64 KiB chunks against a 5 MB cap, after a
  `Content-Length` precheck; required fields are validated before insert and each
  record is written in its own savepoint. CSV export streams rows with
  `db.stream` and `yield_per=1000` instead of materialising the whole result.
- The genomic, microbiome and metabolomics upload endpoints cap the request body
  at 1000 records each.
- Rate limiting resolves the client IP from `CF-Connecting-IP`, then
  `X-Real-IP`, then the first `X-Forwarded-For` hop. Render appends to a
  client-supplied `X-Forwarded-For`, so the leftmost value alone is not trusted
  when the Cloudflare header is present.
- Frontend: the logout request has a 5 s timeout and falls back to
  `/session/clear`; token refresh has a 15 s timeout; timeout and network errors
  are no longer retried. The alerts, microbiome, recommendation and metabolomics
  views skip their analysis request when there is no data to send.
- The production CSP no longer allows `unsafe-eval`, and adds
  `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` and HSTS.
  `script-src` keeps `'unsafe-inline'`, because a nonce-based policy in Next.js
  would force every page to render dynamically.
- `MetaNutri-Ai-RAG`: input capped at 200 characters and 20 questions per
  session, an early return on empty retrieval, an explicit message when the API
  key is missing, monotonic session ids, a `chroma.sqlite3` presence check,
  injection guidance plus delimited context in the system prompt, and cross-chunk
  filtering of Markdown images and external links. `requirements.in` /
  `requirements.lock` pin 102 transitive dependencies and `runtime.txt` records
  Python 3.12.
- `MetaNutri-Ai-ppgr-predictor`: the devcontainer uses Python 3.12, the Streamlit
  config sets `showErrorDetails = "none"`, the CORS/XSRF disable flags are gone,
  and model loading is wrapped in `try/except`.

### Removed

- Dead `SHAPExplainer` / `LIMEExplainer` prototypes in
  `backend/app/ml/explainability.py` — no endpoint referenced them, and the LIME
  one fabricated its attributions with `np.random.uniform`.
- The backend dependencies nothing else used once those classes were gone:
  `shap==0.46.0`, `scikit-learn==1.5.1`, `scipy==1.14.0`.
- `torch==2.12.0` from `backend/requirements.txt` — nothing under `app/` imports
  it (the PyTorch prototypes live in `research/prototypes/`), and 2.12.0 carries
  CVE-2025-3000 (fixed in 2.13.0).

### Fixed

- Change-password and reset-password failed with a 422 on every call: the
  frontend posted camelCase (`oldPassword` / `newPassword`) while the backend
  models expect snake_case (`old_password` / `new_password`). The request bodies
  now match the API contract, so both flows work again.
- Saving the profile failed with a 422 for every user. The form submitted
  `dietary_goals` / `dietary_restrictions` as string arrays, but the schema and
  the JSONB columns store them as `{ key: true }` objects (and reading a stored
  profile back as an array could throw). The form now converts between the two
  representations, so both save and reload work.
- Corrected the response types of three unused `datasetAPI` helpers
  (`categories`, `tianchiSearch`, `tianchiDetail`) so they match what the
  backend actually returns.
- `FeatureContributionExplainer` grouped contributions by a fixed-size slice, so
  when every contribution was positive the API interpretation still reported the
  smallest positives as "main negative factors". Contributions are now grouped
  by their sign.
- `calculate_confidence` raised `ZeroDivisionError` on an empty feature dict.
- The `research` CI job pinned Python 3.11, which cannot install
  `research/requirements.txt` (`numpy 2.5` / `pandas 3` require >=3.12); it now
  uses 3.12, matching the documented requirement.
- `evaluate.within_between()` now reports `0.0` (was `NaN`) for a predictor that
  is constant within every subject, matching the convention already recorded in
  `experiments/results.csv` and report §4.5 — so that CSV is reproducible from
  the code again.
- Clarified the CGMacros internal sample size used by external validation
  (all 1,699 meals, vs. the 1,557-meal `iauc > 0` subset in §4.2) in both
  `external_validate.py` and the technical report, so the two "internal" numbers
  are not mistakenly compared.
- The `forgot-password` page now reads the `?token=` query parameter, so a reset
  link delivered out of band opens the new-password form directly instead of
  being ignored. Covered by a new `content.test.tsx` regression test.

### Security

- `ci.yml` and `health-check.yml` now declare `permissions: contents: read`, so the
  default `GITHUB_TOKEN` is scoped to least privilege instead of the repository
  default.
- `/api/auth/forgot-password` no longer returns the reset token to the caller by
  default. Previously anyone could submit a known email and receive a token that
  reset that account's password (account takeover, plus user enumeration). The
  token is now returned only when `PASSWORD_RESET_RETURN_TOKEN` is explicitly
  enabled for local development.
- The backend now refuses to start with `COOKIE_SAMESITE=none`, which would
  silently remove the project's only CSRF defence, unless
  `ALLOW_INSECURE_SAMESITE_NONE=1` is set.
- CodeQL code scanning is now enabled for both repositories. Its first pass
  raised three alerts, all addressed here: `/health` is public and no longer
  returns the database exception type/message (it logs the detail server-side and
  reports a bare `error`); the import endpoint no longer echoes per-record
  exception text to the client (logged instead); and the TianChi mock downloader
  now restricts `dataset_id` to a filename-safe set and verifies the resolved
  path stays inside the target directory.
- Logout, password change and password reset write the user's revocation
  watermark in `token_state`, so every access token issued before that moment
  stops working on its next request; `get_current_user` compares the token's
  `iat` against the watermark. The state lives in the database, so a revocation
  survives a restart.
- Refresh tokens rotate on every use: the presented token must hash to the
  `refresh_sessions` row, that row is replaced on success, and a token that has
  already been rotated returns `401`.
- The metabolomics upload endpoint no longer returns the driver's exception text.
  The detail is logged server-side and the client receives a generic message.

## [1.0.0] - 2026-10-03

First tagged release: the research module, the deployed PPGR demo, and a
full-stack platform whose AI features are labelled as demonstrative.

### Added

- `research/` — a reproducible postprandial-glucose pipeline on CGMacros
  (45 subjects / 1,557 meals) with strict leave-one-subject-out validation,
  external transfer to BIG IDEAs, conformal prediction intervals, a
  within/between-subject decomposition, and a subject-random-intercept
  mixed-effects model.
- `research/reports/technical_report.{md,pdf}` — a 17-page technical report whose
  figures and tables are generated from `research/experiments/*.csv`.
- Streamlit PPGR demo (`research/app/`) running the frozen XGBoost bundle with
  exact TreeSHAP explanations, deployed at
  <https://metanutri-ai-ppgr-predictor.streamlit.app/>.
- `research/app/test_app.py` — a headless Streamlit `AppTest` smoke test.
- A `research` CI job that runs the demo smoke test
  (`.github/workflows/ci.yml`).
- `SECURITY.md` and `docs/ARCHITECTURE.md`.

### Changed

- Deployment moved from Hugging Face Spaces to Streamlit Community Cloud, whose
  free tier still supports the Streamlit SDK.
- The technical-report PDF is now byte-reproducible (`SOURCE_DATE_EPOCH` pinned
  in `research/src/export_report_pdf.py`).

### Fixed

- `research/requirements.txt` now declares the packages `src/run_all.sh` needs
  (`requests`, `markdown`, `weasyprint`), so the documented one-command
  reproduction no longer fails partway through on a clean environment.
