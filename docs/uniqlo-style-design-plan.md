# Plan thiết kế giao diện Atelier theo phong cách Uniqlo

- Ngày lập: 2026-12-24. Trạng thái: **đã duyệt ngày 24/12/2026, chỉ làm phía khách**; trang quản trị để sau.
- Tiến độ: **xong. Nhóm duyệt toàn bộ phần khách (Cổng 2) ngày 24/12/2026.** Bản thiết kế: https://claude.ai/artifact/6guWUp3p4mdffsZnci9mQ2 (riêng tư), 65 khung trên 4 trang. Bước tiếp theo: [uniqlo-style-implementation-plan.md](uniqlo-style-implementation-plan.md).
- Leader đã chốt ở T2: font giá là Roboto Condensed 700, vì Barlow Semi Condensed không có ký tự `₫`; chữ còn lại dùng Inter.
- Kết quả của đợt này: một bản thiết kế mới trên canvas. **Không sửa code trong `src/`.**
- Thay thế hướng "Thước dây" ([ui-redesign-plan.md](ui-redesign-plan.md)) mà nhóm không chọn. Canvas cũ được giữ nguyên để đối chiếu; bản mới nằm ở canvas khác.
- Tham khảo: https://www.uniqlo.com/vn/vi/

## 1. Uniqlo có gì đáng học

Đo trên trang thật ngày 24/12/2026, màn hình 1440px và 375px.

| Thành phần    | Uniqlo làm thế nào                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Màu           | Nền trắng, chữ đen, xám `#6A6A6A` cho thông tin phụ. Đỏ chỉ dùng cho logo, giá giảm và khuyến mãi. Link màu xanh                           |
| Chữ           | Font trung tính kiểu Helvetica, nét thường kể cả tiêu đề. Tiêu đề mục 26px, nội dung 14–15px. Riêng giá dùng font số đậm, hẹp (20px, 32px) |
| Khung trang   | Nội dung rộng khoảng 1190px, nhiều khoảng trắng                                                                                            |
| Đầu trang     | Logo, menu NỮ / NAM..., ô tìm kiếm bo tròn, dãy icon. Trong suốt khi nằm trên ảnh lớn, nền trắng ở các trang còn lại                       |
| Trang chủ     | Ảnh tràn màn hình, chữ đặt ở góc dưới trái; lưới danh mục 6 cột có ảnh nhỏ; xen kẽ hàng sản phẩm và ảnh lớn                                |
| Danh mục      | Hàng danh mục con có ảnh, thanh "số kết quả / sắp xếp / bộ lọc" bám theo khi cuộn, 4 cột (điện thoại 2 cột), ảnh 3:4 gần như sát nhau      |
| Thẻ sản phẩm  | Không khung, không bóng: ảnh, ô màu tròn, tên, giá đậm, sao đánh giá                                                                       |
| Chi tiết      | Lưới ảnh 2 cột bên trái, cột mua hàng bám theo bên phải; ô màu tròn, ô cỡ vuông, nút đen bo tròn                                           |
| Điểm chưa tốt | Chữ trắng trên ảnh sáng khó đọc, ô cỡ nhỏ (khoảng 36px), bảng gợi ý che mất giá. Bản của mình không lặp lại các lỗi này                    |

Chưa xem được: bảng bộ lọc khi mở, chân trang, trang thanh toán và tài khoản. Uniqlo đã chặn trình duyệt tự động (lỗi 403), nên không truy cập lại. Các phần này thiết kế theo cùng nguyên tắc.

**Giới hạn:** học bố cục, tỉ lệ và cách trình bày. Không dùng logo, cụm ô vuông đỏ, font riêng, ảnh, tên dòng sản phẩm hay câu chữ của Uniqlo. Thương hiệu vẫn là Atelier.

## 2. Hướng thiết kế đề xuất

