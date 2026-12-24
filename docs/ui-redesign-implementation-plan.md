# Plan cập nhật UI theo giao diện "Thước dây"

Trạng thái: **đã duyệt ngày 24/12/2026**. Đã thực hiện xong phần giao diện khách trên nhánh `feature/ui-redesign`, chưa merge.

- Thiết kế: https://claude.ai/artifact/XUABTApLSXVPRxcq137z2e
- Mốc ban đầu trên `dev` (`280e279`): 241/241 test đạt, build đạt, lint đạt, `tsc -b` đạt.
- Phạm vi: các trang phía khách trong `E-commerce-web-FE`. Không sửa backend.
- **Chưa làm đợt này:** toàn bộ trang quản trị, gồm cả đăng nhập nhân viên và trang nhân viên đặt mật khẩu. Các trang này phải giữ nguyên giao diện hiện tại. Xem phần 8.

## 1. Nguyên tắc

1. Không sửa `services/`, `hooks/`, `stores/`, `utils/`, `types/`, `src/config`. Ngoại lệ chỉ gồm các mục được duyệt ở phần 3.
2. Trong component chỉ đổi class, cấu trúc JSX và chữ hiển thị. Giữ nguyên handler, payload, điều kiện hiển thị, route, quyền `Can`, `data-testid` và thuộc tính ARIA.
3. Thiết kế thiếu chức năng app đang có thì giữ chức năng của app. Ví dụ: chọn ngôn ngữ, banner khuyến mãi, SKU, đánh giá, coupon.
4. Mọi chữ mới phải qua `msg()` và có bản dịch trong `messages.ts`. Giao diện phải dùng được ở cả tiếng Việt và tiếng Anh.
5. Màn hình không có trong thiết kế chỉ nhận theme và component chung, không đổi bố cục.
6. Không sửa file của trang quản trị. File dùng chung với admin giữ nguyên: `ProductImage`, `LanguagePicker`, `SupportStatusBadge`, `MessageThread`, `src/routes/*.tsx`, các `badgeClass` trong `types/`.

## 2. Khác biệt giữa code và thiết kế

### 2.1. Nền tảng

| Hạng mục        | Hiện tại                                                               | Thiết kế                                                                     |
| --------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Font            | Inter                                                                  | Mona Sans: chữ rộng cho tiêu đề, thường cho nội dung, hẹp cho số và SKU      |
| Màu             | Đen, trắng, xám; khoảng 1.527 chỗ ghi màu trực tiếp thay vì dùng token | Trắng, xanh sương, mực, đỏ rượu; vàng thước dây chỉ dùng cho dữ liệu đo được |
| Bo góc          | 6 đến 16px, nhiều kiểu                                                 | 2px                                                                          |
| Chữ             | 153 chỗ viết hoa toàn bộ, nhiều chữ 9 đến 11px                         | Không viết hoa toàn bộ; nội dung 16px                                        |
| Điều khiển      | Nút và ô nhập có nhiều chiều cao                                       | Nút chính và ô nhập 52px; tối thiểu 44px                                     |
| Component chung | Chỉ có `ProductImage`; nút, ô nhập, nhãn, hộp thoại viết lại từng nơi  | Một bộ nút, ô nhập, nhãn trạng thái, hộp thoại, thước                        |

### 2.2. Từng màn hình

