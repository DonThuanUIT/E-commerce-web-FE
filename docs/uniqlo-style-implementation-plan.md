# Plan code giao diện theo phong cách Uniqlo

- Ngày lập: 24/12/2026. **Bản 2, viết lại theo code của `dev` (`b0736f8`).** Bản 1 dựa trên nhánh Thước dây nên không còn dùng.
- Trạng thái: **đã duyệt ngày 24/12/2026 (Cổng 3), đang làm.** Leader rà lại plan với code trước khi làm và chỉnh các điểm ở mục 2.4.
- Thiết kế đã được nhóm duyệt ngày 24/12/2026: https://claude.ai/artifact/6guWUp3p4mdffsZnci9mQ2 (65 khung). Quy tắc thiết kế: [uniqlo-style-design-plan.md](uniqlo-style-design-plan.md).
- Phạm vi: các trang phía khách trong `E-commerce-web-FE`. **Không làm trang quản trị, không sửa backend.**
- Nhánh: `feature/ui-uniqlo`, tạo từ `dev`. `feature/ui-redesign` (Thước dây) giữ nguyên, **không merge và không chép code sang**.
- Mốc trên `dev`: 241/241 test đạt; `npm run check` và build đều đạt.

## 1. Điểm cần chốt

Duyệt plan nghĩa là đồng ý cột "Đề xuất".

| Mã  | Vấn đề                                                                                                            | Đề xuất                                                                                                                                                                                                                                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Chọn cách thanh toán (COD hoặc QR). Thiết kế có, `dev` chưa có: hiện đặt hàng xong mới thấy khung SePay           | Viết mới ở màn thanh toán, mặc định COD. Lựa chọn chỉ nằm ở giao diện, **dữ liệu gửi backend không đổi**. Chọn COD thì trang kết quả báo trả tiền khi nhận, có nút đổi sang QR kèm cảnh báo hết hạn. Chọn QR thì trang kết quả tạo mã ngay. Mở lại trang mà không còn lựa chọn thì hiện như `dev` bây giờ. SePay tắt thì chỉ có COD |
| Q2  | Thứ tự cỡ. `dev` xếp theo thứ tự backend trả về, thiết kế xếp từ nhỏ đến lớn                                      | Viết hàm xếp cỡ dùng chung (XXS đến XXXL, rồi cỡ số), có test, dùng ở trang sản phẩm và bộ lọc                                                                                                                                                                                                                                      |
| Q3  | Ảnh món đồ tách nền ở mục "Tìm theo danh mục". App lấy ảnh từ `imageUrl` của từng danh mục, hiện là ảnh người mẫu | Thêm 11 hình đã vẽ vào `public/images/categories/`. **Người quản trị nhập đường dẫn** `/images/categories/...` ở trang danh mục. Không ghi cứng tên danh mục trong code                                                                                                                                                             |
| Q4  | Ô "Ghi nhớ thiết bị này" ở màn đăng nhập không có tác dụng                                                        | Bỏ ô này                                                                                                                                                                                                                                                                                                                            |
| Q5  | Form đổi hàng có ô nhập UUID biến thể. Bản vẽ vẫn còn ô này                                                       | Bỏ ô nhập, chỉ cho chọn từ danh sách. Dữ liệu gửi lên API không đổi                                                                                                                                                                                                                                                                 |
| Q6  | Dải ảnh hai người ở trang chủ cần hai ảnh chưa có trong repo                                                      | Thêm hai ảnh Unsplash đang dùng trong thiết kế vào `public/images/`, ghi nguồn trong plan này                                                                                                                                                                                                                                       |
| Q7  | Cùng một ý nhưng app viết hai kiểu: "Hủy/Huỷ", "Tổng tiền/Tổng thanh toán"                                        | Dùng "Hủy" và "Tổng thanh toán" ở các trang khách. Câu dùng chung với admin chỉ sửa chính tả                                                                                                                                                                                                                                        |
| Q8  | Chứng minh trang admin không bị ảnh hưởng thì phải đăng nhập admin ở máy                                          | Tạo một tài khoản quản trị tạm **chỉ trong database Docker ở máy**, chụp trước và sau, xong thì xóa                                                                                                                                                                                                                                 |

## 2. Khác biệt giữa thiết kế và `dev`

### 2.1. Nền tảng

`dev` **chưa có** bộ màu, class hay component dùng chung cho phần khách. Mỗi màn tự viết màu (597 chỗ ghi mã màu xám, đen trực tiếp), nút, ô nhập và nhãn. Vì vậy phải làm nền tảng trước, rồi viết lại phần hiển thị của từng màn.

