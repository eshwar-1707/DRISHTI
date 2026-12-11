# Drishti · Early Wellbeing Radar

**See it early. Act early.**

Drishti is a consent-first student wellbeing prototype built with React, Vite, Tailwind CSS, and Recharts. It compares each student strictly against her own prior 4-week baseline across five consented layers (`academic`, `engagement`, `financial`, `wellbeing`, `social`)—never against peers.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run scoring engine assertions (`scripts/test-scoring.js`) |
| `npm run generate-data` | Regenerate synthetic 200-student & 5-mentor dataset |

## Role-Based Dashboards & Demo Credentials

After signing in at `/login`, each role sees an isolated workspace:

| Role | ID / Email | Password | Home Route | Accessible Views |
| :--- | :--- | :--- | :--- | :--- |
| **Student** | `DEMO-017` / `priya@drishti.edu` *(or `DEMO-001`–`DEMO-200`)* | `student123` | `/student/my-week` | My Week, Check-in (WHO-5 + sleep/support), Consent controls, Crisis help |
| **Mentor** | `M01` / `lakshmi.rao@drishti.edu` *(or `M01`–`M05`)* | `mentor123` | `/mentor` | Assigned mentees dashboard, Student detail, 12-week Timeline, Action Panel, Leadership |
| **Counsellor** | `COUNSELLOR-01` / `counsellor@drishti.edu` | `counsellor123` | `/counsellor` | Priority triage queue, Action Panel, Leadership |

*(The `/login` page includes one-click **Fill** buttons for each demo role.)*

## Key Architecture

- **`src/auth/auth.js` & `src/components/AuthContext.jsx`** — Client-side demo authentication and `localStorage` session persistence.
- **`src/components/WeekContext.jsx`** — Shared prototype state for the active week (`1–12`), live student check-ins, consent toggles, crisis events, student messages/support requests, and mentor/counsellor outcomes.
- **`src/engine/`** — `signals.js` (pure signal scoring), `scoring.js` (5-layer self-baseline scoring, mentor alert caps, privacy-gated cohort stats), `routing.js` (support department suggestions), and `liveState.js` (merges live browser check-ins/consent/crisis updates into scoring).
- **`src/data/`** — Simulated dataset of 200 synthetic students (`students.json`) and 5 faculty mentors (`mentors.json`).

> **Note:** Prototype using simulated data only—no real student information is stored or transmitted.
