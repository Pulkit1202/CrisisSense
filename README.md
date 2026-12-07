# CrisisSense

An AI-assisted **Emergency Triage Command Center** MVP for acuity-prioritised patient intake, hospital bed/resource coordination, and real-time emergency alert operations.

> **Safety & Simulation Notice:** **Simulated Triage Data — Not for Clinical Use.** CrisisSense uses synthetic (`SIM-XXXX`) non-PII patient data exclusively. Triage scoring and AI Copilot outputs are illustrative, non-validated advisory decision support only and require continuous human clinician supervision.

---

## 1. Vertical & Problem

- **Vertical:** Healthcare / Emergency Department (ED) Triage & Hospital Operations Command.
- **Problem:** During ED surges, charge clinicians and triage nurses must simultaneously spot deteriorating vital signs, re-rank waiting queues, track scarce ICU/trauma bays, and summarize incoming arrivals without drowning in visual clutter.
- **Solution:** CrisisSense delivers a calm, high-clarity clinical command view backed by deterministic safety baselines, mandatory-reason clinician overrides, live Server-Sent Events (SSE) synchronization, and an advisory AI Triage Copilot that never hides or downgrades critical warnings.

---

## 2. Architecture & Tech Stack

- **Frontend (`client/`):** React 19, TypeScript, Vite 6 (with `@rollup/wasm-node` for Windows compatibility), Tailwind CSS v3, and `lucide-react`.
  - Designed on a warm light clinical canvas (`#F7F6F2`) with crisp white surfaces (`#FFFFFF`), `Plus Jakarta Sans` UI headings, `Inter` body text, and `JetBrains Mono` tabular vitals/IDs.
- **Backend (`server/`):** Node.js, Express 5, TypeScript, Zod request validation, built-in `node:sqlite` (`DatabaseSync` with parameterised SQL queries), and native Server-Sent Events (`/api/events`).
- **AI Copilot (`server/src/services/aiCopilot.ts`):** Uses Node's native `fetch` exclusively server-side (API keys never reach the browser) with a strict timeout, Zod JSON schema validation, and an always-on deterministic rule-based fallback.
- **Footprint:** Zero native `.node` binary dependencies; tracked repository footprint stays comfortably under 10 MB.

---

## 3. Illustrative Triage & Advisory AI Logic

1. **Deterministic Rule Baseline (`server/src/services/triageEngine.ts`):**
   - Evaluates vital-sign thresholds (`SpO2 < 90%`, `BP Systolic < 90`, `HR >= 130` or `<= 45`, `RR >= 28`, elevated temperature), arrival mode (`Air Ambulance`, `Ambulance`), and red-flag complaint keywords to assign an illustrative ESI tier (`1`–`5`) and priority score (`0`–`100`).
   - Automatically triggers critical/high emergency alerts when severe thresholds are breached.
2. **Advisory AI Triage Copilot (`POST /api/patients/:id/copilot`):**
   - **LLM-Assisted Mode (when `AI_PROVIDER` + `AI_API_KEY` are set):** Produces a concise non-diagnostic handoff summary, red flags to screen, advisory recommendations, and a prioritisation explanation.
   - **Safety-Floor Guardrail:** If an LLM suggests a *less urgent* ESI tier than the deterministic rule baseline, CrisisSense clamps the advisory ESI back to the stricter baseline (`safetyFloorPreserved: true`) so critical acuity warnings are never silently downgraded.
   - **Deterministic Fallback Mode:** When `AI_PROVIDER=none` (default), no API key is configured, or an external call fails/times out, deterministic clinical-rule guidance is returned immediately without disrupting workflows.

---

## 4. Core Workflows

- **Unified Command View:** Displays the top simulation notice, `BrandLogo` + live SSE sync indicator, 4 key metrics (`Total Patients`, `Critical Cases`, `Waiting`, `Available Beds`), a conditional unacknowledged alert bar, the **Prioritised Triage Queue** (default sorted by Acuity Priority `ESI 1 → 5`, then score and wait time, with `Wait Time` and `Lowest SpO2` sort options, ESI 1–5 filter pills, search, status pill, and core vitals `HR` / `BP` / `SpO2`), **Hospital Resources**, and **Alerts & Activity**.
- **Patient Detail Drawer (`Escape` to close):**
  1. **Patient Header, Full Vitals & Illustrative Priority Rationale** (`HR`, `BP`, `SpO2`, `RR`, `TEMP`, Priority `INDEX`).
  2. **Advisory AI Triage Copilot** (non-diagnostic summary, red flags, advisory steps, and safety-floor guardrail status).
  3. **Bay / Resource Assignment** (atomic capacity decrement and bay labeling).
  4. **Human-Authorised Priority Override** (ESI tier, care status, authorising clinician, and mandatory logged `overrideReason`).
- **Patient Intake Modal (`Escape` to close):** Register synthetic patients with demographics, arrival mode, chief complaint, symptom quick-tags, vitals, or 1-click synthetic presets.
- **Surge & Reset Controls:** Click **Simulate Surge** (`POST /api/demo/surge`) to inject 3 synthetic surge arrivals and an alert, or **Reset** (`POST /api/demo/reset`) to restore the seeded baseline.

---

## 5. Assumptions & Safety Boundaries

- **Synthetic Data Only:** All seeded and submitted records represent simulated scenarios (`SIM-XXXX` MRNs); no real patient data or PHI should ever be entered.
- **Non-Validated Prototype:** Triage rules and Copilot outputs are illustrative hackathon demonstrations, not cleared medical devices or clinical standards.
- **Human-in-the-Loop:** No autonomous diagnoses or prescriptions are generated; clinicians retain final authority over acuity overrides, bay assignments, and alert acknowledgements.

---

## 6. Local & Deployment Setup

1. Optionally copy `.env.example` to `.env` to customize ports or configure a server-side AI provider:
   - `PORT=4000`
   - `CLIENT_ORIGIN=http://localhost:5173`
   - `DB_PATH=./server/data/crisissense.sqlite`
   - `AI_PROVIDER=none` (`none` | `gemini` | `openai`)
   - `AI_API_KEY=` (server-side only; leave empty for deterministic fallback)
   - `AI_MODEL=` (optional override, e.g. `gemini-2.0-flash` or `gpt-4o-mini`)
2. Install dependencies from the repository root:
   ```bash
   npm install
   ```
3. Start development servers (Express API on `:4000`, Vite UI on `:5173` with `/api` proxy):
   ```bash
   npm run dev
   ```
4. Run TypeScript checks, production builds, and tests:
   ```bash
   npm run typecheck
   npm run build
   npm test
   ```
5. Production deployment:
   - Build outputs to `server/dist/` (`npm run start --workspace=server`) and `client/dist/` (serve statically or behind a reverse proxy forwarding `/api/*` to the Node API).