| Hạng mục       | Đề xuất ban đầu (leader chốt ở T2)                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Màu            | Đen `#111111`, trắng, xám nền `#F4F4F4`, xám chữ `#6A6A6A`, đỏ `#D0021B`, xanh link `#0B57A4`. Tất cả đạt tương phản 4.5:1       |
| Quy tắc màu đỏ | Chỉ cho giá giảm, khuyến mãi và lỗi. Nút chính màu đen, không dùng đỏ                                                            |
| Font           | Inter cho chữ (admin trên `dev` cũng vừa chuyển sang Inter); một font số hẹp cho giá, phải hiển thị đúng ký hiệu `₫` và dấu Việt |
| Hình khối      | Ảnh và ô nhập góc vuông; nút chính và ô tìm kiếm bo tròn hẳn; ô màu tròn. Không bóng đổ, không khung thẻ                         |
| Kích thước     | Nút và ô nhập 48–52px; mọi vùng bấm tối thiểu 44px                                                                               |
| Bỏ hẳn         | Thước dây, màu rượu, xanh sương, vàng, Mona Sans nét rộng                                                                        |

### Uniqlo có nhưng app chưa có dữ liệu

| Phần của Uniqlo                              | Dữ liệu của app                                                 | Cách xử lý trong thiết kế                                          |
| -------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------ |
| Ô màu, giới tính, dải cỡ trên thẻ sản phẩm   | API danh sách không trả                                         | Không vẽ ở bản chính. Có một mẫu riêng ghi rõ "cần thêm backend"   |
| Giá giảm trên thẻ                            | Chỉ có `minPrice` và `basePrice`                                | Giữ đúng điều kiện hiện tại của app, không ghi thời hạn khuyến mãi |
| Giá giảm, ô màu, tồn kho ở trang chi tiết    | Có `compareAtPrice`, `colorHex`, `availableStock` theo biến thể | Vẽ đầy đủ                                                          |
| Thang "Chật – Đúng cỡ – Rộng" trong đánh giá | Có `fitFeedback`                                                | Vẽ ở từng đánh giá                                                 |
| Ảnh lớn trang chủ, ảnh danh mục              | Có banner do admin quản lý và `imageUrl` của danh mục           | Vẽ, kèm trường hợp không có ảnh                                    |
| Nhận tại cửa hàng, tồn kho theo cửa hàng     | Không có                                                        | Bỏ                                                                 |

Các chức năng app đang có mà Uniqlo không có vẫn phải có chỗ trong thiết kế: chọn ngôn ngữ, gợi ý cỡ theo số đo, mua ngay, SKU, coupon, SePay, đổi trả, hỗ trợ.

### Ảnh sản phẩm

Đây là rủi ro lớn nhất. Phong cách Uniqlo dựa vào ảnh người mẫu chụp trên nền xám nhạt, còn ảnh sản phẩm mẫu ở canvas cũ là ảnh vẽ trên nền xanh, nên dùng lại sẽ không ra đúng phong cách. Thứ tự ưu tiên:

1. Ảnh thật nhóm đang có, nếu nhóm gửi.
2. Ảnh miễn phí từ Pexels hoặc Unsplash. Mình gửi danh sách (nguồn, tên file, dung lượng) để bạn đồng ý trước khi tải.
3. Nếu không có hai nguồn trên: dùng ảnh trong `public/images` và ô giữ chỗ màu xám. Không dùng ảnh vẽ cũ.

## 3. Danh sách màn hình

| Nhóm         | Máy tính (1440px)                                                                                                                                                               | Điện thoại (390px)                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Nền tảng     | Foundations, đầu trang, chân trang, thẻ sản phẩm, menu tài khoản                                                                                                                | Đầu trang và menu mở                    |
| A. Cửa hàng  | Trang chủ, danh mục (có bộ lọc mở, không có kết quả), chi tiết sản phẩm (có hộp gợi ý cỡ, hết hàng)                                                                             | Trang chủ, danh mục và bộ lọc, chi tiết |
| B. Mua hàng  | Giỏ hàng (có hàng, trống), thanh toán, đặt hàng thành công (COD, SePay), danh sách đơn, chi tiết đơn, theo dõi vận đơn                                                          | Giỏ hàng, thanh toán                    |
| C. Tài khoản | Đăng nhập, đăng ký, quên mật khẩu và xác minh email (kèm màn chờ đăng nhập Google), hồ sơ, số đo, địa chỉ, yêu thích, danh sách đổi trả, tạo yêu cầu đổi trả, hỗ trợ, trang 404 | Đăng nhập, menu tài khoản               |

Tổng cộng 20 màn cửa hàng trên máy tính, 7 màn điện thoại, 6 thành phần chung. Lần trước 10 nhóm màn khách (đăng ký, hồ sơ, địa chỉ, đổi trả...) không có thiết kế nên khi code chỉ đổi màu; lần này có đủ.

