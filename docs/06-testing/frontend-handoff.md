# Bàn giao frontend FoodVision AI

## Trạng thái hiện hành — 13/12/2026

Kết quả dưới đây được xác minh trên commit frontend `e17cd63`.

- **Lịch sử quét:** Giỏ có cả nguyên liệu chọn tay và nguyên liệu từ ảnh dùng đủ nguyên liệu để tìm món. Yêu cầu tìm món chỉ gửi mã phiên quét khi giỏ đến từ phiên đó, tránh ghi nguyên liệu ngoài phiên vào lịch sử.
- **Gia vị và yêu thích:** Giữ thay đổi gia vị thủ công trong phiên khi hồ sơ tải về muộn. Tải đủ các trang món đã lưu để hiển thị đúng trạng thái và thao tác trên các món sau 50 mục đầu.
- **Kiểm tra frontend:** `npm run typecheck`, `npm run lint -- --max-warnings=0`, `npm test -- --maxWorkers=2 --minWorkers=1` (**112/112 test, 30/30 file**), `npm run build` và `npm run check:bundle` đều đạt. JavaScript tải ban đầu là **513.176 byte**, còn **147.382 byte gzip**.
- **Smoke test Chrome:** `npm run test:e2e-smoke` chạy trên Vite local (`http://127.0.0.1:5173`), đạt **20/20** ở bốn kích thước màn hình. Các thao tác mở/đóng chế độ nấu và hiện/ẩn thông báo offline đạt. Báo cáo ghi nhận 0 lỗi console và runtime.
- **Nghiệm thu còn mở:** Lượt này kiểm tra lịch sử quét bằng ảnh mẫu và API giả lập. Các hạng mục dùng mô hình YOLO thật, Supabase Auth và thao tác ghi dữ liệu thật trên UAT, trình đọc màn hình và thiết bị vật lý vẫn chờ xác minh. Số liệu live API, Web Vitals và production preview bên dưới thuộc mốc 06/12.
- **Tài liệu lưu local:** `HANDOFF_ANTIGRAVITY.md`, `REDESIGN_REPORT.md` và `REDESIGN_V2_REPORT.md` được lưu cùng bộ ảnh trong `foodvision-redesign/` ở máy làm việc. Quy chuẩn, bàn giao kiểm thử và ghi công ảnh tiếp tục được theo dõi trong Git.

## Trạng thái lịch sử — 06/12/2026 (Hoàn tất 8 Phase Universal Frontend Rules)

Đã hoàn tất đầy đủ **8 phase cải thiện frontend** theo [FRONTEND_IMPROVEMENT_ROADMAP.md](../../FRONTEND_IMPROVEMENT_ROADMAP.md) mà không thay đổi business logic, API contract hay thiết kế đã duyệt (`DESIGN.md`):

- **Static Quality & A11y Lint (`F-P2-08`):** Đã cài đặt ESLint 9 flat config (`@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`), xử lý sạch 37/37 lỗi & cảnh báo; `npm run lint -- --max-warnings=0` đạt exit `0`.
- **Hồi quy đơn vị & tích hợp:** **29/29 file test, 95/95 tests đạt** (`npm test -- --maxWorkers=2 --minWorkers=1`, `0` React warning). `npm run typecheck` đạt (`0` lỗi).
- **Ngân sách Bundle & Build Production:** `npm run build` đạt; `npm run check:bundle` siết trần còn **`540,000 B` raw / `156,000 B` gzip**, kết quả thực đo **`508,939 B` raw / `146,533 B` gzip** (`-40.8%` so với baseline `859,770 B`, `leakedContent: []`).
- **Kiểm chứng Live API & E2E Responsive Production (`vite preview`):**
  - `npm run test:api-smoke` (live FastAPI `127.0.0.1:8000`): **12/12 PASS**.
  - `npm run test:e2e-smoke` (Chrome CDP trên `http://127.0.0.1:4173`): **20/20 PASS** (`360px`, `390px`, `768px`, `1440px` × 5 route: Home, Catalog URL-sync, Kitchen, Detail, Admin Gate; Cooking Mode mở/đóng `Escape`; banner offline hiện/ẩn; `0` lỗi console/runtime).
