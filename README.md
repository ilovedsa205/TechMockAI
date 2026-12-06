# TechMock AI

Website giả lập phỏng vấn và đánh giá kỹ năng lập trình tích hợp AI (đồ án CDIO SE447 G). Monorepo: Next.js 16 / React 19 ở `apps/web`, NestJS 12 (ESM) ở `apps/api`, PostgreSQL 18 và Prisma 7. Đây là bản phát triển, chưa kiểm thử tải và chưa sẵn sàng production.

## Chuẩn bị môi trường

- Node.js 24.x và pnpm **12.18.0**. Workspace bật `engineStrict`; pnpm tải runtime Node **24.22.3** cho các lệnh của dự án. Luôn chạy qua `pnpm` (chạy `node dist/main` trực tiếp bằng Node cũ sẽ lỗi vì cần `crypto.argon2`).
- Docker Desktop đang chạy. Docker dùng cho **PostgreSQL** và cho **môi trường chạy mã cách ly** của người dùng. Ngôn ngữ hỗ trợ: JavaScript, TypeScript, Python, Java, C++, C, Go, Rust, PHP và Ruby. Cần có sẵn các image sau (chạy một lần): `docker pull node:24-alpine`, `docker pull python:3.13-alpine`, `docker pull eclipse-temurin:21-jdk-alpine`, `docker pull rust:1-alpine`, `docker pull php:8.3-cli-alpine`, `docker pull ruby:3.3-alpine`, và hai image tự dựng: `docker build -f infra/docker/runner/Dockerfile.gcc -t techmock/runner-gcc:1 infra/docker/runner` (trình biên dịch C/C++, khoảng 300 MB) và `docker build -f infra/docker/runner/Dockerfile.go -t techmock/runner-go:1 infra/docker/runner` (Go kèm bộ nhớ đệm thư viện chuẩn đã biên dịch sẵn, để một bài nộp biên dịch dưới 1 giây thay vì khoảng 12 giây). Thiếu image của một ngôn ngữ thì chỉ ngôn ngữ đó báo "dịch vụ thực thi mã không khả dụng".
- Thực hiện các lệnh tại thư mục gốc chứa `pnpm-workspace.yaml`.

```bash
pnpm install
```

Sao chép tệp mẫu (không ghi đè `.env` đã có):

| Tệp mẫu | Tệp cấu hình cục bộ |
| --- | --- |
| `infra/docker/.env.example` | `infra/docker/.env` |
| `apps/api/.env.example` | `apps/api/.env` |
| `apps/web/.env.example` | `apps/web/.env.local` |

- Đặt `POSTGRES_PASSWORD` riêng trong `infra/docker/.env` và sửa mật khẩu trong `DATABASE_URL` của API cho **trùng khớp** (percent-encode nếu có ký tự đặc biệt). API kết nối qua `127.0.0.1:5433`.
- Đặt `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD` (tối thiểu 8 ký tự) trong `apps/api/.env`.
- Giữ `API_PORT=3001`, `FRONTEND_URL=http://localhost:3000`, `API_URL=http://localhost:3001/api/v1` nhất quán.

### Bật đăng nhập bằng Google (tùy chọn)

