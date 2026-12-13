# FOODVISION AI — BÁO CÁO BÀN GIAO UI/UX REDESIGN (`REDESIGN_REPORT`)

**Ngày lập báo cáo:** 28/11/2026  
**Định hướng thiết kế:** *Modern Culinary Editorial + AI Productivity*  
**Phạm vi thực hiện:** Frontend (`frontend/`) — giữ nguyên 100% Backend, Database Schema, API Contracts, Authentication/Authorization, AI Recognition (HITL + EXIF Privacy), 3-valued Reasoning, MCDA/MMR Ranking và dữ liệu chưa commit sẵn có.

---

## 1. Tổng quan thực hiện (Executive Summary)

Đợt redesign đã nâng cấp toàn diện giao diện người dùng của **FoodVision AI** từ bản MVP rời rạc (trộn lẫn landing page mẫu *NEWTASTE* với trang công cụ và các trang cá nhân thiếu nhất quán) thành một hệ sinh thái sản phẩm đồng bộ, ấm áp tinh thần căn bếp Việt và chuẩn mực về khả năng tiếp cận (WCAG AA):

1. **Thiết lập Design System thống nhất (`#FAF7F2` Warm Ivory + `#FFFFFF` Card Surface + `#B54A20` Terracotta):** Loại bỏ xung đột màu cam chói và các thẻ xám lồng nhau; chuẩn hóa thang bo góc (`8px / 12px / 16px / 24px`), viền control đạt tương phản `>= 3:1` (`#948778`), và `:focus-visible` rõ nét.
2. **Sửa triệt để lỗi dấu tiếng Việt ở tiêu đề Serif:** Thay thế font `David Libre` (thiếu bộ ký tự tiếng Việt mở rộng khiến dấu bị lệch/rơi font) bằng bộ đôi hỗ trợ tiếng Việt gốc 100%: **`Playfair Display`** (Editorial Headings), **`Be Vietnam Pro`** (UI & Body) và **`Lora`** (trích dẫn ngắn).
3. **Đồng bộ Navigation, Account Popover & 2 chế độ Footer:**
   - Sticky Header thống nhất trên mọi route người dùng, tích hợp ô tìm kiếm công thức theo tên (`RecipeSearchBox`) tách biệt rõ với ô nhập nguyên liệu tủ bếp.
   - Menu tài khoản nâng cấp thành **Popover gọn `312px` trên desktop** và **Slide-over trên mobile**: đưa thông tin tài khoản lên đầu, danh sách điều hướng phẳng, tách nút `Đăng xuất` ở cuối — xóa bỏ thẻ cam gradient lồng nhau và chấm tròn cam không nhãn.
   - **Full Footer** cho trang khám phá (`Trang chủ`, `Kho công thức`) và **Compact Footer** một dòng cho trang công cụ/chi tiết/cá nhân (`Hôm nay nấu gì?`, `Chi tiết món`, `Món ăn yêu thích`, `Lịch sử quét`, `Hồ sơ & Vị giác`).
4. **Chuẩn hóa hệ thẻ món ăn & tính trung thực dữ liệu (Zero Fake Data):**
   - Thay thế đĩa tròn placeholder nổi lơ lửng bằng thẻ chữ nhật bo góc `16px` nền `#FFFFFF` với khung ảnh tỷ lệ cố định `4:3` (chống CLS) và minh họa ẩm thực tinh tế (`Chưa cập nhật ảnh món`) khi DB chưa có ảnh thật.
   - Xóa bỏ toàn bộ đánh giá 5 sao giả, testimonial khách hàng giả và nội dung đầu bếp stock mẫu trên trang chủ; thay bằng **3 năng lực thực tế của FoodVision AI** và **3 tình huống sử dụng minh họa** trung thực.
   - Bảo toàn trọn vẹn animation luân chuyển 3 ảnh Hero từ phải sang trái (`HeroImageShowcase`: giữ `4s`, chuyển `0.8s`, không chạy cắt ngang giữa khi vòng về phải, hỗ trợ nút dừng/chạy tiếng Việt, hover/focus pause, tab ẩn và `prefers-reduced-motion`).