- **WCAG 2.2 AA, Focus Not Obscured & Web Vitals Production:** Đã kiểm chứng trên 14 view live (0 lỗi landmark/heading/alt/control/duplicateId/overflow/obscuredFocus) và đo Web Vitals Desktop + Mobile throttle (`CLS` giảm từ `0.47–0.63` xuống `0.0005–0.0015` trên Catalog/Detail). Chi tiết đầy đủ tại [phase6-a11y-performance-report.md](phase6-a11y-performance-report.md).
- **Vệ sinh mã nguồn & Design System:** `0` hardcoded hex ngoài `index.css`, `0` `window.confirm()`, `0` `images.unsplash.com`, `0` `transition-all`.

### Cổng nghiệm thu thủ công / ngoài phạm vi FE còn mở trước Production

| Cổng trước production | Tình trạng (06/12/2026) |
|---|---|
| Static Lint (`ESLint + jsx-a11y + react-hooks`), Typecheck, Vitest (`95/95`), Build, Bundle Budget (`<= 540 KB / 156 KB`), Live API Smoke (`12/12`), Responsive Chrome E2E (`20/20`) | **ĐÃ ĐÓNG (PASS)** |
| WCAG 2.2 AA tự động + bàn phím 14 màn hình + Web Vitals production preview (`vite preview`) | **ĐÃ ĐÓNG — TỰ ĐỘNG** *(xem [phase6-a11y-performance-report.md](phase6-a11y-performance-report.md))* |
| Kiểm thử trình đọc màn hình thủ công (**NVDA** Windows / **VoiceOver** iOS Safari) | **CHƯA CHẠY (Manual UAT)** |
| Phiên Supabase Auth thật (đăng nhập/refresh/hết hạn/reauth/đăng xuất offline) & thao tác ghi dữ liệu thật (Favorites/Feedback/Preferences/History/CMS CRUD) trên tài khoản UAT | **CHƯA CHẠY (Cần tài khoản & môi trường UAT có thể khôi phục)** |
| Thiết bị vật lý iPhone Safari & Android Chrome (bàn phím ảo, notch safe area, cử chỉ vuốt Back, camera) | **CHƯA CHẠY (Physical Device UAT)** |
| AI nhận diện thật (`backend/weights/yolo/ingredients_best.pt` `111,663 B` ≠ manifest `19,192,410 B`, thiếu `ultralytics`) | **BỊ CHẶN — BACKEND/ML** *(không sửa manifest/bypass)* |

---

## Trạng thái lịch sử — 05/12/2026

Phần kiểm tra trực quan desktop/mobile do chủ dự án tự thực hiện theo yêu cầu mới nhất; không còn chờ agent điều khiển trình duyệt. Các ghi chú mất kết nối công cụ bên dưới là lịch sử, không phải yêu cầu mở lại Computer Use.

- API localhost: 11 endpoint đạt; health/danh mục/nguyên liệu trả 200, dữ liệu cá nhân và CMS chặn guest bằng 401. Luồng alias “đậu phụ” → gợi ý ≤15 phút → chi tiết 4 người đạt; không ghi dữ liệu tài khoản.
- Hồi quy toàn bộ sau bổ sung ảnh: **24 files / 77 tests đạt**. Không còn lỗi assertion URL của lượt trước. Node vẫn phát cảnh báo localStorage môi trường test; không có test thất bại.
- Bốn ảnh tuyển chọn có nguồn, giấy phép và đúng mapping món. Hai ảnh bổ sung cùng trang nguồn được Vite phục vụ HTTP 200. Cụm ảnh đầu trang dùng ba ảnh món thật; kho công thức khác vẫn có thể thiếu ảnh.
- Build production và budget JS đạt ở bản ảnh mới: tải đầu 576844 bytes / gzip 153552 bytes, giảm 32.9% raw so với baseline. Chưa đo Web Vitals production.
- AI preflight vẫn thất bại: hash/size trọng số không khớp manifest, thiếu ultralytics. Không sửa manifest để hợp thức hóa artifact.
- Các lần mất listener/API smoke thất bại ghi ở phần lịch sử đã được thay bằng kết quả API đạt ở trên. Phiên đăng nhập thật, mutation cá nhân/CMS và AI vẫn là cổng riêng chưa đóng.

