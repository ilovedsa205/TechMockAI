import { normalize } from '../interview/knowledge-reference.js';

/**
 * What the TechMock AI assistant knows about the product. Every fact here is a rule of the running system
 * (limits come from the code, not from the Word report); change the code and this file together.
 * Each section carries match terms so the assistant can still answer from the documents when the AI is unavailable.
 */
export interface ProjectSection {
  title: string;
  /** Terms (any one) that make this section relevant to a question; matched like the knowledge bank, without diacritics. */
  terms: string[];
  body: string;
}

export const PROJECT_SECTIONS: ProjectSection[] = [
  {
    title: 'TechMock AI là gì',
    terms: ['techmock', 'giới thiệu', 'mục đích', 'đồ án', 'cdio', 'website này'],
    body: 'TechMock AI là website giả lập phỏng vấn lập trình có AI (đồ án CDIO SE447 G). Người dùng chọn vị trí ứng tuyển, chủ đề và độ khó, rồi làm một phiên phỏng vấn gồm câu hỏi thảo luận và một bài lập trình. Sau phiên có báo cáo điểm theo rubric, đề xuất tối ưu mã, lịch sử và thống kê. Ngoài ra có ngân hàng bài toán để tự luyện và khu vực quản trị cho quản trị viên.',
  },
  {
    title: 'Một phiên phỏng vấn diễn ra thế nào',
    terms: ['phiên', 'phỏng vấn', 'bắt đầu', 'mấy câu', 'bao nhiêu câu', 'quy trình', 'luồng', 'các bước'],
    body: 'Mỗi phiên có đúng 3 câu theo thứ tự: câu thảo luận, câu lập trình, câu thảo luận. Tạo phiên ở trạng thái Sẵn sàng, chưa tốn lượt và chưa tính giờ. Bấm Bắt đầu thì phiên Đang diễn ra, trừ một lượt phỏng vấn và bắt đầu đếm thời lượng đã chọn (10 đến 120 phút). Câu thảo luận được AI phản hồi ngay sau khi trả lời; câu lập trình chấm khi kết thúc phiên. Nộp bài hoặc hết giờ thì phiên Hoàn thành và hệ thống tạo báo cáo. Tiếp tục một phiên đang diễn ra không tốn thêm lượt.',
  },
  {
    title: 'Câu hỏi thảo luận lấy từ đâu',
    terms: ['câu hỏi', 'ngân hàng câu hỏi', 'tri thức', 'đáp án', 'ý chính', 'phản hồi', 'ai hỏi', 'lặp'],
    body: 'Ngân hàng mặc định có 445 câu thảo luận thuộc 25 chủ đề. Câu hỏi được chọn theo chủ đề và độ khó, không lặp trong một phiên. Mỗi câu có các ý chính cần nêu, đáp án tham chiếu và lỗi thường gặp. Máy chủ tự đối chiếu câu trả lời với từng ý chính và viết phản hồi gồm ý đã nêu và ý còn thiếu; bước này không phụ thuộc AI. Nếu phiên dùng CV hoặc phiếu khảo sát, AI có thể diễn đạt lại câu hỏi cho hợp hồ sơ. Nếu chủ đề không có bài lập trình, cả ba câu đều là câu thảo luận.',
  },
  {
    title: 'Chủ đề và vị trí hiện có',
    terms: ['chủ đề', 'vị trí', 'topic', 'sql', 'git', 'http', 'javascript', 'typescript', 'mảng', 'cấu trúc dữ liệu', 'cơ sở dữ liệu', 'backend', 'frontend', 'fullstack'],
    body: 'Vị trí ứng tuyển: Backend Developer, Frontend Developer, Fullstack Developer. Các chủ đề có cả câu thảo luận lẫn bài lập trình: Mảng và chuỗi, Cấu trúc dữ liệu, JavaScript và TypeScript, Đồ thị và cây, Quy hoạch động, Sắp xếp và tìm kiếm, Toán và số học, Đệ quy và quay lui, Tham lam và lịch trình, Ma trận và mô phỏng. Mười lăm chủ đề chỉ thảo luận, không có bài lập trình: Cơ sở dữ liệu và SQL, Mạng và Web (HTTP, REST), Git và quy trình phát triển, Backend và thiết kế API, Frontend (HTML, CSS, React), OOP và design pattern, Kiểm thử, Docker và DevOps, Bảo mật ứng dụng, Thiết kế hệ thống, Hệ điều hành và mạng máy tính, Phỏng vấn hành vi và kỹ năng mềm, Python, Java, C# và .NET, C++. Ba độ khó: Dễ, Trung bình, Khó. Danh sách và số lượng thực tế xem ở phần Danh mục hiện tại.',
  },
  {
    title: 'Gói dịch vụ, lượt phỏng vấn và hết hạn',
    terms: ['gói', 'lượt', 'miễn phí', 'hết hạn', 'hết lượt', 'gia hạn', 'đăng ký lại', 'thanh toán', 'mua gói', 'mã qr', 'giá', 'kỳ quyền', 'quyền sử dụng'],
    body: 'Đăng ký tài khoản được cấp quyền sử dụng từ gói mặc định (gói Miễn phí: 5 lượt phỏng vấn và 3 lượt gợi ý). Mỗi lần Bắt đầu một phiên trừ một lượt. Khi hết lượt hoặc hết hạn, chỉ chặn phiên mới; dữ liệu, lịch sử và báo cáo cũ vẫn còn, không cần đăng ký lại tài khoản. Để dùng thêm, người dùng mua gói ở trang Gói dịch vụ: chọn gói, quét mã QR để thanh toán rồi dùng ngay; gói mới được dùng trước phần còn lại của gói cũ. Mã QR hiện là mã ảo để thử nghiệm, không chuyển tiền thật. Quản trị viên vẫn có thể cấp hoặc gia hạn quyền ở trang Quản lý tài khoản, việc này bị từ chối nếu người dùng còn một kỳ dùng được.',
  },
  {
    title: 'Gợi ý trong phiên',
    terms: ['gợi ý', 'hint', 'bí', 'bế tắc', 'giúp đỡ'],
    body: 'Mỗi phiên được xin gợi ý tối đa theo hạn mức của gói, đã chụp lại lúc tạo phiên (gói Miễn phí: 3 lượt, mỗi lần xin tính một lượt). Gợi ý bám vào các ý ứng viên chưa nêu, tăng dần mức chi tiết, không đưa đáp án. Số gợi ý đã dùng được ghi vào báo cáo. Nếu AI lỗi thì gợi ý không bị tính. Mỗi phiên chỉ xử lý một yêu cầu gợi ý tại một thời điểm.',
  },
  {
    title: 'Chấm điểm và báo cáo',
    terms: ['điểm', 'chấm', 'rubric', 'tiêu chí', 'báo cáo', 'radar', 'trọng số', 'thang', 'đánh giá'],
    body: 'Điểm tính theo rubric đã công bố, thang 100, gồm 5 tiêu chí: Tính đúng đắn của mã (30%), Tư duy giải quyết vấn đề (25%), Hiệu năng và độ phức tạp (15%), Chất lượng mã (15%), Giao tiếp và trình bày (15%). Tính đúng đắn bằng đúng tỉ lệ Test Case đạt; Hiệu năng và Chất lượng mã không vượt tỉ lệ Test Case; Giao tiếp và Tư duy không vượt tỉ lệ ý chính đã nêu cộng 0,2. Điểm bị điều chỉnh có ghi chú. Test Case ẩn chỉ hiện số đạt hay không đạt, không lộ nội dung. Điểm do AI nhận xét chỉ mang tính tham khảo.',
  },
  {
    title: 'Chạy mã và ngôn ngữ hỗ trợ',
    terms: ['chạy mã', 'ngôn ngữ', 'python', 'java', 'c++', 'sandbox', 'docker', 'test case', 'chạy thử', 'time limit', 'quá thời gian', 'bộ nhớ', 'stdin', 'stdout'],
    body: 'Hỗ trợ mười ngôn ngữ: JavaScript, TypeScript, Python, Java, C++, C, Go, Rust, PHP và Ruby. Chương trình đọc dữ liệu từ stdin và in kết quả ra stdout. Mã chạy trong container Docker tạm, không có mạng, hệ tệp chỉ đọc, giới hạn bộ nhớ, CPU, số tiến trình và thời gian; mỗi Test Case có giới hạn 2 giây, quá hạn là TIMEOUT. Trong phiên chỉ được chạy thử với Test Case mẫu (tối đa 40 lần mỗi phiên); khi nộp bài mới chạy toàn bộ Test Case kể cả ẩn.',
  },
  {
    title: 'Ngân hàng bài toán và luyện tập',
    terms: ['bài toán', 'ngân hàng', 'luyện tập', 'làm bài', 'lời giải', 'gợi ý bài', 'yêu thích', 'two sum'],
    body: 'Ngân hàng mặc định có 122 bài lập trình thuộc 10 chủ đề và 3 độ khó; số lượng thực tế xem ở phần Danh mục hiện tại. Có thể lọc theo từ khóa, chủ đề, vị trí, độ khó và yêu thích. Mở một bài để đọc đề, chọn ngôn ngữ, viết và chạy mã (chạy mẫu hoặc chạy tất cả Test Case). Khi sai, hệ thống chỉ ra loại lỗi và Test Case chưa đạt; Test Case ẩn chỉ cho biết nhãn dạng trường hợp. Mỗi bài có 3 gợi ý mở dần, hướng giải và mã mẫu Python, JavaScript; 84 bài còn có Java, C++ và Go. Luyện tập không được lưu vào lịch sử hay thống kê.',
  },
  {
    title: 'CV và phiếu khảo sát',
    terms: ['cv', 'sơ yếu', 'hồ sơ', 'khảo sát', 'phiếu', 'pdf', 'docx', 'tải lên', 'cá nhân hóa'],
    body: 'Có thể tải CV dạng PDF hoặc DOCX (tối đa 5 MB, phải đồng ý trước). Hệ thống kiểm tra theo chữ ký tệp, lưu riêng tư, trích văn bản, AI cấu trúc hóa, người dùng sửa và xác nhận rồi mới dùng cho phiên. Phiếu khảo sát (trang Khảo sát) là lựa chọn thay cho CV khi chưa có CV. Một phiên chỉ dùng một trong hai nguồn cá nhân hóa, không dùng cả hai. Người dùng xóa được CV của mình.',
  },
  {
    title: 'Tài khoản và bảo mật',
    terms: ['đăng ký', 'đăng nhập', 'mật khẩu', 'tài khoản', 'bảo mật', 'phiên đăng nhập', 'quên mật khẩu', 'khóa tài khoản', 'đăng xuất'],
    body: 'Đăng ký bằng email và mật khẩu hoặc tài khoản Google; mật khẩu băm Argon2id. Đăng ký bằng email phải xác minh: hệ thống gửi mã 6 số (hiệu lực 30 phút) tới email, nhập mã ở trang "Xác minh email" thì tài khoản mới đăng nhập được; chưa xác minh mà đăng nhập thì được chuyển tới trang xác minh kèm mã mới, và có thể bấm "Gửi lại mã" (mã cũ hết hiệu lực). Đăng ký lại bằng email chưa xác minh sẽ thay thế đăng ký cũ. Mã đăng nhập là token ngẫu nhiên chỉ lưu dạng băm SHA-256 ở cơ sở dữ liệu, mặc định hết hạn sau 7 ngày (hết hạn thì chỉ cần đăng nhập lại). Quản trị viên khóa tài khoản thì mọi phiên đăng nhập của tài khoản đó bị thu hồi. Quản trị viên không xem hay đặt lại mật khẩu của người dùng. Người dùng có thể tự đổi mật khẩu và sửa thông tin cá nhân ở trang Hồ sơ, hoặc đóng tài khoản ở mục "Đóng tài khoản" cuối trang Hồ sơ (nhập mật khẩu và tick xác nhận): tài khoản bị đóng vĩnh viễn, họ tên, số điện thoại, kỹ năng, email và tệp CV bị xóa hoặc ẩn danh, lịch sử phỏng vấn được giữ nhưng không còn gắn với người dùng, và có thể đăng ký lại bằng email cũ như tài khoản mới. Quên mật khẩu: bấm "Quên mật khẩu?" ở trang đăng nhập rồi chọn một trong hai cách. Cách 1, "Xác nhận qua Google": chọn tài khoản Google có email trùng email đã đăng ký thì được đặt mật khẩu mới ngay, không cần chờ email. Cách 2: nhập email để nhận mã xác nhận (OTP) gồm 6 số qua email, có hiệu lực 10 phút, rồi nhập mã cùng mật khẩu mới. Hệ thống kiểm tra email đã đăng ký chưa trước khi gửi mã: email chưa đăng ký thì báo "chưa đăng ký" và không gửi mã, tài khoản bị khóa thì báo bị khóa, tài khoản chỉ đăng nhập bằng Google thì hướng dẫn dùng "Xác nhận qua Google". Mã chỉ dùng được một lần và chỉ được thử sai tối đa 5 lần mỗi 15 phút cho mỗi email. Đổi xong thì mọi phiên đăng nhập cũ bị đăng xuất. Cách 1 chỉ hiện khi hệ thống đã cấu hình Google; cách 2 cần dịch vụ gửi email (Gmail SMTP hoặc Resend) đã cấu hình.',
  },
  {
    title: 'Khi AI lỗi, hết tiền hoặc chưa cấu hình',
    terms: ['ai lỗi', 'không có ai', 'hết tiền', 'api key', 'claude', 'anthropic', 'openai', 'ollama', 'chưa cấu hình', 'thử lại', 'lỗi ai', 'mô hình'],
    body: 'Hệ thống không bịa câu hỏi hay điểm khi AI không dùng được: giao diện báo lỗi và cho thử lại, báo cáo ở trạng thái lỗi kèm nút Thử tạo lại báo cáo, gợi ý không bị trừ. Phần không cần AI (câu hỏi từ ngân hàng, phản hồi ý chính, chạy mã, luyện bài, lịch sử, quản trị) vẫn chạy. AI do cấu hình AI đang hiệu lực quy định (mặc định Claude của Anthropic), khóa API đặt ở máy chủ, không lưu trong cơ sở dữ liệu.',
  },
  {
    title: 'Lịch sử, thống kê và phản hồi',
    terms: ['lịch sử', 'thống kê', 'xem lại', 'tiến bộ', 'phản hồi hệ thống', 'góp ý', 'báo lỗi', 'đóng góp'],
    body: 'Lịch sử liệt kê phiên theo trạng thái và ngày; mở một phiên để xem lại hội thoại và báo cáo. Thống kê tổng hợp điểm và tiến bộ qua các phiên. Trang Phản hồi cho người dùng gửi góp ý hoặc báo lỗi về hệ thống hay một câu hỏi cụ thể; quản trị viên xử lý và tránh gửi trùng bằng mã yêu cầu.',
  },
  {
    title: 'Khu vực quản trị',
    terms: ['quản trị', 'admin', 'prompt', 'rubric', 'duyệt', 'bản nháp', 'dashboard', 'người dùng', 'cấu hình ai'],
    body: 'Quản trị viên quản lý: người dùng (khóa, cấp quyền), gói dịch vụ, chủ đề và vị trí, ngân hàng bài toán và Test Case (đã có kết quả chạy thì chỉ Ngừng dùng, bài công khai luôn còn ít nhất một Test Case mẫu), prompt và cấu hình AI, rubric, phản hồi và dashboard. Prompt, cấu hình AI và rubric đã công bố là bất biến: sửa nghĩa là tạo phiên bản mới. Bản nháp do AI sinh (đề bài hoặc Test Case) phải được quản trị viên duyệt mới vào ngân hàng.',
  },
];

/** Sections ranked by how many of their terms occur in the question as whole words; empty when nothing matches. */
export function relevantSections(question: string, limit = 3): ProjectSection[] {
  const spaced = ` ${question.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
  const plain = normalize(question);
  // "gợi ý" and "gói" are different words; only a question typed without any diacritics has to be matched without them.
  const accented = /[^\p{ASCII}]/u.test(question);

  return PROJECT_SECTIONS.map((section) => ({
    section,
    hits: section.terms.filter((term) => (accented ? spaced.includes(` ${term.toLowerCase()} `) : plain.includes(normalize(term)))).length,
  }))
    .filter((item) => item.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map((item) => item.section);
}

/** A section split into its sentences, so an answer can quote the one that answers the question instead of the whole section. */
export function sentencesOf(body: string): string[] {
  return body
    .split(/(?<=[.!?])\s+(?=[\p{Lu}\d"(])/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export function projectDocument(): string {
  return PROJECT_SECTIONS.map((section) => `## ${section.title}\n${section.body}`).join('\n\n');
}
