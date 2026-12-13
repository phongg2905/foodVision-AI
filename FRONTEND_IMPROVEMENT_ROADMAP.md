# FRONTEND IMPROVEMENT ROADMAP — FOODVISION AI

**Created:** 2026-12-06  
**Baseline Reference:** `FRONTEND_AUDIT_REPORT.md`  
**Standards:** `AGENTS.md`, `docs/rules/FRONTEND_RULES.md`, `docs/rules/PROJECT_PROFILE.md`, `docs/rules/QUALITY_CHECKLIST.md`, `DESIGN.md`, `.specify/memory/constitution.md`  
**Execution Principle:** Incremental, reversible phases — **no broad rewrite**, **no API/contract changes**, **no business-logic mutations**, **no unapproved dependencies**, full regression + browser visual check after every phase.

---

## Roadmap Overview & Priority Order (Adapted to Project Reality)

Because FoodVision AI has **0 frontend P0 security/data blockers** and already possesses a working visual identity (`DESIGN.md`), Phase 1 immediately targets the highest-impact **live P1 functional/usability defects and production bundle/network leaks** (`F-P1-01`, `F-P1-02`, `F-P1-03`, `F-P1-06`), followed by design-system reconciliation, shared primitives, semantic navigation, modular feature polish, accessibility/performance verification, motion/workspace hygiene, and QA tooling.

| Phase | Name | Audit Findings Addressed | Priority | Risk | Status |
|---|---|---|---|---|---|
| **Phase 1** *(Recommended First)* | Critical & High-Impact Fixes (UX Bugs, Auth Form, Bundle & Fetch Hygiene) | `F-P1-01`, `F-P1-02`, `F-P1-03`, `F-P1-06` | **P1 — Immediate** | Low–Med | **Done (2026-12-06)** |
| **Phase 2** | Design System Foundation & SSOT Reconciliation | `F-P1-05`, `F-P2-01`, `F-P2-05`, `F-P3-02` | **P1/P2** | Low | **Done (2026-12-06)** |
| **Phase 3** | Shared Components & Dialog Consolidation | `F-P2-02`, `F-P2-06` *(ConfirmDialog)* | **P2** | Medium | **Done (2026-12-06)** |
| **Phase 4** | Layout, Semantic Navigation & URL State | `F-P1-04`, `F-P2-07`, `F-P3-03` | **P1/P2** | Medium | **Done (2026-12-06)** |
| **Phase 5** | Feature UI/UX Decomposition, Authentic Imagery & Offline UX | `F-P2-03`, `F-P2-04`, `F-P2-06` *(offline)* | **P2** | Medium | **Done (2026-12-06)** |
| **Phase 6** | Accessibility & Performance Deep Verification | WCAG 2.2 AA automated/keyboard sweep, Core Web Vitals measurement, bundle budget tightening | **P2** | Low | **Done — Automated (2026-12-06; NVDA/VoiceOver manual UAT → Phase 8)** |
| **Phase 7** | Motion, Visual Polish & Repository Hygiene | `F-P3-01`, `F-P3-04` | **P3** | Low | **Done (2026-12-06)** |
| **Phase 8** | Testing, Lint Tooling & Release QA Gates | `F-P2-08`, responsive E2E smoke, handoff release gate sync | **P2/P3** | Low *(approved ESLint devDeps)* | **Done — Automated (2026-12-06; manual UAT & AI blocker open)** |

---

## Phase 1: Critical & High-Impact Fixes *(Recommended First Phase)*

**Why first:** Fixes a confirmed live UI clipping bug on the core XAI feature, closes a signup password-confirmation bug, eliminates `~61 KB+` of mock/admin code from every homepage visitor's JS download, and removes duplicate API traffic — all with zero visual redesign risk.

