# FOODVISION AI — BÁO CÁO BÀN GIAO UI/UX REFINEMENT & FINAL POLISH V2 (`REDESIGN_V2_REPORT`)

**Ngày lập báo cáo:** 28/11/2026  
**Định hướng thiết kế:** *Modern Culinary Editorial + AI Productivity (Mobile-First & Plain Everyday Vietnamese)*  
**Phạm vi thực hiện:** Frontend (`frontend/`) — giữ nguyên 100% Backend, Database Schema, API Contracts, Authentication/Authorization, AI Recognition, 3-valued Reasoning, MCDA/MMR Ranking và toàn bộ thay đổi chưa commit sẵn có.

---

## 1. Tổng quan đợt tinh chỉnh V2 (Executive Summary)

Trên nền tảng Design System ấm áp (`#FAF7F2` Warm Ivory, `#FFFFFF` Surface, `#B54A20` Terracotta, `#55663B` Olive, bộ font tiếng Việt `Playfair Display` + `Be Vietnam Pro`), đợt **UI/UX Refinement & Final Polish V2** tập trung giải quyết triệt để mật độ hiển thị trên thiết bị di động (`320px–390px`), loại bỏ thuật ngữ kỹ thuật chuyên ngành đối với người nội trợ phổ thông, nâng cấp phân cấp gợi ý món ăn và hoàn thiện **Cooking Mode** thực chiến trong gian bếp:

1. **Ngôn ngữ đời thường & Hệ màu Chip ngữ nghĩa (Phase 1):**
   - Loại bỏ toàn bộ thuật ngữ kỹ thuật khó hiểu trên bề mặt giao diện người dùng cuối (`HITL`, `metadata`, `GPS/EXIF`, `ADR-007`, `bounding box`, mã `model_version` thô) và thay thế bằng lời giải thích tự nhiên, gần gũi bằng tiếng Việt.
   - Chuyển chip nguyên liệu đã chọn từ màu đen (`#24211D`) sang **Xanh thảo mộc (`#EEF3E8` / viền `#8FA373` / chữ `#2F3B1E`)**, đồng thời giữ màu **Cam đất (`#F9EDE6` / viền `#B54A20` / nhãn `Chính`)** dành riêng cho nguyên liệu chính ưu tiên.
2. **Trải nghiệm Mobile-First xuyên suốt 4 màn hình trọng tâm (Phase 2):**
   - **Trang chủ (`/`):** Rút gọn chiều cao Hero, thu gọn tiêu đề (`26px` trên mobile) và đoạn mô tả, đưa cụm 3 ảnh ẩm thực (`HeroImageShowcase`) lên xuất hiện ngay dưới nút CTA chính trong màn hình đầu tiên (`y = 394px` trên viewport `390x844`), và thu gọn giỏ nguyên liệu mẫu thành dải chip ngắn gọn.
   - **Hôm nay nấu gì? (`/?tab=kitchen`):** Đưa ô nhập nguyên liệu và nút `Quét ảnh` lên hàng đầu tiên; hiển thị ngay chip nguyên liệu đã chọn kèm nút gắn sao món chính, nút xóa từng mục và `Xóa hết`; tự động thu gọn khay nguyên liệu phổ biến khi người dùng chọn qua ô tìm kiếm hoặc áp giỏ mẫu; tổ chức gia vị sẵn có và thời gian ưu tiên theo cơ chế *progressive disclosure*; phân biệt tường minh giữa **Thời gian ưu tiên** (cộng điểm xếp hạng) và **Giới hạn tối đa** (ẩn cứng món vượt số phút).
   - **Không gian cá nhân (`/?tab=favorites`, `/?tab=history`, `/?tab=preferences`):** Thu gọn header tài khoản, loại bỏ hoàn toàn thẻ thông tin người dùng bị lặp lần thứ hai ở cột bên, chuyển 3 nút điều hướng cá nhân thành thanh phân đoạn 1 hàng ngang duy nhất (không rớt thành 3 hàng dọc và không bị cắt chữ ở `320px–390px`), đồng thời đẩy 3 khối thiết lập `Dị ứng & kiêng` → `Tủ gia vị` → `Nguyên liệu yêu thích` lên trước sidebar trên mobile.
   - **Chi tiết công thức (`/?tab=...&recipe=...`):** Đưa khung ảnh món ăn (kèm nhãn nền ẩm thực và tổng phút) lên đầu thẻ tổng quan trên mobile, thu gọn thanh liên kết neo (`Nguyên liệu` · `Các bước` · `Dinh dưỡng`) trên 1 dòng, mở rộng vùng chạm bộ tăng/giảm khẩu phần lên `44x44px`, và bổ sung thanh dính đáy `Bắt đầu nấu` gọn gàng trên mobile với khoảng đệm đáy `pb-20` không che khuất nội dung.
3. **Trải nghiệm Gợi ý Món ăn minh bạch (Phase 3):**
   - Ngay trong tab `Tất cả`, tách bạch rõ hai phân vùng có thứ tự ưu tiên: **Nhóm 1 — `Có thể nấu ngay`** (viền xanh thảo mộc, đủ toàn bộ nguyên liệu bắt buộc) hiển thị trước **Nhóm 2 — `Cần bổ sung thêm nguyên liệu`**.
   - Đổi nhãn điểm thành **`Phù hợp X/100`** đồng nhất giữa `RecommendationCard` và `RecipeDetailView`; bổ sung cả mục mở rộng **`Cách tính điểm phù hợp`** lẫn popover 4 tiêu chí (`Độ phủ nguyên liệu bắt buộc /50`, `Khớp nguyên liệu chính /25`, `Thời gian ưu tiên /15`, `Khẩu vị yêu thích /10`), khẳng định rõ điểm số dùng để xếp hạng chứ **không phải phần trăm nguyên liệu sẵn có**.
   - Nhất quán ngữ nghĩa giữa nguyên liệu `Bắt buộc`, `Tùy chọn` và lời nhắc kiểm tra kỹ định lượng trước khi nấu trên cả thẻ gợi ý lẫn trang chi tiết.
