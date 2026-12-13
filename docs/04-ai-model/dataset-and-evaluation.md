# Dataset, Huấn luyện và Đánh giá Thực nghiệm Mô hình AI

**Phiên bản:** `1.0.0` · **Phạm vi kỹ thuật:** Thành phần 01, Thành phần 12.2 (`IoU`, `mAP@50`, `mAP@50:95`) & Quy tắc minh bạch `NFR-11`.

## 1. Nguồn dữ liệu và nguyên tắc bản quyền ([`ADR-005`](../07-decisions/ADR-005-yolo-licensing.md))

Dự án kết hợp có kiểm soát giữa các bộ dữ liệu công khai có giấy phép mở đã xác minh (`CC BY 4.0` / `CC BY 2.0` / `CC0`) và dữ liệu ảnh bếp thực tế. Mọi nguồn dữ liệu bên ngoài đều được ghi nhận đầy đủ `source_url`, tác giả, giấy phép và số lượng hộp đóng góp trong tệp kiểm toán [`backend/configs/dataset_attribution_v1_1.json`](../../backend/configs/dataset_attribution_v1_1.json) trước khi huấn luyện; tuyệt đối không dùng ảnh Proprietary/No-License và không dùng ảnh người dùng tải lên khi chưa có sự đồng ý tường minh.

| Nguồn dữ liệu | Tác giả / Nền tảng | Giấy phép | URL nguồn | Đóng góp (`v1.1` khóa 20/20 lớp) |
|---|---|---|---|---|
| `food-ingredients-roboflow-v1` (Base + OOD) | Roboflow Universe Community | `CC BY 4.0` | https://universe.roboflow.com | Tập nền 15 lớp + đối chứng âm OOD (đã lọc bỏ 2 nhãn lệch domain `Tree Tomato` & `Akabare Khursani` và toàn bộ 4 nhãn gia vị `pantry`) |
| `food ingredients` (v5, 1x raw `640px`, no aug) | My workspace (Roboflow Universe) | `CC BY 4.0` | https://universe.roboflow.com/my-workspace-idgwe/food-ingredients-2alny/dataset/5 | `1,753` cảnh độc lập / `8,852` hộp bổ sung 16 lớp (`raw_chicken`, `raw_pork`, `raw_shrimp`, `whole_fish`, `ginger`, `tofu`, `garlic`, `carrot`, `onion`, `potato`, `tomato`, `cucumber`, `bell_pepper`...) |
| `Fish` (v1, 1x raw whole market fish) | blxm (Roboflow Universe) | `CC BY 4.0` | https://universe.roboflow.com/blxm/fish-yjekd/dataset/1 | `168` cảnh độc lập / `170` hộp bổ sung lớp `15: whole_fish` |
| `Tofu` (v1) | SAGES (Roboflow Universe) | `CC BY 4.0` | https://universe.roboflow.com/sages/tofu-47uo2/dataset/1 | `165` cảnh độc lập / `246` hộp bổ sung lớp `11: tofu` |
| Google Open Images Dataset v7 (`Broccoli /m/0hkxq`) | Google / Flickr Contributors | `CC BY 4.0` / `CC BY 2.0` | https://storage.googleapis.com/openimages/web/index.html | `80` cảnh độc lập / `143` hộp bổ sung lớp `9: broccoli` |

## 2. Cấu trúc Dataset chuẩn Ultralytics YOLO

```yaml
# data/ingredients.yaml
path: ../datasets/foodvision-v1
train: images/train
val: images/val
test: images/test

names:
  0: tomato
  1: egg
  2: potato
  3: carrot
  # ... khớp danh sách lớp đã khóa ở mốc dataset_ready (không chứa pantry)
```

Mỗi dòng trong tệp nhãn `.txt` tuân theo định dạng `class_index x_center y_center width height` chuẩn hóa trong đoạn `[0, 1]`. Lưu ý: phản hồi của API `POST /api/v1/ai/detect` sử dụng định dạng **`xyxy` (`x1, y1, x2, y2`) chuẩn hóa `[0, 1]` tính trên khung ảnh đã xoay chuẩn theo cờ `EXIF Orientation`** — hai hệ tọa độ này khác nhau và phải được kiểm thử chuyển đổi chính xác ở tầng hậu xử lý.

## 3. Kế hoạch thu thập và phân chia tập dữ liệu chống rò rỉ

