# PropIntel

PropIntel is a property valuation and collateral-review prototype built with React, Vite, and FastAPI. It combines property intake, locality context, nearby amenities, deterministic valuation rules, historical case comparison, portfolio concentration checks, optional visual evidence, and an optional AI underwriter summary.

The current reference data and default examples focus on Mumbai. Monetary values are in Indian rupees and property areas are normalized to square feet.

**Implementation status:** the dashboard combines real online services with seeded reference data and heuristic scoring. It is not a calibrated appraisal model or a production lending decision system. In particular, the browser valuation engine and the separate backend `/valuate` pipeline are different implementations; the latter still contains hardcoded prototype tasks.

## Contents

- [Local setup](#local-setup)
- [Using the application](#using-the-application)
- [Architecture and repository map](#architecture-and-repository-map)
- [Valuation and scoring](#valuation-and-scoring)
- [Nearby amenities](#nearby-amenities)
- [Optional AI and vision](#optional-ai-and-vision)
- [Configuration](#configuration)
- [Database and persistence](#database-and-persistence)
- [API reference](#api-reference)
- [Tests and builds](#tests-and-builds)
- [Troubleshooting](#troubleshooting)
- [Code review findings and limitations](#code-review-findings-and-limitations)

## Local setup

Run commands from the repository root. Relative database, model, and data paths depend on the working directory.

### Prerequisites

| Dependency | Purpose |
| --- | --- |
| Node.js 22.12+ | Recommended baseline for the current Vite toolchain. The installed Vite package also permits Node 20.19+. |
| npm | Frontend dependency installation and scripts. |
| Python 3.11+ | Recommended backend environment. |
| Geoapify API key | Online nearby-amenity lookup. Store only in backend configuration. |
| Internet access | Geoapify, Photon geocoding, OpenStreetMap tiles, locality sources, and initial model downloads. |
| Ollama, optional | Local underwriter text generation. |
| PyTorch and Transformers, optional | OWL-ViT visual analysis. GPU acceleration is optional. |

### 1. Install dependencies

PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt
npm ci
```

If activation is restricted, invoke `.\.venv\Scripts\python.exe` directly instead of changing machine-wide execution policy.

On Linux/macOS, activate with `source .venv/bin/activate`; the remaining Python/npm commands are the same.

The basic requirements support the main FastAPI/SQLite application. They do not install the optional ML stack. See [Optional AI and vision](#optional-ai-and-vision) before enabling image analysis.

### 2. Configure environments

On a new checkout, copy the examples **only if the destination files do not already exist**:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
New-Item -ItemType Directory -Force data | Out-Null
```

In the root `.env`, set:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

In `backend/.env`, configure:

```dotenv
DATABASE_URL=sqlite:///./data/PropIntel.sqlite
SQLITE_DB_PATH=./data/PropIntel.sqlite
GEOAPIFY_API_KEY=your_geoapify_key

# Use false for a lightweight installation without vision dependencies.
ENABLE_VISION_MODEL=false
```

Do not put API keys in `VITE_*` variables: Vite exposes those values to the browser. Both environment files are ignored by Git. The root example does not currently include the Geoapify variable; the backend example does.

### 3. Start the backend

```powershell
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Startup creates database tables, seeds reference data when locality data is absent, and seeds demo locality events when that cache is empty. Missing PyTorch produces a warning; it does not prevent basic startup.

- API: `http://127.0.0.1:8000`
- Interactive API documentation: `http://127.0.0.1:8000/docs`
- OpenAPI schema: `http://127.0.0.1:8000/openapi.json`
- Health endpoint: `http://127.0.0.1:8000/health`

### 4. Start the frontend

In another terminal, from the repository root:

```powershell
npm run dev
```

Open the address printed by Vite, normally `http://localhost:5173`. Vite may select another port if that port is occupied. The backend allows localhost and loopback development origins.

Restart the backend after changing backend environment variables. Restart Vite after changing root `VITE_*` variables.

## Using the application

1. Open the dashboard and create a property assessment through the intake wizard.
2. Enter the address or coordinates, property type/subtype, area and unit, age, and optional legal, occupancy, and rental details. Check the coordinates: the wizard initially contains a Mumbai example.
3. Stage 1 normalizes the input, resolves location context, and requests nearby amenities.
4. Add optional visual evidence or continue without it. The evidence panel supports categorized images and metadata checks.
5. Run the assessment. Review valuation/liquidity, verification flags, historical cases, portfolio exposure, and locality intelligence.
6. Enable **Nearby Amenities** on the map. Click markers for their type, distance, and scoring explanation.
7. Review the AI summary if Ollama is configured. Inspect its source/fallback status rather than assuming a successful HTTP response means an LLM generated it.
8. Export the audit pack as JSON. The current export is not a PDF or Word report.

The main dashboard holds the active assessment in React state. It does not automatically persist that browser-generated assessment through `/valuate`. Export important results before refreshing.

## Architecture and repository map

```mermaid
flowchart TD
    A[React intake wizard] --> B[Stage 1 normalization and context]
    B --> C[Browser valuation and anomaly engines]
    B --> D[FastAPI reference context]
    B --> E[FastAPI amenities endpoint]
    E --> F[Geoapify Places API]
    D --> G[SQLite reference tables]
    C --> H[Historical, portfolio and locality APIs]
    H --> G
    H --> I[Whitelisted locality sources]
    C --> J[Dashboard and JSON audit pack]
    K[Optional image evidence] --> L[FastAPI OWL-ViT scan]
    L --> J
    J --> M[Optional Ollama summary]
```

### Primary frontend modules

| Path | Responsibility |
| --- | --- |
| `src/App.jsx` | Routes `/` to the dashboard. |
| `src/pages/Dashboard.jsx` | Assessment lifecycle, evidence orchestration, summary requests, derived display state, and audit export. |
| `src/components/InputWizard.jsx` | Property intake and Stage 1 submission. |
| `src/components/Dashboard/` | Overview, valuation, verification, historical, portfolio, locality, evidence, report, and audit panels. |
| `src/components/PropertyMap.jsx` | Leaflet tiles, property pin, amenity markers, retry state, and illustrative overlays. |
| `src/lib/stage1Engine.js` | Input normalization, completeness, location resolution, reference-context lookup, and valuation adaptation. |
| `src/lib/locationIntelligence.js` | Photon geocoding, amenity normalization, distances, transport subtypes, and fallback locality heuristics. |
| `src/lib/valuationEngine.js` | Deterministic market estimate, infrastructure score, confidence, liquidity, and downstream service calls. |
| `src/lib/anomalyEngine.js` | Consistency checks, data sufficiency, suspicion signals, and Stage 2 review decisions. |
| `src/lib/historicalReliabilityEngine.js` | Historical similarity and reliability summaries. |
| `src/lib/visualEvidenceEngine.js` | Image packet completeness, accepted signals, bounded effects, and audit rules. |
| `src/lib/imageMetadata.js` | Image metadata/EXIF parsing, GPS comparison, and evidence metadata summaries. |
| `src/lib/decisionMemo.js` | Structured decision memo assembly. |
| `src/lib/api.js` | Backend client helpers for the active dashboard services. |
| `src/lib/propertyTaxonomy.js` | Shared property types/subtypes for intake and verification. |
| `src/data/mockHistoricalCases.js` | Prototype historical fixtures. |

The unused demo pages, browser vision worker, progress hook, and duplicate UI components have been removed. Vision runs through the backend; backend progress routes remain available to API clients.

### Backend modules

| Path | Responsibility |
| --- | --- |
| `backend/main.py` | FastAPI entrypoint, request models, route handlers, startup, and legacy valuation aggregation. |
| `backend/server.py` | Compatibility entrypoint importing the same FastAPI app. |
| `backend/config.py` | Environment loading and typed settings. |
| `backend/amenities.py` | Geoapify requests, category conversion, validation, and bounded in-memory success cache. |
| `backend/database.py` | SQLAlchemy entities and session/engine setup. |
| `backend/db/` | SQLite reference schema, repositories, and prototype seed generator. |
| `backend/llm/ollama_client.py` | Model discovery, summary generation, response validation, and deterministic fallback narratives. |
| `backend/vision.py` | Lazy OWL-ViT loading, CPU/CUDA selection, image loading, and detection processing. |
| `backend/locality_intelligence/` | Source registry, fetching, extraction, validation, matching, corroboration, relevance scoring, caching, and seed events. |
| `backend/pipeline_dag.py` | Dependency-based task orchestration used by `/valuate`; several task implementations are placeholders. |
| `backend/websocket_progress.py` | In-memory progress broadcasts and HTTP progress lookup. |
| `backend/data_pipeline.py` | Data preparation utilities; not an automatic live market-data feed. |
| `backend/fraud_detection.py` | Separate fraud-analysis utilities; do not assume every utility is invoked by the dashboard. |
| `backend/train_xgboost.py` | Experimental training script using generated data. |
| `backend/scripts/` | Table/model inspection helpers. |

Root `test-*.mjs`, `debug-exif.mjs`, and JPEG-generation scripts are metadata/debug utilities. The URL-rewrite scripts are maintenance utilities, not normal setup steps.

## Valuation and scoring

### Dashboard calculation

The active calculation lives in `src/lib/valuationEngine.js`. Its central estimate is:

```text
baseValue = effectiveCircleRate * areaSqft
IPI = min(infrastructurePoints / 50, 1)
marketLocationMultiplier = 1 + IPI * 0.30 + demandScore * 0.20
marketPointEstimate = baseValue * marketLocationMultiplier
                      * depreciation * floorMultiplier * configurationMultiplier
```

Confidence determines a range around the estimate. Separate liquidity logic combines demand, configuration, age, infrastructure, supply, momentum, and legal evidence into resale potential, time-to-sell, and distress-recovery outputs.

### Infrastructure points

| Evidence | Distance | Points |
| --- | --- | ---: |
| Metro | Up to 500 m | 15 |
| Metro | Over 500 m through 2 km | 10 |
| Metro | Over 2 km through 5 km | 5 |
| Highway | Up to 1 km | 8 |
| Commercial hub | Up to 2 km | 7 |
| School | Up to 1 km | 5 |
| Hospital | Up to 2 km | 5 |
| Nearest bus stop | Up to 500 m | 3 |
| Nearest bus stop | Over 500 m through 1 km | 1 |
| Bus stop missing, invalid, or farther than 1 km | Any | 0 |

Distance bands within a category are mutually exclusive. Multiple bus stops do not stack. The bus contribution appears as **Bus Stop Access** in valuation drivers and as infrastructure points in map popups.

These weights are application heuristics, not empirically verified percentage premiums. For example, three bus points increase IPI by `0.06` and the location multiplier by `0.018` before any cap; that is not a fixed 3% increase in final property value.

The general amenity score is a separate measure. Its transport component uses metro/rail evidence; bus access has a dedicated contribution to valuation IPI rather than receiving metro points. Airports are displayed but have no dedicated airport-distance valuation bonus. Locality news about airport connectivity is a separate event-scoring path.

### Evidence and explanation boundaries

- Numeric decisions are computed by deterministic code. The underwriter LLM explains supplied outputs and recommends evidence.
- Visual evidence rules cap confidence changes to `-0.05..+0.06`, valuation modifier metadata to `-0.05..+0.03`, and liquidity modifiers to `-0.03..+0.02`.
- The dashboard applies visual confidence/liquidity overlays. The visual valuation modifier is reported as evidence metadata; it is not directly multiplied into the displayed base market-value range in the current dashboard augmentation.
- Locality event scoring uses source trust, corroboration, locality/property relevance, and bounded effects. Cached events receive reduced weights. An event's presence does not automatically make it eligible to affect valuation-related outputs.
- Missing, incomplete, or unavailable visual evidence must not be interpreted as a clean physical inspection.

## Nearby amenities

The browser requests:

```http
GET /api/location/amenities?lat=19.1136&lon=72.8697
```

The backend calls Geoapify Places with a **2 km circular filter**, proximity ordering, and a maximum of **100 results**. Requested categories include schools, hospitals, shopping malls, marketplaces, banks, trains, metro stations, bus stops, and airports.

The response is adapted to the frontend's existing element format:

```json
{
  "source": "geoapify",
  "elements": [
    {
      "id": "provider-place-id",
      "lat": 19.1136,
      "lon": 72.8697,
      "tags": { "name": "Example stop", "highway": "bus_stop" }
    }
  ]
}
```

Transport markers distinguish airport/terminal, bus stop/station, metro station/entrance, and railway station. Distances are straight-line Haversine distances, not walking or driving routes. The frontend deduplicates by subtype/type and name, sorts by distance, and renders at most 20 POIs. Summary counts reflect the deduplicated retrieved set, not a complete census of all nearby places.

Successful responses are cached for one hour, with at most 256 exact coordinate pairs per backend process. Failures are not cached. Missing credentials or provider errors return HTTP 503; the map shows an unavailable state and Retry control. The backend uses connect/read timeouts and the browser uses a 28-second abort timeout.

The current implementation no longer calls public Overpass servers. Geoapify attribution is included beside OpenStreetMap attribution. Geoapify receives the queried coordinates; the API key stays server-side and is excluded from amenity error logging.

Provider setup and category documentation: [Geoapify Places API](https://apidocs.geoapify.com/docs/places/). Check your account's current quota; returned-result limits affect credit use.

## Optional AI and vision

### Ollama underwriter summaries

Run Ollama locally and install the configured models:

```powershell
ollama list
ollama pull llama3.2:3b
ollama pull qwen2.5:7b
```

If Ollama is not already running, start it using the desktop application or `ollama serve` in a separate terminal.

| Mode | Behavior |
| --- | --- |
| `fast` | Uses the fast model; returns a rule-based summary when generation fails. |
| `enhanced` | Uses the primary model; returns an unavailable result on failure. |
| `auto` | Attempts primary, then fallback, then rule-based output. |

The client also checks available model names and validates/sanitizes returned JSON. Inspect `source`, `summaryQuality`, `fallbackUsed`, and `modelUsed`. HTTP 200 can contain a fallback or unavailable response.

Ollama handles its own runtime. Installing PyTorch in the Python environment does not install Ollama models or repair Ollama's model-directory permissions.

### OWL-ViT image scanning

The default model is `google/owlvit-base-patch32`, loaded on first use. The backend chooses CUDA when PyTorch reports it available, otherwise CPU.

For a basic CPU-capable environment, install the optional packages:

```powershell
python -m pip install torch torchvision transformers
```

For CUDA, choose the appropriate installation command from the [PyTorch installation guide](https://pytorch.org/get-started/locally/) for your machine. Set `ENABLE_VISION_MODEL=true` and restart the backend. Initial model loading requires a download and may be slow.

`backend/requirements-dev.txt` contains a broader development/ML dependency set. `backend/requirements-prod.txt` is another broader manifest, but does not include every optional dependency needed by every utility. Neither is a fully pinned, complete production lockfile.

Required visual packet categories are front exterior, entrance/building identity, main interior, wet/utility area, and damage evidence or a no-damage declaration. Metadata parsing and model detection are separate checks; uploaded metadata is not proof of trusted capture.

## Configuration

`backend/config.py` loads `backend/.env` with dotenv and creates a Pydantic settings object that also reads root `.env`. Existing process environment variables take precedence; values loaded from `backend/.env` enter that environment before settings construction. Avoid conflicting copies of the same setting.

| Variable | Default / example | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000` | Browser API origin; root `.env`. Legacy alias: `VITE_API_URL`. |
| `DATABASE_URL` | `sqlite:///./data/PropIntel.sqlite` | SQLAlchemy application database. |
| `SQLITE_DB_PATH` | `./data/PropIntel.sqlite` | Reference/cache SQLite database. |
| `GEOAPIFY_API_KEY` | Empty | Required for online amenities. |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Ollama service address. |
| `OLLAMA_PRIMARY_MODEL` | `qwen2.5:7b` | Preferred summary model; legacy name `OLLAMA_MODEL`. |
| `OLLAMA_FALLBACK_MODEL` | `llama3.2:3b` | Summary fallback model. |
| `OLLAMA_FAST_MODEL` | `llama3.2:3b` | Fast summary model. |
| `OLLAMA_TIMEOUT_SECONDS` | `150` | Primary/fallback generation timeout. |
| `OLLAMA_FAST_TIMEOUT_SECONDS` | `120` | Fast generation timeout. |
| `LLM_DEBUG` | `false` | Adds model-attempt diagnostics. |
| `ENABLE_VISION_MODEL` | `true` | Enables lazy vision-model loading. |
| `VISION_MODEL` | `google/owlvit-base-patch32` | Zero-shot detection model. |
| `VISION_MIN_SCORE` | `0.08` | Default detection threshold. |
| `VISION_MAX_IMAGE_BYTES` | `5242880` | Image upload size limit. |
| `VISION_ALLOW_PRIVATE_IMAGE_URLS` | `false` | Private-address remote image loading is disabled by default. |
| `ENABLE_LIVE_LOCALITY_SCAN` | `true` | Live whitelisted-source scanning. |
| `ENABLE_LOCALITY_CACHE` | `true` | Locality cache use. |
| `LOCALITY_LIVE_SCAN_TIMEOUT_SECONDS` | `8` | Locality fetch timeout setting. |
| `MAX_REQUEST_BYTES` | `6291456` | Request-size guard based on the Content-Length header. |
| `RATE_LIMIT_PER_MINUTE` | `120` | In-memory per-client request limit. |
| `DATA_DIR`, `MODELS_DIR`, `INDEX_DIR` | `./data`, `./models`, `./indexes` | Local utility/model paths. |

Some example variables describe experimental or legacy components. Setting a model-path or feature flag does not make a placeholder task load a real model. Inspect the relevant implementation before relying on those settings.

## Database and persistence

There are two data access layers:

1. SQLAlchemy entities in `backend/database.py`, including properties, valuations, fraud checks, images, circle rates, listing statistics, and IPI caches.
2. SQLite repositories in `backend/db/`, with `cases`, `geocode_cache`, `locality_master`, `market_norms`, `circle_rate_master`, `historical_cases`, `portfolio_exposure`, `valuation_outputs`, `audit_logs`, and `locality_event_cache`.

Both default to `data/PropIntel.sqlite`, using different table sets. Changing `DATABASE_URL` to PostgreSQL does **not** migrate or replace the SQLite reference repositories. A PostgreSQL driver must also be installed separately.

The reference seed generator creates deterministic Mumbai prototype data. Historical outcomes, portfolio exposures, circle rates, and market norms in these seeds should not be presented as independently verified current market records.

For intentional reference-data reseeding only:

```powershell
python -m backend.db.seed_sqlite
```

**This command deletes and regenerates reference rows** in geocode cache, portfolio exposure, historical cases, circle rates, market norms, and locality master. Back up a populated database first. It is not a general-purpose production migration command.

Runtime databases, models, uploads, and environment files are Git-ignored. Browser assessment state and backend persisted valuations are not interchangeable. Progress history and the amenity/summary caches are process-local and do not survive server restarts.

## API reference

Use `/docs` for exact request schemas. This table lists routes actually implemented by the FastAPI app and its included routers.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Service/dependency diagnostics. |
| GET | `/api/location/amenities` | Geoapify amenities; required `lat` and `lon` query parameters. |
| POST | `/api/stage1/resolve-context` | SQLite locality, bucket, market norm, and circle-rate context. |
| POST | `/api/historical/similar-cases` | Similar historical records and reliability signals. |
| POST | `/api/portfolio/concentration-risk` | Exposure concentration and review implications. |
| POST | `/api/locality/live-intelligence` | Whitelisted live/cached locality events with diagnostics. |
| POST | `/api/llm/underwriter-summary` | Fast/enhanced/auto explanatory summaries. |
| GET | `/api/vision/status` | Vision configuration and runtime status. |
| POST | `/api/vision/scan` | Multipart `file`, JSON `url`, or JSON data-URL `image` scan. |
| POST | `/scan` | Compatibility alias for vision scanning. |
| POST | `/valuate` | Separate persisted backend DAG valuation; prototype task implementations remain. |
| GET | `/report/{property_id}` | Persisted backend property report. |
| WebSocket | `/ws/progress/{valuation_id}` | Backend DAG task progress. |
| GET | `/progress/{valuation_id}` | Latest in-memory progress. |
| GET | `/progress-history/{valuation_id}` | Cached final progress, not a durable event log. |

Example reference-context request:

```powershell
$contextBody = @{
    lat = 19.1136
    lon = 72.8697
    propertyType = 'Residential'
    subtype = 'Apartment'
} | ConvertTo-Json
Invoke-RestMethod -Method Post `
    -Uri 'http://127.0.0.1:8000/api/stage1/resolve-context' `
    -ContentType 'application/json' -Body $contextBody
```

Example amenity lookup:

```powershell
Invoke-RestMethod 'http://127.0.0.1:8000/api/location/amenities?lat=19.1136&lon=72.8697'
```

The latter sends the coordinates to Geoapify and consumes provider quota on a cache miss.

## Tests and builds

Run the focused regression suites from the repository root:

```powershell
python -m unittest backend.test_amenities
node --test src/lib/locationIntelligence.test.js src/lib/valuationEngine.test.js
npm run build
```

If a restricted execution environment blocks the Node test runner's child processes, run each test file directly:

```powershell
node src/lib/locationIntelligence.test.js
node src/lib/valuationEngine.test.js
```

The three focused suites currently contain 15 tests covering provider conversion/cache/error behavior, transport classification, distance boundaries, property normalization, and bus access affecting valuation without stacking. Network calls are mocked in these regression tests; passing them does not prove a third-party service is currently available.

Additional metadata utilities include `test-gps-fixes.mjs`, `test-metadata.mjs`, and `test-metadata-be.mjs`. Some rely on local JPEG fixtures; inspect them before running. They are not included in the focused test count.

```powershell
npm run preview
```

Preview serves the built frontend; it does not start FastAPI and is not a production deployment server. `VITE_*` configuration is embedded during the build. The repository currently has no npm lint/test script, comprehensive end-to-end suite, or checked-in CI workflow.

## Troubleshooting

| Symptom | Checks / action |
| --- | --- |
| Frontend cannot reach the backend | Check `VITE_API_BASE_URL`, backend port, browser network requests, and CORS. Restart Vite after environment edits. |
| SQLite cannot open its database | Run from the repository root, create `data/`, and check both database path settings. |
| Amenities return 503 | Confirm `GEOAPIFY_API_KEY` is present in backend configuration; check account restrictions, quota, connectivity, and backend status-only logs. Restart after key changes. |
| Empty map after a provider change | Refresh and rerun the assessment; the current result may contain old POIs. Keep Nearby Amenities enabled. |
| Airport or another category is absent | Search is limited to 2 km and 100 provider results; only the nearest 20 deduplicated markers are displayed. Provider coverage also varies. |
| Map markers appear but tiles do not | Check browser access to OpenStreetMap tiles. The tile request is independent of the backend amenity request. |
| Ollama says model not found | Run `ollama list`, then install the configured model tags. |
| Ollama `/api/tags` returns 500/access denied | Check the Ollama process account and model-directory permissions. This is separate from FastAPI/PyTorch. |
| Summary endpoint returns 200 but no AI text | Inspect `source`, `summaryQuality`, and fallback fields; fallback responses are intentional. |
| PyTorch startup warning | Expected for a lightweight setup. Install the optional vision stack only if image analysis is needed. |
| Vision scan returns 503 | Check model enablement, dependencies, download access, image size/format, and available memory. |
| HTTP 413 / 429 | Check request/image size limits or the in-memory rate limit. |
| Vite warns about a large chunk | Build may still succeed. The dashboard bundle currently exceeds the default warning threshold. |

## Code review findings and limitations

These observations describe the current source, including prototype and unfinished paths. They are not a claim of a complete security audit or production certification.

1. **Two valuation implementations diverge.** The dashboard calls the browser engine. `/valuate` uses a backend DAG with hardcoded geocoding, circle-rate, infrastructure, market, XGBoost-multiplier, and narrative outputs. New bus scoring is implemented in the dashboard engine, not those backend placeholders.
2. **Fallbacks can look more authoritative than their evidence.** Coordinate-derived buckets and norms are generated heuristics. Failed address resolution can use deterministic/default coordinates. Verify the property pin before relying on context.
3. **Unknown distances are not handled uniformly.** The amenity summary still defaults a missing metro to 5,000 m, and the valuation engine awards five metro points at that boundary. Other fallback paths contain null/default infrastructure distances. JavaScript comparisons can coerce null to zero. The bus rule explicitly rejects missing/invalid distances, but the remaining infrastructure rules need the same treatment.
4. **Live locality effects have an ordering gap.** `runValuation` builds the liquidity assessment before fetching the final live-locality response. The later response updates the returned locality data and confidence, but does not rebuild that liquidity result. Do not assume all freshly returned locality deltas affect every displayed number.
5. **Some displayed premiums are labels rather than formula outputs.** Legacy metro/other impact percentages are hardcoded explanatory strings and do not consistently match the numeric multiplier calculation. Bus labels use actual infrastructure points.
6. **The map includes illustrative layers.** Zone and flood polygons are generated offsets around the property, and the Metro overlay is a 500 m radius circle. They are not official parcel, flood-risk, or transit-catchment datasets.
7. **Seeded and cached events need provenance awareness.** Startup can seed demo locality events even with demo flags left false. A live scan may fall back to cached events. Read source/status, diagnostics, and audit fields.
8. **Model utilities are not proof of production inference.** XGBoost training uses generated data, configured/training model paths differ, and the DAG's multiplier task does not load that artifact. CLIP/NPU settings and standalone utilities do not establish that those models run in the main dashboard flow.
9. **API coverage is explicit.** The unused legacy browser API class was removed, including methods for nonexistent `/geocode`, `/comparables`, and `/batch-valuate` routes. Use the actual API table and `/docs`; the registered backend valuation/report/progress routes remain supported entry points.
10. **Persistence and safeguards are prototype-level.** The dashboard has no automatic durable assessment save, authentication/authorization is not implemented, rate limiting/caches are process-local, and the general request-size guard relies on Content-Length. These need hardening before shared deployment.
11. **Dependency management needs consolidation.** Python manifests overlap and are not pinned consistently. Optional training modules import scikit-learn/XGBoost, which are not supplied by the basic setup. Production and development manifests should be reconciled with exercised features.
12. **Docker is not a validated setup path.** The Dockerfile copies a nonexistent `frontend/` directory, omits build-time dev dependencies via `npm install --production`, and assumes a GPU-oriented base image. Compose has stale model tags and starts model pulls before a running Ollama service; frontend runtime environment values also do not retroactively change a built Vite bundle. PostgreSQL requires a driver absent from the supplied production manifest. Use the local setup above until container files are repaired and tested.

Before deploying beyond local development, replace prototype reference data and hardcoded tasks, unify scoring paths, validate scoring weights on representative outcomes, add durable case storage and access control, and test provider failures and evidence flows end to end.

No project license file is currently included. Third-party packages, data, map tiles, and models retain their own license and attribution requirements.
