# Triển khai và bảo mật vận hành

## Kiến trúc triển khai tối thiểu

Trình duyệt, reverse proxy (Nginx, Caddy hoặc Traefik) giữ chứng chỉ HTTPS, chuyển tới web Next.js (cổng 3000) và API NestJS (cổng 3001), PostgreSQL chỉ nghe `127.0.0.1`. API gọi Docker để chạy mã người dùng (6 ảnh runner trong `infra/docker/runner`), nên chạy API trên máy có Docker và không mở cổng Docker ra ngoài.

## HTTPS (NFR02)

TLS kết thúc ở reverse proxy; ứng dụng không tự cấp chứng chỉ. Khi chạy sau proxy, đặt trong `apps/api/.env`:

```
FRONTEND_URL=https://techmock.example.com
TRUST_PROXY=true     # lấy IP thật từ X-Forwarded-For (cần cho giới hạn đăng nhập theo IP)
HSTS=true            # gửi Strict-Transport-Security, CHỈ bật khi toàn bộ site chạy HTTPS
```

Proxy phải ghi đè (không nối thêm) `X-Forwarded-For` bằng IP của client; nếu không, người dùng giả được IP để né giới hạn. Cho phép thân yêu cầu tối thiểu 6 MB (tệp CV 5 MB) ở proxy.

## Giới hạn đăng nhập và đăng ký

`POST /auth/login`: tối đa 10 lần/15 phút cho mỗi cặp (IP, email) và 30 lần/15 phút cho mỗi IP. `POST /auth/register`: tối đa 10 lần/giờ cho mỗi IP. Vượt giới hạn trả 429, thông báo "Quá nhiều lần thử. Vui lòng thử lại sau." và tiêu đề `Retry-After`. Chỉnh bằng `AUTH_LOGIN_MAX_PER_EMAIL`, `AUTH_LOGIN_MAX_PER_IP`, `AUTH_LOGIN_WINDOW_MINUTES`, `AUTH_REGISTER_MAX_PER_IP`, `AUTH_REGISTER_WINDOW_MINUTES`; tắt hẳn bằng `AUTH_RATE_LIMIT_ENABLED=false`. Bộ đếm lưu ở bảng vận hành `lan_thu_xac_thuc` (không thuộc mô hình dữ liệu nghiệp vụ) nên nhiều bản API dùng chung một bộ đếm; hàng cũ tự dọn mỗi 10 phút. Kiểm tra và ghi nhận nằm trong một giao dịch có khóa tư vấn (advisory lock) theo khóa đếm, nên một loạt yêu cầu song song, kể cả từ nhiều bản API, không vượt được giới hạn. Test e2e tắt giới hạn (`NODE_ENV=test`) trừ khi `AUTH_RATE_LIMIT_FORCE=true`.

## Tiêu đề bảo mật

API gửi `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Content-Security-Policy` chặt cho JSON và `Cross-Origin-Resource-Policy`. Web Next.js gửi `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` và `Permissions-Policy` (`next.config.ts`). Chưa đặt Content-Security-Policy cho web vì Next.js cần nonce cho script nội tuyến; nếu cần, thêm ở reverse proxy sau khi thử kỹ.

## Phiên hết giờ

API chạy một tác vụ nền 30 giây một lần, tự kết thúc các phiên đã quá hạn (lý do TIMEOUT) và tạo yêu cầu chấm điểm, kể cả khi người dùng đã đóng trình duyệt. Tắt bằng `SESSION_SWEEPER=off` (ví dụ khi chạy nhiều bản API và chỉ muốn một bản làm việc này).

## Sao lưu

Xem `docs/backup-restore.md`.

## Chạy mã song song

Mỗi lần chạy mã là một container tạm (1 CPU). Số container chạy cùng lúc là `RUNNER_MAX_PARALLEL` (mặc định 2); phần còn lại xếp hàng. Trên máy 20 nhân, đặt 8 giúp 20 phiên nộp cùng lúc có báo cáo sau khoảng 13 giây thay vì 32 giây (số đo ở README). Đặt theo số nhân CPU và RAM còn trống của máy chạy Docker; mỗi container có giới hạn bộ nhớ riêng.