- **Scope:**
  1. **`F-P1-01` — Fix `RecommendationCard` XAI popover clipping:** Remove `overflow-hidden` from `<article>` outer wrapper (`frontend/src/features/recommend/components/RecommendationCard.tsx`), apply `overflow-hidden rounded-t-card` to the image container only, position the breakdown popover cleanly within card/viewport bounds, and raise z-index above sibling cards.
  2. **`F-P1-02` — Fix signup confirm-password validation & error association:** Require `confirmPassword` in `mode === 'signup'`, validate equality unconditionally, add `aria-invalid`, `aria-describedby` and visible required indicators in `frontend/src/features/auth/NewtasteAuthSurface.tsx`.
  3. **`F-P1-03` — Decouple `mockData.ts`, `adminApi.ts` & dev presets from initial production bundle:** Replace static `mockData` and `adminApi` imports in `frontend/src/App.tsx` with conditional dynamic `import()` gated by `isForceMockMode()` / `isAuthenticated`; isolate `DEV_PROFILE_PRESETS` behind a dev-only dynamic import so production `dist/assets/index-*.js` contains zero mock recipes, admin routes or test emails.
  4. **`F-P1-06` — Deduplicate ingredient/pantry mount fetches & clean `AuthContext` render side-effect:** Share fetched main/pantry ingredient catalogs from `App.tsx` (or a shared lightweight cache hook) into `IngredientKitchenView.tsx` so opening Kitchen triggers `0` duplicate catalog calls; move `registerAccessTokenGetter` out of `AuthProvider`'s render body into an effect/ref-safe initialization.
- **Acceptance Criteria:**
  - Live Chrome check on `/?tab=kitchen` (`1440px` & `390px`) confirms `clippedLeft: false`, `clippedRight: false`, `clippedBottom: false` when opening `"Vì sao gợi ý?"`.
  - Submitting signup with empty `confirmPassword` is blocked with an accessible inline error linked via `aria-describedby`.
  - `dist/assets/index-*.js` contains **0** mock recipe UUIDs (`22222222-...`), **0** `/admin/audit-logs` strings, and drops initial raw JS well below `520 kB` (est. `-60 to -75 kB`).
  - Navigating to `/?tab=kitchen` fires only 1 set of ingredient/pantry API calls (not 2).
- **Verification:** `npm run typecheck`, `npm test`, `npm run build`, `npm run check:bundle`, bundle string scan, `npm run test:api-smoke`, Chrome CDP popover screenshot & network count check.
- **Risk & Rollback:** Low–Medium. Keep standalone `IngredientKitchenView` fallback loading intact so unit tests pass unchanged; easily reversible per file.

---

## Phase 2: Design System Foundation & SSOT Reconciliation

**Goal:** Eliminate conflicting design-system definitions, close the remaining hex/radius/border-contrast gaps, and establish a documented layering scale without altering the approved visual appearance.

- **Scope:**
  1. **`F-P1-05` — Reconcile SSOT docs:** Update or archive legacy `.impeccable/design.json` to match `DESIGN.md` (`2026-12-04`) and fix stale hexes (`#FFFDFB`/`#F7E8E4`) and mock path in `PRODUCT.md`.
  2. **`F-P2-01` — Complete semantic tokenization (starting with CMS + user stragglers):** Define missing `--fv-cms-*` tokens (input bg, divider, danger/warning surfaces) and `--fv-olive-chip-*` tokens in `frontend/src/index.css` & `tailwind.config.js`; replace the 180 hardcoded hex strings across 20 files and `frontend/index.html`; replace arbitrary `rounded-[8px]`/`[12px]`/`[16px]`/`[24px]` with `rounded-chip`/`control`/`card`/`hero`.
  3. **`F-P2-05` — Interactive border contrast & z-index tokens:** Upgrade interactive button borders from `border-border` (`1.33:1`) to `border-border-strong` (`3.50:1`) in `RecommendationCard`, `RecipeDetailView`, `AuthModal`, `NewtasteAuthSurface`; document and codify layer tokens (`sticky: 30`, `dropdown: 40`, `drawer: 50`, `modal: 60`, `toast: 70`).
  4. **`F-P3-02` — Trim unused `Lora` font request** from `frontend/index.html`.
- **Acceptance Criteria:**
  - `0` hardcoded hex values outside `index.css` (and explicit canvas/SVG illustrations if justified).
  - All interactive controls meet WCAG 2.2 `>= 3:1` boundary contrast.
  - Zero visual regressions in before/after desktop & mobile screenshots (public app & `/admin` CMS).
- **Verification:** Static hex/z-index audit script, `typecheck`, `test`, `build`, Chrome visual comparison on Home/Catalog/Kitchen/Detail/Preferences/Admin.

---

## Phase 3: Shared Component System Consolidation

**Goal:** Reduce styling/behavior duplication by introducing the missing form & confirmation primitives and unifying modal accessibility mechanics.

