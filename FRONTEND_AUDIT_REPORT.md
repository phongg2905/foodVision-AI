# FRONTEND AUDIT REPORT — FOODVISION AI

**Audit Date:** 2026-12-06  
**Repository Branch:** `feat/gd4-fe-auth-user-admin`  
**Standard Applied:** Universal Frontend Rules v1.0 (`docs/rules/FRONTEND_RULES.md`) + `docs/rules/QUALITY_CHECKLIST.md` + `DESIGN.md` + `.specify/memory/constitution.md`  
**Codebase Scope:** `frontend/src/` (**69** production `.ts`/`.tsx`/`.css` files, **24,216** total lines incl. `mockData.ts`; **25** test/setup files), `frontend/index.html`, `frontend/tailwind.config.js`, `frontend/vite.config.ts`, `frontend/public/recipes/`.  
**Audit Method:** Full static codebase analysis, WCAG 2.2 luminance math, Vite production bundle inspection, live FastAPI + Vite API smoke verification, and live Chrome headless CDP visual/DOM verification (`1440px` & `390px`).

---

## 1. Executive Summary & Baseline Verification

FoodVision AI's frontend has a strong engineering foundation: strict TypeScript (`0` errors, `0` explicit `any`, `0` `console.*` leaks), solid async cancellation/race-condition guards (`useRequestScope`, `useFavoriteMutation`, token-matched `401` handling), a warm Vietnamese culinary editorial identity (`DESIGN.md`), 9 lazy-loaded feature chunks, and `78/78` passing Vitest tests.

However, auditing directly against **Universal Frontend Rules v1.0** uncovered **0 frontend P0 security/data blockers**, **6 P1 high-impact issues** (including a **live UI clipping bug** on the XAI score popover, a **signup confirm-password bypass**, **`~61 KB` of `mockData.ts` + entire `adminApi.ts` leaking into the homepage production bundle**, non-semantic `<button>` navigation, duplicate API calls on mount, and conflicting design-system docs), **8 P2 medium consistency/maintainability issues**, and **4 P3 low polish items**.

### Severity Summary

| Priority | Definition | Count | Highlights |
|---|---|---:|---|
| **P0 — Critical** | Security/privacy breach, data corruption, or broken core flow | **0** *(FE)* | No FE P0 found. *(External BE blocker: local YOLO weights hash mismatch & missing `ultralytics` — tracked separately.)* |
| **P1 — High** | Functional/usability defect, bundle/perf leak, auth form bug, semantic nav gap | **6** | Clipped XAI popover, signup confirm-password skip, mock/admin JS bundle leak, `<button>` nav, conflicting DS docs, duplicate mount fetches |
| **P2 — Medium** | Token/component inconsistency, monoliths, stock image mismatch, a11y border contrast | **8** | 180 hardcoded hexes, 191 raw buttons vs 35 `<Button>`, 1,767-line monolith, 6 Unsplash URLs, `1.33:1` interactive borders, `window.confirm`, URL filter sync, no ESLint |
| **P3 — Low** | Micro-motion polish, redundant font, CSS `!important`, untracked clutter | **4** | 3x `transition-all`, unused `Lora` font, global mobile `!important`, `9.9 MB` stale zip/archive |

### Baseline Verification Results (Executed Live on 2026-12-06)

| Check | Command | Exit / Status | Actual Measured Evidence |
|---|---|---|---|
| Typecheck | `npm run typecheck` (`tsc --noEmit`) | **PASS (0)** | `0` TypeScript errors (`strict: true`, `noUnusedLocals`, `noUnusedParameters`) |
| Unit & Integration Tests | `npm test` (`vitest run`) | **PASS (0)** | **24/24** test files, **78/78** tests passed (Node `ExperimentalWarning: localStorage` logged by runtime; 0 failures) |
| Production Build | `npm run build` (`tsc -b && vite build`) | **PASS (0)** | Built in `6.82s`; CSS `65.55 kB` (`12.43 kB` gzip); no Vite `> 500 kB` chunk warnings |
| Bundle Budget Check | `npm run check:bundle` | **PASS (0)** | Initial JS graph: `577,758 bytes` (`153,859 bytes` gzip, `-32.8%` vs `859.8 kB` baseline); 9 deferred chunks verified |
| Live Read-Only API Smoke | `npm run test:api-smoke` (against live `127.0.0.1:8000`) | **PASS (0)** | `11/11` endpoints passed (`200` public health/recipes/ingredients; `401` on favorites/preferences/scan-sessions & 5 admin endpoints) + alias → `<=15m` recommend → 4-serving detail passed |
| Patch / Whitespace Check | `git diff --check` | **PASS (0)** | `0` whitespace errors (LF/CRLF warning on `frontend/index.html`) |
| Live Browser Visual & DOM Audit | Headless Chrome CDP (`1440px` & `390px`) | **PARTIAL** | `0` horizontal overflow, `0` console/page errors, `0` broken images across Home/Catalog/Kitchen/Detail — **caught `F-P1-01` clipped XAI popover on live Kitchen page** |
| Backend AI Preflight *(out of FE scope)* | `python scripts/check_ai_artifact.py` | **FAIL (1)** | `ingredients_best.pt` is `111,663 B` vs manifest `19,192,410 B`; `ultralytics_installed: false` |
| Lint / Formatter / E2E / A11y Runner | N/A | **NOT RUN** | Not configured in `frontend/package.json` |
| Field Web Vitals / Real iOS & Android UAT / Live Supabase Auth Writes | N/A | **NOT RUN** | Requires staging/production hosting, test credentials and physical devices |

---

## 2. Comprehensive Frontend Architecture & System Survey

### 2.1 Tech Stack & Architecture
- **Stack:** React `18.3.1`, TypeScript `5.7.2`, Vite `6.4.5`, Tailwind CSS `3.4.17`, `lucide-react` `0.468.0`, `@supabase/supabase-js` `2.119.2`.
- **Structure:** Feature-oriented layout under `frontend/src/features/{recipes,search,recommend,vision,auth,user,admin}` + `frontend/src/shared/{api,components,ui,utils}`.
- **Routing & Splitting:** Hand-rolled History API routing in `App.tsx` (`/?tab=...&recipe=...` and `/admin`) with `React.lazy` + `FeatureBoundary` for 9 feature chunks. Entry chunk (`index-*.js`, `204.3 kB`) + `react-vendor` (`143.0 kB`) + `supabase` (`230.5 kB`) load upfront.

