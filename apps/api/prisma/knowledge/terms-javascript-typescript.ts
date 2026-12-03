/** Terms per key point, aligned by index with javascriptTypescript (item, then key point). See terms-arrays-strings.ts. */
export const javascriptTypescriptTerms: string[][][] = [
  // EASY 1: var/let/const
  [
    ['phạm vi hàm', 'function scope', 'phạm vi khối', 'block scope', 'scope', 'phạm vi'],
    ['hoisting', 'tdz', 'temporal dead zone', 'vùng chết', 'undefined', 'trước khai báo', 'trước khi khai báo'],
    ['không gán lại', 'không thể gán lại', 'không cho gán lại', 'mảng bên trong', 'vẫn thay đổi', 'vẫn sửa', 'đối tượng+thay đổi', 'object+thay đổi'],
    ['ưu tiên const', 'dùng const', 'tránh var', 'không dùng var', 'nên dùng let', 'hạn chế var'],
  ],
  // EASY 2: == vs ===
  [
    ['giá trị và kiểu', 'không ép kiểu', 'strict equality', 'so sánh cả kiểu', 'so sánh kiểu'],
    ['ép kiểu', 'coercion', 'type coercion', 'chuyển kiểu', 'tự động chuyển', 'null và undefined'],
    ['dùng ===', 'nên dùng ===', 'ưu tiên ===', '===', 'ba dấu bằng', 'strict equality'],
    ['nan', 'number.isnan', 'isnan', 'không bằng chính nó'],
  ],
  // EASY 3: TypeScript
  [
    ['tập mở rộng', 'superset', 'kiểu tĩnh', 'static type', 'static typing', 'hệ thống kiểu'],
    ['lúc biên dịch', 'compile time', 'compile-time', 'khi biên dịch', 'bắt lỗi sớm', 'gợi ý mã', 'autocomplete', 'refactor'],
    ['biên dịch ra javascript', 'chuyển thành javascript', 'transpile', 'type erasure', 'xóa kiểu', 'bị xóa', 'không tồn tại lúc chạy', 'không còn kiểu'],
    ['dữ liệu ngoài', 'api', 'json', 'xác thực lúc chạy', 'runtime', 'kiểm tra lúc chạy', 'zod', 'validate'],
  ],
  // EASY 4: arrow functions
  [
    ['this riêng', 'không có this', 'lexical this', 'this của phạm vi', 'this bao quanh', 'kế thừa this', 'this từ ngoài', 'lấy this'],
    ['arguments'],
    ['hàm khởi tạo', 'constructor', 'không dùng làm constructor', 'dùng với new', 'từ khóa new', 'prototype'],
    ['ngắn gọn', 'trả về ngầm', 'implicit return', 'cú pháp ngắn', 'gọn'],
    ['phương thức', 'method', 'this động', 'không phù hợp'],
  ],
  // EASY 5: map/filter/reduce/forEach
  [
    ['map+mảng mới', 'map+biến đổi', 'map+trả về mảng', 'map trả về'],
    ['filter+mảng mới', 'filter+lọc', 'filter+điều kiện', 'filter trả về'],
    ['reduce+một giá trị', 'reduce+gom', 'reduce+tích lũy', 'accumulator', 'giá trị khởi tạo', 'initial value'],
    ['foreach+không trả', 'foreach+hiệu ứng phụ', 'foreach+side effect', 'foreach không', 'foreach chỉ duyệt', 'foreach trả về undefined'],
    ['không thay đổi mảng gốc', 'không sửa mảng gốc', 'mảng gốc không', 'immutable', 'không làm thay đổi'],
  ],

  // MEDIUM 1: event loop
  [
    ['đơn luồng', 'single thread', 'single-thread', 'call stack', 'ngăn xếp'],
    ['macrotask', 'task queue', 'hàng đợi tác vụ', 'settimeout', 'callback queue', 'macro task'],
    ['microtask', 'micro task', 'promise.then', 'queuemicrotask', '.then'],
    ['stack rỗng', 'microtask trước', 'hết microtask', 'chạy hết microtask', 'sau đó mới', 'rồi mới lấy'],
    ['then chạy trước', 'promise chạy trước', 'promise trước settimeout', 'trước settimeout'],
  ],
  // MEDIUM 2: closure
  [
    ['ghi nhớ', 'truy cập biến', 'phạm vi bao quanh', 'phạm vi ngoài', 'lexical scope', 'biến bên ngoài', 'biến của hàm cha'],
    ['private', 'riêng tư', 'bộ đếm', 'counter', 'memoize', 'currying', 'đóng gói'],
    ['var+vòng lặp', 'var trong vòng lặp', 'vòng lặp+callback', 'giá trị cuối', 'iife', 'let'],
    ['rò rỉ', 'memory leak', 'giữ tham chiếu', 'sống lâu', 'giữ đối tượng'],
  ],
  // MEDIUM 3: Promise / async-await
  [
    ['cú pháp', 'syntactic sugar', 'async/await', 'try/catch', 'try catch', 'dễ đọc', 'tuần tự'],
    ['promise.all', 'song song', 'parallel', 'từ chối ngay', 'reject', 'một promise lỗi'],
    ['allsettled', 'chờ tất cả', 'trạng thái từng', 'không bị từ chối'],
    ['vòng lặp', 'tuần tự', 'chậm', 'độc lập', 'gom vào promise.all', 'for await'],
    ['xử lý lỗi', 'catch', 'unhandled', 'rejection'],
  ],
  // MEDIUM 4: this
  [
    ['obj.fn', 'phương thức', 'method', 'đối tượng gọi', 'this là obj', 'đối tượng đứng trước dấu chấm'],
    ['undefined', 'strict', 'toàn cục', 'global', 'window', 'globalthis', 'hàm thường'],
    ['call', 'apply', 'bind'],
    ['từ khóa new', 'đối tượng mới', 'arrow', 'hàm mũi tên', 'lexical'],
    ['callback', 'mất this', 'tách khỏi', 'bind', 'arrow function'],
  ],
  // MEDIUM 5: interface vs type
  [
    ['hình dạng đối tượng', 'mô tả đối tượng', 'object shape', 'implements'],
    ['declaration merging', 'khai báo gộp', 'gộp', 'merge', 'extends', 'mở rộng'],
    ['union', 'intersection', 'tuple', 'nguyên thủy', 'primitive', 'mapped type', 'kiểu ánh xạ', 'linh hoạt hơn'],
    ['api công khai', 'đối tượng thì', 'cần union', 'thường dùng interface', 'thường dùng type'],
  ],

  // HARD 1: prototype
  [
    ['prototype', 'chuỗi prototype', 'prototype chain', '__proto__', 'đi dọc', 'null'],
    ['hàm khởi tạo', 'constructor', 'new', 'prototype của hàm'],
    ['class', 'cú pháp', 'syntactic sugar', 'không phải mô hình lớp', 'bao bọc'],
    ['object.create', 'hasownproperty', 'hasown', 'thuộc tính riêng', 'own property'],
    ['gán thuộc tính', 'không sửa prototype', 'tạo thuộc tính riêng', 'shadow', 'che'],
  ],
  // HARD 2: generics
  [
    ['dùng lại', 'nhiều kiểu', 'tái sử dụng', 'reusable', 'giữ thông tin kiểu', 'tham số kiểu', 'generic'],
    ['<t>', 'tham số kiểu', 'suy luận', 'infer', 'inference'],
    ['extends', 'ràng buộc', 'constraint', 'constraints'],
    ['keyof', 't[k]', 'k extends keyof t', 'getprop', 'pick'],
    ['partial', 'pick', 'record', 'omit', 'utility type', 'kiểu tiện ích'],
  ],
  // HARD 3: event loop output
  [
    ['a, d, c, b', 'a d c b', 'adcb', 'a-d-c-b', 'a → d → c → b', 'a, d, c và b'],
    ['đồng bộ', 'synchronous', 'call stack', 'chạy trước', 'a và d'],
    ['microtask', 'promise', 'then', 'c chạy trước b', 'c trước b'],
    ['macrotask', 'settimeout', 'sau microtask', 'b chạy sau', 'b sau c', 'dù thời gian chờ'],
  ],
  // HARD 4: memory leaks
  [
    ['listener', 'trình nghe', 'addeventlistener', 'removeeventlistener', 'setinterval', 'timer', 'subscription', 'đăng ký', 'không được gỡ', 'không gỡ'],
    ['closure', 'biến toàn cục', 'global', 'giữ tham chiếu', 'đối tượng lớn'],
    ['cache', 'map', 'không giới hạn', 'weakmap', 'weakref', 'phình'],
    ['useeffect', 'cleanup', 'dọn dẹp', 'abortcontroller', 'hủy yêu cầu'],
    ['devtools', 'heap snapshot', 'memory', 'snapshot', 'profile', 'chrome'],
  ],
  // HARD 5: discriminated unions
  [
    ['kind', 'trường phân biệt', 'literal', 'discriminant', 'discriminated', 'tag', 'type:'],
    ['thu hẹp', 'narrowing', 'switch', 'type guard', 'trong từng nhánh', 'if'],
    ['never', 'vét cạn', 'exhaustive', 'exhaustiveness', 'quên xử lý', 'biến thể mới'],
    ['tùy chọn', 'optional', 'trạng thái bất hợp lệ', 'bất hợp lệ', 'tổ hợp', 'an toàn hơn'],
  ],
];
