# COVRD — Smart Roster Management System

A deterministic, explainable roster scheduling and conflict-detection web application for multi-brand customer experience operations teams.

- Live URL: https://datastraw-ten.vercel.app
- Demo Video: DEMO_VIDEO_LINK_HERE
- GitHub Repository: https://github.com/virajthukrul0404-stack/Datastraw-Project

---

## Features

### Roster Generation
- Selectable month (`2026-02` to `2026-05`, defaulting to `2026-03`) with one-click deterministic draft generation (`generateRoster`, default seed `42`).
- Separates process operating calendars (`ALL_365`, `ALL_EXCEPT_HOLIDAYS`, `OFF_SUNDAY_AND_HOLIDAYS`) from employee daily statuses (`W`, `O`, `L`, `C`, `H`).
- Applies public holidays (`H`) only when every process an employee supports is closed that day, and locks approved leaves (`L`) and comp-offs (`C`) before placing weekly offs.
- Places weekly offs (`O`) in 7-day windows, sorting hardest-to-cover employees first and logging plain-English explanations in `decisionLog`.

### Validation and Conflicts
- Runs full validation (`validateRoster`) on generation/data edits and edit-time delta tracking (`revalidateIncremental`) on cell changes, showing resolved/created issue counts in the toolbar impact bar.
- Separates hard `ERROR`s from soft `WARNING`s and highlights affected cells directly on the grid (inverted `!` for errors, below-minimum highlight, dashed warning border).
- `Issues & Diagnostics` drawer (`IssuesPanel`) with All / Errors / Warnings filters, **Jump to cell**, **Why?** log lookup, and one-click `SuggestedResolution` buttons (`ASSIGN_BACKUP`, `CONVERT_TO_WORK`, `MOVE_OFF`, `CLEAR_PENDING_LEAVE`).
- Publishing workflow (`PublishSheet`) supporting `draft`, `pod_approved`, and `published` states; normal publishing is blocked while `errorCount > 0` unless an explicit override checkbox is checked.

### Views
- **Company**: Full monthly grid grouped by pod with Pod Leads, Floaters, and With Issues filters.
- **Pod**: Single-pod roster grid showing the pod lead and active pod members.
- **Brand**: Daily coverage tape (`actual/required` bar per operating day) for every process under each brand, with Single-Resource, Multi-Employee, and With Gaps filters.
- **Process**: Per-process operating calendar cards with calendar-type filters, operating day count, gap day count, and assigned staff links.
- **Employee**: Individual monthly calendar view with status counts, max working streak, click-to-cycle status cards, and the employee's `decisionLog`.
- Supporting workspace UI: startup video intro (`IntroSplash`) and interactive landing page (`LandingPage`) at `/`, workspace at `/app`, dark/light theme toggle, command palette (`Ctrl/Cmd+K`), and `How It Works` guide (`?`).

### Editing
- Keyboard grid navigation (arrow keys) and single-key status entry (`W`, `O`, `L`, `C`, `H`).
- Click-and-drag or `Shift+Click` multi-cell selection with a bulk status bar.
- Right-click context menu for status changes and cell-level **Why this status?** popovers, plus hover inspection cards showing assigned process coverage.
- 30-step Undo/Redo history (`Ctrl/Cmd+Z` and `Shift+Ctrl/Cmd+Z`) covering cell edits, backup applications, and generation runs.

### Handling Changes
- **Simulate leave** modal (`SimulateLeaveModal`) with three modes: `(a) Sole-resource brand` (Kora), `(b) 3-employee brand` (Nyra Cosmetics Customer Support), and `Custom` (any active employee and date).
- Previews `COVERAGE GAP` vs `COVERED` via `revalidateIncremental`, ranks up to 4 non-gap-creating backup candidates via `recommendBackups`, and lets you either apply the leave alone or apply the leave and assign a backup in one click.
- Any edit to employees, pods, processes, assignments, holidays, or absences in `DataManagerSheet` immediately re-validates the active roster.