### 2.2 Brand Identity & Design System
- **Active Identity (`DESIGN.md`, approved 2026-12-04):** Warm culinary editorial (`#FAF7F2` ivory canvas, `#FFFFFF` surface, `#B54A20` terracotta primary, `#55663B` olive ready/success, `Playfair Display` + `Be Vietnam Pro`). Backoffice `/admin` intentionally uses a denser warm sand palette (`--fv-cms-*-rgb`).
- **Conflict Detected:** Legacy `.impeccable/design.json` (`2026-11-07`) still specifies Fodium/PerfectRecipe coral/emerald tokens (`#B85D51`, `#E8503A`, `#10B981`, `Plus Jakarta Sans`, 5-star cards), and `PRODUCT.md` lines 56 & 67 cite obsolete hexes (`#FFFDFB`, `#F7E8E4`) and a nonexistent `frontend/src/mocks/recipes.mock.ts`.

### 2.3 Color Tokens, Typography, Spacing, Layout & WCAG 2.2 Contrast
- **Tokens:** Single CSS variable source in `frontend/src/index.css` wired to `frontend/tailwind.config.js` via RGB channels (`rgb(var(--fv-*-rgb) / <alpha-value>)`).
- **Token Leakage:** **180** hardcoded hex strings remain in `.tsx`/`.ts` files (136 in Admin CMS, 44 in user features + `index.html`), **345** arbitrary pixel radii across 12 distinct values (e.g. `rounded-[8px]` 126x, `rounded-[10px]` 81x, `rounded-[12px]` 56x, `rounded-[14px]` 19x, `rounded-[6px]` 11x instead of semantic `rounded-chip`/`control`/`card`/`hero`), and **603** arbitrary font-size utilities (`text-[11px]` through `text-[44px]`).
- **Programmatic WCAG 2.2 Luminance Contrast Verification:**
  - All primary text/background pairs **PASS >= 4.5:1**: `ink` on `canvas` (`15.00:1`), `muted` on `surface` (`6.61:1`), `muted` on `canvas` (`6.19:1`), `muted` on `warm` (`5.45:1`), `white` on `primary` (`5.30:1`), `primary` on `canvas` (`4.96:1`), `primary` on `primary-soft` (`4.61:1`), `olive` on `olive-soft` (`5.56:1`), `warning` on `warning-soft` (`5.50:1`), `danger` on `danger-soft` (`6.94:1`), `cms-muted` on `cms-sidebar` (`6.57:1`), `white` on `cms-primary` (`5.38:1`).
  - Interactive UI borders (`>= 3.0:1`): `border-strong` (`#948778`) **PASSES** (`3.50:1` on white, `3.28:1` on canvas), **HOWEVER** `border` (`#E6DED4`) is only **`1.33:1`** on white — failing WCAG 1.4.11 wherever used as the sole visible boundary of interactive buttons/controls.

### 2.4 Component System
- `frontend/src/shared/ui/` provides `Button`, `Badge`, `InlineAlert`, `EmptyState`, `RecipeCardSkeleton`, `ActionToast`/`ToastViewport`, and `FeatureBoundary`.
- **Adoption Gap:** Only **35 `<Button>`** instances vs **191 raw `<button>`** elements across TSX files (~15.5% adoption). Missing shared `<Input>`, `<Select>`, `<Dialog>`, and `<ConfirmDialog>` primitives lead to repeated styling and inconsistent validation/modal behavior across forms and CMS sections.

### 2.5 Navigation & User Flows
- Public spaces (`home`, `kitchen`, `recipes`), personal spaces (`favorites`, `history`, `preferences`), detail overlay (`?tab=...&recipe=<uuid>`), and isolated `/admin` portal.
- Navigation works smoothly with browser `popstate` Back/Forward and unsaved-draft guards (`foodvision:before-navigate`), **but** navigation controls use `<button>` rather than `<a href>`, and `RecipeCatalogView` filters/pagination are not persisted in URL params.

### 2.6 Responsive Design
- Verified `scrollWidth <= innerWidth` across `390px` and `1440px` (plus historical V2 verification at `320px`–`1440px` & `200%` zoom). Safe-area insets (`viewport-fit=cover`, `env(safe-area-inset-*)`) and iOS `16px` input font floor are implemented in `index.css`.
- Relies on broad `@media (max-width: 767px)` `!important` rules forcing `min-width: 44px` on every `<button>`, and `RecommendationCard` clips its score popover due to `overflow-hidden`.

### 2.7 Light / Dark Mode
- Light Mode only (Warm Ivory public + Warm Sand CMS), intentionally documented as an approved scope exception in `DESIGN.md` and `PROJECT_PROFILE.md`.

### 2.8 Animation & Micro-Interaction
- Honors `@media (prefers-reduced-motion: reduce)` globally in `index.css` and explicitly in `HeroImageShowcase.tsx` (pause/play button, hover/focus/tab-visibility pause).
- Three residual `transition-all` occurrences remain; hover/dialog durations are generally within `150–300ms`, though un-tokenized.

### 2.9 State Management
- Appropriately minimal (React `useState`/`useRef`, `AuthContext`, `sessionStorage` draft for kitchen). No extraneous state libraries.
- `App.tsx` (985 lines) acts as a monolithic hub holding routing, kitchen draft, catalog prefetch, favorites, preferences, search query and admin probe state; `AuthContext` runs a registration side effect during render.

### 2.10 API Integration
- Well-structured centralized `client.ts` with `AbortSignal`, typed `ApiClientError`, token-matched `401` expiry detection, and non-replaying write mutations.
- **Gaps:** Static `mockData.ts` + `adminApi.ts` imports in `App.tsx` pull mock & CMS code into the initial entry chunk; `App.tsx` and `IngredientKitchenView.tsx` duplicate ingredient/pantry requests on mount; no explicit `navigator.onLine` offline indicator.

### 2.11 Accessibility
- Strong baseline: skip link (`#main-content`), landmarks, native `<dialog>` for `SiteNavigationDrawer`, `useModalFocus`/`useManagedDialog` focus trapping with `inert` root, roving tabindex on recommendation tabs, `aria-live`-free hero carousel, `role="alert"`/`status` on `InlineAlert`.
- **Gaps:** `<button>` used for links, `AuthModal` double focus timer (`0ms` vs `20ms`), missing `aria-invalid`/`aria-describedby` on auth form errors, `1.33:1` borders on some interactive controls, and unverified screen-reader/physical-device tests.

### 2.12 Performance
- Effective lazy loading of 9 features brought initial JS down `-32.8%` (`577.8 kB` raw / `153.9 kB` gzip). Hero center image & recipe detail main image use `priority` (`loading="eager"`, `fetchpriority="high"`).
- **Major Remaining Opportunity:** Removing static `mockData.ts` (~`61 KB` raw) and `adminApi.ts` (1,048 lines) from `App.tsx` can immediately cut initial entry JS (`204.3 kB`) by another `~30–35%`. Removing unused `Lora` Google Font cuts an unnecessary network font file.