- **Scope:**
  1. **`F-P2-02` — Add missing shared primitives in `frontend/src/shared/ui/`:**
     - `FormField` / `TextInput` / `SelectInput` (consistent label, required marker, `aria-invalid`, `aria-describedby`, error slot, mobile `16px` size).
     - `ConfirmDialog` (accessible async confirmation built on `useManagedDialog`).
     - Shared `frontend/src/shared/utils/cuisineLabels.ts` eliminating 5 duplicated cuisine maps.
  2. **Unify modal focus & Escape handling:** Migrate `AuthModal`, `VisionScanPanel`, `CookingMode`, and `AdminCmsView` mobile drawer to `useManagedDialog`; remove the competing `20ms` focus timer in `AuthModal.tsx`.
  3. **Incremental `<Button>` adoption:** Migrate primary/secondary/outline/danger action buttons in public & user views from raw `<button>` to `shared/ui/Button` (targeting `< 40` justified specialized raw buttons like icon toggles/tabs).
  4. **`F-P2-06` *(part 1)* — Replace `window.confirm()`** in `PreferencesView.tsx` and `useUnsavedChanges.ts` with `ConfirmDialog`.
- **Acceptance Criteria:**
  - `0` `window.confirm()` calls in production code.
  - Single focus movement on opening `AuthModal` (no focus jump).
  - Single source of truth for cuisine display labels.
- **Verification:** All existing modal/draft tests (`UnsavedCmsDraft.test.tsx`, `NavigationRecovery.test.tsx`, `AuthUserAdminFlows.test.tsx`) + new unit tests for `ConfirmDialog` and `FormField`.

---

## Phase 4: Layout, Semantic Navigation & URL State

**Goal:** Restore full native browser navigation semantics and bookmarkable catalog URLs while keeping existing URL patterns and History API compatibility.

- **Scope:**
  1. **`F-P1-04` — Semantic `<AppLink>` navigation:** Introduce a lightweight `<AppLink>` component rendering `<a href={buildRouteUrl(...)}>` with normal-click interception (preserving Ctrl/Cmd/middle-click & right-click "Open in new tab") across `AppLayout`, `SiteNavigationDrawer`, footer, `RecipeCard`, `RecommendationCard`, and `FavoritesView`.
  2. **`F-P2-07` — URL-synced catalog filters:** Sync `RecipeCatalogView` search query (`q`), `cuisine`, `max` minutes, and `page` to URL search params via `history.replaceState` and hydrate on load/`popstate`.
  3. **`F-P3-03` — Clean up mobile `!important` CSS override:** Ensure shared interactive components own their `44px` minimum touch targets cleanly, then remove blanket `button { min-width: 44px !important }` in `frontend/src/index.css`.
- **Acceptance Criteria:**
  - Right-click / Ctrl+click on any nav tab or recipe card opens the exact URL in a new tab.
  - Reloading `/?tab=recipes&cuisine=VN&max=15` preserves active filters and results.
  - All primary mobile controls at `360px`/`390px` maintain `>= 44×44px` touch targets without `!important`.
- **Verification:** Update affected navigation tests (`AppRecommendFlow`, `ResponsiveNavigation`, `RecipeCatalogView`), Chrome keyboard + mobile touch-target audit.

---

## Phase 5: Feature UI/UX Decomposition, Authentic Imagery & Offline UX

**Goal:** Improve long-term maintainability of oversized feature files, remove remaining third-party stock photo dependencies, and handle offline state gracefully.

- **Scope:**
  1. **`F-P2-03` — Cohesive decomposition of monoliths (no behavior changes):**
     - Split `RecipeDetailView.tsx` (1,767 LOC) into `RecipeOverviewCard.tsx`, `RecipeIngredientsSection.tsx`, `CookingModeModal.tsx`, `RecipeNutritionSection.tsx`, `RecipeFeedbackSection.tsx`.
     - Extract routing & kitchen-draft hooks (`useAppRoute.ts`, `useKitchenDraft.ts`) from `App.tsx` (985 LOC).
     - Extract recipe editor drawer from `AdminRecipesSection.tsx` (1,038 LOC).
  2. **`F-P2-04` — Authentic local imagery & credit cleanup:**
     - Replace the 4 Unsplash URLs in `HomeView.tsx` (`EDITORIAL_CATEGORIES`) and 2 in `NewtasteAuthSurface.tsx` with licensed local assets documented in `CREDITS.md` (then remove Unsplash `preconnect` from `index.html`).
     - Coordinate with project owner to populate curated photos for the remaining **17/20** seeded recipes via `/admin` and decide fate of unused `dau-hu-nhoi-thit-sot-ca-chua.jpg`.
  3. **`F-P2-06` *(part 2)* — Offline awareness:** Add non-intrusive offline status banner (`navigator.onLine` + `online`/`offline` listeners) in `AppLayout.tsx` so kitchen users get immediate clarity when network drops.
