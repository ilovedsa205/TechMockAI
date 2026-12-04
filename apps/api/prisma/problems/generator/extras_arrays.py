"""Hints and sample solutions (Python + JavaScript) for the arrays-and-strings problems, keyed by problem title."""

EXTRAS = {}


def X(title, hints, explain, py, js, alt=None):
    """alt: optional {language: source} with more sample solutions, e.g. {'cpp': ..., 'java': ..., 'go': ...}."""
    EXTRAS[title] = dict(hints=hints, explain=explain, py=py.strip() + '\n', js=js.strip() + '\n',
                         alt={k: v.strip() + '\n' for k, v in (alt or {}).items()})


X('Two Sum',
  ['Hai số cần tìm có tổng bằng target, nên với mỗi số x thì số còn lại là target - x.',
   'Duyệt mảng một lần và dùng bảng băm (dictionary) lưu các số đã gặp cùng vị trí của chúng.',
   'Với mỗi số, kiểm tra target - x đã có trong bảng chưa; nếu có thì đó là cặp cần tìm. Độ phức tạp O(n) thời gian và O(n) bộ nhớ.'],
  'Duyệt từng phần tử, tra bảng băm xem số bù (target - x) đã xuất hiện trước đó chưa. Nếu có thì in hai chỉ số theo thứ tự tăng dần, nếu chưa thì lưu x cùng chỉ số vào bảng. O(n).',
  '''
import sys

lines = sys.stdin.read().split('\\n')
nums = list(map(int, lines[1].split()))
target = int(lines[2])
seen = {}
for i, x in enumerate(nums):
    if target - x in seen:
        print(seen[target - x], i)
        break
    seen[x] = i
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const nums = L[1].split(' ').map(Number);
const target = Number(L[2]);
const seen = new Map();
for (let i = 0; i < nums.length; i++) {
  if (seen.has(target - nums[i])) {
    console.log(seen.get(target - nums[i]) + ' ' + i);
    break;
  }
  seen.set(nums[i], i);
}
''')