- **Mục tiêu thu thập khởi đầu (Pilot):** tối thiểu khoảng `80` đối tượng được gán nhãn trên mỗi lớp mục tiêu để kiểm tra tính khả thi; ưu tiên tăng mẫu cho các cặp lớp dễ nhầm (`raw_chicken` vs `raw_pork`, `cucumber` vs `zucchini`, `tofu`) và đa dạng hóa nền bếp, ánh sáng, góc chụp, mức che khuất.
- **Chia tập `70% train / 15% validation / 15% test` ở cấp `scene/source/session`:** các ảnh chụp trong cùng một phiên hoặc các biến thể augmentation sinh từ cùng một ảnh gốc **tuyệt đối không được rơi vào hai tập khác nhau**.
- **Đóng băng tập `test`:** tập `test` chỉ dùng đúng cho đánh giá báo cáo cuối cùng; mọi thao tác tinh chỉnh `confidence_threshold`, ngưỡng NMS hay ngưỡng cảnh báo xác nhận HITL $\tau$ đều phải thực hiện trên tập `validation`.
- **Tập ảnh đối chứng thực tế & ngoài phân phối (OOD):** bổ sung ảnh **không chứa nguyên liệu**, ảnh nhiều vật thể chồng lấp, ảnh rung/mờ, ảnh thiếu sáng, ảnh chụp dọc có cờ `EXIF Orientation != 1` và vật thể ngoài danh mục để kiểm chứng cơ chế cảnh báo HITL ($\text{Review}(x) = 1$) và luồng dự phòng nhập tay (`FR-18`).
- **Kiểm soát chất lượng gán nhãn:** hộp giới hạn bao sát vật thể, đúng lớp, không vượt biên `[0, 1]`, kiểm tra chéo ngẫu nhiên giữa tối thiểu 2 thành viên trên các lớp khó.

## 4. Nhật ký bắt buộc khi huấn luyện và kiểm định

| Hạng mục | Nội dung bắt buộc ghi nhận để tái lập |
|---|---|
| `Environment` | Hệ điều hành, phiên bản Python / PyTorch / Ultralytics, thông số CPU / GPU / RAM, CUDA |
| `Model` | Biến thể YOLO, trọng số khởi tạo, `model_version`, giấy phép sử dụng |
| `Dataset` | `dataset_version`, mã băm manifest chia tập, danh sách $K$ lớp đã khóa (`dataset_ready`), giấy phép |
| `Training` | Số `epochs`, `batch_size`, `imgsz`, cấu hình augmentation, optimizer, `seed` |
| `Tuning` | Ngưỡng phát hiện `confidence_threshold` (khởi điểm `0.25`), ngưỡng NMS IoU, ngưỡng cảnh báo HITL $\tau$ (khởi điểm `0.80`) chọn trên tập `val` |
| `Artifact` | Đường dẫn lưu trữ có kiểm soát, mã băm SHA-256 của tệp trọng số |
| `Evaluation` | `Precision`, `Recall`, `F1`, `mAP@50`, `mAP@50:95`, bảng per-class `AP50` / `Recall` / `N_test`, ma trận nhầm lẫn và ca lỗi điển hình |
| `Performance` | Độ trễ suy luận và API end-to-end (`p50` / `p95`), mức giới hạn luồng đồng thời, RAM đỉnh |

## 5. Công thức đo lường thực nghiệm AI thị giác (Thành phần 12.2) & Quy tắc `NFR-11`

Bộ đo lường của dự án **tách bạch hoàn toàn giữa chất lượng nhận diện thị giác và chất lượng hệ gợi ý món ăn** (đánh giá hệ gợi ý bằng `Precision@5` và `nDCG@5` được quy định tại [`recommendation-design.md`](../05-recommendation/recommendation-design.md)).

- **IoU (Intersection over Union):**
  \[
  \text{IoU}(B_p, B_g) = \frac{|B_p \cap B_g|}{|B_p \cup B_g|}
  \]
- **Precision, Recall và F1-score:**
  \[
  \text{Precision} = \frac{\text{TP}}{\text{TP} + \text{FP}}, \qquad \text{Recall} = \frac{\text{TP}}{\text{TP} + \text{FN}}, \qquad F_1 = \frac{2 \cdot \text{Precision} \cdot \text{Recall}}{\text{Precision} + \text{Recall}}
  \]
- **`mAP@50` và `mAP@50:95` (Mean Average Precision trên dải ngưỡng IoU):**
  \[
  \text{mAP@50} = \frac{1}{K} \sum_{c=1}^{K} \text{AP}_{c, 0.50}, \qquad \text{mAP@50:95} = \frac{1}{10K} \sum_{t \in \{0.50, 0.55, \dots, 0.95\}} \sum_{c=1}^{K} \text{AP}_{c,t}
  \]
  Trong đó $K$ là tổng số lớp mục tiêu đưa vào đánh giá và $\text{AP}_{c,t}$ là Average Precision của lớp $c$ tại ngưỡng $\text{IoU} = t$, xuất trực tiếp từ công cụ kiểm định chuẩn của Ultralytics:

