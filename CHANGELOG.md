# Changelog

Các thay đổi đáng chú ý được ghi lại trong file này.

## [1.7.1] - 2026-12-17

### Fixed

- Nút "Tiếp tục với Google" không mở cửa sổ đăng nhập khi trình duyệt chưa đăng nhập sẵn tài khoản Google: chuyển nút về chế độ popup cổ điển (One Tap vẫn dùng FedCM).
- Google chỉ được khởi tạo một lần cho cả nút và One Tap (trước đây khởi tạo hai lần, cấu hình sau ghi đè cấu hình trước).
- Mở trang từ Zalo, Facebook, Messenger, Instagram, TikTok…: thay nút Google (bị Google chặn) bằng hướng dẫn mở bằng trình duyệt, nút "Mở bằng Chrome" (Android) và "Sao chép liên kết".

## [1.7.0] - 2026-12-17

### Added

- Dùng không cần đăng nhập: khách được cấp phiên riêng tự động, mã tạo ra được lưu vào **Dự án của tôi**; khi đăng nhập, toàn bộ dự án của khách tự chuyển sang tài khoản.
- Trang **Dự án của tôi** mới: lưới/danh sách có ảnh QR thu nhỏ, tìm kiếm, lọc theo loại và tĩnh/động, sắp xếp; xem chi tiết, tải lại PNG/SVG/JPG, đổi tên, nhân bản, xoá; thống kê lượt quét theo ngày, thiết bị, hệ điều hành, trình duyệt.
- Sửa dự án ngay trong trình tạo mã (`/?edit=…`) và cập nhật tại chỗ; mã động giữ nguyên link đã in. Có thêm "Lưu thành bản mới".
- Trang `/mo-app` mở App Store cho iPhone khi quét bằng Zalo, Facebook, Messenger, Instagram, TikTok, Line…

### Changed

- Đăng nhập Google bằng nút chính thức và One Tap, chỉ xin tên và email; quyền Google Drive và Gmail chỉ hỏi khi dùng tới tính năng cần chúng.
- Cổng backend/frontend trong docker-compose chỉ mở cho chính máy chủ (`127.0.0.1`).

### Fixed

- Quét mã Mobile App bằng Zalo (và các app khác) trên iPhone không còn báo "Không thể truy cập trang".

### Security

- Kiểm tra token Google đúng là cấp cho ứng dụng này; email chưa xác minh không còn giữ mật khẩu đặt trước khi đăng nhập Google.
- Chặn chuyển hướng ra ngoài qua `?next=`; giới hạn tạo phiên khách theo IP thật.

## [1.6.0] - 2026-12-17

### Added

- Quét mã QR chuyển tiếp ngay: `/q/{mã}` trả chuyển hướng 302 thẳng tới đích phía máy chủ, bỏ trang chờ 1.5s; mã Mobile App tĩnh (`/a`) cũng chuyển thẳng iPhone/Android tới App Store/Google Play.

### Security

- Các API mã QR (`/api/qrcodes`) bắt buộc đăng nhập JWT; chủ sở hữu lấy từ token, chỉ xem/xoá được mã của chính mình. Bảng điều khiển dùng `/api/qrcodes/mine`.

### Fixed

- Link cửa hàng có ký tự tiếng Việt (đã mã hoá phần trăm) không còn gây lỗi 500 khi chuyển hướng.

## [1.5.0] - 2026-08-16

### Added

- Loại mã QR **Mobile App**: một mã duy nhất tự mở App Store trên iPhone/iPad và Google Play trên Android; máy tính hiển thị cả hai nút tải. Hỗ trợ cả mã tĩnh (`/a?i=…&p=…`, chỉ nhận ID cửa hàng) và mã động.
- Thêm browser regression audit cho đủ 26 route tại `1440px`, `1920px`, `2560px` và mobile `390px`, kèm screenshot desktop/mobile.

### Changed

- Chuẩn hóa toàn bộ giao diện theo page shell desktop rộng tối đa `2080px`, giúp các trang dùng gần toàn bộ viewport thay vì co vào giữa.
- Mở rộng bố cục trang nội dung, dashboard và sự kiện; bảng dữ liệu tự cuộn ngang trong vùng nội dung thay vì làm tràn trang.
- Thiết kế lại các trang tài khoản và utility theo bố cục hai cột trên desktop, đồng thời giữ form, danh thiếp, vé và QR ở chiều rộng dễ đọc.

### Fixed

- Bổ sung shell nhất quán cho mọi trạng thái loading, lỗi và thành công trên toàn bộ route.
- Loại bỏ horizontal overflow trên desktop và mobile; giữ heading, font chữ, form, thẻ và bảng trong viewport.
- Thay ảnh tác giả ngoài miền bị trình duyệt chặn bằng asset nội bộ ổn định.

## [1.4.1] - 2026-08-15

### Fixed

- Mở rộng intro và khu tạo mã QR trên desktop lớn, loại bỏ cảm giác giao diện bị co vào giữa màn hình.
- Đồng bộ chiều rộng navbar và footer với bố cục wide-desktop mới.

## [1.4.0] - 2026-08-15

### Added

- Intro “Payload → Pattern” trên trang chủ, hiển thị trong `2.5s` và chỉ chạy một lần mỗi phiên.
- Điều khiển bỏ qua bằng nút Bỏ qua hoặc phím `Escape`, cùng đường dẫn chuyển động giảm cho người dùng bật `prefers-reduced-motion`.

### Changed

- Giữ trình tạo mã QR hiển thị sẵn dưới intro để người dùng bắt đầu ngay sau hiệu ứng mở đầu.
- Đồng bộ phiên bản hiển thị ở footer trực tiếp từ `frontend/package.json`.

### Security

- Nâng `nanoid` gián tiếp lên `3.3.18` để vá advisory `GHSA-2v37-7h3g-55p8`.

## [1.3.1] - 2026-08-04

### Changed

- Nâng Next.js lên `16.3.0`, React và React DOM lên `19.2.8`.
- Cập nhật các dependency frontend tương thích trong cùng major version.

### Security

- Vá các advisory high-severity của Next.js, PostCSS và Sharp được báo bởi `npm audit`.

## [1.3.0] - 2026-08-04

### Added

- Giao diện desktop và mobile được rà soát trên toàn bộ luồng ứng dụng.
- Trang chủ đưa công cụ tạo mã QR lên vị trí chính, giảm nội dung giới thiệu.
- MIT License, tài liệu public và security policy.
- Docker Compose hỗ trợ cấu hình production qua environment variables.

### Changed

- Chuẩn hóa font chữ, cỡ chữ, bố cục, màu sắc và responsive.
- Tối ưu Docker build context cho frontend và backend.
- Nâng version frontend và backend lên `1.3.0`.

### Security

- Loại bỏ credential, token, mật khẩu và khóa dịch vụ khỏi mã nguồn.
- Chuyển SMTP, JWT, Google Drive, PostgreSQL và Cloudflare Tunnel sang `.env` không được commit.