## 4. Nhóm agent và model

| Vai trò                  | Model      | Lý do                                                                     | Việc                                                           |
| ------------------------ | ---------- | ------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **Leader** (phiên chính) | Opus 5.6   | Quyết định hướng, phân xử khi các bên không đồng ý, chịu trách nhiệm cuối | Brief, Foundations, thành phần chung, ảnh, duyệt, đăng canvas  |
| Auditor                  | Haiku 5.5  | Đọc code rồi liệt kê, việc rõ ràng và nhiều                               | Bảng chức năng, trạng thái, dữ liệu của từng màn               |
| Designer A               | Opus 5.6   | Ba màn quyết định có ra phong cách Uniqlo hay không                       | Nhóm A                                                         |
| Designer B               | Sonnet 5.6 | Form và luồng nhiều trạng thái, theo quy tắc đã chốt                      | Nhóm B                                                         |
| Designer C               | Sonnet 5.6 | Nhiều màn cùng một khuôn                                                  | Nhóm C                                                         |
| QA                       | Haiku 5.5  | Đo và đối chiếu theo danh sách kiểm tra                                   | Tương phản, tràn khung, dấu tiếng Việt, vùng bấm, đủ chức năng |

Không dùng Fable. Tối đa 3 designer chạy cùng lúc.

Cách làm việc chung:

- Mỗi file thiết kế chỉ có một người sửa. Thành phần chung chỉ leader sửa; người khác gửi yêu cầu cho leader.
- Agent viết file trong thư mục nháp, không đụng repo và git. Chỉ leader đăng lên canvas, để các bản không ghi đè nhau.
- Agent dùng 11 ảnh chụp Uniqlo đã lưu, không tự vào trang Uniqlo. Ảnh này chỉ để tham khảo, không đưa lên canvas.

## 5. Task

### Đợt 1: chốt hướng

| #   | Task                                                                                                         | Người làm  | Phụ thuộc                | Xong khi                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------ | ----------------------------------------------------------------------------------------------- |
| T1  | Kiểm kê chức năng từng màn khách, đọc từ `feature/ui-redesign` và 2 PR mới trên `dev` (tìm kiếm, font admin) | Auditor    |                          | Mỗi màn có danh sách thao tác, trạng thái (tải, trống, lỗi), trường dữ liệu, kèm đường dẫn file |
| T2  | Viết brief và làm Foundations: màu, chữ, khoảng cách, nút, ô nhập, nhãn, hộp thoại                           | Leader     |                          | Mọi cặp màu đạt 4.5:1; font hiển thị đúng dấu Việt và `₫`; brief có danh sách "không được làm"  |
| T3  | Chuẩn bị ảnh theo mục "Ảnh sản phẩm"                                                                         | Leader     | Bạn đồng ý danh sách ảnh | Đủ ảnh cho 12 sản phẩm, ảnh lớn trang chủ, danh mục; ghi nguồn từng ảnh                         |
| T4  | Đầu trang, chân trang, thẻ sản phẩm                                                                          | Leader     | T1, T2                   | Có đủ trạng thái trên ảnh, trên nền trắng, menu điện thoại, chọn ngôn ngữ                       |
| T5  | **Bản thử:** trang chủ và chi tiết sản phẩm trên máy tính, chi tiết sản phẩm trên điện thoại                 | Designer A | T3, T4                   | Đủ chức năng theo T1                                                                            |
| T6  | Duyệt bản thử: leader so với ảnh Uniqlo, QA đo                                                               | Leader, QA | T5                       | Đạt thang điểm ở mục 6                                                                          |
| 🚦  | **Cổng 1: bạn và nhóm xem bản thử.** Chưa đồng ý thì sửa tại đây, chưa làm các màn còn lại                   | Bạn, nhóm  | T6                       | Nhóm chốt hướng                                                                                 |

### Đợt 2: màn hình phía khách (song song)