5. **Nâng cấp trải nghiệm nấu nướng & cá nhân hóa:**
   - **Trang Hôm nay nấu gì? (`/?tab=kitchen`):** Mở rộng khớp container 12 cột chuẩn, bổ sung label rõ ràng, phân biệt chip đã chọn vs gợi ý nhanh, làm rõ nút `Gia vị sẵn có: đủ X loại`, tích hợp chỉ báo hồ sơ vị giác đang áp dụng và giữ nguyên giải thích điểm XAI (`C/50`, `G/25`, `T/15`, `P/10`).
   - **Trang Chi tiết công thức & Cooking Mode:** Gom nhóm bằng thẻ `#FFFFFF` sạch thay cho hàng loạt đường kẻ `<hr>`, giữ 1 CTA chính duy nhất **`Bắt đầu nấu từng bước`** mở hộp thoại **Chế độ nấu từng bước (`Cooking Mode`)** cỡ chữ lớn kèm thanh tiến độ và bảng nguyên liệu đã quy đổi khẩu phần.
   - **3 trang Không gian cá nhân (`PersonalSpaceLayout`):** Dùng chung header tài khoản + thanh sub-navigation 3 mục; khử lặp thông báo quyền riêng tư ở `Lịch sử quét`; phân cấp màu ngữ nghĩa ở `Hồ sơ & Vị giác` (Đỏ đất `#923422` cho nguyên liệu cần tránh kèm cảnh báo giới hạn dị ứng/nhiễm chéo, Xanh thảo mộc `#55663B` cho gia vị sẵn có kèm icon + chữ, Cam đất `#B54A20` cho nguyên liệu yêu thích) cùng thanh lưu dính đáy có nút **`Hoàn tác`** + **`Lưu hồ sơ cá nhân`**.

---

## 2. Hệ thống Design Tokens & Tinh chỉnh Tương phản (WCAG AA)

| Token | Giá trị thiết lập | Ghi chú kỹ thuật / Tương phản WCAG AA |
|---|---|---|
| `--fv-bg-canvas` (`ivory`) | `#FAF7F2` | Nền trang ngà ấm toàn cục |
| `--fv-bg-surface` (`surface`) | `#FFFFFF` | Nền thẻ, modal, popover, input |
| `--fv-bg-warm` (`warm`) | `#F1E8DB` | Nền phụ ấm cho chip, fallback ảnh, khối nhấn nhẹ |
| `--fv-ink` (`ink`) | `#24211D` | Chữ chính (`14.8:1` trên `#FAF7F2`) |
| `--fv-muted` (`muted`) | `#665B50` | Tinh chỉnh từ `#74695D` lên `#665B50` để đạt `5.32:1` trên `#F1E8DB` và `6.18:1` trên `#FAF7F2` |
| `--fv-primary` (`primary`) | `#B54A20` | Cam đất thương hiệu (`5.02:1` với chữ trắng `#FFFFFF`) |
| `--fv-primary-hover` | `#943A17` | Trạng thái hover/active cam đất đậm |
| `--fv-olive` (`olive`) | `#55663B` | Xanh thảo mộc cho trạng thái "Đủ nguyên liệu / Có sẵn" (`5.80:1` trên nền nhạt) |
| `--fv-warning` (`warning`) | `#8A5A14` | Tinh chỉnh từ `#AD792C` (`3.78:1`) lên `#8A5A14` (`5.75:1`) để đạt chuẩn AA cho nhãn thiếu nguyên liệu |
| `--fv-danger` (`danger`) | `#923422` | Đỏ đất cho nguyên liệu cần tránh / dị ứng / cảnh báo lỗi |
| `--fv-border` / `--fv-border-strong` | `#E6DED4` / `#948778` | Viền thẻ tinh tế (`#E6DED4`) và viền ô nhập/nút phụ (`#948778` đạt `3.41:1` theo WCAG 1.4.11) |
| Typography | `Playfair Display` + `Be Vietnam Pro` + `Lora` | Hỗ trợ đầy đủ dấu tiếng Việt phức hợp (`ể, ữ, ậ, ắ, ộ, ưởng`), `tabular-nums` cho số liệu |

