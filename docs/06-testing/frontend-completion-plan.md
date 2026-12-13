# Hoàn thiện frontend — kế hoạch và kiểm kê

Ngày chốt 04/12/2026. Giữ giao diện hiện tại; đợt 1 không commit/push/deploy.

## Màn hình và trạng thái cần nghiệm thu

Các file dưới đây tương đối với `frontend/src`.

| Màn | File chính | Trạng thái |
|---|---|---|
| Trang chủ | features/recipes/HomeView.tsx, components/NewtasteHero.tsx, HeroImageShowcase.tsx | tải/lỗi, ảnh lỗi, shortcut, reduced motion |
| Danh mục | features/recipes/RecipeCatalogView.tsx, components/RecipeCard.tsx, RecipeFilterBar.tsx, RecipePagination.tsx | tìm/lọc/trang, loading/rỗng/lỗi, yêu thích |
| Chi tiết/nấu | features/recipes/RecipeDetailView.tsx | tải/lỗi, khẩu phần, nguyên liệu, bước nấu, cooking modal, Back |
| Tủ bếp | features/search/IngredientKitchenView.tsx, components/* | autocomplete, tên đồng nghĩa, chọn/xóa, pantry, thời gian, draft |
| Quét | features/vision/VisionScanPanel.tsx, components/BoundingBoxStage.tsx | chọn/đổi ảnh, pending, định dạng lỗi, dịch vụ lỗi, xác nhận |
| Gợi ý | features/recommend/RecommendationResultsView.tsx, components/* | loading/rỗng/lỗi, nấu ngay/còn thiếu, lọc, giải thích |
| Xác thực | features/auth/AuthModal.tsx, NewtasteAuthSurface.tsx, AuthContext.tsx | login/signup/quên mật khẩu, validation, pending, lỗi, hết phiên/logout |
| Yêu thích | features/user/FavoritesView.tsx | guest, tải/rỗng/lỗi, lưu/bỏ lưu, đánh giá |
| Lịch sử | features/user/ScanHistoryView.tsx | tải/list/detail, rỗng/lỗi, xác nhận xóa, chọn lại nguyên liệu |
| Hồ sơ | features/user/PreferencesView.tsx | tải, sửa/hoàn tác, dị ứng/kiêng, lưu lỗi, chưa lưu |
| Cổng CMS | features/admin/AdminCmsView.tsx | checking, guest, forbidden, lỗi, authorized |
| CMS công thức | features/admin/AdminRecipesSection.tsx | danh sách/tìm, tạo/sửa/xóa, validation/pending/lỗi |
| CMS nguyên liệu | features/admin/AdminIngredientsSection.tsx | danh sách/tìm, tên đồng nghĩa, tạo/sửa/xóa, lỗi |
| CMS nhãn | features/admin/AdminNutritionTagsSection.tsx | danh sách, chỉnh nhãn/nguồn, pending/lỗi |
| CMS AI | features/admin/AdminAIModelsSection.tsx | tải, cấu hình/thao tác API cho phép, quyền, pending/lỗi |
| CMS nhật ký | features/admin/AdminAuditLogsSection.tsx | tải/lọc/phân trang nếu hỗ trợ, rỗng/lỗi |

## Component dùng chung

| Nhóm | Nguồn | Phạm vi |
|---|---|---|
| Token | index.css, ../tailwind.config.js | D1: nguồn runtime duy nhất |
| Button/Badge/Alert/Empty/Skeleton | shared/ui/index.tsx | D1 token; D2 trạng thái |
| Shell/heading/menu/cá nhân | shared/components/AppLayout, PageHeading, SiteNavigationDrawer, PersonalSpaceLayout | D1 token; D4 layout/keyboard |
| Tìm món | shared/components/RecipeSearchBox.tsx | D1 token; D3/4 tương tác |
| Tìm nguyên liệu/tag/pantry | features/search/components | D3 nghiệp vụ; D4 đồng bộ |
| Form/input/select và toast | phân tán tại các feature | D2/4 trích component có nơi dùng thực |
| Focus modal | shared/utils/useModalFocus.ts | giữ nền tảng, D4 kiểm tra |
| Ảnh món | shared/components/RecipeImage.tsx | D4/5 layout/hiệu năng |

## Checklist

[x] nghĩa hoàn tất bằng chứng nguồn; không thay thế nghiệm thu trực quan.

### Đợt 1
- [x] D1.1 Kiểm kê màn hình/component/trạng thái.
- [ ] D1.2 Ảnh baseline desktop/mobile và so sánh sau sửa.
- [x] D1.3 Chốt màu/font/radius/shadow; type/spacing scale trong DESIGN.md.
- [x] D1.4 CSS variables → Tailwind, giữ alpha và alias.
- [x] D1.5 Token hóa shared UI/shell, contract cho component các đợt sau.
- [x] D1.6 Đồng bộ PRODUCT.md/DESIGN.md theo hướng đã chọn.

### Đợt 2

Các dấu [x] dưới đây xác nhận phần mã nguồn; nghiệm thu trình duyệt/API thật là cổng riêng, chưa được đóng.
- [x] D2.1 Favorite pending/error/retry theo món tại trang chủ/danh mục/chi tiết và bỏ lưu trong yêu thích; khóa đồng bộ theo ID, bỏ phản hồi của phiên cũ. Nghiệm thu browser/API thật vẫn chờ.
- [x] D2.2 Skeleton tải đầu, refresh giữ dữ liệu, submit trên nút.
- [x] D2.3 Phân biệt rỗng/không khớp/tải lỗi, phục hồi phù hợp.
- [x] D2.4 Toast/validation thống nhất không đẩy bố cục.
- [x] D2.5 Abort/stale response theo màn/tài khoản, rà API idempotency trước retry mutation.
- [x] D2.6 Giữ nội dung, Back/chưa lưu/hết phiên, đủ auth/cá nhân/CMS.

### Đợt 3
- [x] D3.1 Shortcut quét/hồ sơ và nhãn nhóm khớp hành động.
- [x] D3.2 Nhập/chụp → xác nhận → tìm; tùy chọn nâng cao có thứ tự.
- [x] D3.3 Autocomplete active item cuộn vào tầm nhìn, keyboard, phương ngữ, UUID không trùng.
- [x] D3.4 Rõ thời gian mong muốn và giới hạn bắt buộc.
- [x] D3.5 Đường thiết lập thực phẩm tránh luôn có; pantry/cấu hình đang áp dụng rõ.
- [x] D3.6 Đổi ảnh/lỗi/nhận diện không chắc chắn; xác nhận, tìm món, nấu ngay/còn thiếu.

Các dấu [x] đợt 3 xác nhận mã nguồn và kiểm thử tự động. Desktop đã kiểm tra trực tiếp khung tủ bếp/bộ thời gian/modal quét; camera thiết bị, responsive và dịch vụ AI thật còn cổng nghiệm thu riêng.

### Đợt 4
- [x] D4.1 Shell/menu/footer/search/Back nhất quán — mã nguồn và desktop/mobile viewport.
- [x] D4.2 Danh mục/card/filter/pagination — bộ lọc tablet hai cột, phân trang giới hạn số nút.
- [x] D4.3 Chi tiết/khẩu phần/nguyên liệu/chế độ nấu — token chung, safe area và full screen mobile.
- [x] D4.4 Auth/yêu thích/lịch sử/hồ sơ — token chung, form mobile, vùng bấm và chữ nhập.
- [x] D4.5 CMS đủ 5 phân hệ, giữ layout dữ liệu riêng — palette riêng có token; bảng cuộn trong vùng, modal quản lý focus.
- [ ] D4.6 Mã responsive/keyboard/vùng chạm/reduced motion/safe area đã triển khai; nghiệm thu zoom, bàn phím ảo và Safari/iPhone/Android thật còn mở.

### Đợt 5
- [x] D5.1 Lazy load danh mục/chi tiết/tủ bếp/gợi ý/cá nhân/CMS; quét tải khi mở. CMS không nằm trong graph JS tải đầu.
- [x] D5.2 Ảnh hero/chi tiết được ưu tiên, ảnh dưới fold lazy/async, giữ aspect ratio; font swap/preconnect hiện có. Nghiệm thu CLS production tách ở D5.3.
- [ ] D5.3 Đo bundle cùng điều kiện trước/sau đã đạt; còn runtime LCP/INP/CLS trên production. Không tăng warning threshold.
- [x] D5.4 Hồi quy state/async/session/draft/quét và chunk failure; có budget aggregate JS kiểm tra bằng manifest.
- [ ] D5.5 Smoke API công khai và chặn guest đã đạt khi backend chạy cổng 8000; còn phiên đăng nhập/mutation cá nhân/CMS và chất lượng AI thật. Xem kết quả hiện hành trong frontend-handoff.md.
- [x] D5.6 Polish và bàn giao mã nguồn, hướng dẫn chạy/build/hosting cùng bằng chứng/giới hạn. Không đồng nghĩa đã nghiệm thu production.

## Ma trận và bằng chứng

Viewport 360/390/430/768/1024/1440px; mỗi màn tải/rỗng/lỗi/nội dung dài, focus/keyboard/zoom/layout. Touch tổng hợp, Safari iPhone thật và API thật ghi riêng, không suy từ jsdom.

Luồng lõi: nhập nguyên liệu → tìm → mở món → nấu; ảnh → AI → sửa/xác nhận → tìm → món. Tài khoản: login → yêu thích/đánh giá → hồ sơ → lịch sử → logout. CMS dùng tài khoản quản trị và không có quyền ở môi trường thử.

Baseline trước D1: build đạt, 10 file/44 tests đạt; main JS 821.35 kB / gzip 205.49 kB. Không coi đây là ngân sách cam kết.

Ảnh baseline chưa có: IAB timeout localhost; Windows CUA bị dừng vì không xác định URL đủ chắc chắn. Chưa có kết luận pixel/mobile/contrast. D1.2 chờ công cụ trình duyệt hoạt động. Không thay backend/database hoặc xác minh dữ liệu thật trong D1.

Token mới áp dụng cho shared UI/shell. Feature/CMS hardcode, toast và reduced motion thuộc đợt sau; không tuyên bố đã đồng bộ toàn app.

### Kết quả sau chỉnh D1

- Build production đạt; main JS 820.91 kB / gzip 205.60 kB; CSS 65.98 kB / gzip 12.13 kB. CSS tăng khi semantic và legacy cùng tồn tại; chuyển feature ở đợt 4 và đo lại ở đợt 5.
- Vitest: 10/10 file, 44/44 tests đạt. 29 mapping màu hợp lệ; CSS build giữ canvas/95 và font variables. git diff --check không lỗi whitespace.
- D1.2 chờ ảnh baseline; chưa nghiệm thu trực quan toàn đợt.

### Tiến độ đợt 2 — lượt đầu

- D2.1: dùng chung mutation theo phiên và recipe ID, không đổi trạng thái tim khi request thất bại. Retry giữ ý định lưu/bỏ lưu ban đầu. Đổi phiên hoặc unmount hủy và bỏ qua response cũ; không tự retry request ghi dữ liệu.
- D2.2/D2.3 một phần: home/catalog giữ công thức đã tải khi refresh; catalog báo rõ kết quả cũ chưa theo bộ lọc mới. Chi tiết giữ định lượng đã nhận thành công khi đổi khẩu phần thất bại, có thử lại. Trang chủ có empty state thực.
- D2.4 một phần: success toast yêu thích ở góc phải dưới, tự ẩn 3 giây, đóng tay được và không đẩy bố cục; lỗi yêu thích giữ tại trang kèm retry. Chưa chuẩn hóa toast của tất cả auth/cá nhân/CMS.
- D2.5 một phần: home/catalog hủy request khi đổi điều kiện/unmount; favorite mutation loại response phiên cũ. Chưa audit hết async ở lịch sử/hồ sơ/CMS.
- D2.6 còn mở: Back/chưa lưu/phiên hết hạn và auth recovery trên toàn hệ thống.
- Test thêm: khóa duplicate, concurrent khác món, retry bỏ lưu, account switch, unmount; catalog giữ dữ liệu khi lỗi và bỏ response lọc cũ đến trễ.
- Chưa có browser/API thật; không ghi nhận toàn bộ đợt 2 đã hoàn tất.

### Tiến độ đợt 2 — cập nhật 05/12/2026

- Xác thực: bắt rejection mạng, giữ input, mở khóa submit khi lỗi; khóa đồng bộ tránh submit trùng, không đưa response form đã unmount vào UI.
- Hồ sơ: snapshot theo chủ tài khoản; không dùng cấu hình người trước cho người sau. Abort/bỏ response tìm nguyên liệu cũ, báo rõ nguồn tìm thất bại. Không ghi đè draft khi request tải chậm; retry tải hồ sơ có guard và lưu thất bại giữ draft. Mutation hủy/bỏ response sau unmount, có success toast chung.
- Điều hướng hồ sơ: guard cả đường tìm món trên header, popstate và đăng xuất; khi từ chối rời trang, giữ draft và phục hồi URL. Đã kiểm thử popstate không có metadata; nhánh history.go và vuốt Safari cần browser thật.
- Lịch sử quét: latest-request thắng khi chọn chi tiết; request cũ bị abort và bỏ qua. Lỗi chi tiết có retry riêng; lỗi xóa ở trong dialog, không mất phiên khi lỗi. Refresh giữ danh sách đã có; page được key theo account.
- CMS đủ 5 section: read/write có scope theo vòng đời view, request cũ không cập nhật state; khóa ghi đồng bộ; control/form disable lúc ghi; giữ bảng cũ khi reload, phân biệt tải lỗi với rỗng và retry chỉ đọc. Form lỗi giữ dữ liệu và hiển thị ngay trong form. Success dùng toast thay banner thành công đẩy bảng.
- Nhãn mô hình AI: bỏ response chọn model cũ, không âm thầm biến lỗi tải nhãn thành danh sách rỗng không giải thích.
- Kiểm chứng: typecheck/build production đạt; 14 files / 56 tests đạt; git diff --check không lỗi whitespace. Main JS 839.49 kB / gzip 209.92 kB, code splitting vẫn thuộc đợt 5.

D2 chưa đóng toàn bộ: còn cảnh báo bản nháp các form CMS, trải nghiệm phiên Supabase hết hạn/đăng xuất mạng chậm, chuẩn hóa phản hồi đánh giá món và các luồng remaining, nghiệm thu browser/API thật. Không đánh dấu toàn bộ D2.2–D2.6 hoàn tất từ test jsdom.

### Chốt phần mã nguồn đợt 2 — 05/12/2026

- Bản nháp CMS: guard dùng chung theo editor; xác nhận trước khi đóng modal, đổi mục quản trị, Back hoặc logout. Từ chối giữ nguyên trường đã sửa; đang gửi dữ liệu chặn rời form. Tạo mới công thức hủy request mở editor cũ để tránh ghi đè form mới. Label AI đã lưu cập nhật baseline để không cảnh báo nhầm.
- Phiên hết hạn: 401 có request-token được đối chiếu với token hiện hành; 401 cũ không ảnh hưởng phiên mới. Chặn gửi tiếp credential đã bị từ chối, mở đăng nhập lại và giữ danh tính cục bộ/bản nháp. Danh tính cục bộ không cấp quyền API; quyền vẫn do máy chủ xác minh. Không tự replay thao tác ghi dữ liệu. Reauth cùng tài khoản không tháo form CMS đang mở trong lúc xác minh lại; đổi tài khoản đi qua guard bản nháp.
- Logout: xóa phiên giao diện ngay, chờ SDK tối đa 1.5 giây. Dấu logout cục bộ chặn getSession/auth event cũ phục hồi phiên. Login được serialize và bị chặn trong lúc SDK logout cũ chưa hoàn tất để tránh nó xóa nhầm phiên mới. Không tuyên bố đã thu hồi token máy chủ khi offline.
- Đánh giá món: khóa gửi đồng bộ, hủy/bỏ response khi đổi recipe/user, giữ sao/ghi chú khi lỗi, không tự retry. Có cảnh báo nội dung chưa gửi; thành công cập nhật baseline. Control chỉnh đánh giá khóa lúc gửi để tránh ghi đè bản sửa mới.
- Phản hồi: các success toast dùng chung vùng xếp dọc để tránh đè nhau; lỗi có hành động giữ tại nơi thao tác. Cổng CMS lỗi xác minh có retry riêng; lỗi tải chi tiết món phân biệt 404 và lỗi kết nối.
- Gợi ý: chỉ giữ kết quả khi khớp toàn bộ điều kiện request. Thay nguyên liệu/dị ứng/gia vị/account loại kết quả cũ ngay, kể cả request mới thất bại; không giữ món của cấu hình an toàn cũ chỉ để giảm skeleton. Refresh cùng điều kiện có thể giữ kết quả.
- Build production cuối: main JS 848.67 kB / gzip 212.25 kB; CSS 66.34 kB / gzip 12.24 kB. Cảnh báo bundle vẫn thuộc đợt 5.

#### Cổng nghiệm thu còn mở

- [ ] Trình duyệt desktop/mobile: baseline, modal, vùng toast, Back/Forward thật và safe area.
- [ ] Safari iPhone thật: swipe Back, bàn phím và dialog xác nhận.
- [ ] Supabase/API thật: expiry/refresh, cùng tài khoản reauth giữ draft CMS, logout offline, 401/403, thu hồi quyền.
- [ ] Kiểm tra mạng thực bị ngắt trong lúc ghi: xác minh trạng thái máy chủ trước khi retry thủ công, vì abort ở trình duyệt không đảm bảo giao dịch máy chủ đã bị hủy.

Không có commit/push/deploy hoặc thay đổi database trong lượt này. Các bài kiểm thử session dùng SDK/fetch giả lập; không thay thế các cổng trên.

#### Kết quả kiểm chứng cuối đợt 2

- Build production đạt; kiểm thử toàn bộ cuối cùng: 18 files, 65/65 tests đạt với `npm test -- --maxWorkers=2 --minWorkers=1`.
- Một lượt chạy không giới hạn worker đồng thời build có 2 timeout 5 giây; lượt chạy lại giới hạn 2 worker đạt toàn bộ, không nới timeout hoặc bỏ bài kiểm tra.
- Các test mới bao phủ từ chối bỏ draft CMS, 401 đến trễ, reauth không replay mutation, logout tối đa 1.5 giây, login/getSession cũ không phục hồi phiên đã logout, đánh giá gửi lỗi/duplicate/đổi recipe, và ẩn kết quả gợi ý cũ khi cấu hình tránh nguyên liệu thay đổi.
- Đợt 2 hoàn tất phần triển khai được kiểm chứng tự động; nghiệm thu trình duyệt/Safari/API thật ở cổng riêng vẫn chưa hoàn tất.

### Chốt phần mã nguồn đợt 3 — 05/12/2026

- Lối tắt trang chủ mở đúng quét ảnh và thiết lập thực phẩm cần tránh. Nhóm công thức Âu ghi đúng phạm vi bộ lọc.
- Tủ bếp giữ nguyên giao diện; luôn có đường mở hồ sơ, giải thích luồng nhập/quét → kiểm tra → gợi ý tự cập nhật. Gia vị có trạng thái đang tải/lỗi; không báo giả đủ 5 loại khi chưa có dữ liệu.
- Autocomplete bỏ nguyên liệu ngừng hoạt động/gia vị, ID ARIA riêng từng instance, cuộn mục active vào vùng nhìn khi dùng bàn phím; abort và loại response truy vấn cũ.
- Thời gian có hai chế độ cạnh nhau: ưu tiên xếp hạng hoặc chỉ món không vượt quá số phút. Chế độ giới hạn truyền `max_total_minutes`; Linh hoạt bỏ giới hạn. Lưu chế độ trong draft, kiểm tra phút hợp lệ 1–720 khi khôi phục.
- Quét ảnh truyền AbortSignal qua kiểm tra file và API. Đổi ảnh/hủy/đóng/đổi tài khoản bỏ kết quả cũ, dọn preview URL, xóa lựa chọn ảnh cũ; xác nhận khóa đồng bộ tránh thêm trùng. Lỗi có retry phù hợp, nhập thủ công giữ tủ bếp đang có.
- Kết quả AI: nguyên liệu không chắc chắn không tự chọn; ID trùng giữa hai nhóm được đưa về nhóm cần kiểm tra. Sửa nhãn gộp UUID, loại pantry/inactive đã biết, chỉ thêm mục đã xác nhận; giữ nguyên liệu nhập trước. Giữ các nhóm món nấu ngay/còn thiếu và giải thích nguyên liệu cần bổ sung.
- Hợp đồng lịch sử: API hiện lưu nhận diện ban đầu, chưa có endpoint lưu bản sửa sau xác nhận. UI giải thích rõ bản sửa áp dụng cho tìm món; không tuyên bố bản sửa đã được lưu lịch sử.
- Kiểm chứng: 20 files, 70/70 tests đạt (`npm test -- --maxWorkers=2 --minWorkers=1`); build production/typecheck đạt. Main JS 854.45 kB / gzip 214.09 kB; CSS 66.34 kB / gzip 12.24 kB. Cảnh báo bundle tiếp tục xử lý ở đợt 5.
- Trình duyệt localhost: đã quan sát trực tiếp desktop trang tủ bếp, mở/đóng bộ chọn thời gian và modal quét; focus trở lại nút quét khi đóng. Chưa thực hiện upload/API AI thật, camera điện thoại hoặc nghiệm thu đa viewport; không suy các kết quả này từ jsdom.

### Đợt 4 — đồng bộ màn hình và mobile, 05/12/2026

- Giữ màu, font và bố cục hiện tại. 23 component phía người dùng chuyển các màu chuẩn từ hex sang token chung (home, danh mục, chi tiết, gợi ý, tủ bếp, quét, auth và cá nhân). CMS giữ palette ấm đậm riêng, gom 10 màu chính vào CSS variables; không ép bảng quản trị thành card công thức.
- Mobile: field/select/textarea 16px để tránh focus zoom iOS; button/summary có chiều cao tối thiểu 44px, button có chiều rộng tối thiểu 44px dưới 768px. Nội dung dài có thể xuống dòng, phần tử grid/flex không ép rộng trang. Đây là CSS thích ứng, chưa thay thế kiểm tra bàn phím ảo thiết bị.
- Danh mục: bộ lọc một cột trên điện thoại, hai cột trên tablet, hàng đầy đủ từ 1024px. Phân trang chỉ hiện đầu/cuối và lân cận trang hiện tại, có dấu lược bỏ, không tạo hàng trăm nút; giữ nhãn trang cho trình đọc màn hình.
- Nấu ăn: viewport-fit=cover, khoảng đệm safe area cho scan/nấu toàn màn hình và thanh CTA đáy; toast đứng trên thanh nấu khi cần. Giữ cách theo dõi bước/khẩu phần hiện có.
- CMS: đủ 5 bảng có vùng cuộn ngang nhận focus bàn phím và tên truy cập. Form create/mapping/register có max-height theo 100dvh và cuộn nội bộ; drawer công thức có phần thân min-height:0, footer không co và không che vùng thao tác. Ô tìm quản trị có aria-label.
- Dialog CMS dùng chung focus trap, khóa nền và Escape qua cùng guard bản nháp; khi hủy đóng giữ nội dung, khi đóng trả focus về nút mở. Menu CMS mobile là portal dialog có tên, aria-expanded/controls, Escape và tự đóng khi sang desktop. Tab kết quả gợi ý hỗ trợ ArrowLeft/Right, Home/End với roving tabindex.

#### Kiểm tra đợt 4

- Toàn bộ Vitest: 21 files, 73/73 tests đạt. Bài mới bao phủ phân trang 100 trang, bàn phím tab gợi ý, menu quản trị Escape/khôi phục focus. Test guard CMS được bổ sung đường Escape từ chối bỏ draft và đóng khi chấp thuận.
- Build production/typecheck đạt: main JS 859.77 kB / gzip 214.74 kB; CSS 65.07 kB / gzip 12.33 kB. Cảnh báo JS >500 kB giữ nguyên, xử lý code splitting ở đợt 5.
- Trình duyệt IAB localhost: quan sát home, danh mục, chi tiết/nấu, auth, yêu thích, lịch sử rỗng, hồ sơ và đủ 5 phân hệ CMS ở khung 360/390px; danh mục tablet 768px có hai cột bộ lọc. Dùng tài khoản thử nghiệm qua nút có sẵn, không ghi/xóa dữ liệu.
- Đo DOM tủ bếp và chi tiết món ở 360/390/430/768/1024/1440px: document.scrollWidth không vượt innerWidth. Ở mobile, chi tiết/hồ sơ không có nút hiển thị thấp hơn 44px; select chi tiết và input auth đạt 16px. Bảng nguyên liệu 640px nằm trong vùng cuộn ~347px ở khung 390px.
- Form nguyên liệu ở 390×500: panel cao 466px, nội dung 527px, cuộn được; focus ban đầu ở nút đóng, root inert; Escape đóng, bỏ inert và trả focus về “Thêm nguyên liệu”. Đã kiểm tra màu panel thực tế khớp rgb(250,245,238) sau token hóa.
- Một lượt kiểm thử còn assert hex class cũ đã thất bại khi chuyển sang token; cập nhật assertion theo token tương đương, lượt toàn bộ sau đó đạt 73/73. Không nới timeout hoặc bỏ bài.
- Preview riêng cổng 5174 không truy cập được từ IAB; đã dừng process do agent mở. Kiểm tra cuối thực hiện trên 5173, không dừng server của người dùng; viewport override đã được reset.

Cổng còn mở: thiết bị iPhone/Android thật, bàn phím ảo, gesture/swipe Back, zoom 200%, safe area có notch thật và các trạng thái cá nhân/CMS dài/rỗng/lỗi trên mọi breakpoint. Các screenshot/DOM viewport xác nhận bố cục; không xác nhận cảm ứng hay Safari. Không thay backend/database, không commit/push/deploy.

### Đợt 5 — tối ưu và bàn giao mã nguồn, 05/12/2026

- Chia route/feature bằng React.lazy; shell và trang chủ giữ tải đầu. CMS, danh mục, chi tiết, tủ bếp, gợi ý, cá nhân tải theo nhu cầu; quét là chunk riêng chỉ tải khi mở. FeatureBoundary có trạng thái chờ và lỗi tải, người dùng chủ động quay lại/tải lại; không tự reload hoặc replay mutation.
- Tách React và Supabase vendor để cache riêng; không đổi dependency/lockfile, không tăng chunk warning limit. Supabase vẫn tải đầu để giữ khôi phục phiên.
- Đo build cuối: static graph JS mở home 575,374 bytes / 153,077 bytes gzip, giảm 33.1% raw / 28.7% gzip so baseline D4 859.77/214.74 kB. Entry riêng 201.94 kB; tổng mã tất cả feature 866,659 bytes (overhead chia file/boundary tăng nhẹ). CSS 65.16 kB / gzip 12.34 kB. Không gọi mức giảm bundle là mức cải thiện Web Vitals.
- `npm run check:bundle` kiểm tra graph static imports từ manifest và dynamic entry bắt buộc, budget 620 kB / 170 kB gzip. Build/typecheck và budget đạt, không còn warning chunk >500 kB.
- Ảnh trung tâm hero có high priority; ảnh chính chi tiết eager/high; card ảnh tiếp tục lazy/async và fallback thật. Giữ khung ảnh, font swap và bổ sung preconnect nguồn ảnh hero. React 18 dùng thuộc tính HTML fetchpriority tương thích, không để warning prop trong console.
- Auth public config nhận publishable key theo template root và anon key cũ, từ chối giá trị placeholder. Template frontend đã ghi rõ cấu hình API/auth, không dùng secret key ở VITE_*.
- Sau lazy load, 3 bài quét cũ thất bại do truy vấn đồng bộ trước khi feature tải; đổi sang findBy chờ đúng UI, không preload hoặc bỏ bài. Test mới bao phủ lỗi import/thoát trạng thái lỗi khi đổi route và public config.
- Browser dev sau tối ưu: home → catalog → chi tiết → nấu → tủ bếp → mở/đóng quét đạt; quan sát nấu/quét ở 390×844, không có console error/warn trong lượt này. Không upload hoặc ghi dữ liệu. Đã reset viewport, không thay tab đang dùng của người dùng. Đây không phải đo tải production.
- API smoke chỉ đọc đã thử, không kết nối được 127.0.0.1:8000; TCP không thấy listener. Không khởi chạy backend, không gửi credential, không coi mock/SDK giả lập là API thật.
- Bàn giao tại [frontend/README.md](../../frontend/README.md) và [frontend-handoff.md](frontend-handoff.md), có lệnh chạy/kiểm tra, yêu cầu SPA fallback/API proxy/cache assets và cổng cần nghiệm thu trước production.
- Kiểm chứng cuối: 23 files / 76 tests đạt; build/typecheck và budget bundle đạt; git diff --check không có lỗi whitespace. Môi trường Node v26.13.1 / npm 11.20.0. Không thêm dependency hoặc thay lockfile ở D5.

Phần chưa đóng được ghi riêng: D1.2 baseline lịch sử chưa có; D4.6 thiết bị/keyboard/zoom thật; D5.3 runtime production; D5.5 tích hợp API và AI thật. Không đánh dấu toàn bộ 5 đợt đã nghiệm thu production từ test local.

### Kiểm thử tích hợp bổ sung — backend đã chạy

- Đã bật backend 8000/frontend 5173 và xác minh Vite proxy, CORS, API công khai cùng cổng 401 của cá nhân/5 phân hệ CMS. `test:api-smoke` mở rộng có alias → gợi ý giới hạn 15 phút → chi tiết 4 người, đạt.
- Frontend 76/76 tests đạt; backend 69 passed / 2 failed / 1 skipped. Hai lỗi là artifact AI local không khớp hash/size manifest và thiếu ultralytics ở benchmark. Không sửa checksum để bỏ qua lỗi; thêm preflight chỉ đọc.
- Ảnh mẫu gửi local với save_history=false trả 200 nhưng 0 detections, không lưu phiên; chưa coi nhận diện AI đạt. Không có mutation tài khoản/database.
- Công cụ browser hiện không truy cập được trong chat, nên chưa có kiểm chứng trực quan tích hợp mới. Chi tiết bằng chứng và hash artifact tại [báo cáo bàn giao](frontend-handoff.md).
