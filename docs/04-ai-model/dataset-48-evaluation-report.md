# Báo cáo Kiểm định & Đánh giá Chất lượng Dataset Mở rộng 48 Nhãn (`v2.0`)

- **Phiên bản Dataset:** `foodvision-yolo-48-v2.0.0`
- **Số nhãn mục tiêu:** `48/48` nhãn nguyên liệu chính (khớp 100% Knowledge Base, `0%` gia vị `pantry` theo `BR-12`).
- **Tổng số ảnh sạch (đã khử trùng `scene_id` + `SHA-1` & xoay chuẩn EXIF):** `8,495` ảnh (`27,024` bounding boxes).
- **Tỷ lệ mẫu âm tính khó (`Hard-Negative / OOD Fruits`):** `1,100` ảnh (`12.9%`).
- **Gói huấn luyện Google Colab (`train + val`, khóa tách rời `test` theo `NFR-11`):** `food-ingredients-48-v2-colab.zip` (`531.67 MB`).

## 1. Phân bố Chia tập Chống Rò rỉ (`70% Train / 15% Val / 15% Test`)

| Tập dữ liệu | Tổng số ảnh | Ảnh Hard-Negative | Tỷ lệ Hard-Negative | Tổng số BBox |
| :--- | ---: | ---: | ---: | ---: |
| `train` | 5,944 | 770 | 13.0% | 18,820 |
| `val` | 1,274 | 165 | 13.0% | 4,218 |
| `test` | 1,277 | 165 | 12.9% | 3,986 |

## 2. Thống kê Chi tiết 48 Nhãn Nguyên liệu (`00..47`)