### 2.13 Code Quality
- Clean TypeScript discipline (`0` `any`, `0` `@ts-ignore`, `0` `console.*`, `0` `dangerouslySetInnerHTML`, `0` non-interactive `<div onClick>`).
- **Maintainability Debt:** 8 files exceed 600 LOC (topped by `RecipeDetailView.tsx` at 1,767 LOC and `AdminRecipesSection.tsx` at 1,038 LOC); no ESLint/Prettier configured.

### 2.14 AI Slop Assessment
- **Clean areas:** No fake 5-star reviews or testimonials on Home, no generic SaaS KPI bento dashboard, no purple/cyan neon gradients, no emoji substitutes for UI icons (`0` emoji matches in TSX), plain everyday Vietnamese copy verified by `RedesignAcceptance.test.tsx`.
- **Residual AI-slop / template artifacts found:**
  1. **6 external Unsplash stock photos** still hardcoded in `HomeView.tsx` (4 category cards) and `NewtasteAuthSurface.tsx` (2 auth decorative panels) with no attribution or offline fallback, while **17/20** real seeded recipes remain placeholders.
  2. **Legacy `.impeccable/design.json`** still embeds generic 5-star card snippets and obsolete coral/emerald tokens.
  3. **Untracked `foodvision-redesign/` archive** (~50 stale PNGs + `9.9 MB` `after-v2.zip` + duplicate reports).

---

## 3. Detailed Prioritized Audit Findings

### P0 — Critical

*No P0 security, privacy, data-integrity or broken-core-flow defects were found in `frontend/`.*  
*(Note: Backend AI artifact verification `scripts/check_ai_artifact.py` fails with exit `1` due to `backend/weights/yolo/ingredients_best.pt` mismatch and missing `ultralytics`; this is a Backend/ML release blocker tracked outside frontend code.)*

---

### P1 — High

#### F-P1-01: XAI Score Breakdown Popover on `RecommendationCard` Is Physically Clipped
- **Mô tả vấn đề:** Khi người dùng bấm nút `"Vì sao gợi ý? · X/100"` trên thẻ gợi ý món ăn, popover giải thích 4 tiêu chí MCDA (`w-64`, `absolute right-0 top-full`) bị cắt xén mạnh ở cạnh trái và cạnh dưới bởi chính `overflow-hidden` của thẻ `<article>` cha.
- **File / component liên quan:** `frontend/src/features/recommend/components/RecommendationCard.tsx` (dòng 76, 134–202).
- **Bằng chứng thực tế:** Đo trực tiếp bằng Chrome CDP trên `http://localhost:5173/?tab=kitchen` (`1440px`, thẻ `recommendation-card-dau-hu-sot-ca-chua`): `cardOverflow: "hidden"`, `cardRect: { left: 98, right: 384, bottom: 1367 }`, `popoverRect: { left: 28, right: 284, top: 1176, bottom: 1440 }` → **`clippedLeft: true` (mất 70px bên trái), `clippedBottom: true` (mất 73px phía dưới)**.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §4` ("Avoid ... overlapping controls and clipped text"), `§1` (transparent XAI feedback), `§10`.
- **Mức độ ảnh hưởng:** **Cao** — tính năng XAI giải thích 4 tiêu chí (`TP 14`) bị cắt mất nội dung ngay trên thẻ đầu tiên ở màn hình desktop chuẩn `1440px`.
- **Giải pháp đề xuất:** Bỏ `overflow-hidden` khỏi thẻ `<article>` ngoài cùng (chỉ giữ `overflow-hidden rounded-t-[16px]` ở khung ảnh đầu thẻ), đồng thời căn chỉnh popover theo cạnh trong của thẻ (`left-0 right-auto` hoặc dùng inline disclosure/portal với collision detection + z-index cao hơn header nếu cần).
- **Rủi ro khi thay đổi:** Thấp — cần kiểm tra lại bo góc ảnh đầu thẻ và thứ tự đè giữa các thẻ hàng trên/dưới khi mở popover.

#### F-P1-02: Form Đăng Ký Bỏ Qua Kiểm Tra Xác Nhận Mật Khẩu Khi Để Trống & Thiếu Liên Kết Lỗi ARIA
- **Mô tả vấn đề:** Trong chế độ đăng ký (`mode === 'signup'`), ô `Xác nhận mật khẩu` không có `required`, và điều kiện kiểm tra kiểm định `if (mode === 'signup' && confirmPassword && password !== confirmPassword)` sẽ **bỏ qua kiểm tra** nếu người dùng để trống ô xác nhận mật khẩu. Ngoài ra, các ô input lỗi chưa gắn `aria-invalid` và `aria-describedby`.
- **File / component liên quan:** `frontend/src/features/auth/NewtasteAuthSurface.tsx` (dòng 54–60, 147–224).
- **Bằng chứng thực tế:** `NewtasteAuthSurface.tsx:54` kiểm tra truthy của `confirmPassword` trước khi so sánh với `password`; `NewtasteAuthSurface.tsx:200-208` không có `required`; toàn bộ form không sử dụng `aria-invalid` / `aria-describedby` nối tới `auth-feedback-banner`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §5` ("Forms need persistent labels, appropriate input types, clear required indicators, inline validation, error association"), `§10`.
- **Mức độ ảnh hưởng:** **Cao** — người dùng có thể đăng ký nhầm mật khẩu do gõ sai mà không được kiểm chứng ở bước xác nhận; người dùng screen reader không biết trường nào bị lỗi.
- **Giải pháp đề xuất:** Bắt buộc `confirmPassword` khi `mode === 'signup'` (`required` + kiểm tra `password !== confirmPassword` không phụ thuộc `Boolean(confirmPassword)`), gắn `aria-invalid` và `aria-describedby` liên kết với thông báo lỗi.
- **Rủi ro khi thay đổi:** Thấp — cần rà soát các test hiện có trong `AuthUserAdminFlows.test.tsx` / `AuthSessionRecovery.test.tsx` để đảm bảo kịch bản đăng ký điền đủ `confirmPassword`.