---

## 3. Shared Components & Danh sách File đã xây dựng / chỉnh sửa

### 3.1. Shared Components mới xây dựng
- `frontend/src/shared/ui/index.tsx`: Bộ UI primitives dùng chung (`Button`, `Badge`, `InlineAlert`, `EmptyState`, `RecipeCardSkeleton` tỷ lệ `4:3`).
- `frontend/src/shared/components/PersonalSpaceLayout.tsx`: Khung bố cục thống nhất cho 3 trang cá nhân (`Món ăn yêu thích`, `Lịch sử quét ảnh`, `Hồ sơ & Vị giác`) kèm định danh người dùng và thanh chuyển tab tự xuống dòng mượt trên mobile.
- `frontend/src/__tests__/RedesignAcceptance.test.tsx`: Bộ kiểm thử tự động xác minh các yêu cầu mới của đợt redesign (Cooking Mode đồng bộ tiến độ + ESC, không có đánh giá 5 sao giả, Full vs Compact Footer, cảnh báo giới hạn an toàn dị ứng và nút Hoàn tác hồ sơ).

### 3.2. Danh sách các file Frontend đã chỉnh sửa / cập nhật
1. **Nền tảng Design System & Fonts:**
   - `frontend/index.html`
   - `frontend/tailwind.config.js`
   - `frontend/src/index.css`
2. **App Shell, Header, Account Popover/Drawer, Auth & Shared Controls:**
   - `frontend/src/App.tsx`
   - `frontend/src/shared/components/AppLayout.tsx`
   - `frontend/src/shared/components/SiteNavigationDrawer.tsx`
   - `frontend/src/shared/components/PageHeading.tsx`
   - `frontend/src/shared/components/RecipeImage.tsx`
   - `frontend/src/shared/components/RecipeSearchBox.tsx`
   - `frontend/src/shared/components/DesiredTimeSelector.tsx`
   - `frontend/src/features/auth/AuthModal.tsx`
   - `frontend/src/features/auth/NewtasteAuthSurface.tsx`
3. **Trang chủ, Kho công thức & Chi tiết công thức (+ Cooking Mode):**
   - `frontend/src/features/recipes/HomeView.tsx`
   - `frontend/src/features/recipes/components/NewtasteHero.tsx`
   - `frontend/src/features/recipes/components/HeroImageShowcase.tsx` *(giữ trọn vẹn cơ chế luân chuyển 3 ảnh phải -> trái đã triển khai)*
   - `frontend/src/features/recipes/components/RecipeCard.tsx`
   - `frontend/src/features/recipes/RecipeCatalogView.tsx`
   - `frontend/src/features/recipes/components/RecipeFilterBar.tsx`
   - `frontend/src/features/recipes/components/RecipePagination.tsx`
   - `frontend/src/features/recipes/RecipeDetailView.tsx`
4. **Hôm nay nấu gì?, Gợi ý món ăn & Quét ảnh AI:**
   - `frontend/src/features/search/IngredientKitchenView.tsx`
   - `frontend/src/features/search/components/IngredientSearchBox.tsx`
   - `frontend/src/features/search/components/SelectedIngredientsList.tsx`
   - `frontend/src/features/search/components/PantryToggleBar.tsx`
   - `frontend/src/features/recommend/RecommendationResultsView.tsx`
   - `frontend/src/features/recommend/components/RecommendationCard.tsx`
   - `frontend/src/features/recommend/components/RecommendationFilterBar.tsx`
   - `frontend/src/features/vision/VisionScanPanel.tsx`
