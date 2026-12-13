# Checklist Nghiệm thu & Kịch bản Demo Bảo vệ Học phần

**Phiên bản:** `1.2.0` · **Trạng thái thực thi:** `Verified` (đã hoàn thiện 14/14 thành phần, đồng bộ 53 nguyên liệu gồm *Cua đồng*, 85 công thức VN/EU/US kèm 14 cặp thay thế nguyên liệu, khớp 40/40 tuyến API OpenAPI 3.1 & Postman, kiểm thử tự động Backend `pytest` + Frontend `vitest` + `tsc/vite build` đạt 100%).

## 1. Kiểm tra trước buổi bảo vệ

- [x] Repo có `README.md` hướng dẫn chạy FE/BE/Supabase/Model rõ ràng; không lộ `.env` hay secret key trong Git.
- [x] Toàn bộ tài liệu `docs/` khớp với schema database (PostgreSQL `>= 15`, `unaccent`, `pg_trgm`), `openapi.yaml` (30 paths / 40 operations) và công thức tính điểm trong code đang demo.
- [x] Database (`supabase/seed.sql`, `seed_fixtures.py`, `mockData.ts`) có sẵn 85 công thức Việt (`VN`), Âu (`EU`), Mỹ (`US`) đã kiểm duyệt (`published`, gồm 4 món *Cua đồng* và đa dạng phương pháp chế biến cho toàn bộ 20 lớp YOLO), 53/53 nguyên liệu có nhãn Tầng 1 & USDA Tầng 2, bảng `ingredient_substitutions` có RLS, phân tách rõ 5 gia vị nền (`category = 'pantry'`) và bộ từ đồng nghĩa tiếng Việt (`đậu hũ`/`đậu phụ`, `cua đồng`/`riêu cua`...).
- [x] Công bố rõ `model_version` (`yolo11m-foodvision-v1.2`, family `yolo11m`, huấn luyện trọn **55/55 epochs** gồm 10 epoch `close_mosaic`), `dataset_version` (`food-ingredients-v1.0`), số lớp `K = 20` và bộ báo cáo đánh giá độc lập kèm hiệu chuẩn hậu nghiệm trên toàn bộ `1,470` ảnh `val` / `1,314` ảnh `test` (`backend/configs/yolo_model_artifact.json`, `backend/configs/yolo_test_evaluation_report.json`).
- [x] Tài khoản `User A`, `User B` và `Admin` demo tách biệt trên giao diện Đăng nhập & Hồ sơ Bếp / Admin CMS, không lộ secret key.
- [x] Báo cáo thực nghiệm độc lập đầy đủ (`backend/configs/ranker_ablation_report.json` & `datasets/eval/ranker_gold_scenarios_v1.json`):
  - YOLO11m test (`1,314` ảnh, 55/55 epochs): **`mAP@50 = 0.6156`**, **`mAP@50:95 = 0.3614`** (+20.3% tương đối so với bản cũ `0.3005`), `F1 = 0.6455`, `PERF-01` CPU `p95 = 363.03 ms`; Post-hoc Platt Calibration (fit 100% trên `1,470` ảnh `val`) giảm `val NLL: 0.5198 -> 0.4958`, `test ECE: 0.0412 -> 0.0377`, giảm báo động giả vượt ngưỡng HITL `tau = 0.80` từ `178 -> 107` (`val`, `-39.9%`), `144 -> 131` (`test`) và OOD FP `>= 0.80` từ `20 -> 15` (`-25.0%`).
  - Ranker Ablation hợp nhất LR 18 chiều (`N = 120`): Legacy 4 biến thể `A=0.6462 < B=0.7664 < C=0.9162 < D=0.9426` (`CVR@5 = 0.00%`); Extended 6 biến thể phi tuần hoàn trên KB 85 món thật (`Cohen's Kappa = 0.9803`): `B+ vs B` tăng `nDCG@5 +0.0650` (`p = 3e-6`) & giảm `CVR@5: 14.67% -> 0.00%`, `C vs B+` tăng `nDCG@5 +0.0562` (`p < 1e-6`), `C vs C-` tăng đa dạng `ILD@5: 0.6806 -> 0.7561` (`p < 1e-6`), `D` nâng lên `nDCG@5 = 0.8763`, `ILD@5 = 0.7802`.
  - `PERF-02` (520 công thức, Vectorized NumPy MMR) & Live Supabase `EXPLAIN ANALYZE`: `/recommendations` `p95 = 57.74 ms` (`< 1000 ms`), `/recipes?q=` `p95 = 23.99 ms` (`< 500 ms`), truy vấn `pg_trgm` `BitmapOr` Index Scan trên PostgreSQL thực đạt `0.797 ms`.