### Data Management
- `Roster Data & Rules` modal (`DataManagerSheet`) with six tabs: Employees (add, toggle active/inactive, delete), Pods (add, reassign pod lead), Brands & Processes (add brand, add/edit/delete process, change calendar type and `minStaffDefault`), Assignments (toggle employee-to-process pairs), Holidays (add/delete public holidays), and Leaves & Comp-Offs (add `LEAVE` or `COMP_OFF`, toggle `approved`/`pending`, delete).
- One-click CSV export (`covrd-roster-<month>.csv`) and **Reset to sample data** button.
- Automatic `localStorage` persistence under key `covrd:roster-v1` (with migration from legacy keys `virk-roster-v1` and `graphite-roster-v1`).

---

## Tech Stack

Verified from `package.json`:
- **Framework**: React `^19.0.0`, React DOM `^19.0.0`, TypeScript `^5.7.2`
- **Build tool**: Vite `^6.0.5` (`@vitejs/plugin-react` `^4.3.4`)
- **State management**: Zustand `^5.0.2` (`persist` middleware for `localStorage`)
- **UI & Animation**: `motion` `^12.0.0`, `lucide-react` `^0.468.0`, CSS Modules + CSS custom properties
- **Testing**: Vitest `^2.1.8` (Node test environment)
- **Deployment**: Static SPA hosted on Vercel (`vercel.json` rewrites `/(.*) -> /index.html`)

---

## Setup and Run Instructions

There is **no backend**, no database server, and **no `.env` file is required** to run or build COVRD locally. Everything runs in the browser and persists in `localStorage`.

An `.env.example` file exists in the repository (`VITE_APP_NAME=` and `VITE_DEFAULT_MONTH=2026-03`), though `src/` currently does not read `import.meta.env` (the default month `'2026-03'` is set directly in `src/data/sampleData.ts`). You can skip creating `.env` completely.

```bash
# 1. Install dependencies
npm install

# 2. Start the Vite development server (http://localhost:5173)
npm run dev

# 3. Run unit tests for the scheduling engine
npm test

# 4. Type-check and build the production bundle into dist/
npm run build
```

Optional scripts from `package.json`:
- `npm run test:watch` — run Vitest in watch mode
- `npm run preview` — preview the built `dist/` bundle locally

---

## Sample Data

All seed data lives in `src/data/sampleData.ts` for March 2026 (`2026-03`).

| Entity / Breakdown | Count | Details |
|---|---:|---|
| Pods | 5 | Pod Alpha, Pod Beta, Pod Gamma, Pod Delta, Pod Epsilon (1 Lead each) |
| Employees | 34 | 5 Leads (`LEAD`), 25 Specialists (`SPECIALIST`), 4 Floaters (`FLOATER`); all 34 active |
| Brands | 20 | Fictional D2C brands |
| Processes | 25 | 13 `OFF_SUNDAY_AND_HOLIDAYS`, 8 `ALL_EXCEPT_HOLIDAYS`, 4 `ALL_365`; 22 with `minStaffDefault = 1`, 3 with `minStaffDefault = 2` |
| Assignments | 36 | Employee-to-process links (all 34 employees have at least 1 assignment; 2 employees have 2 processes each) |
| Public Holidays | 3 | `2026-03-04` Holi, `2026-03-20` Id-ul-Fitr, `2026-03-26` Ram Navami |
| Absences | 10 | 6 approved `LEAVE`, 2 approved `COMP_OFF`, 2 pending `LEAVE` |

### Single-Employee vs Multi-Employee Brand Split
The assignment asks for roughly **80% single-employee brands** and **20% multi-employee brands**.

- In `SAMPLE_BRANDS` and `SAMPLE_PROCESSES`, 16 of 20 brands (80.0%) are structured around a single primary specialist/process-owner (such as Kora, where Diya Nair covers both Customer Support and NDR), and 4 of 20 brands (20.0%) are multi-process, multi-employee accounts (`Nyra Cosmetics`, `Kinetik Gear`, `Aurum Tea`, `Drift Audio`).
- However, `SAMPLE_ASSIGNMENTS` also pre-assigns the 4 floaters so they appear in realistic day-to-day coverage (one each on `Nyra · Abandoned Cart`, `Aurum · Customer Support`, `Veda Botanicals · Customer Support`, and `Solis Eyewear · Customer Support`). Counting every unique employee assigned to a brand in `SAMPLE_ASSIGNMENTS` gives **14 / 20 (70.0%) single-employee brands** and **6 / 20 (30.0%) multi-employee brands** (2 brands with 2 staff via floater pairing, 2 with 3 staff, and 2 with 5 staff).

