# CrisisSense

An AI-assisted **Emergency Triage Command Center** MVP for intelligent patient prioritisation, hospital bed/resource coordination, and real-time emergency alert operations.

> **Safety & Simulation Notice:** **Simulated Triage Data — Not for Clinical Use.** CrisisSense uses synthetic (`SIM-XXXX`) non-PII patient data exclusively. Triage scoring and AI Copilot outputs are illustrative, non-validated advisory decision support only and require continuous human clinician supervision.

---

## 1. Vertical & Problem Statement

- **Vertical:** Healthcare / Emergency Department (ED) Triage & Hospital Operations Command.
- **Problem:** During emergency department surges, triage nurses and charge physicians must simultaneously track deteriorating vital signs, re-rank waiting queues, locate scarce ICU/trauma bays, and summarize incoming arrivals.
- **Goal:** Provide a lightweight, responsive command center with deterministic safety baselines, clinician-authorised overrides, real-time synchronization, and an optional advisory AI Copilot that never hides or downgrades critical warnings.

---

## 2. Approach & Technical Architecture

- **Frontend (`client/`):** React 19, TypeScript, Vite 6 (using `@rollup/wasm-node` for Windows Application Control compatibility), pure-JS Tailwind CSS v3, and `lucide-react`.
- **Backend (`server/`):** Node.js 24, Express 5, TypeScript, Zod request validation, Node's built-in `node:sqlite` (`DatabaseSync` with parameterised SQL queries), and native Server-Sent Events (`/api/events`).
- **AI Copilot (`server/src/services/aiCopilot.ts`):** Uses Node's native `fetch` exclusively on the backend (API keys never reach the browser) with strict 4s timeout, Zod JSON schema validation, and an always-on deterministic rule-based fallback.
- **Repository Footprint:** Zero native `.node` build binaries and minimal dependencies; source + lockfile footprint stays well below the 10 MB hackathon limit.

---

## 3. Triage & Copilot Logic

1. **Deterministic Rule Baseline (`server/src/services/triageEngine.ts`):**
   - Evaluates vital-sign thresholds (`SpO2 < 90%`, `BP Systolic < 90`, `HR >= 130` or `<= 45`, `RR >= 28`, elevated temperature), arrival mode (`Air Ambulance`, `Ambulance`), and red-flag complaint keywords to assign an illustrative ESI tier (`1`–`5`) and priority index (`0`–`100`).
   - Automatically triggers critical/high emergency alerts when severe thresholds are breached.
2. **AI Triage Copilot (`POST /api/patients/:id/copilot`):**
   - **LLM-Assisted Mode (when `AI_PROVIDER` + `AI_API_KEY` are set):** Produces a concise handoff summary, potential red flags to screen, non-diagnostic advisory recommendations, and a prioritisation explanation.
   - **Critical Safety Floor:** If an LLM suggests a *less urgent* ESI tier than the rule-based baseline, CrisisSense clamps the advisory ESI back to the stricter baseline (`safetyFloorPreserved: true`) so critical warnings are never silently downgraded.
   - **Deterministic Fallback Mode:** When no API key is set or a provider call fails/times out, deterministic clinical-rule guidance is returned immediately without breaking the workflow.

---

## 4. Working & User Workflows

- **Hospital Command Dashboard:** Live KPI cards, interactive ESI 1–5 acuity breakdown filter, prioritised queue preview, resource capacity meters, and operational activity log.
- **Patient Registration & Intake:** Register synthetic cases with age, sex, arrival mode, chief complaint, symptom quick-tags, and vitals (or load 1-click synthetic presets).
- **Triage Queue & Patient Detail Drawer:** Search/filter/sort active cases, open the detail drawer, generate advisory AI Copilot guidance, assign open ED/ICU/Trauma resources atomically, or record a clinician-authorised ESI/status override (mandatory `overrideReason`).
- **Hospital Resource Management:** Adjust unit availability (`-1` / `+1`) and assign pending-bed cases directly.
- **Emergency Alerts & Real-Time Sync:** Acknowledge alerts, issue manual command alerts, and sync all open tabs immediately via `/api/events` (SSE).
- **Demo Hardening Controls:** Use **Simulate Surge** (`POST /api/demo/surge`) to inject 3 synthetic surge arrivals + surge alert, or **Reset Simulation** (`POST /api/demo/reset`) to restore the clean seeded baseline.

---

## 5. Assumptions & Safety Boundaries

- **Synthetic Data Only:** All seeded and submitted records represent simulated scenarios (`SIM-XXXX` MRNs); no real patient data or PHI should ever be entered.
- **Non-Validated Prototype:** Triage rules and Copilot summaries are illustrative hackathon demonstrations, not cleared medical devices or clinical standards.
- **Human-in-the-Loop:** No autonomous diagnoses or prescriptions are generated; clinicians retain final authority over acuity overrides, resource allocation, and alert acknowledgements.

---

## 6. Local Setup & Deployment Notes (Windows & POSIX)

1. Copy `.env.example` to `.env` if you want to customize ports or configure an optional backend AI key:
   - `PORT=4000`
   - `CLIENT_ORIGIN=http://localhost:5173`
   - `DB_PATH=./server/data/crisissense.sqlite`
   - `AI_PROVIDER=none` (`none` | `gemini` | `openai`)
   - `AI_API_KEY=` (kept strictly server-side; leave empty for deterministic fallback mode)
   - `AI_MODEL=` (optional override, e.g. `gemini-2.0-flash` or `gpt-4o-mini`)
2. Install dependencies from the repository root:
   ```bash
   npm install
   ```
3. Run development servers (API on `:4000`, Vite UI on `:5173` with `/api` proxy):
   ```bash
   npm run dev
   ```
4. Verify TypeScript, production builds, and `node:test` suites:
   ```bash
   npm run typecheck
   npm run build
   npm test
   ```
5. Production build output:
   - Server compiles to `server/dist/` (`npm run start --workspace=server`).
   - Client bundles to `client/dist/` (serve statically or behind a reverse proxy forwarding `/api/*` to the Node API).