| Màn hình                   | Khác biệt chính                                                                             | Cách làm                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Header, footer             | Thiết kế có dải thước số đo, menu cố định Nữ/Nam, không có chọn ngôn ngữ                    | Giữ menu theo danh mục từ API và chọn ngôn ngữ. Dải số đo: A1                             |
| Trang chủ                  | Hero có bộ nhập số đo và gợi ý cỡ; app có banner do admin quản lý, danh mục, hàng mới, polo | Giữ banner và các khối của app, đổi bố cục. Bộ nhập số đo: B1                             |
| Thẻ sản phẩm               | Ảnh 4:5, có chất liệu, ô màu, giá so sánh, nhãn hết hàng                                    | Ảnh 4:5, giữ đánh giá và lượt bán. Phần thiếu dữ liệu: B2                                 |
| Danh sách                  | Hàng danh mục con, thước giá, bộ lọc bám theo màn hình                                      | Chỉ đổi giao diện; bộ lọc vẫn ghi vào URL và áp dụng ngay                                 |
| Chi tiết sản phẩm          | Nút cỡ nằm dưới thước vòng ngực, bảng cỡ nằm trong trang, thanh mua trên mobile             | Giữ wishlist, SKU, cảnh báo sắp hết, mua ngay, đánh giá và các hộp thoại cỡ. Thước cỡ: A2 |
| Giỏ hàng                   | Thước miễn phí vận chuyển, hoàn tác khi xóa, gợi ý khi giỏ trống                            | Thước dùng số liệu có sẵn. Hoàn tác và gợi ý: B3                                          |
| Thanh toán                 | Header rút gọn, địa chỉ dạng radio                                                          | Đổi giao diện; giữ email khách, coupon, kiểm tra dữ liệu và payload                       |
| Đặt hàng thành công, SePay | Hiện QR và nội dung chuyển khoản trong trang                                                | App mở SePay ở tab mới và API không trả hai thông tin này: B4                             |
| Đơn hàng                   | Một trang mở rộng từng đơn; app có trang danh sách và trang chi tiết riêng                  | Giữ hai trang, tổng chi tiêu và hộp thoại hủy: B5                                         |
| Theo dõi vận đơn           | Thước 5 chặng                                                                               | Dùng 5 mốc có sẵn trong `shipmentStatus.ts`                                               |
| Đăng nhập                  | Bố cục hai cột, một ảnh                                                                     | Bỏ carousel bốn ảnh, dùng ảnh có sẵn trong `public/images`; giữ Google                    |

Các màn không có thiết kế, chỉ nhận theme: đăng ký, quên mật khẩu, xác minh email, hồ sơ, địa chỉ, số đo, yêu thích, đổi trả, hỗ trợ, 404.

## 3. Điểm cần quyết định

### Nhóm A: cần thêm lệnh đọc dữ liệu từ API có sẵn

| Mã  | Nội dung                                                           | Thay đổi ngoài giao diện                                                                                                                                                                                                   | Đề xuất |
| --- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| A1  | Dải số đo trên header, kèm vạch "ngực của bạn" trên trang sản phẩm | Khách đã đăng nhập: thêm một lần gọi `GET /v1/customer-measurements` mỗi khi mở một trang cửa hàng. Dùng cache riêng, vì form số đo lấy giá trị từ cache và sẽ hiện số cũ nếu dùng chung. Khách vãng lai: chỉ hiện lời mời | Làm     |
| A2  | Thước vòng ngực trên nút chọn cỡ                                   | Tải bảng cỡ khi mở trang sản phẩm, thay vì khi mở hộp thoại; dùng hook `usePublicSizeChart` có sẵn                                                                                                                         | Làm     |

### Nhóm B: thiếu dữ liệu hoặc phải thêm nghiệp vụ

| Mã  | Phần trong thiết kế                                            | Đề xuất                                                                                   |
| --- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| B1  | Nhập số đo và gợi ý cỡ ngay trên trang chủ                     | Bỏ. API gợi ý theo từng sản phẩm và cần đủ 5 số đo. Thay bằng lời mời dẫn tới trang số đo |
| B2  | Chất liệu, ô màu, giá so sánh, nhãn hết hàng trên thẻ sản phẩm | Bỏ, vì API danh sách không trả                                                            |
| B3  | Hoàn tác khi xóa khỏi giỏ, gợi ý sản phẩm khi giỏ trống        | Bỏ                                                                                        |
| B4  | QR và nội dung chuyển khoản trong trang                        | Bỏ, giữ luồng SePay hiện tại                                                              |
| B5  | Mở chi tiết đơn ngay trong danh sách                           | Bỏ, giữ route riêng                                                                       |

### Nhánh gốc

Repo không có `develop`; nhánh tích hợp là `dev`. Đề xuất tạo `feature/ui-redesign` từ `dev`. Không push hay merge vào `dev` và `main`.

## 4. Đội thực hiện

| Vai trò                  | Model      | Lý do                                                                                                    | Việc                                                                                |
| ------------------------ | ---------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **Leader** (phiên chính) | Opus 5.6   | Model mạnh nhất được dùng trong dự án; việc cần nhìn toàn dự án và quyết định khi thiết kế lệch với code | Theme, component chung, `messages.ts`, phân việc, review, tích hợp, commit, báo cáo |
| Agent Cửa hàng           | Opus 5.6   | Màn phức tạp nhất về hình ảnh và trạng thái biến thể                                                     | Trang chủ, danh sách, sản phẩm                                                      |
| Agent Mua hàng           | Opus 5.6   | Thanh toán và SePay dễ hỏng logic khi đổi JSX                                                            | Giỏ, thanh toán, đơn hàng, vận đơn                                                  |
| Agent Tài khoản          | Sonnet 5.6 | Form theo mẫu có sẵn và việc quy đổi class theo bảng, mức vừa                                            | Quy đổi màu sang token; xác thực, tài khoản, đổi trả, hỗ trợ                        |
| Agent QA                 | Haiku 5.5  | Việc lặp lại: chụp màn hình, đo, chạy lệnh, ghi danh sách lỗi                                            | Kiểm tra, không sửa code                                                            |