---

## Assumptions

| Area | Assumption in Code | Configurability |
|---|---|---|
| Shift model | One daily status per `(employeeId, date)` cell (`W`, `O`, `L`, `C`, `H`); no hourly or split shifts (`src/engine/types.ts`). | Hard-coded |
| Default status | Active employees start every day as `W`; inactive employees default to `O` (`src/engine/generate.ts`). | Hard-coded (`active` flag is Configurable) |
| Weekly-off rule | Target 1 `O` per contiguous 7-day chunk starting from day 1 (`chunkIntoSevenDayWindows`). Trailing partial windows (`< 5` days) get an `O` only if the month-end work streak exceeds 6 (`src/engine/generate.ts`). | Hard-coded |
| Consecutive-day cap | `MAX_CONSECUTIVE_WORK_DAYS = 6` within the active month (`src/engine/validate.ts`). | Hard-coded |
| Daily process cap | `MAX_OPERATING_PROCESSES_PER_DAY = 3` operating processes per employee (`src/engine/validate.ts`). | Hard-coded |
| Operating calendars | 3 calendar types: `ALL_365`, `ALL_EXCEPT_HOLIDAYS`, `OFF_SUNDAY_AND_HOLIDAYS`, where Sunday is UTC day `0` (`src/engine/calendar.ts`). | Selection per process is Configurable; the 3 types are Hard-coded |
| Public holidays | Seeded with 3 March 2026 Indian holidays; `H` is assigned only when *all* processes an employee supports are closed (`src/engine/generate.ts`). | Holiday list is Configurable; all-closed rule is Hard-coded |
| Comp-offs & leaves | Approved `LEAVE` (`L`) and approved `COMP_OFF` (`C`) are locked first and never overwritten; `pending` leaves do not block generation and only emit warnings if on a critical day (`src/engine/generate.ts`, `src/engine/validate.ts`). | Absence entries & approval status are Configurable; locking behavior is Hard-coded |
| Preferences | `preferredWeeklyOffDays` (`0`–`6`) add a soft `+100` score during off placement and are overridden whenever minimum staffing would drop (`src/engine/generate.ts`). | Preferred day is Configurable (1 day in UI form; array in model); override priority is Hard-coded |
| Minimum staffing | Each process has `minStaffDefault` (UI range 1–10) and optional date-keyed `minStaffOverrides` (`src/engine/calendar.ts`). | `minStaffDefault` is Configurable; `minStaffOverrides` is Hard-coded / data-only (no UI input) |
| Month selection | Toolbar dropdown lists 4 months (`2026-02` to `2026-05`), defaulting to `2026-03` (`src/components/shell/Toolbar.tsx`). | Hard-coded |
| Backup ranking | Tiers: `SAME_BRAND` (100) > `SAME_POD` (75) > `FLOATER` (50) > `OTHER_POD` (25), plus `+5` if currently `H`/`O` and `+3` if floater; excludes fixed absences, `> 6` consecutive days, and gap-creating moves (`src/engine/backups.ts`). | Hard-coded |
| Undo/Redo history | Keeps up to 30 past snapshots in memory (`src/store/rosterStore.ts`). | Hard-coded |

---

## Scheduling Approach

