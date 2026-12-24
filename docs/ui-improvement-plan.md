# Plan cải thiện giao diện, đợt 2

- Ngày lập: 25/12/2026. Trạng thái: **phần A (T1 đến T10) đã xong ngày 25/12/2026, chưa push. Phần B chưa làm.**
- Tiếp nối [uniqlo-style-implementation-plan.md](uniqlo-style-implementation-plan.md), làm tiếp trên nhánh `feature/ui-uniqlo`.
- Phạm vi phần A: các trang phía khách trong `E-commerce-web-FE`. Không sửa trang quản trị, `services/`, `stores/`, `src/config`.
- Phần B (tên tiếng Anh trong database) đụng backend và database chung, nên tách riêng và chỉ làm khi nhóm đồng ý.

## 1. Hiện trạng

Đã chụp 17 màn hình ở 1395px và 390px, cả tiếng Việt lẫn tiếng Anh, và thử thao tác trên bản chạy ở máy.

### 1.1. Các điểm bạn nêu

| Mã  | Điểm                                          | Nguyên nhân trong code                                                         | Task   |
| --- | --------------------------------------------- | ------------------------------------------------------------------------------ | ------ |
| Y1  | Bảng danh mục mở ra bị đơ                     | `Dialog.tsx` không có chuyển động khi mở và khi đóng                           | T1     |
| Y2  | Hầu hết chưa có animation                     | Phần khách không có dòng `transition` hay `animation` nào                      | T1, T6 |
| Y3  | Khung chọn ngôn ngữ và danh sách xổ xuống xấu | Đang dùng `<select>` của trình duyệt, không chỉnh được giao diện của danh sách | T2, T3 |
| Y4  | Tên ngôn ngữ phải theo ngôn ngữ đang dùng     | Chữ "Tiếng Việt", "English" đang ghi cố định                                   | T3     |
| Y5  | Tiếng Anh mà header vẫn hiện "Nam", "Nữ"      | Tên lấy thẳng từ database, mà database chỉ có tiếng Việt (mục 1.3)             | T5     |
| Y6  | Khung sắp xếp xấu, không có animation         | Cũng là `<select>` của trình duyệt                                             | T2     |
| Y7  | Bộ lọc mở ra không có animation               | Dùng chung `Dialog.tsx` với Y1                                                 | T1     |
| Y8  | Thêm nút 3 gạch sau giỏ hàng                  | Nút này đang chỉ có trên điện thoại và mở một menu khác                        | T4     |

### 1.2. Các điểm tìm thêm

| Mã  | Vấn đề                                                                                                                                                                    | Mức     | Task |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ---- |
| M1  | **Trang mới mở ra ở giữa.** Cuộn xuống cuối rồi bấm link ở chân trang: Liên hệ hỗ trợ mở ra ở vị trí 479px, Số đo 607px, Địa chỉ 384px, Tra cứu đơn 272px, Giỏ hàng 143px | Lỗi     | T7   |
| M2  | **Đổi cách sắp xếp thì lưới sản phẩm biến mất** rồi mới hiện lại, chiều cao trang nhảy theo. Bộ lọc và chuyển trang tải dữ liệu theo cùng cách                            | Lỗi     | T7   |
| M3  | **Thêm vào giỏ mà không thấy thông báo.** Ở màn 1395×712, thông báo nằm dưới mép màn hình; chỉ có số trên icon giỏ thay đổi                                               | Lỗi     | T8   |
| M4  | Form nhận tin ở chân trang báo "Cảm ơn bạn đã đăng ký" nhưng **không gửi email đi đâu cả**                                                                                | Lỗi     | T9   |
| M5  | Mọi trang có cùng một tiêu đề tab trình duyệt, mở nhiều sản phẩm thì không phân biệt được                                                                                 | Nên sửa | T7   |
| M6  | Tiếng Anh: trang sản phẩm có hai link "Size & Fit Guide" và "Size guide" đứng cạnh nhau, nghe như một. Link thứ hai thật ra là gợi ý cỡ                                   | Nên sửa | T5   |
| M7  | Tiếng Anh: chỉ màu đen và trắng được dịch, 17 màu còn lại vẫn là tiếng Việt ("Xanh bạc hà", "Xám")                                                                        | Nên sửa | T5   |
| M8  | Ô "Tất cả" ở trang danh mục là ảnh người mẫu có nền, lạc giữa các ảnh tách nền                                                                                            | Nên sửa | T9   |
| M9  | Form đổi trả còn 3 danh sách xổ xuống kiểu cũ                                                                                                                             | Nên sửa | T2   |
| M10 | Mở trang chi tiết sản phẩm thì header gạch chân "Tất cả sản phẩm"                                                                                                         | Nhỏ     | T4   |
| M11 | Đổi ngôn ngữ khi đang điền form thì hiện hộp xác nhận mặc định của trình duyệt                                                                                            | Nhỏ     | T3   |

