import type { KnowledgeSeed } from './types.js';

export const javascriptTypescript: KnowledgeSeed[] = [
  {
    difficulty: 'EASY',
    question: 'Sự khác nhau giữa var, let và const trong JavaScript về phạm vi, hoisting và khả năng gán lại?',
    keyPoints: [
      'var có phạm vi hàm, let và const có phạm vi khối',
      'var được hoisting và khởi tạo là undefined; let và const cũng được hoisting nhưng nằm trong vùng chết tạm thời (TDZ) nên truy cập trước khai báo gây lỗi',
      'const không cho gán lại biến nhưng đối tượng hoặc mảng bên trong vẫn có thể bị thay đổi',
      'Nên ưu tiên const, dùng let khi cần gán lại, tránh var',
    ],
    referenceAnswer:
      'var có phạm vi hàm và bị hoisting thành undefined, còn let và const có phạm vi khối và bị chặn bởi TDZ trước dòng khai báo. const không cho gán lại biến, nhưng nội dung của đối tượng vẫn sửa được. Nên ưu tiên const rồi let.',
    commonMistakes: ['Nói const làm đối tượng bất biến', 'Không biết về TDZ'],
  },
  {
    difficulty: 'EASY',
    question: 'Khác biệt giữa == và === trong JavaScript? Khi nào dùng cái nào?',
    keyPoints: [
      '=== so sánh cả giá trị lẫn kiểu, không ép kiểu',
      '== ép kiểu ngầm trước khi so sánh nên cho kết quả khó đoán (ví dụ 0 == "" là true, null == undefined là true)',
      'Nên dùng === trong hầu hết trường hợp',
      'NaN không bằng chính nó; dùng Number.isNaN để kiểm tra',
    ],
    referenceAnswer:
      '=== so sánh giá trị và kiểu nên dự đoán được kết quả, còn == ép kiểu ngầm và dễ gây lỗi như 0 == "" là true. Thực tế nên dùng === và chỉ dùng == khi chủ ý kiểm tra null hoặc undefined cùng lúc.',
    commonMistakes: ['Cho rằng == và === giống nhau', 'Không đưa được ví dụ ép kiểu'],
  },
  {
    difficulty: 'EASY',
    question: 'TypeScript là gì và lợi ích so với JavaScript? Kiểu có tồn tại lúc chạy không?',
    keyPoints: [
      'TypeScript là tập mở rộng của JavaScript có hệ thống kiểu tĩnh',
      'Kiểm tra kiểu lúc biên dịch, giúp bắt lỗi sớm và hỗ trợ gợi ý mã, tái cấu trúc an toàn',
      'Biên dịch ra JavaScript; thông tin kiểu bị xóa (type erasure) nên không tồn tại lúc chạy',
      'Dữ liệu từ bên ngoài (API, JSON) vẫn cần kiểm tra lúc chạy',
    ],
    referenceAnswer:
      'TypeScript thêm kiểu tĩnh lên JavaScript, kiểm tra lúc biên dịch để bắt lỗi sớm và hỗ trợ công cụ tốt hơn. Sau biên dịch chỉ còn JavaScript, kiểu bị xóa nên không có kiểm tra lúc chạy; dữ liệu ngoài vẫn phải được xác thực.',
    commonMistakes: ['Cho rằng TypeScript kiểm tra kiểu lúc chạy', 'Nói TypeScript chạy trực tiếp trên trình duyệt mà không biên dịch'],
  },
  {
    difficulty: 'EASY',
    question: 'Hàm mũi tên (arrow function) khác hàm thường như thế nào?',
    keyPoints: [
      'Không có this riêng, lấy this từ phạm vi bao quanh (lexical this)',
      'Không có đối tượng arguments',
      'Không dùng làm hàm khởi tạo với new',
      'Cú pháp ngắn gọn, có thể trả về ngầm một biểu thức',
      'Không phù hợp để làm phương thức đối tượng cần this động',
    ],
    referenceAnswer:
      'Hàm mũi tên không có this, arguments hay prototype riêng nên không dùng được với new, và this lấy từ ngữ cảnh bao quanh. Vì vậy rất hợp làm callback giữ this, nhưng không nên dùng làm phương thức cần this của đối tượng gọi.',
    commonMistakes: ['Dùng arrow function làm phương thức rồi mong this là đối tượng', 'Không nêu được lexical this'],
  },
  {
    difficulty: 'EASY',
    question: 'Phân biệt map, filter, reduce và forEach trên mảng. Cái nào thay đổi mảng gốc?',
    keyPoints: [
      'map biến đổi từng phần tử và trả về mảng mới cùng độ dài',
      'filter trả về mảng mới chỉ gồm phần tử thỏa điều kiện',
      'reduce gom mảng thành một giá trị duy nhất, cần giá trị khởi tạo',
      'forEach chỉ duyệt để tạo hiệu ứng phụ, không trả về giá trị',
      'Cả bốn không thay đổi mảng gốc (trừ khi callback tự sửa phần tử)',
    ],
    referenceAnswer:
      'map biến đổi và trả mảng mới, filter lọc ra mảng mới, reduce gom thành một giá trị, forEach chỉ duyệt và không trả gì. Cả bốn không sửa mảng gốc nếu callback không tự thay đổi phần tử.',
    commonMistakes: ['Dùng map chỉ để lặp mà không dùng kết quả', 'Quên giá trị khởi tạo của reduce với mảng rỗng'],
  },

  {
    difficulty: 'MEDIUM',
    question: 'Event loop trong JavaScript hoạt động thế nào? Phân biệt call stack, microtask và macrotask.',
    keyPoints: [
      'JavaScript chạy đơn luồng, mã đồng bộ thực thi trên call stack',
      'Tác vụ bất đồng bộ như setTimeout, sự kiện, I/O được đưa vào hàng đợi macrotask',
      'Promise.then và queueMicrotask vào hàng đợi microtask',
      'Khi call stack rỗng, event loop chạy hết microtask rồi mới lấy một macrotask tiếp theo',
      'Vì vậy Promise.then luôn chạy trước setTimeout 0',
    ],
    referenceAnswer:
      'Mã đồng bộ chạy trên call stack. Khi stack rỗng, event loop xử lý toàn bộ hàng đợi microtask (Promise.then, queueMicrotask) rồi mới lấy một macrotask (setTimeout, sự kiện). Do đó then của Promise chạy trước setTimeout dù thời gian chờ là 0.',
    commonMistakes: ['Cho rằng setTimeout 0 chạy ngay lập tức', 'Không phân biệt microtask và macrotask'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Closure là gì? Cho một ví dụ ứng dụng và một lỗi thường gặp.',
    keyPoints: [
      'Closure là hàm ghi nhớ và truy cập được biến trong phạm vi nơi nó được tạo, kể cả khi phạm vi đó đã kết thúc',
      'Ứng dụng: dữ liệu riêng tư (private state), bộ đếm, hàm memoize, currying',
      'Lỗi kinh điển: dùng var trong vòng lặp rồi tạo callback, tất cả cùng thấy giá trị cuối; sửa bằng let hoặc IIFE',
      'Closure có thể giữ đối tượng lớn sống lâu gây rò rỉ bộ nhớ',
    ],
    referenceAnswer:
      'Closure là hàm giữ tham chiếu tới các biến của phạm vi bao quanh lúc nó được tạo. Dùng để tạo dữ liệu riêng như bộ đếm, hoặc memoize. Lỗi thường gặp là callback trong vòng lặp dùng var cùng chia sẻ một biến; dùng let để mỗi vòng có biến riêng.',
    commonMistakes: ['Định nghĩa mơ hồ, không nêu được ví dụ', 'Không biết lỗi var trong vòng lặp'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'So sánh Promise và async/await. Promise.all khác Promise.allSettled thế nào, và vì sao await trong vòng lặp có thể chậm?',
    keyPoints: [
      'async/await là cú pháp trên Promise, giúp viết mã tuần tự dễ đọc; lỗi bắt bằng try/catch',
      'Promise.all chạy song song và bị từ chối ngay khi một Promise lỗi',
      'Promise.allSettled chờ tất cả xong và trả trạng thái từng cái, không bị từ chối',
      'await từng phần tử trong vòng lặp làm các tác vụ chạy tuần tự; nếu độc lập thì nên gom vào Promise.all',
      'Cần xử lý lỗi, tránh Promise bị bỏ rơi (unhandled rejection)',
    ],
    referenceAnswer:
      'async/await là cú pháp dễ đọc trên Promise, lỗi xử lý bằng try/catch. Promise.all chạy song song nhưng lỗi ở một cái làm cả nhóm bị từ chối, allSettled thì chờ tất cả và báo từng kết quả. Await trong vòng lặp khiến các tác vụ độc lập chạy tuần tự, nên gom vào Promise.all để nhanh hơn.',
    commonMistakes: ['Dùng await tuần tự cho tác vụ độc lập', 'Không nhắc tới xử lý lỗi'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Giá trị của this trong JavaScript được xác định thế nào? Vì sao truyền phương thức làm callback có thể mất this?',
    keyPoints: [
      'Gọi như phương thức obj.fn() thì this là obj',
      'Gọi hàm thường thì this là undefined (chế độ strict) hoặc đối tượng toàn cục',
      'call, apply, bind đặt this tường minh',
      'new tạo đối tượng mới làm this; arrow function lấy this từ phạm vi bao quanh',
      'Truyền obj.fn làm callback tách khỏi obj nên mất this; khắc phục bằng bind hoặc arrow function',
    ],
    referenceAnswer:
      'this phụ thuộc cách gọi: obj.fn() thì là obj, gọi hàm thường thì không có đối tượng (undefined trong strict), call/apply/bind đặt tường minh, new tạo đối tượng mới, arrow function lấy từ ngữ cảnh ngoài. Truyền phương thức làm callback làm mất đối tượng gọi nên cần bind hoặc arrow function.',
    commonMistakes: ['Nghĩ this là nơi hàm được định nghĩa với hàm thường', 'Không nêu được cách khắc phục'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Trong TypeScript, interface và type alias khác nhau thế nào? Khi nào chọn cái nào?',
    keyPoints: [
      'Cả hai mô tả hình dạng đối tượng và dùng được cho class implements',
      'interface hỗ trợ khai báo gộp (declaration merging) và mở rộng bằng extends',
      'type alias linh hoạt hơn: biểu diễn union, intersection, tuple, kiểu nguyên thủy và kiểu ánh xạ',
      'Chọn interface cho hình dạng đối tượng và API công khai, type khi cần union hoặc kiểu tính toán',
    ],
    referenceAnswer:
      'Cả hai mô tả hình dạng đối tượng. interface có thể khai báo gộp và dùng extends, type alias biểu diễn được union, intersection, tuple và kiểu tính toán. Thường dùng interface cho đối tượng, type khi cần các dạng kiểu phức tạp hơn.',
    commonMistakes: ['Cho rằng type không mở rộng được', 'Không nhắc đến union chỉ có ở type'],
  },

  {
    difficulty: 'HARD',
    question: 'Prototype và kế thừa trong JavaScript: chuỗi prototype hoạt động thế nào và class liên quan ra sao?',
    keyPoints: [
      'Mỗi đối tượng có liên kết tới một prototype; tìm thuộc tính đi dọc chuỗi prototype cho tới null',
      'Hàm khởi tạo có thuộc tính prototype, đối tượng tạo bằng new trỏ tới nó',
      'class là cú pháp bao bọc kế thừa prototype, không phải mô hình lớp như Java',
      'Object.create tạo đối tượng với prototype chỉ định; hasOwn kiểm tra thuộc tính riêng',
      'Gán thuộc tính tạo thuộc tính riêng trên đối tượng, không sửa prototype',
    ],
    referenceAnswer:
      'Khi đọc một thuộc tính, JavaScript tìm trên đối tượng rồi đi theo chuỗi prototype cho đến khi gặp null. new gắn prototype của hàm khởi tạo làm prototype của đối tượng mới. Từ khóa class chỉ là cú pháp ngắn gọn cho cơ chế này, và phép gán tạo thuộc tính riêng chứ không đổi prototype.',
    commonMistakes: ['Nghĩ class tạo ra mô hình lớp thật', 'Không biết đối tượng tìm thuộc tính qua chuỗi prototype'],
  },
  {
    difficulty: 'HARD',
    question: 'Generics trong TypeScript: dùng để làm gì, ràng buộc bằng extends ra sao? Cho ví dụ hàm lấy một thuộc tính của đối tượng an toàn kiểu.',
    keyPoints: [
      'Generics cho phép viết hàm hoặc kiểu dùng lại với nhiều kiểu mà vẫn giữ thông tin kiểu',
      'Tham số kiểu như <T>, TypeScript thường suy luận từ đối số',
      'Ràng buộc bằng extends, ví dụ <T extends { id: number }>',
      'Ví dụ: function getProp<T, K extends keyof T>(obj: T, key: K): T[K]',
      'Kèm các kiểu tiện ích như Partial, Pick, Record để biến đổi kiểu',
    ],
    referenceAnswer:
      'Generics cho phép một hàm hoặc kiểu hoạt động với nhiều kiểu mà không mất thông tin kiểu. Có thể ràng buộc bằng extends, ví dụ getProp<T, K extends keyof T>(obj: T, key: K): T[K] chỉ nhận khóa có thật của đối tượng và trả đúng kiểu giá trị.',
    commonMistakes: ['Dùng any thay cho generics', 'Không nêu được ràng buộc extends keyof'],
  },
  {
    difficulty: 'HARD',
    question: 'Đoạn mã sau in ra thứ tự nào và vì sao? console.log("A"); setTimeout(() => console.log("B"), 0); Promise.resolve().then(() => console.log("C")); console.log("D");',
    keyPoints: [
      'Kết quả là A, D, C, B',
      'A và D là mã đồng bộ chạy trên call stack trước',
      'Callback của Promise.then là microtask, chạy ngay khi stack rỗng',
      'Callback của setTimeout là macrotask, chạy sau khi microtask xong dù thời gian chờ là 0',
    ],
    referenceAnswer:
      'In ra A, D, C, B. Hai lệnh đồng bộ chạy trước; sau đó event loop xử lý microtask (Promise.then in C) rồi mới đến macrotask của setTimeout (in B).',
    commonMistakes: ['Trả lời A, B, C, D hoặc A, D, B, C', 'Không phân biệt được microtask và macrotask'],
  },
  {
    difficulty: 'HARD',
    question: 'Nguyên nhân thường gặp gây rò rỉ bộ nhớ trong ứng dụng JavaScript hoặc React và cách phát hiện, khắc phục?',
    keyPoints: [
      'Trình nghe sự kiện, setInterval hoặc đăng ký (subscription) không được gỡ khi thành phần bị hủy',
      'Closure hoặc biến toàn cục giữ tham chiếu tới đối tượng lớn',
      'Cache hoặc Map không giới hạn kích thước; có thể dùng WeakMap hoặc WeakRef',
      'Trong React: dọn dẹp trong hàm trả về của useEffect, hủy yêu cầu mạng (AbortController)',
      'Phát hiện bằng công cụ Memory trong DevTools: heap snapshot và so sánh theo thời gian',
    ],
    referenceAnswer:
      'Rò rỉ thường do listener, timer hay subscription không được gỡ, closure giữ đối tượng lớn, hoặc cache phình mãi. Trong React phải dọn dẹp trong cleanup của useEffect. Phát hiện bằng heap snapshot trong DevTools và khắc phục bằng gỡ đăng ký, giới hạn cache, WeakMap.',
    commonMistakes: ['Cho rằng bộ thu gom rác xử lý mọi trường hợp', 'Không biết cách đo bằng DevTools'],
  },
  {
    difficulty: 'HARD',
    question: 'Discriminated union và thu hẹp kiểu (narrowing) trong TypeScript: là gì và vì sao tốt hơn các trường tùy chọn?',
    keyPoints: [
      'Union các kiểu có chung một trường phân biệt dạng literal, ví dụ kind: "circle" | "square"',
      'Kiểm tra trường phân biệt (switch hoặc if) thu hẹp kiểu trong từng nhánh nên truy cập đúng trường của nhánh đó',
      'Kiểm tra vét cạn bằng kiểu never giúp compiler báo lỗi khi thêm biến thể mới mà chưa xử lý',
      'Tốt hơn một kiểu có nhiều trường tùy chọn vì loại bỏ trạng thái bất hợp lệ',
    ],
    referenceAnswer:
      'Discriminated union gồm nhiều kiểu có chung trường literal như kind. Khi kiểm tra kind, TypeScript thu hẹp kiểu trong từng nhánh nên chỉ truy cập được trường hợp lệ. Thêm nhánh default gán cho never để compiler cảnh báo khi quên xử lý biến thể mới, và cách này tránh được các tổ hợp trường tùy chọn vô nghĩa.',
    commonMistakes: ['Dùng một kiểu với nhiều trường optional', 'Không nhắc tới kiểm tra vét cạn bằng never'],
  },
];