```python
from ultralytics import YOLO

model = YOLO("models/ingredients_best.pt")
metrics = model.val(data="data/ingredients.yaml", split="test")
print(metrics.box.map50)  # mAP@50
print(metrics.box.map)    # mAP@50:95
```

### Quy tắc minh bạch đánh giá mô hình bắt buộc (`NFR-11`)

1. **Chốt danh sách lớp trước khi đánh giá (`dataset_ready`):** tập $K$ lớp mục tiêu của một phiên bản model phải được khóa trước khi chạy đánh giá cuối cùng trên tập `test` độc lập.
2. **Cấm loại bỏ lớp yếu sau khi chạy test (No post-hoc class dropping):** sau khi đã chạy đánh giá trên tập `test`, **nghiêm cấm loại bỏ các lớp có kết quả thấp khỏi mẫu số tính `mAP@50` / `mAP@50:95`** để nâng khống chỉ số trung bình.
3. **Bắt buộc công bố bảng chi tiết từng lớp:** báo cáo phải công bố đầy đủ **per-class `AP50`**, **per-class `Recall`** và **số lượng mẫu kiểm thử `N_test` của từng lớp** (lưu ý rõ phương sai thống kê cao khi `N_test ≈ 12–15` mẫu ở giai đoạn đầu).
4. **Mục tiêu tham chiếu:** ngưỡng mục tiêu thiết kế là `mAP@50 >= 0.70` trên tập `test` độc lập và độ trễ API detect `p95 <= 10.0s` trên CPU demo (`<= 3.0s` trên GPU); ngưỡng nghiệm thu chính thức được chốt cùng Giảng viên hướng dẫn sau Pilot run.

## 6. Biểu mẫu báo cáo kết quả (Số liệu đo thực tế độc lập trên `split='test'`)

### 6.1. Bảng tổng hợp chất lượng thị giác (`AI-01`, `AI-02`) & độ trễ suy luận (`PERF-01`)

| Model version | Dataset version | Số lớp khóa ($K$) | Ảnh `test` (OOD) | Precision | Recall | F1 | mAP@50 | mAP@50:95 | `p50` / `p95` detect (`PERF-01`) | Trạng thái trọng số |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `yolo11m-foodvision-v1.2` | `foodvision-yolo-v1.0.0` | `20` | `1314` (`149`) | `0.6937` | `0.6036` | `0.6455` | `0.6156` | `0.3614` | `303.85 ms` / `363.03 ms` (`30` req) | `ultralytics_yolo` |

- **Mã băm toàn vẹn:** `dataset_manifest_sha256 = 5eb7b1e7500127be...`, `weights_sha256 = f37acbab26b2168f...`.
- **Ghi chú trung thực thực nghiệm (`NFR-11`):** Trọng số Ultralytics YOLO11s (`imgsz=640`, dataset `v1.1` khóa đầy đủ 20/20 lớp) huấn luyện trên GPU Tesla T4 (`ultralytics_yolo`); tích phân PR-curve theo chuẩn COCO (`conf=0.001`), vận hành tại `conf=0.25`.
- **Kiểm soát OOD & Cảnh báo HITL (`AI-03`, $\tau = 0.80$):** Trên `149` ảnh đối chứng âm (`OOD` không chứa nguyên liệu mục tiêu), số ảnh phát sinh báo động giả là `48`; tỷ lệ hộp dự đoán có `confidence < 0.80` được chuyển sang luồng người dùng xác nhận HITL là `1950 / 3414`.

### 6.2. Bảng chi tiết từng lớp trên toàn bộ $K$ lớp đã khóa (`NFR-11` — Cấm loại lớp yếu sau test)