### 1.3. Trả lời: sản phẩm có tên tiếng Anh không?

**Không. Cả dữ liệu lẫn thiết kế database đều chỉ có tiếng Việt.**

- `products` có một cột `name`, một `description`, một `material`. `categories` có một `name`. `banners` có một `title`, `subtitle`, `cta_label`. Tên màu cũng một cột. Không có cột hay bảng nào cho ngôn ngữ thứ hai.
- `schema.dbml` và API cũng vậy: mỗi thứ trả về đúng một tên.
- Khi chọn tiếng Anh, chỉ phần chữ cố định của giao diện được dịch. Tên sản phẩm, mô tả, chất liệu, danh mục, banner và phần lớn màu vẫn là tiếng Việt.
- Đơn hàng lưu lại tên sản phẩm lúc mua, nên đơn cũ sẽ giữ tên tiếng Việt kể cả khi sau này có tên tiếng Anh.

## 2. Điểm cần chốt

Duyệt plan nghĩa là đồng ý cột "Đề xuất".

| Mã  | Câu hỏi                                      | Đề xuất                                                                                                                                                                                                                                                             |
| --- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Nút ngôn ngữ hoạt động thế nào               | Icon quả địa cầu + chữ `VN-VI` hoặc `VN-EN`. Bấm vào mở một bảng nhỏ có hai dòng, dòng đang dùng có dấu tích: "Tiếng Việt / Tiếng Anh" khi đang ở tiếng Việt, "Vietnamese / English" khi đang ở tiếng Anh. Đặt ở header máy tính, trong bảng 3 gạch và ở chân trang |
| C2  | Nút 3 gạch trên điện thoại đang mở menu khác | Gộp làm một: mọi cỡ màn hình đều mở bảng danh mục. Trên điện thoại, dưới lưới có thêm Tra cứu đơn, Yêu thích, Số đo, Hỗ trợ và ngôn ngữ để không mất đường đi nào                                                                                                   |
| C3  | Dịch tên danh mục và màu ngay bằng cách nào  | Bảng dịch trong code cho 2 nhóm, các danh mục con đang dùng và 19 màu. Danh mục mới chưa có trong bảng thì hiện tên tiếng Việt. Khi làm phần B thì bỏ bảng dịch danh mục                                                                                            |
| C4  | Form nhận tin (M4)                           | Ẩn form tới khi backend có chức năng này. Không nên báo thành công khi chưa lưu gì                                                                                                                                                                                  |
| C5  | Có làm phần B không                          | Nên làm, vì đây là cách duy nhất để tên sản phẩm có tiếng Anh. Làm sau phần A, bằng PR riêng ở backend                                                                                                                                                              |

## 3. Quy tắc chuyển động

Không thêm thư viện. Dùng CSS, khai báo một lần trong `app.css` để cả trang cùng một nhịp.

| Loại                                    | Thời gian            | Kiểu                                              |
| --------------------------------------- | -------------------- | ------------------------------------------------- |
| Rê chuột, nhấn nút, gạch chân, đổi màu  | 150ms                | Đổi màu, đậm nhạt                                 |
| Menu nhỏ: sắp xếp, ngôn ngữ, tài khoản  | 180ms mở, 120ms đóng | Mờ dần, trượt xuống 8px                           |
| Bảng từ trên, bộ lọc từ phải, hộp thoại | 320ms mở, 220ms đóng | Trượt theo hướng xuất hiện; nền tối mờ dần        |
| Ảnh sản phẩm khi rê chuột               | 500ms                | Phóng 1,03 lần trong khung, chỉ trên máy có chuột |
| Banner trang chủ                        | 700ms                | Hai ảnh mờ chéo                                   |

- Chỉ chuyển động `transform` và `opacity`, để không giật và không đẩy nội dung.
- Máy bật "giảm chuyển động" thì mọi thứ hiện ngay.
- Không chặn thao tác trong lúc chạy: bấm Escape hay bấm nút khác vẫn ăn ngay.
- Trình duyệt cũ không hỗ trợ thì mở và đóng ngay như bây giờ, không hỏng chức năng.

## 4. Phần A: danh sách task

Làm tuần tự trong phiên này, mỗi task một commit. T1 và T2 là nền cho các task sau.

### Đợt 1: nền chung

**T1. Chuyển động cho hộp thoại, bảng và bộ lọc** (Y1, Y2, Y7)

