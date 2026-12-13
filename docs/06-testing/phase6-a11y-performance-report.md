# Phase 6 — Accessibility & Performance Deep Verification Report

**Date:** 2026-12-06  
**Branch:** `feat/gd4-fe-auth-user-admin`  
**Environment:** Windows 11, Headless Chrome (CDP), live FastAPI backend (`127.0.0.1:8000` -> Supabase PostgreSQL), Vite production preview (`vite preview --port 4173 --strictPort --host 127.0.0.1`).  
**Scope:** Automated WCAG 2.2 AA & keyboard Focus-Not-Obscured (`2.4.11`) audit across all 14 live views, production Web Vitals profiling (`LCP`, `FCP`, `CLS`, `INP`, `TTFB`) on Desktop and Throttled Mobile (`4x CPU`, `1.6 Mbps / 750 kbps / 150ms RTT`), bundle budget tightening (`check-bundle.mjs`), and targeted optimizations.

---

## 1. Accessibility Audit & Fixes (All 14 Live Views)

### Audited Views
All 8 public/user screens + Admin Auth Gate + 5 authorized Admin CMS sections were exercised in real Headless Chrome (`1440×900` Desktop and `390×844` Mobile):
1. Home (`/`) + 14-stop real `Tab` keyboard traversal
2. Catalog (`/?tab=recipes`)
3. Kitchen Studio (`/?tab=kitchen`)
4. Recipe Detail Desktop (`/?tab=recipes&recipe=22222222-2222-4222-8222-222222222201`) + in-page anchor jump
5. Recipe Detail Mobile (`390×844`) + 18-stop real `Tab` keyboard traversal across `.fv-mobile-cooking-bar`
6. Auth Modal (`AuthModal` dialog)
7. Favorites (`/?tab=favorites`)
8. Scan History (`/?tab=history`)
9. Preferences (`/?tab=preferences`)
10. Admin Auth Gate (`/admin` unauthenticated)
11–15. Authorized Admin CMS (`recipes`, `ingredients`, `nutrition-tags`, `ai-models`, `audit-logs`)

### Real Defects Found & Fixed
| # | Issue | WCAG / Rule | Root Cause | Fix Applied |
|---|---|---|---|---|
| 1 | Mobile keyboard focus clipped behind fixed `.fv-mobile-cooking-bar` and in-page `#section` anchors scrolled under `70px` sticky `<header>` | WCAG 2.2 `2.4.11` (Focus Not Obscured — Minimum) | `html` lacked `scroll-padding-top` / `scroll-padding-bottom`, and `section[id]` only had `scroll-margin-top: 1.5rem` (`24px < 70px` header) | Added `scroll-padding-top: 5.5rem` on `html`, `scroll-padding-bottom: 5.5rem` on `html:has(.fv-mobile-cooking-bar)`, `scroll-margin-bottom: 5.5rem` on focusables inside `body:has(.fv-mobile-cooking-bar) main`, and raised `scroll-margin-top: 5.5rem` in `frontend/src/index.css` |
| 2 | Sticky `<header className="sticky top-0">` scrolled off-screen (`headerBottom: -616px`) | Layout / Sticky Navigation | Root shell in `frontend/src/shared/components/AppLayout.tsx` used `overflow-x-hidden`, which creates a scroll container and disables CSS `position: sticky` | Changed root wrapper from `overflow-x-hidden` to `overflow-x-clip` (`headerBottom: 70px` verified on scroll; `overflow: false`) |
| 3 | Skipped heading level `h1 -> h3` on Recipe Catalog (`/?tab=recipes`) | WCAG 2.2 `1.3.1` / `2.4.6` | `RecipeCard` hardcoded `<h3>` even when rendered directly under Catalog's `<h1>` with no intermediate `<h2>` | Added `headingLevel?: 'h2' \| 'h3'` (default `'h3'`) to `frontend/src/features/recipes/components/RecipeCard.tsx` and passed `headingLevel="h2"` in `frontend/src/features/recipes/RecipeCatalogView.tsx` |
| 4 | Missing `<main>` landmark on `/admin` gate states (`checking`, `unauthenticated`, `forbidden`, `error`) | WCAG 2.2 `1.3.1` / Landmark Regions | Gate views in `frontend/src/features/admin/AdminCmsView.tsx` wrapped content in `<div>` instead of `<main>` | Changed gate root wrappers in `frontend/src/features/admin/AdminCmsView.tsx` to `<main>` |