| Mã | `class_name` | Tên tiếng Việt | Nhóm | Số cảnh gốc | Train BBox | Val BBox | Test BBox | Tổng BBox | Đánh giá |
| :-: | :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| `00` | `tomato` | Cà chua | `vegetable` | 352 | 654 | 175 | 114 | **943** | STRONG (>=200 boxes) |
| `01` | `egg` | Trứng gà | `protein` | 340 | 944 | 163 | 162 | **1269** | STRONG (>=200 boxes) |
| `02` | `potato` | Khoai tây | `vegetable` | 340 | 330 | 47 | 112 | **489** | STRONG (>=200 boxes) |
| `03` | `carrot` | Cà rốt | `vegetable` | 338 | 321 | 67 | 75 | **463** | STRONG (>=200 boxes) |
| `04` | `onion` | Hành tây | `vegetable` | 744 | 666 | 131 | 131 | **928** | STRONG (>=200 boxes) |
| `05` | `garlic` | Tỏi | `spice` | 744 | 729 | 135 | 142 | **1006** | STRONG (>=200 boxes) |
| `06` | `chili_pepper` | Ớt | `spice` | 340 | 480 | 109 | 100 | **689** | STRONG (>=200 boxes) |
| `07` | `cucumber` | Dưa leo | `vegetable` | 340 | 487 | 109 | 94 | **690** | STRONG (>=200 boxes) |
| `08` | `cabbage` | Bắp cải | `vegetable` | 340 | 253 | 55 | 56 | **364** | STRONG (>=200 boxes) |
| `09` | `broccoli` | Bông cải xanh | `vegetable` | 145 | 284 | 62 | 61 | **407** | STRONG (>=200 boxes) |
| `10` | `mushroom` | Nấm | `vegetable` | 151 | 285 | 143 | 48 | **476** | STRONG (>=200 boxes) |
| `11` | `tofu` | Đậu hũ | `protein` | 186 | 182 | 35 | 28 | **245** | STRONG (>=200 boxes) |
| `12` | `raw_chicken` | Thịt gà sống | `protein` | 351 | 631 | 159 | 132 | **922** | STRONG (>=200 boxes) |
| `13` | `raw_pork` | Thịt heo sống | `protein` | 372 | 852 | 192 | 208 | **1252** | STRONG (>=200 boxes) |
| `14` | `raw_shrimp` | Tôm tươi | `seafood` | 340 | 571 | 112 | 116 | **799** | STRONG (>=200 boxes) |
| `15` | `whole_fish` | Cá nguyên con | `seafood` | 339 | 336 | 58 | 97 | **491** | STRONG (>=200 boxes) |
| `16` | `ginger` | Gừng | `spice` | 355 | 280 | 55 | 59 | **394** | STRONG (>=200 boxes) |
| `17` | `scallion` | Hành lá | `spice` | 98 | 112 | 18 | 15 | **145** | ADEQUATE (80..199 boxes) |
| `18` | `bell_pepper` | Ớt chuông | `vegetable` | 339 | 285 | 54 | 55 | **394** | STRONG (>=200 boxes) |
| `19` | `sweet_corn` | Bắp ngọt | `vegetable` | 96 | 193 | 37 | 25 | **255** | STRONG (>=200 boxes) |
| `20` | `banh_mi_burger` | Vỏ bánh Burger | `other` | 277 | 243 | 68 | 44 | **355** | STRONG (>=200 boxes) |
| `21` | `bi_dao` | Bí đao | `vegetable` | 79 | 144 | 54 | 23 | **221** | STRONG (>=200 boxes) |
| `22` | `bi_do` | Bí đỏ | `vegetable` | 213 | 373 | 63 | 81 | **517** | STRONG (>=200 boxes) |
| `23` | `bo_lat` | Bơ lạt | `other` | 40 | 62 | 13 | 16 | **91** | ADEQUATE (80..199 boxes) |
| `24` | `bun_tuoi` | Bún tươi | `other` | 163 | 116 | 24 | 24 | **164** | ADEQUATE (80..199 boxes) |
| `25` | `ca_tim` | Cà tím | `vegetable` | 113 | 223 | 41 | 25 | **289** | STRONG (>=200 boxes) |
| `26` | `cai_thia` | Cải thìa | `vegetable` | 340 | 502 | 110 | 115 | **727** | STRONG (>=200 boxes) |
| `27` | `chanh` | Chanh tươi | `vegetable` | 400 | 687 | 126 | 155 | **968** | STRONG (>=200 boxes) |
| `28` | `cua_dong` | Cua đồng | `seafood` | 197 | 170 | 35 | 37 | **242** | STRONG (>=200 boxes) |
| `29` | `dau_phong` | Đậu phộng | `protein` | 340 | 254 | 96 | 52 | **402** | STRONG (>=200 boxes) |
| `30` | `dau_que` | Đậu que | `vegetable` | 50 | 125 | 51 | 38 | **214** | STRONG (>=200 boxes) |
| `31` | `gia_do` | Giá đỗ | `vegetable` | 109 | 269 | 72 | 60 | **401** | STRONG (>=200 boxes) |
| `32` | `hanh_tim` | Hành tím | `spice` | 66 | 500 | 95 | 117 | **712** | STRONG (>=200 boxes) |
| `33` | `la_chanh` | Lá chanh | `spice` | 95 | 66 | 15 | 14 | **95** | ADEQUATE (80..199 boxes) |
| `34` | `me_chua` | Me chua | `spice` | 340 | 2665 | 580 | 544 | **3789** | STRONG (>=200 boxes) |
| `35` | `mi_y` | Mì Ý | `other` | 340 | 242 | 54 | 54 | **350** | STRONG (>=200 boxes) |
| `36` | `mong_toi` | Rau mồng tơi | `vegetable` | 28 | 322 | 25 | 55 | **402** | STRONG (>=200 boxes) |
| `37` | `muc_tuoi` | Mực tươi | `seafood` | 47 | 60 | 24 | 7 | **91** | ADEQUATE (80..199 boxes) |
| `38` | `muop_huong` | Mướp hương | `vegetable` | 41 | 78 | 20 | 21 | **119** | ADEQUATE (80..199 boxes) |
| `39` | `nghe` | Nghệ tươi | `spice` | 87 | 68 | 13 | 16 | **97** | ADEQUATE (80..199 boxes) |
| `40` | `pho_mai_cheddar` | Phô mai Cheddar | `other` | 319 | 565 | 230 | 147 | **942** | STRONG (>=200 boxes) |
| `41` | `rau_day` | Rau đay | `vegetable` | 19 | 299 | 77 | 79 | **455** | STRONG (>=200 boxes) |
| `42` | `rau_muong` | Rau muống | `vegetable` | 288 | 770 | 165 | 182 | **1117** | STRONG (>=200 boxes) |
| `43` | `sa` | Sả | `spice` | 119 | 83 | 18 | 20 | **121** | ADEQUATE (80..199 boxes) |
| `44` | `suon_heo` | Sườn heo | `protein` | 105 | 111 | 28 | 29 | **168** | ADEQUATE (80..199 boxes) |
| `45` | `thit_ba_chi` | Thịt ba chỉ | `protein` | 240 | 418 | 100 | 85 | **603** | STRONG (>=200 boxes) |
| `46` | `thit_bo` | Thịt bò | `protein` | 340 | 384 | 74 | 82 | **540** | STRONG (>=200 boxes) |
| `47` | `xa_lach` | Rau xà lách | `vegetable` | 202 | 146 | 31 | 34 | **211** | STRONG (>=200 boxes) |