### Generation Algorithm (`generateRoster` in `src/engine/generate.ts`)
1. **Initialize**: Set every cell for active employees to `W` (inactive to `O`).
2. **Apply holidays**: On each public holiday in `context.holidays`, mark an employee `H` only if none of their assigned processes operate on that holiday; otherwise keep them `W` and log why in `decisionLog`.
3. **Lock approved absences**: Apply `approved` `LEAVE` (`L`) and `COMP_OFF` (`C`) records for the target month.
4. **Sort hardest-to-cover first**: Score each active employee (`+1000` per tight process where `activeCount <= minStaffDefault`, `+500` for `ALL_365`, `+200` for `ALL_EXCEPT_HOLIDAYS`, `-150` for `FLOATER`, plus deterministic Mulberry32 PRNG tie-breaker) and sort descending so constrained owners get first choice of safe off days.
5. **Place weekly offs per 7-day window**: For each window, skip if an `O` is already present (or if it is a trailing `< 5`-day window with streak `<= 6`). Among remaining `W` days where removing the employee keeps every operating process at or above `minStaff`, score candidates by preferred weekday (`+100`), staying `<= 6` consecutive days (`+200`), and spacing 4–7 days from the previous off (`+40`, vs `-80` if `<= 2` days). Pick the highest-scoring day, log `OFF_PLACED` or `PREF_OVERRIDDEN`, or log `CONFLICT` if no safe off exists.
6. **Validate**: Run `validateRoster` and return the draft roster, issues, decision log, and `coveragePct`.

### Mandatory Constraints vs Preferences (`validateRoster` in `src/engine/validate.ts`)

| Severity | Code | Trigger & Message Summary |
|---|---|---|
| `ERROR` | `ZERO_COVERAGE` | Operating process has `0` working staff (`<brand> · <process> has zero coverage on <date> (<required> required).`). |
| `ERROR` | `BELOW_MINIMUM` | Operating process has `0 < actual < required` (`<brand> · <process> is below minimum on <date> (<actual>/<required> staffed).`). |
| `ERROR` | `MAX_CONSECUTIVE_DAYS` | Employee works `> 6` consecutive `W` days (`<name> is scheduled <streak> consecutive working days (...).`). |
| `ERROR` | `OVER_ASSIGNED` | Employee is `W` on a date with `> 3` operating processes (`<name> is assigned to <count> active operating processes on <date> (limit 3).`). |
| `ERROR` | `INACTIVE_SCHEDULED` | Inactive employee has a `W` cell (`Inactive employee <name> is scheduled as Working on <date>.`). |
| `WARNING` | `PREFERENCE_VIOLATED` | Off placed in a `>= 5`-day window does not match an available preferred weekday (`<name>'s off is on <actual> instead of preferred <days>.`). |
| `WARNING` | `UNFAIR_OFF_DISTRIBUTION` | Total `O` count `< floor(days / 7)` or two `O` days are within `<= 2` days (`<name> has only <count> weekly off(s)...` / `bunched within 2 days`). |
| `WARNING` | `PENDING_LEAVE_CRITICAL` | A `pending` leave falls on a day where removing that employee would drop a process below minimum (`<name> has a pending leave request on <date>, which is a critical coverage day.`). |

Note: `NO_VALID_OFF_DAY` is declared in `IssueCode` (`src/engine/types.ts`), though `validateRoster` currently flags the resulting stretch via `MAX_CONSECUTIVE_DAYS` and `UNFAIR_OFF_DISTRIBUTION` while `generateRoster` records a `CONFLICT` entry in `decisionLog`.

---

## Tell Us How You Think

