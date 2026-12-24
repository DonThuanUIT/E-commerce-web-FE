# Plan thiết kế lại giao diện Atelier

Ngày lập: 2026-12-24. Phạm vi đợt này: bản thiết kế giao diện mới trên canvas. Chưa sửa code trong `src/`.

## Vấn đề của giao diện hiện tại

- Font tiêu đề `Syne` không có bộ ký tự tiếng Việt, nên chữ có dấu (ví dụ "QUẢN TRỊ") bị trộn hai font.
- Font mặc định là `JetBrains Mono` (font cho code), làm trang đăng nhập và quản trị khó đọc, không hợp với thời trang.
- Khu vực khách hàng dùng `Inter`, khu vực quản trị dùng `Syne` và `JetBrains Mono`: hai phần trông như hai sản phẩm khác nhau.

## Nhóm subagent

| Vai trò     | Model  | Lý do chọn model                                      | Kết quả bàn giao                                         |
| ----------- | ------ | ----------------------------------------------------- | -------------------------------------------------------- |
| Leader      | Opus   | Quyết định hướng thiết kế, cần khả năng phán đoán cao | Design brief, design system, component chung, duyệt cuối |
| Researcher  | Sonnet | Đọc nhiều trang web, tổng hợp                         | Báo cáo tham khảo các website thời trang                 |
| Auditor     | Haiku  | Đọc code và liệt kê, việc rõ ràng, khối lượng lớn     | Danh sách chức năng từng màn hình phải giữ lại           |
| Illustrator | Opus   | Vẽ ảnh sản phẩm mẫu, khó về mặt hình ảnh              | Bộ ảnh sản phẩm mẫu                                      |
| Designer A  | Opus   | Các màn hình quyết định ấn tượng đầu tiên             | Trang chủ, danh mục, chi tiết sản phẩm, bản mobile       |
| Designer B  | Sonnet | Biểu mẫu và luồng mua hàng theo quy tắc đã chốt       | Giỏ hàng, thanh toán, đơn hàng, đăng nhập                |
| Designer C  | Sonnet | Bảng dữ liệu theo quy tắc đã chốt                     | Tổng quan, đơn hàng, sản phẩm, tồn kho (quản trị)        |
| QA          | Haiku  | Chạy công cụ đo và ghi lại lỗi                        | Báo cáo tương phản, tràn khung, dấu tiếng Việt           |

## Task

| #   | Task                                                     | Người làm            | Phụ thuộc |
| --- | -------------------------------------------------------- | -------------------- | --------- |
| T1  | Tham khảo website thời trang hiện đại                    | Researcher           |           |
| T2  | Kiểm kê chức năng và dữ liệu của giao diện hiện tại      | Auditor              |           |
| T3  | Chốt hướng thiết kế, màu, font, component chung          | Leader               | T1, T2    |
| T4  | Tạo ảnh sản phẩm mẫu                                     | Illustrator          | T3        |
| T5  | Trang chủ, danh mục, chi tiết sản phẩm (desktop, mobile) | Designer A           | T3, T4    |
| T6  | Giỏ hàng, thanh toán, đơn hàng, đăng nhập                | Designer B           | T3, T4    |
| T7  | Các màn hình quản trị                                    | Designer C           | T3, T4    |
| T8  | Review chéo: A xem C, B xem A, C xem B; QA đo tất cả     | Designer A, B, C, QA | T5–T7     |
| T9  | Sửa theo review                                          | Designer A, B, C     | T8        |
| T10 | Duyệt cuối: đạt hoặc trả lại kèm danh sách sửa           | Leader               | T9        |
| T11 | Kiểm tra lần cuối và xuất bản artifact                   | Phiên làm việc chính | T10       |

Quy tắc review: người làm không tự duyệt màn hình của mình. Mỗi lỗi ghi rõ màn hình, vị trí, mức độ và cách sửa. Khi hai bên không đồng ý, leader quyết định.
