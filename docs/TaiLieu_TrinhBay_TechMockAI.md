# TechMock AI: tài liệu trình bày và trả lời giảng viên

Đồ án CDIO SE447G. Website giả lập phỏng vấn lập trình có AI. Tài liệu này gồm: tóm tắt để nói, kiến trúc, các điểm kỹ thuật nên nhấn mạnh, kịch bản demo, bộ câu hỏi giảng viên hay hỏi kèm câu trả lời gợi ý, và danh sách hạn chế cần nói thẳng. Mọi con số dưới đây lấy từ mã nguồn và lần chạy thật.

## 1. Tóm tắt 1 phút

TechMock AI giúp sinh viên luyện phỏng vấn lập trình như thật. Người dùng chọn vị trí, chủ đề, độ khó và thời lượng. Mỗi phiên gồm 3 câu: 2 câu thảo luận kiến thức và 1 bài lập trình chạy trong môi trường cách ly. Hệ thống tính giờ, cho gợi ý có giới hạn, phản hồi ngay sau mỗi câu trả lời, rồi xuất báo cáo điểm theo 5 tiêu chí. Người dùng xem thống kê tiến bộ theo thời gian và mua thêm gói luyện tập. Quản trị viên quản lý người dùng, ngân hàng bài toán, prompt, rubric, gói dịch vụ và đơn hàng.

Điểm khác biệt: (1) chấm điểm dựa trên số liệu đo được (Test Case, ý chính đã nêu, số gợi ý), không để AI tự cho điểm cảm tính; (2) chấm câu thảo luận theo ý như người phỏng vấn thật, không theo một đáp án duy nhất; (3) chạy được cả khi không có AI ngoài (bộ máy tích hợp) lẫn khi gắn Ollama, Claude hoặc mô hình tương thích OpenAI mà không sửa mã.

## 2. Công nghệ và lý do chọn

| Phần | Công nghệ | Vì sao |
| --- | --- | --- |
| Web | Next.js 16, React 19 | Render phía máy chủ, định tuyến theo thư mục, `cacheComponents` để tách phần dữ liệu động |
| API | NestJS 12 (ESM, TypeScript strict) | Chia module rõ, dễ kiểm thử, tiêm phụ thuộc |
| CSDL | PostgreSQL 18 + Prisma 7 | Cần ràng buộc mạnh (CHECK, ràng buộc duy nhất từng phần, khóa hàng) cho thanh toán và phiên |
| Chạy mã | Docker (container dùng một lần) | Cách ly mã người dùng |
| AI | Bộ máy tích hợp, Ollama (qwen2.5:7b), Claude, OpenAI tương thích | Đổi nhà cung cấp bằng cấu hình, không sửa mã |
| Mã QR | thư viện `qrcode` | Tạo QR ảo cho luồng thanh toán thử |
| Kho mã | pnpm monorepo (`apps/web`, `apps/api`) | Dùng chung công cụ, một lệnh chạy cả hai |

Cấu trúc:

```
Trình duyệt ──> Next.js (3000) ──> NestJS API (3001/api/v1) ──> PostgreSQL (5433)
                                        │
                                        ├──> AI: builtin | Ollama | Claude | OpenAI-compatible
                                        ├──> Docker: chạy mã cách ly (10 ngôn ngữ)
                                        └──> Gửi email: Gmail SMTP | Resend | Mailpit (dev)
```

## 3. Chức năng chính (34 use case, 35 yêu cầu chức năng)

