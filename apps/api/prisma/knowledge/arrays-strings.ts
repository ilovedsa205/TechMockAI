import type { KnowledgeSeed } from './types.js';

export const arraysAndStrings: KnowledgeSeed[] = [
  {
    difficulty: 'EASY',
    question: 'Truy cập một phần tử của mảng theo chỉ số có độ phức tạp bao nhiêu, và vì sao? Chèn hoặc xóa ở giữa mảng thì sao?',
    keyPoints: [
      'Truy cập theo chỉ số là O(1)',
      'Mảng cấp phát vùng nhớ liền kề, địa chỉ phần tử = địa chỉ đầu + chỉ số x kích thước phần tử',
      'Chèn hoặc xóa ở giữa là O(n) vì phải dịch chuyển các phần tử phía sau',
      'Chèn hoặc xóa ở cuối thường là O(1) (khấu hao nếu mảng động)',
    ],
    referenceAnswer:
      'Mảng lưu các phần tử liền kề nhau trong bộ nhớ nên địa chỉ của phần tử thứ i được tính trực tiếp, truy cập là O(1). Chèn hoặc xóa ở giữa phải dịch các phần tử phía sau nên mất O(n), còn thao tác ở cuối mảng động là O(1) khấu hao.',
    commonMistakes: ['Nói truy cập là O(n) vì nhầm với danh sách liên kết', 'Không giải thích được lý do vùng nhớ liền kề'],
  },
  {
    difficulty: 'EASY',
    question: 'Chuỗi là kiểu bất biến (immutable) nghĩa là gì? Việc nối chuỗi liên tục trong vòng lặp có vấn đề gì và cách khắc phục?',
    keyPoints: [
      'Bất biến: không sửa được nội dung tại chỗ, mọi thay đổi tạo ra chuỗi mới',
      'Nối chuỗi trong vòng lặp tạo nhiều chuỗi trung gian, tổng chi phí có thể lên O(n^2)',
      'Khắc phục: gom các phần vào mảng rồi join, hoặc dùng StringBuilder (Java), list rồi "".join (Python)',
      'Trình biên dịch hoặc môi trường chạy đôi khi tối ưu nhưng không nên dựa vào đó',
    ],
    referenceAnswer:
      'Chuỗi bất biến nên mỗi lần nối sẽ sao chép dữ liệu sang chuỗi mới; lặp n lần có thể tốn O(n^2). Cách tốt hơn là đưa các đoạn vào mảng hoặc bộ đệm rồi nối một lần ở cuối.',
    commonMistakes: ['Cho rằng nối chuỗi luôn là O(1)', 'Không nêu được giải pháp thay thế'],
  },
  {
    difficulty: 'EASY',
    question: 'Làm thế nào để kiểm tra một chuỗi có phải là palindrome? Nêu độ phức tạp thời gian và bộ nhớ.',
    keyPoints: [
      'Dùng hai con trỏ: một từ đầu, một từ cuối, so sánh rồi tiến vào giữa',
      'Dừng khi hai con trỏ gặp nhau hoặc phát hiện ký tự khác nhau',
      'Thời gian O(n), bộ nhớ O(1)',
      'Cách đơn giản hơn là đảo chuỗi rồi so sánh nhưng tốn thêm O(n) bộ nhớ',
      'Nếu đề yêu cầu, chuẩn hóa chữ hoa thường và bỏ ký tự không phải chữ hoặc số',
    ],
    referenceAnswer:
      'Đặt hai con trỏ ở đầu và cuối, so sánh từng cặp ký tự rồi di chuyển vào giữa; nếu có cặp khác nhau thì không phải palindrome. Cách này chạy O(n) thời gian và O(1) bộ nhớ, tốt hơn việc tạo chuỗi đảo ngược tốn thêm O(n).',
    commonMistakes: ['Quên chuẩn hóa chữ hoa thường khi đề yêu cầu', 'Chỉ nêu cách đảo chuỗi và không nói về bộ nhớ'],
  },
  {
    difficulty: 'EASY',
    question: 'Làm sao đảo ngược một mảng tại chỗ (in-place)? Độ phức tạp là bao nhiêu?',
    keyPoints: [
      'Dùng hai con trỏ ở hai đầu, hoán đổi hai phần tử rồi tiến vào giữa',
      'Dừng khi hai con trỏ gặp hoặc vượt nhau (chỉ lặp khoảng n/2 lần)',
      'Thời gian O(n), bộ nhớ phụ O(1)',
      'Không tạo mảng mới',
    ],
    referenceAnswer:
      'Giữ chỉ số trái và phải, hoán đổi hai phần tử rồi tăng trái, giảm phải cho đến khi gặp nhau. Mỗi phần tử được chạm tối đa một lần nên O(n) thời gian và O(1) bộ nhớ phụ.',
    commonMistakes: ['Lặp đủ n lần nên đảo hai lần và trả về mảng cũ', 'Tạo mảng mới mà gọi là in-place'],
  },
  {
    difficulty: 'EASY',
    question: 'Tìm phần tử lớn nhất trong mảng: bạn làm thế nào và cần chú ý những trường hợp biên nào?',
    keyPoints: [
      'Duyệt một lần, giữ giá trị lớn nhất hiện tại, thời gian O(n), bộ nhớ O(1)',
      'Khởi tạo bằng phần tử đầu tiên (hoặc -vô cực), không khởi tạo bằng 0 vì mảng có thể toàn số âm',
      'Xử lý mảng rỗng: báo lỗi hoặc trả giá trị đặc biệt theo đề',
      'Có phần tử trùng nhau thì vẫn đúng; nếu cần vị trí thì nói rõ lấy vị trí đầu hay cuối',
    ],
    referenceAnswer:
      'Duyệt mảng một lần và cập nhật giá trị lớn nhất, O(n) thời gian, O(1) bộ nhớ. Cần khởi tạo bằng phần tử đầu thay vì 0 để đúng với số âm và phải quy định rõ kết quả khi mảng rỗng.',
    commonMistakes: ['Khởi tạo max = 0', 'Không nghĩ tới mảng rỗng'],
  },

  {
    difficulty: 'MEDIUM',
    question: 'Bài Two Sum: cho mảng và target, tìm hai phần tử có tổng bằng target. So sánh các cách vét cạn, sắp xếp cộng hai con trỏ, và bảng băm.',
    keyPoints: [
      'Vét cạn hai vòng lặp: O(n^2) thời gian, O(1) bộ nhớ',
      'Bảng băm: duyệt một lần, kiểm tra target - x đã có chưa; O(n) thời gian, O(n) bộ nhớ',
      'Sắp xếp rồi hai con trỏ: O(n log n), O(1) bộ nhớ phụ nhưng mất chỉ số gốc nếu không lưu lại',
      'Biết đánh đổi giữa thời gian và bộ nhớ, chọn cách theo ràng buộc đề',
      'Lưu ý không dùng cùng một phần tử hai lần và các phần tử trùng nhau',
    ],
    referenceAnswer:
      'Vét cạn O(n^2). Dùng bảng băm lưu giá trị đã gặp và hỏi target - x có trong bảng không, đạt O(n) thời gian đổi lấy O(n) bộ nhớ. Sắp xếp rồi dùng hai con trỏ cũng được nhưng O(n log n) và phải giữ chỉ số gốc nếu đề cần chỉ số.',
    commonMistakes: ['Dùng hai con trỏ trên mảng chưa sắp xếp', 'Dùng lại cùng một phần tử hai lần'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Kỹ thuật cửa sổ trượt (sliding window) là gì? Áp dụng cho bài tìm chuỗi con dài nhất không có ký tự lặp.',
    keyPoints: [
      'Duy trì đoạn [l, r] đang xét, mở rộng r và thu hẹp l khi vi phạm điều kiện',
      'Dùng tập hợp hoặc bảng băm vị trí ký tự để biết khi nào có ký tự lặp',
      'Mỗi chỉ số vào và ra cửa sổ tối đa một lần nên O(n)',
      'Cập nhật độ dài lớn nhất sau mỗi lần cửa sổ hợp lệ',
      'Nêu được khi nào áp dụng: bài toán đoạn liên tục với điều kiện đơn điệu',
    ],
    referenceAnswer:
      'Giữ một cửa sổ liên tục [l, r]. Mở rộng r, nếu ký tự mới đã có trong cửa sổ thì dịch l tới sau vị trí cũ của ký tự đó, đồng thời cập nhật độ dài lớn nhất. Mỗi con trỏ chỉ đi một chiều nên tổng O(n).',
    commonMistakes: ['Lồng hai vòng lặp thành O(n^2)', 'Dịch l lùi về khiến cửa sổ không hợp lệ'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Mảng tổng tiền tố (prefix sum) dùng để làm gì? Tính tổng đoạn [l, r] cho nhiều truy vấn như thế nào?',
    keyPoints: [
      'Tiền xử lý một lần O(n): prefix[i] là tổng i phần tử đầu',
      'Tổng đoạn [l, r] = prefix[r + 1] - prefix[l], mỗi truy vấn O(1)',
      'Cẩn thận lệch một vị trí (off-by-one) khi chọn quy ước chỉ số',
      'Phù hợp khi nhiều truy vấn trên mảng không thay đổi; nếu mảng thay đổi thì cần cấu trúc khác (cây Fenwick, cây phân đoạn)',
      'Chú ý tràn số khi tổng lớn',
    ],
    referenceAnswer:
      'Xây mảng prefix với prefix[0] = 0 và prefix[i + 1] = prefix[i] + a[i]. Khi đó tổng đoạn [l, r] là prefix[r + 1] - prefix[l], mỗi truy vấn O(1) sau bước chuẩn bị O(n). Chỉ hợp khi mảng ít thay đổi.',
    commonMistakes: ['Nhầm chỉ số r hay r + 1', 'Tính lại tổng từ đầu cho mỗi truy vấn'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Làm sao kiểm tra hai chuỗi có phải là anagram của nhau? So sánh các cách làm.',
    keyPoints: [
      'Khác độ dài thì không phải anagram',
      'Đếm tần suất ký tự bằng mảng cố định (ví dụ 26 chữ cái) hoặc bảng băm: O(n) thời gian',
      'Sắp xếp hai chuỗi rồi so sánh: O(n log n)',
      'Với Unicode hoặc bảng chữ cái lớn thì dùng bảng băm thay vì mảng 26 phần tử',
      'Quyết định rõ về chữ hoa thường và khoảng trắng',
    ],
    referenceAnswer:
      'Nếu độ dài khác nhau thì loại ngay. Cách tối ưu là đếm số lần xuất hiện của mỗi ký tự ở chuỗi thứ nhất rồi trừ dần bằng chuỗi thứ hai; nếu mọi số đếm về 0 thì là anagram, O(n). Sắp xếp rồi so sánh cũng đúng nhưng O(n log n).',
    commonMistakes: ['Không kiểm tra độ dài', 'Chỉ so sánh tập ký tự mà bỏ qua số lần xuất hiện'],
  },
  {
    difficulty: 'MEDIUM',
    question: 'Gộp hai mảng đã sắp xếp thành một mảng sắp xếp: trình bày thuật toán và độ phức tạp.',
    keyPoints: [
      'Dùng hai con trỏ, mỗi bước lấy phần tử nhỏ hơn đưa vào kết quả',
      'Khi một mảng hết, chép phần còn lại của mảng kia',
      'Thời gian O(n + m), bộ nhớ O(n + m) cho mảng kết quả',
      'Là bước gộp của merge sort; giữ tính ổn định nếu khi bằng nhau lấy từ mảng trái trước',
      'Có thể gộp tại chỗ vào mảng đủ chỗ bằng cách đi từ cuối',
    ],
    referenceAnswer:
      'Đặt một con trỏ ở đầu mỗi mảng, so sánh hai phần tử rồi đưa phần tử nhỏ hơn vào kết quả và tiến con trỏ tương ứng; hết một mảng thì chép nốt phần còn lại. Tổng chi phí O(n + m), đây là bước hợp nhất của merge sort.',
    commonMistakes: ['Nối rồi sắp xếp lại làm mất lợi thế dữ liệu đã sắp xếp', 'Quên chép phần dư của mảng còn lại'],
  },

  {
    difficulty: 'HARD',
    question: 'Bài mảng con có tổng lớn nhất (thuật toán Kadane): trình bày ý tưởng, độ phức tạp và xử lý khi mảng toàn số âm.',
    keyPoints: [
      'Tại mỗi vị trí: cur = max(x, cur + x), best = max(best, cur)',
      'Ý nghĩa: bỏ đoạn đang có nếu nó kéo tổng xuống, bắt đầu lại từ x',
      'Thời gian O(n), bộ nhớ O(1)',
      'Khởi tạo best và cur bằng phần tử đầu để đúng khi toàn số âm (kết quả là số âm lớn nhất)',
      'Muốn biết đoạn thì lưu thêm chỉ số bắt đầu khi reset',
    ],
    referenceAnswer:
      'Duyệt mảng, giữ tổng lớn nhất của đoạn kết thúc tại vị trí hiện tại: cur = max(x, cur + x), rồi cập nhật best. Thuật toán O(n) thời gian, O(1) bộ nhớ. Phải khởi tạo bằng phần tử đầu thay vì 0 để mảng toàn số âm trả về số âm lớn nhất.',
    commonMistakes: ['Khởi tạo bằng 0 nên trả về 0 với mảng toàn số âm', 'Dùng hai vòng lặp O(n^2)'],
  },
  {
    difficulty: 'HARD',
    question: 'Bài 3Sum: tìm mọi bộ ba số có tổng bằng 0 mà không trùng lặp kết quả. Bạn thiết kế thuật toán thế nào?',
    keyPoints: [
      'Sắp xếp mảng trước, O(n log n)',
      'Cố định phần tử thứ nhất i, dùng hai con trỏ trên phần còn lại để tìm cặp có tổng -a[i]',
      'Bỏ qua giá trị trùng ở i và khi đã tìm thấy bộ ba (dịch con trỏ qua các giá trị bằng nhau) để tránh kết quả lặp',
      'Tổng thời gian O(n^2), bộ nhớ phụ O(1) ngoài kết quả',
      'Cắt nhánh sớm: nếu a[i] > 0 thì dừng vì mảng đã sắp xếp',
    ],
    referenceAnswer:
      'Sắp xếp mảng, với mỗi i dùng hai con trỏ trái phải trên đoạn sau i để tìm cặp có tổng bằng -a[i]. Sau mỗi lần tìm được hoặc khi chuyển i, bỏ qua các giá trị bằng nhau để không sinh bộ ba trùng. Độ phức tạp O(n^2).',
    commonMistakes: ['Dùng ba vòng lặp O(n^3)', 'Dùng tập hợp để lọc trùng thay vì bỏ qua giá trị bằng nhau, tốn bộ nhớ và dễ sai'],
  },
  {
    difficulty: 'HARD',
    question: 'Tìm chuỗi con palindrome dài nhất: so sánh mở rộng từ tâm, quy hoạch động và thuật toán Manacher.',
    keyPoints: [
      'Mở rộng từ tâm: có 2n - 1 tâm (tâm lẻ và tâm chẵn), O(n^2) thời gian, O(1) bộ nhớ',
      'Quy hoạch động: dp[i][j] là palindrome nếu s[i] = s[j] và dp[i + 1][j - 1]; O(n^2) thời gian và bộ nhớ',
      'Manacher đạt O(n) bằng cách tận dụng đối xứng của palindrome đã tìm',
      'Phải xét cả palindrome độ dài chẵn lẫn lẻ',
      'Nêu được tình huống chọn: phỏng vấn thường đủ với mở rộng từ tâm',
    ],
    referenceAnswer:
      'Mở rộng từ mỗi tâm (cả tâm lẻ và chẵn) cho O(n^2) thời gian và O(1) bộ nhớ, thường là đủ. Quy hoạch động cũng O(n^2) nhưng tốn O(n^2) bộ nhớ. Manacher dùng tính đối xứng để đạt O(n) nhưng phức tạp hơn khi cài đặt.',
    commonMistakes: ['Chỉ xét tâm lẻ, bỏ sót palindrome độ dài chẵn', 'Không nêu được ưu nhược điểm giữa các cách'],
  },
  {
    difficulty: 'HARD',
    question: 'Tìm phần tử lớn thứ k trong mảng chưa sắp xếp: so sánh sắp xếp, min-heap kích thước k và quickselect.',
    keyPoints: [
      'Sắp xếp: O(n log n), đơn giản',
      'Min-heap kích thước k: O(n log k) thời gian, O(k) bộ nhớ, phù hợp dữ liệu dòng',
      'Quickselect (phân hoạch kiểu quicksort, chỉ đệ quy một nửa): trung bình O(n), tệ nhất O(n^2)',
      'Chọn pivot ngẫu nhiên hoặc median-of-medians để tránh trường hợp xấu',
      'Quickselect thay đổi thứ tự mảng đầu vào',
    ],
    referenceAnswer:
      'Sắp xếp rồi lấy phần tử thứ k là O(n log n). Dùng min-heap giữ k phần tử lớn nhất cho O(n log k). Quickselect phân hoạch quanh pivot và chỉ xử lý nửa chứa vị trí cần tìm, trung bình O(n) nhưng tệ nhất O(n^2) nếu chọn pivot xấu.',
    commonMistakes: ['Dùng max-heap toàn bộ rồi pop k lần mà không nêu được độ phức tạp', 'Quên rằng quickselect có trường hợp xấu O(n^2)'],
  },
  {
    difficulty: 'HARD',
    question: 'Đếm số mảng con có tổng bằng k khi mảng có thể chứa số âm. Vì sao cửa sổ trượt không dùng được và bạn làm gì thay thế?',
    keyPoints: [
      'Với số âm, mở rộng cửa sổ không làm tổng tăng đơn điệu nên không biết khi nào thu hẹp',
      'Dùng tổng tiền tố và bảng băm đếm số lần xuất hiện của từng tổng tiền tố',
      'Tại mỗi vị trí cộng thêm count[prefix - k] vào kết quả',
      'Khởi tạo count[0] = 1 để tính các đoạn bắt đầu từ đầu mảng',
      'Thời gian O(n), bộ nhớ O(n)',
    ],
    referenceAnswer:
      'Cửa sổ trượt cần tính đơn điệu, mà số âm phá điều đó. Thay vào đó duyệt mảng, duy trì tổng tiền tố hiện tại, cộng vào đáp án số lần đã thấy tổng tiền tố bằng (prefix - k), và lưu lại prefix vào bảng băm với count[0] = 1 ban đầu. Độ phức tạp O(n).',
    commonMistakes: ['Dùng cửa sổ trượt cho mảng có số âm', 'Quên khởi tạo count[0] = 1 nên bỏ sót các đoạn bắt đầu từ đầu mảng'],
  },
];