| `class_index` | Mã nhãn (`code`) | `N_test` (GT boxes) | `TP@50` | `FP@50` | `FN@50` | Precision | Recall | F1 | `AP@50` | `AP@50:95` |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | `tomato` | 175 | 112 | 19 | 63 | 0.8550 | 0.6400 | 0.7320 | 0.7117 | 0.3805 |
| 1 | `egg` | 382 | 322 | 195 | 60 | 0.6228 | 0.8429 | 0.7164 | 0.7875 | 0.4829 |
| 2 | `potato` | 384 | 312 | 96 | 72 | 0.7647 | 0.8125 | 0.7879 | 0.8178 | 0.3696 |
| 3 | `carrot` | 166 | 106 | 69 | 60 | 0.6057 | 0.6386 | 0.6217 | 0.5704 | 0.3063 |
| 4 | `onion` | 225 | 202 | 18 | 23 | 0.9182 | 0.8978 | 0.9079 | 0.9594 | 0.5719 |
| 5 | `garlic` | 265 | 165 | 36 | 100 | 0.8209 | 0.6226 | 0.7082 | 0.6237 | 0.3939 |
| 6 | `chili_pepper` | 468 | 81 | 142 | 387 | 0.3632 | 0.1731 | 0.2344 | 0.1261 | 0.0464 |
| 7 | `cucumber` | 136 | 69 | 50 | 67 | 0.5798 | 0.5074 | 0.5412 | 0.4418 | 0.2389 |
| 8 | `cabbage` | 154 | 104 | 50 | 50 | 0.6753 | 0.6753 | 0.6753 | 0.6817 | 0.3920 |
| 9 | `broccoli` | 57 | 17 | 27 | 40 | 0.3864 | 0.2982 | 0.3366 | 0.2958 | 0.2161 |
| 10 | `mushroom` | 389 | 189 | 88 | 200 | 0.6823 | 0.4859 | 0.5676 | 0.4840 | 0.2443 |
| 11 | `tofu` | 73 | 47 | 21 | 26 | 0.6912 | 0.6438 | 0.6667 | 0.5992 | 0.4089 |
| 12 | `raw_chicken` | 145 | 117 | 15 | 28 | 0.8864 | 0.8069 | 0.8448 | 0.8087 | 0.5328 |
| 13 | `raw_pork` | 206 | 135 | 60 | 71 | 0.6923 | 0.6553 | 0.6733 | 0.6794 | 0.3708 |
| 14 | `raw_shrimp` | 70 | 43 | 45 | 27 | 0.4886 | 0.6143 | 0.5443 | 0.5805 | 0.3615 |
| 15 | `whole_fish` | 70 | 33 | 18 | 37 | 0.6471 | 0.4714 | 0.5455 | 0.5959 | 0.3500 |
| 16 | `ginger` | 58 | 35 | 2 | 23 | 0.9459 | 0.6034 | 0.7368 | 0.5993 | 0.3895 |
| 17 | `scallion` | 127 | 43 | 15 | 84 | 0.7414 | 0.3386 | 0.4649 | 0.4991 | 0.3391 |
| 18 | `bell_pepper` | 270 | 208 | 53 | 62 | 0.7969 | 0.7704 | 0.7834 | 0.8275 | 0.4680 |
| 19 | `sweet_corn` | 68 | 39 | 16 | 29 | 0.7091 | 0.5735 | 0.6341 | 0.6228 | 0.3652 |

### 6.3. Minh bạch trạng thái khóa đầy đủ 20/20 lớp (`NFR-11` — 0 lớp chuyển dự phòng)

Toàn bộ **20/20 lớp nguyên liệu chuẩn** (từ `0: tomato` đến `19: sweet_corn`) đều vượt ngưỡng `>= 80` hộp nhãn tại mốc `dataset_ready` nhờ bổ sung hợp pháp các bộ dữ liệu `CC BY 4.0` / `CC BY 2.0` (`ADR-005`), đạt `0` lớp chuyển dự phòng và `0` lớp loại bỏ hậu kiểm (`post_hoc_dropped_classes = []`). Nhánh tìm kiếm tiếng Việt (`FR-18`) và VLM/CLIP (`TP 02`) tiếp tục đóng vai trò mở rộng cho nguyên liệu ngoài 20 lớp chuẩn (ví dụ: `Sả`, `Nghệ tươi`, `Thịt bò`, `Mực tươi`, `Rau muống`...).

### 6.4. Phân tích cặp lớp dễ nhầm lẫn & vai trò bù đắp của HITL (`TP 14`)

- **Cặp hình thái tương đồng cao:** `raw_chicken` vs `raw_pork` (thớ thịt tươi phụ thuộc ánh sáng vàng/trắng nhà bếp), `tofu` vs phô mai trắng `Paneer` (khối vuông trắng đồng nhất), `cucumber` vs bí ngòi `zucchini`, và `tomato` vs `bell_pepper` đỏ.
- **Vai trò bù đắp của HITL (`TP 14`) & CLIP (`TP 02`):** Mọi phát hiện có $p_{\max} < \tau = 0.80$ tự động đưa vào danh sách `uncertain_ingredients[]` kèm cờ `needs_confirmation = true`; người dùng xác nhận/sửa trực tiếp trên giao diện hoặc tra cứu tiếng Việt không dấu/từ đồng nghĩa (`pg_trgm`) trước khi hệ suy luận 3 trạng thái (`TP 04`) chấm điểm công thức, đảm bảo sai số tầng thị giác không lan truyền mù quáng sang tầng gợi ý.

**Nguồn tham khảo:** Redmon et al. (*CVPR*, 2016), https://docs.ultralytics.com/datasets/detect, https://docs.ultralytics.com/tasks/detect và https://www.ultralytics.com/license.