#### F-P1-03: Bundle Trang Chủ Production Rò Rỉ `~61 KB` `mockData.ts`, Toàn Bộ `adminApi.ts` và Preset Dev Auth
- **Mô tả vấn đề:** Dù đã áp dụng `React.lazy` cho 9 feature và đặt `VITE_API_MOCK_MODE=false`, bundle khởi chạy trang chủ `dist/assets/index-*.js` (`204.3 kB`) vẫn nhúng tĩnh toàn bộ dữ liệu mock 3,022 dòng (`mockData.ts`), toàn bộ client quản trị 1,048 dòng (`adminApi.ts`), và danh sách email/UUID tài khoản dev (`DEV_PROFILE_PRESETS`).
- **File / component liên quan:** `frontend/src/App.tsx` (dòng 12–20, 344–466, 513–545), `frontend/src/features/auth/AuthContext.tsx` (dòng 30–52), `frontend/src/shared/api/mockData.ts`, `frontend/src/shared/api/adminApi.ts`.
- **Bằng chứng thực tế:** Kiểm tra trực tiếp file build `dist/assets/index-ByOrtllF.js` (`196,359–204,321 bytes`): chứa chuỗi `MOCK_RECIPES` (`22222222-...`), `MOCK_INGREDIENTS` (`11111111-...`), vùng mock ước tính **`~61,024 bytes` (~31% entry chunk)**, cộng toàn bộ đường dẫn `/admin/audit-logs`, `/admin/ai-models` và `foodvision_dev_auth_session_v1`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §11` ("Avoid ... oversized bundles; lazy-load noncritical content"), `§12` (không đưa cấu trúc nội bộ/dev presets không cần thiết vào bundle public), `§7`.
- **Mức độ ảnh hưởng:** **Cao** — làm phình dung lượng tải trang chủ cho mọi khách vãng lai thêm ~60–75 KB JS không bao giờ chạy ở production, đồng thời lộ sơ đồ endpoint nội bộ CMS & email test trong bundle công khai.
- **Giải pháp đề xuất:** (1) Chỉ `import()` động `mockData.ts` khi `isForceMockMode()` là `true`; (2) tách hàm nhỏ `probeAdminAccess()` hoặc lazy-import `adminApi.ts` chỉ khi `isAuthenticated` (chỉ có token mới probe admin); (3) tách `DEV_PROFILE_PRESETS` sang module động chỉ load khi `isDevEnvironment()` là `true` (Vite tree-shakes hoàn toàn khi `DEV=false`).
- **Rủi ro khi thay đổi:** Trung bình — cần giữ nguyên toàn bộ test chạy dưới `VITE_API_MOCK_MODE=true` và `MODE='test'`; kiểm tra lại `npm run check:bundle`.

#### F-P1-04: Toàn Bộ Điều Hướng Chính và Thẻ Công Thức Dùng `<button>` Thay Vì `<a href>` Ngữ Nghĩa
- **Mô tả vấn đề:** Thanh điều hướng đầu trang, menu drawer, footer và mọi thẻ công thức (`RecipeCard`, `RecommendationCard`, `FavoritesView`) đều sử dụng `<button type="button">` gọi `window.history.pushState` thay vì thẻ liên kết `<a href="...">` chuẩn ngữ nghĩa có chặn mặc định cho SPA routing.
- **File / component liên quan:** `frontend/src/shared/components/AppLayout.tsx` (dòng 75–122, 250–345), `frontend/src/shared/components/SiteNavigationDrawer.tsx` (dòng 201–243), `frontend/src/features/recipes/components/RecipeCard.tsx` (dòng 141–148), `frontend/src/features/recommend/components/RecommendationCard.tsx` (dòng 206–212), `frontend/src/features/user/FavoritesView.tsx` (dòng 279–329).
- **Bằng chứng thực tế:** 100% mục chuyển trang giữa `/`, `/?tab=kitchen`, `/?tab=recipes`, `/?tab=...&recipe=...` và `/admin` là `<button>` không có thuộc tính `href`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §5` ("Use semantic buttons for actions and links for navigation"), `§10` (native semantic controls), `§1` (navigation semantics).
- **Mức độ ảnh hưởng:** **Cao** — người dùng không thể chuột phải *"Mở trong tab mới"*, `Ctrl/Cmd+Click`, bấm chuột giữa hay sao chép liên kết công thức; trình đọc màn hình thông báo sai vai trò là "button" thay vì "link".
- **Giải pháp đề xuất:** Xây dựng một component nhỏ `<AppLink href={...} onNavigate={...}>` dùng `<a href={targetUrl}>`, chỉ `e.preventDefault()` khi là click chuột trái thông thường (không giữ `metaKey`/`ctrlKey`/`shiftKey`/`altKey` và `button === 0`).
- **Rủi ro khi thay đổi:** Trung bình — một số test Vitest dùng `getByRole('button', ...)` cho nav/card cần cập nhật song song sang `getByRole('link', ...)` hoặc giữ `data-testid`.

#### F-P1-05: Xung Đột Tài Liệu Design System Giữa `.impeccable/design.json`, `PRODUCT.md` và `DESIGN.md`
- **Mô tả vấn đề:** Kho mã nguồn tồn tại tài liệu Design System cũ chưa được đồng bộ/thu hồi: `.impeccable/design.json` (`2026-11-07`) mô tả bảng màu Fodium/PerfectRecipe cũ (`#B85D51`, `#E8503A`, `#10B981`, `#FFFDFB`, `#F7E8E4`, font `Plus Jakarta Sans`, thẻ công thức 5 sao giả) và `PRODUCT.md` còn tham chiếu màu cũ `#FFFDFB`/`#F7E8E4` cùng file không tồn tại `frontend/src/mocks/recipes.mock.ts`, mâu thuẫn trực tiếp với `DESIGN.md` (`2026-12-04`) và `frontend/src/index.css`.
- **File / component liên quan:** `.impeccable/design.json` (dòng 1–235), `PRODUCT.md` (dòng 56, 67), `DESIGN.md` (dòng 1–98).
- **Bằng chứng thực tế:** `.codex/hooks.json` chạy `impeccable hook` sau mỗi lần sửa UI, trong khi `.impeccable/design.json` chứa bộ token mâu thuẫn hoàn toàn với `DESIGN.md` và `frontend/src/index.css`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §2` & `§3` (single coherent design system, no conflicting references), `§14`.
- **Mức độ ảnh hưởng:** **Cao** — dễ gây trôi thiết kế (design drift) khi các agent hoặc thành viên mới đọc nhầm `.impeccable/design.json` hoặc hook `impeccable` cảnh báo sai hướng.
- **Giải pháp đề xuất:** Đồng bộ `.impeccable/design.json` theo đúng `DESIGN.md` (`2026-12-04`) hoặc đánh dấu lưu trữ/gỡ bỏ cấu hình cũ, đồng thời cập nhật dòng 56 & 67 của `PRODUCT.md` khớp `frontend/src/index.css` và `frontend/src/shared/api/mockData.ts`.
- **Rủi ro khi thay đổi:** Rất thấp — chỉ chỉnh sửa metadata/tài liệu, không ảnh hưởng runtime.

#### F-P1-06: Gọi Trùng Lặp API Nguyên Liệu/Gia Vị Khi Mở Tủ Bếp & Side-Effect Trong Pha Render Ở `AuthContext`
- **Mô tả vấn đề:** (1) `App.tsx` gọi `searchMainIngredients('', 50, 0)` và `listPantryIngredients()` ngay khi mount ở mọi trang (kể cả Trang chủ `/`), sau đó khi mở `Hôm nay nấu gì?`, `IngredientKitchenView.tsx` tiếp tục tự gọi lại chính 2 API này độc lập → phát sinh request thừa và hai nguồn dữ liệu song song. (2) `AuthContext.tsx` gọi `registerAccessTokenGetter(stableTokenGetter)` trực tiếp trong thân hàm render (`line 203`) thay vì trong `useLayoutEffect`/`useEffect`.
- **File / component liên quan:** `frontend/src/App.tsx` (dòng 350–466), `frontend/src/features/search/IngredientKitchenView.tsx` (dòng 169–200), `frontend/src/features/auth/AuthContext.tsx` (dòng 197–206).
- **Bằng chứng thực tế:** Nhật ký server FastAPI (`task-153`) xác nhận các cặp request lặp đồng thời khi tải `/?tab=kitchen`; kiểm tra mã nguồn cho thấy cả `App.tsx:351-352` và `IngredientKitchenView.tsx:174,187` gọi cùng 2 hàm API không chia sẻ cache/prop; `AuthContext.tsx:203` ghi trực tiếp biến module ngoài trong pha render.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §8` ("Avoid duplicate sources of truth and unnecessary effects"), `§11` ("Avoid unnecessary requests"), `§7` ("Follow hook rules", "deterministic rendering").
- **Mức độ ảnh hưởng:** **Cao** — tăng độ trễ khởi tạo trên mạng di động (đặc biệt khi kết nối Supabase PostgreSQL từ xa) và vi phạm tính thuần khiết render của React 18 Concurrent/StrictMode.
- **Giải pháp đề xuất:** Truyền danh mục `liveMainIngredients` / `livePantryIngredients` (cùng trạng thái tải/lỗi/retry) từ một hook chia sẻ duy nhất hoặc chỉ tải tại `App.tsx` khi cần (lazy trigger cho kitchen/starter preset), không để `IngredientKitchenView` tải lại khi đã có dữ liệu; chuyển đồng bộ token getter sang cơ chế an toàn không mutate module state trong pha render.
- **Rủi ro khi thay đổi:** Trung bình — cần giữ nguyên khả năng test độc lập của `IngredientKitchenView.test.tsx` (fallback tự tải khi dùng standalone không truyền prop).