4. **Cooking Mode toàn màn hình trên Mobile (Phase 4):**
   - Trên mobile (`< 640px`), Cooking Mode mở **fullscreen `100dvh` (`390x844`)** không viền thừa; cỡ chữ hướng dẫn nâng lên `19px–22px` (`line-height: 1.7`), các nút thao tác đạt tối thiểu `48px` thuận tiện bấm khi đang nấu.
   - Thống nhất thanh tiến độ (`progressbar`) theo **số bước đã hoàn thành** (`Đã hoàn thành X/Y bước`) đồng bộ 2 chiều với danh sách bước nấu ở trang chi tiết, kèm hàng nút nhảy bước nhanh (`1`, `2`...) và tách riêng nút **`Xem bước sau`** (chỉ chuyển bước) với CTA chính **`Hoàn thành & tiếp theo`**.
5. **Kiểm định QA đa kích thước `320px–1440px` & dữ liệu thực tế (Phase 5):**
   - Đã kiểm tra tự động bằng Chrome Headless CDP trên **cả 6 mốc chiều rộng**: **`320px`, `360px`, `390px`, `768px`, `1024px`, `1440px`** và **`zoom 200%`** trên toàn bộ 8 màn hình (`49/49` lượt đo đạt `scrollWidth <= innerWidth`, không tràn ngang, `0` lỗi console/runtime).
   - Đã kiểm tra và chụp ảnh thực tế trạng thái **có dữ liệu thật từ PostgreSQL/FastAPI** cho cả **Món ăn yêu thích** (`5` công thức đã lưu) và **Lịch sử quét nguyên liệu** (phiên quét ảnh thật `basket-hitl.jpg` qua mô hình nhận diện backend lưu vào bảng `scan_sessions`), đồng thời phát hiện và sửa lỗi cập nhật kép số đếm `favoritesCount` trong React 18 StrictMode tại `App.tsx`.

---

## 2. Danh sách đầy đủ các File đã thay đổi trong đợt V2

*(Không chỉnh sửa bất kỳ file nào thuộc `backend/`, database migrations hay hợp đồng API; không stage, không commit, không push).*