## 3. Đánh giá Kiểm định 48 Lớp (`[006]`) & Nâng cấp Data-Centric v3.0 (`[007]`–`[010]`)

- **Hiệu chỉnh Bất đẳng thức Jensen trên Macro-F1 (`[006]`):** `scripts/yolo_eval_metrics.py` và `backend/configs/yolo_48_test_evaluation_report.json` đã tách rõ **Macro-F1 chuẩn** $\frac{1}{C}\sum_c F_{1,c} = 0.7346$ (Bootstrap 95% CI `[0.6775, 0.7908]`) và **Micro-F1** $= 0.7302$ (`Micro-P = 0.7503`, `Micro-R = 0.7113`), loại bỏ sai số lạm phát `+1.88 pp` của phép tính cũ $H(\bar{P}, \bar{R}) = 0.7534$.
- **Minh bạch phạm vi mẫu (`[006]`, `NFR-11`):** Số liệu hiện lưu trong `yolo_48_test_evaluation_report.json` (`mAP@50 = 0.7109`, Bootstrap 95% CI `[0.6413, 0.7770]`, `mAP@50:95 = 0.5135`, CI `[0.4494, 0.5759]`) được đo trên tập con phân tầng **`293 / 1,277` ảnh (`22.9%`)** (trong đó 11 lớp có `n_test = 7`, Wilson 95% CI `[0.646, 1.000]`). Khi chạy trên GPU Colab/Kaggle có đủ tập `test` bị khóa (`1,277` ảnh, `3,986` boxes, `165` ảnh OOD), chạy `python scripts/evaluate_yolo_test.py --weights backend/weights/yolo/ingredients_best.pt --dataset-dir datasets/processed/food-ingredients-48-v2 --report-out backend/configs/yolo_48_test_evaluation_report.json` để cập nhật bảng đánh giá toàn phần 100% kèm Bootstrap 95% CI.
- **Khắc phục pipeline dữ liệu v3.0 (`[007]`–`[010]`):**
  - `[007]`: Áp trần theo số box `MAX_BOXES_PER_CLASS = 1200` (chống lớp `me_chua` `3,789` box lấn át gradient) kết hợp **Instance-level Copy-Paste** riêng trên tập `train` cho 6 lớp hiếm cảnh (`< 70` cảnh: `rau_day`, `mong_toi`, `bo_lat`, `muop_huong`, `dau_que`, `hanh_tim`).
  - `[008]`: Gom cụm cận trùng lặp xuyên kho bằng 64-bit 2D DCT `pHash` (`Hamming <= 6`, kể cả lật ngang) + OpenCLIP cosine (`>= 0.95`) với **Union-Find** (`scripts/dedup_clustering.py`), chia tập tuyệt đối theo `global_cluster_id` và kiểm toán thực nghiệm `cross_split_phash_leaks == 0` (không còn gán cứng `0`).
  - `[009]`: Thay bộ chia đơn nhãn bằng **Sechidis et al. (2011) đa nhãn** (`assign_scenes_stratified`) theo số box trên 48 lớp, giữ tỷ lệ cân bằng `val/test < 1.35x` (thay cho lệch tới `3.43x` ở `muc_tuoi`) và khóa phiên bản `foodvision-yolo-48-v3.0.0`.
  - `[010]`: Mở rộng bộ lọc gia vị `FORBIDDEN_PANTRY_NAMES` đa ngôn ngữ Việt–Anh–Indo (`muoi`, `nuoc mam`, `dau an`, `duong`, `tieu`, `garam`, `gula`, `minyak`, `kecap`, `sauce`...) với kiểm đếm thực nghiệm `pantry_leakage_boxes == 0` theo `BR-12`.