---

### P2 — Medium

#### F-P2-01: 180 Giá Trị Màu Hex Cứng, 345 Bo Góc Tùy Ý & 603 Cỡ Chữ Tùy Ý Rải Rác Trong Code Feature
- **Mô tả vấn đề:** Dù đã chuẩn hóa `--fv-*` và `--fv-cms-*` trong `index.css` và `tailwind.config.js`, vẫn còn lượng lớn giá trị hardcoded chưa dùng token semantic, tập trung mạnh ở 6 file Admin CMS (`136/180` hex) và một số lớp phụ ở user features (`44/180` hex), cùng `12` kích cỡ bo góc tùy ý và `15+` cỡ chữ tùy ý.
- **File / component liên quan:** `AdminRecipesSection.tsx` (40 hex), `AdminIngredientsSection.tsx` (27), `AdminAIModelsSection.tsx` (24), `AdminCmsView.tsx` (19), `AdminNutritionTagsSection.tsx` (15), `AdminAuditLogsSection.tsx` (11), `PreferencesView.tsx` (7), `BoundingBoxStage.tsx` (7), `IngredientKitchenView.tsx` (6), `RecipeDetailView.tsx` (5), `ScanHistoryView.tsx` (4), `RecommendationCard.tsx` (4), `frontend/index.html:15` (`bg-[#FAF7F2] text-[#24211D]`).
- **Bằng chứng thực tế:** Quét tĩnh toàn bộ `frontend/src/`: **180** hex match trên 20 file (VD: `#C6B199`, `#FFFDF9`, `#DED0BC`, `#8F2D0A`, `#ECE3D5`, `#2F3B1E`, `#8FA373`, `#CFC3B4`), **345** `rounded-[*px]` (`8px` 126x, `10px` 81x, `12px` 56x, `16px` 40x, `14px` 19x, `6px` 11x, `20px` 4x, `24px` 4x, `18px`/`9px`/`5px`/`4px`), **603** `text-[*px]` (`13px` 112x, `13.5px` 111x, `12px` 68x, `14px` 67x, `12.5px` 63x...).
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §3` ("Avoid arbitrary color, spacing, radius and z-index values in feature code").
- **Mức độ ảnh hưởng:** **Trung bình** — khó bảo trì đồng bộ giao diện, đặc biệt ở CMS và khi cần điều chỉnh contrast/spacing hệ thống.
- **Giải pháp đề xuất:** Mở rộng token `--fv-cms-input-bg`, `--fv-cms-divider`, `--fv-cms-danger-*` trong `index.css` + map Tailwind `cms-*`; thay dần `rounded-[8px]`/`[12px]`/`[16px]`/`[24px]` bằng `rounded-chip`/`control`/`card`/`hero`; chuẩn hóa thang chữ semantic giảm bớt các cỡ lẻ `.5px` không cần thiết.
- **Rủi ro khi thay đổi:** Thấp nếu làm theo từng module và so sánh screenshot trước/sau.

#### F-P2-02: Mức Độ Tái Sử Dụng Shared Primitives Thấp, Thiếu Primitives Form/Dialog & Trùng Lặp Helper
- **Mô tả vấn đề:** Các màn feature tự viết lại phần lớn nút bấm, ô input/select, khung modal và bản đồ nhãn ẩm thực thay vì dùng component dùng chung; tồn tại 2 hook quản lý dialog (`useModalFocus` và `useManagedDialog`) khiến `AuthModal` bị nhảy focus 2 lần (`0ms` từ `useModalFocus` → `20ms` từ `headingRef.focus()`).
- **File / component liên quan:** `frontend/src/shared/ui/index.tsx`, `AuthModal.tsx:16,29-31`, `VisionScanPanel.tsx:42,93-109`, `RecipeDetailView.tsx:151`, `RecipeCard.tsx:59`, `RecipeDetailView.tsx:56`, `RecommendationCard.tsx:23`, `FavoritesView.tsx:32`, `RecipeFilterBar.tsx:21`.
- **Bằng chứng thực tế:** Toàn codebase có **191 thẻ `<button>` viết tay** so với chỉ **35 lần dùng `<Button>`** (`15.5%`); `CUISINE_LABELS`/`CUISINE_BADGE_MAP`/`CUISINE_OPTIONS` bị lặp lại ở **5 file**; `AuthModal`, `VisionScanPanel`, `CookingMode` tự gắn `keydown Escape` thủ công thay vì dùng `useManagedDialog`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §5` ("Reuse accessible primitives... avoid duplicated components"), `§7` ("extract repeated meaningful behavior"), `§10`.
- **Mức độ ảnh hưởng:** **Trung bình** — tăng công bảo trì, dễ lệch chiều cao chạm/focus/trạng thái disabled giữa các màn.
- **Giải pháp đề xuất:** Bổ sung `Input`, `Select`, `ConfirmDialog` và `shared/utils/cuisineLabels.ts`; chuẩn hóa toàn bộ modal về `useManagedDialog` (bỏ double focus timer ở `AuthModal`); chuyển dần các nút hành động chính/phụ sang `<Button>`.
- **Rủi ro khi thay đổi:** Trung bình — cần giữ nguyên toàn bộ `data-testid` và `aria-label` để không gãy 78 test hiện có.