| Hạng mục          | `dev` hiện tại                                                                                            | Cần làm                                                                                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Token màu         | `app.css` chỉ có token của admin; phần khách có đúng một class `.storefront-theme` (Inter, nền `#FAFAFA`) | **Thêm** token riêng cho khách: ink `#111111`, ink-soft `#6A6A6A`, line `#DADADA`, field `#8C8C8C`, ground `#F4F4F4`, link `#0B57A4`, alert `#D0021B`, ok `#1B6B3A`. Không sửa token admin |
| Font              | Inter (400–700) đã có                                                                                     | Thêm Roboto Condensed 700 cho giá                                                                                                                                                          |
| Class dùng chung  | Chưa có                                                                                                   | Nút, ô nhập, giá, nhãn trạng thái, thông báo, tab, tiêu đề, khung trang 1240px                                                                                                             |
| Hộp thoại         | 9 chỗ tự viết, mỗi chỗ một kiểu đóng và khóa cuộn                                                         | Một component `Dialog` dựa trên `<dialog>` của trình duyệt: Escape, giữ focus, bản điện thoại là tấm dưới, bản trượt từ phải cho bộ lọc                                                    |
| Đầu và chân trang | Nằm chung một file 442 dòng, menu tài khoản chỉ đóng khi rê chuột ra                                      | Tách chân trang; đầu trang trong suốt trên ảnh bìa; menu đóng được bằng Escape và bấm ra ngoài; bản rút gọn cho thanh toán                                                                 |
| Trang xác thực    | Đứng riêng, không có đầu trang; nửa màn là ảnh chạy (`editorialHero`)                                     | Khung xác thực mới dùng đầu và chân trang chung; bỏ ảnh chạy                                                                                                                               |
| Chữ               | `messages.ts` dùng chung với admin; test kiểm tra chuỗi thiếu bản dịch                                    | Thêm chuỗi mới cho các câu thiết kế có mà app chưa có                                                                                                                                      |

### 2.2. Từng màn hình

Đã so handler, hook và link của từng màn giữa `dev` với bản mà thiết kế dựa vào. Ngoài Q1, Q2 và vòng ngực theo cỡ ở trang sản phẩm, `dev` đã có đủ chức năng thiết kế cần.

| Màn                              | Thay đổi hiển thị                                                                                                                            | Có chạm logic không                                                                  |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Trang chủ                        | Ảnh bìa tràn màn hình; "Tìm theo danh mục" 6 cột; lưới sản phẩm 4 cột; dải hai ảnh                                                           | Gộp danh mục con thành một danh sách, có test                                        |
| Thẻ sản phẩm                     | Không khung; tim nằm cạnh tên; giá chữ hẹp đậm                                                                                               | Không. Giữ điều kiện giá gạch hiện có (`minPrice` nhỏ hơn `basePrice`)               |
| Danh mục                         | Bỏ cột lọc trái và nút đổi 2/3 cột (thiết kế đã duyệt không có); hàng danh mục con có ảnh; thanh kết quả dính khi cuộn; bộ lọc trượt từ phải | Không. Bộ lọc vẫn ghi vào URL; giữ cách tìm kiếm toàn danh mục mới của `dev` (PR 64) |
| Chi tiết sản phẩm                | Lưới ảnh 2 cột, cột mua hàng bám bên phải, ô màu tròn, ô cỡ vuông                                                                            | Q2. Thêm dòng vòng ngực theo cỡ, đọc bằng hook bảng cỡ đã có (`usePublicSizeChart`)  |
| Giỏ hàng                         | Dòng sản phẩm rộng, khối tổng nền xám, vạch miễn phí giao hàng                                                                               | Không                                                                                |
| Thanh toán, đặt hàng xong, SePay | Các mục chia bằng đường kẻ, lựa chọn là hàng có viền, khối tổng bám bên phải                                                                 | Q1                                                                                   |
| Đơn hàng, vận đơn                | Danh sách hàng có đường kẻ, tab trạng thái, 5 chặng vận chuyển                                                                               | Không                                                                                |
| Đăng nhập, đăng ký, khôi phục    | Hai nửa: form và lời mời tạo tài khoản                                                                                                       | Q4                                                                                   |
| Hồ sơ, địa chỉ, số đo, yêu thích | Menu chữ bên trái (điện thoại tự gập), nội dung chia bằng đường kẻ                                                                           | Không                                                                                |
| Đổi trả                          | Danh sách và hộp thoại chi tiết; form 4 bước                                                                                                 | Q5                                                                                   |
| Hỗ trợ, 404                      | Theo cùng khuôn                                                                                                                              | Không                                                                                |

