# FoodVision AI — frontend

React 18, TypeScript, Vite và Tailwind. Giữ giao diện ivory/terracotta hiện tại; CMS có palette ấm riêng.

## Chạy trên Windows / PowerShell

Tại thư mục repository:

```powershell
cd frontend
npm ci
# Chỉ tạo khi chưa có .env.local; giữ cấu hình hiện tại nếu đã có.
Copy-Item .env.example .env.local
npm run dev
```

Mở http://localhost:5173. `npm ci` cần kết nối registry; nếu node_modules đã cài đúng lockfile, có thể chạy dev ngay. Môi trường kiểm chứng đợt 5: Node v26.13.1, npm 11.20.0; không thay dependency hoặc lockfile trong đợt 5.

## Chọn dữ liệu mẫu hoặc API thật

Trong `frontend/.env.local`, đặt `VITE_API_MOCK_MODE=true` để xem dữ liệu mẫu có nhãn. Đặt `false` để dùng API thật; lỗi API sẽ được hiển thị, không âm thầm thay bằng dữ liệu mẫu. Khởi động lại dev server sau khi sửa biến môi trường.

Mặc định `VITE_API_BASE_URL=/api/v1`; dev server chuyển tiếp tới backend tại `http://127.0.0.1:8000`. Backend cần được chạy và cấu hình riêng. File `.env` ở root không tự thay thế `frontend/.env.local` theo Vite root hiện tại.

Đăng nhập thật cần `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY`, hoặc tên tương thích cũ `VITE_SUPABASE_ANON_KEY`. Chỉ dùng public/publishable key; mọi `VITE_*` đều được nhúng vào mã trình duyệt. Không đưa service-role/secret key vào đây. Production giữ `VITE_ENABLE_DEV_AUTH=false`; dev/test có tài khoản thử nghiệm theo thiết kế hiện tại, quyền API vẫn do backend xác minh.

Nếu dùng tên `VITE_SUPABASE_ANON_KEY`, xóa hoặc để trống `VITE_SUPABASE_PUBLISHABLE_KEY` trong file cấu hình; publishable key được ưu tiên khi cả hai cùng có giá trị.

## Kiểm tra trước khi bàn giao

Chạy tuần tự để không gây timeout khi test và build tranh tài nguyên:

```powershell
npm run lint
npm run typecheck
npm test -- --maxWorkers=2 --minWorkers=1
npm run build
npm run check:bundle
npm run test:api-smoke
npm run test:e2e-smoke
```

Build có typecheck; đầu ra là `frontend/dist`. `npm run lint` chạy ESLint 9 (`@eslint/js`, `typescript-eslint`, `react-hooks`, `jsx-a11y`). `check:bundle` đọc manifest và cộng toàn bộ dependency JS tải ngay của entry, kiểm tra budget **`540 kB` raw / `156 kB` gzip** và các feature phải tải riêng. `test:e2e-smoke` tự khởi chạy `vite preview` trên cổng `4173` và kiểm chứng 4 mốc viewport (`360px`, `390px`, `768px`, `1440px`) cùng luồng tương tác cốt lõi trên Headless Chrome. Không dùng kích thước riêng file index để đánh giá hiệu năng.

Kiểm tra API đang chạy, chỉ đọc và không dùng credential:

```powershell
npm run test:api-smoke
# Nếu backend ở địa chỉ khác:
$env:FOODVISION_SMOKE_API_BASE = 'http://localhost:8000/api/v1'
npm run test:api-smoke
```

Lệnh smoke kiểm tra health, danh mục, alias nguyên liệu, gợi ý với giới hạn thời gian, chi tiết khẩu phần và cổng xác thực của cá nhân/5 phân hệ CMS; không kiểm tra đăng nhập, upload hoặc các thao tác lưu dữ liệu. `npm run preview` phục vụ build để xem thử; production cần reverse proxy `/api/v1` tới backend, hoặc build với API URL phù hợp và CORS backend tương ứng.

Chạy backend bằng virtualenv đã cài ở repo (terminal khác, từ thư mục gốc):

```powershell
& backend/.venv/Scripts/python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

Mở API docs tại http://127.0.0.1:8000/docs. Nếu chưa có virtualenv, cài theo `backend/requirements.txt`; runtime AI còn cần đúng artifact và thư viện mô hình. Kiểm tra artifact mà không sửa file:

```powershell
& backend/.venv/Scripts/python.exe scripts/check_ai_artifact.py
```

Lượt tích hợp mới nhất đã chạy được backend/proxy; kiểm tra AI còn thất bại vì trọng số local không khớp manifest và môi trường thiếu ultralytics. Xem báo cáo bàn giao trước khi tuyên bố AI sẵn sàng.

## Triển khai build

- Cấu hình SPA fallback: các đường như `/admin` trả `index.html`; `/api/v1/*` chuyển tới backend, không trả HTML frontend.
- `index.html` cần được revalidate, assets có hash có thể cache lâu. Deploy đồng bộ và giữ assets bản trước trong thời gian chuyển phiên để tránh chunk cũ bị 404.
- Khi một feature tải lỗi, ứng dụng giữ shell và hiển thị hành động quay lại/tải lại; không tự reload và không tự lặp thao tác ghi.
- Biến môi trường được chốt lúc build; sửa cấu hình hosting sau build không đổi các `VITE_*` đã nhúng.

Kết quả, số đo và cổng chưa nghiệm thu: [Bàn giao frontend](../docs/06-testing/frontend-handoff.md). Lộ trình 5 đợt: [Checklist triển khai](../docs/06-testing/frontend-completion-plan.md).
