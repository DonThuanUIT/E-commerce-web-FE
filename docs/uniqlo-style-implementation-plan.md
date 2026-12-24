# Plan code giao diện theo phong cách Uniqlo

- Ngày lập: 24/12/2026. Trạng thái: **chờ duyệt plan (Cổng 3)**, chưa sửa code.
- Thiết kế đã được nhóm duyệt ngày 24/12/2026: https://claude.ai/artifact/6guWUp3p4mdffsZnci9mQ2 (65 khung). Quy tắc thiết kế: [uniqlo-style-design-plan.md](uniqlo-style-design-plan.md).
- Phạm vi: các trang phía khách trong `E-commerce-web-FE`. **Không làm trang quản trị, không sửa backend.**
- Mốc ban đầu trên `feature/ui-redesign` (`f8d13c7`): 255/255 test đạt; lint, kiểu dữ liệu và định dạng đều đạt.

## 1. Điểm cần chốt

Duyệt plan nghĩa là đồng ý cột "Đề xuất".

| Mã  | Vấn đề                                                                                                                                                               | Đề xuất                                                                                                                                                                                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Làm tiếp từ nhánh nào. `feature/ui-redesign` mang giao diện nhóm không chọn, nhưng đã có sẵn chọn cách thanh toán, thứ tự cỡ, khung đăng nhập và bộ class dùng chung | Tạo `feature/ui-uniqlo` từ `feature/ui-redesign`, gộp `dev` vào, gỡ hết phần Thước dây. Sau này chỉ mở một PR từ nhánh mới; nhánh cũ không merge. Làm lại từ `dev` sẽ phải viết lại các phần trên         |
| D2  | Ảnh món đồ tách nền ở mục "Tìm theo danh mục". App lấy ảnh từ `imageUrl` của từng danh mục, hiện là ảnh người mẫu                                                    | Thêm 11 hình đã vẽ vào `public/images/categories/`. **Người quản trị nhập đường dẫn** `/images/categories/...` ở trang danh mục (form đã nhận dạng đường dẫn này). Không ghi cứng tên danh mục trong code |
| D3  | Ô "Ghi nhớ thiết bị này" ở màn đăng nhập không có tác dụng                                                                                                           | Bỏ ô này                                                                                                                                                                                                  |
| D4  | Form đổi hàng có ô nhập UUID biến thể. Bản vẽ vẫn còn ô này                                                                                                          | Bỏ ô nhập, chỉ cho chọn từ danh sách. Dữ liệu gửi lên API không đổi                                                                                                                                       |
| D5  | Dải ảnh hai người ở trang chủ cần hai ảnh chưa có trong repo                                                                                                         | Thêm hai ảnh Unsplash đang dùng trong thiết kế vào `public/images/`, ghi nguồn trong plan này                                                                                                             |
| D6  | Cùng một ý nhưng app viết hai kiểu: "Hủy/Huỷ", "Tổng tiền/Tổng thanh toán"                                                                                           | Dùng "Hủy" và "Tổng thanh toán" ở các trang khách. Câu dùng chung với admin chỉ sửa chính tả                                                                                                              |

## 2. Khác biệt giữa thiết kế và code

### 2.1. Nền tảng

Giao diện khách đã dùng token và class chung trong `app.css`, nên phần lớn thay đổi nằm ở một chỗ.

| Hạng mục    | Hiện tại                                                             | Thiết kế mới                                                                                               |
| ----------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Font        | Mona Sans ba độ rộng                                                 | Inter; giá dùng Roboto Condensed 700                                                                       |
| Màu chính   | Rượu `wine`, dùng cho nút, link, đang chọn, giá                      | Tách theo ý nghĩa: nút và đang chọn là đen `#111111`, link `#0B57A4`, đỏ `#D0021B` chỉ cho giá giảm và lỗi |
| Nền phụ     | Xanh sương `mist`, `mist-light`                                      | Xám `#F4F4F4`                                                                                              |
| Khung trang | Rộng 1440, lề 40                                                     | Rộng 1240, lề 24 (điện thoại 16)                                                                           |
| Nút         | Bo 2px                                                               | Bo tròn hẳn, cao 52                                                                                        |
| Trạng thái  | Ô vuông màu và chữ (`StatusMark`)                                    | Nhãn chữ trong khung viền mảnh                                                                             |
| Thước dây   | 6 chỗ: đầu trang, chân trang, bộ lọc giá, chọn cỡ, giỏ hàng, vận đơn | Gỡ hết. Miễn phí giao hàng là một vạch mảnh, các chỗ khác viết bằng chữ                                    |