| #   | Task                                                        | Người làm   | Phụ thuộc | Xong khi                                           |
| --- | ----------------------------------------------------------- | ----------- | --------- | -------------------------------------------------- |
| T7  | Danh mục (máy tính, điện thoại), trang chủ điện thoại       | Designer A  | Cổng 1    | Đủ chức năng theo T1, tự kiểm tra theo brief       |
| T8  | Nhóm B: 6 màn máy tính, 2 màn điện thoại                    | Designer B  | Cổng 1    | Như trên; thanh toán có đủ COD, SePay, coupon, lỗi |
| T9  | Nhóm C: 11 màn máy tính, 2 màn điện thoại, menu tài khoản   | Designer C  | Cổng 1    | Như trên; đổi trả đủ các bước                      |
| T10 | Review chéo vòng 1: A xem B, B xem C, C xem A. QA đo tất cả | A, B, C, QA | T7–T9     | Mỗi lỗi ghi màn hình, vị trí, mức độ, cách sửa     |
| T11 | Sửa lỗi, người review kiểm tra lại đúng các lỗi mình đã nêu | A, B, C     | T10       | Không còn lỗi mức nặng và vừa                      |
| T12 | Leader duyệt từng màn: đạt hoặc trả lại                     | Leader      | T11       | Tất cả đạt; các màn nhìn như một sản phẩm          |
| 🚦  | **Cổng 2: bạn và nhóm xem toàn bộ phần khách**              | Bạn, nhóm   | T12       | Nhóm đồng ý                                        |

### Đợt 3: bàn giao

| #   | Task                                                                                  | Người làm | Phụ thuộc | Xong khi                       |
| --- | ------------------------------------------------------------------------------------- | --------- | --------- | ------------------------------ |
| T13 | Ghi khác biệt giữa thiết kế và code: phần nào chỉ đổi giao diện, phần nào cần backend | Leader    | Cổng 2    | Đủ để viết plan code ở đợt sau |

## 6. Quy tắc duyệt

- Người làm không tự duyệt màn của mình.
- Tối đa 2 vòng sửa cho mỗi màn. Sau đó leader quyết định hoặc tự sửa.
- Lỗi **nặng**: thiếu chức năng, không đọc được, vỡ bố cục, dùng tài sản của Uniqlo. Lỗi **vừa**: sai quy tắc màu, chữ, khoảng cách. Lỗi **nhẹ**: tinh chỉnh.

Leader chấm mỗi màn từ 1 đến 5 theo năm tiêu chí. Màn đạt khi không có tiêu chí nào dưới 4:

1. Đặt cạnh ảnh Uniqlo thì thấy cùng phong cách, nhưng không nhầm là trang của Uniqlo.
2. Sản phẩm và ảnh là thứ được nhìn thấy đầu tiên.
3. Đủ chức năng, trạng thái theo bản kiểm kê, không có dữ liệu bịa.
4. Dễ đọc và dễ bấm: tương phản, cỡ chữ, vùng bấm, dấu tiếng Việt.
5. Đồng nhất với Foundations và các màn khác.

## 7. Rủi ro

- **Ảnh:** xem mục 2. Không có ảnh phù hợp thì bản thử khó thuyết phục nhóm.
- **Nhánh `feature/ui-redesign`:** đang mang giao diện nhóm không chọn và chưa merge vào `dev`. Nên tạm dừng merge. Nhánh có phần vẫn cần giữ, như chọn cách thanh toán (`f8d13c7`) và thứ tự cỡ (`d696e15`); T13 sẽ ghi cách tách.
- **Xem canvas:** canvas mới là riêng tư. Bạn tự bật chia sẻ trước Cổng 1 để nhóm xem được. QA cần trình duyệt trong app đã đăng nhập claude.ai; nếu chưa, QA chỉ kiểm tra được trên mã nguồn và sẽ ghi rõ như vậy.

## 8. Không làm trong đợt này

**Trang quản trị:** giữ nguyên giao diện hiện tại, chưa thiết kế và chưa phân công. Khi làm sẽ dùng lại Foundations của đợt này.

Cũng không làm: sửa code hoặc backend, thêm chức năng mới (chatbot AI, tìm bằng ảnh), sửa Figma hoặc Stitch của nhóm, tạo task trên Taiga.

## 9. Kết quả T13

Khác biệt giữa thiết kế và code, phần cần backend và cách làm nằm trong [uniqlo-style-implementation-plan.md](uniqlo-style-implementation-plan.md), mục 1 và 2.

Số liệu minh họa trong bản vẽ, không phải dữ liệu thật: giờ đếm ngược QR, lần giao hàng thất bại, khách vãng lai Nguyễn Văn Bình, yêu cầu SUP-DEMO-0002, ảnh trong đánh giá, 11 hình món đồ ở mục "Tìm theo danh mục".
