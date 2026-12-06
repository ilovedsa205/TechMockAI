/**
 * Terms per key point, aligned by index with arraysAndStrings (item, then key point).
 * A key point counts as covered when ANY entry matches; "a+b" needs both parts. Matching ignores case and diacritics.
 */
export const arraysAndStringsTerms: string[][][] = [
  // EASY 1: truy cập mảng
  [
    ['o(1)', 'hằng số', 'truy cập trực tiếp', 'tính trực tiếp', 'truy cập ngẫu nhiên', 'random access'],
    ['liền kề', 'liên tiếp', 'contiguous', 'địa chỉ đầu', 'địa chỉ cơ sở', 'base address', 'vùng nhớ liền'],
    ['dịch chuyển', 'dịch các phần tử', 'dịch phần tử', 'shift', 'dời phần tử', 'o(n)+chèn', 'o(n)+xóa'],
    ['cuối mảng', 'ở cuối', 'append', 'push', 'khấu hao', 'amortized'],
  ],
  // EASY 2: chuỗi bất biến
  [
    ['bất biến', 'immutable', 'không thể sửa', 'không sửa được', 'không thay đổi được', 'chuỗi mới', 'tạo chuỗi'],
    ['o(n^2)', 'o(n2)', 'bình phương', 'sao chép nhiều lần', 'tạo nhiều chuỗi', 'chuỗi trung gian', 'chậm'],
    ['join', 'stringbuilder', 'string builder', 'buffer', 'bộ đệm', 'mảng rồi nối', 'list rồi nối', 'array rồi'],
    ['tối ưu', 'optimize', 'trình biên dịch', 'compiler', 'không nên dựa'],
  ],
  // EASY 3: palindrome
  [
    ['hai con trỏ', '2 con trỏ', 'two pointer', 'two-pointer', 'đầu và cuối', 'đầu và một ở cuối', 'từ hai đầu'],
    ['gặp nhau', 'giữa chuỗi', 'tiến vào giữa', 'đến giữa', 'khác nhau thì dừng', 'ký tự khác nhau', 'dừng lại'],
    ['o(n)+o(1)', 'o(n)+bộ nhớ', 'o(1)+bộ nhớ', 'thời gian o(n)'],
    ['đảo chuỗi', 'đảo ngược', 'reverse', 'chuỗi đảo'],
    ['chữ hoa', 'chữ thường', 'hoa thường', 'lowercase', 'uppercase', 'chuẩn hóa', 'bỏ ký tự', 'ký tự đặc biệt', 'dấu cách', 'khoảng trắng'],
  ],
  // EASY 4: đảo mảng in-place
  [
    ['hai con trỏ', '2 con trỏ', 'two pointer', 'hoán đổi', 'swap', 'đổi chỗ', 'hai đầu'],
    ['gặp nhau', 'vượt nhau', 'n/2', 'một nửa', 'nửa mảng', 'đến giữa', 'tiến vào giữa'],
    ['o(n)+o(1)', 'thời gian o(n)', 'bộ nhớ o(1)', 'không tốn thêm bộ nhớ'],
    ['không tạo mảng mới', 'không dùng mảng phụ', 'tại chỗ', 'in-place', 'in place', 'không cần mảng'],
  ],
  // EASY 5: phần tử lớn nhất
  [
    ['duyệt mảng', 'duyệt một', 'một vòng lặp', 'vòng for', 'o(n)', 'tuyến tính'],
    ['phần tử đầu', 'phần tử đầu tiên', 'a[0]', 'arr[0]', 'vô cực', 'infinity', 'số âm', 'âm vô cùng', 'không khởi tạo bằng 0', 'min_value', 'int_min'],
    ['mảng rỗng', 'empty', 'không có phần tử', 'độ dài 0', 'rỗng thì'],
    ['trùng', 'bằng nhau', 'duplicate', 'vị trí đầu', 'vị trí cuối'],
  ],

  // MEDIUM 1: Two Sum
  [
    ['o(n^2)', 'o(n2)', 'vét cạn', 'brute force', 'brute-force', 'hai vòng', '2 vòng', 'lồng nhau'],
    ['bảng băm', 'hash map', 'hashmap', 'hash table', 'hashtable', 'dictionary'],
    ['sắp xếp', 'sort', 'o(n log n)', 'nlogn', 'hai con trỏ', 'two pointer'],
    ['đánh đổi', 'trade-off', 'tradeoff', 'đổi lấy', 'tốn thêm bộ nhớ', 'tốn bộ nhớ', 'thời gian và bộ nhớ', 'bộ nhớ o(n)'],
    ['cùng một phần tử', 'không dùng lại', 'trùng', 'giống nhau', 'hai lần'],
  ],
  // MEDIUM 2: sliding window
  [
    ['cửa sổ', 'window', 'đoạn [l, r]', 'hai biến l và r', 'con trỏ trái', 'trái phải', 'left right'],
    ['set', 'tập hợp', 'bảng băm', 'hash map', 'hashmap', 'vị trí ký tự', 'lặp ký tự', 'ký tự lặp', 'ký tự trùng'],
    ['o(n)', 'một lần', 'mỗi phần tử', 'tuyến tính', 'chỉ đi một chiều', 'không quay lại'],
    ['độ dài lớn nhất', 'độ dài dài nhất', 'cập nhật kết quả', 'cập nhật độ dài', 'chuỗi dài nhất', 'dài nhất'],
    ['liên tiếp', 'liên tục', 'đoạn con', 'mảng con', 'chuỗi con', 'đơn điệu', 'điều kiện'],
  ],
  // MEDIUM 3: prefix sum
  [
    ['o(n)+tiền xử lý', 'tiền xử lý', 'chuẩn bị', 'preprocess', 'prefix[i]', 'tổng i phần tử', 'tổng cộng dồn', 'cộng dồn'],
    ['prefix[r', 'p[r', 'trừ', 'hiệu', 'o(1)'],
    ['off-by-one', 'lệch một', 'lệch chỉ số', 'prefix[r', 'r cộng 1'],
    ['không thay đổi', 'ít thay đổi', 'fenwick', 'segment tree', 'cây phân đoạn', 'bit'],
    ['tràn số', 'overflow', 'số lớn', 'long'],
  ],
  // MEDIUM 4: anagram
  [
    ['độ dài', 'length', 'len'],
    ['đếm', 'tần suất', 'số lần xuất hiện', 'frequency', 'mảng 26', '26 chữ cái', 'bảng băm', 'hash map', 'hashmap', 'dictionary'],
    ['sắp xếp', 'sort', 'o(n log n)', 'nlogn'],
    ['unicode', 'bảng chữ cái lớn', 'ký tự đặc biệt', 'nhiều ký tự', 'bảng băm thay'],
    ['chữ hoa', 'chữ thường', 'hoa thường', 'khoảng trắng', 'dấu cách', 'chuẩn hóa'],
  ],
  // MEDIUM 5: merge two sorted arrays
  [
    ['hai con trỏ', '2 con trỏ', 'two pointer', 'so sánh hai phần tử', 'phần tử nhỏ hơn', 'lấy phần tử nhỏ'],
    ['phần còn lại', 'phần dư', 'chép nốt', 'chép phần', 'hết một mảng', 'copy phần'],
    ['o(n m)', 'o(m n)', 'tuyến tính', 'tổng độ dài'],
    ['merge sort', 'ổn định', 'stable'],
    ['từ cuối', 'tại chỗ', 'in-place', 'in place', 'đi ngược'],
  ],

  // HARD 1: Kadane
  [
    ['max(x, cur', 'cur x', 'max(a[i]', 'tổng lớn nhất kết thúc', 'tổng hiện tại', 'currentsum', 'current sum', 'cur ='],
    ['reset', 'bắt đầu lại', 'âm thì', 'kéo xuống', 'nhỏ hơn 0', 'nhỏ hơn phần tử', 'bỏ đoạn'],
    ['o(n)+o(1)', 'thời gian o(n)', 'bộ nhớ o(1)', 'một lần duyệt'],
    ['phần tử đầu', 'toàn số âm', 'số âm lớn nhất', 'toàn âm', 'khởi tạo bằng a[0]', 'không khởi tạo bằng 0'],
    ['chỉ số', 'vị trí bắt đầu', 'start', 'truy vết', 'lưu thêm'],
  ],
  // HARD 2: 3Sum
  [
    ['sắp xếp', 'sort', 'o(n log n)'],
    ['hai con trỏ', '2 con trỏ', 'two pointer', 'cố định', 'fix'],
    ['bỏ qua', 'trùng', 'duplicate', 'skip', 'giá trị bằng nhau', 'giống nhau'],
    ['o(n^2)', 'o(n2)', 'bình phương', 'o(1)'],
    ['lớn hơn 0', '> 0', 'dừng sớm', 'cắt nhánh', 'break'],
  ],
  // HARD 3: longest palindromic substring
  [
    ['mở rộng', 'expand', 'từ tâm', 'center', 'tâm'],
    ['quy hoạch động', 'dp', 'dynamic programming', 'dp[i][j]', 'bảng dp'],
    ['manacher'],
    ['chẵn', 'lẻ', 'even', 'odd', 'hai tâm', '2n-1', '2n - 1'],
    ['phỏng vấn', 'thường đủ', 'đủ dùng', 'chọn', 'tùy', 'đánh đổi', 'so sánh'],
  ],
  // HARD 4: k-th largest
  [
    ['sắp xếp', 'sort', 'o(n log n)', 'nlogn'],
    ['heap', 'min-heap', 'min heap', 'hàng đợi ưu tiên', 'priority queue', 'o(n log k)'],
    ['quickselect', 'quick select', 'phân hoạch', 'partition', 'pivot', 'o(n)+trung bình'],
    ['pivot ngẫu nhiên', 'ngẫu nhiên', 'random', 'median of medians', 'median-of-medians', 'trường hợp xấu', 'o(n^2)'],
    ['thay đổi', 'thứ tự mảng', 'sửa mảng', 'làm thay đổi'],
  ],
  // HARD 5: subarray sum k with negatives
  [
    ['số âm', 'đơn điệu', 'không tăng', 'không thu hẹp', 'tổng không tăng', 'âm'],
    ['tiền tố', 'prefix', 'prefix sum', 'tổng cộng dồn', 'bảng băm', 'hash map', 'hashmap'],
    ['prefix - k', 'prefix-k', 'count[prefix', 'cộng thêm', 'số lần', 'đếm số lần'],
    ['count[0]', 'map[0]', '{0: 1}', '{0:1}', '0 xuất hiện', 'khởi tạo', 'bắt đầu từ đầu'],
    ['o(n)', 'một lần duyệt', 'bộ nhớ o(n)'],
  ],
];
