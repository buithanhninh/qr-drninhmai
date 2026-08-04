# Changelog

Các thay đổi đáng chú ý được ghi lại trong file này.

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