- File: `app.css`, `shared/components/Dialog.tsx`, và 9 chỗ đang dùng `Dialog` nếu có nút tự đóng.
- Thêm biến thời gian và quy tắc "giảm chuyển động". `Dialog` chạy xong hiệu ứng đóng rồi mới gỡ khỏi trang.
- Xong khi: cả bốn kiểu (giữa màn, tấm dưới, trượt phải, từ trên) có hiệu ứng mở và đóng; Escape, bấm ra ngoài, trả focus và khóa khi đang gửi chạy như cũ; bấm đóng hai lần liên tiếp không lỗi.

**T2. Danh sách chọn dùng chung** (Y3, Y6, M9)

- File: `shared/components/SelectMenu.tsx` (mới), `ProductCatalog.tsx`, `returnItemRow.tsx`, `returnEvidenceSection.tsx`, `CreateReturnForm.tsx`.
- Nền trắng, đổ bóng nhẹ, mỗi dòng cao 44px, dòng đang chọn có dấu tích.
- Xong khi: dùng được bằng phím mũi tên, Enter, Escape, Tab và gõ chữ cái đầu; trình đọc màn hình đọc đúng mục đang chọn; không bị cắt ở mép màn hình 320px; sắp xếp vẫn ghi vào URL; dữ liệu đổi trả gửi đi không đổi.

### Đợt 2: header và ngôn ngữ

**T3. Nút ngôn ngữ mới** (Y3, Y4, M11; C1)

- File: `shared/i18n/languagePicker.tsx` (chỉ kiểu `storefront`), `messages.ts`, `storefrontFooter.tsx`, `storefrontHeader.tsx`.
- Xong khi: đúng chữ ở cả hai ngôn ngữ; đọc rõ trên ảnh bìa và trên nền trắng; đang điền form thì hỏi bằng hộp thoại của trang. Nút ngôn ngữ ở trang quản trị không đổi.

**T4. Nút 3 gạch mở bảng danh mục** (Y8, M10; C2)

- File: `storefrontHeader.tsx`, `categoryMenu.tsx`, `categoryTiles.tsx`.
- Thứ tự trên máy tính: tìm kiếm, ngôn ngữ, yêu thích, tài khoản, giỏ hàng, 3 gạch.
- Xong khi: hai nút (3 gạch và "Xem tất cả danh mục") mở cùng một bảng; icon tìm kiếm trên điện thoại mở bảng và đặt con trỏ vào ô tìm; mọi link của menu cũ vẫn có; header không vỡ ở 961px, 1000px và 320px.

**T5. Bổ sung bản dịch tiếng Anh** (Y5, M6, M7; C3)

- File: `shared/i18n/labels.ts`, `messages.ts`, `tests/language.test.mjs`, và các chỗ hiện tên danh mục, tên màu (header, bảng danh mục, trang chủ, danh sách, bộ lọc, đường dẫn trang, yêu thích, sản phẩm liên quan).
- Xong khi: ở tiếng Anh, danh mục và màu không còn tiếng Việt; link gợi ý cỡ đổi thành "Find your fit"; tên gốc vẫn được dùng khi chọn biến thể và gửi đơn; có test cho bảng dịch và cho trường hợp thiếu bản dịch.

### Đợt 3: chuyển động từng màn và sửa lỗi

**T6. Chuyển động trên các màn** (Y2)

- File: `app.css`, `storefrontHeader.tsx`, `ProductCard.tsx`, `ProductImage` (chỉ class phía khách), `HomePromoBannerCarousel.tsx`, `CatalogFilterSidebar.tsx`, `categoryStrip.tsx`, `VariantSelector.tsx`, `searchableSelect.tsx`.
- Header đổi dần từ trong suốt sang trắng; menu tài khoản; banner mờ chéo; ảnh sản phẩm phóng nhẹ; tim nảy khi lưu; số trên giỏ nảy khi thêm; nhóm danh mục trong bộ lọc và danh sách tỉnh, quận mở ra mượt; khối chờ tải nhấp nháy nhẹ; các mục ở trang chủ hiện dần khi cuộn tới.
- Xong khi: theo đúng mục 3; nội dung vẫn thấy được nếu hiệu ứng không chạy.

**T7. Chuyển trang và tải dữ liệu** (M1, M2, M5)

- File: `StorefrontLayout`, `useCatalog.ts`, `ProductCatalog.tsx`, các trang trong `src/pages` để đặt tiêu đề tab.
- Xong khi: mở trang mới luôn ở đầu trang, bấm Quay lại thì về đúng chỗ cũ, link tới phần đánh giá vẫn cuộn đúng; sắp xếp, lọc và sang trang thì lưới cũ mờ đi rồi đổi, không biến mất; tab trình duyệt có tên trang hoặc tên sản phẩm.

