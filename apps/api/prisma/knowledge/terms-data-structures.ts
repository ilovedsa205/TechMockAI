/** Terms per key point, aligned by index with dataStructures (item, then key point). See terms-arrays-strings.ts. */
export const dataStructuresTerms: string[][][] = [
  // EASY 1: stack vs queue
  [
    ['lifo', 'vào sau ra trước', 'vào sau, ra trước', 'last in first out', 'push', 'pop'],
    ['fifo', 'vào trước ra trước', 'vào trước, ra trước', 'first in first out', 'enqueue', 'dequeue'],
    ['o(1)', 'hằng số'],
    ['đệ quy', 'undo', 'hoàn tác', 'call stack', 'ngăn xếp lời gọi', 'ngoặc', 'trình duyệt back', 'quay lại'],
    ['bfs', 'hàng đợi tác vụ', 'task queue', 'xếp hàng', 'in ấn', 'message queue', 'theo thứ tự đến', 'hàng chờ'],
  ],
  // EASY 2: hash map
  [
    ['hàm băm', 'hash function', 'hash', 'băm khóa', 'bucket'],
    ['o(1)', 'hằng số', 'trung bình o(1)'],
    ['va chạm', 'collision', 'chaining', 'chuỗi liên kết', 'danh sách liên kết', 'open addressing', 'dò địa chỉ', 'dò tuyến tính', 'probing'],
    ['o(n)', 'xấu nhất', 'tệ nhất', 'worst case', 'trường hợp xấu'],
    ['ổn định', 'bất biến', 'không thay đổi giá trị băm', 'khóa không đổi', 'immutable'],
  ],
  // EASY 3: array vs linked list
  [
    ['o(1)+truy cập', 'truy cập theo chỉ số', 'truy cập ngẫu nhiên', 'random access', 'o(n)+chèn', 'o(n)+xóa', 'dịch chuyển'],
    ['o(n)+truy cập', 'o(1)+chèn', 'o(1)+xóa', 'chèn xóa o(1)', 'có con trỏ', 'đã có nút', 'đã có con trỏ'],
    ['bộ nhớ đệm', 'cache', 'con trỏ', 'tốn thêm bộ nhớ', 'tốn bộ nhớ', 'bộ nhớ phụ'],
    ['liền kề', 'liên tiếp', 'cache locality', 'duyệt nhanh'],
    ['dùng mảng khi', 'dùng danh sách khi', 'cần truy cập ngẫu nhiên', 'chèn xóa nhiều', 'truy cập nhiều'],
  ],
  // EASY 4: valid parentheses
  [
    ['ngoặc mở', 'push', 'đẩy vào', 'thêm vào stack', 'đưa vào stack', 'cho vào stack'],
    ['ngoặc đóng', 'pop', 'lấy ra', 'đỉnh stack', 'đỉnh ngăn xếp', 'khớp', 'tương ứng', 'cặp ngoặc'],
    ['stack rỗng', 'ngăn xếp rỗng', 'empty'],
    ['cuối', 'kết thúc', 'còn phần tử', 'phải rỗng', 'còn lại'],
    ['o(n)', 'một lần duyệt', 'tuyến tính'],
  ],
  // EASY 5: BST
  [
    ['nhỏ hơn', 'lớn hơn', 'cây con trái', 'cây con phải', 'bên trái', 'bên phải', 'trái nhỏ', 'phải lớn'],
    ['in-order', 'inorder', 'trung thứ tự', 'tăng dần', 'thứ tự tăng'],
    ['o(log n)', 'log n', 'logn', 'cân bằng'],
    ['o(n)', 'lệch', 'suy biến', 'danh sách liên kết', 'đã sắp xếp', 'xấu nhất', 'tệ nhất'],
    ['avl', 'đỏ đen', 'red-black', 'red black', 'tự cân bằng', 'self-balancing'],
  ],

  // MEDIUM 1: tree traversal
  [
    ['preorder', 'pre-order', 'tiền thứ tự', 'gốc, trái, phải', 'gốc trái phải', 'sao chép cây', 'serialize'],
    ['inorder', 'in-order', 'trung thứ tự', 'trái, gốc, phải', 'trái gốc phải', 'dãy tăng dần', 'bst'],
    ['postorder', 'post-order', 'hậu thứ tự', 'trái, phải, gốc', 'trái phải gốc', 'xóa cây', 'con trước'],
    ['bfs', 'queue', 'hàng đợi', 'theo tầng', 'level order', 'level-order', 'stack', 'đệ quy'],
    ['o(n)', 'mỗi nút một lần', 'o(h)', 'chiều cao', 'bề rộng'],
  ],
  // MEDIUM 2: heap
  [
    ['cây nhị phân đầy đủ', 'complete binary tree', 'min-heap', 'max-heap', 'min heap', 'max heap', 'gốc nhỏ nhất', 'gốc lớn nhất', 'cha nhỏ hơn', 'cha lớn hơn'],
    ['2i 1', '2i 2', 'lưu trong mảng', 'biểu diễn bằng mảng', 'dùng mảng'],
    ['o(log n)', 'log n', 'peek', 'o(1)', 'heapify', 'o(n)'],
    ['top-k', 'top k', 'dijkstra', 'lập lịch', 'ưu tiên', 'priority', 'gộp k danh sách', 'median'],
    ['tìm kiếm', 'search', 'không hỗ trợ', 'phần tử bất kỳ'],
  ],
  // MEDIUM 3: load factor & rehash
  [
    ['load factor', 'hệ số tải', 'số phần tử trên số ô', 'tỉ lệ', 'tỷ lệ', 'va chạm tăng', 'đầy'],
    ['rehash', 'băm lại', 'tăng kích thước', 'mở rộng', 'resize', '0.75', 'ngưỡng', 'nhân đôi'],
    ['khấu hao', 'amortized', 'o(1)'],
    ['chaining', 'chuỗi liên kết', 'danh sách trong mỗi ô', 'danh sách liên kết', 'separate chaining'],
    ['open addressing', 'dò địa chỉ mở', 'dò tuyến tính', 'linear probing', 'dò bậc hai', 'quadratic', 'băm kép', 'double hashing', 'dấu đánh dấu', 'tombstone'],
  ],
  // MEDIUM 4: BFS vs DFS
  [
    ['bfs+queue', 'bfs+hàng đợi', 'theo lớp', 'theo tầng', 'ngắn nhất', 'không trọng số', 'số cạnh'],
    ['dfs+stack', 'dfs+đệ quy', 'chu trình', 'tô pô', 'topological', 'liên thông', 'cycle'],
    ['o(v e)', 'v e'],
    ['visited', 'đã thăm', 'tập đã duyệt', 'đánh dấu', 'vòng lặp vô hạn', 'thăm lặp'],
    ['tràn stack', 'stack overflow', 'quá sâu', 'đệ quy sâu', 'rất sâu'],
  ],
  // MEDIUM 5: LRU
  [
    ['bảng băm', 'hash map', 'hashmap', 'hash table', 'dictionary', 'danh sách liên kết đôi', 'doubly linked', 'linked list'],
    ['chuyển lên đầu', 'đưa lên đầu', 'move to front', 'vừa dùng', 'mới dùng', 'đầu danh sách', 'đầu danh sách'],
    ['xóa cuối', 'xóa nút cuối', 'nút cuối', 'đuôi', 'ít dùng nhất', 'tail', 'evict', 'loại bỏ', 'đầy'],
    ['liên kết đôi', 'doubly', 'xóa nút bất kỳ', 'o(1)'],
    ['nhất quán', 'cập nhật cả hai', 'đa luồng', 'thread', 'khóa', 'lock', 'đồng bộ'],
  ],

  // HARD 1: self-balancing trees
  [
    ['lệch', 'danh sách', 'suy biến', 'o(n)'],
    ['o(log n)', 'log n', 'chiều cao', 'cân bằng'],
    ['xoay', 'rotation', 'rotate', 'giữ nguyên tính chất'],
    ['avl', 'chênh lệch chiều cao', 'chặt'],
    ['đỏ đen', 'red-black', 'red black', 'lỏng', 'ít xoay', 'thư viện', 'treemap', 'std::map'],
  ],
  // HARD 2: trie
  [
    ['tiền tố', 'prefix', 'mỗi cạnh', 'ký tự tại', 'đường từ gốc'],
    ['o(l)', 'độ dài chuỗi', 'không phụ thuộc số chuỗi', 'độ dài l'],
    ['autocomplete', 'tự động hoàn thành', 'gợi ý', 'tìm theo tiền tố', 'kiểm tra chính tả', 'từ điển'],
    ['tốn bộ nhớ', 'nhiều bộ nhớ', 'bộ nhớ lớn', 'bảng chữ cái'],
    ['bảng băm', 'hash map', 'hashmap', 'thứ tự từ điển', 'lexicographic', 'không tìm theo tiền tố'],
  ],
  // HARD 3: union-find
  [
    ['tập rời', 'disjoint', 'find', 'union', 'đại diện', 'hợp nhất'],
    ['nén đường đi', 'path compression', 'trỏ thẳng', 'trỏ tới gốc'],
    ['rank', 'hạng', 'kích thước', 'size', 'cây thấp', 'union by'],
    ['ackermann', 'gần hằng số', 'gần như o(1)', 'hằng số'],
    ['thành phần liên thông', 'liên thông', 'chu trình', 'kruskal', 'connected component'],
  ],
  // HARD 4: Dijkstra
  [
    ['không âm', 'trọng số dương', 'trọng số không âm', 'một nguồn', 'single source', 'đường đi ngắn nhất'],
    ['min-heap', 'min heap', 'priority queue', 'hàng đợi ưu tiên', 'heap', 'thư giãn', 'relax', 'relaxation'],
    ['o((v e) log v)', 'v e log v', 'e log v', 'elogv'],
    ['bellman', 'cạnh âm', 'trọng số âm', 'chu trình âm', 'o(v*e)', 'o(v x e)', 'v * e'],
    ['lazy', 'bỏ qua mục cũ', 'khoảng cách cũ', 'đã tốt hơn', 'bỏ qua nếu'],
  ],
  // HARD 5: insert/delete/getRandom O(1)
  [
    ['mảng+bảng băm', 'array+hash', 'mảng+hash', 'danh sách+bảng băm', 'mảng động', 'hash map+mảng', 'dictionary+mảng'],
    ['thêm vào cuối', 'append', 'push', 'cuối mảng', 'ghi chỉ số'],
    ['hoán đổi', 'swap', 'đổi chỗ', 'phần tử cuối', 'đổi với phần tử cuối', 'pop'],
    ['ngẫu nhiên', 'random', 'rand', 'chỉ số ngẫu nhiên'],
    ['xóa chính phần tử cuối', 'tồn tại', 'đã có', 'kiểm tra', 'trùng', 'cập nhật chỉ số', 'cập nhật bảng băm'],
  ],
];