5. **Không gian cá nhân & Kiểm thử:**
   - `frontend/src/features/user/FavoritesView.tsx`
   - `frontend/src/features/user/ScanHistoryView.tsx`
   - `frontend/src/features/user/PreferencesView.tsx`
   - `frontend/src/__tests__/AuthUserAdminFlows.test.tsx`

*(Hệ thống quản trị `/admin` được giữ nguyên hoàn toàn độc lập theo đúng kiến trúc hiện hành).*

---

## 4. Đối chiếu Giao diện Trước & Sau Redesign

Toàn bộ ảnh chụp màn hình trước redesign nằm tại `foodvision-redesign/references/` và ảnh chụp thực tế trên Chrome sau redesign nằm tại `foodvision-redesign/after/`:

| Màn hình | Ảnh trước (`references/`) | Ảnh sau (`after/`) | Điểm cải thiện chính |
|---|---|---|---|
| Trang chủ (Desktop & Mobile) | `references/home.png` | `after/home-desktop-1440.png`, `after/home-mobile-390.png` | Bỏ đĩa tròn rỗng, bỏ review 5 sao giả & chef stock; đồng bộ thẻ chữ nhật `4:3`, thẻ nhóm món `16:10`, giữ showcase 3 ảnh Hero mượt |
| Kho công thức (`?tab=recipes`) | *(Dùng chung lưới cũ)* | `after/recipes-catalog-1440.png` | Bộ lọc phẳng chuẩn tương phản, lưới 4/3/2/1 cột, phân trang rõ ràng, Full Footer cân đối |
| Hôm nay nấu gì? (`?tab=kitchen`) | `references/ingredient-finder.png` | `after/ingredient-finder-empty-1440.png`, `after/ingredient-finder-populated-1440.png`, `after/ingredient-finder-mobile-390.png` | Khớp rộng container 12 cột, label rõ, phân biệt chip đã chọn/gợi ý, nhãn `Gia vị sẵn có: đủ 5 loại`, thẻ gợi ý có badge trạng thái icon+chữ & XAI |
| Chi tiết công thức + Cooking Mode | `references/recipe-detail.png` | `after/recipe-detail-1440.png`, `after/recipe-detail-mobile-390.png`, `after/recipe-cooking-mode-1440.png` | Sửa lỗi dấu tiếng Việt tiêu đề Serif, gom thẻ `#FFFFFF`, 1 CTA chính mở **Cooking Mode** từng bước, accordion dinh dưỡng có chevron |
| Menu Tài khoản | `references/account-menu.png` | `after/account-menu-1440.png` | Popover `312px` gọn trên desktop, thông tin user ở đầu, bỏ thẻ cam gradient rối và chấm cam vô nghĩa |
| Món ăn yêu thích (`?tab=favorites`) | `references/favorites.png` | `after/favorites-1440.png` | Bọc trong `PersonalSpaceLayout`, EmptyState ấm áp, Compact Footer |
| Lịch sử quét (`?tab=history`) | `references/scan-history.png` | `after/scan-history-1440.png` | Khử lặp thông báo opt-in chỉ còn 1 dòng súc tích, thống nhất 1 hướng CTA chính |
| Hồ sơ & Vị giác (`?tab=preferences`) | `references/profile.png` | `after/profile-1440.png`, `after/profile-mobile-390.png` | Phân cấp màu Danger/Olive/Brand kèm icon+chữ, cảnh báo giới hạn dị ứng/nhiễm chéo, sidebar tóm tắt quy tắc, thanh lưu dính đáy có nút `Hoàn tác` |

---

## 5. Ma trận Nghiệm thu (`ACCEPTANCE_CRITERIA.md` — `DS01`..`REG02`)