### Anh kiểm tra trực quan

1. Trang chủ ở desktop và mobile: ảnh không vỡ, tên món đúng ảnh, nguồn ảnh mở được, nút dừng xoay hoạt động.
2. Tủ bếp: chọn/xóa nguyên liệu, ưu tiên, kiểm tra gia vị, đổi thời gian; không tràn ngang hoặc bị bàn phím che.
3. Quét ảnh: mục chưa chắc chắn mặc định chưa chọn; sửa tên, xác nhận và hủy giữ đúng nguyên liệu.
4. Công thức: đổi khẩu phần, nguyên liệu trước phần giải thích gợi ý, chế độ nấu và quay lại; kiểm tra zoom 200% và điện thoại thật.

Các phần tiếp theo lưu bằng chứng theo từng lượt. Mục trạng thái hiện hành ở đầu tài liệu ghi kết quả xác minh mới nhất.

## Cải thiện sau trải nghiệm người dùng

- Gia vị tóm tắt “Đang tính sẵn … · Kiểm tra”; mở khay giải thích đây là giả định, chưa xác nhận. Đổi nhãn dấu sao thành “Ưu tiên dùng”, input thành “Nhập nguyên liệu đang có”; API/ranking không thay đổi.
- Khối điểm chi tiết chuyển xuống sau hướng dẫn nấu và dùng details đóng mặc định. Nguyên liệu/định lượng và hướng dẫn xuất hiện trước giải thích xếp hạng. Thẻ món nói ngắn “Cần thêm”, giảm câu nhắc lặp.
- Phần giải thích công nghệ trang chủ được thu gọn thành “FoodVision giúp bạn chọn món thế nào?”, copy đời thường, giữ CTA/giỏ mẫu và phong cách hiện tại.
- Quét: hướng dẫn ngắn, vùng xác nhận 48px/checkbox 20px; trạng thái “Cần bạn xác nhận”/“Đã chọn” thay tỷ lệ lặp ở danh sách; “Sửa tên” là disclosure riêng, chọn mục vẫn bắt buộc. Không thay kết quả mô hình.
- Ảnh Commons có kiểm tra nội dung và giấy phép: canh cà chua trứng (NNU-10-HanRongrong, CC BY 3.0), đậu hũ nhồi thịt sốt cà chua (HungryHuy, CC BY 2.0). Ghi tác giả/license trên ảnh, nguồn/license/bài gốc trên chi tiết; chỉ dùng fallback theo đúng slug. Xem `frontend/public/recipes/CREDITS.md`.
- Chưa có nguồn ảnh đạt yêu cầu cho đậu hũ chay sốt cà chua/bò xào hành tây; giữ placeholder, không dùng ảnh nhồi thịt cho món chay. Hai ảnh đã thêm không có nghĩa toàn bộ kho đã được bổ sung ảnh.
- Hồi quy 24 files / 77 tests đạt; bổ sung test ảnh đúng slug/fallback và khối điểm mặc định đóng, nằm sau nguyên liệu. Build/typecheck đạt; ngân sách JS vẫn đạt. Những assertion copy cũ được cập nhật theo câu chữ mới, không bỏ test.
- Chưa quan sát trực quan lại bản sửa trong lượt này: IAB không khả dụng, cửa sổ ứng dụng native đang thu nhỏ. Cần rà desktop/mobile mới; không suy nghiệm thu hình ảnh từ jsdom.

## Cập nhật kiểm thử tích hợp sau bàn giao mã nguồn

Backend và frontend đã khởi chạy lần lượt tại `http://127.0.0.1:8000` và `http://127.0.0.1:5173` bằng môi trường hiện có; không thay `.env`, không đổi database. Sandbox chặn socketpair loopback của asyncio nên lệnh khởi chạy và HTTP local được chạy ngoài sandbox theo approval của công cụ. Trạng thái không có listener trong báo cáo đợt 5 bên dưới là bằng chứng lịch sử, đã được thay thế bởi kết quả này.