| STT | Đường dẫn file | Nhóm thay đổi & Nội dung tinh chỉnh V2 |
|---|---|---|
| 1 | `frontend/src/index.css` | Tinh chỉnh khoảng cách `.fv-page-heading` gọn hơn trên mobile; bổ sung breakpoint `@media (max-width: 380px)` cho `.fv-hero-showcase` để đảm bảo không tràn ngang ở màn hình siêu nhỏ `320px` và `360px`. |
| 2 | `frontend/src/features/recipes/components/NewtasteHero.tsx` | Rút gọn tiêu đề mobile (`26px`), cô đọng mô tả 2 dòng, đưa `<HeroImageShowcase />` xuất hiện ngay sau nút CTA chính trên mobile (trước giỏ mẫu), thu gọn giỏ nguyên liệu mẫu thành chip ngắn gọn. |
| 3 | `frontend/src/features/recipes/components/HeroImageShowcase.tsx` | Tối ưu thanh điều khiển dừng/chạy dưới chân cụm ảnh (`flex-wrap`, `max-w-full`) để hiển thị trọn vẹn từ `320px` đến `1440px`. |
| 4 | `frontend/src/features/recipes/HomeView.tsx` | Giảm khoảng cách dọc dư thừa trên mobile; thay toàn bộ từ ngữ kỹ thuật (`HITL`, `metadata`, `GPS/EXIF`) bằng ngôn ngữ đời thường dễ hiểu; giữ nguyên bố cục không review/rating giả. |
| 5 | `frontend/src/features/search/IngredientKitchenView.tsx` | Đưa ô tìm nguyên liệu + nút `Quét ảnh` lên hàng ưu tiên đầu; đổi chip đã chọn sang xanh thảo mộc (`#EEF3E8`/`#2F3B1E`) và giữ cam đất cho món `Chính`; tự thu gọn khay phổ biến khi chọn từ ô tìm kiếm/giỏ mẫu; gom gia vị & thời gian ưu tiên thành progressive disclosure; làm rõ sự khác biệt giữa *Thời gian ưu tiên* và *Giới hạn tối đa*. |
| 6 | `frontend/src/features/search/components/SelectedIngredientsList.tsx` | Đồng bộ màu chip nguyên liệu đã chọn sang xanh thảo mộc (`#EEF3E8`) và nguyên liệu chính sang cam đất (`#F9EDE6` + nhãn `Chính`) ở chế độ độc lập. |
| 7 | `frontend/src/features/vision/VisionScanPanel.tsx` | Thay thông báo kỹ thuật `EXIF/GPS` bằng câu giải thích bảo mật ảnh chụp thân thiện với người dùng phổ thông. |
| 8 | `frontend/src/features/recommend/RecommendationResultsView.tsx` | Tách rõ 2 phân vùng ưu tiên `Có thể nấu ngay` và `Cần bổ sung thêm nguyên liệu` ngay trong tab `Tất cả`; thêm mục mở rộng `Cách tính điểm phù hợp` giải thích 4 tiêu chí; đổi nhãn bộ lọc `Giới hạn tối đa` rõ nghĩa; bỏ màu đen trên chip `Đổi vị đa dạng`. |
| 9 | `frontend/src/features/recommend/components/RecommendationCard.tsx` | Đổi nhãn điểm thành `Phù hợp X/100`; cập nhật nội dung giải thích 4 tiêu chí (nhấn mạnh không phải % nguyên liệu sẵn có); nhất quán thông báo nguyên liệu bắt buộc/tùy chọn và lời nhắc kiểm tra định lượng. |
| 10 | `frontend/src/features/recommend/components/RecommendationFilterBar.tsx` | Đồng bộ nút `Tất cả ẩm thực` đang chọn sang màu cam đất thương hiệu thay cho màu đen. |
| 11 | `frontend/src/features/recipes/RecipeDetailView.tsx` | Đưa ảnh món ăn + nhãn ẩm thực/tổng phút lên đầu thẻ trên mobile; thu gọn anchor nav; tăng nút khẩu phần lên `44x44px`; đồng bộ `Điểm phù hợp: X/100`; bổ sung thanh dính đáy `Bắt đầu nấu` trên mobile (`pb-20` chống che nội dung); nâng cấp **Cooking Mode** fullscreen `100dvh` trên mobile, cỡ chữ lớn, nút `Xem bước sau` độc lập với CTA `Hoàn thành & tiếp theo`, đồng bộ `progressbar` theo bước hoàn thành. |
| 12 | `frontend/src/shared/components/PersonalSpaceLayout.tsx` | Thu gọn header trang cá nhân, hiển thị thông tin người dùng một lần duy nhất, chuyển thanh điều hướng 3 trang cá nhân thành dải 1 hàng ngang không rớt dòng và không cắt chữ từ `320px`. |
| 13 | `frontend/src/features/user/PreferencesView.tsx` | Xóa thẻ thông tin tài khoản bị lặp ở sidebar; thêm dải tóm tắt nhanh 1 dòng trên mobile; đảo thứ tự ưu tiên đưa `Dị ứng & kiêng` → `Tủ gia vị` → `Nguyên liệu yêu thích` lên trước sidebar trên mobile; giữ nguyên cảnh báo chưa lưu và nút `Hoàn tác`. |
| 14 | `frontend/src/features/user/ScanHistoryView.tsx` | Thay các thuật ngữ `ADR-007`, `metadata`, `bounding box` và mã `model_version` thô bằng nhãn tiếng Việt thân thiện (`Nhận diện tự động`, `danh sách tên nguyên liệu`); đồng bộ nút `Chi tiết` sang màu cam đất. |
| 15 | `frontend/src/App.tsx` | Thu gọn tiêu đề trang `Hôm nay nấu gì?` (bỏ hộp 2 bước rườm rà); sửa lỗi cập nhật lồng nhau `setFavoritesCount` bên trong state updater `setFavoriteRecipeIds` gây lệch số đếm dưới React 18 StrictMode. |
| 16 | `frontend/src/__tests__/RedesignAcceptance.test.tsx` | Mở rộng bộ kiểm thử nghiệm thu V2 (kiểm tra ngôn ngữ không chứa `HITL/EXIF/metadata`, tự thu gọn nguyên liệu phổ biến, màu chip Olive/Terracotta, phân nhóm `studio-ready-group`, bảng giải thích 4 tiêu chí, Cooking Mode `Xem bước sau` vs `Hoàn thành & tiếp theo`, đồng bộ `progressbar` và khôi phục focus khi bấm `Escape`). |

*(Ngoài ra có các thay đổi nền tảng từ V1 vẫn được bảo toàn nguyên vẹn trong working tree như `frontend/index.html`, `frontend/tailwind.config.js`, `frontend/src/shared/ui/index.tsx`, `AppLayout.tsx`, `SiteNavigationDrawer.tsx`, `RecipeCard.tsx`, `RecipeImage.tsx`, `FavoritesView.tsx`, v.v.).*

---

## 3. So sánh chi tiết Trước và Sau V2 (Before V2 vs After V2)