### 1. How did you model employees, brands, processes, pods, and their relationships?
I modeled everything in `src/engine/types.ts` around a flat `EngineContext` rather than deeply nested objects. Pods (`Pod`), employees (`Employee`), brands (`Brand`), and processes (`Process`) are separate entities linked by IDs (`podId`, `leadEmployeeId`, `brandId`). Assignments (`Assignment`) are a many-to-many join table of `{ employeeId, processId }` pairs. That lets one specialist handle two processes for the same brand (like Diya Nair on Kora CS and NDR), lets multiple employees share one process (like Nyra Cosmetics CS), and lets floaters or pod leads span processes across brands without duplicating employee data. Schedules sit in `Roster.cells` as a dictionary keyed by `employeeId::date`, completely separate from `Process.calendarType` and `minStaffDefault`. Keeping operating calendars on processes and shift states on employees stops the UI or solver from confusing "the brand is closed on Sunday" with "the employee took a weekly off."

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?
`generateRoster()` in `src/engine/generate.ts` builds the draft in deterministic stages using a seeded Mulberry32 PRNG (`createRng`). First it sets active employees to `W`, marks `H` on public holidays only when every process an employee supports is closed, and locks approved `LEAVE` (`L`) and `COMP_OFF` (`C`) cells. Next it scores employees hardest-to-cover first so single-resource and `ALL_365` staff get weekly offs placed before flexible staff. Inside each 7-day window (`chunkIntoSevenDayWindows`), it checks which `W` days keep every operating process at or above `getProcessMinStaff()` and picks the highest-scoring safe day based on preferences, the 6-day streak cap, and off spacing. Afterward, `validateRoster()` in `src/engine/validate.ts` acts as an independent verifier: it recomputes `processCoverage` for every process and date, checks streaks and process load, separates `ERROR`s from `WARNING`s, and attaches `SuggestedResolution` fixes.

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?
In `generateRoster()`, each employee gets a difficulty score before weekly-off placement. Anyone assigned to a process where `activeCountByProcess <= minStaffDefault` gets `+1000` points, putting single-resource owners at the front of the queue, while `FLOATER` staff get `-150`. On `OFF_SUNDAY_AND_HOLIDAYS` single-resource brands, the employee's weekly off lands cleanly on Sunday because the brand does not operate then. On multi-employee processes with slack (like `Nyra Cosmetics`, `Kinetik Gear`, and `Drift Audio` CS where 3 people cover `minStaffDefault = 2`), `findCoverageBlocker()` sees that 2 working peers still meet the minimum, so it staggers their offs across the week. In the UI, `BrandView` highlights the difference directly with `Single-resource` vs `N staff` badges and per-day `actual/required` coverage bars so managers can spot zero-slack brands immediately.

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?
Approved `LEAVE` and `COMP_OFF` entries are never overwritten by the generator, and manual edits in `RosterGrid` or `SimulateLeaveModal` update the cell immediately. When a sole-resource owner is `L` or `C` on an operating day, `validateRoster()` finds `actual === 0` against `required >= 1` and emits a `ZERO_COVERAGE` `ERROR`. On the grid, `RosterCell` turns the cell into an inverted `!` badge and `BrandView` shows an inverted `0/1` bar (`tapeZero`) and a `Gap detected` badge. At the same time, `validateRoster()` and `SimulateLeaveModal` call `recommendBackups()` in `src/engine/backups.ts` to rank available staff (`SAME_BRAND > SAME_POD > FLOATER > OTHER_POD`) who are not on approved leave, will not exceed 6 consecutive working days, and will not drop their own operating processes below minimum staffing. The ops manager can inspect the ranked options and apply one in a single click.

### 5. How does your system handle conflicting requirements or insufficient staffing?
The engine never hides an impossible constraint by silently dropping coverage or forcing an unlogged streak. When a sole-resource employee supports an `ALL_365` process with no backup (like Arjun Reddy on `Zest Pantry · Customer Support` in the seed data), `findCoverageBlocker()` blocks every day in the 7-day window because taking an off would drop coverage to `0/1`. Instead of creating a coverage gap, `generateRoster()` keeps the employee working (`W`), appends a `CONFLICT` entry to `decisionLog` explaining which process requires daily coverage, and hands the roster to `validateRoster()`. Validation then surfaces `MAX_CONSECUTIVE_DAYS` (`ERROR`) and `UNFAIR_OFF_DISTRIBUTION` (`WARNING`) in `IssuesPanel`, along with `buildReliefSuggestions()` recommending a free backup or floater on the middle day of the streak. When hard errors remain, `PublishSheet` blocks normal publishing unless the manager explicitly checks an override box.

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?
I automated the repetitive math across 34 employees, 31 days, and 25 processes: holiday eligibility (`H` only if all assigned processes are closed), hardest-to-cover sorting, weekly-off placement, full/incremental constraint validation (`revalidateIncremental`), and gap-safe backup ranking (`recommendBackups`). Checking all of those cross-brand dependencies by hand is slow and easy to get wrong. I kept judgment calls under human control: approving or declining `pending` leaves, choosing which backup candidate to assign, manually overriding cells on `RosterGrid`, editing team/brand rules in `DataManagerSheet`, and deciding whether to override-publish when errors remain in `PublishSheet`. An algorithm does not know whether a specific floater actually has context on a brand's tone, or whether an urgent client SLA justifies overriding a soft rule, so the tool surfaces the facts and lets the manager make the final call.

