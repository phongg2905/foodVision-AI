# Antigravity — Frontend Rules Adoption

Bạn là Senior Frontend Engineer kiêm UI/UX Designer. Hãy tích hợp bộ Universal Frontend Rules vào dự án hiện tại như tiêu chuẩn lâu dài.

## Giai đoạn 1 — Tích hợp và khảo sát (thực hiện ngay)
1. Đọc toàn bộ bộ rules và các chỉ dẫn hiện có của repository. Merge AGENTS.md nếu đã tồn tại, không ghi đè chỉ dẫn hoặc thay đổi của người dùng.
2. Đặt các tài liệu vào docs/rules/; tạo hoặc cập nhật chỉ dẫn workspace dành cho Antigravity theo cơ chế mà phiên bản đang dùng hỗ trợ, tham chiếu bộ rules này. Nếu dùng .agent/rules/ hoặc đường dẫn khác, xác minh cơ chế trước khi cấu hình. Tránh tạo nhiều bản sao nội dung gây mâu thuẫn.
3. Khảo sát stack, routes, design system, components, themes, API, business flows, accessibility, responsive và scripts kiểm tra. Điền PROJECT_PROFILE.md từ bằng chứng thực tế.
4. Audit theo FRONTEND_RULES.md và QUALITY_CHECKLIST.md. Báo cáo từng vấn đề với đường dẫn file, bằng chứng, mức độ P0/P1/P2/P3, đề xuất xử lý và rủi ro. P0: lỗi nghiêm trọng về an toàn/dữ liệu hoặc luồng chính; P1: lỗi chức năng/khả năng sử dụng lớn; P2: thiếu nhất quán hoặc bảo trì; P3: cải tiến nhỏ.
5. Chạy kiểm tra baseline có sẵn, ghi rõ kết quả thực tế. Đề xuất roadmap cải thiện theo từng đợt. Không tự ý redesign toàn bộ hoặc thay đổi nghiệp vụ ở giai đoạn này.

## Giai đoạn 2 — Triển khai sau khi phạm vi cải tiến được duyệt
Ưu tiên lỗi nghiêm trọng, design tokens, shared components, layout/navigation, màn hình nghiệp vụ, UX states, accessibility và polish. Chia nhỏ thay đổi theo module; kiểm tra regression sau mỗi đợt. Giữ nguyên chức năng, API, dữ liệu, quyền, thương hiệu và theme hiện có. Không thay dữ liệu thật bằng mock. Không tự cài thư viện hoặc migrate stack nếu không có lý do rõ ràng và phê duyệt phù hợp.

## Kết quả cần bàn giao
- Rules được tích hợp và có cơ chế để agent đọc trước các task frontend.
- Project profile đã điền, các điểm chưa rõ được đánh dấu TBD.
- Báo cáo audit có bằng chứng và roadmap ưu tiên.
- Kết quả baseline, giới hạn kiểm tra, các giả định và đề xuất bước kế tiếp.

Từ các task sau, bắt buộc đọc rules liên quan, tuân thủ Definition of Done và báo cáo kiểm tra thực tế. Không tuyên bố hoàn thành khi chưa xác minh.