| Kiểm tra mới | Kết quả |
|---|---|
| Frontend hồi quy | 23 files / 76 tests đạt |
| Backend hồi quy đầy đủ | 69 passed, 2 failed, 1 skipped |
| Smoke API mở rộng | 11 endpoint đạt: health/catalog/ingredients 200, cá nhân/5 phân hệ CMS không token trả 401 |
| Luồng công khai qua HTTP | Alias đậu phụ → Đậu hũ; gợi ý ≤15 phút → chi tiết cho 4 người đạt |
| Gợi ý giỏ Đậu hũ/Cà chua | HTTP 200, 20 kết quả; giới hạn 15 phút trả 4 món, không có món vượt giới hạn |
| Frontend route/proxy | `/`, `?tab=kitchen`, `/admin` trả HTML; `/api/v1/health` và recipes trả JSON 200 qua Vite |
| CORS | Origin localhost:5173 được phản hồi đúng |
| Quét ảnh mẫu repo, save_history=false | HTTP 200, model yolo11s-foodvision-v1.1, 0 detections, không có scan_id; chưa nghiệm thu chất lượng nhận diện |
| Browser tích hợp lượt này | Công cụ báo local browser access unavailable; không có xác minh trực quan mới |

### Hai lỗi chặn nghiệm thu AI

1. `test_card20_item1_yolo_weights_and_sha256_manifest` thất bại: `backend/weights/yolo/ingredients_best.pt` hiện chỉ 111,663 bytes, SHA-256 `4f8e9f2fc507aced5a755ec29304020cecb0397b956ea1b5fe94aa133565b4ab`; manifest khai báo 19,192,410 bytes và SHA-256 `f72e4c58607722028f247002d6cc7afe63c6c5a4b6519118a045f14f761e03e5`. Chưa có artifact đúng để phục hồi; không sửa manifest/seed/checksum để hợp thức hóa file hiện tại.
2. `test_perf01_30_consecutive_detect_requests_meet_latency_sla` thất bại vì `ModuleNotFoundError: ultralytics`. Chưa xác nhận latency SLA; cần runtime tương thích với artifact đã xác minh. Không cài thêm thư viện để che vấn đề trọng số hoặc coi HTTP 200/empty là AI đạt.

Đã thêm `scripts/check_ai_artifact.py` để kiểm tra tồn tại/hash/size/runtime và trả exit 1 khi không khớp. Không tự tải/ghi đè trọng số, không thay model active trong database. Cần cung cấp đúng artifact theo manifest hoặc một bộ artifact + manifest/seed/evaluation đã được xác minh nhất quán trước khi đóng cổng AI.

Hai cảnh báo test backend: Starlette deprecation về httpx và pytest chưa nhận `asyncio_default_fixture_loop_scope`. Không phải nguyên nhân 2 test thất bại ở trên. Phiên Supabase thật, mutation dữ liệu tài khoản/CMS và điện thoại thật vẫn chưa nghiệm thu.

Ngày 05/12/2026. Bàn giao mã nguồn và kết quả kiểm chứng cục bộ, chưa triển khai production. Giữ thiết kế hiện tại, không thay backend/database.

## Phạm vi đã triển khai