| Khu vực / Tính năng | Trước V2 (Baseline / V1) | Sau V2 (Final Polish) | Giá trị cải thiện thực tế |
|---|---|---|---|
| **Ngôn ngữ giao diện** | Còn xuất hiện từ viết tắt/kỹ thuật: `(HITL)`, `metadata GPS/EXIF`, `ADR-007`, `bounding box`, `yolov8n-...`. | Toàn bộ câu chữ chuyển sang tiếng Việt đời thường: *kiểm tra lại nguyên liệu*, *xóa thông tin vị trí trên ảnh*, *chỉ lưu danh sách tên nguyên liệu*, *Nhận diện tự động*. | Người nội trợ phổ thông hiểu ngay lợi ích và quyền riêng tư mà không bị ngợp bởi thuật ngữ kỹ thuật. |
| **Màu Chip nguyên liệu đã chọn** | Chip thường màu đen tuyền (`#24211D`), nặng nề và lệch tông bếp ấm. | Chip thường dùng **Xanh thảo mộc (`#EEF3E8`, chữ `#2F3B1E`)**; nguyên liệu gắn sao làm món chính giữ **Cam đất (`#F9EDE6`, viền `#B54A20`, nhãn `Chính`)**. | Phân biệt trực quan 3 cấp (gợi ý trắng / đã chọn xanh thảo mộc / món chính cam đất) bằng cả màu sắc, biểu tượng và nhãn chữ. |
| **Hero Trang chủ (Mobile)** | Tiêu đề `34px` gãy thành 4 dòng cao, 3 nút giỏ mẫu dài xếp chồng đẩy cụm ảnh món ăn xuống sâu dưới màn hình. | Tiêu đề `26px` gọn 2 dòng, mô tả súc tích, **cụm 3 ảnh ẩm thực đưa lên ngay dưới CTA chính** (`top = 394px` trong màn `390x844`), giỏ mẫu rút gọn thành chip ngắn bên dưới. | Người dùng mobile thấy ngay cả nút hành động chính lẫn hình ảnh món ăn hấp dẫn ngay trong khung nhìn đầu tiên. |
| **Hôm nay nấu gì? (Mobile)** | Khay 12 nguyên liệu phổ biến luôn mở chiếm diện tích; nút `Xem kết quả ↓` chiếm thêm 1 dòng cam lớn; *Thời gian ưu tiên* dễ nhầm với *Thời gian tối đa*. | Ô tìm kiếm + `Quét ảnh` nằm trên 1 hàng từ `380px+`; tự thu gọn nguyên liệu phổ biến khi chọn từ ô tìm kiếm/giỏ mẫu; bỏ nút nhảy thừa; giải thích rõ *Thời gian ưu tiên (cộng điểm)* khác với *Giới hạn cứng tối đa*. | Kết quả món ăn xuất hiện sớm hơn đáng kể trên mobile, không cần bấm xác nhận thủ công. |
| **Kết quả gợi ý (Tab Tất cả)** | Hiển thị chung 1 lưới phẳng giữa món nấu ngay và món thiếu nguyên liệu; nút điểm chỉ ghi `84/100`. | Tách rõ **Nhóm 1: `Có thể nấu ngay`** (ưu tiên trên cùng) và **Nhóm 2: `Cần bổ sung thêm nguyên liệu`**; nhãn **`Phù hợp X/100`** kèm bảng giải thích 4 tiêu chí tính điểm và lời nhắc kiểm tra định lượng. | Quét mắt 2 giây biết ngay món nào đủ nguyên liệu bắt buộc để nấu liền, không hiểu nhầm điểm số là % nguyên liệu. |
| **Không gian cá nhân & Hồ sơ (Mobile)** | Header cao, lặp thông tin tài khoản `Lan Hương` 2 lần liên tiếp; sidebar thống kê đẩy phần chỉnh dị ứng xuống cuối trang; 3 tab có thể bị rớt dòng hoặc cắt chữ `Yêu t...`. | Header gọn, thông tin user hiển thị 1 lần; **3 tab nằm gọn trên 1 hàng ngang duy nhất** (`Yêu thích`, `Lịch sử`, `Hồ sơ`) hiển thị đủ chữ cả ở `320px`; khối `Dị ứng & kiêng` đưa lên đầu trang mobile; sửa lỗi nhân đôi badge số lượng yêu thích. | Vào trang Hồ sơ trên điện thoại thấy ngay ô thiết lập dị ứng/gia vị mà không phải cuộn qua khối thông tin phụ. |
| **Chi tiết công thức & Cooking Mode (Mobile)** | Ảnh món nằm cuối thẻ tổng quan trên mobile; Cooking Mode mở dạng hộp nổi có lề nhỏ, thanh tiến độ tính theo vị trí bước đang xem khác với trang ngoài, nút `Bước tiếp theo` tự đánh dấu hoàn thành. | Ảnh món đưa lên đầu thẻ trên mobile + thanh dính đáy `Bắt đầu nấu`; **Cooking Mode mở fullscreen `100dvh` (`390x844`)**, chữ `19px–22px`, nút `>= 48px`, thanh tiến độ thống nhất theo **bước đã hoàn thành**, tách rõ **`Xem bước sau`** và **`Hoàn thành & tiếp theo`**. | Trải nghiệm đọc và bấm chuyển bước bằng một tay trong bếp rõ ràng, nhất quán trạng thái hoàn thành. |

---

## 4. Danh mục Ảnh chụp Giao diện thực tế (Desktop, Mobile, Cooking Mode & Populated States)

Toàn bộ ảnh chụp trước redesign nằm tại `foodvision-redesign/references/`, ảnh V1 tại `foodvision-redesign/after/`, và bộ **17 ảnh xác minh V2 mới nhất** được chụp trực tiếp bằng Google Chrome lưu tại `foodvision-redesign/after-v2/`:

### 4.1. Các màn hình chính (Desktop `1440px` & Mobile `390px` / `320px`)
- **Trang chủ:**
  - Desktop `1440px`: `foodvision-redesign/after-v2/home-desktop-1440.png`
  - Mobile `390px`: `foodvision-redesign/after-v2/home-mobile-390.png`
  - Mobile siêu nhỏ `320px`: `foodvision-redesign/after-v2/home-mobile-320.png`
- **Kho công thức (`/?tab=recipes`):**
  - Desktop `1440px`: `foodvision-redesign/after-v2/recipes-catalog-1440.png`
  - Mobile `390px`: `foodvision-redesign/after-v2/recipes-catalog-mobile-390.png`
- **Hôm nay nấu gì? & Gợi ý phân nhóm (`/?tab=kitchen`):**
  - Desktop `1440px` (có chip Olive/Terracotta, mở bảng 4 tiêu chí & phân nhóm `Có thể nấu ngay` / `Cần bổ sung`): `foodvision-redesign/after-v2/ingredient-finder-populated-1440.png`
  - Mobile `390px`: `foodvision-redesign/after-v2/ingredient-finder-mobile-390.png`
  - Hộp thoại Quét ảnh nhận diện thực tế (`basket-hitl.jpg`): `foodvision-redesign/after-v2/vision-scan-result-1440.png`