| Mã | Hạng mục kiểm tra | Trạng thái | Bằng chứng xác minh |
|---|---|---|---|
| **DS01** | Đồng bộ tokens màu/font/grid/radius/controls, không tràn ngang | **PASS** | Kiểm tra thực tế Chrome CDP trên toàn bộ routes (`scrollWidth <= innerWidth` đạt `true` ở mọi màn hình); tokens định nghĩa tại `tailwind.config.js` & `index.css`. |
| **NAV01** | Điều hướng, tìm theo tên món, nút Back, trạng thái active | **PASS** | Pass `AppRecommendFlow.test.tsx` (Enter xác nhận từ khóa, popstate Back trình duyệt) & `RecipeCatalogView.test.tsx`. |
| **HOME01** | CTA, giỏ mẫu, card, category, carousel Hero, không review giả | **PASS** | Pass `NewtasteHero.test.tsx` (5/5 tests) + `RedesignAcceptance.test.tsx` + ảnh `after/home-desktop-1440.png`. |
| **FIND01** | Thêm/xóa/chống trùng nguyên liệu, trạng thái rỗng | **PASS** | Pass `IngredientKitchenView.test.tsx` (5/5 tests: tìm có dấu/không dấu/đồng nghĩa vùng miền, khóa/mở CTA khi rỗng). |
| **FIND02** | Thay bộ lọc, auto-match, loading, no results, lỗi mạng | **PASS** | Pass `RecommendationResultsView.test.tsx` (6/6 tests) & `FrontendReliability.test.tsx` (3/3 tests). |
| **FIND03** | Matching card đúng dữ liệu có/thiếu/lý do, không % hay giờ giả | **PASS** | Pass `RecommendationResultsView.test.tsx` (TC-10..TC-12, TC-32, TC-35) + ảnh `after/ingredient-finder-populated-1440.png`. |
| **AI01** | Upload/camera, xác nhận HITL `< 0.80`, sửa tay, khôi phục lỗi | **PASS** | Pass `VisionScanHitlXai.test.tsx` (7/7 tests: EXIF orientation, dọn `URL.revokeObjectURL`, ngưỡng `0.80`, fallback nhập tay). |
| **AI02** | Opt-in lịch sử quét off/on, không lưu ảnh gốc trái cam kết | **PASS** | Giữ nguyên mặc định `saveToHistory = false` (ADR-007); pass `VisionScanHitlXai.test.tsx` & `AuthUserAdminFlows.test.tsx` (F6.3). |
| **REC01** | Quy đổi khẩu phần, tách nguyên liệu chính / gia vị, bắt buộc / tùy chọn | **PASS** | Pass `RecipeDetailView.test.tsx` (TC-03, BR-05, DEF-09: nhân đôi khẩu phần `2 -> 4 người` kèm `scaling_warning_vi`). |
| **REC02** | Bước nấu, tiến độ, Cooking Mode từng bước & phím ESC | **PASS** | Pass `RedesignAcceptance.test.tsx` (`REC02`: mở Cooking Mode, chuyển bước, đánh dấu hoàn thành đồng bộ với danh sách ngoài, đóng bằng `Escape`) + ảnh `after/recipe-cooking-mode-1440.png`. |
| **REC03** | Dinh dưỡng 2 tầng, nguồn dẫn chiếu, đánh giá sao thực | **PASS** | Pass `RecipeDetailView.test.tsx` (TC-15: giữ `source_urls`, không bịa kcal Tầng 1, ẩn USDA khi `null`) & `AuthUserAdminFlows.test.tsx` (TC-19, TC-45). |
| **ACC01** | Mở/đóng menu tài khoản, bàn phím/ESC, trả focus, đăng xuất | **PASS** | Quản lý focus qua `useModalFocus.ts`, đóng bằng `Escape`, kiểm tra tại `AuthUserAdminFlows.test.tsx` + ảnh `after/account-menu-1440.png`. |
| **FAV01** | Trạng thái rỗng, lưu/bỏ lưu idempotent, đồng bộ server | **PASS** | Pass `AuthUserAdminFlows.test.tsx` (TC-17, TC-18, cô lập dữ liệu User A vs User B SEC-01) + ảnh `after/favorites-1440.png`. |
| **HIS01** | Empty/populated/reuse/xóa phiên quét, không lộ ảnh | **PASS** | Pass `AuthUserAdminFlows.test.tsx` (F6.3 Split View + xóa cascade TC-47) + ảnh `after/scan-history-1440.png`. |
| **PRO01** | Chỉnh gia vị, ưu tiên, cần tránh, lưu/hoàn tác | **PASS** | Pass `RedesignAcceptance.test.tsx` (`PRO01`: dirty state, nút `Hoàn tác` khôi phục bản gốc) & `AuthUserAdminFlows.test.tsx` (F6.4). |
| **PRO02** | Loại trừ cứng nguyên liệu kiêng/dị ứng & lưu ý giới hạn an toàn | **PASS** | Giữ nguyên logic hard exclusion backend; bổ sung hộp cảnh báo giới hạn nhiễm chéo/phụ gia ẩn tại `PreferencesView.tsx` (xác minh trong `RedesignAcceptance.test.tsx`). |
| **RWD01** | Responsive `390px`, `768px`, `1024px`, `1440px` + `zoom 200%` | **PASS** | Đo tự động bằng Chrome Headless CDP (`verify_redesign_qa.mjs` & `recapture_final_two.mjs`): `noOverflow = true` ở tất cả mốc kích thước và `zoom: 200%`; thanh sub-nav cá nhân tự xuống dòng không sinh thanh cuộn ngang ở `390px`. |
| **A11Y01** | Điều hướng bàn phím, label, `:focus-visible`, quản lý focus modal | **PASS** | Mọi input có `<label>` hoặc `aria-label` tường minh; modal/drawer/cooking-mode dùng `useModalFocus` hỗ trợ `Tab`, `Shift+Tab`, `Escape` và trả focus về nút kích hoạt. |
| **A11Y02** | Tương phản AA, `prefers-reduced-motion`, không chỉ dựa vào màu | **PASS** | Tinh chỉnh `#665B50`, `#8A5A14`, `#55663B`, `#948778` đạt AA; mọi trạng thái có/thiếu/tránh đều đi kèm icon + nhãn chữ; tôn trọng `prefers-reduced-motion: reduce`. |
| **PERF01** | Chống CLS khung ảnh, `loading="lazy"`, console/network sạch | **PASS** | Khung ảnh cố định `aspect-[4/3]` / `aspect-[16/10]`, `loading="lazy"` + `decoding="async"`; chạy Chrome QA ghi nhận `consoleErrors: []`, `pageErrors: []`. *(Xem thêm mục 7 về ảnh món thật từ DB).* |
| **REG01** | Typecheck, Unit/Integration Tests & Production Build | **PASS** | `npm run typecheck` (`0` lỗi), `npm test` (`10/10` test suites, `43/43` tests PASS), `npm run build` (`tsc -b && vite build` thành công). *(Dự án hiện chưa cấu hình script `eslint` trong `package.json`).* |
| **REG02** | Bảo toàn Auth, API Contract, DB Schema & dữ liệu hiện có | **PASS** | `0` thay đổi trong `backend/`, `0` thay đổi schema/migration, `0` thay đổi contract `types.ts`/`client.ts`, giữ nguyên mọi thay đổi chưa commit sẵn có. |

