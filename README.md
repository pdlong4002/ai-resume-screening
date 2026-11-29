# Screenly · AI-powered CV screening and matching

Screenly is a **recruitment platform built around AI CV screening**. **Recruiters** upload a batch of CVs for a role; the system reads every CV, scores it against the job description and ranks the candidates, then moves the best fits through interviews and offers until someone is hired. **Candidates** see how well their CV matches a job and what is missing.

Beyond screening, the project is also building a **job search channel inside the platform** (recruiters post jobs, candidates find and apply), see [In development](#in-development).

What makes it different: **the AI never scores**. Gemini only turns CVs and job descriptions into structured data and writes explanations; the score comes from a deterministic formula written in Java, so the same input always gives the same score and every point can be explained.

## Demo

| Batch CV screening (recruiter) | CV ↔ JD match result |
| --- | --- |
| ![Screening session](docs/images/screening.png) | ![Match result](docs/images/match-result.png) |
| **Hiring board (recruiter)** | **Job search on the platform (in development)** |
| ![Hiring board](docs/images/pipeline-board.png) | ![Jobs page](docs/images/jobs.png) |

## Features

### Recruiters

- Create a screening session for a role (existing JD, sample JD or pasted text), upload CVs in bulk or pick them from the talent pool; CVs are processed in the background with a progress bar.
- Ranked results with score and decision filters, shortlist or reject, notes, CSV export.
- Blind mode (hides names, emails, schools and CV text; scores and ranking stay the same), side-by-side comparison of 2–3 candidates, score distribution charts.
- Custom scoring weights per role.
- Drag-and-drop hiring board per role (reviewing → shortlisted → interview → offer → hired): shortlisted candidates go straight onto the board, interview slots and scorecards, offers the candidate accepts or declines, rejection with a reason, funnel report.
- In-app notifications, message templates, emails to candidates (including uploaded CVs); a candidate confirms before a recruiter-uploaded CV is linked to their account.

### Candidates

- Upload a CV (PDF / DOCX, including scanned images); the AI extracts skills, experience and education with evidence quoted from the CV.
- Match the CV against a JD (paste it, pick a posted job or import from a link): overall score, score per component, matched / related / missing skills.
- CV rewrite suggestions for a specific JD, a "what if I learn skill X" simulator, score history across CV versions.

### Everyone

- Sign in with email or Google, password reset by email, Vietnamese / English UI.
- Admin: re-index vectors, audit log, skill dictionary (review and merge aliases).

## In development

A job search channel on the platform itself, reusing the CV scoring above (a working version exists and is being polished):

- **Job posts**: recruiters publish full job posts (company, location, salary, level, work mode, deadline) and close them when the headcount is met.
- **Job search**: candidates search by location, work mode and salary, save jobs, apply with an existing CV and track their applications.
- **Two-way recommendations**: jobs that fit a candidate's CV; candidates that fit a recruiter's job (including CVs made public).

## Architecture

![Screenly architecture](docs/diagrams/architecture.png)

- **Modular monolith** (Spring Boot 4, Java 21): code is organized by feature (`auth`, `resume`, `jd`, `matching`, `screening`, `skill`, `ai`, `task`…), each with its own controller / service / repository / DTOs. No microservices.
- **Frontend**: React 19 SPA (Vite, TypeScript, Tailwind v4, TanStack Query, Zustand) with its own UI component set in `frontend/src/ui`.
- **Data**: MySQL 8.4 (schema managed by Flyway, 28 migrations), Redis Stack for result caching, rate limiting and the vector store.
- **AI**: every call goes through Spring AI (`ChatClient`, `EmbeddingModel`, `VectorStore`); chat uses Gemini through its OpenAI-compatible endpoint, embeddings use `gemini-embedding-001` (768 dimensions).

## Processing pipeline

![Screenly pipeline](docs/diagrams/pipeline.png)

1. **CV processing (background)**: the upload returns immediately (`202` + `taskId`) and the UI polls for progress. Apache Tika extracts the text (for scanned CVs Gemini reads the PDF itself), Gemini returns JSON that follows a schema, a validator cleans it up, skills are normalized through an alias table, and the text is split by section and embedded into Redis.
2. **Matching**: a stored result is returned straight from cache / DB; otherwise the system computes the semantic score, runs the scoring formula, and Gemini writes an explanation using only the computed facts.
3. **Hiring**: candidates shortlisted from a screening, direct applicants or talent pool picks land on the board of each job and move through the stages to Hired, with notifications and emails along the way.

### Guarding against hallucination

- The LLM **never produces scores**; `ScoringEngine` does.
- CVs and JDs are wrapped in delimiters against prompt injection; output must follow a JSON schema and then passes a validator.
- Explanations may only mention skills present in the scoring data; anything else is dropped. CV rewrite suggestions are rejected if they add a skill or a number that is not in the original sentence.

## Scoring formula

| Component | Default weight | How it is computed |
| --- | --- | --- |
| Skills | 45% | Required / preferred JD skills vs. the CV's normalized skills (related skills count partially) |
| Semantic | 25% | Mean cosine of the 3 CV chunks closest to the JD |
| Experience | 20% | Years vs. the requirement (capped at 100%) combined with how many required skills appear in projects / jobs |
| Education | 10% | Degree level vs. the requirement |

Weights can be changed per role (they must add up to 100). Every result is stored with a `formula-version`, so changing the formula never mixes old and new results.

## Measured results

| Metric | Result |
| --- | --- |
| AI skill extraction (30 bilingual CVs with an answer key) | F1 **0.972** (precision 0.946, recall 1.000) |
| Education level recognized correctly | **30 / 30** |
| Scoring formula | about **78 µs** per CV–JD pair |
| First match / repeated match (cached) | **7.1 s** / **88 ms** |
| Automated backend tests | **391 tests**, including MySQL 8.4 + Redis integration tests via Testcontainers |

Measured on a dev machine with the free Gemini tier; the evaluation set is 30 synthetic CVs with an answer key, so it is cleaner than real-world CVs.

## Tech stack

| Part | Technologies |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Spring Security (JWT), Spring Data JPA, Flyway, Spring AI, Apache Tika |
| Frontend | React 19, TypeScript 6, Vite 8, Tailwind CSS v4, TanStack Query, Zustand, react-hook-form + zod, Recharts |
| Data | MySQL 8.4, Redis Stack (cache, rate limiting, RediSearch vector store) |
| AI | Google Gemini (`gemini-3.5-flash`, `gemini-embedding-001`) through Spring AI |
| Testing | JUnit 5, Mockito, Testcontainers, H2; `tsc` + oxlint for the frontend |

## Getting started

**Requirements**: Java 21, Node 22, Docker (for Redis), MySQL 8.4 (installed locally or in Docker), a Gemini API key.

1. Create the config file in the **repository root** (the backend only reads this one):
   ```bash
   cp .env.example .env
   ```
   Fill in at least `DB_*`, `JWT_SECRET` (a long random string) and `GEMINI_API_KEY` / `LLM_API_KEY`.
   - Do not leave `GEMINI_API_KEY=` empty: an empty value overrides `LLM_API_KEY`.
   - The database is created if missing (`createDatabaseIfNotExist=true`) and Flyway runs the migrations automatically.
2. Start Redis:
   ```bash
   docker compose up -d
   ```
   To run MySQL in Docker as well, uncomment the `mysql` block in `docker-compose.yml`.
3. Run the backend (API on `http://localhost:8080`, Swagger UI at `/docs`):
   ```bash
   cd backend
   ./mvnw spring-boot:run                                         # Windows: mvnw.cmd spring-boot:run
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=demo         # with demo data (no Gemini calls)
   ```
4. Run the frontend (`http://localhost:5173`, proxies `/api` to the backend):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

**Demo accounts** (profile `demo`, password `Demo@123456`): `demo.candidate@screenly.dev`, `demo.recruiter@screenly.dev`. An ADMIN account is created at startup when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set.

### Optional

- *Email (password reset, emails to candidates)*: in Gmail turn on 2-Step Verification, create an App Password, and set `MAIL_USERNAME` and `MAIL_PASSWORD` (the 16 characters without spaces). If left empty, email features hide themselves.
- *Google sign-in*: in Google Cloud Console create an OAuth Client ID (Web), add `http://localhost:5173` to *Authorized JavaScript origins*, and set `GOOGLE_CLIENT_ID`. No client secret is needed.
- The free Gemini tier allows about 20 requests per day per model; the demo data already contains AI results, so exploring the demo uses none.

## Testing

```bash
cd backend && ./mvnw test        # unit + integration tests (integration tests skip themselves when Docker is not running)
cd frontend && npm run build && npm run lint
```

## Project structure

```text
backend/    Spring Boot (src/main/java/com/screenly/<feature>, db/migration, db/seed/demo)
frontend/   React SPA (pages, components, ui, services, locales)
docs/       demo screenshots and diagrams (images/, diagrams/)
```

## In short

Reading hundreds of CVs by hand is slow, and letting an AI score them is hard to trust and hard to explain. Screenly splits the work clearly:

- **AI reads**: it turns CVs and JDs into structured data, with evidence quoted from the CV.
- **A formula scores**: the same CV and JD always get the same score, and the score shows where every point comes from.
- **People decide**: recruiters look at the ranking, compare candidates, and choose who moves on.

---

<p align="center">
  <b>Screenly</b> · a personal project, from idea and design to code<br/>
  Designed and built by <a href="https://github.com/pdlong4002">pdlong4002</a> · © 2026 · All rights reserved
</p>
