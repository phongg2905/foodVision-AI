# Frontend Directory Rules (`frontend/`)

This directory inherits root `../AGENTS.md` and enforces Universal Frontend Rules v1.0 for all frontend work in FoodVision AI.

- **Standards & DoD (Single Source of Truth):** `../docs/rules/FRONTEND_RULES.md`, `../docs/rules/PROJECT_PROFILE.md`, `../docs/rules/QUALITY_CHECKLIST.md`
- **Design System:** `../DESIGN.md` and `src/index.css` (runtime tokens; do not use legacy tokens from `../.impeccable/design.json`)
- **Governance & Contracts:** `../.specify/memory/constitution.md`, `../docs/03-api/openapi.yaml`
- **Audit & Roadmap:** `../FRONTEND_AUDIT_REPORT.md`, `../FRONTEND_IMPROVEMENT_ROADMAP.md`

Run `npm run typecheck`, `npm test`, `npm run build` and `npm run check:bundle` sequentially after edits, and inspect affected screens in a browser whenever available.