X('Số lớn thứ hai',
  ['Giá trị lớn thứ hai được tính trên các giá trị phân biệt, nên phần tử trùng nhau chỉ tính một lần.',
   'Bỏ trùng lặp bằng tập hợp rồi sắp xếp giảm dần, hoặc duyệt một lần giữ hai giá trị lớn nhất khác nhau.',
   'Cách tối ưu duyệt một lần O(n): giữ biến lớn nhất và lớn thứ hai, cập nhật khi gặp số lớn hơn lớn nhất hoặc nằm giữa hai giá trị.'],
  'Đưa mảng vào tập hợp để bỏ trùng, sắp xếp giảm dần và lấy phần tử thứ hai. O(n log n); có thể xuống O(n) bằng cách duyệt một lần giữ hai giá trị lớn nhất.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
values = sorted(set(map(int, lines[1].split())), reverse=True)
print(values[1])
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const values = [...new Set(L[1].split(' ').map(Number))].sort((a, b) => b - a);
console.log(values[1]);
''')

X('Đảo ngược từng từ',
  ['Tách dòng thành các từ theo dấu cách rồi xử lý từng từ riêng.',
   'Đảo ngược ký tự của từng từ, giữ nguyên thứ tự các từ, rồi nối lại bằng đúng một dấu cách.',
   'Nếu ngôn ngữ không có sẵn thao tác đảo chuỗi, dùng hai con trỏ đổi chỗ ký tự đầu và cuối. Tổng độ phức tạp O(độ dài dòng).'],
  'Tách theo dấu cách, đảo từng từ rồi nối lại. Mỗi ký tự được xử lý một lần nên O(n).',
  '''
import sys

line = sys.stdin.read().split('\\n')[0]
print(' '.join(word[::-1] for word in line.split(' ')))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
console.log(L[0].split(' ').map((w) => [...w].reverse().join('')).join(' '));
''')

X('Palindrome bỏ qua ký tự đặc biệt',
  ['Trước khi so sánh, chỉ giữ lại chữ cái và chữ số và đổi về cùng chữ thường.',
   'Sau khi lọc, kiểm tra chuỗi có bằng chuỗi đảo ngược của nó không; chuỗi rỗng vẫn là palindrome.',
   'Cách tiết kiệm bộ nhớ: dùng hai con trỏ từ hai đầu, bỏ qua ký tự không phải chữ hoặc số, so sánh từng cặp. O(n) thời gian, O(1) bộ nhớ.'],
  'Lọc ký tự chữ-số, chuyển thường rồi so sánh với bản đảo ngược. O(n).',
  '''
import sys

line = sys.stdin.read().split('\\n')[0]
kept = [c.lower() for c in line if c.isascii() and c.isalnum()]
print('YES' if kept == kept[::-1] else 'NO')
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const s = L[0].toLowerCase().replace(/[^a-z0-9]/g, '');
console.log(s === [...s].reverse().join('') ? 'YES' : 'NO');
''')

X('Gộp hai mảng đã sắp xếp',
  ['Hai mảng đã sắp xếp nên phần tử nhỏ nhất còn lại luôn nằm ở đầu của một trong hai mảng.',
   'Dùng hai con trỏ, mỗi bước lấy phần tử nhỏ hơn đưa vào kết quả rồi tiến con trỏ tương ứng.',
   'Khi một mảng hết, chép nốt phần còn lại của mảng kia. Tổng O(n + m), nhanh hơn việc nối rồi sắp xếp lại.'],
  'Hợp nhất hai mảng như bước gộp của merge sort: so sánh hai phần tử đầu, lấy phần tử nhỏ hơn. O(n + m).',
  '''
import sys

lines = sys.stdin.read().split('\\n')
a = list(map(int, lines[1].split()))
b = list(map(int, lines[2].split()))
i = j = 0
out = []
while i < len(a) and j < len(b):
    if a[i] <= b[j]:
        out.append(a[i])
        i += 1
    else:
        out.append(b[j])
        j += 1
out += a[i:] + b[j:]
print(*out)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const a = L[1].split(' ').map(Number);
const b = L[2].split(' ').map(Number);
let i = 0, j = 0;
const out = [];
while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? a[i++] : b[j++]);
while (i < a.length) out.push(a[i++]);
while (j < b.length) out.push(b[j++]);
console.log(out.join(' '));
''')

X('Chuỗi con dài nhất không lặp ký tự',
  ['Một chuỗi con hợp lệ là một đoạn liên tiếp không có ký tự nào xuất hiện hai lần.',
   'Dùng cửa sổ trượt [left, right]: mở rộng right, khi gặp ký tự đã có trong cửa sổ thì dịch left.',
   'Lưu vị trí xuất hiện gần nhất của mỗi ký tự; khi gặp lại, đặt left = vị trí cũ + 1 (nếu vị trí đó nằm trong cửa sổ). Mỗi ký tự được xét một lần nên O(n).'],
  'Cửa sổ trượt với bảng vị trí gần nhất của từng ký tự. Cập nhật độ dài lớn nhất sau mỗi bước. O(n).',
  '''
import sys

s = sys.stdin.read().split('\\n')[0]
last = {}
left = best = 0
for i, c in enumerate(s):
    if c in last and last[c] >= left:
        left = last[c] + 1
    last[c] = i
    best = max(best, i - left + 1)
print(best)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const s = L[0];
const last = new Map();
let left = 0, best = 0;
for (let i = 0; i < s.length; i++) {
  if (last.has(s[i]) && last.get(s[i]) >= left) left = last.get(s[i]) + 1;
  last.set(s[i], i);
  best = Math.max(best, i - left + 1);
}
console.log(best);
''')

X('Tổng mảng con lớn nhất',
  ['Mảng con phải gồm các phần tử liên tiếp và có ít nhất một phần tử, kể cả khi mọi số đều âm.',
   'Với mỗi vị trí, hỏi: tổng lớn nhất của mảng con kết thúc tại đây là bao nhiêu? Nó là max(a[i], tổng trước đó + a[i]).',
   'Đó là thuật toán Kadane: giữ tổng hiện tại và đáp án tốt nhất, khởi tạo bằng phần tử đầu (không phải 0). O(n) thời gian, O(1) bộ nhớ.'],
  'Kadane: cur = max(x, cur + x), best = max(best, cur). Khởi tạo bằng phần tử đầu để đúng cả khi mảng toàn số âm.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
a = list(map(int, lines[1].split()))
best = cur = a[0]
for x in a[1:]:
    cur = max(x, cur + x)
    best = max(best, cur)
print(best)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const a = L[1].split(' ').map(Number);
let best = a[0], cur = a[0];
for (let i = 1; i < a.length; i++) {
  cur = Math.max(a[i], cur + a[i]);
  best = Math.max(best, cur);
}
console.log(best);
''')