#### F-P2-03: Các Component Nguyên Khối Quá Lớn (Monolithic Components > 750–1,767 Dòng)
- **Mô tả vấn đề:** Nhiều màn hình cốt lõi gom quá nhiều trách nhiệm UI, state, modal và form vào một file duy nhất, gây khó review, khó tái sử dụng và tăng nguy cơ re-render dư thừa.
- **File / component liên quan:** `RecipeDetailView.tsx` (**1,767** dòng), `adminApi.ts` (**1,048** dòng), `AdminRecipesSection.tsx` (**1,038** dòng), `App.tsx` (**985** dòng), `RecommendationResultsView.tsx` (**938** dòng), `PreferencesView.tsx` (**937** dòng), `IngredientKitchenView.tsx` (**802** dòng), `VisionScanPanel.tsx` (**783** dòng).
- **Bằng chứng thực tế:** Thống kê dòng trực tiếp từ `frontend/src/`: riêng 8 file đứng đầu chiếm **8,298 dòng** (~39% toàn bộ mã nguồn sản phẩm trừ `mockData.ts`). Riêng `RecipeDetailView.tsx` gộp 7 phần: overview, bộ đổi khẩu phần, checklist nguyên liệu, danh sách bước, Cooking Mode modal toàn màn hình, khối dinh dưỡng 2 tầng USDA, và form đánh giá sao.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §7` ("Keep components cohesive; explicit boundaries between UI and business logic").
- **Mức độ ảnh hưởng:** **Trung bình** — tốc độ sửa lỗi chậm, khó cô lập test đơn vị cho từng khối chức năng con (VD: Cooking Mode tách khỏi USDA nutrition).
- **Giải pháp đề xuất:** Tách theo ranh giới nghiệp vụ rõ ràng theo từng phase: tách `CookingModeModal.tsx`, `RecipeNutritionSection.tsx`, `RecipeFeedbackForm.tsx` khỏi `RecipeDetailView.tsx`; tách `useAppRouting.ts` khỏi `App.tsx`; tách phần mock của `adminApi.ts` ra file riêng.
- **Rủi ro khi thay đổi:** Trung bình — refactor thuần cấu trúc, cần khóa bằng bộ test hồi quy 78 tests hiện có.

#### F-P2-04: Còn 6 Ảnh Stock Unsplash Ngoài Trong UI Sản Phẩm, 17/20 Món Chưa Có Ảnh & 1 Ảnh Thừa Chưa Khớp Slug
- **Mô tả vấn đề:** Dù chính sách `DESIGN.md`/`CREDITS.md` yêu cầu ảnh thật có nguồn/giấy phép rõ ràng, UI vẫn đang nhúng trực tiếp **6 URL `images.unsplash.com`** không có fallback cục bộ/ghi nguồn trong `CREDITS.md`; ngược lại **17/20** công thức seed hiện tại chỉ hiển thị khung placeholder và file `dau-hu-nhoi-thit-sot-ca-chua.jpg` không khớp món nào trong dữ liệu seed.
- **File / component liên quan:** `frontend/src/features/recipes/HomeView.tsx` (dòng 51, 59, 67, 75), `frontend/src/features/auth/NewtasteAuthSurface.tsx` (dòng 315, 322), `frontend/src/shared/utils/recipePhotoCredits.ts` (dòng 14–18), `frontend/public/recipes/dau-hu-nhoi-thit-sot-ca-chua.jpg`.
- **Bằng chứng thực tế:** Kiểm tra API trực tiếp `GET /api/v1/recipes` & `supabase/seed.sql`: chỉ 3 slug (`dau-hu-sot-ca-chua`, `canh-ca-chua-trung`, `bo-xao-ot-chuong-hanh-tay`) khớp ảnh cục bộ; `dau-hu-nhoi-thit-sot-ca-chua` chỉ tồn tại trong `RecipePhotoCredits.test.tsx`; 6 thẻ `<img>` ở `HomeView` và `NewtasteAuthSurface` gọi thẳng CDN Unsplash.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §2` ("Use authentic, licensed, relevant imagery... avoid unrelated stock photos"), `§11`, `§12` (external third-party asset dependency).
- **Mức độ ảnh hưởng:** **Trung bình** — trải nghiệm thị giác thiếu nhất quán (thẻ danh mục có ảnh ngoài sắc nét trong khi 17/20 thẻ món ăn trống), có nguy cơ ảnh gãy nếu CDN bên ngoài bị chặn/offline.
- **Giải pháp đề xuất:** Thay 6 ảnh Unsplash ở `HomeView` và `NewtasteAuthSurface` bằng tài nguyên cục bộ đã xác minh giấy phép (tái dùng bộ ảnh món Việt tuyển chọn hoặc ảnh riêng trong `public/` có ghi trong `CREDITS.md`); tiếp tục bổ sung ảnh thật cho 17 món còn lại qua CMS `/admin` (có nguồn/license chuẩn) và làm rõ việc giữ hay gỡ `dau-hu-nhoi-thit-sot-ca-chua.jpg`.
- **Rủi ro khi thay đổi:** Thấp — cần giữ đúng tỷ lệ khung và không làm tăng JS bundle.