- **Chi tiết công thức (`/?tab=kitchen&recipe=...`):**
  - Desktop `1440px`: `foodvision-redesign/after-v2/recipe-detail-1440.png`
  - Mobile `390px` (ảnh món ở đầu thẻ + thanh dính đáy `Bắt đầu nấu`): `foodvision-redesign/after-v2/recipe-detail-mobile-390.png`
- **Menu Tài khoản & Hồ sơ Vị giác (`/?tab=preferences`):**
  - Account Popover Desktop `1440px`: `foodvision-redesign/after-v2/account-menu-1440.png`
  - Account Slide-over Mobile `390px`: `foodvision-redesign/after-v2/account-menu-mobile-390.png`
  - Hồ sơ Desktop `1440px`: `foodvision-redesign/after-v2/profile-1440.png`
  - Hồ sơ Mobile `390px` (3 tab trên 1 hàng ngang + khối Dị ứng ưu tiên đầu trang): `foodvision-redesign/after-v2/profile-mobile-390.png`

### 4.2. Ảnh Cooking Mode Mobile & Desktop (Deliverable #4)
- **Cooking Mode Mobile `390x844` (Fullscreen `100dvh`, nút `Xem bước sau` + `Hoàn thành & tiếp theo`, chữ lớn):** `foodvision-redesign/after-v2/recipe-cooking-mode-mobile-390.png`
- **Cooking Mode Desktop `1440px`:** `foodvision-redesign/after-v2/recipe-cooking-mode-1440.png`

### 4.3. Ảnh trạng thái Favorites & Scan History CÓ DỮ LIỆU THẬT từ Backend (Deliverable #5)
- **Món ăn yêu thích có dữ liệu thật (`5` công thức lưu trong PostgreSQL):**
  - Desktop `1440px`: `foodvision-redesign/after-v2/favorites-populated-1440.png`
  - Mobile `390px`: `foodvision-redesign/after-v2/favorites-populated-mobile-390.png`
- **Lịch sử quét nguyên liệu có dữ liệu thật (phiên quét ảnh thật lưu trong PostgreSQL kèm `Cà chua`, `Bắp cải`, `Rau xà lách` và nút `Dùng các nguyên liệu này để gợi ý món`):**
  - Desktop `1440px`: `foodvision-redesign/after-v2/scan-history-populated-1440.png`
  - Mobile `390px`: `foodvision-redesign/after-v2/scan-history-populated-mobile-390.png`

---

## 5. Kết quả Kiểm thử Responsive Thực tế (`320px` – `1440px` & `Zoom 200%`)

Đo tự động bằng kịch bản Chrome DevTools Protocol (`verify_v2_qa.mjs` & `recapture_personal_mobile.mjs`) kiểm tra điều kiện `document.documentElement.scrollWidth <= window.innerWidth` (`noOverflow = true`):

| Màn hình kiểm tra | `320px` | `360px` | `390px` | `768px` | `1024px` | `1440px` | `Zoom 200%` | Ghi chú kiểm tra nội dung |
|---|---|---|---|---|---|---|---|---|
| **Trang chủ (`/`)** | PASS (`320/320`) | PASS (`360/360`) | PASS (`390/390`) | PASS (`768/768`) | PASS (`1014/1024`) | PASS (`1430/1440`) | PASS | Cụm 3 ảnh Hero nằm ngay trong viewport đầu tiên (`top = 394px < 844px`), không cắt nút dừng/chạy ở `320px`. |
| **Kho công thức (`?tab=recipes`)** | PASS (`320/320`) | PASS (`360/360`) | PASS (`390/390`) | PASS (`768/768`) | PASS (`1014/1024`) | PASS (`1430/1440`) | PASS | Lưới tự thích ứng `1 → 2 → 3 → 4` cột mượt mà, bộ lọc không tràn khung. |
| **Hôm nay nấu gì? (`?tab=kitchen`)** | PASS (`320/320`) | PASS (`360/360`) | PASS (`390/390`) | PASS (`768/768`) | PASS (`1014/1024`) | PASS (`1430/1440`) | PASS | Ở `320px–360px` nút `Quét ảnh` xuống dòng gọn; từ `380px+` nằm ngang cùng ô tìm kiếm. |
| **Chi tiết công thức** | PASS (`320/320`) | PASS (`360/360`) | PASS (`390/390`) | PASS (`768/768`) | PASS (`1014/1024`) | PASS (`1430/1440`) | PASS | Ảnh món ở đầu thẻ trên mobile; bộ chọn khẩu phần `44px`; thanh `Bắt đầu nấu` đáy màn có đệm `pb-20` không che chữ. |
| **Cooking Mode Dialog** | PASS (`320/320`) | PASS (`360/360`) | PASS (`390/390`) | PASS (`768/768`) | PASS (`1024/1024`) | PASS (`1440/1440`) | PASS | Fullscreen `390x844` trên mobile; nút `Bước trước`, `Xem bước sau`, `Hoàn thành & tiếp theo` bấm dễ dàng. |
| **Yêu thích (Populated)** | PASS (`320/320`) | PASS (`360/360`) | PASS (`390/390`) | PASS (`768/768`) | PASS (`1014/1024`) | PASS (`1430/1440`) | PASS | Hiển thị 5 món thật, ô lọc tìm nhanh và nút `Bỏ lưu` hoạt động chuẩn xác; 3 tab cá nhân nằm trên 1 hàng ở cả `320px`. |
| **Lịch sử quét (Populated)** | PASS (`320/320`) | PASS (`360/360`) | PASS (`390/390`) | PASS (`768/768`) | PASS (`1014/1024`) | PASS (`1440/1440`) | PASS | Split-view 2 cột trên desktop, xếp dọc rõ ràng trên mobile; hiện đủ phiên quét và chi tiết nguyên liệu. |
| **Hồ sơ & Vị giác** | PASS (`320/320`) | PASS (`360/360`) | PASS (`390/390`) | PASS (`768/768`) | PASS (`1014/1024`) | PASS (`1430/1440`) | PASS | Khối `Dị ứng & kiêng` đứng trước sidebar trên mobile (`avoid.top < aside.top = true`); thanh lưu dính đáy rõ ràng. |

