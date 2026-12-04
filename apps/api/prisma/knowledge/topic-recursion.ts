import { entry as E, type KnowledgeEntry } from './types.js';

export const knowledge: KnowledgeEntry[] = [
  E('EASY', 'Đệ quy là gì? Một hàm đệ quy cần có những thành phần nào và chuyện gì xảy ra nếu thiếu một trong số đó?',
    [
      ['Đệ quy là kỹ thuật một hàm tự gọi lại chính nó để giải bài toán bằng cách đưa về bài toán nhỏ hơn cùng loại', ['tự gọi', 'gọi lại chính nó', 'bài toán nhỏ hơn', 'recursion', 'recursive', 'bài toán con']],
      ['Cần có điều kiện dừng (base case) trả kết quả trực tiếp cho trường hợp nhỏ nhất', ['điều kiện dừng', 'base case', 'trường hợp cơ sở', 'trường hợp dừng', 'trường hợp nhỏ nhất']],
      ['Cần bước đệ quy (recursive case) chia nhỏ bài toán và gọi lại hàm với đầu vào tiến gần tới điều kiện dừng', ['bước đệ quy', 'recursive case', 'tiến gần', 'thu nhỏ', 'giảm dần', 'chia nhỏ']],
      ['Thiếu điều kiện dừng hoặc đầu vào không tiến tới nó sẽ gọi vô hạn, làm tràn ngăn xếp (stack overflow)', ['vô hạn', 'tràn ngăn xếp', 'stack overflow', 'lặp mãi', 'infinite']],
      ['Ví dụ điển hình: giai thừa n! = n * (n-1)! với 0! = 1, hoặc Fibonacci', ['giai thừa', 'factorial', 'fibonacci', 'ví dụ']],
    ],
    'Đệ quy là hàm tự gọi chính nó để đưa bài toán về bài toán nhỏ hơn cùng dạng. Hàm đệ quy cần điều kiện dừng (base case) trả kết quả trực tiếp cho ca nhỏ nhất và bước đệ quy làm đầu vào tiến dần tới điều kiện dừng; thiếu một trong hai sẽ gọi vô hạn và gây stack overflow. Ví dụ giai thừa: n! = n * (n-1)! với 0! = 1.',
    ['Quên điều kiện dừng hoặc đặt sai khiến đệ quy không bao giờ kết thúc', 'Gọi đệ quy với tham số không thu nhỏ (ví dụ n thay vì n - 1)', 'Nhầm đệ quy với vòng lặp vô hạn mà không nói tới call stack']),

  E('EASY', 'So sánh đệ quy và vòng lặp. Khi nào nên dùng đệ quy, khi nào nên dùng vòng lặp?',
    [
      ['Mọi đệ quy đều có thể viết lại bằng vòng lặp (có thể cần stack tường minh) và ngược lại', ['viết lại bằng vòng lặp', 'chuyển đổi', 'tương đương', 'stack tường minh', 'explicit stack', 'thay thế được']],
      ['Đệ quy thích hợp với cấu trúc tự nhiên có dạng cây hoặc lồng nhau và bài toán chia để trị, code ngắn và dễ đọc', ['cây', 'tree', 'lồng nhau', 'chia để trị', 'divide and conquer', 'ngắn gọn', 'dễ đọc']],
      ['Mỗi lời gọi đệ quy tốn một khung ngăn xếp (stack frame) nên tốn O(độ sâu) bộ nhớ và có thể tràn ngăn xếp', ['stack frame', 'khung ngăn xếp', 'call stack', 'bộ nhớ', 'tràn', 'độ sâu']],
      ['Vòng lặp thường nhanh hơn và tiết kiệm bộ nhớ hơn, nên dùng cho bài toán tuyến tính đơn giản', ['nhanh hơn', 'tiết kiệm bộ nhớ', 'tuyến tính', 'đơn giản', 'hiệu quả hơn', 'overhead']],
      ['Có thể kết hợp ghi nhớ (memoization) để đệ quy tránh tính lặp', ['memoization', 'ghi nhớ', 'cache', 'bộ nhớ đệm']],
    ],
    'Hai cách tương đương về khả năng biểu diễn: đệ quy có thể chuyển thành vòng lặp bằng stack tường minh. Đệ quy cho code ngắn gọn với cấu trúc dạng cây hoặc chia để trị nhưng mỗi lời gọi tốn một stack frame, có thể tràn ngăn xếp và chậm hơn chút. Với bài toán tuyến tính đơn giản, vòng lặp thường hiệu quả hơn.',
    ['Cho rằng đệ quy luôn nhanh hơn hoặc luôn chậm hơn vòng lặp', 'Không nhắc tới chi phí bộ nhớ của call stack', 'Nói có bài toán chỉ giải được bằng đệ quy mà không giải được bằng vòng lặp']),

  E('EASY', 'Quay lui (backtracking) là gì? Mô tả khung chung của một thuật toán quay lui.',
    [
      ['Quay lui xây dựng nghiệm từng bước, thử một lựa chọn rồi nếu không dẫn tới nghiệm thì hoàn tác và thử lựa chọn khác', ['từng bước', 'thử', 'hoàn tác', 'undo', 'quay lui', 'backtrack', 'xây dựng dần']],
      ['Khung chung gồm ba bước: chọn, đệ quy khám phá tiếp, rồi bỏ chọn (undo) trạng thái', ['chọn', 'choose', 'explore', 'khám phá', 'bỏ chọn', 'unchoose', 'hoàn tác']],
      ['Cần điều kiện kết thúc để ghi nhận nghiệm khi đã đủ các lựa chọn hợp lệ', ['điều kiện kết thúc', 'ghi nhận nghiệm', 'đủ lựa chọn', 'base case', 'điều kiện dừng', 'hoàn chỉnh']],
      ['Khác với vét cạn thuần túy, quay lui bỏ ngay nhánh đã vi phạm ràng buộc (cắt tỉa) thay vì sinh đầy đủ rồi kiểm tra', ['cắt tỉa', 'prune', 'pruning', 'vi phạm ràng buộc', 'bỏ nhánh', 'vét cạn', 'brute force']],
      ['Ứng dụng: sinh hoán vị, tổ hợp, N quân hậu, Sudoku, tìm đường trong mê cung', ['hoán vị', 'tổ hợp', 'n quân hậu', 'n-queens', 'sudoku', 'mê cung', 'permutation']],
    ],
    'Quay lui xây nghiệm từng bước: chọn một giá trị, đệ quy sang bước kế tiếp rồi hoàn tác lựa chọn để thử giá trị khác. Khi đủ các bước hợp lệ thì ghi nhận nghiệm. Khác vét cạn thuần túy, nó bỏ sớm các nhánh vi phạm ràng buộc; dùng cho hoán vị, tổ hợp, N quân hậu, Sudoku.',
    ['Quên hoàn tác trạng thái sau lời gọi đệ quy làm các nhánh ảnh hưởng nhau', 'Không kiểm tra ràng buộc sớm nên không khác gì vét cạn', 'Lưu tham chiếu tới danh sách đang thay đổi thay vì sao chép khi ghi nhận nghiệm']),

  E('MEDIUM', 'Vì sao đệ quy sâu có thể gây stack overflow? Có những cách nào để tránh?',
    [
      ['Mỗi lời gọi hàm đẩy một khung (stack frame) chứa tham số, biến cục bộ và địa chỉ trả về lên call stack có kích thước giới hạn', ['stack frame', 'khung', 'call stack', 'ngăn xếp', 'giới hạn', 'biến cục bộ']],
      ['Độ sâu đệ quy quá lớn (ví dụ danh sách dài 10^5 hoặc thiếu điều kiện dừng) làm hết bộ nhớ stack và gây stack overflow', ['độ sâu', 'quá lớn', 'hết bộ nhớ', 'stack overflow', 'recursion limit', 'maximum call stack']],
      ['Chuyển sang vòng lặp hoặc dùng stack tường minh trên heap để không bị giới hạn call stack', ['vòng lặp', 'stack tường minh', 'explicit stack', 'iterative', 'heap', 'tự quản lý stack']],
      ['Tail recursion (lời gọi đệ quy là thao tác cuối cùng) có thể được trình biên dịch tối ưu thành vòng lặp (TCO), nhưng không phải ngôn ngữ nào cũng hỗ trợ như Python hay Java', ['tail recursion', 'đệ quy đuôi', 'tco', 'tail call', 'python', 'java', 'tối ưu']],
      ['Có thể giảm độ sâu bằng chia đôi bài toán (độ sâu log n) hoặc tăng giới hạn stack, nhưng đó chỉ là giải pháp tạm', ['chia đôi', 'log n', 'tăng giới hạn', 'setrecursionlimit', 'tăng kích thước stack', 'giải pháp tạm']],
    ],
    'Mỗi lời gọi đệ quy chiếm một stack frame trên call stack có kích thước hữu hạn, nên đệ quy quá sâu hoặc vô hạn sẽ làm tràn ngăn xếp. Cách tránh: viết lại bằng vòng lặp hoặc stack tường minh, hoặc dùng tail recursion khi ngôn ngữ có tối ưu tail call (Python, Java không có). Cũng có thể chia đôi bài toán để độ sâu chỉ còn log n.',
    ['Nghĩ rằng tail recursion luôn được tối ưu trong mọi ngôn ngữ', 'Chỉ nói tăng giới hạn đệ quy mà không giải thích rủi ro', 'Nhầm stack overflow với hết bộ nhớ heap']),

  E('MEDIUM', 'Memoization là gì? Giải thích bằng ví dụ Fibonacci và nêu mối liên hệ với quy hoạch động.',
    [
      ['Fibonacci đệ quy thuần túy fib(n) = fib(n-1) + fib(n-2) tính lặp lại rất nhiều bài toán con, độ phức tạp mũ khoảng O(2^n)', ['tính lặp', 'trùng lặp', 'o(2^n)', 'mũ', 'overlapping', 'bài toán con lặp', 'hàm mũ']],
      ['Memoization lưu kết quả đã tính (bảng băm hoặc mảng) và trả ngay khi gặp lại cùng tham số', ['lưu kết quả', 'cache', 'bảng băm', 'hash map', 'dictionary', 'ghi nhớ', 'đã tính']],
      ['Nhờ đó mỗi bài toán con chỉ tính một lần, độ phức tạp giảm còn O(n) thời gian và O(n) bộ nhớ', ['o(n)', 'một lần', 'tuyến tính', 'giảm xuống', 'chỉ tính một lần']],
      ['Điều kiện áp dụng: bài toán có các bài toán con gối nhau (overlapping subproblems) và hàm thuần túy (cùng đầu vào cho cùng kết quả)', ['gối nhau', 'overlapping', 'hàm thuần túy', 'pure', 'cùng đầu vào', 'cấu trúc con tối ưu', 'optimal substructure']],
      ['Memoization là quy hoạch động top-down; bottom-up lập bảng theo thứ tự tăng dần, không dùng đệ quy nên không lo tràn stack', ['quy hoạch động', 'dynamic programming', 'top-down', 'bottom-up', 'dp', 'lập bảng']],
    ],
    'Fibonacci đệ quy thuần túy tính lại các bài toán con nhiều lần nên tốn thời gian mũ. Memoization lưu kết quả theo tham số để mỗi bài toán con chỉ tính một lần, giảm xuống O(n). Đó chính là quy hoạch động top-down, còn bottom-up lập bảng theo thứ tự và tránh đệ quy sâu.',
    ['Dùng memoization cho hàm có tác dụng phụ hoặc phụ thuộc trạng thái ngoài tham số', 'Không phân tích được vì sao bản đệ quy thuần túy chậm', 'Cho rằng memoization luôn tiết kiệm bộ nhớ']),

  E('MEDIUM', 'Độ phức tạp của việc sinh tất cả hoán vị, tất cả tập con và tất cả tổ hợp chọn k phần tử của n phần tử là bao nhiêu? Vì sao không thể làm tốt hơn đáng kể?',
    [
      ['Số hoán vị là n! nên sinh toàn bộ cần ít nhất O(n! * n) vì mỗi hoán vị có độ dài n', ['n giai thừa', 'giai thừa', 'o(n * n!)', 'o(n!)', 'hoán vị', 'permutation']],
      ['Số tập con là 2^n (mỗi phần tử chọn hoặc không) nên cần O(n * 2^n)', ['2^n', 'tập con', 'subset', 'chọn hoặc không', 'o(n * 2^n)', 'lũy thừa']],
      ['Số tổ hợp chọn k trong n là C(n, k) = n! / (k! (n-k)!)', ['c(n, k)', 'c(n,k)', 'tổ hợp', 'combination', 'nck', 'hệ số nhị thức']],
      ['Kích thước đầu ra đã tăng theo cấp số nhân hoặc giai thừa nên mọi thuật toán phải tốn chừng đó thời gian; chỉ dùng được với n nhỏ (khoảng n <= 10 cho hoán vị, n <= 20 cho tập con)', ['kích thước đầu ra', 'output', 'n nhỏ', 'n <= 10', 'n <= 20', 'bùng nổ', 'không thể nhanh hơn', 'giới hạn']],
      ['Độ sâu đệ quy chỉ là O(n) nên bộ nhớ phụ nhỏ nếu in từng kết quả thay vì lưu hết', ['độ sâu', 'o(n)', 'bộ nhớ phụ', 'in từng', 'không lưu hết', 'stack']],
    ],
    'Hoán vị có n! kết quả, tập con có 2^n, tổ hợp chọn k có C(n, k); mỗi kết quả dài tới O(n) nên tổng thời gian là O(n * n!) hoặc O(n * 2^n). Vì kích thước đầu ra đã bùng nổ nên không thuật toán nào nhanh hơn đáng kể và chỉ dùng được với n nhỏ. Độ sâu đệ quy chỉ O(n), bộ nhớ phụ nhỏ nếu in dần.',
    ['Nhầm số hoán vị là 2^n hoặc n^2', 'Quên nhân thêm n cho chi phí sao chép mỗi kết quả', 'Cố tối ưu thuật toán sinh mà không nhận ra giới hạn do kích thước đầu ra']),

  E('MEDIUM', 'Cắt tỉa (pruning) trong quay lui là gì? Cho ví dụ cụ thể làm giảm mạnh số nhánh phải duyệt.',
    [
      ['Cắt tỉa là bỏ sớm một nhánh khi biết chắc nó không thể dẫn tới nghiệm hợp lệ, không đi sâu hơn nữa', ['bỏ sớm', 'bỏ nhánh', 'không thể dẫn tới', 'cắt nhánh', 'prune', 'pruning', 'dừng sớm']],
      ['Kiểm tra ràng buộc ngay khi chọn (ví dụ N quân hậu: chỉ đặt vào ô không bị cột và đường chéo khống chế)', ['n quân hậu', 'n-queens', 'ràng buộc', 'cột', 'đường chéo', 'kiểm tra sớm', 'ô an toàn']],
      ['Cắt theo cận: ví dụ tổng bằng mục tiêu, sắp xếp mảng rồi dừng vòng lặp khi phần tử đã vượt phần còn lại hoặc tổng hiện tại đã quá mục tiêu', ['sắp xếp', 'vượt quá', 'tổng hiện tại', 'phần còn lại', 'cận', 'bound', 'combination sum', 'tổ hợp có tổng']],
      ['Dùng bitmask hoặc mảng đánh dấu để kiểm tra ràng buộc trong O(1), và heuristic chọn ô ít ứng viên nhất trước (như Sudoku)', ['bitmask', 'mảng đánh dấu', 'o(1)', 'ít ứng viên', 'mrv', 'heuristic', 'sudoku']],
      ['Cắt tỉa không đổi độ phức tạp tệ nhất nhưng giảm rất nhiều thời gian thực tế', ['tệ nhất', 'worst case', 'thực tế', 'giảm rất nhiều', 'vẫn có thể mũ']],
    ],
    'Cắt tỉa là bỏ ngay nhánh biết chắc không dẫn tới nghiệm, nhờ kiểm tra ràng buộc sớm hoặc so với một cận. Ví dụ N quân hậu chỉ đặt vào ô an toàn (bitmask cột và hai đường chéo); với tổng bằng mục tiêu thì sắp xếp rồi dừng khi phần tử vượt phần còn lại; Sudoku chọn ô ít ứng viên nhất. Độ phức tạp tệ nhất không đổi nhưng thời gian thực tế giảm mạnh.',
    ['Chỉ kiểm tra tính hợp lệ khi đã sinh xong cả nghiệm', 'Cắt tỉa sai điều kiện làm mất nghiệm đúng', 'Cho rằng cắt tỉa biến bài toán mũ thành đa thức']),

  E('HARD', 'Phân tích độ phức tạp của các hàm đệ quy: T(n) = T(n-1) + T(n-2) + O(1) (Fibonacci), T(n) = 2T(n-1) + 1 (Tháp Hà Nội) và T(n) = 2T(n/2) + O(n) (merge sort). Trình bày phương pháp dùng.',
    [
      ['Vẽ cây đệ quy: độ phức tạp bằng tổng công việc ở các nút; độ sâu của cây và số nhánh mỗi nút quyết định kết quả', ['cây đệ quy', 'recursion tree', 'độ sâu', 'số nhánh', 'tổng công việc', 'vẽ cây']],
      ['Fibonacci naive có cây gần như nhị phân đầy đủ độ sâu n nên khoảng O(phi^n) với phi ≈ 1.618, tức là mũ', ['phi', '1.618', 'mũ', 'o(2^n)', 'hàm mũ', 'tỉ lệ vàng', 'fibonacci']],
      ['Tháp Hà Nội T(n) = 2T(n-1) + 1 giải ra T(n) = 2^n - 1 bước và số bước tối thiểu đúng bằng giá trị này', ['2^n - 1', '2^n-1', 'tháp hà nội', 'hanoi', 'số bước', '2^n']],
      ['Merge sort T(n) = 2T(n/2) + O(n) có log n mức, mỗi mức tốn O(n) nên O(n log n); áp dụng định lý Master (a = 2, b = 2, f(n) = n)', ['định lý master', 'master theorem', 'n log n', 'log n mức', 'mỗi mức', 'o(n log n)']],
      ['Bộ nhớ ngăn xếp bằng độ sâu đệ quy: O(n) cho Fibonacci và Tháp Hà Nội, O(log n) cho merge sort (chưa kể mảng phụ)', ['độ sâu', 'bộ nhớ ngăn xếp', 'o(log n)', 'không gian', 'stack space', 'bộ nhớ']],
    ],
    'Cách chung là vẽ cây đệ quy rồi cộng công việc từng mức. Fibonacci naive có cây nhị phân độ sâu n nên O(phi^n); Tháp Hà Nội T(n) = 2T(n-1) + 1 cho 2^n - 1 bước; merge sort có log n mức, mỗi mức O(n), tổng O(n log n) và khớp định lý Master. Bộ nhớ stack bằng độ sâu cây.',
    ['Nhầm độ phức tạp thời gian với độ sâu bộ nhớ ngăn xếp', 'Cho rằng hai nhánh đệ quy luôn cho O(n log n)', 'Quên rằng công việc kết hợp ở mỗi nút (ví dụ phép trộn) cũng phải tính vào']),

  E('HARD', 'Khi sinh tập con hoặc hoán vị của mảng có phần tử trùng nhau, làm sao để không in kết quả trùng lặp mà vẫn theo thứ tự từ điển? Giải thích vì sao cách đó đúng.',
    [
      ['Sắp xếp mảng trước (hoặc dùng bảng đếm tần suất) để các giá trị bằng nhau nằm cạnh nhau', ['sắp xếp', 'sort', 'bảng đếm', 'tần suất', 'frequency', 'đếm số lần', 'counter']],
      ['Với tập con/tổ hợp: ở cùng một mức đệ quy, bỏ qua phần tử bằng phần tử đứng ngay trước nó (i > start và a[i] == a[i-1]) để không bắt đầu nhánh giống nhau hai lần', ['i > start', 'a[i] == a[i-1]', 'bỏ qua phần tử trùng', 'cùng một mức', 'skip', 'trùng với phần tử trước', 'bằng phần tử trước']],
      ['Với hoán vị: dùng mảng đếm và mỗi bước lặp theo giá trị khác nhau thay vì theo vị trí, hoặc dùng used[] với điều kiện chỉ dùng a[i] khi a[i-1] (trùng) đã được dùng', ['mảng đếm', 'used', 'theo giá trị', 'giá trị khác nhau', 'cnt', 'hoán vị có lặp']],
      ['Lý do đúng: các nhánh bắt đầu từ cùng một giá trị ở cùng vị trí sinh ra cùng tập kết quả, nên chỉ cần giữ một nhánh; thứ tự duyệt tăng dần cho ra thứ tự từ điển', ['cùng giá trị', 'cùng tập kết quả', 'một nhánh', 'thứ tự từ điển', 'lexicographic', 'tăng dần', 'sinh trùng']],
      ['Cách thay thế dùng Set để khử trùng tốn thêm bộ nhớ và thời gian, không cắt tỉa được nhánh trùng', ['set', 'khử trùng', 'tập hợp', 'tốn thêm', 'hash set', 'lọc trùng']],
    ],
    'Sắp xếp mảng (hoặc đếm tần suất) rồi ở mỗi mức đệ quy không thử hai lần cùng một giá trị: bỏ qua a[i] nếu a[i] == a[i-1] và i > start với tập con; với hoán vị lặp qua giá trị còn lại trong bảng đếm. Nhánh bắt đầu bằng cùng giá trị sinh cùng tập kết quả nên giữ một là đủ, và duyệt tăng dần cho ra thứ tự từ điển. Cách này tốt hơn khử trùng bằng Set vì cắt được cả nhánh trùng.',
    ['Quên sắp xếp trước nên điều kiện so với phần tử liền trước không còn đúng', 'Bỏ qua sai chỗ (so với i > 0 thay vì i > start) làm mất nghiệm hợp lệ', 'Sinh hết rồi khử trùng bằng Set làm tốn thời gian mũ không cần thiết']),

  E('HARD', 'Quay lui thực chất là DFS trên cây trạng thái ngầm. Khi nào cách này quá chậm và nên chuyển sang kỹ thuật khác (quy hoạch động, memoization, meet in the middle, tham lam)? Cho ví dụ.',
    [
      ['Quay lui là DFS trên cây (hoặc đồ thị) trạng thái ngầm: mỗi nút là một nghiệm bộ phận, mỗi cạnh là một lựa chọn', ['dfs', 'cây trạng thái', 'trạng thái ngầm', 'nghiệm bộ phận', 'duyệt theo chiều sâu', 'implicit', 'state space']],
      ['Khi các trạng thái bộ phận bị gặp lại nhiều lần (bài toán con gối nhau), nên dùng memoization hoặc quy hoạch động, ví dụ đếm tập con có tổng S với tổng nhỏ, hoặc cắt que, balo', ['gối nhau', 'overlapping', 'memoization', 'quy hoạch động', 'dp', 'balo', 'knapsack', 'tổng nhỏ']],
      ['Khi n vừa phải (khoảng 30-40) và tổng quá lớn để lập bảng, dùng meet in the middle: chia đôi, liệt kê 2^(n/2) mỗi nửa rồi ghép', ['meet in the middle', 'chia đôi', '2^(n/2)', 'ghép', 'hai nửa', 'n = 40', 'n <= 40']],
      ['Khi có tính chất tham lam (lựa chọn cục bộ tốt nhất luôn dẫn tới nghiệm tối ưu) thì không cần quay lui, ví dụ chọn hoạt động, đổi tiền chuẩn', ['tham lam', 'greedy', 'cục bộ', 'tối ưu', 'chọn hoạt động', 'đổi tiền']],
      ['Quay lui vẫn phù hợp khi cần liệt kê mọi nghiệm hoặc ràng buộc phức tạp khó mô hình bằng DP, miễn n nhỏ hoặc cắt tỉa tốt', ['liệt kê', 'mọi nghiệm', 'ràng buộc phức tạp', 'n nhỏ', 'cắt tỉa tốt', 'enumerate', 'sudoku', 'n quân hậu']],
    ],
    'Quay lui là DFS trên cây trạng thái ngầm. Nếu các trạng thái bộ phận lặp lại thì dùng memoization hoặc quy hoạch động; nếu n khoảng 40 thì meet in the middle giảm 2^n còn 2^(n/2); nếu có tính chất tham lam thì chọn trực tiếp. Quay lui chỉ nên giữ khi phải liệt kê mọi nghiệm hoặc ràng buộc phức tạp với n nhỏ hay cắt tỉa tốt.',
    ['Dùng quay lui cho bài toán tối ưu có bài toán con gối nhau nên chạy quá lâu', 'Dùng quy hoạch động cho bài toán cần liệt kê mọi nghiệm', 'Không nhận ra khi nào tham lam không đúng và áp dụng bừa']),
];
