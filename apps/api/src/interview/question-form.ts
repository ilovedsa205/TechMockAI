import { normalize } from './knowledge-reference.js';

/**
 * What kind of answer a discussion question asks for. A hint for "X khác Y thế nào?" coaches differently from one for
 * "Tại sao cần X?": the first helps the candidate pick criteria, the second the problem, the fix and the price paid.
 * The forms are found by the words of the question; a question can ask more than one thing.
 */
const FORMS: { pattern: RegExp; coaching: string }[] = [
  {
    pattern: /khac nhau|khac biet|khac gi|giong va khac|so sanh|uu nhuoc|khac .*the nao/,
    coaching: 'Đây là câu so sánh: câu trả lời tốt chọn vài tiêu chí rồi đặt các đối tượng cạnh nhau theo từng tiêu chí (cách hoạt động, kết quả, khi nên dùng), thay vì mô tả riêng từng cái.',
  },
  {
    pattern: /tai sao|vi sao|ly do/,
    coaching: 'Đây là câu hỏi lý do: câu trả lời tốt nêu vấn đề sẽ gặp nếu không làm vậy, cách làm đó giải quyết nó ra sao, và cái giá phải đánh đổi.',
  },
  {
    pattern: /khi nao|truong hop nao|nen dung|nen chon|luc nao/,
    coaching: 'Đây là câu hỏi chọn lựa: câu trả lời tốt nêu tình huống cụ thể cho từng lựa chọn và lý do, không chỉ nói "tùy trường hợp".',
  },
  {
    pattern: /nhu the nao|lam the nao|hoat dong ra sao|cac buoc|quy trinh|cach nao|cach de/,
    coaching: 'Đây là câu hỏi cách làm: câu trả lời tốt đi theo thứ tự các bước, mỗi bước nói rõ làm gì và để làm gì.',
  },
  {
    pattern: /la gi|dinh nghia|khai niem|goi la|gom nhung gi/,
    coaching: 'Đây là câu định nghĩa: câu trả lời tốt nêu nó là gì trong một câu, rồi nó hoạt động hoặc dùng để làm gì, rồi một ví dụ ngắn.',
  },
  {
    pattern: /loi |van de|rui ro|nhuoc diem|khac phuc|phat hien|sai sot|tranh /,
    coaching: 'Đây là câu hỏi về lỗi hoặc rủi ro: câu trả lời tốt nêu dấu hiệu nhận ra, nguyên nhân và cách khắc phục hoặc phòng tránh.',
  },
];

/** How a good answer is built for each kind of question the text asks (at most two, in the order above). */
export function formCoaching(question: string): string[] {
  const text = normalize(question);

  return FORMS.filter((form) => form.pattern.test(text))
    .slice(0, 2)
    .map((form) => form.coaching);
}

/** The questions inside a multi-part question ("A là gì? B khác C thế nào?"); a single question has no parts. */
export function questionParts(question: string): string[] {
  const parts = question
    .split(/(?<=\?)\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 3);

  return parts.length > 1 ? parts.slice(0, 4).map((part) => (part.length > 90 ? `${part.slice(0, 90)}...` : part)) : [];
}

/** Hint 1 for a blank draft: nothing has been written to steer from, so the hint is how this kind of question is answered. */
export function outlineHint(question: string): string {
  const parts = questionParts(question);

  return [
    'Hãy phác dàn ý trước khi viết chi tiết.',
    formCoaching(question)[0] ?? 'Chia câu hỏi thành các ý cần nói rồi trả lời từng ý một.',
    parts.length ? `Câu hỏi có ${parts.length} phần, hãy trả lời lần lượt từng phần.` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/** What hint number `level` must do for a discussion question, with the same "no answer given away" rule at every level. */
export function discussionLevelGuide(level: number, blankDraft: boolean): string {
  if (level <= 1) {
    return blankDraft
      ? 'Ứng viên chưa viết gì: gợi ý cách tổ chức câu trả lời theo dạng câu hỏi và thứ tự các phần cần nói, không nói nội dung của đáp án.'
      : 'Chỉ ra phần nào của câu hỏi mà bản trả lời chưa đụng tới hoặc còn mỏng, bằng một câu hỏi gợi mở; không nói ý còn thiếu.';
  }

  if (level === 2) {
    return 'Dẫn tới MỘT ý chưa nêu bằng một câu hỏi gợi mở về khía cạnh của nó; không nêu chính ý đó.';
  }

  return 'Gọi tên khái niệm hoặc thuật ngữ then chốt của ý chưa nêu đầu tiên và nói vì sao nó quan trọng; không giải thích đầy đủ và không đụng tới các ý khác.';
}