### 7. If the company doubled its team and brand count, what would you change?
Doubling to ~68 employees and ~40 brands would hit three real bottlenecks in the current code. First, `localStorage` persistence (`covrd:roster-v1` in `src/store/rosterStore.ts`) is single-browser and single-user, so I would move state to a backend database (like Postgres) with user roles and optimistic locking so multiple pod leads do not overwrite each other. Second, `revalidateIncremental()` currently calls `validateRoster()` twice across all processes and dates on every edit; with 50+ processes, I would cache the previous `ValidationResult` and recompute only the affected employee streaks and `affectedProcessIds`. Third, `RosterGrid` renders every employee row and day cell into the DOM at once, so at 70+ rows I would add row virtualization (and maybe move `generateRoster` into a Web Worker if cross-month or swap logic grows).

### 8. If you had one additional week, what would you improve first?
First, I would add cross-month boundary lookback in `src/engine/generate.ts` and `src/engine/validate.ts`. Right now `getMonthDates(month)` only looks inside the active month, so a 5-day streak ending February 28 plus 4 working days starting March 1 is not caught as a 9-day `MAX_CONSECUTIVE_DAYS` violation. Second, I would finish wiring the missing UI controls for features the data model already hints at: an editor for date-specific `minStaffOverrides`, delete buttons for pods and brands (store actions `deletePod` and `deleteBrand` exist in `rosterStore.ts` but are not exposed in `DataManagerSheet`), and editing existing employees' pods, roles, or preferred off days. Third, I would add a 2-step off-day swap recommender (`recommendBackups` only checks 1-move candidates right now) and make the toolbar month picker dynamic instead of hard-coding four months.

---

## How I Used AI Tools

TODO: confirm tools used

---

## Known Limitations

- **Client-only persistence**: Everything is stored in browser `localStorage` (`covrd:roster-v1`); there is no backend, authentication, or multi-user collaboration.
- **Single-month horizon**: `MAX_CONSECUTIVE_DAYS` and `UNFAIR_OFF_DISTRIBUTION` only inspect dates inside the selected month and do not look back into the previous month's final 6 days.
- **No dynamic month range in UI**: `Toolbar.tsx` hard-codes four selectable months (`2026-02` through `2026-05`).
- **Partial CRUD in `DataManagerSheet`**: `deletePod` and `deleteBrand` exist in `rosterStore.ts` without UI buttons; `minStaffOverrides` on `Process` and multi-day `preferredWeeklyOffDays` have no UI editor; existing employees can be toggled active/inactive or deleted, not edited in place.
- **Backup check limitation**: `recommendBackups()` checks single-step candidate availability and assumes a working candidate (`W`) would leave their other operating processes with `actual - 1` coverage if reassigned, and does not search 2-step swap chains.
- **No Excel/Google Sheets sync or notifications**: Only CSV download (`covrd-roster-<month>.csv`) is implemented; there are no email/Slack notifications.
- **Unused `.env.example` variables**: `VITE_APP_NAME` and `VITE_DEFAULT_MONTH` in `.env.example` are not wired into `src/`.

---

## Testing

The scheduling engine is unit-tested with Vitest (`npm test` / `npx vitest run`) in Node mode (`vitest.config.ts`).

| Test File | Tests | What It Covers |
|---|---:|---|
| `src/engine/__tests__/calendar.test.ts` | 3 | Month date generation, UTC day-of-week math, and all 3 `CalendarType` rules across weekdays, Sundays, and holidays |
| `src/engine/__tests__/generate.test.ts` | 6 | Seeded determinism, sole-resource leave gap + backup suggestion, 3-employee (`minStaff=2`) resilience, holiday scoping, impossible-constraint `CONFLICT` logging, and full 34-employee sample dataset run |
| `src/engine/__tests__/validate.test.ts` | 3 | `PENDING_LEAVE_CRITICAL` warning detection, `revalidateIncremental` created/resolved deltas, and `> 6` consecutive working days error |
| `src/engine/__tests__/backups.test.ts` | 1 | `Same Brand > Same Pod > Floater > Other Pod` ranking and exclusion of gap-creating or >6-day-streak candidates |
| **Total** | **13** | **4 test files, 13 tests passing** (`vitest run`) |
