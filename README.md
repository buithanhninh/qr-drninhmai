# QR.DrNinhMai

Nền tảng tạo mã QR, quản lý mã QR động, danh thiếp số, vé sự kiện và check-in. Giao diện tối ưu cho desktop lẫn mobile.

[Mở ứng dụng](https://qr.drninhmai.io.vn)

## Tính năng

- Tạo và tùy biến nhiều loại mã QR.
- Mã QR động, thống kê lượt quét và quản lý nội dung.
- vCard, chia sẻ tệp và trang đích công khai.
- Tạo sự kiện, phát hành vé và check-in bằng QR.
- Đăng nhập Google hoặc email với OTP.
- Giao diện responsive, dark mode và hỗ trợ cài đặt PWA.

## Công nghệ

- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS 4.
- Backend: ASP.NET Core 8, Entity Framework Core, PostgreSQL.
- Hạ tầng: Docker Compose, Redis, Cloudflare Tunnel.

## Chạy bằng Docker

Yêu cầu Docker Engine và Docker Compose.

```bash
cp .env.example .env
docker compose up --build
```

Sau khi khởi động:

- Frontend: `http://localhost:3001`
- Backend API: `http://localhost:5000`
- Swagger: bật khi chạy backend với môi trường `Development`

Đổi `POSTGRES_PASSWORD` và `JWT_KEY` trước khi triển khai. SMTP, Google OAuth, Google Drive và Cloudflare Tunnel là cấu hình tùy chọn trong `.env.example`.

## Phát triển frontend

```bash
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

## Phát triển backend

```bash
cd backend
dotnet restore
dotnet run
```

Backend đọc cấu hình nhạy cảm từ environment variables hoặc .NET user secrets. Không commit `.env`, khóa Google Drive hoặc credential thật.

## Kiểm tra

```bash
cd frontend && npm run build
cd backend && dotnet build -c Release
docker compose config
```

## Bảo mật

Báo cáo lỗ hổng qua hướng dẫn trong [`SECURITY.md`](SECURITY.md). Không mở issue công khai chứa token, mật khẩu hoặc dữ liệu người dùng.

## Giấy phép

Phát hành theo [MIT License](LICENSE).