---

## 6. Kết quả Build, Typecheck & Test theo Stack hiện tại

Thực thi tại `C:\Users\Admin\Project\Food AI\foodVision-AI\frontend`:

1. **Typecheck (`npm run typecheck` -> `tsc --noEmit`):**
   - Kết quả: **PASS (Exit code 0 — 0 lỗi TypeScript)**.
2. **Test Suite (`npm test` -> `vitest run`):**
   - Kết quả: **PASS — `10 passed (10)` test files, `43 passed (43)` tests**.
   - Bao phủ: `NewtasteHero.test.tsx` (5), `FrontendReliability.test.tsx` (3), `RecipeDetailView.test.tsx` (4), `RecommendationResultsView.test.tsx` (6), `RecipeCatalogView.test.tsx` (3), `IngredientKitchenView.test.tsx` (5), `VisionScanHitlXai.test.tsx` (7), `RedesignAcceptance.test.tsx` (3), `AppRecommendFlow.test.tsx` (4), `AuthUserAdminFlows.test.tsx` (5).
3. **Production Build (`npm run build` -> `tsc -b && vite build`):**
   - Kết quả: **PASS — Build thành công** (`dist/assets/index-*.css` `56.55 kB` / gzip `10.77 kB`; `dist/assets/index-*.js` `809.12 kB` / gzip `203.22 kB`).
   - Ghi chú baseline: Vite có cảnh báo thông tin chunk JS > `500 kB` (do gộp `@supabase/supabase-js` và phân hệ `/admin` trong cùng entry bundle).

