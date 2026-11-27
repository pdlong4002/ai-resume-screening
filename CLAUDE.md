# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Screenly** is an AI resume screening and matching platform. It has a Spring Boot backend (`backend/`) and a React SPA (`frontend/`).

- **Candidates** upload CVs and match them against job descriptions (JDs). Each match gives a score, matched and missing skills, and CV advice.
- **Recruiters** run batch "screenings" that rank many CVs against one JD. They can then shortlist or reject candidates and export the results to CSV.

## Working agreement

- **Reply to the user in Vietnamese.** Code, identifiers and commit messages stay in English. Code comments and logs already mix Vietnamese and English.
- **Session start / handoff:** read the "Đang làm" section of `docs/process.md` first (lines ~18–45). It holds the current branch/PR state, local test checklist and suggested next groups. Don't search git history or the whole log to reconstruct state. Before a session ends or context runs out, update that section.
- **Workflow: propose → user selects → user commands → done.** The full process is in `docs/process.md`.
  - The backlog lives in `docs/improvements.md`. Item IDs: `F*` = broken features, `N*` = new features, `A*` = AI screening quality, `C*` = RAG assistant, `P*` = performance, `R*` = leftover roadmap, `U*` = UI rebuild.
  - When the user picks items, add them to the "Hàng đợi" section of `process.md`.
  - Work is assigned in **groups** `G01`–`G93` and `U1`–`U8`, each ≤45 minutes. They are defined in section 5 of `improvements.md`, and their order is the priority order. Items longer than 45 minutes are split into parts (`F1a`, `F1b`…).
  - Implement only the groups or item IDs the user names (for example "làm G01" or "làm F3"). Check the group's "Cần trước" column first. Don't start other work on your own.
  - When a group is done, tick it in the group table. Tick the parent item only after all of its parts are done.
  - Before starting, give a total time estimate in minutes. Base it on each item's `⏱~Xp` tag, adjusted after reading the code. When finished, report the actual time and log it in `process.md`.
  - Stay inside the item's scope. If you find other problems, list them for the user instead of fixing them.
  - If an item depends on another unfinished item, say so before starting.
- **Verify before saying done.**
  - Backend: run `./mvnw test`, or at least `./mvnw compile`.
  - Frontend: run `npm run build`, which is also the type check, then `npm run lint`.
- **Close the loop.** When an item is done:
  1. Tick it in `docs/improvements.md`.
  2. In `process.md`, tick it and move it from "Hàng đợi"/"Đang làm" to "Đã xong".
  3. Add a newest-first entry to the "Nhật ký" section of `process.md`, using the template there.