- Shell, danh mục, chi tiết/khẩu phần/nấu, tủ bếp, quét ảnh/xác nhận, gợi ý, xác thực, yêu thích, lịch sử và hồ sơ; CMS đủ 5 phân hệ có layout riêng.
- Token giao diện chung và palette CMS, responsive, field mobile 16px, vùng bấm, focus/keyboard, safe area, reduced motion. Chi tiết nghiệm thu đợt 1–4 ở [checklist](frontend-completion-plan.md).
- Loading/rỗng/lỗi/retry, chống ghi trùng, abort và bỏ response cũ theo view/tài khoản; giữ draft và cảnh báo khi rời form. Retry mutation chỉ do người dùng chủ động, không replay sau reauth.
- Đợt 5: lazy load danh mục/chi tiết/tủ bếp/gợi ý/cá nhân/CMS; phần quét chỉ tải khi mở. FeatureBoundary có trạng thái chờ, lỗi tải và hành động quay lại/tải lại, không tự reload.
- Ưu tiên ảnh hero trung tâm và ảnh chính chi tiết; ảnh card/dưới fold tiếp tục lazy + async decoding, giữ khung aspect ratio. Font đang dùng `display=swap` và preconnect; thêm preconnect nguồn ảnh hero hiện có, không đổi ảnh/font thiết kế.
- Nhận cả tên public key Supabase trong mẫu root và tên anon cũ; từ chối placeholder trước khi tạo client. Không thay logic quyền server.

## Kết quả đo build

Đo build cùng repository, dependency và điều kiện local; baseline là build cuối đợt 4. Kích thước dùng kB thập phân. Gzip sau chia file là tổng nén từng file tải ngay, bao gồm vendor.

| Chỉ số | Cuối đợt 4 | Sau đợt 5 |
|---|---:|---:|
| JS cần tải ngay khi mở trang chủ | 859.77 kB | 575.37 kB |
| JS cần tải ngay, gzip | 214.74 kB | khoảng 153.08 kB |
| Giảm JS tải ngay | — | 33.1% raw / 28.7% gzip |
| CSS toàn app | 65.07 kB | 65.16 kB |
| CSS gzip | 12.33 kB | 12.34 kB |
| Tổng JS tất cả feature | 859.77 kB | 866.66 kB |

Tổng mã không giảm: có thêm boundary và overhead chia chunk. Lợi ích là không tải các feature chưa dùng ở lần mở đầu. Supabase SDK vẫn tải đầu để giữ phục hồi session hiện có. CMS ~88.73 kB, chi tiết ~42.48 kB, tủ bếp ~26.84 kB, quét ~30.03 kB được tải theo nhu cầu (chưa cộng dependency dùng chung của từng feature).

`npm run check:bundle` kiểm tra tổng static import graph từ manifest: tối đa 620,000 bytes raw / 170,000 bytes gzip; kiểm tra các feature quan trọng còn là dynamic entry. Build không còn chunk >500 kB; không đổi warning threshold. Chưa đo LCP/INP/CLS/Lighthouse trong môi trường production có kiểm soát, không suy điểm Web Vitals từ dung lượng file.

## Kiểm thử

Lệnh tái lập và cấu hình có tại [frontend/README.md](../../frontend/README.md). Chạy test rồi build tuần tự, không chạy đồng thời gây cạnh tranh tài nguyên. Giữ lockfile hiện tại.

Kết quả cuối: **23 files / 76 tests đạt**, build/typecheck đạt, budget bundle đạt; `git diff --check` không có lỗi whitespace. Môi trường Node v26.13.1, npm 11.20.0. API smoke chưa đạt vì không có dịch vụ đang lắng nghe cổng 8000, không gộp vào kết quả pass của test giả lập.

- Hồi quy tự động bao phủ danh mục/tìm/lọc, tủ bếp/gợi ý/thời gian, ảnh/EXIF/sửa nhãn, favorite/rating, profile/history, quyền CMS, session/reauth/logout, draft và response đến trễ.
- Test lỗi import mới: feature thất bại chỉ gọi loader một lần, có hành động phục hồi, đổi route thoát trạng thái lỗi. Test ảnh/quét chờ feature tải thật qua findBy, không preload để che độ trễ.
- Cấu hình Supabase: publishable/anon tương thích và placeholder không được coi là đã cấu hình.
- Bộ test không gọi dịch vụ AI/Supabase thật. Cảnh báo localStorage của Node runtime là cảnh báo môi trường kiểm thử; không tắt cảnh báo để che lỗi.
- Browser localhost sau tối ưu: tab kiểm tra riêng đi qua home → danh mục → chi tiết → nấu → tủ bếp → mở/đóng quét; đã quan sát chế độ nấu và quét ở 390×844, không ghi nhận error/warn trong console của luồng này. Đây là dev server, không phải phép đo tải production/throttling. Viewport override đã reset, không thay tab đang dùng của người dùng.