### 2.3. Không làm đợt này

| Phần                                      | Lý do                                                       |
| ----------------------------------------- | ----------------------------------------------------------- |
| Ô màu, dải cỡ trên thẻ sản phẩm           | API danh sách không trả. Cần thêm trường ở `ProductSummary` |
| Đánh giá đơn đã hoàn tất                  | Backend chỉ cho đánh giá đơn "Đã giao" (`ReviewService`)    |
| Dải ảnh chiến dịch chạy ngang ở trang chủ | Thiết kế chưa có và API chỉ có banner ảnh bìa               |
| Trang quản trị                            | Đã thống nhất để sau                                        |

### 2.4. Chỉnh sau khi rà lại với code

- **`font-storefront` không được đổi:** ba màn kho của admin và trang lỗi chung đang dùng font này.
- **File không ai nhận ở bản trước:** `routeError.tsx` và `routeLoading.tsx` dùng chung với admin nên giữ nguyên. Trang 404 có nhánh riêng cho địa chỉ `/admin/`, nhánh đó cũng giữ nguyên.
- **"Tổng tiền" dùng chung với admin:** không sửa bản dịch. Trang khách chuyển sang câu `Total due` ("Tổng thanh toán") đã có sẵn.
- **`package.json` liệt kê từng file test:** test mới phải được leader thêm vào danh sách thì mới chạy.
- **Đầu trang không còn dính khi cuộn,** theo thiết kế đã duyệt. Ở trang danh mục, thanh kết quả dính thay chỗ.
- **Đầu trang tách thành `storefrontHeader.tsx`,** cùng lý do với chân trang.
- **Điểm chuyển máy tính/điện thoại là 960px như thiết kế:** thêm mốc riêng `desk`, không đổi các mốc có sẵn của Tailwind.
- **Ảnh dải trang chủ** (Unsplash, giấy phép miễn phí): `home-everyday-men.webp` từ `photo-1586790170083-2f9ceadc732d`, `home-everyday-women.webp` từ `photo-1654512697681-8434b50096dd`. Bản gốc đang có rộng 900px.

## 3. Nhóm agent và model

Trên `dev`, phần tài khoản lớn nhất (27 file, khoảng 6.000 dòng) nên chia cho hai người thay vì một.

| Vai trò                  | Model      | Việc                                                              | Vì sao                                                                                           |
| ------------------------ | ---------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| **Leader** (phiên chính) | Opus 5.6   | Nền tảng, component và khung trang chung, duyệt, tích hợp, commit | Cần nhìn toàn dự án và chịu trách nhiệm cuối                                                     |
| Dev A: Cửa hàng          | Opus 5.6   | Trang chủ, danh mục, chi tiết sản phẩm, yêu thích, 404            | Quyết định có giống Uniqlo hay không; chọn biến thể có nhiều trạng thái                          |
| Dev B: Mua hàng          | Opus 5.6   | Giỏ, thanh toán, SePay, đơn hàng, vận đơn                         | Dễ hỏng logic nhất và có phần viết mới Q1. Vòng thiết kế, nhóm màn này có 20 lỗi khi dùng Sonnet |
| Dev C: Xác thực, hồ sơ   | Sonnet 5.6 | Đăng nhập, đăng ký, khôi phục, Google, hồ sơ                      | Form theo khuôn đã chốt                                                                          |
| Dev D: Sau mua hàng      | Sonnet 5.6 | Địa chỉ, số đo, đổi trả, hỗ trợ                                   | Form theo khuôn đã chốt; phần đổi trả do Dev B (Opus) duyệt chéo                                 |
| QA                       | Haiku 5.5  | Chụp, đo, bấm thử, lập danh sách lỗi. Không sửa code              | Việc lặp lại, có tiêu chí rõ                                                                     |

Không dùng Fable. Tối đa 4 agent sửa code cùng lúc.

Quy tắc chung:

