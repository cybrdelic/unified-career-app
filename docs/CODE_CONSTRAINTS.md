# Unified Career App — Code-Truth Constraints

This document is intentionally derived from **what the code enforces**, not from README/PATTERNS-style docs.

## Runtime + Process Constraints

- **Node entrypoint:** `node src/server.js` (see `package.json` scripts).
- **Module system:** ES Modules (`"type": "module"`).
- **Default HTTP port:** `3580` unless `PORT` is set.
- **Static hosting:** Express serves `public/` as static assets.
- **SPA fallback:** any non-`/api/*` unknown route falls back to `public/index.html`.

### Environment variables (code-supported)

- `PORT` — server port (default `3580`).
- `AUTOMATION_INTERVAL_MINUTES` — enables scheduler when `> 0`; code enforces a minimum safe interval of **120 minutes**.
- `AUTOMATION_RUN_ON_START` — when `"true"`, triggers a `full` automation run at startup.
- `JARVIS_DB_PATH` / `JJUGG_DB_PATH` — legacy DB paths for `importLegacyData()`.

## API Surface Constraints

### CORS + payload limits

- **CORS:** responses include `Access-Control-Allow-Origin: *` and allow `GET,POST,PATCH,PUT,DELETE,OPTIONS`.
- **Preflight:** `OPTIONS` returns `204` immediately.
- **JSON body limit:** `express.json({ limit: '1mb' })`.
- **Auth:** no authentication/authorization is implemented in the server code.

### Date range query contract

Some list endpoints accept `start` / `end` query params:

- Must be **date-only** in `YYYY-MM-DD` format.
- `start` must be `<= end`.
- Queries treat `end` as inclusive by implementing an exclusive bound `end + 1 day` in SQL.

### Selected endpoint contracts (enforced behaviors)

This is not an exhaustive list of every route, but it captures constraints that affect callers.

#### Jobs

- `GET /api/jobs`
  - `limit`: capped to `1..2000` (default `100`).
  - `mode=tinder` OR `personalize=true|1|yes` enables preference ranking.
  - `mode=tinder` OR `intelligence=true|1|yes` enables intelligence annotation.
  - `followerSignalsOnly` can be toggled via several aliases (`followerSignals`, `founderOnly`, `founderFollowsYou`, etc). When enabled, results are filtered to jobs with `follower_signal_count > 0`.
  - When `personalize`/`intelligence` is enabled, the server expands the candidate pool (up to ~`limit * 4`, with additional expansion when follower-only).

- `GET /api/jobs/intelligence`
  - Returns `{ jobs, meta }`.
  - `limit`: capped to `1..500` (default `120`).
  - `onlyNew`: defaults to `true` when `mode=tinder`.
  - Similar follower-only filtering is available.

- `POST /api/jobs/ingest-sources`
  - `maxPerSource`: capped to `20..400` (default `120`).
  - Calls the external source ingestion adapter (see “Job ingestion” below).

- `PATCH /api/jobs/:id`
  - Requires a valid numeric `id`.
  - Requires `status` (normalized), else `400`.

- `POST /api/jobs/:id/mark-viewed`
  - Sets `viewed_at` only if not already set.

- `POST /api/jobs/:id/create-application`
  - Creates an `applications` row from an existing `jobs` row.
  - Validates company/title presence and content.
  - Writes application notes including job metadata.
  - Updates the job’s status to `job_status` (normalized; default `interested`).

#### Capture (userscript support)

- `GET /api/capture/draft`
  - Accepts `formKey` or `sourceUrl`.
  - Returns `{ draft: null }` when not found.

- `POST /api/capture/draft`
  - Requires both `formKey` and `sourceUrl`.
  - Upserts into `capture_drafts` (conflict on `form_key`).
  - Logs a `capture_events` row of type `draft_saved`.

- `POST /api/capture/event`
  - Normalizes `eventType` to one of: `draft_saved`, `draft_loaded`, `form_submitted`, `application_created`.

- `POST /api/capture/create-application`
  - Requires `formKey`; draft must exist.
  - Attempts to derive `company` and `role` from request body, draft hints, or captured page context.
  - Creates a manual application and logs a `capture_events` row of type `application_created`.

#### Automation

- `POST /api/automation/run`
  - Starts an automation run (202) or returns 409 if another run is active.
  - Profile defaults to `full`.

- Scheduler constraints:
  - If enabled via `AUTOMATION_INTERVAL_MINUTES`, code enforces a minimum of **120 minutes** between scheduled `full` runs.

## Database Constraints (SQLite)

### Location + initialization

- DB file is created/opened at `data/unified-career.db`.
- SQLite pragmas:
  - `journal_mode = WAL`
  - `foreign_keys = ON`
- Schema is (re)applied at startup (`db.exec(schema.sql)`).
- Migration logic adds `jobs.viewed_at` if missing.

### Enumerations and uniqueness (hard constraints)

The schema uses `CHECK` constraints and `UNIQUE` constraints that callers must respect:

- `applications.source ∈ { jarvis, jjugg, manual }`
- `applications.status ∈ { lead, researching, applied, interview, offer, rejected, withdrawn, archived }`
- `applications.remote_type ∈ { remote, hybrid, onsite, unknown }`
- `events.event_type ∈ { interview, follow_up, deadline, networking, other }`
- `events.status ∈ { pending, completed, cancelled }`
- `jobs.status ∈ { new, interested, applied, hidden, expired, archived }`
- `capture_events.event_type ∈ { draft_saved, draft_loaded, form_submitted, application_created }`
- `automation_runs.status ∈ { running, completed, failed }`
- `automation_run_steps.status ∈ { running, completed, failed, skipped }`

Uniqueness constraints (selected):

- `companies.name` is unique.
- `applications` unique on `(source, source_record_id)`.
- `events` unique on `(source, source_record_id)`.
- `jobs` unique on `(source, external_id, title, company_name)`.
- `capture_drafts.form_key` is unique.

## Automation Pipeline Constraints

Automation is explicitly designed to be **single-flight**:

- Only one run may be active (`activeRun` lock); a second request throws and is returned as a 409.
- Step output is clipped to the last **12,000** characters.

Profiles:

- `quick`
  - Imports legacy data into unified DB.
  - Ingests external job sources.

- `full`
  - Runs multiple commands in sibling workspaces, then does the same import + ingestion.
  - Requires these workspace-relative paths to exist or steps will be **skipped**:
    - `../jarvis`
    - `../portfolio/jjugg`
  - One JJUGG step is marked `optional: true` and will be skipped if it fails.

## Job Ingestion Constraints (External Sources)

External ingestion is designed to be **rate-limit respectful** and to avoid persisting low-signal jobs:

- Timeout per fetch: **16s**.
- Retries: **2** with backoff base **2s**.
- Delay between sources: **3s**.
- Minimum persisted match score: **45**.

Adapters used (hard-coded):

- `remotive`
- `arbeitnow`
- `weworkremotely` (RSS)
- `remoteok`
- `himalayas`
- `justremote`

Rows are deduped before persistence by the key:

- `source|external_id|title|company_name`

## Userscript Integration Constraints

The included userscript defaults to the local server and uses a few fixed storage keys:

- API base URL: `localStorage['uca_api_base'] || 'http://localhost:3580'`
- Local draft storage key prefix: `uca_capture_draft_${formKey}`

The server-side capture routes above define the payload expectations (`formKey`, `sourceUrl`, `fields`, `pageContext`, etc.).
