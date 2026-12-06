import { hintGivesAway, repeatsEarlierHint, singleHint, withoutFalseClaims } from '../src/interview/knowledge-reference.js';

const snapshot = {
  points: [
    { text: 'Va chạm khi hai khóa cùng chỉ số, xử lý bằng chuỗi liên kết hoặc dò địa chỉ mở', terms: ['va chạm', 'chuỗi liên kết'] },
    { text: 'Trường hợp xấu nhất O(n) khi nhiều khóa va chạm', terms: ['xấu nhất', 'o(n)'] },
    { text: 'Khóa phải băm ổn định', terms: ['băm ổn định'] },
  ],
  answer: 'Bảng băm ...',
};

describe('Hint guards for small models', () => {
  it('keeps only the level that was asked for when a model writes several levels at once', () => {
    const reply = 'Gợi ý số 1: Hãy nghĩ tới cách tra cứu. Gợi ý số 2: Va chạm xử lý ra sao? Gợi ý số 3: Nhắc tới chuỗi liên kết.';

    expect(singleHint(reply, 1)).toBe('Hãy nghĩ tới cách tra cứu.');
    expect(singleHint(reply, 2)).toBe('Va chạm xử lý ra sao?');
    expect(singleHint(reply, 3)).toBe('Nhắc tới chuỗi liên kết.');
    // A level the model did not write falls back to the first segment; a plain reply is untouched.
    expect(singleHint(reply, 9)).toBe('Hãy nghĩ tới cách tra cứu.');
    expect(singleHint('  Bạn đã nghĩ tới trường hợp biên chưa?  ', 1)).toBe('Bạn đã nghĩ tới trường hợp biên chưa?');
  });

  it('drops "you already said ..." sentences when the draft is blank or does not contain what they claim', () => {
    const reply = 'Bạn đã nói về call stack và điều kiện dừng. Bạn có nghĩ tới việc giới hạn độ sâu đệ quy không?';

    expect(withoutFalseClaims(reply, '')).toBe('Bạn có nghĩ tới việc giới hạn độ sâu đệ quy không?');
    expect(withoutFalseClaims(reply, '   ')).toBe('Bạn có nghĩ tới việc giới hạn độ sâu đệ quy không?');
    expect(withoutFalseClaims(reply, 'Em nói về call stack và điều kiện dừng.')).toBe(reply);
    // A draft that never mentions what the claim says does not back it up.
    expect(withoutFalseClaims(reply, 'Mỗi lời gọi đẩy một khung lên stack.')).toBe('Bạn có nghĩ tới việc giới hạn độ sâu đệ quy không?');
    // The question's own words do not count as claimed content.
    expect(withoutFalseClaims('Bạn đã nói về đệ quy và hai con trỏ.', 'Em dùng đệ quy.', 'Đệ quy là gì?')).toBe('');
    // Nothing left after stripping means the hint is unusable (the caller rejects an empty hint).
    expect(withoutFalseClaims('Bạn đã giải thích cách hoạt động.', '')).toBe('');
  });

  it('drops a hint that says again what an earlier hint of the question said', () => {
    const earlier = ['Bạn có thử phân biệt phạm vi sử dụng của var, let và const chưa?'];

    expect(repeatsEarlierHint('Bạn có thử phân biệt về phạm vi sử dụng của var, let và const chưa?', earlier)).toBe(true);
    expect(repeatsEarlierHint('Hoisting ảnh hưởng thế nào tới việc dùng biến trước khi khai báo?', earlier)).toBe(false);
    expect(repeatsEarlierHint('Bạn nghĩ sao?', [])).toBe(false);
    expect(withoutFalseClaims('Bạn đã làm rõ bảng băm dùng nhiều. Bạn nói rõ cơ chế băm được không?', 'Em thấy cái này hay.')).toBe('Bạn nói rõ cơ chế băm được không?');
  });

  it('rejects a hint that recites several key points, with a looser limit from level 3', () => {
    const recital = 'Va chạm xử lý bằng chuỗi liên kết, và trường hợp xấu nhất là O(n).';

    const question = 'Bảng băm hoạt động thế nào?';

    expect(hintGivesAway(snapshot, recital, 1, question)).toBe(true);
    expect(hintGivesAway(snapshot, recital, 2, question)).toBe(true);
    // Level 3 may name up to two points.
    expect(hintGivesAway(snapshot, recital, 3, question)).toBe(false);
    expect(hintGivesAway(snapshot, 'Va chạm xử lý bằng chuỗi liên kết, trường hợp xấu nhất O(n), và khóa phải băm ổn định.', 3, question)).toBe(true);
    // A steering question that touches one point is fine, and no reference means nothing to check.
    expect(hintGivesAway(snapshot, 'Bạn đã nghĩ tới chuyện hai khóa cùng chỉ số, tức là va chạm, chưa?', 1, question)).toBe(false);
    expect(hintGivesAway(null, recital, 1, question)).toBe(false);
    // Points the question itself already names do not count against the hint.
    expect(hintGivesAway(snapshot, recital, 1, 'Va chạm và trường hợp xấu nhất O(n) của bảng băm là gì?')).toBe(false);
  });
});