- **Git (user's choice, 2026-11-18):** work directly on `main`; do not create feature branches. Commit rarely: batch several finished groups/fixes into one commit (message style `feat : ...`, `fix : ...`, scoped `git add`). Push only when the user asks, or remind them once a big batch has piled up. `gh` is not installed, so give a compare link if a PR is ever needed.

## Docs (`docs/`, all in Vietnamese)

| File | Purpose |
| --- | --- |
| `SPEC.md` | Master spec (v2, synced with code): rules, scope, stack, architecture, pipelines, JSON schemas, scoring formula (§6), DB (§7), full REST API (§8). Lines marked ⚠️ are where the code still differs from the spec. |
| `improvements.md` | The only backlog. It includes the leftover Phase 8–9 roadmap items (`R*`) and the What-If spec (N1). |
| `process.md` | Progress log |

Exact library versions live in `backend/pom.xml` and `frontend/package.json`.

## Project rules (from section 0 of the spec)

- **The LLM never produces scores.** Scoring is deterministic Java code in `ScoringEngine`. The LLM only extracts structured data and writes explanations from facts the engine has already computed.
- Do not add technology outside the spec's stack. That means no Kafka, n8n, or microservices.
- All AI work goes through Spring AI (`ChatClient`, `EmbeddingModel`, `VectorStore`). Chat reaches Gemini through its OpenAI-compatible endpoint; embeddings use Spring AI's Google GenAI module (native Gemini API, same key). Do not hand-write HTTP clients or cosine/vector math.
- **No inline fully-qualified class names** (`java.util.Objects.equals(...)`, `com.screenly.x.Foo foo`). Add an `import` and use the simple name. Any file you touch should be cleaned up this way.
  - Keep the FQN only when two classes with the same simple name are used in one file (e.g. `java.util.Date` vs `java.sql.Date`).
  - `java.lang.*` types and classes from the same package need no import.
  - For nested types, import the outer type (`Map.Entry`).
  - Leave `package`/`import` lines, string literals (including `@Query` text), comments and generated code untouched.
  - Use the namespace the project already uses (`jakarta.*`, not `javax.*`).
  - Run `./mvnw -q compile` afterwards. If any FQN is intentionally kept, list it with the reason.
- Use constructor injection. Keep controllers thin. Never return JPA entities from the API; return DTOs instead.
- Change the schema only through a **new** Flyway migration (`V{n+1}__*.sql`). Never edit an applied migration.
- Never log CV content (it is personal data). Never commit secrets. Keep mock data in `src/test/resources` or `db/seed` only.
- If the spec is ambiguous or contradictory, ask the user instead of guessing.

## Commands

Infrastructure: the backend reads only the **root** `.env` (`spring.config.import` lists `../.env` and `.env`, so it works from `backend/` or the repo root). Do not create `backend/.env`; an old one was retired as the ignored `backend/.env.old`. Uploaded CVs likewise always go to the root `uploads/resumes` (`LocalFileStorage.projectRoot` resolves a relative `STORAGE_UPLOAD_DIR` against the repo root when running from `backend/`).

- **Redis Stack** runs in Docker (`docker compose up -d`, image `redis/redis-stack`). Docker Desktop must be running first.
- **MySQL:** on the user's dev machine this is the **local Windows MySQL 9.0 service** (`MySQL90`, port 3306), not Docker. The MySQL block in `docker-compose.yml` is commented out because the container could not bind port 3306.
  - `.env` `DB_*` must match a local MySQL account. The JDBC URL has `createDatabaseIfNotExist=true`.
  - The spec targets MySQL 8.4. If Flyway or SQL behaves differently on 9.0, report it.

```bash
cp .env.example .env
docker compose up -d   # Redis only
```

- `.env` gotcha: an **empty** `GEMINI_API_KEY=` overrides `LLM_API_KEY` with an empty string, and every Gemini call then fails. Fill it in, or delete the line.

Backend (`cd backend`, Java 21; on Windows use `mvnw.cmd`):

```bash
./mvnw spring-boot:run                            # API on :8080, Swagger UI at /docs
./mvnw clean test                                 # what CI runs
./mvnw test -Dtest=ScoringEngineTest              # single class
./mvnw test -Dtest=ScoringEngineTest#methodName   # single method
```

Frontend (`cd frontend`, Node 22):

```bash
npm run dev     # Vite on :5173, proxies /api to :8080
npm run build   # tsc -b && vite build; CI runs this, so type errors fail CI
npm run lint    # oxlint
```

## Backend architecture (`backend/src/main/java/com/screenly`)

The backend is a modular monolith organized **by feature**. The feature packages are `auth`, `resume`, `jd`, `skill`, `matching`, `screening`, `task`, `ai`, `storage` and `common`.

- Each feature has its own `controller/`, `service/` (an interface plus its `Impl`), `repository/`, `entity/`, `dto/` and `enums/` folders.
- New code goes in the feature that owns it.

### AI layer (`ai/`)

- `LlmClient.extractJson` turns raw text into `ResumeStructuredData` or `JdStructuredData`.
- Prompts live in `PromptTemplates`. They put untrusted CV/JD text inside delimiters to defend against prompt injection.
- `StructuredDataValidator` cleans up the LLM output.
- `LlmRetryExecutor` retries failed calls with exponential backoff.
- `MatchExplanationService` writes the match explanation and drops any skill that is not present in the scoring data.

### Scoring (`matching/service/ScoringEngine`)

- The score has four components: skill 45%, semantic 25%, experience 20%, education 10%.
- All weights and sub-parameters come from `screenly.matching.*` in `application.yml`, bound by `MatchingProperties`.
- `formula-version` is part of both the Redis cache key and the DB unique key `(resume_id, jd_id, formula_version)`. **Bump it whenever scoring semantics change.**

### Resume pipeline (async)

1. `ResumeService` stores the file through `FileStorage` (local `./uploads/resumes`), creates a `ProcessingTask`, and publishes `ResumeUploadEvent` after the transaction commits.
2. `ResumeAsyncListener` runs on the `taskExecutor` pool. The steps are:
   - Tika extracts the text. If it is unreadable (`ResumeTextQuality`, A8a) and the file is a PDF, `ScannedResumeTranscriber` (A8b) sends the PDF itself to Gemini through `LlmClient.transcribeDocument` (Spring AI `Media`, `application/pdf`) and uses the transcription if it passes the same quality check; otherwise the friendly "scanned image" error stays. Toggle: `screenly.ai.pdf-vision-fallback`.
   - The LLM extracts structured JSON, which is then validated.
   - `SkillService.normalizeSkills` maps raw skill names to canonical rows through aliases and fills `resume_skills`.
   - `VectorStoreService` indexes the text.
   - The resume status becomes `READY` or `FAILED`.
3. The frontend polls `/api/tasks/{id}`. Failed tasks can be retried through `TaskRetryEvent`.
4. `ScreeningBatchAsyncProcessor` processes batches. It runs each resume sequentially with `processResumeDirect`, then matches it against the screening's JD.

### Matching (`MatchingServiceImpl.matchResumeWithJdInternal`)

1. The resume must be `READY`.
2. Return the Redis cache entry if there is one.
3. Otherwise return the existing `MatchResult` row from the DB if there is one.
4. Otherwise compute: semantic similarity, then `ScoringEngine`, then the LLM explanation.
5. Persist the result. If a concurrent insert wins the race, re-read the row instead.
6. Write the result to the cache.

### Cross-cutting (`common/`)

- Every endpoint returns `ApiResponse<T>` = `{code, message, result}`. Success is `code = 1000`.
- Errors are thrown as `AppException(ErrorCode.X, msg)`. `ErrorCode` holds the code and HTTP status, and `GlobalExceptionHandler` renders it.
- Auth is stateless JWT (`JwtFilter`): a 15-minute access token, with refresh tokens rotated and stored in the DB.
- Roles are `CANDIDATE`, `RECRUITER` and `ADMIN`. URL rules are in `SecurityConfig`. Ownership checks happen in services, using `FindAuthenticatedUser` to get the current user.
- `@RateLimit(limit, durationInSeconds, key)` on a controller method adds a Redis-backed limit through `RateLimitAspect`.
- Redis is optional at runtime. Cache and rate-limit code gets `RedisTemplate` through `ObjectProvider`, and `CustomCacheErrorHandler` swallows cache errors.

### Tests

- The test profile is `src/test/resources/application-test.yml`, used with `@ActiveProfiles("test")`.
- Tests run on H2 in MySQL mode with `create-drop`.
- Flyway, Redis and the Redis vector store are disabled in tests, so **migrations are never exercised by tests**.
- Most tests are Mockito unit tests. Stub the LLM with `FakeLlmClient` (in test sources).

## Frontend architecture (`frontend/src`)

The frontend uses React 19, TypeScript 6, Vite 8, and Tailwind v4 (through `@tailwindcss/vite`).

- **API:**
  - `services/apiClient.ts` is the only axios instance. Its base URL is `VITE_API_URL` or `/api`.
  - It attaches the Bearer token. On a 401 it refreshes once, queueing concurrent requests, and logs out if the refresh fails.
  - Per-domain `*.service.ts` files wrap it. The types in `types/*.type.ts` mirror the backend DTOs, so keep them in sync when you change a DTO.
- **State:**
  - Zustand holds auth (`auth.store.ts`; tokens are also stored in localStorage) and the current language.
  - TanStack Query handles server data.
  - Forms use react-hook-form with zod schemas in `schemas/`.
- **Routing (`routes/AppRoutes.tsx`):** `ProtectedRoute` requires login. `RoleRoute` limits the screenings, talent-pool and jobs pages to `RECRUITER`/`ADMIN`.
- **i18n:** custom, not a library. `useLanguageStore().t` returns the translation object. `locales/en.ts` defines the `Translations` type and `vi.ts` must match it, so every new UI string goes in **both** files.
- **Barrels:** the `pages`, `components`, `common`, `services`, `types`, `ui` and other folders have an `index.ts`. Export new modules through it.
- **UI (rebuilt in U1–U8):** design tokens live in `index.css` `@theme` (matcha `brand-50..900`, `canvas`, `surface`, `line`, `ink`, `muted`, radii `rounded-chip|control|card`, `text-title`). Every screen uses only `src/ui` components (Button, Input, Select, Modal/Drawer on native `<dialog>`, Tabs, Table, Card, Badge, PageHeader…) and these tokens: no hand-written hex colors, `text-[11px]` sizes or glass/blur. Merge classes with `cn()` from `ui`. The shell is `layouts/MainLayout` + `Sidebar` + `Topbar`; menus per role are in `layouts/navigation.ts`. `common/` keeps only `PageFallback` and `LoadMoreButton`. Server data uses React Query; shared keys include `['resumes','me']`, `['matches',…]`, `['jds','mine']`, `['jobs','explore']`, `['screenings','mine']`, `['talentPool',…]`.
  - Modal/Drawer use `showModal()`, so the dialog sits in the browser top layer and everything outside it is inert: a sonner toast fired while one is open renders under the backdrop and cannot be clicked. Convention: inside an open dialog show errors and progress inline; toast only after it closes.
  - Focus: `:focus-visible` is restored globally; never add `outline-none`/`focus:outline-none`.
  - Charts (recharts) take colors as `var(--color-…)` token values, keep a screen-reader table next to the chart, and use bars for categorical data.

## Known pitfalls

These are tracked in `docs/improvements.md`.

- Vector store: `VectorStoreConfig` builds a `RedisVectorStore` (index `screenly-index`, filterable metadata `type`/`resumeId`/`jdId`/`ownerId`) and falls back to in-memory `SimpleVectorStore` if Redis is down at startup (`screenly.vector-store.type`, tests use `simple`). Redis returns `(1+cos)/2`; `VectorStoreServiceImpl.toCosine` maps it back so the semantic calibration is store-independent.
- Chunks (A5, G13–G14): `ai/chunking/SectionChunker` splits CV/JD text by section headings (VI/EN). Each CV/JD is stored as chunks `resume:{id}#{i}` / `jd:{id}#{i}`; re-indexing deletes every vector of that document by filter first. Semantic = mean of the top `screenly.matching.semantic-aggregation.top-chunks` (3) chunk cosines against the whole JD text, ignoring the `HEADER` chunk (name/contact) unless it is the only one. Delete with `deleteResume`/`deleteJobDescription`, and dedupe semantic search hits per resume.
- Embeddings go through Spring AI Google GenAI (`spring.ai.google.genai.embedding.*`), not `spring.ai.openai`: Gemini's OpenAI-compatible endpoint omits `index: 0` and the openai-java SDK rejects it. Chat still uses the OpenAI-compatible endpoint.
- CVs/JDs from before G05 (or after an index wipe) are re-indexed by an ADMIN via `POST /api/admin/vector-store/reindex` (F1c). Match rows already stored with a null semantic score are served from the DB and are not recomputed.
- `VectorStoreConfig` wraps the embedding model in `QueryCachingEmbeddingModel`: query vectors (the JD text when matching) are cached in an in-memory LRU (P2), and `dimensions()` is pinned to `EMBEDDING_DIM`.
- Flyway runs through `spring-boot-starter-flyway` (Boot 4 split it out; `flyway-core` alone never ran migrations before G03). `ddl-auto` is `validate`, so every entity change needs a migration.
- Gemini models: chat `gemini-3.5-flash` (đổi 2026-11-27; `.env` `LLM_MODEL`), embedding `gemini-embedding-001` forced to `EMBEDDING_DIM` (768). `text-embedding-004` is gone (404). Structured output defaults to `json_schema`.
- Redis beans live in `ScreenlyRedisAutoConfiguration` (registered in `META-INF/spring/...AutoConfiguration.imports`, runs after `DataRedisAutoConfiguration`). `@ConditionalOnBean` in a normal `@Configuration` is evaluated too early and never matches; that bug kept the Redis cache and rate limit off until G90. The rate limiter uses `StringRedisTemplate` because Lua args must be plain strings.
- Neither matching (P1a) nor JD creation (P1b) calls the LLM or embeddings inside a transaction, and tests guard both. Do not add new LLM or embedding calls inside a transaction. Note: `ScreeningServiceImpl.createScreening` is `@Transactional` and may create a JD inside it.
- `formula-version` is `v4` (A5b: semantic over section chunks). `v3` was F2 (project relevance matches JD required skills by skill id, resolved read-only through `SkillService.resolveSkillIds`; no substring matching). Older rows stay in the DB; the next match recomputes under `v4`. CVs indexed before A5 keep one whole-CV vector (treated as a single chunk) until an ADMIN runs the reindex.
- JD text is analysed in the background via `POST /api/jds/submit` (P3): the `PARSE_JD` task starts with `refId = 0` and gets the JD id when DONE; PARSE_JD tasks cannot be retried. `JobDescriptionService.createJobDescriptionAs(owner, ...)` exists because background threads have no SecurityContext.
- AI metrics (A9): `AiMetrics` records `screenly.ai.call`, `.retries`, `.tokens`, `.embedding.query`. Actuator (F20): only `/actuator/health` is public and shows details only to ADMIN (`show-details: when-authorized`); `/actuator/metrics` and `/info` are ADMIN-only. `ActuatorSecurityTest` guards this.
- Avatars (N14a, G95): `users.avatar_key` + `avatar_visible_to_recruiters` (V10, default false). Files live in `uploads/avatars` (`AvatarStorage`, server-chosen UUID names; format detected by magic bytes in `AvatarImage`). `GET /api/users/{id}/avatar` allows self, ADMIN, or a RECRUITER when the candidate opted in **and** `UserRepository.recruiterKnowsCandidate` (application to the recruiter's JD, or CV in the recruiter's non-blind screening). DTOs carry `avatarUrl` / `candidateAvatarUrl` only when allowed (`AvatarUrls`); blind screenings never expose it.
- Skill evidence (`skillEvidence`, `breakdown.evidence`) is display-only. Never let it change the score without bumping `formula-version`.