Gỡ thước số đo ở đầu trang cũng bỏ được một lần gọi API số đo trên mỗi trang.

### 2.2. Từng màn hình

| Màn                                          | Thay đổi chính                                                                                                                       | Có chạm logic không                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Đầu trang, chân trang                        | Trong suốt khi nằm trên ảnh bìa, trắng ở trang khác; ô tìm kiếm bo tròn; menu tài khoản chữ thuần                                    | Không                                                                            |
| Trang chủ                                    | "Tìm theo danh mục" 6 cột ngay dưới ảnh bìa, ô "Hàng mới", nút xem tất cả; lưới sản phẩm đều 4 cột, bỏ sản phẩm nổi bật; dải hai ảnh | Gộp danh mục con thành một danh sách, có test                                    |
| Danh mục                                     | Bỏ cột lọc bên trái, bộ lọc là bảng trượt từ phải; hàng danh mục con có ảnh; thanh kết quả, sắp xếp, lọc dính khi cuộn               | Không. Bộ lọc vẫn ghi vào URL và áp dụng ngay; nút "Xem N kết quả" chỉ đóng bảng |
| Chi tiết sản phẩm                            | Lưới ảnh 2 cột, cột mua hàng bám bên phải, ô màu tròn, ô cỡ vuông; vòng ngực theo cỡ viết bằng chữ                                   | Không                                                                            |
| Giỏ, thanh toán                              | Dòng sản phẩm rộng, khối tổng đơn nền xám; lựa chọn là hàng có viền                                                                  | Không. Payload giữ nguyên                                                        |
| Đặt hàng xong, SePay                         | Khối thông tin một cột và tóm tắt đơn; đồng hồ giữ chỗ và nút mở SePay như hiện tại                                                  | Không                                                                            |
| Đơn hàng, vận đơn                            | Danh sách hàng có đường kẻ, tab trạng thái; 5 chặng vận chuyển dạng vạch chữ                                                         | Không                                                                            |
| Đăng nhập, đăng ký                           | Hai nửa: form và lời mời tạo tài khoản, bỏ ảnh lớn                                                                                   | D3                                                                               |
| Tài khoản, địa chỉ, số đo, yêu thích, hỗ trợ | Menu chữ bên trái, nội dung chia bằng đường kẻ, không thẻ nổi                                                                        | Không                                                                            |
| Đổi trả                                      | Danh sách và hộp thoại chi tiết; form 4 bước                                                                                         | D4                                                                               |

### 2.3. Không làm đợt này

| Phần                                      | Lý do                                                       |
| ----------------------------------------- | ----------------------------------------------------------- |
| Ô màu, dải cỡ, giá gốc trên thẻ sản phẩm  | API danh sách không trả. Cần thêm trường ở `ProductSummary` |
| Đánh giá đơn đã hoàn tất                  | Backend chỉ cho đánh giá đơn "Đã giao" (`ReviewService`)    |
| Dải ảnh chiến dịch chạy ngang ở trang chủ | Thiết kế chưa có và API chỉ có banner ảnh bìa               |
| Trang quản trị                            | Đã thống nhất để sau                                        |

## 3. Nhóm agent và model

| Vai trò                  | Model      | Việc                                                                                 | Vì sao                                                                                                     |
| ------------------------ | ---------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| **Leader** (phiên chính) | Opus 5.6   | Nhánh, nền tảng, component và khung trang chung, chuỗi dịch, duyệt, tích hợp, commit | Cần nhìn toàn dự án và chịu trách nhiệm cuối                                                               |
| Dev A: Cửa hàng          | Opus 5.6   | Trang chủ, danh mục, chi tiết sản phẩm, yêu thích, 404                               | Quyết định có giống Uniqlo hay không; chọn biến thể có nhiều trạng thái                                    |
| Dev B: Mua hàng          | Opus 5.6   | Giỏ, thanh toán, SePay, đơn hàng, vận đơn                                            | Dễ hỏng logic nhất. Ở vòng thiết kế, nhóm màn này có 20 lỗi, 3 lỗi nặng khi dùng Sonnet, nên nâng lên Opus |
| Dev C: Tài khoản         | Sonnet 5.6 | Xác thực, hồ sơ, địa chỉ, số đo, đổi trả, hỗ trợ                                     | Nhiều form cùng một khuôn, theo quy tắc đã chốt                                                            |
| QA                       | Haiku 5.5  | Chụp, đo, bấm thử, chạy lệnh, lập danh sách lỗi. Không sửa code                      | Việc lặp lại, có tiêu chí rõ                                                                               |

