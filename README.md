# VIRK — Smart Roster Management System

A deterministic, explainable, monochrome roster scheduling and conflict-detection web application for multi-brand customer-experience operations teams. Includes a full-screen video intro with sound, an interactive monochrome landing page, and the live VIRK workspace.

## Setup & Local Development

```bash
npm install
npm test        # Run pure TypeScript scheduling engine unit tests (Vitest)
npm run dev     # Start local Vite dev server on http://localhost:5173
npm run build   # Typecheck and produce static production bundle in dist/
```

Copy `.env.example` to `.env` if you want to customize default environment metadata (no backend or API keys are required; all state persists locally in `localStorage` with a one-click **Reset to sample data** button).

## Static Deployment (Vercel / Netlify)

1. Push the repository to GitHub.
2. **Vercel**: Import the repo, framework preset **Vite**, build command `npm run build`, output directory `dist` (`vercel.json` is preconfigured).
3. **Netlify**: Import the repo, build command `npm run build`, publish directory `dist`.

## Assumptions

- **1 weekly off per 7-day window**: Each active employee is targeted for 1 weekly off (`O`) per contiguous 7-day window (trailing month-end partial windows `< 5` days only receive an off if needed to prevent exceeding 6 consecutive working days).
- **Max 6 consecutive working days**: Any stretch of `> 6` consecutive `W` days is flagged as a hard `ERROR` (`MAX_CONSECUTIVE_DAYS`).
- **One day = one shift**: Each cell `(employeeId, date)` holds one status (`W | O | L | C | H`), while employees may support multiple assigned processes simultaneously (capped at `3` operating processes/day before `OVER_ASSIGNED` fires).
- **Seed dataset (March 2026)**: 34 active employees across 5 pods (with pod leads + 4 floaters), 20 D2C brands (16 single-resource, 4 multi-employee with `minStaff = 2` processes), all 3 operating calendar types, 3 Indian public holidays (`Holi`, `Id-ul-Fitr`, `Ram Navami`), 6 approved leaves, 2 comp-offs, 2 pending leaves, and weekly-off preferences.

## Architecture

- `/src/engine` — Pure TypeScript scheduling engine (`zero` UI imports), unit-tested with Vitest:
  - `calendar.ts`: Operating calendar checks (`ALL_365`, `ALL_EXCEPT_HOLIDAYS`, `OFF_SUNDAY_AND_HOLIDAYS`) strictly separated from employee shifts.
  - `generate.ts`: Deterministic seeded off-day placement (hardest-to-cover first) + human-readable `decisionLog`.
  - `validate.ts`: Full & incremental revalidation (`revalidateIncremental`), separating hard `ERROR`s from soft `WARNING`s and attaching actionable `SuggestedResolution`s.
  - `backups.ts`: Ranked backup recommender (`Same Brand > Same Pod > Floater > Other Pod`) excluding gap-creating or >6-day-streak candidates.
- `/src/store` — Zustand store (`rosterStore.ts`) with `localStorage` persistence and 30-step Undo/Redo history.
- `/src/components` — Monochrome **VIRK** UI (`IntroSplash`, `LandingPage`, `Sidebar`, `Toolbar`, `CommandPalette`, `RosterGrid`, 5 views, `IssuesPanel`, `HowItWorksPanel`, `DataManagerSheet`, `PublishSheet`, `SimulateLeaveModal`).

---

## Approach Note

The core principle behind VIRK is **never hiding an impossible constraint behind a green checkmark**. In multi-brand CX operations, ~80% of brands rely on a single specialist whose absence immediately creates a customer-facing gap, while the remaining ~20% share capacity across 2–3 specialists. Rather than running an opaque black-box solver that silently drops constraints or breaks coverage to satisfy off-day preferences, the engine separates each process's **Operating Calendar** (when the brand must be staffed) from each employee's **Schedule** (when they work or rest), places weekly offs deterministically hardest-to-cover first, records a plain-English reason for every override, and surfaces any remaining gaps as explicit `ERROR`s with ranked, non-gap-creating backup fixes.

---

## Tell Us How You Think