1. Mỗi file chỉ có một người sửa, theo mục 4. Cần sửa file của người khác thì báo leader.
2. `app.css`, `index.html`, `src/shared/**`, `package.json` chỉ leader sửa. Riêng `messages.ts`, leader tạo sẵn bốn khu có đánh dấu, mỗi dev chỉ thêm chuỗi trong khu của mình.
3. Không sửa `services/`, `stores/`, `src/config` và kiểu dữ liệu API. `hooks/`, `utils/` chỉ được đổi đúng phần nêu trong task.
4. Giữ nguyên handler, payload, điều kiện hiển thị, route, `Can`, `data-testid` và ARIA. Thiết kế thiếu chức năng app đang có thì giữ chức năng của app.
5. File dùng chung với admin giữ nguyên cách hiển thị ở admin: `ProductImage`, `LanguagePicker`, `supportStatusBadge`, `messageThread`, và trang nhân viên đặt mật khẩu (`pages/auth/staff`).
6. Agent không chạy git, không đổi dữ liệu ngoài luồng thử ở máy. Leader commit, mỗi task một commit.
7. Chỉ thử với backend ở máy và database Docker cổng 5433. **Không dùng database Neon chung.**

## 4. Danh sách task

### Đợt 1: nền tảng (leader, tuần tự)

| Task                      | File                                                                                                                      | Xong khi                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| N1. Mốc so sánh           | Công cụ chụp ở thư mục nháp                                                                                               | Có ảnh các trang admin và trang khách của `dev` trước khi sửa; công cụ chụp và đo chạy được trên app thật ở máy (Q8)              |
| N2. Token, font, class    | `app.css`, `index.html`                                                                                                   | Đủ token và class ở mục 2.1; phần admin trong `app.css` không đổi; `₫` và dấu tiếng Việt hiển thị đúng                            |
| N3. Component chung       | `shared/components/Dialog.tsx` (mới), khung xác thực `authShell.tsx` (mới)                                                | Escape, giữ và trả focus, không đóng khi đang gửi; có bản giữa màn, tấm dưới và trượt phải                                        |
| N4. Khung trang           | `StorefrontLayout`, `storefrontHeader.tsx`, `storefrontFooter.tsx` (mới), `AccountLayout`, các file bọc trong `src/pages` | Menu, tìm kiếm, số lượng giỏ, đăng xuất, nhận tin, đổi ngôn ngữ chạy như cũ; có bản trong suốt trên ảnh bìa và bản cho thanh toán |
| N5. Chữ, hàm chung và ảnh | `messages.ts`, `shared/utils/sizeOrder.ts` (mới) và test, `public/images/`                                                | Bốn khu chuỗi cho bốn dev; xong Q2 phần hàm và Q7; 11 hình danh mục và hai ảnh trang chủ dạng WebP, ghi nguồn                     |

Leader kiểm tra, commit từng task rồi mới mở đợt 2. `customerLogoutButton` và `customerProtectedRoute` giữ nguyên logic, do leader giữ.

### Đợt 2: màn hình (bốn agent song song)

| Task                        | Ai    | File                                                                                                                                       | Xong khi                                                                                           |
| --------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| A1. Trang chủ, thẻ sản phẩm | Dev A | `home/`, `HomePromoBannerCarousel`, `ProductCard`, `RelatedProducts`                                                                       | Khớp Main; đủ trạng thái tải, lỗi, trống, không có banner; danh mục thiếu ảnh có hình thay thế     |
| A2. Danh mục, bộ lọc        | Dev A | `ProductCatalog`, `CatalogFilterSidebar`                                                                                                   | Khớp Catalog; URL, tìm kiếm và phân trang như cũ; cỡ trong bộ lọc theo Q2                          |
| A3. Chi tiết sản phẩm       | Dev A | `pages/product/detail`, `VariantSelector`, `ImageGallery`, `ProductAccordion`, `SizeGuideModal`, `reviewPhotos`, `sizeRecommendationModal` | Khớp Product; hết hàng, mua ngay, gợi ý cỡ, đánh giá chạy như cũ; cỡ theo Q2; có vòng ngực theo cỡ |
| A4. Yêu thích, 404          | Dev A | `WishlistGrid`, `pages/not-found`                                                                                                          | Khớp Wishlist, NotFound                                                                            |
| B1. Giỏ hàng                | Dev B | `ShoppingCartView`                                                                                                                         | Khớp Cart; cảnh báo tồn kho và khóa thanh toán như cũ                                              |
| B2. Thanh toán, kết quả     | Dev B | `CheckoutView`, `OrderSuccessView`, `SepayPanel`, kiểu lựa chọn thanh toán phía giao diện                                                  | Khớp Checkout, OrderSuccess; xong Q1; khách vãng lai, coupon đủ; payload không đổi                 |
| B3. Đơn hàng                | Dev B | `OrderHistoryView`, `OrderDetailView`, `CancelOrderModal`, `purchaseReview`                                                                | Khớp Orders, OrderDetail; hủy đơn và đánh giá như cũ                                               |
| B4. Vận đơn                 | Dev B | `ShipmentTrackingView`, `ShipmentTimelinePanel`                                                                                            | Khớp Tracking; đủ trạng thái giao thất bại, hoàn hàng                                              |
| C1. Đăng nhập, đăng ký      | Dev C | `login`, `register`, `oauthOptions`, `passwordChecklist`                                                                                   | Khớp Login, Register; Google như cũ; xong Q4                                                       |
| C2. Khôi phục, xác minh     | Dev C | `passwordRecovery`, `emailVerification`, `oauthCallback`, `passwordFields`                                                                 | Khớp Recovery; trang nhân viên đặt mật khẩu không vỡ                                               |
| C3. Hồ sơ                   | Dev C | `customerProfile`, `linkedAccounts`                                                                                                        | Khớp Profile; đổi mật khẩu, liên kết và gỡ Google như cũ                                           |
| D1. Địa chỉ, số đo          | Dev D | `address/components/`, `measurementForm`, `measurementGuide`                                                                               | Khớp Addresses, Measurements                                                                       |
| D2. Đổi trả                 | Dev D | `returns/components/`, câu báo lỗi trong `returnValidation`                                                                                | Khớp Returns, ReturnNew; xong Q5; test cập nhật                                                    |
| D3. Hỗ trợ                  | Dev D | `supportForm`, `supportTicketsView`, `messageThread` (chỉ phần khách), `pages/support`                                                     | Khớp Support, SupportTickets; phần admin của hỗ trợ không đổi                                      |