#### F-P2-05: Viền Một Số Control Tương Tác Chưa Đạt Tương Phản `3:1` & Thứ Tự `z-index` Chưa Chuẩn Hóa
- **Mô tả vấn đề:** (1) Một số nút tương tác đang dùng `border-border` (`#E6DED4`, tương phản chỉ **`1.33:1`** trên `#FFFFFF`) thay vì `border-border-strong` (`#948778`, **`3.50:1`**). (2) Hệ thống `z-index` dùng rải rác `z-10`, `z-20`, `z-30`, `z-40`, `z-50`, `z-60` (CSS), `z-[100]` không có quy ước tập trung — cụ thể cả Header sticky (`AppLayout.tsx:72`) lẫn score popover (`RecommendationCard.tsx:162`) đều đang dùng `z-30`.
- **File / component liên quan:** `RecommendationCard.tsx:147,162`, `RecipeDetailView.tsx:848-860`, `AuthModal.tsx:64`, `NewtasteAuthSurface.tsx:257`, `AppLayout.tsx:72`, `ActionToast.tsx:7`, `index.css:251`.
- **Bằng chứng thực tế:** Tính độ tương phản WCAG 2.2: `#E6DED4` trên `#FFFFFF` = `1.33:1` (< `3.0:1`); quét `z-*` cho thấy 7 mức z-index phân tán trên 17 file mà không khai báo trong `index.css`/`tailwind.config.js`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §3` ("Use a documented layer order for sticky navigation, dropdowns, dialogs and notifications"), `§10` ("applicable UI boundaries and meaningful graphics 3:1").
- **Mức độ ảnh hưởng:** **Trung bình** — nút có nền gần trùng bề mặt khó nhận diện ranh giới với người thị lực kém; nguy cơ đè lớp sai giữa popover và sticky header khi cuộn trang.
- **Giải pháp đề xuất:** Đổi viền các nút tương tác từ `border-border` sang `border-border-strong`; định nghĩa thang z-index chuẩn tại `index.css` / `tailwind.config.js` (`sticky: 30`, `dropdown: 40`, `drawer: 50`, `modal: 60`, `toast: 70`) và áp dụng thống nhất.
- **Rủi ro khi thay đổi:** Thấp.

#### F-P2-06: Dùng `window.confirm()` Chặn Luồng Trình Duyệt & Thiếu Trạng Thái Offline Tường Minh
- **Mô tả vấn đề:** (1) Cảnh báo rời form có thay đổi chưa lưu đang gọi `window.confirm(...)` gốc của trình duyệt, không thể tạo kiểu theo Design System và dễ bị chặn trong một số webview/nhúng. (2) Ứng dụng chưa lắng nghe `online`/`offline` để thông báo rõ khi mất mạng (hiện người dùng chỉ biết sau khi request thất bại).
- **File / component liên quan:** `frontend/src/features/user/PreferencesView.tsx:132`, `frontend/src/shared/utils/useUnsavedChanges.ts:12`, `frontend/src/shared/components/AppLayout.tsx`.
- **Bằng chứng thực tế:** Tìm kiếm tĩnh xác nhận 2 điểm gọi `window.confirm` và `0` điểm lắng nghe sự kiện `offline`/`navigator.onLine`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §5` (accessible dialogs), `§9` ("MUST evaluate ... offline ... unsaved changes").
- **Mức độ ảnh hưởng:** **Trung bình** — trải nghiệm rời trang thiếu đồng nhất; người dùng mất kết nối trong bếp không nhận được phản hồi kịp thời.
- **Giải pháp đề xuất:** Thay `window.confirm` bằng `ConfirmDialog` dùng `useManagedDialog` (trả về Promise); thêm banner trạng thái nhẹ (`role="status"`) trong `AppLayout` khi `navigator.onLine === false`.
- **Rủi ro khi thay đổi:** Trung bình — `before-navigate` event hiện đang đồng bộ (`cancelable: true`), khi chuyển sang dialog bất đồng bộ cần thiết kế flow xác nhận cho cả `popstate` và chuyển tab.

#### F-P2-07: Bộ Lọc & Phân Trang Kho Công Thức Chưa Đồng Bộ Lên URL
- **Mô tả vấn đề:** Khi lọc nền ẩm thực (`VN`/`EU`/`US`), thời gian tối đa (`<= 15p`), từ khóa tìm kiếm hoặc sang trang 2 tại `/?tab=recipes`, các tham số này chỉ lưu trong `useState` nội bộ của `RecipeCatalogView`, không phản ánh lên URL.
- **File / component liên quan:** `frontend/src/features/recipes/RecipeCatalogView.tsx` (dòng 44–62, 135–152), `frontend/src/App.tsx` (dòng 166–188).
- **Bằng chứng thực tế:** `buildRouteUrl()` ở `App.tsx:166-188` chỉ ghi `tab` và `recipe`, không đọc/ghi `q`, `cuisine`, `max_minutes`, `page`. Tải lại trang làm mất toàn bộ bộ lọc đang áp dụng.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §1` ("Preserve filters"), `§8` ("URL params for shareable filters").
- **Mức độ ảnh hưởng:** **Trung bình** — mất bộ lọc khi F5, không thể chia sẻ đường dẫn kết quả lọc hoặc quay lại đúng trang kết quả sau khi tải lại.
- **Giải pháp đề xuất:** Đọc/ghi các query params tùy chọn (`q`, `cuisine`, `max`, `page`) bằng `history.replaceState` khi người dùng lọc ở tab `recipes`.
- **Rủi ro khi thay đổi:** Thấp — không ảnh hưởng API contract, cần đảm bảo không xung đột với `popstate` khi quay lại từ `RecipeDetailView`.

#### F-P2-08: Chưa Có Công Cụ Lint (`ESLint`), Format (`Prettier`) & Kiểm Thử Tự Động A11y / E2E
- **Mô tả vấn đề:** `frontend/package.json` chưa có script `lint`, chưa cài `eslint` / `eslint-plugin-react-hooks` / `eslint-plugin-jsx-a11y`, và chưa có harness E2E/visual regression (Playwright) để phát hiện tự động các lỗi như hook side-effect, thiếu `aria-invalid`, hay clipping CSS.
- **File / component liên quan:** `frontend/package.json` (dòng 6–36).
- **Bằng chứng thực tế:** `frontend/package.json` chỉ có `dev`, `build`, `typecheck`, `check:bundle`, `test:api-smoke`, `test`, `test:watch`, `preview`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §13` ("Run relevant typecheck, lint, unit/integration tests and production build"), `§10`.
- **Mức độ ảnh hưởng:** **Trung bình** — phụ thuộc vào kiểm tra thủ công để bắt vi phạm React Hooks, A11y và layout regression.
- **Giải pháp đề xuất:** Xin phê duyệt cài đặt `eslint`, `@typescript-eslint/*`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y` (devDependencies) ở Phase 8 và thêm script `npm run lint`; tùy chọn thêm Playwright cho smoke E2E + visual regression.
- **Rủi ro khi thay đổi:** Thấp (chỉ là devDependencies, không tăng production bundle; cần sự đồng ý của chủ dự án trước khi cài gói mới).

---

### P3 — Low

#### F-P3-01: Sử Dụng `transition-all` Ở 3 Vị Trí
- **Mô tả vấn đề:** Dùng `transition-all` thay vì chỉ định rõ thuộc tính (`transition-[width]`, `transition-colors`, `transition-transform`).
- **File / component liên quan:** `RecipeDetailView.tsx:544`, `HeroImageShowcase.tsx:251`, `BoundingBoxStage.tsx:93`.
- **Bằng chứng thực tế:** Quét tĩnh tìm thấy đúng 3 vị trí `transition-all`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §6` ("Prefer transform and opacity when suitable; avoid blanket transition: all").
- **Mức độ ảnh hưởng:** **Thấp**.
- **Giải pháp đề xuất:** Thay bằng `transition-[width]`, `transition-[width,background-color]`, `transition-[border-color,background-color,box-shadow]`.
- **Rủi ro khi thay đổi:** Rất thấp.