1. Trong [Google Auth Platform](https://console.cloud.google.com/auth/clients), cấu hình **Branding** và **Audience**. Nếu ứng dụng còn ở chế độ Testing, thêm địa chỉ Google dùng để thử vào **Test users**.
2. Tạo OAuth client loại **Web application**. Trong **Authorized redirect URIs**, thêm chính xác `http://localhost:3000/auth/google/callback` cho máy phát triển, hoặc `https://<tên-miền-web>/auth/google/callback` cho bản triển khai. Đây là địa chỉ của **web**, không phải API. Nên dùng client riêng cho mỗi môi trường.
3. Đặt cùng `GOOGLE_CLIENT_ID` và `GOOGLE_REDIRECT_URI` trong `apps/web/.env.local` **và** `apps/api/.env`. Chỉ đặt `GOOGLE_CLIENT_SECRET` trong `apps/api/.env` hoặc kho bí mật của API; không đặt tiền tố `NEXT_PUBLIC_`, không đưa secret vào mã nguồn hay gửi qua chat.
4. Chạy `pnpm db:migrate` rồi khởi động lại API và web. Mở `/login` bằng đúng tên miền đã đăng ký (không đổi giữa `localhost` và `127.0.0.1` giữa chừng). Ở `/login`, **Đăng nhập bằng Google** chỉ cho vào tài khoản đã đăng ký (email chưa đăng ký bị từ chối, không tạo gì). Muốn tạo tài khoản bằng Google, dùng nút **Đăng ký bằng Google** ở `/register`. Không cần cấu hình Resend để dùng Google.

Tài khoản đã đăng ký bằng mật khẩu và đã xác minh email có thể bấm **Tiếp tục với Google** ngay: Google đã xác minh email trùng nên hệ thống tự liên kết tài khoản Google đó vào tài khoản hiện có, mật khẩu vẫn dùng được. Nếu email đã liên kết với một tài khoản Google khác (hoặc là tài khoản quản trị) thì đăng nhập Google bị từ chối; tài khoản bị khóa cũng không đăng nhập được. Bạn vẫn có thể chủ động liên kết ở **Hồ sơ → Bảo mật và tài khoản → Liên kết tài khoản Google**. Khi chưa cấu hình OAuth ở web, nút Google ẩn, đăng nhập bằng mật khẩu vẫn hoạt động.

**Quên mật khẩu bằng Google.** Ở `/forgot-password`, nút **Xác nhận qua Google** mở hộp chọn tài khoản Google. Nếu email Google đã xác minh trùng email của một tài khoản TechMock AI đang hoạt động, hệ thống chuyển thẳng tới form đặt mật khẩu mới, không gửi email và không cần dịch vụ gửi thư. Token đặt lại chỉ dùng một lần, hiệu lực 30 phút, nằm trong phần `#` của URL và đổi mật khẩu thu hồi mọi phiên đăng nhập. Không có tài khoản trùng email hoặc tài khoản bị khóa thì báo lỗi; nếu tài khoản đã liên kết Google khác thì từ chối. Cách này cũng đặt được mật khẩu cho tài khoản tạo bằng Google (chưa có mật khẩu). Nút chỉ hiện khi đã cấu hình Google ở web; cách nhận mã 6 số qua email vẫn dùng được song song.

Khi triển khai sau reverse proxy, không ghi query string của `/auth/google/callback` vào access log: URL trả về chứa mã ủy quyền tạm thời. Tham khảo [quy trình OpenID Connect của Google](https://developers.google.com/identity/openid-connect/openid-connect).
Giữ nguyên tiêu đề `Host` của tên miền web khi chuyển tiếp yêu cầu OAuth qua reverse proxy.

### Gửi email đặt lại mật khẩu qua Gmail (SMTP)

Cách này gửi được tới **bất kỳ địa chỉ email nào**, miễn phí, không cần tên miền riêng (khác với `onboarding@resend.dev` của Resend chỉ gửi được tới chủ tài khoản). Gmail cá nhân giới hạn khoảng 500 thư mỗi ngày.

1. Bật **Xác minh 2 bước** cho tài khoản Gmail dùng để gửi, rồi tạo **Mật khẩu ứng dụng** (16 ký tự) tại <https://myaccount.google.com/apppasswords>. Không dùng mật khẩu Gmail.
2. Trong `apps/api/.env` đặt `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=<địa chỉ Gmail>`, `SMTP_PASSWORD=<mật khẩu ứng dụng>`. Khi đủ ba giá trị `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, API dùng SMTP thay cho Resend. Thư gửi từ chính địa chỉ `SMTP_USER` với tên hiển thị "TechMock AI".
3. Khởi động lại API rồi thử ở `/forgot-password`. Nếu gửi lỗi, log API ghi `Gửi email đặt lại mật khẩu qua SMTP thất bại.` (không ghi người nhận hay nội dung). Tài khoản `.local` vẫn đi qua Mailpit.

Kết nối bắt buộc mã hóa TLS (cổng 465, hoặc cổng khác dùng STARTTLS); chỉ máy cục bộ (`localhost`) ngoài môi trường production được dùng SMTP không mã hóa để thử. Đã gửi thử qua Gmail thật: thư đến Hộp thư đến của người nhận (do người phát triển xác nhận).

**Kiểm tra email trước khi gửi mã.** Ở bước nhập email, hệ thống kiểm tra tài khoản trước: email **chưa đăng ký** báo "Email này chưa đăng ký tài khoản TechMock AI" (HTTP 404), không gửi mã và không chuyển sang bước nhập mã; tài khoản **bị khóa** báo bị khóa (403); tài khoản chỉ đăng nhập bằng Google (chưa có mật khẩu) được hướng dẫn dùng "Xác nhận qua Google" (400). Đánh đổi: ai cũng thử được một email đã đăng ký hay chưa, giống như trang Đăng ký vốn đã báo "email đã tồn tại"; việc thử được giới hạn 3 lần mỗi giờ cho mỗi cặp IP và email, 10 lần mỗi giờ cho mỗi IP.

**Mã xác nhận (OTP).** Thư chứa **mã 6 số** hiệu lực 10 phút, không có liên kết. Người dùng nhập mã, email và mật khẩu mới ở `/reset-password` (trang tự điền email sau khi gửi mã). Mã chỉ lưu dạng băm SHA-256 gắn với tài khoản, chỉ dùng một lần, và gửi mã mới thì mã cũ hết hiệu lực. Vì 6 số chỉ có một triệu giá trị, việc đoán mã bị giới hạn theo email: tối đa 5 lần thử mỗi 15 phút cho mỗi địa chỉ (bất kể IP) và 20 lần mỗi giờ cho mỗi IP, vượt quá trả HTTP 429. Hệ quả: người khác có thể cố ý làm một email bị khóa thử mã trong 15 phút, nhưng không đoán được mã.

### Xác minh email khi đăng ký

Đăng ký bằng email **không đăng nhập ngay**. Hệ thống tạo tài khoản ở trạng thái chưa xác minh (`tai_khoan.email_xac_minh_at` rỗng), gửi **mã 6 số hiệu lực 30 phút** tới email và chuyển tới `/verify-email`. Nhập đúng mã thì tài khoản được kích hoạt và chuyển tới trang đăng nhập; cột `email_xac_minh_at` ghi thời điểm xác minh.

- **Chưa xác minh mà đăng nhập** (đúng mật khẩu): API trả 403 kèm `code: EMAIL_NOT_VERIFIED`; web tự gửi mã mới và chuyển tới `/verify-email`. Sai mật khẩu vẫn trả 401 như cũ nên không lộ trạng thái.
- **Gửi lại mã** (`POST /auth/resend-verification`, tối đa 3 lần mỗi giờ cho mỗi IP và email): mã cũ hết hiệu lực. Email chưa đăng ký, đã xác minh hoặc bị khóa bị từ chối. Đoán mã (`POST /auth/verify-email`) dùng chung giới hạn 5 lần mỗi 15 phút cho mỗi email như mã đặt lại mật khẩu; mã lưu dạng băm SHA-256 gắn với tài khoản, với tiền tố riêng nên không dùng được làm mã đặt lại mật khẩu.
- **Chống chiếm email:** đăng ký lại bằng email **chưa xác minh** sẽ thay thế mật khẩu và họ tên của đăng ký cũ (người nhập đúng mã mới là chủ email). Email đã xác minh thì báo trùng (409). Một đăng ký còn chưa xác minh chưa phải là tài khoản: **Đăng nhập bằng Google** và **Xác nhận qua Google** (đặt lại mật khẩu) đều bị từ chối với mã `EMAIL_NOT_VERIFIED` và hướng dẫn nhập mã xác minh. Chỉ nút **Đăng ký bằng Google** ở trang đăng ký mới hoàn tất đăng ký đó (Google đã chứng minh chủ email, nên mật khẩu chưa xác nhận bị bỏ).
- **Quên mật khẩu** với tài khoản chưa xác minh bị từ chối, kèm hướng dẫn xác minh trước.
- **Cần dịch vụ gửi email:** nếu chưa cấu hình Gmail SMTP, Resend (hoặc Mailpit cho email `.local`), đăng ký trả 503 và không tạo tài khoản. Khi thử với email giả (ví dụ `abc@example.com`) bạn sẽ không nhận được mã; hãy dùng Gmail thật hoặc email `.local` với Mailpit.
- **Tài khoản có sẵn** (seed, admin, các tài khoản đã đăng ký trước khi có tính năng, tài khoản Google) được coi là đã xác minh: migration `20261202010000_email_verification` điền sẵn thời điểm xác minh cho mọi dòng cũ.
- Chưa thử gửi mã xác minh qua Gmail thật; đã thử luồng giao diện đầy đủ qua Mailpit (đăng ký, đăng nhập khi chưa xác minh, nhập sai, gửi lại, mã cũ bị từ chối, xác minh, đăng nhập).

### Thử quên mật khẩu cho tài khoản `.local`

Chế độ phát triển có thể chuyển thư đặt lại mật khẩu của các tài khoản `.local` vào hộp thư Mailpit trên máy, không gửi ra Internet. Gmail và các miền thật dùng Gmail SMTP (xem trên) nếu đã cấu hình, nếu không thì dùng Resend (`RESEND_API_KEY`, `MAIL_FROM`). Không dùng Mailpit trên môi trường triển khai.

1. Tạo `techmock-mailpit.env` **ngoài repo**, đặt `MAILPIT_UI_PASSWORD` và `MAILPIT_SEND_PASSWORD` là hai mật khẩu ngẫu nhiên khác nhau (ít nhất 32 ký tự chữ/số, `_` hoặc `-`). Chạy `docker compose --env-file "<đường-dẫn-file-env>" -f infra/docker/compose.mailpit.yaml up -d --wait`.
2. Trong `apps/api/.env`, đặt `MAILPIT_ENV_FILE` thành đường dẫn tuyệt đối đến file đó. Giữ `NODE_ENV=development` và `FRONTEND_URL=http://localhost:3000`, rồi khởi động lại API.
3. Mở [Quên mật khẩu](http://localhost:3000/forgot-password), nhập email `.local`, rồi mở [hộp thư thử](http://127.0.0.1:8025). Đăng nhập hộp thư bằng `techmock` và `MAILPIT_UI_PASSWORD`. Mở thư **Mã xác nhận đặt lại mật khẩu TechMock AI** tương ứng, nhập mã 6 số (hiệu lực 10 phút) vào trang đặt lại mật khẩu.

Hộp thư chỉ nghe trên loopback, dùng mật khẩu riêng với API gửi thư và tự dọn thư sau một giờ. Không đưa port `8025` ra mạng hoặc qua reverse proxy.

## Cấu hình AI

AI phỏng vấn, chấm điểm, gợi ý, đề xuất tối ưu, phân tích CV và sinh nội dung gọi tới dịch vụ AI do **cấu hình AI đang hiệu lực** quy định: nhà cung cấp `anthropic` dùng API gốc của Claude (`/v1/messages`, hỗ trợ suy luận mở rộng); các nhà cung cấp khác dùng endpoint **tương thích OpenAI** (`/chat/completions`). Khóa API không lưu trong cơ sở dữ liệu.

| Biến (`apps/api/.env`) | Ý nghĩa |
| --- | --- |
| `AI_API_KEY` | Khóa của dịch vụ AI (bắt buộc nếu dùng endpoint mặc định của OpenAI). |
| `AI_BASE_URL` | Để trống: dùng `https://api.anthropic.com` với Claude, `https://api.openai.com/v1` với nhà cung cấp tương thích OpenAI; hoặc trỏ tới proxy hay mô hình cục bộ, ví dụ Ollama `http://127.0.0.1:11434/v1` (không cần khóa). Biến này áp dụng cho nhà cung cấp đang hiệu lực: dùng Claude thì để trống. |
| `AI_MODEL` | Tên mô hình ghi vào cấu hình AI mặc định khi seed. Đổi mô hình sau này bằng `ai:use` (xem dưới) hoặc tạo cấu hình mới trong **Cấu hình, Prompt**. |
| `AI_TIMEOUT_MS` | Thời gian chờ mỗi lần gọi AI, mặc định 60000. Riêng gợi ý chờ tối đa 40 giây (nhỏ hơn thì theo giá trị này) vì đồng hồ phiên vẫn chạy; hết hạn thì báo thử lại và không trừ gợi ý. |

Chưa cấu hình AI thì hệ thống **không bịa** câu hỏi hay điểm: phiên vẫn bắt đầu, giao diện báo lỗi và cho thử lại; báo cáo ghi trạng thái lỗi và cho chấm lại; bản nháp AI của quản trị ghi `FAILED`.

**Dùng Claude:** tạo khóa API ở https://platform.claude.com/settings/keys (tài khoản chat claude.ai không dùng được; API tính tiền riêng, cần nạp credit ở trang Billing, gói Max được tặng credit hằng tháng nếu liên kết). Chọn workspace khi tạo khóa; nếu khóa không gắn với workspace thì đặt thêm `AI_WORKSPACE_ID`. Điền `AI_API_KEY` trong `apps/api/.env`, chạy `pnpm --filter api ai:use anthropic claude-sonnet-5-5` rồi khởi động lại API. Lệnh này tạo cấu hình AI mới, đăng lại phiên bản mới của cả 9 mẫu prompt gắn với cấu hình đó và tắt cấu hình cũ; nội dung prompt và kết quả cũ không đổi. Các mô hình Claude hiện tại tự suy luận (adaptive thinking) và từ chối tham số `temperature`, nên cấu hình Claude không đặt tham số nào. Với mô hình cũ (ví dụ `claude-sonnet-4-5`) có thể thêm `--thinking=N` (ngân sách N token, tối thiểu 1024; khi đó hệ thống tự nâng `max_tokens` lên trên ngân sách). Tên mô hình do bạn chọn, xem danh sách hiện có ở tài liệu của Anthropic (`claude-opus-5-5` mạnh hơn nhưng đắt gấp đôi). Header phiên bản API mặc định `2026-10-21`, đổi bằng `AI_ANTHROPIC_VERSION` nếu Anthropic thay đổi. Quay lại Ollama: đặt `AI_BASE_URL=http://127.0.0.1:11434/v1` rồi `ai:use ollama-local qwen2.5:1.5b`.

**Khi khóa hết tiền, sai hoặc bị thu hồi:** lệnh gọi AI trả lỗi và giao diện báo "Dịch vụ AI trả về lỗi ..." cho thử lại; gợi ý AI không bị trừ lượt; báo cáo cuối phiên ở trạng thái lỗi và có nút thử tạo lại. Phần không cần AI (câu hỏi từ ngân hàng, phản hồi "ý chính đã nêu", chạy mã, làm bài, lịch sử, quản trị) vẫn chạy; không ai phải đăng ký lại. Nạp tiền hoặc thay khóa trong `.env` rồi khởi động lại API.

Lấy khóa ở đâu: gói thuê bao chat (ChatGPT, Claude, Gemini dạng app) **không** kèm khóa API; API tính phí riêng theo lượng dùng. Chọn một trong ba: (1) khóa API trả theo lượng dùng của nhà cung cấp, (2) dịch vụ có endpoint tương thích OpenAI (ví dụ Gemini, OpenRouter, cần tự kiểm tra tên mô hình và hạn mức), (3) chạy mô hình cục bộ bằng Ollama, không tốn phí nhưng chất lượng và tốc độ phụ thuộc máy. Điền `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` vào `apps/api/.env` rồi chạy lại API.

### Cấu hình kết hợp: bộ tích hợp cộng Ollama cục bộ (đang dùng trên máy phát triển)

Mỗi mẫu prompt gắn với một cấu hình AI riêng, và hệ thống lấy phiên bản mới nhất của mẫu có cấu hình còn hiệu lực. Vì vậy có thể để `builtin` cho phần cần ổn định (phản hồi theo ý chính, chấm điểm, CV, phiếu khảo sát, trợ lý) và chỉ gắn một số mẫu vào mô hình thật. Trên máy phát triển, mẫu Gợi ý (`HINT`) và Câu hỏi phỏng vấn (`INTERVIEW`) chạy trên Ollama `qwen2.5:7b` (`ollama pull qwen2.5:7b`, `AI_BASE_URL=http://127.0.0.1:11434/v1`, `AI_TIMEOUT_MS=180000`); các mẫu còn lại vẫn là `builtin`. Câu hỏi có đáp án chuẩn được hỏi nguyên văn nên mô hình chỉ viết lại câu hỏi khi phiên có CV hoặc phiếu khảo sát.

Số đo trên máy 20 nhân, RTX 3050 Ti 4 GB, 15,7 GB RAM: một gợi ý mất khoảng 7 giây khi mô hình đã nạp (lần gọi đầu khoảng 13 giây vì phải nạp mô hình; để lần đó không rơi vào gợi ý, API gửi một lệnh nạp trước tới mô hình tự lưu trữ ngay khi phiên bắt đầu); khi 4 người xin gợi ý cùng lúc, Ollama xử lý lần lượt nên gợi ý cuối trả sau khoảng 43 giây. Cả phiên (3 câu, một gợi ý, chấm bằng `builtin`) xong sau khoảng 11 giây khi chạy một mình. Mô hình 7B đôi khi viết cả ba mức gợi ý trong một câu trả lời; máy chủ chỉ giữ mức được yêu cầu (`singleHint`). Chất lượng gợi ý mới được xem qua vài mẫu, chưa đánh giá có hệ thống. Chuyển lại toàn bộ sang bộ tích hợp: `pnpm --filter api ai:use builtin tech-mock-engine`.

### "Huấn luyện" AI theo phong cách kỹ sư senior

Không có mô hình nào được huấn luyện lại (không thay trọng số). Hành vi của mô hình được định hình bằng ba thứ: lời nhắc (prompt), các luật kiểm tra phía máy chủ và ngân hàng câu hỏi có đáp án chuẩn.

- **Prompt Gợi ý kiểu người kèm giàu kinh nghiệm** (`apps/api/prisma/prompts/senior.ts`, phát hành bằng `pnpm --filter api ai:senior`, `seed` dùng cho cơ sở dữ liệu mới): gợi ý bằng câu hỏi dẫn dắt từ chỗ yếu của bản nháp, mức 1 định hướng, mức 2 chỉ một khía cạnh còn thiếu, mức 3 mới nhắc tên kỹ thuật; không liệt kê ý chính, không chép lại thông tin của người phỏng vấn. Mỗi lần phát hành là một phiên bản bất biến (HINT hiện ở v12; v11 là bản lỗi sắp xếp dòng, đã được thay bằng v12 và giữ lại làm lịch sử).
- **Luật kiểm tra sau khi mô hình trả lời** (mô hình nhỏ không tuân thủ prompt ổn định): chỉ giữ mức gợi ý được hỏi (`singleHint`), bỏ câu "Bạn đã nói..." khi bản nháp còn trống (`withoutFalseClaims`), từ chối gợi ý chép lại từ hai ý chính trở lên mà câu hỏi chưa nêu (`hintGivesAway`), từ chối văn bản lẫn chữ Hán, khối mã hoặc lời từ chối. Từ chối nghĩa là trả 422, không trừ lượt gợi ý và người dùng xin lại.
- **Thử nghiệm** (`qwen2.5:7b`, 18 lượt gợi ý so sánh prompt cũ và prompt mới): lỗi định dạng (nhãn "Gợi ý số", gạch đầu dòng, lộ khối `DU_LIEU`, lẫn chữ Hán) giảm từ 13/18 xuống 1/18; prompt cũ gợi ý thẳng "dùng set, O(n)" cho bài code O(n^2), prompt mới hỏi dẫn dắt. Chạy thật qua API 16 lượt: 13 được chấp nhận, 3 bị từ chối rồi xin lại được, không lượt nào lộ ý chính. Chưa đánh giá có hệ thống chất lượng nội dung.
- **Đã thử và loại bỏ:** viết lại prompt Câu hỏi phỏng vấn theo kiểu senior làm mô hình 7B chép ví dụ trong prompt và đổi mất nội dung kỹ thuật của câu hỏi chuẩn (việc chấm theo ý chính phụ thuộc vào nội dung này), nên prompt này giữ nguyên. Prompt Phản hồi, Đánh giá, Đề xuất tối ưu không đổi: bộ tích hợp không đọc chúng và thử nhỏ không cho thấy cải thiện đáng tin cậy.
- **Giới hạn còn lại:** với bản nháp có nội dung, mô hình vẫn đôi khi viết "Bạn đã đề cập..." điều không có trong bản nháp; gợi ý khi bản nháp trống có thể chung chung ("Bạn có thể nói thêm về chúng không?"). Gợi ý dựa trên luật của bộ tích hợp ít sai sự thật hơn nhưng cứng nhắc hơn; nếu cần độ chính xác tối đa khi demo, chuyển mẫu `HINT` về `builtin`.


## Khởi tạo và chạy

```bash
pnpm db:up
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Seed tạo tài khoản quản trị theo biến môi trường, gói mặc định (Miễn phí: 5 lượt phỏng vấn, 3 gợi ý mỗi phiên), vị trí, chủ đề, bài toán mẫu, cấu hình AI, chín mẫu prompt (phiên bản 1, gồm phân tích phiếu khảo sát và chấm câu trả lời theo ý) và rubric mặc định đã công bố. Tất cả đều sửa được từ trang quản trị. Chạy lại `pnpm db:seed` an toàn, và cần chạy lại sau khi cập nhật mã để có mẫu prompt mới.

- Web: http://localhost:3000, API: http://localhost:3001/api/v1
- Chạy riêng: `pnpm dev:web`, `pnpm dev:api`. Build: `pnpm build`.
- Đăng nhập quản trị bằng tài khoản seed; người dùng tự đăng ký. Quản trị mặc định vào `/admin/dashboard`, người dùng vào `/interview`.
- Các ô mật khẩu ở trang đăng nhập, đăng ký và đặt lại mật khẩu mặc định ẩn; bấm biểu tượng mắt ở từng ô để hiện hoặc ẩn.

## Đối chiếu báo cáo Word (Chương 2)

| Nhóm | Use case | Trạng thái |
| --- | --- | --- |
| Công khai | UC01, UC02 | Có. Bảng giá lấy từ gói công khai; chủ đề mẫu `/topics`. |
| Mua gói | UC33, UC34 | Có. Đơn mua gói thanh toán bằng mã QR ảo (không chuyển tiền thật): trang `/subscription`, thanh toán `/subscription/checkout/<đơn>`, ngân hàng ảo `/pay/qr/<mã>`, danh sách đơn của quản trị `/admin/orders`. |
| Tài khoản | UC03, UC32, UC04 | Có. Mật khẩu Argon2id, token ngẫu nhiên chỉ lưu băm SHA-256, khóa tài khoản thu hồi phiên. |
| Ngân hàng bài toán | UC05, UC06 | Có. Tìm, lọc, phân trang, yêu thích; chỉ trả Test Case mẫu. |
| Phỏng vấn | UC07, UC09, UC10, UC13 | Có. Cấu hình, bắt đầu (một lần, trừ một lượt), hỏi đáp AI có phản hồi, gợi ý theo hạn mức, nộp bài hoặc hết giờ. Mỗi phiên gồm 3 câu: 2 câu thảo luận do AI hỏi và 1 bài lập trình từ ngân hàng đề. |
| CV | UC08 | Có. Tải PDF/DOCX có đồng ý, kiểm tra theo chữ ký tệp, lưu riêng tư, trích văn bản, AI cấu trúc hóa, người dùng sửa và xác nhận rồi mới dùng cho phiên. |
| Mã nguồn | UC11, UC12 | Có. Trình soạn thảo CodeMirror 6 (đóng gói cục bộ, không CDN); mười ngôn ngữ: JavaScript, TypeScript, Python, Java, C++, C, Go, Rust, PHP và Ruby (Go, Rust, PHP, Ruby được tô màu bằng bộ phân tích đơn giản tự viết, không phải ngữ pháp đầy đủ). Mã chạy trong container Docker tạm: không mạng, hệ tệp chỉ đọc, giới hạn bộ nhớ, CPU, tiến trình, thời gian. |
| Đánh giá | UC14, UC15, UC16, UC17, UC18 | Có. Điểm theo rubric (đã công bố) trên thang 100, radar, Test Case ẩn chỉ hiện số lượng đạt, đề xuất tối ưu, lịch sử, xem lại hội thoại, thống kê. |
| Phản hồi | UC19, UC30 | Có. |
| Quản trị | UC20, UC21, UC22, UC23, UC24, UC25, UC26, UC27, UC28, UC29, UC31 | Có. Gồm duyệt nội dung AI trước khi vào ngân hàng đề, phiên bản prompt/rubric bất biến, gói dịch vụ và dashboard. |

Trong **Quản lý danh mục**, chọn **Chủ đề** hoặc **Vị trí**, rồi tìm theo tên hoặc trạng thái. Thao tác trên từng hàng dùng thông báo nổi để không đẩy bảng xuống. Trên màn hình hẹp, mở **Đang được dùng** ngay dưới tên để xem số tham chiếu.

Trong **Quản lý tài khoản**, mở **Khóa**, **Mở khóa** hoặc **Cấp gói** trên hàng người dùng để thực hiện trong hộp thoại. Bảng không mở rộng theo biểu mẫu hoặc thông báo. Khi lọc theo trạng thái, tài khoản đổi trạng thái sẽ rời danh sách nếu không còn khớp.

Bấm tên hoặc avatar trên thanh đầu trang để mở tài khoản của mình. Người dùng vào `/profile` để xem email, ngày tham gia, gói và lượt phỏng vấn, **sửa thông tin** (họ tên, số điện thoại, kỹ năng, vị trí mong muốn, `PATCH /profile`) hoặc **đổi mật khẩu**. Quản trị viên vào `/admin/account` để xem và **sửa họ tên** của mình (`PATCH /admin/profile`, chỉ nhận họ tên), **đổi mật khẩu** và mở các công cụ quản trị; email đăng nhập hiển thị nhưng không sửa được. Mỗi vai trò chỉ dùng được hồ sơ của mình: người dùng gọi `/admin/profile` hoặc quản trị viên gọi `/profile` đều bị từ chối (403). Đổi mật khẩu cần nhập mật khẩu hiện tại (`POST /auth/change-password`, dùng chung giới hạn thử với đăng nhập), mật khẩu mới phải khác mật khẩu cũ; phiên hiện tại được giữ, mọi phiên khác bị đăng xuất và mã đặt lại đang chờ bị vô hiệu. Tài khoản tạo bằng Google chưa có mật khẩu thì dùng **Quên mật khẩu → Xác nhận qua Google** để đặt mật khẩu lần đầu.

**Quản trị viên không quản lý mật khẩu của người dùng.** `/admin/users` chỉ có tìm kiếm, khóa/mở khóa và cấp gói; không có chức năng xem, đặt hay đặt lại mật khẩu của người khác, danh sách trả về không chứa mật khẩu hay mã băm, và API không có đường dẫn nào cho việc đó (test E2E kiểm tra các đường dẫn này trả 404). Người dùng tự đổi mật khẩu hoặc dùng Quên mật khẩu. Đánh đổi cần biết: vì vậy quản trị viên không giúp được người dùng mất quyền truy cập email.

### Đóng tài khoản

Người dùng tự đóng tài khoản ở mục **Đóng tài khoản** cuối trang `/profile` (đóng sẵn để tránh bấm nhầm): nhập lại mật khẩu (tài khoản chỉ có Google nhập lại email) và tick xác nhận. `POST /auth/close-account` chỉ dành cho vai trò USER, dùng chung giới hạn thử với đăng nhập. Quản trị viên không có chức năng này và cũng không đóng được tài khoản của người khác.

- **Việc hệ thống làm:** đặt trạng thái `CLOSED` (migration `20261202020000_account_closed`), thu hồi mọi phiên, đổi email thành `closed-<id>@closed.invalid` và mật khẩu thành giá trị không ai biết, bỏ liên kết Google, đổi họ tên thành "Tài khoản đã đóng", xóa số điện thoại, kỹ năng, vị trí mong muốn, xóa tệp CV (cùng quy tắc xóa CV có sẵn) và các phiếu khảo sát chưa xác nhận, vô hiệu mã đặt lại và mã xác minh còn lại. Email cũ đăng ký lại được như tài khoản mới.
- **Việc hệ thống giữ lại:** lịch sử phiên phỏng vấn, báo cáo, phản hồi và kỳ quyền, nhưng không còn gắn với tên hay email. Bản tóm tắt CV và phiếu khảo sát mà người dùng đã **xác nhận** cho các phiên cũ vẫn còn vì chúng bất biến (trigger) và các phiên cũ tham chiếu tới. Nếu cần xóa cả phần này khi triển khai thật, phải thay đổi ràng buộc bất biến và quy trình lưu trữ.
- **Quản trị viên** thấy tài khoản ở trạng thái "Đã đóng" (có bộ lọc), nhưng không khóa, mở khóa hay cấp gói được (HTTP 409).
- **Chưa làm:** thời gian chờ để đổi ý, xóa dữ liệu ở bản sao lưu, và xóa/ẩn danh nội dung phản hồi mà người dùng đã gõ.

Khu vực quản trị giữ menu bên trái khi cuộn trên desktop và không cuộn nền lúc mở hộp thoại. Danh sách **Bài toán** sắp theo ngày tạo mới nhất; ẩn, hiện hoặc sửa không tự đưa bài về đầu danh sách. Cột **Cập nhật** vẫn hiển thị lần thay đổi gần nhất.

Chưa có hoặc cần biết:

- Migration Phase 2 (`20261129150000_phase2_integrity`) đã viết và áp dụng: trigger và view cho vai trò/hồ sơ, bất biến quyền sử dụng, cấu hình AI, prompt, rubric đã công bố, CV, vòng đời phiên (READY, ACTIVE, COMPLETED, thời điểm do máy chủ gán), hạn mức lượt dùng, bản ghi hội thoại nối tiếp và đủ chi tiết, hạn mức gợi ý, quy tắc chạy mã, trạng thái và tổng điểm báo cáo, cùng ba view chỉ lộ Test Case mẫu. Cố ý không ràng buộc ở DB: chặn xóa (đã có khóa ngoại RESTRICT), "phiên COMPLETED phải có báo cáo", "phiên chỉ được tạo ở READY", sao chép hạn mức từ gói; các quy tắc này do tầng ứng dụng bảo đảm.
- Schema có 41 model so với 33 bảng thiết kế trong Word; 6 bảng mở rộng (đơn mua gói `don_mua_goi` và giao dịch thanh toán QR `giao_dich_thanh_toan` được thêm cho UC33; bốn bảng còn lại: phieu_khao_sat, khao_sat_xac_nhan, tri_thuc_cau_hoi, loi_giai_mau) đã được mô tả trong báo cáo ở các bảng số 34 đến 37 của mục 2.8.2 và đặc tả ở mục 2.5.4 (UC41 đến UC44); giao diện khảo sát ở `/survey`, trợ lý ở `/assistant`. Hai bảng vận hành không thuộc nghiệp vụ: `lan_thu_xac_thuc` (giới hạn đăng nhập/đăng ký/quên mật khẩu/thử mã dùng chung giữa các tiến trình API) và `ma_dat_lai_mat_khau` (mã 6 số hoặc token đặt lại mật khẩu, chỉ lưu băm SHA-256).
- Mua gói (UC33) thanh toán bằng mã QR ảo: đơn giữ 30 phút, mã QR hiệu lực 10 phút, trang "ngân hàng ảo" `/pay/qr/<id>` xác nhận hoặc từ chối; chưa tích hợp cổng thanh toán hay ngân hàng thật, không chuyển tiền thật. Muốn dùng cổng thật, thay lời gọi xác nhận bằng webhook có chữ ký gọi `PaymentsService.confirm`. Quên mật khẩu qua email chỉ gửi mã cho tài khoản đang hoạt động có mật khẩu; qua Google thì mọi tài khoản đang hoạt động có email trùng đều đặt lại được. Mã email dùng một lần trong 10 phút; đổi mật khẩu thu hồi mọi phiên đăng nhập. Đã thử qua Mailpit cục bộ (luồng giao diện: gửi mã, nhập sai, nhập đúng, đăng nhập bằng mật khẩu mới; việc dùng lại mã và giới hạn thử do test API kiểm tra) và gửi thư Gmail SMTP thật. Xác nhận qua Google đã được người phát triển thử thủ công với OAuth client thật (chế độ Testing, tài khoản trong danh sách Test users) và hoạt động; chưa có kiểm thử tự động với Google thật (test API dùng Google giả lập). Chưa thử gửi ra Internet qua Resend. Nếu chưa cấu hình dịch vụ cho miền địa chỉ đó, API trả 503 bất kể tài khoản có tồn tại hay không. Ngôn ngữ chạy mã ngoài mười ngôn ngữ ở trên chưa hỗ trợ.
- Thời gian chạy mã đo cả thời gian khởi động container (cho phép thêm 4 giây); kết quả `TIMEOUT` nghĩa là vượt giới hạn cộng thời gian chờ này.
- Chất lượng câu hỏi và điểm phụ thuộc vào mô hình AI và prompt bạn cấu hình; điểm AI chỉ mang tính tham khảo.

## Theo báo cáo Word đã chỉnh

Báo cáo Chương 2 đã được rà soát và chỉnh lại (bản gốc giữ ở `BaoCao_DoAn_CDIO_SE447G_Chuong2_BanGoc.docx`), mã nguồn bám theo bản chỉnh. Các điểm đã thống nhất và đã làm trong mã:

- Phiên theo kế hoạch cố định 3 câu (hỏi đáp, lập trình, hỏi đáp); câu lập trình không có phản hồi AI ngay, chấm khi kết thúc phiên; nộp bài gửi kèm mã đang soạn của câu lập trình hiện tại.
- Bắt đầu phiên mới kiểm tra kỳ quyền và lượt; tiếp tục phiên ACTIVE không kiểm tra lại lượt.
- Đăng ký cấp kỳ quyền từ gói mặc định (nếu có); quản trị viên cấp hoặc gia hạn kỳ quyền ở trang Quản lý người dùng (`POST /admin/users/:id/entitlements`), bị từ chối khi người dùng còn kỳ dùng được; ghi người cấp (`cap_boi_id`).
- Test Case có trạng thái hoạt động (`hoat_dong`): đã có kết quả chạy thì chỉ Ngừng dùng, không xóa; bài Công khai luôn còn ít nhất một Test Case mẫu hoạt động (trigger hoãn); chạy thử và chạy cuối chỉ dùng test hoạt động.
- Một yêu cầu gợi ý AI chưa xong cho mỗi phiên và một lần chạy thử chưa xong cho mỗi câu hỏi.
- Phản hồi dùng mã yêu cầu chống gửi trùng và số phiên bản để phát hiện xung đột khi quản trị viên xử lý.
- Bản nháp AI tách loại (đề bài hoặc Test Case) và bài toán đích; duyệt bản nháp Test Case thêm vào bài đã chọn mà không đổi trạng thái bài.
- Lịch sử phiên có lọc theo trạng thái và ngày; phiên Sẵn sàng có Bắt đầu, phiên Đang diễn ra có Tiếp tục. Báo cáo có bảng kết quả chạy cuối từng Test Case (test ẩn chỉ hiện đạt hay không đạt) và nút Thử tạo lại báo cáo.

Phần ngoài báo cáo vẫn giữ: phiếu khảo sát (`/survey`) thay thế CV để cá nhân hóa câu hỏi.

## Tri thức cho AI (ngân hàng câu hỏi có đáp án)

Mô hình nhỏ chạy cục bộ không tự đặt câu hỏi và chấm điểm đáng tin cậy được, nên dự án có sẵn một ngân hàng tri thức (migration `20261130020000_knowledge_bank`, `20261130030000_knowledge_matching`; dữ liệu ở `apps/api/prisma/knowledge/`, nạp bằng `pnpm db:seed`):

- 445 câu hỏi thảo luận cho 25 chủ đề. Mảng và chuỗi, Cấu trúc dữ liệu, JavaScript và TypeScript có 30 câu mỗi chủ đề. Cơ sở dữ liệu và SQL, Mạng và Web, Git và quy trình phát triển có 15 câu mỗi chủ đề. Bảy chủ đề thuật toán có 10 câu mỗi chủ đề (3 dễ, 4 trung bình, 3 khó). **Mười hai chủ đề kiến thức ngành** có 20 câu mỗi chủ đề (6 dễ, 8 trung bình, 6 khó): Backend và thiết kế API, Frontend (HTML, CSS, React), OOP và design pattern, Kiểm thử, Docker và DevOps, Bảo mật ứng dụng, Thiết kế hệ thống, Hệ điều hành và mạng máy tính, Phỏng vấn hành vi và kỹ năng mềm, cùng bốn ngôn ngữ Python, Java, C# và .NET, C++. Mười lăm chủ đề không có bài lập trình (ba chủ đề cũ cộng mười hai chủ đề mới): phiên chọn một trong số đó hỏi cả 3 câu từ ngân hàng. Mỗi câu có các ý chính, đáp án tham chiếu, lỗi thường gặp và từ khóa nhận diện từng ý.
- **AI local và ngân hàng tri thức.** Mô hình chạy cục bộ (7B) không được huấn luyện lại. Máy hiện có GPU 4 GB VRAM nên không fine-tune được mô hình 7B. Thay vào đó, kiến thức ngành nằm trong ngân hàng này: máy chủ chọn câu hỏi, đối chiếu câu trả lời với từng ý chính, viết phản hồi và định hướng gợi ý bằng chính dữ liệu đó, không gọi AI ngoài. Muốn thêm một mảng kiến thức, viết một tệp `topic-<tên>.ts` trong `apps/api/prisma/knowledge/` theo mẫu `topic-dp.ts`, kiểm tra bằng `pnpm exec tsx prisma/knowledge/check-topic.ts <tên>`, đăng ký ở `knowledge/index.ts` và `seed.ts`, rồi `pnpm db:seed`. Nội dung mười hai chủ đề kiến thức ngành do mô hình ngôn ngữ soạn và mới được rà soát mẫu; nhóm nên đọc lại trước khi dùng chính thức.
- Câu hỏi thảo luận lấy từ ngân hàng này theo chủ đề và độ khó, không lặp trong một phiên. Nếu phiên có CV hoặc phiếu khảo sát, AI được yêu cầu diễn đạt lại cho hợp hồ sơ; kết quả không giống một câu hỏi (xin lỗi, từ chối, quá dài) thì dùng nguyên văn câu của ngân hàng.
- **Chấm theo ý, không theo một đáp án duy nhất.** Mỗi câu có 3 đến 5 ý chính và thêm 2 đến 5 *ý bổ sung hợp lệ* (cách tiếp cận khác đúng, đánh đổi, trường hợp biên, ví dụ thực tế) trong `prisma/knowledge/enrich/<chủ đề>.json`, cùng nhiều cách diễn đạt cho từng ý (đồng nghĩa, tên tiếng Anh, cách nói thông tục). Một ý bổ sung đúng được tính thay cho một ý chính chưa nêu, tối đa bằng số ý chính của câu; phản hồi liệt kê riêng "ý hợp lệ khác bạn đã nêu".
- Khi ứng viên trả lời, máy chủ đối chiếu câu trả lời với từng ý (bỏ dấu, không phân biệt hoa thường) và tự viết phản hồi "ý chính đã nêu / còn thiếu". Bước này chạy được mà không cần AI. Nếu mẫu prompt **Chấm câu trả lời theo ý** (mục đích `GRADING`) gắn với một mô hình thật, mô hình đọc câu trả lời cạnh từng ý như người phỏng vấn và chỉ ra ý nào đã được nêu bằng lời khác, kèm đoạn trích nguyên văn từ câu trả lời. Một ý chỉ được tính khi đoạn trích có thật trong câu trả lời và dùng chung ít nhất hai từ nội dung với ý đó (mô hình nhỏ hay khen quá tay nên cần bước kiểm chứng này). Nếu mô hình thấy cả câu trả lời lạc đề mà không tính ý nào, mọi lần khớp từ khóa bị bỏ. Kết quả được lưu cùng phản hồi và báo cáo cuối phiên dùng đúng kết quả đó. Mô hình lỗi hoặc gắn với bộ tích hợp thì chỉ dùng từ khóa, điểm không bị hạ. Mỗi câu trả lời thêm khoảng 10 giây khi dùng Ollama `qwen2.5:7b`; muốn tắt, gắn mẫu này sang `builtin` ở trang Prompt của quản trị. Đặt `AI_FEEDBACK_COMMENT=true` nếu dùng mô hình đủ mạnh và muốn AI thêm một đoạn nhận xét.
- Gợi ý bám vào các ý ứng viên chưa nêu. Báo cáo cuối phiên nhận kết quả đối chiếu của từng câu, và điểm do AI chấm được giữ nhất quán với số đo của máy chủ: Tính đúng đắn của mã bằng đúng tỉ lệ Test Case đạt; Hiệu năng và Chất lượng mã không vượt tỉ lệ Test Case; Giao tiếp và Tư duy không vượt tỉ lệ ý chính đã nêu cộng 0,2. Điểm bị điều chỉnh sẽ có ghi chú trong nhận xét tiêu chí. Chỉ áp dụng cho mã tiêu chí của rubric mặc định.
- Câu hỏi và bản tham chiếu dùng lúc hỏi được đóng băng trên bản ghi câu hỏi của phiên, sửa ngân hàng sau đó không đổi lịch sử.
- Phần này (UC42 trong báo cáo, mục 2.5.4) đã được đặc tả trong báo cáo Word.

Giới hạn đã đo: nhận diện ý bằng từ khóa bắt được phần lớn các ý trong chính đáp án tham chiếu (test yêu cầu từ một nửa số ý) và không nhận nhầm khi trả lời "không biết" hay lạc đề, nhưng bỏ sót các cách diễn đạt mới; một mô hình đủ mạnh sẽ chấm sát hơn. Mô hình 1,5 tỷ tham số vẫn viết nhận xét kém và đôi khi trả JSON sai khi chấm báo cáo (khi đó báo cáo ở trạng thái lỗi và có nút thử lại). Muốn thêm chủ đề: viết một tệp trong `apps/api/prisma/knowledge/` theo mẫu `types.ts` (mỗi ý chính đi kèm từ khóa), đăng ký ở `index.ts`, thêm chủ đề vào `prisma/seed.ts` rồi `pnpm db:seed`.

## Trợ lý hỏi đáp về hệ thống

Trang `/assistant` (mục "Trợ lý" trên thanh điều hướng của người dùng) trả lời câu hỏi về cách TechMock AI hoạt động: các bước của phiên, cách tính điểm, lượt dùng và hết hạn, gợi ý, ngôn ngữ, CV, bảo mật, quản trị. Nguồn tri thức là `apps/api/src/assistant/project-knowledge.ts` (mỗi mục là một quy tắc của hệ thống đang chạy, con số lấy từ mã nguồn) cộng danh mục sống lấy từ cơ sở dữ liệu (số câu hỏi và bài lập trình theo chủ đề, các gói dịch vụ). Mẫu prompt `PROJECT_ASSISTANT` (mục đích `ASSISTANT`, migration `20261130050000_assistant_purpose`) bắt AI chỉ trả lời theo tài liệu, không bịa, từ chối câu hỏi ngoài phạm vi. Khi trả lời bằng tài liệu hệ thống, trợ lý chỉ trích những câu của tài liệu khớp với câu hỏi (tối đa ba câu của cùng một mục), không đưa cả mục hay một mục khác kèm theo; các câu hỏi gần với câu hỏi ngân hàng kiến thức được đặt riêng thành nút bấm, mỗi nút cho một câu trả lời riêng.

Trang chỉ hiển thị câu hỏi mới nhất cùng câu trả lời của nó: mỗi lần bấm **Hỏi** hoặc chọn câu gợi ý, kết quả cũ được thay bằng kết quả mới nên khung kết quả không dài thêm.

Khi dùng bộ AI tích hợp (xem dưới), trợ lý tra ngân hàng câu hỏi thảo luận (đáp án, ý chính và lỗi thường gặp) và tài liệu hệ thống rồi trả về nội dung tìm được, kèm ghi chú rõ đó không phải câu trả lời do mô hình viết. Khi dùng AI ngoài, hệ thống gửi thêm các câu hỏi gần nhất trong ngân hàng làm tài liệu tham chiếu; nếu AI ngoài lỗi (chưa có khóa, hết tiền, lỗi mạng) thì tự trả về kết quả tra cứu. Khi thay đổi một quy tắc trong mã (hạn mức, trọng số, thời lượng...), sửa mục tương ứng trong `project-knowledge.ts`; tài liệu không tự đồng bộ với mã.

## Bộ AI tích hợp (không cần khóa, không cần mạng)

Cấu hình AI đang hiệu lực mặc định là nhà cung cấp `builtin` (`pnpm --filter api ai:use builtin tech-mock-engine`). Đây không phải mô hình học máy và không "học" thêm: nó là bộ quy tắc chạy ngay trong API, dùng kiến thức đã nạp sẵn (ngân hàng câu hỏi, đáp án, gợi ý và lời giải mẫu của từng bài, tài liệu hệ thống) và số liệu hệ thống tự đo. Mã nằm ở `apps/api/src/ai/builtin/`.

| Chức năng | Cách bộ tích hợp làm | Giới hạn |
| --- | --- | --- |
| Câu hỏi phỏng vấn | Lấy nguyên văn từ ngân hàng theo chủ đề và độ khó | Không diễn đạt lại theo CV |
| Phản hồi câu trả lời | Máy chủ đối chiếu từng ý chính (đã nêu / còn thiếu) | Bỏ sót cách diễn đạt lạ |
| Gợi ý | Câu thảo luận: dẫn dắt dần vào ý còn thiếu (lần 1 chỉ nêu khía cạnh, lần 3 nêu ý). Bài lập trình: thang 6 mức của chính bài đó (làm rõ đề, quan sát then chốt, tên kỹ thuật, phác thảo, độ phức tạp và biên, chi tiết cài đặt) cùng 3 đến 5 lỗi và trường hợp biên thường gặp; mô hình AI diễn đạt lại mức đang xin theo mã nháp và lần chạy thử gần nhất, không nói trước các mức sau | Chỉ cho bài trong ngân hàng |
| Báo cáo cuối phiên | Điểm từng tiêu chí tính từ tỉ lệ Test Case đạt và tỉ lệ ý chính đã nêu, trừ nhẹ khi dùng gợi ý; điểm mạnh, điểm cần cải thiện và đề xuất ôn tập liệt kê từ các ý còn thiếu | Không có nhận xét ngôn ngữ tự nhiên; chất lượng mã (độ dễ đọc) chỉ ước lượng theo tỉ lệ Test Case |
| Đề xuất tối ưu mã | Trả lời giải mẫu của đúng bài và ngôn ngữ, kèm ý tưởng giải và cảnh báo vòng lặp lồng nhau | Chỉ áp dụng khi bài đó có lời giải mẫu cho ngôn ngữ đã chọn |
| Phân tích CV | Nhận diện khoảng 50 công nghệ, mục học vấn, kinh nghiệm bằng từ khóa; gợi ý chủ đề nên hỏi | Không đánh giá chất lượng; người dùng phải kiểm tra rồi mới xác nhận |
| Phân tích phiếu khảo sát | Tóm tắt đúng các trường đã khai, chủ đề gợi ý theo trình độ và công nghệ | Không suy diễn thêm |
| Trợ lý hỏi đáp | Tra ngân hàng kiến thức và tài liệu hệ thống (tìm theo từ khóa có trọng số, phân biệt dấu thanh khi câu hỏi có dấu) | Không suy luận; câu hỏi ngoài phạm vi được trả lời là chưa tìm thấy |
| Sinh đề bài và Test Case (quản trị) | Không hỗ trợ: bản nháp ghi trạng thái lỗi | Cần AI ngoài |

Bộ test kiểm tra truy vấn bằng chính câu hỏi trong ngân hàng, câu hỏi mẫu về hệ thống (có và không dấu) và câu ngoài phạm vi. Chưa đo với cách diễn đạt do người thật viết, nên bộ tìm kiếm có thể trả sai mục với câu hỏi diễn đạt lạ. Để có nhận xét tự nhiên, diễn đạt lại câu hỏi theo CV, sinh đề bài thì dùng AI ngoài (`ai:use anthropic claude-sonnet-5-5`).

Mở rộng kiến thức: thêm câu hỏi vào `apps/api/prisma/knowledge/` (mẫu ở `types.ts`) hoặc thêm mục vào `apps/api/src/assistant/project-knowledge.ts`. Cách sinh lại dữ liệu và nạp riêng ngân hàng vào cơ sở dữ liệu đã khởi tạo được mô tả bên dưới.

## Ngân hàng bài toán

Ngân hàng mặc định có **122 bài lập trình**: 120 bài sinh theo 10 chủ đề × 3 độ khó × 4 bài, cộng hai bài mẫu Two Sum và Valid Parentheses. Bảy chủ đề mới là Đồ thị và cây, Quy hoạch động, Sắp xếp và tìm kiếm, Toán và số học, Đệ quy và quay lui, Tham lam và lịch trình, Ma trận và mô phỏng. Cả 90 tổ hợp (chủ đề lập trình, độ khó, vị trí ứng tuyển) đều có bài. Bộ đề có tổng cộng 1.085 Test Case. Mỗi bài sinh có 2–4 ví dụ và 5–7 Test Case ẩn; chương trình đọc từ stdin và in ra stdout.

- Tại `/problems`, tìm nhanh theo tên hoặc nội dung. Mở **Bộ lọc nâng cao** để kết hợp chủ đề, độ khó, vị trí và bài yêu thích. Trên điện thoại, chủ đề và độ khó nằm ngay dưới tên bài, không cần cuộn bảng sang ngang.
- Kết quả mong đợi của các bài sinh lấy từ chương trình tham chiếu. Dữ liệu nằm ở `apps/api/prisma/problems/bank.json` và `solutions.json`; để sinh lại, chạy `python export.py ../bank.json` rồi `python export_extras.py ../solutions.json ../bank.json` trong thư mục `apps/api/prisma/problems/generator/`.
- Mỗi bài có thang sáu gợi ý tăng dần, 3 đến 5 lỗi và trường hợp biên thường gặp (`bai_toan.loi_thuong_gap`), ý tưởng giải và mã mẫu Python, JavaScript. Cả 84 bài thuộc bảy chủ đề mới còn có mã mẫu Java, C++ và Go: tổng cộng **496 lời giải**. Danh sách này là ngôn ngữ của lời giải mẫu, không phải giới hạn ngôn ngữ được nộp.
- Trên cơ sở dữ liệu đã khởi tạo, chạy `pnpm --filter api exec tsx prisma/seed.ts --catalog-only` ở thư mục gốc để **chỉ bổ sung dữ liệu ngân hàng**. Lệnh dùng tài khoản quản trị đã cấu hình để gắn tác giả cho bài mới, không tạo tài khoản, không cập nhật gói, AI, prompt, rubric hay lịch sử người dùng. Bài trùng tiêu đề nhưng không xác định được đúng bản gốc sẽ được báo và bỏ qua.
- Chủ đề JavaScript và TypeScript gồm các bài mô phỏng khái niệm của ngôn ngữ (event loop, Promise, truthy/falsy, debounce, so sánh sâu JSON) nhưng vẫn là chương trình đọc stdin, nên chạy được cả bằng Python.
- Chưa có người thật làm thử để chỉnh độ khó. Nhãn Test Case ẩn phân loại theo kích thước dữ liệu (biên nhỏ, cỡ nhỏ, cỡ vừa, dữ liệu lớn), không mô tả riêng từng test.
- Làm bài ngay trên trang chi tiết bài toán (ngoài báo cáo Word, như phiếu khảo sát): chọn ngôn ngữ, viết mã, bấm "Chạy với ví dụ" hoặc "Chạy tất cả Test Case" (`POST /problems/:id/practice`). Chạy trong cùng Docker sandbox với phiên phỏng vấn; C, C++ và Java được biên dịch một lần cho cả lượt chạy (lỗi biên dịch hiện ở Ví dụ 1). TypeScript chạy bằng Node.js 24 (xóa kiểu, không có enum hay namespace) và không kiểm tra kiểu. Giới hạn thời gian tính cho chương trình, không tính phần biên dịch. Kết quả không được lưu và không tính vào lịch sử hay thống kê; mỗi người dùng chỉ chạy một lần tại một thời điểm; Test Case ẩn chỉ hiện đạt hay không đạt cùng nhãn loại test, không lộ dữ liệu; Test Case đã ngừng dùng không được chạy. Bản nháp được giữ trong trình duyệt theo từng bài và từng ngôn ngữ.
- Khi làm sai, từng Test Case được giải thích bằng lời (ví dụ: dòng nào khác nhau, in thừa hoặc thiếu dòng, sai định dạng hay chữ hoa chữ thường, lỗi biên dịch hoặc lỗi chạy, quá thời gian); với test ẩn chỉ nêu loại lỗi, không nêu dữ liệu. Ba gợi ý của bài hiện ra từng cái một. Nút "Xem lời giải mẫu" (`GET /problems/:id/solutions`) hiện hướng giải và mã mẫu; người dùng tự bấm.

## Kịch bản bảo vệ: AI sinh đề có người duyệt

1. Mở [Sinh bằng AI](http://localhost:3000/admin/ai-drafts/new) bằng tài khoản quản trị. Chọn **Đề bài mới kèm Test Case → Mảng và chuỗi → Backend Developer → Dễ**. Yêu cầu: “Đếm số chẵn trong dãy. Đọc `n` và `n` số nguyên; in số lượng số chẵn. Cho ví dụ có số âm, số 0 và trường hợp không có số chẵn.”
2. Ở môi trường demo, gắn riêng prompt `CONTENT_GENERATION` với Ollama `qwen2.5:7b` (`AI_BASE_URL=http://127.0.0.1:11434/v1`). Tham số cấu hình: `{"temperature":0,"max_tokens":1000,"response_format":{"type":"json_object"}}`. Không đổi cấu hình của các prompt phỏng vấn và chấm điểm chỉ để demo sinh đề.
3. Sau khi sinh, đối chiếu kết quả với quy tắc số chia hết cho 2. Nếu AI chỉ cho ví dụ mẫu, thêm Test Case ẩn: `n=3`, dãy `1 3 -5` → `0`; `n=1`, dãy `0` → `1`. Kiểm tra định dạng dữ liệu vào/ra và đánh dấu đã kiểm tra.
4. Bấm **Lưu đã duyệt thành bài Nháp** để minh họa bước kiểm duyệt. **Công khai** là bước riêng. Nếu chờ lâu hoặc mô hình lỗi, dùng bản nháp thật đã sinh từ buổi chạy thử; nói rõ đây là dữ liệu chuẩn bị trước.

## Triển khai và sao lưu

Hướng dẫn HTTPS qua reverse proxy, giới hạn đăng nhập/đăng ký, tiêu đề bảo mật và tác vụ kết thúc phiên quá hạn nằm ở `docs/deploy.md`; sao lưu và khôi phục PostgreSQL ở `docs/backup-restore.md` (script `infra/scripts/backup-db.sh`, `restore-db.sh`). Biến môi trường mới nằm cuối `apps/api/.env.example`.

## Kiểm tra

```bash
pnpm --filter api typecheck
pnpm test:e2e
pnpm build
```

**Nghiệm thu sau khi tích hợp Google (01/12/2026):** production build API và web thành công. Toàn bộ E2E đạt **174/174 test (27 tệp)** sau khi sửa lỗi trợ lý nhận câu ngoài phạm vi do cộng điểm trùng từ trong tiêu đề. Suite chạy trên PostgreSQL tạm đã nạp seed và dùng Docker thật. Chưa thử đăng nhập Google hay nhận email Resend thật vì môi trường chưa có thông tin xác thực. Số liệu 146 test bên dưới là của đợt đối chiếu trước.

Bộ e2e (`apps/api/test`, 21 tệp, 146 test) dùng PostgreSQL thật và Docker thật; các tệp chạy tuần tự vì chung một cơ sở dữ liệu và prompt "mới nhất". Test tự tạo và xóa dữ liệu của mình; chỉ chạy trên database phát triển. Các test cần AI dùng một máy chủ HTTP giả lập trong chính tệp test, không gọi dịch vụ thật, và dùng `test/ai-fixtures.ts` để tạm gắn prompt vào cấu hình tương thích OpenAI hoặc bộ tích hợp (cơ sở dữ liệu có thể đang dùng cấu hình khác). `builtin-engine.e2e-spec.ts` chạy cả một phiên (gợi ý, nộp mã Python, báo cáo, đề xuất tối ưu) khi không có AI nào được cấu hình, cùng các test quy tắc và chất lượng tìm kiếm. `integrity.e2e-spec.ts` kiểm tra trực tiếp các trigger và view của migration Phase 2. `knowledge.e2e-spec.ts`, `knowledge-interview.e2e-spec.ts` và `knowledge-only-topic.e2e-spec.ts` kiểm tra ngân hàng tri thức; hai file sau chạy cả phiên với AI tắt (file cuối với chủ đề không có bài lập trình). `assistant.e2e-spec.ts` kiểm tra trợ lý với AI ngoài (prompt gửi đi, dự phòng khi AI lỗi, quyền truy cập). `ai-anthropic.e2e-spec.ts` kiểm tra giao thức Claude bằng máy chủ giả. `practice.e2e-spec.ts` kiểm tra làm bài trên trang bài toán: chạy chương trình a + b thật bằng cả sáu ngôn ngữ trong Docker, lỗi biên dịch, quá thời gian, lời giải thích khi sai (không lộ dữ liệu test ẩn), gợi ý và lời giải mẫu. `audit-round.e2e-spec.ts` kiểm tra giới hạn đăng nhập (429, dùng chung giữa hai tiến trình API, một loạt yêu cầu song song không vượt giới hạn), bộ lọc thống kê và hợp đồng nộp bài kèm mã. `admin-prompts-rubrics.e2e-spec.ts` và `admin-plans.e2e-spec.ts` cũng kiểm tra các quy tắc quản trị mới (không tắt cấu hình AI đang được prompt dùng, không xóa phiên bản rubric duy nhất, xác nhận thay gói mặc định, không đổi mã gói đã cấp). `hint-guards.e2e-spec.ts` kiểm tra các luật lọc gợi ý của mô hình nhỏ (giữ đúng mức, bỏ câu khẳng định sai khi bản nháp trống, chặn gợi ý chép ý chính).

**Đã chạy ở lần đối chiếu gần nhất (01/12/2026):** typecheck API và web, lint (oxlint và eslint, 0 cảnh báo), 146/146 test e2e (21 tệp) và `pnpm build` (lần chạy trước khi thêm prompt senior; web không đổi) đều thành công. `infra/scripts/backup-db.sh` và `restore-db.sh` đã chạy thật trên PostgreSQL trong Docker: sao lưu database phát triển rồi khôi phục vào một database thử, số tài khoản, bài toán và phiên khớp nhau (database thử đã xóa); chưa thử trên máy chủ triển khai thật. Trên trình duyệt (bộ AI tích hợp, không có khóa Claude) đã đi hết luồng đăng ký, đăng nhập, chuyển hướng khi đã đăng nhập, tạo phiên, trả lời, chạy thử và nộp mã Python, nộp bài, xem báo cáo (kể cả nhãn Test Case ẩn), đề xuất tối ưu, bản ghi phiên có lịch sử chạy mã, trang thống kê có và không có dữ liệu cùng bộ lọc, chuyển hướng trang bài toán khi địa chỉ sai, chặn tệp CV quá 5 MB (và trang lỗi tiếng Việt khi một tệp quá lớn lọt qua trình duyệt), và ba quy tắc quản trị mới trên giao diện (tắt cấu hình AI bị từ chối, đổi mã gói đã cấp bị từ chối, ô xác nhận thay gói mặc định). Thử tải đầu tiên trên các điểm cuối công khai `/health`, `/public/topics`, `/public/plans` đạt khoảng 830 đến 1300 yêu cầu/giây với 50 kết nối đồng thời (p95 từ 47 đến 79 ms) và khoảng 930 yêu cầu/giây với 200 kết nối (p95 248 ms), không lỗi; các điểm cuối cần đăng nhập, chạy mã và cả phiên phỏng vấn được đo ở phần Thử tải bên dưới. Chưa kiểm thử với Claude thật (chưa có khóa API) và chưa kiểm tra mọi trình duyệt.

**Thử tải (01/12/2026, máy phát triển 20 nhân, 15,7 GB RAM; API `nest start --watch`, PostgreSQL và Docker cùng máy, bộ AI tích hợp, không có AI ngoài):**

- Điểm cuối cần đăng nhập, 1000 yêu cầu, 50 kết nối, 20 người dùng, 0 lỗi: `/auth/me` 442 yêu cầu/giây (p95 130 ms), `/problems` 313 (p95 187 ms), `/problems/topics` 703 (p95 85 ms), `/interview/sessions` 414 (p95 132 ms), `/interview/stats` 403 (p95 142 ms), `/interview/entitlement` 670 (p95 86 ms).
- Cả phiên phỏng vấn (tạo, bắt đầu, 3 câu trả lời kèm phản hồi và câu kế tiếp, một lần chạy thử Docker, nộp, chờ báo cáo) chạy song song, không phiên nào lỗi: các bước tạo, trả lời, sang câu kế đều dưới 0,35 giây ở 20 phiên. Thời gian từ lúc nộp đến khi báo cáo xong (chạy toàn bộ Test Case ẩn trong Docker rồi chấm) là điểm nghẽn, vì mỗi lần chạy mã là một container và chỉ `RUNNER_MAX_PARALLEL` container chạy cùng lúc:

| Số phiên song song | Báo cáo xong, mặc định (2 container) | Báo cáo xong, `RUNNER_MAX_PARALLEL=8` | Chạy thử Test Case mẫu p50 (2 → 8) |
|---|---|---|---|
| 1 | 3,2 s | 2,7 s | 0,7 s → 0,7 s |
| 5 | 7,5 s | 4,1 s | 1,6 s → 1,0 s |
| 10 | 15,1 s | 7,2 s | 3,1 s → 1,5 s |
| 20 | 32,1 s | 13,0 s | 6,4 s → 3,2 s |

- Chạy thử trên trang bài toán (`/problems/:id/practice`, một người dùng một lần chạy): 20 lần chạy đồng thời xong trong p50 7,3 s với 2 container và 3,3 s với 8. Mỗi người dùng chỉ chạy một lần tại một thời điểm; một yêu cầu thứ hai của cùng người dùng bị từ chối 409 (đúng thiết kế).
- Giới hạn: một container khởi động mất khoảng 0,3 đến 0,6 giây trên Docker Desktop (Windows), nên thông lượng chạy mã dừng ở khoảng 6 lần chạy mỗi giây dù thêm container. Chưa đo với AI ngoài (thời gian gọi mô hình sẽ cộng thêm), chưa đo trên máy chủ Linux triển khai thật, chưa đo kéo dài nhiều giờ hay nhiều bản API.