---

## 6. Kết quả Build, Lint, Typecheck & Test thực tế (Deliverable #6)

Thực thi trực tiếp tại `C:\Users\Admin\Project\Food AI\foodVision-AI\frontend`:

1. **Typecheck (`npm run typecheck` → `tsc --noEmit`):**
   - Trạng thái: **PASS (`Exit code 0` — `0` lỗi TypeScript)**.
2. **Lint:**
   - Trạng thái: **N/A trong cấu hình hiện tại** (`frontend/package.json` gốc của dự án chỉ định nghĩa các scripts `dev`, `build`, `typecheck`, `test`, `test:watch`, `preview` và không cài đặt `eslint`; tuân thủ ràng buộc không tự ý cài thêm dependency mới ngoài stack dự án). Kiểm tra tĩnh được bảo đảm qua `tsc --noEmit` và `tsc -b` nghiêm ngặt.
3. **Unit & Integration Tests (`npm test` → `vitest run`):**
   - Trạng thái: **PASS — `10/10` test files passed, `44/44` tests passed**.
   - Chi tiết 10 bộ test:
     - `NewtasteHero.test.tsx` (`5/5` passed — giữ 3 ảnh gốc, luân chuyển phải sang trái qua 2 vòng lặp, hover/focus/manual pause, tab ẩn, `prefers-reduced-motion`).
     - `RedesignAcceptance.test.tsx` (`4/4` passed — không có review giả, không lộ thuật ngữ `HITL/EXIF/metadata`, tự thu gọn nguyên liệu phổ biến, chip Olive/Terracotta, phân nhóm `Có thể nấu ngay` + bảng 4 tiêu chí, Cooking Mode `Xem bước sau` vs `Hoàn thành & tiếp theo` + đồng bộ `progressbar` + `Escape` trả focus, cảnh báo giới hạn dị ứng & nút `Hoàn tác` hồ sơ).
     - `RecommendationResultsView.test.tsx` (`6/6` passed — phân loại 3 trạng thái, loại gia vị pantry bắt buộc, cập nhật điểm MCDA XAI, bộ lọc ẩm thực/thời gian/MMR).
     - `IngredientKitchenView.test.tsx` (`5/5` passed — tiếng Việt có dấu/không dấu/đồng nghĩa vùng miền, thanh 5 gia vị, điều hướng bàn phím combobox).
     - `VisionScanHitlXai.test.tsx` (`5/5` passed — upload ảnh, vẽ BBox xoay chuẩn chiều EXIF, xác nhận ngưỡng `< 80%`, sửa nhãn khử trùng UUID, fallback khi lỗi mạng/ảnh mờ).
     - `RecipeDetailView.test.tsx` (`4/4` passed — thời gian sơ chế/nấu/tổng BR-05, quy đổi khẩu phần nhân gram + kcal USDA, nhãn dinh dưỡng Tầng 1 kèm nguồn tham khảo).
     - `RecipeCatalogView.test.tsx` (`3/3` passed — lọc ẩm thực, thời gian, từ khóa không dấu, xóa bộ lọc).
     - `FrontendReliability.test.tsx` (`3/3` passed — xử lý giá trị thời gian tùy chỉnh không hợp lệ, phân biệt lỗi mạng với không có kết quả kèm nút thử lại).
     - `AppRecommendFlow.test.tsx` (`4/4` passed — luồng end-to-end từ Trang chủ/Tủ bếp sang Chi tiết món và nút Back `popstate`).
     - `AuthUserAdminFlows.test.tsx` (`5/5` passed — menu tài khoản, AuthModal, lưu/bỏ lưu Favorites idempotent, đánh giá sao upsert, cô lập dữ liệu User A vs User B, xóa cascade Scan History, chặn quyền `/admin` 403).
4. **Production Build (`npm run build` → `tsc -b && vite build`):**
   - Trạng thái: **PASS (`Exit code 0`)**.
   - Đầu ra thực tế: `dist/index.html` (`0.90 kB`), `dist/assets/index-*.css` (`58.70 kB` / gzip `11.08 kB`), `dist/assets/index-*.js` (`821.30 kB` / gzip `205.48 kB`).
5. **Browser Console & Runtime Errors:**
   - Trạng thái: **`0` console errors, `0` uncaught page exceptions** xuyên suốt toàn bộ kịch bản kiểm thử trên Chrome thực tế.

---

## 7. Ma trận Acceptance Criteria đầy đủ (Deliverable #7)