## 2. Kịch bản trình diễn liên tục (bao phủ luồng cốt lõi `P0` & 10 kịch bản bảo vệ `DEF-01`..`DEF-10`)

1. **Nhận diện, EXIF & HITL (`DEF-01`, `DEF-02`, `TC-43`):** tải ảnh chụp từ điện thoại có 2+ nguyên liệu → hệ thống tự xoay chuẩn chiều EXIF, xóa GPS, hiển thị `bbox` + `confidence`; thử thêm ảnh mờ/vật thể lạ → hệ thống bật cảnh báo xác nhận HITL hoặc trả `detections=[]`, cho phép sửa/xóa nhãn trực tiếp.
2. **Tìm kiếm tiếng Việt & Thanh gia vị sẵn có (`DEF-06`, `TC-31`):** gõ `dau phu` và `dau hu` (không dấu/đồng nghĩa) vào ô tìm kiếm → hệ thống ánh xạ về cùng một nguyên liệu chuẩn `Đậu hũ`; minh họa bật/tắt một gia vị trên thanh **"Gia vị sẵn có trong bếp"** (`excluded_pantry_ids`).
3. **Suy luận trạng thái, Chấm điểm & Giải thích XAI (`DEF-03`, `DEF-04`, `DEF-10`):** nhập `desired_hours = 0.25`, chọn nguyên liệu chính `main_ingredient_ids`, lọc `cuisine_codes = ["VN"]`; trình diễn sự khác biệt giữa món đủ nguyên liệu (`ready` / `READY`) và món thiếu/chưa xác nhận đủ nguyên liệu (`missing`: `UNKNOWN` vs `MISSING_CONFIRMED`), đối chiếu bảng điểm thành phần XAI khớp phép tính tay (`95.0` / `90.0` / `83.75`) và tính đa dạng kết quả (MMR).
4. **Lọc ràng buộc an toàn & Công thức kiểm duyệt (`DEF-05`, `DEF-09`):** mở chi tiết một công thức `published`, xem khu vực "Gia vị cần chuẩn bị", bước hướng dẫn và thông tin dinh dưỡng kèm `source_url` + tuyên bố miễn trừ trách nhiệm (minh họa quy đổi khẩu phần & ước tính USDA khi có `grams` xác thực ở Giai đoạn 3, và lọc cứng `BLOCKED` khi bật dị ứng ở Giai đoạn 2).
5. **Quyền riêng tư, Cá nhân hóa & Quản trị CMS (`DEF-08`, `SEC-01`, `TC-38`):** đăng nhập `User A` lưu `favorites`/gửi `feedback` (minh chứng `User B` không xem được dữ liệu của `User A`, xóa `scan_session` cascade feedback an toàn); đăng nhập `Admin` tạo món `draft` → kiểm tra chặn `400 RECIPE_NOT_PUBLISHABLE` khi thiếu bước → bổ sung đủ dữ liệu → `publish` → xem `audit_logs`.
6. **Trình bày báo cáo thực nghiệm (`DEF-07`, `AI-01`, `AI-04`):** trình chiếu báo cáo đánh giá độc lập của YOLO (bao gồm cả các lớp khó, không loại lớp yếu sau test theo `NFR-11`) và bảng đối chứng các biến thể hệ gợi ý.

## 3. Bảng nghiệm thu tổng hợp