#### F-P3-02: Tải Thừa Font Google `Lora` & Preconnect `images.unsplash.com` Trong `index.html`
- **Mô tả vấn đề:** `index.html` tải 3 họ font (`Be Vietnam Pro`, `Lora`, `Playfair Display`) dù `Playfair Display` luôn là font serif chính và `Lora` chỉ đứng làm fallback; đồng thời giữ `preconnect` tới `images.unsplash.com`.
- **File / component liên quan:** `frontend/index.html` (dòng 9–13).
- **Bằng chứng thực tế:** `index.html:11` chứa `family=Be+Vietnam+Pro...&family=Lora:wght@600;700&family=Playfair+Display:wght@600;700`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §3` & `§11` (optimize fonts & network hints).
- **Mức độ ảnh hưởng:** **Thấp** — tốn thêm yêu cầu CSS/WOFF2 font không cần thiết.
- **Giải pháp đề xuất:** Bỏ `Lora` khỏi Google Fonts URL (giữ `Georgia, serif` làm fallback hệ thống) và gỡ `preconnect` Unsplash sau khi thay 6 ảnh Unsplash ở `F-P2-04`.
- **Rủi ro khi thay đổi:** Rất thấp.

#### F-P3-03: Quy Tắc `!important` Toàn Cục Trên Mobile Cho Mọi `<button>` Trong `index.css`
- **Mô tả vấn đề:** Quy tắc `@media (max-width: 767px)` ép `min-height: 44px !important` và `min-width: 44px !important` lên mọi phần tử `<button>` toàn cục, buộc các nút phụ nhỏ (như nút xóa trong chip nguyên liệu hoặc nút đóng gọn) phình kích thước hoặc khó tùy chỉnh cục bộ.
- **File / component liên quan:** `frontend/src/index.css` (dòng 186–192).
- **Bằng chứng thực tế:** `index.css:186-192`: `:where(button, summary, a[href]) { min-height: 44px !important; } button { min-width: 44px !important; }`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §3` & `§4`.
- **Mức độ ảnh hưởng:** **Thấp** — tăng kích thước chạm mobile tốt về mục đích, nhưng cách triển khai bằng `!important` toàn cục thiếu tinh tế.
- **Giải pháp đề xuất:** Gỡ `!important` sau khi các component nút/chip dùng chung đã tự định nghĩa vùng chạm chuẩn (`>= 44px` hoặc hit-area mở rộng `after:` cho chip nhỏ).
- **Rủi ro khi thay đổi:** Trung bình — cần đo lại touch target trên mobile `360px`/`390px` sau khi bỏ quy tắc toàn cục.

#### F-P3-04: Tồn Đọng Kho Lưu Trữ Ảnh Cũ & File Nén Lớn Chưa Theo Dõi Trong Working Tree
- **Mô tả vấn đề:** Thư mục gốc và `foodvision-redesign/` đang chứa file nén `after-v2.zip` (`9.9 MB`), ~50 ảnh PNG đã cũ (chụp từ 28/11 trước bản sửa 05/12 & 06/12) và 2 cặp file báo cáo trùng tên (`REDESIGN_REPORT.md`, `REDESIGN_V2_REPORT.md`).
- **File / component liên quan:** `foodvision-redesign/after-v2.zip`, `foodvision-redesign/after/`, `foodvision-redesign/after-v2/`, `REDESIGN_REPORT.md`, `REDESIGN_V2_REPORT.md`.
- **Bằng chứng thực tế:** `git status -uall` liệt kê 60+ file untracked trong `foodvision-redesign/`; `after-v2.zip` nặng `9,903,564 bytes`.
- **Rule đang bị vi phạm:** `FRONTEND_RULES.md §7` & `§14` (repository hygiene).
- **Mức độ ảnh hưởng:** **Thấp** — làm phình lịch sử Git nếu bị commit nhầm.
- **Giải pháp đề xuất:** Loại bỏ `after-v2.zip` và thống nhất tài liệu giữ lại trước khi commit (cần chủ dự án xác nhận trước khi xóa bất kỳ file nào).
- **Rủi ro khi thay đổi:** Thấp (chỉ thực hiện khi chủ dự án duyệt).

---

## 4. Baseline Status Against `QUALITY_CHECKLIST.md`

| Checklist Area | Baseline Status | Evidence / Notes |
|---|---|---|
| Acceptance criteria & workflows preserved | **PASS** | `78/78` Vitest + `11/11` live API smoke passed |
| Brand, tokens, typography, spacing consistent | **FAIL (P2)** | `180` hexes, `345` arbitrary radii, `603` arbitrary font sizes, stale `.impeccable/design.json` |
| No placeholder / unrelated stock content | **FAIL (P2)** | `6` external Unsplash URLs remain; `17/20` seeded recipes lack curated photos |
| Themes, responsive widths & real screenshots | **PARTIAL** | `1440px`/`390px` verified in Chrome (caught `F-P1-01` popover clipping); physical iOS/Android UAT `NOT RUN` |
| Loading, empty, error, success, offline, permission states | **PARTIAL** | Strong loading/empty/error/401/403/unsaved handling; explicit `offline` indicator missing (`F-P2-06`) |
| Forms validate, associate errors & block duplicates | **FAIL (P1)** | Signup confirm-password skip & missing `aria-invalid`/`aria-describedby` (`F-P1-02`) |
| Keyboard, focus, contrast, reduced motion | **PARTIAL** | Text contrast PASS, reduced motion PASS; `1.33:1` control borders (`F-P2-05`), `<button>` nav (`F-P1-04`), AuthModal double focus (`F-P2-02`) |
| No overflow, clipping or inaccessible interactions | **FAIL (P1)** | `RecommendationCard` score popover clipped by `overflow-hidden` (`F-P1-01`) |
| Shared components & architecture reused | **PARTIAL** | `35` `<Button>` vs `191` raw `<button>`, 8 files > 600 LOC (`F-P2-02`, `F-P2-03`) |
| API contract, auth, cache, bundle hygiene | **PARTIAL** | Contract & RBAC solid; `mockData.ts` + `adminApi.ts` leak into entry JS (`F-P1-03`), duplicate mount fetches (`F-P1-06`) |
| No console errors / leaked listeners | **PASS** | `0` console errors in Chrome; `0` `console.*` calls in `src/` |
| Typecheck, lint, tests, build run | **PARTIAL** | Typecheck/Tests/Build/Bundle/Smoke **PASS**; Lint **NOT RUN** (ESLint not installed — `F-P2-08`) |