## API thật và cổng nghiệm thu chưa đóng

Lượt `npm run test:api-smoke` ngày 05/12/2026 không kết nối được tới `127.0.0.1:8000`; kiểm tra TCP không thấy listener cổng 8000 trên máy thực thi. Không khởi tạo backend, không upload, không gửi credential và không ghi/xóa dữ liệu. Không coi dữ liệu hiển thị ở dev browser là bằng chứng toàn bộ API thật đã đạt.

| Cổng cần thực hiện trước production | Tình trạng |
|---|---|
| Health/danh mục/nguyên liệu và 401/403 API thật | Chạy lại smoke khi có backend đúng địa chỉ |
| Supabase login/refresh/expiry/reauth/logout offline | Chờ môi trường và tài khoản thử nghiệm |
| Favorite/rating/profile/history và CMS mutation | Chờ dữ liệu thử có thể phục hồi; xác minh phía server khi ngắt mạng |
| AI thật: upload, đổi ảnh/hủy, xác nhận, không lưu ảnh gốc | Chờ dịch vụ/mô hình AI hoạt động |
| iPhone Safari/Android: bàn phím, notch, gesture Back, zoom 200% | Chưa nghiệm thu trên thiết bị thật |
| LCP/INP/CLS, mạng chậm và tải production mới/cũ | Chưa đo runtime production |

Các giới hạn hợp đồng: lịch sử hiện lưu nhận diện ban đầu; bản sửa/xác nhận được dùng cho tìm món, chưa có endpoint lưu bản sửa vào lịch sử. Ảnh công thức thiếu có placeholder; không gán ảnh stock thành ảnh món thật. Không tự phát minh endpoint hay tuyên bố an toàn dị ứng ngoài cơ sở dữ liệu công thức.

## Điểm vào để bảo trì

| Nội dung | Nơi sửa |
|---|---|
| Token/màu/font/responsive dùng chung | frontend/src/index.css, DESIGN.md |
| Route và lazy feature | frontend/src/App.tsx |
| Tải màn hình/lỗi chunk | frontend/src/shared/ui/FeatureBoundary.tsx |
| Auth/phiên và public config | frontend/src/features/auth/ |
| Request cancellation, draft guard, modal focus | frontend/src/shared/utils/ |
| API client và contract | frontend/src/shared/api/ |
| Budget build và smoke API đọc | frontend/scripts/ |

Chưa commit/push/deploy. Trạng thái “đã bàn giao mã nguồn” tách biệt với nghiệm thu production ở các cổng trên.

### Bổ sung ảnh món — 2026-12-05

- Bổ sung đậu hũ sốt cà chua (Mickey Đại Phát, CC BY-SA 4.0) và bò xào ớt chuông hành tây (You Le, Unsplash License). Nguồn và điều kiện tại `frontend/public/recipes/CREDITS.md`. Ảnh minh họa tổ hợp món, không cam kết đúng từng bước công thức.
- Cụm ảnh đầu trang dùng ba ảnh món đã xác minh, có ghi công và đường dẫn nguồn; giữ bố cục và điều khiển xoay ảnh. Ảnh mới lần lượt 247150 và 117307 bytes.
- Sửa footer ghi công để chỉ hiển thị khi đang dùng ảnh được tuyển chọn, tránh gắn tác giả sai cho ảnh API thay thế.
- Build production và 10 kiểm thử liên quan (hero, ảnh, chi tiết) đạt. Lượt toàn bộ trước sửa assertion URL: 76 đạt, 1 lỗi assertion tuyệt đối/tương đối; assertion đã sửa và nhóm liên quan chạy lại đạt.
- Chưa nghiệm thu trực quan bản ảnh mới desktop/mobile: CUA báo `Local browser access is unavailable for this chat`; cửa sổ native đang thu nhỏ và công cụ không cung cấp thao tác khôi phục được hỗ trợ. Không tính kiểm thử DOM là bằng chứng responsive thực tế.