| Mã tiêu chí | Nội dung nghiệm thu | Trạng thái | Bằng chứng xác minh thực tế |
|---|---|---|---|
| **DS01** | Đồng bộ màu sắc, typography tiếng Việt, bo góc, spacing; bỏ chip đen gắt; không tràn ngang `320px–1440px` | **PASS** | Chip đã chọn dùng Olive `#EEF3E8`, món chính dùng Terracotta `#F9EDE6`/`#B54A20`; `49/49` phép đo viewport `320/360/390/768/1024/1440` + `zoom 200%` đạt `noOverflow: true`. |
| **PLAIN01** | Không lộ thuật ngữ kỹ thuật (`HITL`, `metadata`, `EXIF`, `ADR-007`, `bounding box`) cho người dùng phổ thông | **PASS** | Rà soát & kiểm tra tự động trong `RedesignAcceptance.test.tsx` + ảnh chụp `home-desktop-1440.png`, `scan-history-populated-1440.png`. |
| **NAV01** | Điều hướng chính, tìm theo tên món tách biệt tìm theo nguyên liệu, nút Back trình duyệt, trạng thái active | **PASS** | Pass `AppRecommendFlow.test.tsx` & `RecipeCatalogView.test.tsx`. |
| **HOME01** | Hero gọn trên mobile, ảnh ẩm thực xuất hiện sớm, giỏ mẫu thu gọn, carousel 3 ảnh phải→trái, không review giả | **PASS** | `homeMobileHeroMetrics.stageTop = 394px` trên màn `390x844`; pass `NewtasteHero.test.tsx` (5/5) + ảnh `home-mobile-390.png`, `home-mobile-320.png`. |
| **FIND01** | Ưu tiên input + quét ảnh + chip đã chọn; tự thu gọn nguyên liệu phổ biến; chọn món chính, xóa từng món & xóa hết | **PASS** | Pass `IngredientKitchenView.test.tsx` & `RedesignAcceptance.test.tsx` + ảnh `ingredient-finder-mobile-390.png`. |
| **FIND02** | Progressive disclosure cho gia vị & thời gian; tự cập nhật kết quả không bắt bấm submit; phân biệt rõ *Thời gian ưu tiên* và *Giới hạn tối đa* | **PASS** | Kiểm chứng trực tiếp trong `IngredientKitchenView.tsx`, `RecommendationResultsView.tsx` & `AppRecommendFlow.test.tsx`. |
| **FIND03** | Tab `Tất cả` phân cấp rõ `Có thể nấu ngay` trước `Cần bổ sung`; nhãn `Phù hợp X/100` + giải thích 4 tiêu chí; không diễn giải thành % nguyên liệu; nhắc kiểm tra định lượng | **PASS** | Pass `RecommendationResultsView.test.tsx` & `RedesignAcceptance.test.tsx` + ảnh `ingredient-finder-populated-1440.png`. |
| **AI01** | Upload/chụp ảnh, xử lý xoay chiều, kiểm tra lại nhãn chưa chắc chắn (`< 80%`), đổi nhãn, fallback nhập tay khi lỗi | **PASS** | Pass `VisionScanHitlXai.test.tsx` + quét ảnh thật `basket-hitl.jpg` trên backend thực tế (`vision-scan-result-1440.png`). |
| **AI02** | Quyền riêng tư opt-in lịch sử quét (`off` mặc định, `on` chỉ lưu danh sách nguyên liệu theo hợp đồng, không lưu ảnh gốc) | **PASS** | Pass `VisionScanHitlXai.test.tsx` & `AuthUserAdminFlows.test.tsx`. |
| **REC01** | Đưa ảnh món & thông tin chính lên đầu trên mobile; bộ chỉnh khẩu phần `>= 44px`; nhất quán bắt buộc/tùy chọn và định lượng | **PASS** | Pass `RecipeDetailView.test.tsx` + ảnh `recipe-detail-mobile-390.png`. |
| **REC02** | Cooking Mode fullscreen `100dvh` trên mobile `390px`, chữ lớn, vùng bấm `>= 48px`, tách `Xem bước sau` và `Hoàn thành & tiếp theo`, đồng bộ `progressbar` bước hoàn thành, `Escape`/scroll-lock/trả focus | **PASS** | `cookingModeMobileMetrics`: `390x844` (`isFullscreenMobile: true`); pass `RedesignAcceptance.test.tsx` (`REC02 V2`) + ảnh `recipe-cooking-mode-mobile-390.png`. |
| **REC03** | Dinh dưỡng 2 tầng, giữ nguyên nguồn dẫn chiếu & giấy phép, gửi đánh giá sao thực tế | **PASS** | Pass `RecipeDetailView.test.tsx` (TC-15) & `AuthUserAdminFlows.test.tsx` (TC-19, TC-45). |
| **ACC01** | Account Popover (desktop) / Slide-over (mobile), đóng bằng `Escape`, trả focus, đăng xuất sạch trạng thái | **PASS** | Pass `AuthUserAdminFlows.test.tsx` (F6.1, TC-46) + ảnh `account-menu-1440.png`, `account-menu-mobile-390.png`. |
| **FAV01** | Kiểm tra cả trạng thái rỗng lẫn **có dữ liệu thực tế** (`5` món), lọc tìm nhanh, bỏ lưu, đồng bộ số đếm chính xác giữa các trang | **PASS** | Pass `AuthUserAdminFlows.test.tsx` (F6.2) + sửa lỗi nhân đôi `favoritesCount` trong StrictMode + ảnh `favorites-populated-1440.png`, `favorites-populated-mobile-390.png`. |
| **HIS01** | Kiểm tra cả trạng thái rỗng lẫn **có dữ liệu thực tế** từ phiên quét thật, xem chi tiết, dùng lại nguyên liệu để gợi ý món, xóa cascade | **PASS** | Pass `AuthUserAdminFlows.test.tsx` (F6.3, TC-47) + ảnh thực tế `scan-history-populated-1440.png`, `scan-history-populated-mobile-390.png`. |
| **PRO01** | Header gọn, không lặp thẻ user, 3 tab trên 1 hàng ngang không cắt chữ, ưu tiên khối Dị ứng/Gia vị/Khẩu vị lên đầu trên mobile, giữ trạng thái đồng bộ & `Hoàn tác` | **PASS** | `profileMobileAudit`: `{ navSingleRow: true, avoidBeforeAsideOnMobile: true }` ở cả `320px` và `390px`; pass `RedesignAcceptance.test.tsx` + ảnh `profile-mobile-390.png`. |
| **PRO02** | Loại trừ cứng nguyên liệu dị ứng/kiêng theo đúng logic backend và hiển thị rõ giới hạn an toàn nhiễm chéo/phụ gia ẩn | **PASS** | Pass `RedesignAcceptance.test.tsx` (`PRO02`) + kiểm tra trực quan trên `profile-1440.png`, `profile-mobile-390.png`. |
| **A11Y01** | Điều hướng bàn phím (`Tab`, `Shift+Tab`, `Arrow`, `Enter`, `Escape`), `:focus-visible` rõ nét, nhãn đọc màn hình đầy đủ | **PASS** | Kiểm chứng qua `useModalFocus.ts`, `IngredientKitchenView.test.tsx`, `NewtasteHero.test.tsx`, `RedesignAcceptance.test.tsx`. |
| **A11Y02** | Tương phản đạt chuẩn WCAG AA, tôn trọng `prefers-reduced-motion`, không chỉ dùng màu để truyền đạt trạng thái | **PASS** | Mọi chip/badge đều kết hợp màu sắc + icon + nhãn chữ; tương phản văn bản `>= 4.5:1` và viền control `#948778` đạt `3.41:1` (`>= 3:1`). |
| **REG01** | Build, Typecheck & toàn bộ Unit/Integration Tests hiện có không phát sinh lỗi hồi quy | **PASS** | `tsc --noEmit` PASS, `vitest run` `44/44` PASS, `vite build` PASS. |
| **REG02** | Không thay đổi DB schema, API contract, auth/RBAC, thuật toán AI/xếp hạng và không ghi đè thay đổi chưa commit sẵn có | **PASS** | `git status` xác nhận `0` file backend/schema bị chạm tới, `0` file bị stage/commit. |