### Post-Fix Chrome A11y Matrix
Across **all 14 audited views**:
- `mainCount`: **1** on every view
- `h1Count`: **1** on every view
- `skippedHeadings`: **[]** (0 skips)
- `unnamedNavs`: **0**
- `imgsMissingAlt`: **[]**
- `unnamedControls`: **[]**
- `duplicateIds`: **[]**
- `horizontalOverflow`: **false** (desktop `1440px` & mobile `390px`)
- Keyboard focus traversal:
  - Home Desktop (14 Tab stops): `obscured: []`, `noFocusRing: []`
  - Recipe Detail Anchor Jump: `headerBottom: 70`, `sectionTop: 176`, `obscuredByHeader: false`
  - Recipe Detail Mobile `390px` (18 Tab stops): `obscured: []`, `noFocusRing: []`
- `consoleErrors`: **[]**, `pageErrors`: **[]**

---

## 2. Production Web Vitals Profiling (`vite preview`) & Optimizations

### Bottlenecks Diagnosed in First Production Run
1. **Severe CLS (`0.4688`–`0.6298`) on Catalog & Detail:** `<main>` lacked a minimum viewport height (`min-h`), so during `<FeatureBoundary>` lazy-chunk suspension (`240px`) and `RecipeDetailView` loading skeleton, `<footer>` rendered inside the initial viewport (`y = 405–831px`) and was shoved off-screen once content hydrated — causing both `0.47–0.63` CLS and making the footer falsely register as the LCP candidate.
2. **Two Unnecessary Eager Ingredient Catalog Queries on Non-Kitchen Routes:** `useKitchenDraft()` eagerly fired `/api/v1/ingredients?exclude_pantry=true` and `/api/v1/ingredients?category=pantry` (`~1.0–1.4s` each) even on guest cold loads of Home (`/`), Catalog (`/?tab=recipes`), and Recipe Detail (`/?tab=recipes&recipe=...`), competing with recipe API queries and mobile bandwidth.
3. **Hero Image Bandwidth Contention on Slow 4G:** Side hero showcase cards (`canh-ca-chua-trung.jpg` `488.7 KB`, `bo-xao-ot-chuong-hanh-tay.jpg` `114.6 KB`) competed with the center LCP image (`dau-hu-sot-ca-chua.jpg` `241.4 KB`). Original recipe files are legally preserved per `frontend/public/recipes/CREDITS.md` and were NOT modified.

### Optimizations Applied
1. **`AppLayout.tsx` & `FeatureBoundary.tsx`:** Added `min-h-[calc(100vh-4.375rem)]` to `<main id="main-content">` and raised `<FeatureBoundary>` Suspense fallback from `min-h-[240px]` to `min-h-[60vh]` so `<footer>` starts below the initial fold.
2. **`useKitchenDraft.ts` & `App.tsx`:** Deferred initial `/api/v1/ingredients` main + pantry fetches until the user visits `kitchen` / `preferences` / `history`, is authenticated, or has a restored sessionStorage draft (preserving on-demand `applyStarterSlugs` behavior on Home).
3. **`RecipeImage.tsx` & `HeroImageShowcase.tsx`:** Added `lowPriority` prop (`fetchpriority="low"`) on non-center hero showcase cards while keeping `priority` (`loading="eager"`, `fetchpriority="high"`) on the center hero LCP image and recipe detail cover.
4. **`vite.config.ts`:** Added `preview.proxy['/api/v1']` pointing to `http://127.0.0.1:8000` so `npm run preview` proxies live API endpoints cleanly.

### Measured Production Web Vitals (Before -> After)

#### Desktop (`1440×900`, Unthrottled, Cold Browser Cache)
| Route | TTFB | FCP | LCP (Before -> After) | CLS (Before -> After) | INP Max (After) | Target Check |
|---|---:|---:|---|---|---:|---|
| Home (`/`) | 9 ms | 516 ms | 556 ms -> **544 ms** (`IMG[dau-hu-sot-ca-chua.jpg]`) | 0.0459 -> **0.0459** | **24 ms** | LCP PASS, CLS PASS, INP PASS |
| Catalog (`/?tab=recipes`) | 7 ms | 144 ms | 164 ms -> **144 ms** (`P: Tra cứu công thức...`) | 0.4688 -> **0.0007** (`-99.85%`) | **32 ms** | LCP PASS, CLS PASS, INP PASS |
| Detail (`/?tab=recipes&recipe=...2201`) | 8 ms | 172 ms | 2,500 ms -> **2,516 ms** (`IMG[dau-hu-sot-ca-chua.jpg]`) | 0.6298 -> **0.0005** (`-99.92%`) | **168 ms** | CLS PASS, INP PASS; LCP +16 ms over 2.5s due to live DB API `2,243 ms` (FE booted in `156 ms`) |