Không dùng Fable. Tối đa 3 agent sửa code cùng lúc.

Quy tắc chung:

1. Mỗi file chỉ có một người sửa, theo mục 4. Cần sửa file của người khác thì báo leader.
2. `app.css`, `index.html`, `messages.ts`, `src/shared/**`, `package.json` chỉ leader sửa. Agent gửi danh sách chữ mới (Anh và Việt).
3. Không sửa `services/`, `stores/`, `types/`, `src/config`. `hooks/` và `utils/` chỉ được đổi đúng phần nêu trong task.
4. Giữ nguyên handler, payload, điều kiện hiển thị, route, `Can`, `data-testid` và ARIA. Thiết kế thiếu chức năng app đang có thì giữ chức năng của app.
5. File dùng chung với admin (`ProductImage`, `LanguagePicker`, `supportStatusBadge`) và trang nhân viên đặt mật khẩu (`pages/auth/staff`) không đổi. `messageThread` chỉ đổi phần dành cho khách.
6. Agent không chạy git, không đổi dữ liệu. Leader commit, mỗi task một commit.
7. Chỉ thử với backend chạy ở máy và database Docker cổng 5433. **Không dùng database Neon chung.**

## 4. Danh sách task

### Đợt 1: nền tảng (leader, tuần tự)

| Task                     | File                                                                   | Xong khi                                                                                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| N1. Nhánh và mốc so sánh | Git, `docs/`                                                           | Có `feature/ui-uniqlo`; gộp `dev`, xử lý xung đột ở `ProductCatalog.tsx` và giữ cách tìm kiếm toàn danh mục mới của `dev`; chụp sẵn trang admin và khung thiết kế để đối chiếu |
| N2. Token, font, class   | `app.css`, `index.html`                                                | Token mới đúng mục 2.1; phần admin trong `app.css` không đổi; `₫` và dấu tiếng Việt hiển thị đúng                                                                              |
| N3. Component chung      | `statusMark.tsx`, class nút, ô nhập, giá, thông báo, hộp thoại         | Đủ trạng thái chọn, khóa, lỗi, focus; vùng bấm từ 44px                                                                                                                         |
| N4. Khung trang và chữ   | `StorefrontLayout`, `storefrontFooter`, `AccountLayout`, `messages.ts` | Menu, tìm kiếm, giỏ, đăng xuất, đổi ngôn ngữ chạy như cũ; thêm trước các chữ mới; xong D6                                                                                      |
| N5. Ảnh                  | `public/images/categories/` (11), hai ảnh trang chủ                    | Ảnh nén WebP, ghi nguồn                                                                                                                                                        |

### Đợt 2: màn hình (ba agent song song)