- **Acceptance Criteria:**
  - `0` `images.unsplash.com` URLs anywhere in `frontend/src/` and `frontend/index.html`.
  - No single UI component file exceeds `~500` lines.
  - Offline banner appears immediately on network disconnect and clears on reconnect.
- **Verification:** Full `78+` Vitest suite, offline simulation test, `build`, `check:bundle`, Chrome screenshot review.

---

## Phase 6: Accessibility & Performance Deep Verification

**Goal:** Move from automated DOM checks to verified WCAG 2.2 AA compliance and measured performance metrics.

- **Scope:**
  - Full keyboard-only traversal walkthrough across all 8 screens + 5 CMS sections (logical tab order, focus visibility, no obscured focus behind sticky header/cooking bar).
  - Screen-reader verification (NVDA on Windows / VoiceOver on iOS Safari) for landmarks, live regions, combobox autocomplete, Cooking Mode progressbar, and form validation.
  - Production preview (`npm run preview`) Lighthouse & Web Vitals profiling (`LCP`, `INP`, `CLS`) under throttled mobile CPU/network; re-tighten `check-bundle.mjs` budget after Phase 1 reductions.
- **Acceptance Criteria:**
  - Zero critical/serious accessibility defects across core journeys.
  - Lab proxy targets met (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`) with real measured numbers recorded in `docs/06-testing/`.

---

## Phase 7: Motion, Visual Polish & Repository Hygiene

**Goal:** Refine micro-interactions and clean up non-code clutter prior to final release commits.

- **Scope:**
  1. **`F-P3-01` — Replace remaining `transition-all`** in `RecipeDetailView.tsx:544`, `HeroImageShowcase.tsx:251`, `BoundingBoxStage.tsx:93` with explicit property transitions (`transition-[width]`, etc.) and consistent timing tokens (`120–250ms`).
  2. **`F-P3-04` — Repository cleanup (with explicit user approval):** Remove `foodvision-redesign/after-v2.zip` (`9.9 MB`), deduplicate `REDESIGN_*_REPORT.md` copies, and refresh/prune outdated `foodvision-redesign/after-v2/` captures.
- **Verification:** `prefers-reduced-motion` check in Chrome, `git status` cleanliness review.

---

## Phase 8: Testing, Lint Tooling & Release QA Gates

**Goal:** Lock in Universal Frontend Rules permanently via automated tooling and close remaining real-world release gates.

- **Scope:**
  1. **`F-P2-08` — Static Lint & A11y CI *(requires approval to add devDependencies)*:** Install `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, and add `npm run lint` to `frontend/package.json` (plus optional `vitest-axe` for automated WCAG checks in Vitest).
  2. **E2E & Visual Regression:** Add minimal Playwright smoke suite covering core public flows and responsive screenshots (`360px`, `390px`, `768px`, `1440px`).
  3. **Close Remaining Real-Environment Release Gates (from `docs/06-testing/frontend-handoff.md`):**
     - Real Supabase Auth login/refresh/expiry/reauth/offline-logout test.
     - Real PostgreSQL write mutations (Favorites, Feedback, Preferences, Scan History delete, CMS CRUD) with network-interruption check.
     - Physical iPhone Safari & Android Chrome UAT (virtual keyboard, notch safe areas, swipe back, camera scan once Backend/ML AI artifact blocker is resolved).
- **Acceptance Criteria:**
  - `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:bundle`, `npm run test:api-smoke` all pass with exit `0`.
  - All open release gates in `docs/06-testing/frontend-handoff.md` closed with verified evidence.

---

## Completion Status (2026-12-06)

All **8 roadmap phases** have been completed and verified for automated engineering gates (`npm run lint -- --max-warnings=0`, `npm run typecheck`, `npm test -- --maxWorkers=2 --minWorkers=1`, `npm run build`, `npm run check:bundle`, `npm run test:api-smoke`, `npm run test:e2e-smoke`). Remaining pre-production manual gates (human NVDA/VoiceOver walkthrough, physical iOS/Android UAT, live UAT Supabase auth/mutation test, and the Backend/ML `ingredients_best.pt` + `ultralytics` blocker) are tracked transparently in `docs/06-testing/frontend-handoff.md`.