X('Đếm nhóm anagram',
  ['Hai từ là anagram khi chúng gồm cùng các chữ cái với cùng số lần xuất hiện.',
   'Tìm một "chữ ký" chung cho mọi từ cùng nhóm, ví dụ các chữ cái của từ sau khi sắp xếp.',
   'Đưa chữ ký của mọi từ vào tập hợp, số phần tử của tập là số nhóm. Độ phức tạp O(tổng độ dài x log độ dài).'],
  'Sắp xếp các chữ cái của từng từ làm khóa nhóm rồi đếm số khóa khác nhau.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
n = int(lines[0])
print(len({''.join(sorted(word)) for word in lines[1:1 + n]}))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const n = Number(L[0]);
const keys = new Set();
for (let i = 1; i <= n; i++) keys.add([...L[i]].sort().join(''));
console.log(keys.size);
''')

X('Tổng đoạn nhiều truy vấn',
  ['Tính lại tổng từ đầu cho mỗi truy vấn sẽ quá chậm khi có nhiều truy vấn.',
   'Chuẩn bị trước mảng tổng tiền tố: prefix[i] là tổng của i phần tử đầu tiên.',
   'Tổng đoạn từ l đến r (đánh số từ 1) bằng prefix[r] - prefix[l - 1]. Chuẩn bị O(n), mỗi truy vấn O(1).'],
  'Mảng tổng tiền tố cho phép trả lời mỗi truy vấn bằng một phép trừ.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
n, q = map(int, lines[0].split())
a = list(map(int, lines[1].split()))
prefix = [0]
for x in a:
    prefix.append(prefix[-1] + x)
out = []
for i in range(q):
    l, r = map(int, lines[2 + i].split())
    out.append(prefix[r] - prefix[l - 1])
print('\\n'.join(map(str, out)))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [n, q] = L[0].split(' ').map(Number);
const a = L[1].split(' ').map(Number);
const prefix = [0];
for (const x of a) prefix.push(prefix[prefix.length - 1] + x);
const out = [];
for (let i = 0; i < q; i++) {
  const [l, r] = L[2 + i].split(' ').map(Number);
  out.push(prefix[r] - prefix[l - 1]);
}
console.log(out.join('\\n'));
''')