| Task                        | Ai    | File                                                                                                                                       | Xong khi                                                                                       |
| --------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| A1. Trang chủ, thẻ sản phẩm | Dev A | `home/`, `banner/`, `ProductCard`, `RelatedProducts`                                                                                       | Khớp Main; đủ trạng thái tải, lỗi, trống, không có banner; danh mục thiếu ảnh có hình thay thế |
| A2. Danh mục, bộ lọc        | Dev A | `ProductCatalog`, `CatalogFilterSidebar`                                                                                                   | Khớp Catalog; bảng lọc đóng bằng Escape, giữ focus; URL và phân trang như cũ                   |
| A3. Chi tiết sản phẩm       | Dev A | `pages/product/detail`, `VariantSelector`, `ImageGallery`, `ProductAccordion`, `SizeGuideModal`, `reviewPhotos`, `sizeRecommendationModal` | Khớp Product; hết hàng, mua ngay, gợi ý cỡ, đánh giá chạy như cũ; gỡ `chestTape`               |
| A4. Yêu thích, 404          | Dev A | `wishlist/`, `pages/not-found`                                                                                                             | Khớp Wishlist, NotFound                                                                        |
| B1. Giỏ hàng                | Dev B | `cart/components/`                                                                                                                         | Khớp Cart; cảnh báo tồn kho và khóa thanh toán như cũ                                          |
| B2. Thanh toán, kết quả     | Dev B | `CheckoutView`, `OrderSuccessView`, `SepayPanel`                                                                                           | Khớp Checkout, OrderSuccess; khách vãng lai, coupon, COD, SePay đủ; payload không đổi          |
| B3. Đơn hàng                | Dev B | `OrderHistoryView`, `OrderDetailView`, `CancelOrderModal`, `purchaseReview`, `orderStatusMark`                                             | Khớp Orders, OrderDetail; hủy đơn và đánh giá như cũ                                           |
| B4. Vận đơn                 | Dev B | `ShipmentTrackingView`, `ShipmentTimelinePanel`                                                                                            | Khớp Tracking; đủ trạng thái giao thất bại, hoàn hàng                                          |
| C1. Xác thực                | Dev C | `auth/` trừ hồ sơ                                                                                                                          | Khớp Login, Register, Recovery; Google như cũ; xong D3                                         |
| C2. Hồ sơ, địa chỉ, số đo   | Dev C | `customerProfile`, `linkedAccounts`, `address/`, `measurementForm`, `measurementGuide`                                                     | Khớp Profile, Addresses, Measurements                                                          |
| C3. Đổi trả                 | Dev C | `returns/components/`, câu báo lỗi trong `returnValidation`                                                                                | Khớp Returns, ReturnNew; xong D4; test cập nhật                                                |
| C4. Hỗ trợ                  | Dev C | `support/components/`, `pages/support`                                                                                                     | Khớp Support, SupportTickets                                                                   |

Sau đợt 2, leader xóa `tape`, `measurementTape`, `tapeLayout`, `chestScale`, `useSavedMeasurements` cùng 5 test của chúng, các token cũ và ảnh không còn dùng.

### Đợt 3: duyệt chéo và kiểm tra

| Task               | Ai                        | Xong khi                                                                                                                                |
| ------------------ | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| R1. Duyệt chéo     | A xem B, B xem C, C xem A | Đọc từng handler và điều kiện trong diff. Mỗi lỗi ghi file, dòng, mức độ, cách sửa                                                      |
| R2. QA màn hình    | QA                        | Mỗi màn ở 1440, 1000, 390px, tiếng Việt và tiếng Anh, so với khung thiết kế; thử bàn phím; đi hết luồng mua COD, hủy đơn, đổi trả ở máy |
| R3. QA trang admin | QA                        | Ảnh trước và sau giống nhau                                                                                                             |
| R4. Sửa lỗi        | Người sở hữu file         | Tối đa 2 vòng, sau đó leader tự xử lý. Người nêu lỗi xác nhận lại                                                                       |
| R5. Chốt           | Leader                    | Duyệt từng màn; cập nhật `architecture-and-standards.md`; bỏ hai tài liệu plan của hướng Thước dây; báo cáo việc đã làm và chưa làm     |

**Cổng 4:** bạn và nhóm xem bản chạy thật ở máy. Đồng ý rồi mới push và mở PR vào `dev`, squash merge khi bạn yêu cầu.

## 5. Điều kiện đạt

- Sau mỗi đợt: `npm run check`, `npm test`, `npm run build` đều đạt.
- Diff so với `dev` không có thay đổi trong `services/`, `stores/`, `src/config` và file trang quản trị.
- Không còn `wine`, `mist`, `tape`, Mona Sans trong `src/` và `index.html`.
- Không tràn ngang, vùng bấm từ 44px, chữ từ 13px, tương phản từ 4.5:1.
- Test hiện có chỉ kiểm tra logic, không kiểm tra giao diện, nên không được bỏ R1 và R2.

## 6. Rủi ro

- **PR lớn:** khoảng 75 file. Nhóm nên hạn chế sửa giao diện khách trên `dev` trong lúc làm; mỗi task một commit để dễ xem.
- **Ảnh danh mục:** tới khi admin nhập đường dẫn mới (D2), mục "Tìm theo danh mục" hiện ảnh người mẫu cắt vuông, chưa giống hẳn thiết kế.
- **Ảnh sản phẩm thật:** ảnh nền rối sẽ làm trang kém giống Uniqlo dù bố cục đúng.
- **SePay và Google:** chỉ kiểm tra giao diện và trạng thái, không thanh toán hay đăng nhập thật. Phần nào không thử được sẽ ghi rõ.
- **Database ở máy:** container `dev-postgres-1` đang tắt, leader bật lại trước đợt 2 để các agent xem được trang thật.
