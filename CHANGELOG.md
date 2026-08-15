# Changelog

Các thay đổi đáng chú ý được ghi lại trong file này.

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