Không dùng Fable 5.2. Phiên này đang chạy Opus 5.6 nên không cần đổi model.

Tránh hai agent sửa cùng một file:

- Mỗi file chỉ thuộc một task trong bảng dưới. Cần sửa file của người khác thì báo leader.
- `app.css`, `index.html`, `messages.ts`, `src/shared/**` chỉ leader sửa. Agent gửi danh sách chữ mới (Anh và Việt), leader thêm vào.
- Các agent chung một thư mục làm việc và không chạy git. Leader commit khi cả đợt đã dừng, mỗi task một commit.

## 5. Danh sách task

### Đợt 1: nền tảng (tuần tự)

| Task                                           | Phụ trách                               | File                                                                                     | Phụ thuộc  | Hoàn thành khi                                                                                                                                                                |
| ---------------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T0. Tạo nhánh, commit plan                     | Leader                                  | `docs/ui-redesign*.md`                                                                   | Duyệt plan | Nhánh `feature/ui-redesign` tạo từ `dev`; `docs/taiga_task_fe.md` không bị commit                                                                                             |
| T1. Theme                                      | Leader                                  | `src/app/app.css`, `index.html`                                                          | T0         | Thêm token mới với tên riêng và đặt font, nền trong `.storefront-theme`; không đổi token, utility, `:root`, `body` mà admin đang dùng; Mona Sans hiển thị đúng dấu tiếng Việt |
| T2. Component chung                            | Leader                                  | Mới trong `src/shared/components/`: nút, ô nhập, nhãn trạng thái, khung hộp thoại, thước | T1         | Có JSDoc, focus, bàn phím, giảm chuyển động; không chứa nghiệp vụ                                                                                                             |
| T3. Đổi màu và bo góc ghi trực tiếp sang token | Tài khoản, theo bảng quy đổi của leader | Class trong các file của T4 đến T10                                                      | T1         | Chạy một mình; diff chỉ có class và không chạm file admin; check, test, build đạt                                                                                             |
| T4. Khung trang                                | Leader                                  | `StorefrontLayout.tsx`, `AccountLayout.tsx`                                              | T2, T3     | Menu danh mục, đăng xuất, giỏ, tìm kiếm và menu mobile hoạt động như cũ; bộ chọn ngôn ngữ vẫn dùng được                                                                       |

### Đợt 2: màn hình (song song, không trùng file)

| Task                            | Phụ trách         | File                                                                                                                             | Phụ thuộc  | Hoàn thành khi                                                                                                     |
| ------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| T5. Trang chủ, danh sách, thẻ   | Cửa hàng          | `home/`, `banner/`, `catalog/`, `wishlist/`                                                                                      | T4         | Khớp Home và Catalog; banner, bộ lọc URL và phân trang giữ nguyên                                                  |
| T6. Chi tiết sản phẩm           | Cửa hàng, sau T5  | `ImageGallery`, `ProductAccordion`, `VariantSelector`, `SizeGuideModal`, `reviewPhotos`, `pages/product/detail`, `measurements/` | T5, A1, A2 | Khớp Product; chọn biến thể, hết hàng và mua ngay giữ nguyên                                                       |
| T7. Giỏ, thanh toán, thành công | Mua hàng          | `cart/`, `CheckoutView`, `OrderSuccessView`, `SepayPanel`                                                                        | T4         | Khớp Cart, Checkout, OrderSuccess; payload đặt hàng không đổi                                                      |
| T8. Đơn hàng, vận đơn           | Mua hàng, sau T7  | Các file còn lại trong `order/components/`                                                                                       | T7         | Khớp Orders và Tracking; hủy đơn và đánh giá giữ nguyên                                                            |
| T9. Xác thực                    | Tài khoản         | `auth/`                                                                                                                          | T4         | Khớp Login; các màn còn lại cùng bố cục và tự gắn `.storefront-theme` vì không dùng khung trang; Google giữ nguyên |
| T10. Tài khoản, đổi trả, hỗ trợ | Tài khoản, sau T9 | `address/`, `returns/`, `support/` (trừ `supportStatusBadge`, `messageThread`), `pages/support`, `pages/not-found`               | T9         | Đúng theme; form đổi trả giữ đủ các bước                                                                           |