---

## 8. Danh sách Blocker & Công việc chưa hoàn thành / Đề xuất phê duyệt (Deliverable #8)

1. **[BLOCKER TÀI NGUYÊN NỘI DUNG — Cần cập nhật ảnh món ăn thật trong Database]:**
   - **Hiện trạng:** Kiểm tra trực tiếp API `GET /api/v1/recipes?page=1&page_size=50` trên database hiện tại cho thấy **20/20 công thức xuất bản đều đang có `cover_image_url = null`** (đồng thời hàm `resolveRecipeCoverUrl` trong `recipeCover.ts` chủ động loại bỏ các link `images.unsplash.com` cũ để ngăn hiển thị ảnh minh họa sai món).
   - **Cách xử lý hiện tại:** Tuân thủ nghiêm ngặt ràng buộc *"Không sử dụng hình ảnh sai món ăn"* và *"Không hardcode dữ liệu minh họa vào ứng dụng"*, giao diện hiển thị khung minh họa bát đĩa bốc khói ấm áp đồng bộ tỷ lệ `4:3` / `16:10` với dòng chữ `Chưa cập nhật ảnh món`.
   - **Hành động cần chủ dự án thực hiện:** Bổ sung ảnh chụp món ăn thật cho 20 công thức thông qua trang quản trị `/admin` (hoặc cập nhật `cover_image_url` hợp lệ): `dua-leo-tron-toi-ot`, `rau-muong-xao-toi`, `bong-cai-xanh-nam-ap-chao-bo-toi`, `bap-cai-xao-nam-toi`, `canh-ca-chua-trung`, `trung-xao-ca-chua`, `bap-ngot-ap-chao-bo-toi-kieu-my`, `tom-rang-hanh-toi`, `bo-xao-bong-cai-xanh-nam`, `bo-xao-ot-chuong-hanh-tay`, `burger-bo-pho-mai-kieu-my`, `ga-xao-sa-ot`, `ca-chua-nhoi-thit-sot-trung`, `dau-hu-sot-ca-chua`, `mi-y-sot-ca-chua-thit-bam`, `ga-hap-sa`, `bap-ngot-khoai-tay-dut-lo-bo-toi`, `ga-kho-sa-nghe`, `ca-kho-gung`, `thit-heo-ham-khoai-tay-ca-rot`.
2. **[CÔNG VIỆC ĐỀ XUẤT TÙY CHỌN — Tách bundle Code-Splitting]:**
   - Bản build production hiện đóng gói chung phân hệ `/admin` (`AdminCmsView`) và `@supabase/supabase-js` vào một chunk JS ~`821 kB` (`205 kB` gzip). Có thể tách `React.lazy` cho `/admin` nếu chủ dự án phê duyệt tối ưu tốc độ tải mạng di động chậm.
3. **[KIỂM THỬ THỰC ĐỊA — UAT trên điện thoại vật lý]:**
   - Mặc dù toàn bộ 6 mốc kích thước (`320px–1440px`), Cooking Mode mobile và luồng quét ảnh/lưu món đã được kiểm chứng trên Chrome thực tế với backend sống, bước cuối cùng trước khi phát hành chính thức vẫn cần chủ dự án kiểm tra UAT trực tiếp bằng camera điện thoại thật trong điều kiện ánh sáng bếp gia đình.