X('Đếm bộ ba có tổng bằng 0',
  ['Ba vòng lặp lồng nhau là O(n^3), quá chậm với n = 3000.',
   'Sắp xếp mảng. Cố định phần tử đầu a[i], rồi tìm hai phần tử còn lại bằng hai con trỏ ở hai đầu đoạn phía sau.',
   'Để không đếm trùng, bỏ qua giá trị bằng nhau ở vị trí i và sau mỗi lần tìm được bộ ba. Tổng O(n^2).'],
  'Sắp xếp rồi dùng hai con trỏ cho mỗi phần tử cố định; bỏ qua giá trị lặp để mỗi bộ ba giá trị chỉ đếm một lần.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
a = sorted(map(int, lines[1].split()))
n = len(a)
count = 0
for i in range(n - 2):
    if i and a[i] == a[i - 1]:
        continue
    lo, hi = i + 1, n - 1
    while lo < hi:
        total = a[i] + a[lo] + a[hi]
        if total < 0:
            lo += 1
        elif total > 0:
            hi -= 1
        else:
            count += 1
            lo += 1
            hi -= 1
            while lo < hi and a[lo] == a[lo - 1]:
                lo += 1
            while lo < hi and a[hi] == a[hi + 1]:
                hi -= 1
print(count)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const a = L[1].split(' ').map(Number).sort((x, y) => x - y);
const n = a.length;
let count = 0;
for (let i = 0; i < n - 2; i++) {
  if (i > 0 && a[i] === a[i - 1]) continue;
  let lo = i + 1, hi = n - 1;
  while (lo < hi) {
    const total = a[i] + a[lo] + a[hi];
    if (total < 0) lo++;
    else if (total > 0) hi--;
    else {
      count++;
      lo++;
      hi--;
      while (lo < hi && a[lo] === a[lo - 1]) lo++;
      while (lo < hi && a[hi] === a[hi + 1]) hi--;
    }
  }
}
console.log(count);
''')

X('Cửa sổ nhỏ nhất chứa đủ ký tự',
  ['Cần một đoạn liên tiếp của s chứa đủ các ký tự của t, kể cả số lần lặp.',
   'Dùng cửa sổ trượt: mở rộng bên phải cho đến khi đủ ký tự, rồi thu hẹp bên trái chừng nào còn đủ.',
   'Đếm số ký tự còn thiếu (missing) thay vì so sánh cả bảng đếm mỗi bước; mỗi con trỏ chỉ đi một chiều nên O(|s| + |t|).'],
  'Cửa sổ trượt với bảng đếm cần/đang có. Khi hết thiếu thì ghi nhận độ dài và thu hẹp bên trái.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
s, t = lines[0], lines[1]
need = {}
for c in t:
    need[c] = need.get(c, 0) + 1
have = {}
missing = len(t)
left = 0
best = None
for right, c in enumerate(s):
    if c in need:
        have[c] = have.get(c, 0) + 1
        if have[c] <= need[c]:
            missing -= 1
    while missing == 0:
        if best is None or right - left + 1 < best:
            best = right - left + 1
        d = s[left]
        if d in need:
            have[d] -= 1
            if have[d] < need[d]:
                missing += 1
        left += 1
print(best if best is not None else -1)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const s = L[0], t = L[1];
const need = new Map(), have = new Map();
for (const c of t) need.set(c, (need.get(c) || 0) + 1);
let missing = t.length, left = 0, best = -1;
for (let right = 0; right < s.length; right++) {
  const c = s[right];
  if (need.has(c)) {
    have.set(c, (have.get(c) || 0) + 1);
    if (have.get(c) <= need.get(c)) missing--;
  }
  while (missing === 0) {
    if (best === -1 || right - left + 1 < best) best = right - left + 1;
    const d = s[left];
    if (need.has(d)) {
      have.set(d, have.get(d) - 1);
      if (have.get(d) < need.get(d)) missing++;
    }
    left++;
  }
}
console.log(best);
''')

X('Số mảng con có tổng bằng k',
  ['Vì có số âm, cửa sổ trượt không dùng được: mở rộng cửa sổ không làm tổng tăng đơn điệu.',
   'Gọi prefix là tổng các phần tử từ đầu đến vị trí hiện tại. Mảng con kết thúc ở đây có tổng k khi tồn tại prefix trước đó bằng prefix - k.',
   'Dùng bảng băm đếm số lần xuất hiện của từng giá trị prefix, khởi tạo count[0] = 1 để tính cả mảng con bắt đầu từ đầu. O(n).'],
  'Tổng tiền tố kết hợp bảng băm đếm: với mỗi vị trí cộng thêm số lần đã gặp prefix - k.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
n, k = map(int, lines[0].split())
a = list(map(int, lines[1].split()))
count = {0: 1}
prefix = result = 0
for x in a:
    prefix += x
    result += count.get(prefix - k, 0)
    count[prefix] = count.get(prefix, 0) + 1
print(result)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [n, k] = L[0].split(' ').map(Number);
const a = L[1].split(' ').map(Number);
const count = new Map([[0, 1]]);
let prefix = 0, result = 0;
for (const x of a) {
  prefix += x;
  result += count.get(prefix - k) || 0;
  count.set(prefix, (count.get(prefix) || 0) + 1);
}
console.log(result);
''')

X('Phần tử lớn thứ k',
  ['Sắp xếp mảng giảm dần thì phần tử cần tìm nằm ở vị trí k (tính từ 1), phần tử trùng vẫn được tính.',
   'Với n nhỏ, sắp xếp rồi lấy phần tử thứ k là đủ nhanh: O(n log n).',
   'Với n rất lớn có thể dùng min-heap kích thước k (O(n log k)) hoặc quickselect (trung bình O(n)).'],
  'Sắp xếp giảm dần và lấy phần tử ở chỉ số k - 1.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
n, k = map(int, lines[0].split())
a = sorted(map(int, lines[1].split()), reverse=True)
print(a[k - 1])
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [n, k] = L[0].split(' ').map(Number);
const a = L[1].split(' ').map(Number).sort((x, y) => y - x);
console.log(a[k - 1]);
''')
