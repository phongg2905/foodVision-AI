---
description: FoodVision AI frontend workspace rules pointer (Single Source of Truth in docs/rules/).
---

# FoodVision AI — Frontend Workspace Rules

Before planning, editing or reviewing any file under `frontend/`, read and follow the authoritative Single Source of Truth documents in this repository (do not duplicate their contents here):

1. Root workflow and non-negotiable constraints: `AGENTS.md`
2. Technical, UI/UX, accessibility, security and testing standards: `docs/rules/FRONTEND_RULES.md`
3. Project profile and exceptions: `docs/rules/PROJECT_PROFILE.md`
4. Mandatory Definition of Done before handoff: `docs/rules/QUALITY_CHECKLIST.md`
5. Approved visual identity and runtime design tokens: `DESIGN.md` and `frontend/src/index.css`
6. Project constitution and non-negotiable guardrails (EXIF/privacy, non-hallucination, OpenAPI contract): `.specify/memory/constitution.md`
7. Baseline audit and phased improvement plan: `FRONTEND_AUDIT_REPORT.md` and `FRONTEND_IMPROVEMENT_ROADMAP.md`

Every frontend task must report exact commands run, actual exit status, visual verification evidence (or explicitly state why unavailable), and remaining gaps per `docs/rules/QUALITY_CHECKLIST.md`.
