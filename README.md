# CrisisSense

AI-assisted Emergency Triage Command Center for intelligent patient prioritisation and emergency management (Hackathon MVP).

> **Safety & Simulation Notice:** CrisisSense uses **synthetic patient data exclusively**. Triage scoring and AI recommendations are advisory decision-support tools only, are **not clinically validated**, and require continuous human clinician supervision.

## Stack

- **Frontend (`client/`):** React, TypeScript, Vite, Tailwind CSS, Lucide icons
- **Backend (`server/`):** Node.js, Express, TypeScript, Zod, `node:sqlite`

## Local Setup (Windows & POSIX)

1. Copy `.env.example` to `.env` (optional; safe defaults are built in).
2. Install dependencies from the repository root:
   ```bash
   npm install
   ```
3. Run development servers (API on `:4000`, Vite UI on `:5173`):
   ```bash
   npm run dev
   ```
4. Verify types, builds, and tests:
   ```bash
   npm run typecheck
   npm run build
   npm test
   ```