Sau đợt 2, leader xóa `editorialHero`, chuỗi và ảnh không còn chỗ nào dùng. `atelier-hero.png` và `auth-editorial.png` giữ lại vì form banner của admin đang dùng.

### Đợt 3: duyệt chéo và kiểm tra

| Task               | Ai                                 | Xong khi                                                                                                                                |
| ------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| R1. Duyệt chéo     | A xem B, B xem D, C xem A, D xem C | So diff với `dev`, đọc từng handler và điều kiện. Mỗi lỗi ghi file, dòng, mức độ, cách sửa                                              |
| R2. QA màn hình    | QA                                 | Mỗi màn ở 1440, 1000, 390px, tiếng Việt và tiếng Anh, so với khung thiết kế; thử bàn phím; đi hết luồng mua COD, hủy đơn, đổi trả ở máy |
| R3. QA trang admin | QA                                 | Ảnh trước và sau giống nhau                                                                                                             |
| R4. Sửa lỗi        | Người sở hữu file                  | Tối đa 2 vòng, sau đó leader tự xử lý. Người nêu lỗi xác nhận lại                                                                       |
| R5. Chốt           | Leader                             | Duyệt từng màn; cập nhật `architecture-and-standards.md`; xóa tài khoản tạm (Q8); báo cáo việc đã làm và chưa làm                       |

**Cổng 4:** bạn và nhóm xem bản chạy thật ở máy. Đồng ý rồi mới push và mở PR vào `dev`, squash merge khi bạn yêu cầu.

## 5. Điều kiện đạt

- Sau mỗi đợt: `npm run check`, `npm test`, `npm run build` đều đạt; số test không ít hơn 241.
- Diff so với `dev` không có thay đổi trong `services/`, `stores/`, `src/config` và file trang quản trị.
- Trong nhánh không có commit hay file nào của `feature/ui-redesign`.
- Các màn khách không còn ghi mã màu trực tiếp; ô màu sản phẩm lấy từ dữ liệu là ngoại lệ.
- Không tràn ngang, vùng bấm từ 44px, chữ từ 13px, tương phản từ 4.5:1.
- Test hiện có chỉ kiểm tra logic, không kiểm tra giao diện, nên không được bỏ R1 và R2.

## 6. Rủi ro

- **PR lớn:** gần như mọi file hiển thị phía khách được viết lại. Nhóm nên hạn chế sửa giao diện khách trên `dev` trong lúc làm; mỗi task một commit để dễ xem.
- **Thanh toán (Q1):** là hành vi mới. Chỉ thử được giao diện và trạng thái, không thanh toán SePay thật. Đăng nhập Google cũng vậy. Phần nào không thử được sẽ ghi rõ.
- **Ảnh danh mục:** tới khi admin nhập đường dẫn mới (Q3), mục "Tìm theo danh mục" hiện ảnh người mẫu, chưa giống hẳn thiết kế.
- **Ảnh sản phẩm thật:** ảnh nền rối sẽ làm trang kém giống Uniqlo dù bố cục đúng.
