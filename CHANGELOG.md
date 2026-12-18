# Changelog

Các thay đổi đáng chú ý được ghi lại trong file này.

## [1.9.0] - 2026-12-18

### Added

- **Trang tạo mã**:
  - bộ chọn loại mã chia nhóm, có tìm kiếm và dùng được bằng bàn phím;
  - cảnh báo màu khó quét, tự nâng mức sửa lỗi khi có logo;
  - thanh tải xuống cố định trên điện thoại;
  - xuất SVG vector thật, kể cả khung và chữ;
  - xem thử danh thiếp trực tiếp, cảnh báo khi mã tĩnh quá dài.
- **Sự kiện**:
  - nút đổi mã check-in;
  - gửi vé qua Gmail chạy nền, có thanh tiến độ, chỉ gửi vé chưa gửi;
  - cột "Đã gửi email" trong bảng vé và file Excel.
- **Trang quét vé**: thử lại camera, đổi camera, nhập mã tay, nút "Quét tiếp".
- **Tài khoản**:
  - lưu tên hiển thị;
  - "Đăng xuất khỏi mọi thiết bị";
  - phiên tự gia hạn;
  - thông báo khi phiên khách hết hạn.
- **Giao diện**:
  - nút chọn Sáng/Tối/Hệ thống, có cả trên điện thoại;
  - thông báo dạng toast và hộp xác nhận mới;
  - trang lỗi thân thiện.
- **SEO**: sitemap, robots, ảnh chia sẻ (OG), icon PWA chuẩn PNG.
- **Vận hành**: `/healthz` và healthcheck cho các container.

### Changed

- **Giờ sự kiện**:
  - lưu theo UTC và hiển thị theo giờ Việt Nam ở mọi nơi;
  - dữ liệu cũ được chuyển đổi tự động một lần.
- Mã OTP nhập sai 5 lần bị khoá 15 phút thay vì bị huỷ.
- Email đăng nhập không phân biệt chữ hoa, chữ thường.
- **Tải trang**:
  - nút Google chỉ tải ở trang cần dùng;
  - hiệu ứng mở đầu tối đa 1 giây và không chặn thao tác.
- Danh sách dự án tải nhẹ hơn: ảnh lớn chỉ được tải khi mở chi tiết.
- **Nội dung**: viết lại trang hướng dẫn theo giao diện mới, sửa các câu trả lời FAQ đã lỗi thời.

### Fixed

- Check-in bị lệch 7 giờ khi xác định phiên đang diễn ra.
- **Check-in và đăng ký đồng thời**:
  - hai máy quét cùng một vé không còn tạo hai lượt;
  - không còn vượt quá số chỗ.
- Tiêu đề trang không còn bị lặp tên trang web.

### Security

- **Token đăng nhập**:
  - thu hồi được (đổi mật khẩu hoặc đăng xuất mọi nơi đều có hiệu lực ngay);
  - tài khoản đã gộp hoặc bị khoá không dùng được token cũ.
- Header bảo mật (CSP, HSTS, X-Frame-Options, Permissions-Policy).
- Địa chỉ IP trong thống kê lượt quét được rút gọn, bản ghi cũ hơn 30 ngày cũng vậy.
- Gỡ bỏ thư viện Google Drive không còn dùng.

## [1.8.0] - 2026-12-18

### Added

- **Danh thiếp số chuyên nghiệp** (loại vCard), mọi mục đều tuỳ chọn:
  - danh xưng, chức danh, phòng ban, công ty, lời giới thiệu, ngày sinh, email phụ;
  - ảnh đại diện, ảnh bìa và màu chủ đạo (ảnh tự nén ngay trên máy);
  - mạng xã hội: Zalo, Facebook, Messenger, TikTok, YouTube, Instagram, LinkedIn, Telegram, WhatsApp, WeChat, X, Shopee;
  - tối đa 8 sản phẩm/dịch vụ có ảnh, giá, mô tả, link mua.
- Trang danh thiếp mới khi quét:
  - các nút Gọi, Zalo, Nhắn tin, Email, Chỉ đường;
  - nút "Lưu vào danh bạ" cho tệp .vcf đầy đủ (ảnh, các số điện thoại, email, ngày sinh, mạng xã hội, giới thiệu), tự mở hộp thoại lưu trên iPhone/Android;
  - hướng dẫn mở bằng trình duyệt khi quét trong Zalo/Facebook.
- Trang đích cho mã động không phải link (`/m/…`): Văn bản, Điện thoại, SMS, Email, WhatsApp, Wi-Fi (có nút chép mật khẩu).
- Trang 404 tiếng Việt.
- Ô OTP dán được mã, có nút "Gửi lại mã" (đếm ngược 60 giây).
- Sao lưu cơ sở dữ liệu QR hằng đêm (bản mã hoá trên Google Drive giữ 30 ngày, bản trên máy chủ giữ 7 ngày).

### Changed

- Xem trước mã QR trực tiếp khi đang nhập; tải ảnh đúng kích thước đã chọn (mặc định 1000 px), luôn có lề trắng chuẩn.
- Tự thêm `https://` cho link và báo lỗi ngay dưới ô nhập.
- Tạo mã mới không còn ghi đè dự án vừa lưu; chỉ sửa khi mở từ "Dự án của tôi".
- Ẩn các loại mã chưa có form nhập (Audio, PPTX, PNG, File); Việt hoá tên các loại mã.
- Logo tải lên được thu nhỏ và nén.

### Fixed

- Menu trên điện thoại bị vỡ.
- Mã động loại Văn bản, Wi-Fi, Điện thoại… khi quét chỉ hiện chuỗi JSON.
- Mã Wi-Fi có ký tự `; , : " \` trong tên hoặc mật khẩu bị cắt sai.
- Lưu mã động thất bại vẫn cho tải mã hỏng.

### Security

- API Sự kiện, Vé, Check-in, Xuất Excel, Gửi email chỉ cho chủ sự kiện đã đăng nhập; mã bảo mật check-in không còn trả về công khai.
- Trang vé công khai che bớt email; mã vé mới khó đoán hơn.
- Giới hạn số lần thử đăng nhập, OTP, đăng ký, quên mật khẩu; OTP xác thực email hết hạn sau 15 phút và bị huỷ sau 5 lần nhập sai.
- Chống chèn header/HTML trong email gửi vé.
- Gỡ endpoint tải tệp lên Drive công khai không còn dùng.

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
