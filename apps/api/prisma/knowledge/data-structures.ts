import type { KnowledgeSeed } from './types.js';

export const dataStructures: KnowledgeSeed[] = [
  {
    difficulty: 'EASY',
    question: 'So sánh stack và queue: nguyên tắc hoạt động, thao tác chính và một ví dụ thực tế cho mỗi loại.',
    keyPoints: [
      'Stack là LIFO: vào sau ra trước; thao tác push, pop, peek',
      'Queue là FIFO: vào trước ra trước; thao tác enqueue, dequeue, peek',
      'Các thao tác chính đều O(1) nếu cài đặt đúng',
      'Ví dụ stack: ngăn xếp lời gọi hàm, hoàn tác (undo), kiểm tra ngoặc',
      'Ví dụ queue: hàng đợi tác vụ, duyệt BFS, xử lý yêu cầu theo thứ tự đến',
    ],
    referenceAnswer:
      'Stack lấy ra phần tử vừa thêm gần nhất (LIFO), dùng cho đệ quy, undo, kiểm tra ngoặc. Queue lấy ra phần tử thêm sớm nhất (FIFO), dùng cho hàng đợi công việc và BFS. Các thao tác cơ bản của cả hai đều O(1).',
    commonMistakes: ['Nhầm LIFO với FIFO', 'Không nêu được ví dụ ứng dụng'],
  },
  {
    difficulty: 'EASY',
    question: 'Bảng băm (hash map) hoạt động thế nào? Độ phức tạp của tra cứu và điều gì xảy ra khi hai khóa có cùng chỉ số băm?',
    keyPoints: [
      'Hàm băm biến khóa thành chỉ số trong mảng các ô (bucket)',
      'Tra cứu, thêm, xóa trung bình O(1)',
      'Va chạm khi hai khóa cùng chỉ số, xử lý bằng chuỗi liên kết (chaining) hoặc dò địa chỉ mở (open addressing)',
      'Trường hợp xấu nhất O(n) khi nhiều khóa va chạm',
      'Khóa phải băm ổn định (không thay đổi giá trị băm trong lúc nằm trong bảng)',
    ],
    referenceAnswer:
      'Bảng băm dùng hàm băm để đổi khóa thành chỉ số ô trong mảng nên tra cứu, thêm, xóa trung bình O(1). Khi hai khóa cùng chỉ số (va chạm) thì dùng chuỗi liên kết hoặc dò tìm ô trống khác; nếu va chạm nhiều, chi phí có thể lên O(n).',
    commonMistakes: ['Nói luôn luôn O(1) mà không nhắc trường hợp xấu', 'Không biết cách xử lý va chạm'],
  },
  {
    difficulty: 'EASY',
    question: 'So sánh mảng và danh sách liên kết về truy cập, chèn xóa và bộ nhớ.',
    keyPoints: [
      'Mảng: truy cập theo chỉ số O(1); chèn hoặc xóa giữa O(n)',
      'Danh sách liên kết: truy cập theo vị trí O(n); chèn hoặc xóa O(1) khi đã có con trỏ tới nút',
      'Danh sách liên kết tốn thêm bộ nhớ cho con trỏ và kém thân thiện với bộ nhớ đệm (cache) hơn mảng',
      'Mảng liền kề bộ nhớ nên duyệt nhanh trên thực tế',
      'Chọn mảng khi cần truy cập ngẫu nhiên, danh sách khi chèn xóa nhiều ở đầu hoặc giữa với con trỏ sẵn có',
    ],
    referenceAnswer:
      'Mảng cho truy cập ngẫu nhiên O(1) và duyệt nhanh nhờ liền kề bộ nhớ, nhưng chèn xóa giữa tốn O(n). Danh sách liên kết chèn xóa O(1) khi đã có nút, nhưng truy cập theo vị trí O(n) và tốn thêm bộ nhớ cho con trỏ.',
    commonMistakes: ['Nói danh sách liên kết chèn là O(1) mà quên chi phí tìm vị trí', 'Bỏ qua yếu tố bộ nhớ đệm'],
  },
  {
    difficulty: 'EASY',
    question: 'Làm sao kiểm tra một chuỗi ngoặc (), [], {} có hợp lệ bằng stack?',
    keyPoints: [
      'Gặp ngoặc mở thì đẩy vào stack',
      'Gặp ngoặc đóng thì lấy đỉnh stack ra và kiểm tra có đúng loại ngoặc mở tương ứng',
      'Nếu stack rỗng khi gặp ngoặc đóng thì không hợp lệ',
      'Kết thúc, stack phải rỗng mới hợp lệ',
      'Thời gian O(n), bộ nhớ O(n)',
    ],
    referenceAnswer:
      'Duyệt chuỗi: ngoặc mở thì push; ngoặc đóng thì pop và so khớp với ngoặc mở tương ứng, nếu stack rỗng hoặc không khớp thì sai. Hết chuỗi mà stack còn phần tử cũng là sai. Độ phức tạp O(n).',
    commonMistakes: ['Quên kiểm tra stack rỗng khi gặp ngoặc đóng', 'Quên kiểm tra stack rỗng ở cuối'],
  },
  {
    difficulty: 'EASY',
    question: 'Cây nhị phân tìm kiếm (BST) có tính chất gì? Độ phức tạp tìm kiếm trong trường hợp trung bình và xấu nhất?',
    keyPoints: [
      'Với mỗi nút: mọi khóa ở cây con trái nhỏ hơn, mọi khóa ở cây con phải lớn hơn khóa của nút',
      'Duyệt in-order cho dãy khóa tăng dần',
      'Tìm kiếm, thêm, xóa trung bình O(log n) khi cây cân bằng',
      'Xấu nhất O(n) khi cây suy biến thành danh sách (ví dụ chèn dữ liệu đã sắp xếp)',
      'Giải pháp: cây tự cân bằng như AVL hoặc cây đỏ đen',
    ],
    referenceAnswer:
      'BST giữ khóa bên trái nhỏ hơn và bên phải lớn hơn nút, nên có thể tìm kiếm bằng cách rẽ trái hoặc phải. Khi cây cân bằng các thao tác là O(log n), nhưng chèn dữ liệu đã sắp xếp làm cây lệch thành O(n); cây AVL hoặc đỏ đen khắc phục điều đó.',
    commonMistakes: ['Nói BST luôn O(log n)', 'Nhầm tính chất chỉ áp dụng cho con trực tiếp mà không cho cả cây con'],
  },

  {
    difficulty: 'MEDIUM',
    question: 'Các cách duyệt cây nhị phân: preorder, inorder, postorder và BFS. Khi nào dùng cách nào và cài đặt bằng gì?',
    keyPoints: [
      'Preorder (gốc, trái, phải): sao chép cây, serialize',
      'Inorder (trái, gốc, phải): với BST cho dãy tăng dần',
      'Postorder (trái, phải, gốc): xóa cây, tính toán cần kết quả con trước',
      'BFS theo từng tầng dùng queue; DFS dùng đệ quy hoặc stack',
      'Mọi cách duyệt đều O(n) thời gian; bộ nhớ O(h) cho DFS và O(w) cho BFS (w là bề rộng lớn nhất)',
    ],
    referenceAnswer:
      'DFS gồm preorder, inorder, postorder tùy thứ tự thăm gốc; inorder trên BST cho dãy tăng dần, postorder phù hợp khi cần xử lý con trước. BFS đi theo tầng bằng queue. Tất cả thăm mỗi nút một lần nên O(n).',
    commonMistakes: ['Nhầm thứ tự thăm của các kiểu duyệt', 'Không nêu được cấu trúc dữ liệu hỗ trợ (stack, queue)'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Heap (hàng đợi ưu tiên) là gì? Các thao tác và độ phức tạp, và khi nào dùng?',
    keyPoints: [
      'Cây nhị phân đầy đủ thỏa tính chất heap: min-heap có gốc nhỏ nhất, max-heap có gốc lớn nhất',
      'Thường lưu trong mảng, con của i là 2i + 1 và 2i + 2',
      'Push và pop là O(log n); xem đỉnh (peek) là O(1); xây heap từ mảng O(n)',
      'Ứng dụng: top-k phần tử, lập lịch tác vụ theo độ ưu tiên, Dijkstra, gộp k danh sách đã sắp xếp',
      'Heap không hỗ trợ tìm kiếm phần tử bất kỳ hiệu quả',
    ],
    referenceAnswer:
      'Heap là cây nhị phân đầy đủ, lưu trong mảng, trong đó cha luôn nhỏ hơn (min-heap) hoặc lớn hơn (max-heap) các con. Thêm và lấy phần tử đỉnh mất O(log n), xem đỉnh O(1). Dùng cho hàng đợi ưu tiên, top-k, Dijkstra.',
    commonMistakes: ['Nhầm heap với BST', 'Cho rằng tìm phần tử bất kỳ trong heap là O(log n)'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Trong bảng băm, hệ số tải (load factor) là gì và vì sao cần thay đổi kích thước (rehash)? Trình bày chaining và open addressing.',
    keyPoints: [
      'Load factor = số phần tử / số ô; càng cao thì va chạm càng nhiều',
      'Khi vượt ngưỡng (ví dụ 0.75) thì tăng kích thước bảng và băm lại toàn bộ khóa',
      'Rehash tốn O(n) nhưng chi phí khấu hao mỗi thao tác vẫn O(1)',
      'Chaining: mỗi ô là một danh sách các phần tử cùng chỉ số',
      'Open addressing: tìm ô trống khác (dò tuyến tính, dò bậc hai, băm kép); cần xử lý xóa bằng dấu đánh dấu',
    ],
    referenceAnswer:
      'Load factor là tỉ lệ phần tử trên số ô; khi quá cao thì va chạm tăng nên bảng được mở rộng và băm lại các khóa, chi phí khấu hao vẫn O(1). Va chạm được xử lý bằng chaining (danh sách trong mỗi ô) hoặc open addressing (dò ô trống khác).',
    commonMistakes: ['Không nêu được lý do phải rehash', 'Không biết xóa trong open addressing cần dấu đánh dấu'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'So sánh BFS và DFS trên đồ thị: cách cài đặt, độ phức tạp và khi nào dùng mỗi loại.',
    keyPoints: [
      'BFS dùng queue, duyệt theo từng lớp khoảng cách; tìm đường đi ngắn nhất (số cạnh) trên đồ thị không trọng số',
      'DFS dùng stack hoặc đệ quy; hợp cho phát hiện chu trình, sắp xếp tô pô, thành phần liên thông',
      'Cả hai O(V + E) với danh sách kề',
      'Cần tập visited để không thăm lặp và tránh vòng lặp vô hạn',
      'DFS đệ quy có thể tràn stack với đồ thị rất sâu',
    ],
    referenceAnswer:
      'BFS dùng queue và đi theo từng lớp nên cho đường đi ngắn nhất theo số cạnh trên đồ thị không trọng số. DFS dùng stack hoặc đệ quy, hợp để phát hiện chu trình hay sắp xếp tô pô. Cả hai O(V + E) và đều cần tập đã thăm.',
    commonMistakes: ['Quên tập visited', 'Cho rằng DFS tìm được đường đi ngắn nhất'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Thiết kế bộ nhớ đệm LRU (Least Recently Used) với get và put đều O(1). Bạn dùng cấu trúc dữ liệu nào?',
    keyPoints: [
      'Kết hợp bảng băm (khóa tới nút) và danh sách liên kết đôi (thứ tự mới dùng)',
      'Khi get hoặc put một khóa hiện có thì chuyển nút lên đầu danh sách',
      'Khi đầy và thêm khóa mới thì xóa nút ở cuối (ít dùng nhất) và xóa khỏi bảng băm',
      'Danh sách liên kết đôi cho phép xóa nút bất kỳ O(1) khi đã có con trỏ',
      'Cần cập nhật cả hai cấu trúc nhất quán; trong đa luồng cần khóa',
    ],
    referenceAnswer:
      'Dùng bảng băm ánh xạ khóa tới nút của danh sách liên kết đôi. Mỗi lần truy cập, chuyển nút lên đầu; khi vượt dung lượng, bỏ nút ở cuối và xóa khóa tương ứng khỏi bảng. Nhờ đó get và put đều O(1).',
    commonMistakes: ['Dùng mảng hoặc danh sách đơn nên xóa nút giữa là O(n)', 'Quên cập nhật vị trí khi get'],
  },

  {
    difficulty: 'HARD',
    question: 'Vì sao cần cây tự cân bằng như AVL hoặc cây đỏ đen? Phép xoay làm gì và chúng khác BST thường thế nào?',
    keyPoints: [
      'BST thường có thể lệch thành danh sách làm thao tác O(n)',
      'Cây tự cân bằng giữ chiều cao O(log n) nên mọi thao tác O(log n) trong cả trường hợp xấu',
      'Phép xoay (trái, phải) đổi cấu trúc cục bộ nhưng giữ nguyên tính chất BST',
      'AVL cân bằng chặt hơn (chênh lệch chiều cao tối đa 1) nên tra cứu nhanh hơn nhưng chèn xóa xoay nhiều hơn',
      'Cây đỏ đen cân bằng lỏng hơn, ít xoay hơn; được dùng trong nhiều thư viện chuẩn (ví dụ map)',
    ],
    referenceAnswer:
      'BST thường có thể bị lệch khiến thao tác O(n). Cây tự cân bằng dùng phép xoay sau khi chèn hoặc xóa để giữ chiều cao O(log n) mà vẫn giữ tính chất BST. AVL cân bằng chặt hơn cho tra cứu nhanh, cây đỏ đen cân bằng lỏng hơn nên ít xoay hơn.',
    commonMistakes: ['Không giải thích phép xoay giữ tính chất BST', 'Nhầm lẫn AVL với cây đỏ đen về mức cân bằng'],
  },
  {
    difficulty: 'HARD',
    question: 'Trie (cây tiền tố) là gì? Độ phức tạp, ứng dụng và so sánh với bảng băm khi lưu tập chuỗi.',
    keyPoints: [
      'Mỗi cạnh là một ký tự, đường từ gốc tới một nút biểu diễn một tiền tố',
      'Thêm hoặc tìm một chuỗi độ dài L mất O(L), không phụ thuộc số chuỗi',
      'Hỗ trợ tìm theo tiền tố, gợi ý tự động (autocomplete), kiểm tra chính tả',
      'Bộ nhớ lớn hơn bảng băm nếu bảng chữ cái rộng và chuỗi ít chung tiền tố',
      'Bảng băm không tìm theo tiền tố hiệu quả; trie còn duyệt theo thứ tự từ điển',
    ],
    referenceAnswer:
      'Trie lưu tập chuỗi dưới dạng cây theo từng ký tự, thêm và tìm chuỗi độ dài L mất O(L). Ưu điểm là tìm theo tiền tố và gợi ý tự động hiệu quả, nhược điểm là tốn bộ nhớ hơn bảng băm khi các chuỗi ít chung tiền tố.',
    commonMistakes: ['Nói độ phức tạp phụ thuộc số lượng chuỗi', 'Không nêu được ưu điểm tìm theo tiền tố so với hash map'],
  },
  {
    difficulty: 'HARD',
    question: 'Union-Find (Disjoint Set Union) là gì? Hai tối ưu hóa chính và ứng dụng.',
    keyPoints: [
      'Quản lý các tập rời nhau với hai thao tác find (tìm đại diện) và union (hợp nhất hai tập)',
      'Nén đường đi (path compression): trong lúc find, trỏ các nút trên đường thẳng tới gốc',
      'Hợp nhất theo hạng hoặc kích thước (union by rank/size): gắn cây thấp vào cây cao',
      'Kết hợp hai tối ưu cho chi phí gần hằng số (hàm Ackermann nghịch đảo) mỗi thao tác',
      'Ứng dụng: đếm thành phần liên thông, phát hiện chu trình trong đồ thị vô hướng, thuật toán Kruskal',
    ],
    referenceAnswer:
      'DSU giữ các tập rời nhau bằng cây đại diện: find tìm gốc, union nối hai gốc. Dùng nén đường đi và hợp nhất theo hạng thì mỗi thao tác gần như O(1). Thường dùng cho thành phần liên thông, phát hiện chu trình và Kruskal.',
    commonMistakes: ['Không nêu được tối ưu hóa nào và để cây thành đường thẳng', 'Dùng DSU cho đồ thị có hướng để phát hiện chu trình'],
  },
  {
    difficulty: 'HARD',
    question: 'Thuật toán Dijkstra: điều kiện áp dụng, cách cài đặt với priority queue, độ phức tạp và so sánh với Bellman-Ford.',
    keyPoints: [
      'Tìm đường đi ngắn nhất từ một nguồn trên đồ thị có trọng số không âm',
      'Dùng min-heap theo khoảng cách hiện tại; lấy nút gần nhất chưa chốt rồi thư giãn (relax) các cạnh kề',
      'Độ phức tạp O((V + E) log V) với heap nhị phân',
      'Không đúng khi có cạnh âm; dùng Bellman-Ford O(V x E), cho phép cạnh âm và phát hiện chu trình âm',
      'Có thể bỏ qua mục cũ trong heap khi khoảng cách đã tốt hơn (lazy deletion)',
    ],
    referenceAnswer:
      'Dijkstra giữ khoảng cách tốt nhất tới mỗi nút, dùng min-heap để luôn xử lý nút gần nhất rồi thư giãn các cạnh kề, tổng O((V + E) log V). Chỉ đúng với cạnh không âm; có cạnh âm thì dùng Bellman-Ford O(V x E).',
    commonMistakes: ['Áp dụng Dijkstra cho đồ thị có cạnh âm', 'Quên cập nhật khoảng cách khi tìm được đường ngắn hơn'],
  },
  {
    difficulty: 'HARD',
    question: 'Thiết kế cấu trúc dữ liệu hỗ trợ insert, delete và getRandom đều trung bình O(1). Xử lý việc xóa ra sao?',
    keyPoints: [
      'Dùng mảng động lưu các giá trị và bảng băm ánh xạ giá trị tới chỉ số trong mảng',
      'insert: thêm vào cuối mảng và ghi chỉ số vào bảng băm',
      'delete: hoán đổi phần tử cần xóa với phần tử cuối, cập nhật chỉ số của phần tử được chuyển, rồi bỏ phần tử cuối',
      'getRandom: chọn chỉ số ngẫu nhiên trong mảng, xác suất đều',
      'Chú ý trường hợp xóa chính phần tử cuối và kiểm tra tồn tại trước khi thêm hoặc xóa',
    ],
    referenceAnswer:
      'Kết hợp mảng và bảng băm (giá trị tới chỉ số). Thêm vào cuối mảng. Xóa bằng cách đổi chỗ phần tử đó với phần tử cuối rồi pop, cập nhật chỉ số trong bảng băm. getRandom chọn ngẫu nhiên một chỉ số của mảng. Mọi thao tác trung bình O(1).',
    commonMistakes: ['Xóa phần tử giữa mảng làm O(n)', 'Quên cập nhật bảng băm cho phần tử được chuyển xuống'],
  },
];