### Đợt 3: review và kiểm tra

| Task                   | Phụ trách                                                             | File                                                             | Phụ thuộc  | Hoàn thành khi                                                                                                                                                     |
| ---------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T11. Review chéo       | Cửa hàng xem Mua hàng, Mua hàng xem Tài khoản, Tài khoản xem Cửa hàng | Chỉ đọc                                                          | T5 đến T10 | Không còn lỗi làm đổi logic; leader duyệt từng nhận xét                                                                                                            |
| T12. QA màn hình       | QA                                                                    | Chỉ đọc                                                          | T11        | Từng màn phía khách được chụp ở 1440 và 390px, so với thiết kế, thử hai ngôn ngữ và bàn phím; trang admin chụp trước T1 và sau T10 phải giống nhau; lỗi có ảnh kèm |
| T13. Sửa lỗi           | Agent sở hữu file                                                     | Theo danh sách lỗi                                               | T12        | QA xác nhận lại từng lỗi                                                                                                                                           |
| T14. Tài liệu, báo cáo | Leader                                                                | `docs/architecture-and-standards.md` (mục 5 và 8), file plan này | T13        | Tài liệu ghi rõ theme phía khách và theme admin hiện tại; báo cáo việc đã làm, chưa làm và điểm còn lệch                                                           |

## 6. Cổng kiểm tra

- Sau mỗi đợt: `npm run check`, `npm test`, `npm run build` đều đạt.
- So với `dev`, không có thay đổi trong `services/`, `hooks/`, `stores/`, `utils/`, `types/`, `src/config`, trừ phần thuộc A1 và A2.
- So với `dev`, không có thay đổi trong file của trang quản trị và các file dùng chung nêu ở mục 1.6.
- 241 test hiện có chỉ kiểm tra logic, không kiểm tra giao diện. Vì vậy review chéo phải đọc từng handler và điều kiện hiển thị trong diff.

## 7. Rủi ro

- **Dữ liệu để kiểm tra:** cần backend chạy ở máy, kèm tài khoản khách thử. Kiểm tra admin không đổi cần thêm tài khoản nhân viên; nếu không có thì chỉ chụp được trang đăng nhập nhân viên. Màn nào không vào được sẽ ghi là chưa kiểm tra.
- **Hai giao diện song song:** cho tới khi làm admin, trang quản trị vẫn dùng giao diện cũ. Màn đang tải và màn báo lỗi chung cũng giữ kiểu cũ vì admin dùng chung.
- **SePay:** chỉ kiểm tra giao diện các trạng thái, không thực hiện thanh toán.
- **T3 chạm nhiều file:** nhánh khác đang sửa giao diện sẽ dễ xung đột khi merge. Nên báo nhóm trước khi bắt đầu.

## 8. Để sau: trang quản trị

Phần khác biệt đã khảo sát, giữ lại để dùng khi bắt đầu. Chưa phân công và chưa có task.

| Màn hình        | Khác biệt chính                                                | Cách làm                                                                                                    |
| --------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Khung admin     | Thanh bên sáng, ít mục                                         | Giữ 14 mục và phân quyền; bỏ chấm xanh và nhãn phiên bản trang trí                                          |
| Admin tổng quan | Một số lớn, biểu đồ cột theo ngày, dải chỉ số                  | Đủ dữ liệu. Giữ loại báo cáo, xuất CSV, đồng bộ và hoàn tiền                                                |
| Admin đơn hàng  | Tab trạng thái có số lượng, chi tiết mở cạnh danh sách         | API không trả số lượng theo trạng thái. Giữ trang chi tiết riêng                                            |
| Admin sản phẩm  | Có ảnh, giá, tồn, số lượng theo trạng thái, form sửa           | API danh sách chỉ có tên, slug, trạng thái, bảng cỡ; app chưa có chức năng sửa. Cần backend nếu muốn làm đủ |
| Admin tồn kho   | Thước tồn so với mức tối thiểu, điều chỉnh trong bảng bên cạnh | Vẽ thước theo **tồn thực tế** như logic cảnh báo của app (thiết kế dùng số có thể xuất). Giữ hộp thoại      |

Các màn quản trị khác chưa có thiết kế: danh mục, bảng cỡ, khách hàng, đổi trả, hỗ trợ, khuyến mãi, banner, nhân viên, nhật ký, cài đặt, tạo sản phẩm, đăng nhập nhân viên.