| Nhóm | Nội dung |
| --- | --- |
| Tài khoản | Đăng ký, xác minh email bằng mã, đăng nhập, đăng nhập và đăng ký bằng Google, quên mật khẩu bằng OTP, đổi mật khẩu, hồ sơ, đóng tài khoản |
| Phỏng vấn | Cấu hình phiên, bắt đầu (trừ một lượt), hỏi đáp, gợi ý, chạy thử mã, nộp bài hoặc hết giờ, báo cáo, đề xuất tối ưu mã |
| Cá nhân hóa | Tải CV hoặc điền phiếu khảo sát để AI hỏi sát hơn |
| Học tập | Ngân hàng bài toán (122 bài công khai), thống kê năng lực, trợ lý hỏi đáp |
| Gói và thanh toán | Gói Miễn phí, Luyện tập 30 ngày (99.000 đ), Nâng cao 90 ngày (249.000 đ); mua bằng QR ảo; lịch sử đơn; hóa đơn |
| Quản trị | Tổng quan số liệu, tài khoản, đơn mua gói, danh mục, bài toán và Test Case, sinh nội dung bằng AI (bản nháp cần duyệt), prompt, rubric, gói dịch vụ, phản hồi người dùng |

Kho kiến thức: 445 câu thảo luận, 25 chủ đề (cấu trúc dữ liệu, JavaScript, Python, Java, C#, C++, SQL, HTTP, bảo mật, thiết kế hệ thống, hệ điều hành, hành vi và kỹ năng mềm, v.v.).

## 4. Một phiên phỏng vấn diễn ra thế nào

1. Tạo phiên: chọn vị trí, chủ đề, độ khó, thời lượng. Chưa tính giờ, chưa trừ lượt. Cấu hình bị đóng băng sau khi xác nhận.
2. Bấm Bắt đầu: trong một giao dịch, phiên chuyển sang đang diễn ra, đồng hồ chạy, trừ một lượt trong gói.
3. Câu 1 và 3 (thảo luận): câu hỏi lấy từ kho kiến thức, không lặp trong cùng phiên. Ứng viên trả lời, hệ thống chấm theo ý và viết phản hồi.
4. Câu 2 (lập trình): có bài toán, 10 ngôn ngữ, chạy thử với Test Case mẫu, Test Case ẩn chỉ chạy khi nộp. Chạy thử không tính là nộp.
5. Gợi ý: tối đa theo gói (Miễn phí 3, Luyện tập 30 ngày 5, Nâng cao 90 ngày 8 mỗi phiên). Gợi ý chỉ định hướng, không đưa lời giải.
6. Nộp bài hoặc hết giờ: phiên đóng, báo cáo được tạo nền.
7. Báo cáo: tổng điểm, 5 tiêu chí, điểm mạnh, điểm cần cải thiện, đề xuất luyện tập, bảng Test Case (mẫu và ẩn). Thống kê tích lũy qua nhiều phiên.

## 5. Điểm kỹ thuật nên nhấn mạnh

### 5.1 Chấm điểm minh bạch, dựa trên bằng chứng

Rubric mặc định có 5 tiêu chí: Tính đúng đắn của mã 30%, Hiệu năng và độ phức tạp 15%, Chất lượng mã 15%, Tư duy giải quyết vấn đề 25%, Giao tiếp và trình bày 15%. Điểm được tính từ số liệu đo được: tỉ lệ Test Case đạt, tỉ lệ ý chính đã nêu, số gợi ý đã dùng. Nhờ vậy cùng một bài làm cho cùng một điểm, giải thích được từng con số, và không phụ thuộc việc AI "cảm thấy" thế nào. Rubric đã công bố là bất biến; muốn đổi phải tạo phiên bản mới, nên điểm cũ vẫn truy vết được về rubric và prompt đã dùng.

### 5.2 Chấm câu thảo luận theo ý (tính năng mới nhất)

Vấn đề cũ: mỗi câu chỉ có 3 đến 5 ý chính với vài từ khóa, nên câu trả lời đúng nhưng diễn đạt khác bị chấm thiếu, còn câu lạc đề chứa vài thuật ngữ chung lại bị tính ý.

Giải pháp, hai lớp:

- **Dữ liệu nhiều ý hơn.** Mỗi câu trong 445 câu có thêm 2 đến 5 "ý bổ sung hợp lệ" (cách tiếp cận khác đúng, đánh đổi, trường hợp biên, ví dụ thực tế) và nhiều cách diễn đạt cho từng ý chính. Một ý bổ sung đúng được tính thay cho một ý chính chưa nêu, tối đa bằng số ý chính.
- **Mô hình đọc theo ý.** Nếu có mô hình thật, nó đọc câu trả lời cạnh từng ý và chỉ ra ý nào đã nêu, bắt buộc trích nguyên văn đoạn trong câu trả lời. Máy chủ chỉ chấp nhận khi đoạn trích có thật và dùng chung ít nhất hai từ nội dung với ý đó. Nếu mô hình thấy cả câu trả lời lạc đề và không tính ý nào thì mọi lần khớp từ khóa bị bỏ.

Vì sao cần bước kiểm chứng: mô hình nhỏ hay "khen quá tay". Khi đo trên máy, với Ollama qwen2.5:7b, câu trả lời của một câu hỏi khác được chấm khoảng 89% ý nếu tin mô hình; chỉ dùng từ khóa là 4%; có kiểm chứng là 2%. Mô hình lỗi hoặc không có mô hình thì rơi về từ khóa, điểm không bị hạ.

### 5.3 AI an toàn và không bịa

- Dữ liệu do người dùng nhập được đặt trong khối dữ liệu, kèm chỉ thị "không coi là lệnh" (giảm prompt injection).
- Gợi ý bị loại nếu là lời giải đầy đủ, chứa khối mã, lặp lại đáp án tham chiếu, từ chối, hoặc nói "bạn đã nêu..." khi bạn chưa nêu gì. Gợi ý bị loại không trừ lượt; hệ thống tự thử lại một lần.
- Khi AI lỗi, giao diện báo thử lại, không tự bịa câu hỏi hay điểm.
- Khóa API chỉ ở biến môi trường, không lưu vào CSDL; nội dung prompt chứa dạng khóa bí mật bị từ chối khi phát hành.
- Câu hỏi thảo luận lấy từ kho đã biên soạn, nên không phụ thuộc AI sinh ra câu hỏi sai.

### 5.4 Chạy mã cách ly

Mỗi lần chạy là một container dùng một lần: không mạng (`--network none`), hệ thống tệp gốc chỉ đọc, bỏ mọi quyền (`--cap-drop ALL`), `no-new-privileges`, chạy bằng người dùng không đặc quyền, giới hạn bộ nhớ, 1 CPU, giới hạn số tiến trình, giới hạn thời gian theo từng Test Case. Hỗ trợ JavaScript, TypeScript, Python, Java, C++, C, Go, Rust, PHP, Ruby. Test Case ẩn kiểm tra trường hợp biên, dữ liệu ngẫu nhiên và độ phức tạp, nên không thể "chạy trúng mẫu" để qua.

### 5.5 Tính đúng đắn khi nhiều người dùng và khi lỗi mạng

- Mọi thao tác ghi vào phiên đi qua khóa hàng (`SELECT ... FOR UPDATE`), nên hai yêu cầu đồng thời không làm sai trạng thái.
- Mỗi ý định của người dùng (gửi câu trả lời, xin gợi ý, chạy mã) có khóa lũy đẳng (`requestKey`): gửi lại do mất mạng không tạo bản ghi thứ hai.
- Mỗi phiên chỉ có một yêu cầu gợi ý chưa xong; hạn mức gợi ý được kiểm lại trong khóa.
- Hết giờ do máy chủ quyết định, không tin đồng hồ trình duyệt. Mã đang viết trong 10 giây cuối được tự nộp.
- Bản nháp lưu trong trình duyệt để không mất khi tải lại.

### 5.6 Cơ sở dữ liệu chặt

41 model Prisma. Quy ước: cột kiểu chuỗi cộng ràng buộc CHECK thay vì enum. Có chỉ mục duy nhất từng phần (ví dụ mỗi người chỉ có một đơn đang chờ thanh toán), trigger bảo vệ tính toàn vẹn, snapshot khi cần: giá tại thời điểm mua, đề bài tại thời điểm hỏi, tài liệu tham chiếu tại thời điểm hỏi. Nhờ snapshot, sửa dữ liệu sau này không làm đổi kết quả cũ.

### 5.7 Bảo mật

- Mật khẩu băm bằng argon2id; có giới hạn số lần thử (rate limit) cho đăng nhập, đăng ký, OTP.
- Phân quyền USER và ADMIN. Quản trị viên không xem được hay đặt lại mật khẩu của người dùng.
- Quên mật khẩu bằng mã OTP gửi email, có hạn dùng và giới hạn đoán.
- Đăng nhập Google chỉ chấp nhận tài khoản đã đăng ký; tạo tài khoản mới chỉ qua nút "Đăng ký bằng Google" ở trang đăng ký. Email đã gắn với tài khoản Google khác bị từ chối.
- Đóng tài khoản: dữ liệu lịch sử được giữ, tài khoản không đăng nhập được.

### 5.7b Thanh toán QR ảo (UC33, UC34)

Đây là **mô phỏng**, không có tiền thật và không nối cổng thanh toán. Luồng: chọn gói, tạo đơn (giữ đơn 30 phút, giá chụp lại), tạo mã QR (hiệu lực 10 phút), mở "ứng dụng ngân hàng ảo" bằng QR hoặc nút, xác nhận hoặc từ chối, hệ thống kích hoạt gói và cấp hóa đơn. Mỗi người một đơn chờ tại một thời điểm; xử lý thanh toán lũy đẳng (bấm hai lần không cấp hai gói); gói còn đang dùng thì không mua lại được, hết hạn hoặc hết lượt thì mua tiếp được. Quản trị viên xem danh sách đơn, không sửa hay hoàn tiền.

## 6. Kiểm thử

- 34 tệp kiểm thử end-to-end, 220 test, chạy trên CSDL thật (PostgreSQL), không giả lập CSDL. Bao gồm xác thực, phiên, đồng thời, gợi ý, chạy mã, báo cáo, thanh toán, quản trị, kho kiến thức, chấm theo ý.
- Kiểm tra kiểu nghiêm ngặt (TypeScript strict), lint giao diện, build đầy đủ.
- Có một test về hai quyết định quản trị đồng thời trên phản hồi từng thất bại một lần khi cả bộ chạy nặng, nhưng chạy riêng thì đạt. Nói thẳng nếu bị hỏi.

## 7. Hạn chế và hướng phát triển (nên chủ động nói)

1. **Thanh toán là mô phỏng.** Chưa nối cổng thật; chưa có hoàn tiền.
2. **Chấm câu thảo luận vẫn dựa nhiều vào từ khóa khi dùng mô hình nhỏ.** Với qwen2.5:7b, ý diễn đạt khác hẳn khó được tính. Mô hình mạnh (Claude) sẽ tốt hơn nhưng chưa thử. Mỗi câu trả lời tốn thêm khoảng 10 đến 13 giây khi dùng mô hình chấm; có thể tắt bằng cách gắn mẫu prompt chấm sang bộ tích hợp.
3. **Dữ liệu ý bổ sung do AI hỗ trợ soạn.** Cần giảng viên hoặc nhóm rà soát nội dung.
4. **Chưa triển khai thật.** Chưa có HTTPS, tên miền, kiểm thử tải. Có tài liệu triển khai nhưng chưa chạy thử trên máy chủ thật.
5. **Một tiến trình API.** Cờ "đang có yêu cầu gợi ý" nằm trong bộ nhớ nên cần chuyển sang khóa chung (ví dụ Redis hoặc khóa CSDL) khi chạy nhiều bản API.
6. **Đăng nhập Google đang ở chế độ Testing.** Chỉ tài khoản trong danh sách thử đăng nhập được; muốn công khai phải đưa ứng dụng lên Production.
7. **Email ra Internet.** Gmail SMTP đã thử; Resend chưa thử thật.
8. **Chấm mã chưa phân tích chất lượng mã bằng công cụ tĩnh.** Chất lượng mã hiện suy ra từ số liệu và nhận xét, chưa chạy linter.
9. **Phát triển thêm:** xếp hạng, phỏng vấn bằng giọng nói, thêm kho kiến thức, giao diện điện thoại, hoàn tiền thật khi nối cổng.

## 8. Bộ câu hỏi giảng viên hay hỏi và câu trả lời gợi ý

**Đề tài giải quyết vấn đề gì? Khác LeetCode, HackerRank ở đâu?**
Những nền tảng đó chỉ có bài lập trình. Phỏng vấn thật còn có câu hỏi kiến thức, giao tiếp, áp lực thời gian và phản hồi. TechMock AI mô phỏng cả ba: thảo luận, lập trình, tính giờ; có gợi ý có giới hạn như người phỏng vấn gợi mở; có báo cáo điểm theo rubric, thống kê tiến bộ và cá nhân hóa theo CV.

**AI dùng ở đâu? Có phụ thuộc AI bên ngoài không?**
AI dùng cho gợi ý, chấm theo ý, phân tích CV, sinh nội dung bản nháp cho quản trị, trợ lý. Mỗi mục đích có mẫu prompt gắn với một cấu hình AI riêng, đổi được trong trang quản trị hoặc bằng lệnh `ai:use`. Có bộ máy tích hợp chạy không cần mô hình, nên hệ thống không chết khi AI ngoài sập. Câu hỏi thảo luận và điểm số không phụ thuộc AI sinh ra.

**Sao không để AI chấm điểm luôn cho nhanh?**
Điểm do AI cho thường không ổn định giữa các lần chạy, khó giải thích, dễ bị câu trả lời "dẫn dắt" và tốn phí. Ta tính điểm từ số liệu đo được (Test Case, ý đã nêu, gợi ý đã dùng) nên lặp lại được và giải thích được. AI chỉ giúp những việc cần hiểu ngôn ngữ, như nhận ra một ý được diễn đạt khác.

**Làm sao biết AI không bịa hoặc khen sai?**
Ba lớp: (1) câu hỏi lấy từ kho đã biên soạn; (2) mô hình chấm ý phải trích nguyên văn đoạn trong câu trả lời, máy chủ kiểm đoạn đó có thật và liên quan đến ý, nếu không thì bỏ; (3) điểm cuối tính từ số liệu đo được. Có số đo: với mô hình nhỏ, nếu tin mô hình thẳng thì câu lạc đề được ~89% ý, sau khi thêm kiểm chứng còn ~2%.

**Người dùng có thể "lừa" hệ thống không (prompt injection)?**
Nội dung người dùng đặt trong khối dữ liệu kèm chỉ thị không coi là lệnh, và điểm số không phải do mô hình tự cho. Ngay cả khi mô hình bị dẫn dắt, nó chỉ tác động vào việc tính ý và bị chặn bởi bước kiểm chứng trích dẫn.

**Gợi ý có làm lộ đáp án không?**
Có bộ lọc: gợi ý bị loại nếu là lời giải, có khối mã, nhắc lại nhiều ý của đáp án tham chiếu, hoặc nói sai rằng bạn đã nêu điều gì đó. Gợi ý bị loại không trừ lượt và hệ thống thử lại một lần. Gợi ý tăng dần theo cấp.

**Chạy mã của người dùng có nguy hiểm không?**
Mỗi lần chạy là container dùng một lần, không mạng, hệ thống tệp chỉ đọc, bỏ mọi quyền, người dùng không đặc quyền, giới hạn bộ nhớ, CPU, số tiến trình, thời gian. Vòng lặp vô hạn hoặc ăn bộ nhớ bị dừng theo giới hạn.

**Hai người cùng bấm một nút, hoặc mạng chập chờn thì sao?**
Thao tác ghi vào phiên đi qua khóa hàng trong CSDL nên tuần tự hóa. Mỗi ý định có khóa lũy đẳng nên gửi lại không tạo bản ghi thứ hai. Thanh toán cũng lũy đẳng: bấm xác nhận hai lần chỉ cấp một gói.

**Hết giờ được xác định thế nào? Sinh viên chỉnh đồng hồ máy có gian lận được không?**
Máy chủ giữ thời điểm hết hạn và quyết định; trình duyệt chỉ hiển thị. Chỉnh giờ máy không có tác dụng.

**Vì sao dùng PostgreSQL, và vì sao CHECK thay cho enum?**
Dữ liệu có quan hệ chặt (phiên, câu hỏi, câu trả lời, gói, đơn hàng) và cần giao dịch, khóa hàng, chỉ mục duy nhất từng phần. CHECK dễ đổi bằng migration hơn enum của cơ sở dữ liệu, phù hợp khi thêm giá trị mới (ví dụ mục đích prompt GRADING vừa được thêm).

**Dữ liệu nhạy cảm được bảo vệ thế nào?**
Mật khẩu băm argon2id; khóa AI chỉ ở biến môi trường; có giới hạn số lần thử; quản trị viên không xem hay đặt lại mật khẩu người dùng; tệp bí mật không đưa lên kho mã. Người dùng có chức năng xóa CV đã tải lên; CV chỉ dùng để cá nhân hóa câu hỏi.

**Thanh toán có thật không?**
Không. Đây là mô phỏng QR ảo, có ghi rõ trên giao diện và trong báo cáo. Luồng nghiệp vụ (đơn, giữ đơn, mã QR có hạn, lũy đẳng, hóa đơn, quyền lợi) là thật; chỉ bước chuyển tiền là giả lập. Nối cổng thật cần thêm xác thực chữ ký webhook và hoàn tiền.

**Hệ thống chịu tải được bao nhiêu người?**
Chưa đo tải thật. Điểm nghẽn hiện biết: chạy mã (mỗi lần một container) và mô hình AI cục bộ xử lý lần lượt (khi 4 người xin gợi ý cùng lúc, Ollama chạy tuần tự). Hướng mở rộng: hàng đợi chạy mã, nhiều worker, dùng AI đám mây, chuyển cờ trạng thái trong bộ nhớ sang kho dùng chung.

**Nhóm đã kiểm thử thế nào? Có test tự động không?**
220 test end-to-end trên PostgreSQL thật, 34 tệp, cộng kiểm tra kiểu nghiêm ngặt và build. Có kiểm thử đồng thời, lũy đẳng, hết giờ, thanh toán, phân quyền.

**Đã dùng AI để làm đồ án chưa? Phần nào?**
Có, và nhóm ghi lại trong nhật ký dùng AI ở báo cáo. AI hỗ trợ viết mã, soạn dữ liệu kho kiến thức (đặc biệt phần ý bổ sung) và tài liệu. Nhóm chịu trách nhiệm rà soát; điểm số, thanh toán và phân quyền do mã xác định, có kiểm thử. Nếu bị hỏi sâu, nên nói được từng module: luồng phiên, chấm điểm, sandbox, thanh toán.

**Nếu Ollama hoặc AI ngoài sập thì sao?**
Câu hỏi thảo luận và điểm số vẫn chạy vì không phụ thuộc AI. Chấm ý quay về từ khóa, điểm không bị hạ. Gợi ý báo "thử lại sau ít giây" và không trừ lượt. Hệ thống tự nạp trước mô hình khi phiên bắt đầu để tránh độ trễ lần đầu.

**Kho kiến thức do ai viết? Có đúng không?**
445 câu cho 25 chủ đề, có ý chính, đáp án tham chiếu và lỗi thường gặp; phần ý bổ sung và cách diễn đạt được soạn có sự hỗ trợ của AI và có kiểm tra tự động (định dạng, từ khóa quá ngắn hoặc mơ hồ, câu trùng). Thừa nhận cần rà soát chuyên môn thêm.

**Điều gì là đóng góp chính của nhóm?**
(1) Quy trình phỏng vấn trọn vẹn và đúng khi đồng thời; (2) cách chấm dựa trên bằng chứng kết hợp mô hình có kiểm chứng; (3) chạy mã cách ly đa ngôn ngữ; (4) thiết kế dữ liệu có snapshot và ràng buộc để kết quả cũ không bị đổi; (5) khả năng đổi AI không sửa mã.

**Nếu làm tiếp thì làm gì?**
Nối cổng thanh toán thật, triển khai HTTPS có giám sát, kiểm thử tải, hàng đợi chạy mã, kiểm chứng chấm ý với mô hình mạnh hơn và với dữ liệu người thật, thêm phỏng vấn giọng nói và giao diện điện thoại.

## 9. Kịch bản demo 8 đến 10 phút

Chuẩn bị trước: bật Docker Desktop, `pnpm db:up`, `pnpm dev`. Chạy một lần `ollama run qwen2.5:7b` để mô hình đã nạp (lần đầu mất khoảng 13 giây). Tắt các container không liên quan để đỡ tranh bộ nhớ. Đăng nhập sẵn một tài khoản có gói và mở sẵn trang admin ở tab khác.

1. Trang chủ khi chưa đăng nhập: bảng giá, bấm "Mua gói" chuyển sang đăng nhập (30 giây).
2. Đăng nhập, mở Phỏng vấn, tạo phiên 10 phút, bấm Bắt đầu (1 phút).
3. Câu thảo luận: trả lời đúng một phần, xin gợi ý, gửi; chỉ vào phản hồi "ý chính đã nêu / còn thiếu / ý hợp lệ khác" (2 phút).
4. Thử trả lời lạc đề ở một phiên khác để cho thấy "chưa đi đúng trọng tâm" (30 giây, nếu còn thời gian).
5. Câu lập trình: viết mã, "Chạy thử với Test Case mẫu", nộp (2 phút).
6. Nộp bài: mở báo cáo, chỉ rubric 5 tiêu chí, bảng Test Case ẩn (1 phút).
7. Thống kê: biểu đồ, danh sách phiên (30 giây).
8. Mua gói: Gói dịch vụ, tạo QR, mở ứng dụng ngân hàng ảo, xác nhận, quay về xem gói trong Hồ sơ (1,5 phút).
9. Admin: Tổng quan, Đơn mua gói, Prompt (chỉ ra mẫu "Chấm câu trả lời theo ý") (1 phút).

Nếu mô hình AI chậm trong lúc demo: nói rõ "đây là mô hình chạy cục bộ trên máy sinh viên", đồng thời nhắc hệ thống không hạ điểm và có thể gắn mô hình mạnh hơn bằng một lệnh.

## 10. Bảng số liệu cần nhớ

| Mục | Giá trị |
| --- | --- |
| Use case / yêu cầu chức năng | 34 / 35 |
| Model Prisma | 41 |
| Câu hỏi kiến thức / chủ đề | 445 / 25 |
| Bài lập trình công khai | 122 |
| Ngôn ngữ chạy mã | 10 |
| Câu mỗi phiên | 3 (2 thảo luận, 1 lập trình) |
| Gợi ý mỗi phiên | Miễn phí 3, Luyện tập 30 ngày 5, Nâng cao 90 ngày 8 |
| Gói Miễn phí | 5 lượt phỏng vấn, không hết hạn |
| Gói Luyện tập 30 ngày | 99.000 đ, 30 lượt, 30 ngày |
| Gói Nâng cao 90 ngày | 249.000 đ, 100 lượt, 90 ngày |
| Giữ đơn / hiệu lực QR | 30 phút / 10 phút |
| Trọng số rubric | 30 / 15 / 15 / 25 / 15 |
| Kiểm thử | 34 tệp, 220 test end-to-end |
| Chấm lạc đề (Ollama 7B) | chỉ từ khóa 0,04; mô hình không kiểm chứng 0,89; có kiểm chứng 0,02 |
| Độ trễ chấm ý (Ollama 7B) | khoảng 10 đến 13 giây mỗi câu trả lời |
| Chờ tối đa của gợi ý | 40 giây |

## 11. Chạy dự án

Xem phần "Chuẩn bị môi trường" trong `README.md`. Tóm tắt: cài Node 24 và pnpm 12, bật Docker Desktop, sao chép ba tệp `.env` mẫu, `pnpm install`, `pnpm db:up`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm dev`. Web ở cổng 3000, API ở cổng 3001, email thử xem ở Mailpit cổng 8025.
