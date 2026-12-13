# Frontend Agent Instructions

Apply these instructions to all frontend work in this repository. Read existing repository instructions first and merge this file rather than overwriting them.

## Required workflow
1. Inspect the existing stack, routes, design tokens, shared components, API contracts, tests and repository conventions. Read `docs/rules/FRONTEND_RULES.md` before editing.
2. Identify the task scope, affected screens, existing patterns, risks and acceptance criteria. For broad redesigns, document an incremental plan before edits.
3. Reuse existing primitives and tokens; preserve behavior, permissions, routes, data and brand identity. Do not introduce dependencies or architectural migrations without a demonstrated need and approval for substantial changes.
4. Implement the smallest coherent change. Check relevant loading, empty, error, success, permission and responsive states.
5. Run available typecheck, lint, tests and build commands using the existing package manager. Inspect affected screens in a browser if available; otherwise explicitly report that visual verification was not performed.
6. Report changed files, design decisions, checks and actual results, known issues and remaining work. Never claim a check passed if it was not run.

## Non-negotiable constraints
- Do not overwrite user changes, remove features, alter API contracts or weaken security to make a redesign easier.
- Do not replace real integrations with mock data, hide errors, disable tests or suppress type errors to pass checks.
- Follow existing brand and design system. Do not automatically impose a generic dashboard template, palette, font or radius.
- Treat project-specific business rules and approved design requirements as authoritative; surface conflicts before implementing risky changes.
- For destructive or out-of-scope changes, request approval. For minor reversible choices, proceed and document assumptions.

## Rule index
- `docs/rules/FRONTEND_RULES.md`: all technical, UI/UX, accessibility, security and testing requirements (Universal Frontend Rules v1.0).
- `docs/rules/PROJECT_PROFILE.md`: FoodVision AI project-specific profile filled from repository evidence.
- `docs/rules/QUALITY_CHECKLIST.md`: mandatory Definition of Done for every frontend task.
- `.specify/memory/constitution.md`: project-wide constitution (v1.1.0 — docs-as-SSOT, 7-layer intelligence boundaries, EXIF/privacy/non-hallucination guardrails, OpenAPI contract-first, single-owner cross-testing).
- `DESIGN.md` & `frontend/src/index.css`: authoritative visual direction and runtime design tokens (approved 2026-12-04; supersedes legacy `.impeccable/design.json` Fodium/PerfectRecipe tokens).
- `PRODUCT.md`: product positioning, target users and core Vietnamese culinary rules.
- `FRONTEND_AUDIT_REPORT.md` & `FRONTEND_IMPROVEMENT_ROADMAP.md`: baseline audit evidence and phased improvement plan.

## Conflict resolution & precedence
1. Security, privacy, data integrity and backend/OpenAPI contracts (`.specify/memory/constitution.md`, `docs/03-api/openapi.yaml`) always take precedence.
2. Approved visual direction (`DESIGN.md` + `frontend/src/index.css`) takes precedence over legacy historical references (`specs/018-gd1-fe-ui/references/`, `.impeccable/design.json`, `foodvision-redesign/after/`).
3. All frontend changes MUST satisfy `docs/rules/FRONTEND_RULES.md` and report every applicable item in `docs/rules/QUALITY_CHECKLIST.md` with actual verification results.