#### Throttled Mobile (`390×844`, `2x DPR`, `4x CPU Slowdown`, Slow 4G `1.6 Mbps / 750 kbps / 150ms RTT`, Cold Cache)
| Route | TTFB | FCP | LCP (After) | CLS (Before -> After) | INP Max (After) | Notes / Root Cause |
|---|---:|---:|---|---|---:|---|
| Home (`/`) | 12 ms | 1,788 ms | **5,600 ms** (`IMG[dau-hu-sot-ca-chua.jpg]`) | 0.0717 -> **0.0763** | **232 ms** (drawer open) | CLS PASS (`<= 0.1`); LCP bound by 3 preserved CC-licensed JPEGs (`865 KB` total over 1.6 Mbps HTTP/1.1 preview) + `146 KB` gzip initial JS |
| Catalog (`/?tab=recipes`) | 7 ms | 1,248 ms | **1,504 ms** (`P: Tra cứu công thức...`) | 0.5208 -> **0.0007** (`-99.87%`) | **96 ms** | LCP PASS, CLS PASS, INP PASS |
| Detail (`/?tab=recipes&recipe=...2201`) | 9 ms | 1,304 ms | **5,924 ms** (`IMG[dau-hu-sot-ca-chua.jpg]`) | 0.0898 -> **0.0015** (`-98.33%`) | **288 ms** (Cooking Mode open) | CLS PASS (`<= 0.1`); LCP = `1,678 ms` JS/chunk boot + `2,114 ms` live Supabase API + `2,082 ms` downloading preserved `247 KB` JPEG at 1.6 Mbps |

### Structural Performance Findings for Future Infrastructure / Backend Phases
1. **Live Supabase Query Latency (`~2.1–2.2s` on `/api/v1/recipes/:id`):** Accounts for ~89% of Desktop Detail LCP (`2,243 ms / 2,516 ms`). Requires backend caching / DB pooling or co-located region deployment (out of frontend scope).
2. **Responsive Image Derivatives (`CREDITS.md` originals `115–489 KB`):** Local `vite preview` serves original full-resolution JPEGs (`2048×1536`, `960×1280`) over HTTP/1.1 without CDN resizing/WebP. Adding a production CDN image pipeline (keeping attribution & license compliance) will cut Mobile Home & Detail LCP by ~2–3s.
3. **Initial `@supabase/supabase-js` Chunk (`230.5 KB` raw / `60.05 KB` gzip):** Currently loaded upfront for auth session hydration; future work can evaluate lazy-importing Supabase only when a stored auth key or sign-in intent exists.

---

## 3. Tightened Bundle Budget (`frontend/scripts/check-bundle.mjs`)

- **Previous budget:** `620,000 B` raw / `170,000 B` gzip
- **New tightened budget:** **`540,000 B` raw / `156,000 B` gzip** (`-80 KB` raw / `-14 KB` gzip tighter)
- **Measured production build (`npm run check:bundle`):**
  - Initial JS: **`508,771 B` raw / `146,474 B` gzip** (`-40.8%` vs `859,770 B` baseline)
  - Total JS (all chunks): `874,237 B`
  - `leakedContent`: **`[]`** (0 mock recipes, 0 admin routes, 0 dev auth presets)
  - All heavy routes (`AdminCmsView`, `RecipeDetailView`, `IngredientKitchenView`, `VisionScanPanel`, `PreferencesView`, `FavoritesView`, `ScanHistoryView`, `RecipeCatalogView`, `mockData`, `adminApi`) verified as deferred dynamic chunks.
- **Automated Regression Suite (`2026-12-06`):** `npm run typecheck` PASS, `npm test -- --maxWorkers=2 --minWorkers=1` **29/29 files, 95/95 tests PASS**, `npm run build` PASS, `npm run check:bundle` PASS, `npm run test:api-smoke` **12/12 PASS**, hardcoded hex scan `[]` (0 matches), Chrome 14-view WCAG 2.2 AA & keyboard re-audit PASS (`consoleErrors: []`, `pageErrors: []`).

---

## 4. Explicit Remaining Manual Verification (Carried to Phase 8)

Automated Chrome CDP / DOM / keyboard / Web Vitals checks do **not** replace human assistive-technology or physical-device testing. The following items remain **NOT RUN** and are explicitly tracked for Phase 8 Release QA:
- Manual screen-reader walkthrough with **NVDA** (Windows + Firefox/Chrome) and **VoiceOver** (iOS Safari) covering live regions, combobox autocomplete announcements, Cooking Mode progressbar, and form validation readouts.
- Physical iPhone Safari & Android Chrome UAT (soft keyboard occlusion, notch safe areas, swipe-back navigation, camera capture once the Backend/ML `ingredients_best.pt` + `ultralytics` blocker is resolved).
- Static ESLint + `eslint-plugin-jsx-a11y` CI gate (`npm run lint` — planned in Phase 8 after dependency approval).