### 1. Data Modelling
I separated **Process Operating Calendars** (`Process.calendarType`, `minStaffDefault`, `minStaffOverrides`) from **Employee Schedules** (`Roster.cells` keyed by `employeeId::date`) and **Planned Absences** (`Absence` with `approved | pending` status). Keeping them decoupled prevents conflating "a brand does not operate on Sunday" with "the employee has a weekly off," and allows a single employee to support multiple processes with different holiday rules cleanly via many-to-many `Assignment` records.

### 2. How Roster Generation and Constraint Checking Work
`generateRoster()` is deterministic (Mulberry32 seeded PRNG): it marks active staff as `W`, applies `H` only when *all* assigned processes are closed on that public holiday, locks approved `L` and `C` absences, sorts employees hardest-to-cover first (single-resource owners and `ALL_365` staff before multi-staff and floaters), and evaluates each 7-day window for a coverage-safe `O` day keeping consecutive work `<= 6`. `validateRoster()` is an independent pure verifier that recomputes per-process coverage on every operating day and separates hard `ERROR`s (`ZERO_COVERAGE`, `BELOW_MINIMUM`, `MAX_CONSECUTIVE_DAYS`, `OVER_ASSIGNED`, `INACTIVE_SCHEDULED`) from soft `WARNING`s (`PREFERENCE_VIOLATED`, `UNFAIR_OFF_DISTRIBUTION`, `PENDING_LEAVE_CRITICAL`).

### 3. Single-Resource vs Multi-Employee Brands
Single-resource brands have zero slack on operating days (`minStaff === assignedStaff === 1`), so their employees can only take weekly offs on non-operating days (`OFF_SUNDAY_AND_HOLIDAYS`) unless a floater/backup covers them. Multi-employee brands (e.g., 3 specialists for `minStaff = 2`) have 1 unit of daily slack, allowing staggered weekly offs and planned leaves while maintaining `2/2` coverage—which the Brand Coverage Tape visualizes directly.

### 4. Sole-Resource Employee Unavailable on a Required Day
Approved leaves (`L`) and comp-offs (`C`) are fixed constraints, never silently overwritten. When a sole-resource owner is unavailable on an operating day, `validateRoster()` emits a `ZERO_COVERAGE` error, highlights the cell as an inverted white `!` glyph and the Brand Tape bar as `0/1`, and invokes `recommendBackups()` to rank free/surplus staff (`Same Brand > Same Pod > Floater > Other Pod`) who can step in without creating a secondary gap or exceeding 6 consecutive working days.

### 5. Conflicting Requirements / Insufficient Staffing
If a sole-resource employee supports an `ALL_365` process with no assigned backup, no coverage-safe weekly off exists in a 7-day window. Instead of silently leaving the brand uncovered or silently forcing 31 straight working days, the engine preserves coverage, logs a `CONFLICT` decision explaining *why* no off could be placed, and flags `MAX_CONSECUTIVE_DAYS` + `UNFAIR_OFF_DISTRIBUTION` with a suggested floater relief action.

### 6. Automated vs Human-Controlled (and Why)
Weekly off placement, holiday filtering, constraint checking, and backup ranking are **automated** because checking 34 × 31 × 25 combinations mentally is error-prone. Final **leave approvals, backup assignment, exception overrides, and publishing** remain **human-controlled** because only an ops manager knows client SLA nuances, employee fatigue context, and temporary cross-training readiness.

### 7. What Changes If Team and Brands Double (65+ Staff, 40+ Brands)
1. **Engine**: Incremental per-pod/per-process dirty-set validation instead of recomputing all processes on every keystroke, plus optional Web Worker offloading for month generation.
2. **Grid UI**: Row virtualization (e.g. `@tanstack/react-virtual`) in `CompanyView` and `BrandView` so DOM node count stays flat at ~25 visible rows while maintaining 60fps scroll.
3. **Persistence & Collaboration**: Replace `localStorage` with Postgres/Supabase + optimistic locking (`roster.version`), pod-lead sign-off audit logs, and Slack/webhook notifications for gaps.

### 8. What to Improve With One More Week
1. **Cross-month boundary lookback**: Read the last 6 days of the previous month so consecutive-day streaks and off-spacing remain seamless across month boundaries (e.g. Feb 26–Mar 03).
2. **Shift/skill matrix & soft fairness scoring**: Track process-training certifications per employee and balance weekend/holiday work equity across quarters.
3. **Automated swap solver**: Suggest 2-step off-day swaps (`Employee A <-> Floater B`) when no single-move backup exists.