**T8. Thông báo thêm vào giỏ** (M3)

- File: `VariantSelector.tsx`, một component nhỏ mới trong `features/cart/components/`.
- Bảng nhỏ trượt xuống dưới icon giỏ: ảnh, tên, màu, cỡ, số lượng, nút "Xem giỏ hàng". Tự ẩn sau 5 giây, không ẩn khi đang rê chuột hoặc focus vào.
- Xong khi: luôn thấy được ở 1395×712 và 390px; trình đọc màn hình đọc được; lỗi thêm giỏ vẫn hiện cạnh nút như cũ.

**T9. Chỉnh nhỏ** (M4, M8; C4)

- File: `storefrontFooter.tsx`, `ProductCatalog.tsx`, `categoryStrip.tsx`.
- Ẩn form nhận tin; ô "Tất cả" thành ô chữ đen giống trong bảng danh mục.

### Đợt 4: kiểm tra và chốt

**T10. Kiểm tra toàn bộ**

- 17 màn ở 1395, 1000, 390px, hai ngôn ngữ; quay chuỗi ảnh lúc mở và đóng để chắc chắn có chuyển động; thử bằng bàn phím; thử với "giảm chuyển động" bật.
- So ảnh nút ngôn ngữ và trang đăng nhập của phần quản trị trước và sau.
- Lint, kiểm tra kiểu, build và toàn bộ test đạt; số test không ít hơn 262.
- Không tràn ngang, vùng bấm từ 44px, chữ từ 13px, tương phản từ 4.5:1.
- Cập nhật `architecture-and-standards.md`. Bạn xem bản ở máy, đồng ý rồi mới push và mở PR.

## 5. Phần B: tên tiếng Anh trong database

Chỉ làm khi nhóm đồng ý C5. Repo `cnweb-server`, nhánh và PR riêng.

| Task              | Việc                                                                                                                                                                                                                  | Lưu ý                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| B1. Cột mới       | Migration thêm cột **được để trống**: `products.name_en`, `description_en`, `material_en`; `categories.name_en`; `attributes.name_en`, `attribute_values.value_en`; `banners.title_en`, `subtitle_en`, `cta_label_en` | Chỉ thêm, không sửa cột cũ. Cập nhật `schema.dbml` và tài liệu thiết kế dữ liệu |
| B2. API           | Trả thêm các trường tiếng Anh ở danh sách, chi tiết, danh mục, banner, giỏ hàng, yêu thích; nhận thêm ở API quản trị                                                                                                  | Trường cũ giữ nguyên nên bản frontend hiện tại vẫn chạy                         |
| B3. Form quản trị | Thêm ô "Tên tiếng Anh" (không bắt buộc) ở form sản phẩm, danh mục, banner                                                                                                                                             | Đụng trang quản trị, cần thống nhất với người phụ trách                         |
| B4. Hiển thị      | Tiếng Anh thì dùng tên tiếng Anh, trống thì dùng tên tiếng Việt. Bỏ bảng dịch danh mục ở T5                                                                                                                           | Đơn hàng cũ vẫn giữ tên lúc mua                                                 |
| B5. Dữ liệu       | Điền tiếng Anh cho 44 sản phẩm, các danh mục, 19 màu và 2 banner mẫu                                                                                                                                                  | Thử ở database trong máy trước. Đưa lên database chung do nhóm quyết định       |

## 6. Không làm đợt này

| Việc                                           | Lý do                                                      |
| ---------------------------------------------- | ---------------------------------------------------------- |
| Tìm kiếm ra đúng kết quả                       | Backend nhánh `develop` chưa nhận từ khóa                  |
| Lọc màu, cỡ ở trang "Tất cả sản phẩm"          | API bộ lọc chỉ có theo từng danh mục                       |
| Đổi sang ảnh thứ hai khi rê chuột vào sản phẩm | API danh sách chỉ trả một ảnh                              |
| Hiệu ứng chuyển cả trang                       | Dễ gây cảm giác chậm khi mua hàng; các mục trên đã đủ mượt |
| Dịch đánh giá của khách                        | Là nội dung khách tự viết                                  |

## 7. Rủi ro

- **Hiệu ứng đóng của `Dialog`:** 9 chỗ dùng chung, trong đó có hủy đơn và sửa địa chỉ. T10 thử lại từng chỗ.
- **Danh sách chọn tự viết** dễ kém hơn bản của trình duyệt về bàn phím và điện thoại, nên T2 có tiêu chí riêng cho phần này.
- **Bảng dịch danh mục trong code (C3)** không theo kịp khi admin đổi tên hoặc thêm danh mục. Đây là cách tạm cho tới khi có phần B.
