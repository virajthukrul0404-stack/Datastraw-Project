# Scheduling Engine (`/src/engine`)

Pure TypeScript scheduling, validation, backup recommendation, and explainability engine. Zero UI or React imports.

## Architecture Flow

```text
  EngineContext (Pods, Employees, Brands, Processes, Assignments, Absences, Holidays)
         │
         ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │ 1. generateRoster(month, context, { seed })                         │
  │    ├─ Initialize active employees -> 'W'                            │
  │    ├─ Apply Holidays ('H') ONLY when all assigned processes close   │
  │    ├─ Fix approved Leaves ('L') and Comp-Offs ('C')                 │
  │    ├─ Sort employees: single-resource & ALL_365 first (seeded PRNG) │
  │    └─ Per 7-day window: pick coverage-safe off ('O') matching       │
  │       preferredWeeklyOffDays & streak <= 6; log every decision      │
  └─────────────────────────────────────────────────────────────────────┘
         │
         ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │ 2. validateRoster(roster, context)                                  │
  │    ├─ Recompute processCoverage (isOperating, required vs actual)   │
  │    ├─ ERRORS: ZERO_COVERAGE, BELOW_MINIMUM, MAX_CONSECUTIVE_DAYS,   │
  │    │          OVER_ASSIGNED, INACTIVE_SCHEDULED                     │
  │    ├─ WARNINGS: PREFERENCE_VIOLATED, UNFAIR_OFF_DISTRIBUTION,       │
  │    │            PENDING_LEAVE_CRITICAL                              │
  │    └─ Attach SuggestedResolutions via recommendBackups()            │
  └─────────────────────────────────────────────────────────────────────┘
         │
         ├─── On cell edit ──► revalidateIncremental(prev, next, keys)
         │                        └─ Returns resolved/created issue delta
         │
         └─── On gap / leave ──► recommendBackups(processId, date)
                                  └─ Same Brand > Same Pod > Floater
                                     (excludes gap-creating moves)
```