| Hạng mục | Tiêu chí đạt | Minh chứng cần thu thập | Trạng thái |
|---|---|---|---|
| Nhận thức YOLO, EXIF & HITL (`TP 01, 02, 14`) | `TC-04`..`09`, `TC-43`, `DEF-01`, `DEF-02`, Temperature Scaling & BBox Crop | `yolo_model_artifact.json`, `pytest` TP 01/02/14 | Verified |
| Tiếng Việt `pg_trgm` & Cơ sở tri thức (`TP 03, 10, 13`) | `TC-01`..`03`, `TC-23`, `TC-36`, `DEF-06`, GIN `%` index & 53 NL / 45 món | `seed.sql` == `seed_fixtures.py` == `mockData.ts`, `pytest` | Verified |
| Suy luận trạng thái, Pantry & Dị ứng (`TP 04`) | `TC-10`..`14`, `TC-31`..`35`, `DEF-03`..`05`, `EquipOK`, `DietOK`, `M_main` | Output `pytest` + Contrastive XAI `blocked_summary` | Verified |
| Xếp hạng MCDA, MMR & Giải thích XAI (`TP 05, 07, 09, 14`) | `MATH-03`..`06`, `DEF-10`, Substitutions, Vectorized MMR, Additive XAI | Output `pytest` + UI XAI (`base_score + lr_delta = score`) | Verified |
| Cá nhân hóa LR & Dinh dưỡng 2 tầng (`TP 08, 11`) | `TC-15`, `TC-25`, `DEF-08`, `DEF-09`, Zero Skew, Zero Weight Inflation | `PersonalizationEngine` 18-dim + 53/53 Tier-1 & Tier-2 USDA | Verified |
| Thực nghiệm đối chứng AI & Ranker (`TP 06, 12`) | `AI-01`..`AI-04`, `DEF-07`, 6 biến thể phi tuần hoàn + Wilcoxon + Kappa | `backend/configs/ranker_ablation_report.json` | Verified |
| Bảo mật, RLS, Hợp đồng OpenAPI & Pháp lý | `SEC-01`..`07`, `API-01`..`04`, `LEGAL-01`, `OPS-01`..`03`, 40/40 routes | Test hợp đồng OpenAPI 40/40 + RLS + Admin CMS | Verified |

## 4. Những luận điểm khoa học phải nói rõ khi bảo vệ

- **Kiến trúc 7 tầng phối hợp, không thần thánh hóa một mô hình đơn lẻ:** tính thông minh của hệ thống nằm ở chuỗi phối hợp Nhận thức (YOLO + nhánh phụ CLIP tùy chọn) → Biểu diễn tri thức có cấu trúc → Suy luận trạng thái & Ràng buộc cứng → Quyết định đa tiêu chí (MCDA + MMR) → Học sở thích nhẹ (Logistic Regression) → Kiểm soát lỗi (HITL + XAI) → Thực nghiệm khách quan; **YOLO chỉ phát hiện nguyên liệu trong tập lớp đã học, không tự sáng tác món ăn**.
- **Không giả định thế giới đóng (Open-World Assumption):** không thấy một nguyên liệu trong ảnh chỉ có nghĩa là hệ thống chưa biết (`unknown`) hoặc cần kiểm tra gia vị bếp, khác bản chất với việc người dùng xác nhận đã hết nguyên liệu đó (`confirmed_missing` / `excluded_pantry_ids`).
- **Phân biệt rõ hai cơ chế cập nhật từ phản hồi người dùng:** đánh giá món ăn (`favorites`/`feedback`) cập nhật trọng số sở thích cá nhân $\theta_u$ của mô hình Logistic Regression nhẹ, còn thao tác sửa nhãn ảnh trên giao diện HITL chỉ áp dụng cho phiên hiện tại (và lưu metadata nếu opt-in) — **mô hình YOLO không tự huấn luyện lại tức thời sau một cú nhấp chuột**.
- **Dinh dưỡng hai tầng có căn cứ, tuyệt đối không đoán `gram` từ ảnh 2D:** ở Tầng 1 (`P0`) chỉ hiển thị nhãn định tính có dẫn nguồn; ở Tầng 2 (`P1`) chỉ tính `kcal`/macros từ USDA FoodData Central khi công thức có định lượng `grams` đã kiểm duyệt hoặc người dùng nhập rõ khối lượng, luôn kèm miễn trừ trách nhiệm y tế/dị ứng.
- **Trung thực thực nghiệm & Kiểm thử chéo:** phân biệt rõ con số ví dụ minh họa công thức (`95.0`, `90.0`, `83.75`, `104.4 kcal`) với số liệu đo thực tế trên tập kiểm định độc lập; tuân thủ `NFR-11` không loại bỏ lớp yếu sau khi chạy test.