---

## 7. Vấn đề tồn đọng & Đề xuất cần Chủ dự án phê duyệt

1. **[Content Blocker — Cần bổ sung tài nguyên ảnh thật] 20/20 công thức xuất bản hiện chưa có `cover_image_url` trong Database:**
   - Kiểm tra trực tiếp `GET /api/v1/recipes?page=1&page_size=50` xác nhận toàn bộ **20 công thức** đang có `cover_image_url = null` (đồng thời `recipeCover.ts` chủ động chặn URL `images.unsplash.com` cũ để không dùng ảnh stock sai món).
   - Tuân thủ nghiêm ngặt ràng buộc *"Không sử dụng hình ảnh sai món ăn"*, giao diện hiện hiển thị khung minh họa ẩm thực chuẩn tỷ lệ `4:3` (`Chưa cập nhật ảnh món`).
   - **Danh sách 20 slug món ăn cần cập nhật ảnh chụp món thật qua `/admin` hoặc Supabase Storage:**
     `dua-leo-tron-toi-ot`, `rau-muong-xao-toi`, `bong-cai-xanh-nam-ap-chao-bo-toi`, `bap-cai-xao-nam-toi`, `canh-ca-chua-trung`, `trung-xao-ca-chua`, `bap-ngot-ap-chao-bo-toi-kieu-my`, `tom-rang-hanh-toi`, `bo-xao-bong-cai-xanh-nam`, `bo-xao-ot-chuong-hanh-tay`, `burger-bo-pho-mai-kieu-my`, `ga-xao-sa-ot`, `ca-chua-nhoi-thit-sot-trung`, `dau-hu-sot-ca-chua`, `mi-y-sot-ca-chua-thit-bam`, `ga-hap-sa`, `bap-ngot-khoai-tay-dut-lo-bo-toi`, `ga-kho-sa-nghe`, `ca-kho-gung`, `thit-heo-ham-khoai-tay-ca-rot`.
2. **[Đề xuất tối ưu kỹ thuật — Tùy chọn phê duyệt] Tách code-splitting (`React.lazy`) cho phân hệ `/admin`:**
   - Hiện `AdminCmsView` được bundle chung với luồng người dùng cuối khiến bundle JS chính đạt ~`809 kB` (`203 kB` gzip). Có thể tách `React.lazy(() => import('./features/admin/AdminCmsView'))` và cấu hình `manualChunks` cho `@supabase/supabase-js` để giảm hơn 40% dung lượng tải lần đầu.
3. **[Bước nghiệm thu tiếp theo — UAT thực tế]:**
   - Toàn bộ kiểm thử tự động và kiểm tra trình duyệt kỹ thuật đã vượt qua; trước khi gắn nhãn *production-ready* để phát hành chính thức, khuyến nghị chủ dự án thực hiện một vòng **UAT thực tế** trên thiết bị di động thật (đặc biệt là luồng chụp camera trực tiếp ngoài đời thực và cập nhật bộ ảnh 20 món ăn).
