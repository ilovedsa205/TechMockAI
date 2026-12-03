"""Hints and sample solutions for the JavaScript/TypeScript topic problems, keyed by problem title."""
from extras_arrays import X, EXTRAS  # noqa: F401

X('Đếm kiểu dữ liệu trong JSON',
  ['Phân tích dòng đầu vào thành mảng rồi xét từng phần tử cấp ngoài cùng.',
   'Cẩn thận thứ tự kiểm tra: trong nhiều ngôn ngữ boolean cũng là số (Python), và null/mảng đều có thể bị nhận nhầm là object (JavaScript).',
   'Kiểm tra null, boolean, number, string, array rồi mới đến object; in đủ sáu kiểu theo đúng thứ tự mẫu, kể cả kiểu có 0 phần tử.'],
  'Parse JSON và phân loại từng phần tử bằng chuỗi kiểm tra theo thứ tự đúng, rồi in số lượng sáu kiểu.',
  '''
import json
import sys

arr = json.loads(sys.stdin.read().split('\\n')[0])
names = ['number', 'string', 'boolean', 'null', 'array', 'object']
count = dict.fromkeys(names, 0)
for v in arr:
    if v is None:
        count['null'] += 1
    elif isinstance(v, bool):
        count['boolean'] += 1
    elif isinstance(v, (int, float)):
        count['number'] += 1
    elif isinstance(v, str):
        count['string'] += 1
    elif isinstance(v, list):
        count['array'] += 1
    else:
        count['object'] += 1
print(' '.join(f'{k}={count[k]}' for k in names))
''',
  '''
const arr = JSON.parse(require('fs').readFileSync(0, 'utf8').split('\\n')[0]);
const names = ['number', 'string', 'boolean', 'null', 'array', 'object'];
const count = Object.fromEntries(names.map((k) => [k, 0]));
for (const v of arr) {
  if (v === null) count.null++;
  else if (Array.isArray(v)) count.array++;
  else count[typeof v]++;
}
console.log(names.map((k) => `${k}=${count[k]}`).join(' '));
''')

X('Làm phẳng mảng lồng nhau',
  ['Mảng có thể lồng nhau nhiều cấp, nên cần xử lý đệ quy hoặc dùng stack.',
   'Duyệt các phần tử theo thứ tự: nếu là mảng thì đi sâu vào trong, nếu là số thì thêm vào kết quả.',
   'JavaScript có sẵn Array.prototype.flat(Infinity). Thứ tự các số phải giữ nguyên từ trái sang phải.'],
  'Đệ quy qua các mảng con và gom các số theo thứ tự xuất hiện.',
  '''
import json
import sys

data = json.loads(sys.stdin.read().split('\\n')[0])
out = []


def walk(items):
    for x in items:
        if isinstance(x, list):
            walk(x)
        else:
            out.append(x)


walk(data)
print(*out)
''',
  '''
const data = JSON.parse(require('fs').readFileSync(0, 'utf8').split('\\n')[0]);
console.log(data.flat(Infinity).join(' '));
''')

X('Giá trị truthy hay falsy',
  ['Chỉ có một số ít giá trị là falsy trong JavaScript: false, null, số 0 và chuỗi rỗng.',
   'Chuỗi "0", "false", mảng rỗng [] và đối tượng rỗng {} đều là truthy.',
   'Trong Python, [] và {} là falsy nên không dùng trực tiếp được; hãy kiểm tra tường minh từng trường hợp (và nhớ True == 1).'],
  'Phân tích từng giá trị JSON rồi áp dụng đúng danh sách falsy của JavaScript.',
  '''
import json
import sys

lines = sys.stdin.read().split('\\n')
out = []
for line in lines[1:1 + int(lines[0])]:
    v = json.loads(line)
    falsy = v is None or v is False or v == '' or (not isinstance(v, bool) and isinstance(v, (int, float)) and v == 0)
    out.append('FALSY' if falsy else 'TRUTHY')
print('\\n'.join(out))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const n = Number(L[0]);
const out = [];
for (let i = 1; i <= n; i++) out.push(JSON.parse(L[i]) ? 'TRUTHY' : 'FALSY');
console.log(out.join('\\n'));
''')

X('camelCase sang snake_case',
  ['Mỗi chữ cái in hoa cần được thay bằng dấu gạch dưới và chữ thường tương ứng.',
   'Duyệt từng ký tự: nếu là chữ in hoa thì thêm "_" cùng chữ thường của nó, còn lại giữ nguyên.',
   'Với JavaScript có thể dùng replace với biểu thức chính quy /[A-Z]/g. Chữ số không bị thay đổi.'],
  'Thay từng chữ in hoa bằng "_" + chữ thường, các ký tự còn lại giữ nguyên.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
out = []
for word in lines[1:1 + int(lines[0])]:
    out.append(''.join('_' + c.lower() if c.isupper() else c for c in word))
print('\\n'.join(out))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const n = Number(L[0]);
const out = [];
for (let i = 1; i <= n; i++) out.push(L[i].replace(/[A-Z]/g, (c) => '_' + c.toLowerCase()));
console.log(out.join('\\n'));
''')

X('Thứ tự thực thi của event loop',
  ['Event loop chạy mã đồng bộ trước, rồi hết microtask, rồi mới đến các timeout.',
   'Tách các lệnh thành ba nhóm theo loại, mỗi nhóm giữ thứ tự xuất hiện trong chương trình.',
   'Sắp xếp timeout theo độ trễ tăng dần, hòa thì theo thứ tự đăng ký (sắp xếp ổn định theo cặp (độ trễ, thứ tự)). Nối ba nhóm lại.'],
  'Ba nhóm: sync, micro, timeout; timeout sắp theo (độ trễ, thứ tự đăng ký).',
  '''
import sys

lines = sys.stdin.read().split('\\n')
sync, micro, timers = [], [], []
for i, line in enumerate(lines[1:1 + int(lines[0])]):
    p = line.split()
    if p[0] == 'sync':
        sync.append(p[1])
    elif p[0] == 'micro':
        micro.append(p[1])
    else:
        timers.append((int(p[1]), i, p[2]))
timers.sort()
print(' '.join(sync + micro + [t[2] for t in timers]))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const n = Number(L[0]);
const sync = [], micro = [], timers = [];
for (let i = 0; i < n; i++) {
  const p = L[1 + i].split(' ');
  if (p[0] === 'sync') sync.push(p[1]);
  else if (p[0] === 'micro') micro.push(p[1]);
  else timers.push([Number(p[1]), i, p[2]]);
}
timers.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
console.log([...sync, ...micro, ...timers.map((t) => t[2])].join(' '));
''')

X('Mô phỏng debounce',
  ['Một lệnh gọi chỉ thực sự chạy nếu sau nó không có lệnh gọi nào trong vòng w ms.',
   'Lệnh gọi tại thời điểm t chạy tại t + w nếu lệnh gọi kế tiếp xảy ra tại thời điểm >= t + w (hoặc không còn lệnh gọi nào).',
   'Vì thời điểm không giảm, chỉ cần so sánh mỗi thời điểm với thời điểm kế tiếp: nếu t[i+1] - t[i] >= w hoặc i là cuối thì in t[i] + w. O(n).'],
  'Duyệt một lần, giữ các lệnh gọi mà khoảng cách tới lệnh gọi kế tiếp đủ w; thời điểm chạy là t + w.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
w, n = map(int, lines[0].split())
t = list(map(int, lines[1].split()))
out = []
for i, x in enumerate(t):
    if i + 1 == n or t[i + 1] - x >= w:
        out.append(x + w)
print(*out)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [w, n] = L[0].split(' ').map(Number);
const t = L[1].split(' ').map(Number);
const out = [];
for (let i = 0; i < n; i++) {
  if (i + 1 === n || t[i + 1] - t[i] >= w) out.push(t[i] + w);
}
console.log(out.join(' '));
''')

X('So sánh sâu hai giá trị JSON',
  ['So sánh theo kiểu trước, rồi mới so sánh giá trị: true khác 1, null khác false, "1" khác 1.',
   'Với mảng: cùng độ dài và từng cặp phần tử bằng nhau theo cùng quy tắc. Với đối tượng: cùng tập khóa và giá trị tương ứng bằng nhau, không phụ thuộc thứ tự khóa.',
   'Viết hàm đệ quy deepEqual(a, b). Cẩn thận: trong Python True == 1 nên phải kiểm tra kiểu boolean riêng; 1 và 1.0 vẫn là cùng một số.'],
  'Hàm đệ quy so sánh kiểu rồi nội dung; đối tượng so sánh theo tập khóa, mảng theo từng vị trí.',
  '''
import json
import sys


def kind(v):
    if v is None:
        return 'null'
    if isinstance(v, bool):
        return 'boolean'
    if isinstance(v, (int, float)):
        return 'number'
    if isinstance(v, str):
        return 'string'
    return 'array' if isinstance(v, list) else 'object'


def equal(a, b):
    if kind(a) != kind(b):
        return False
    if isinstance(a, list):
        return len(a) == len(b) and all(equal(x, y) for x, y in zip(a, b))
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(equal(a[k], b[k]) for k in a)
    return a == b


lines = sys.stdin.read().split('\\n')
print('YES' if equal(json.loads(lines[0]), json.loads(lines[1])) else 'NO')
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
function equal(a, b) {
  if (kind(a) !== kind(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => equal(x, b[i]));
  if (kind(a) === 'object') {
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]));
  }
  return a === b;
}
console.log(equal(JSON.parse(L[0]), JSON.parse(L[1])) ? 'YES' : 'NO');
''')

X('Nhóm đối tượng theo khóa',
  ['Mỗi đối tượng thuộc về nhóm có tên bằng giá trị của khóa đã cho; thiếu khóa thì vào nhóm "undefined".',
   'Dùng bảng băm tên nhóm -> số lượng và tăng dần khi duyệt mảng.',
   'In các nhóm theo tên tăng dần (so sánh theo mã ký tự), mỗi dòng "tên số_lượng". Chú ý dùng kiểm tra khóa có tồn tại, không chỉ kiểm tra giá trị truthy.'],
  'Đếm theo giá trị khóa (hoặc "undefined" khi thiếu) rồi in theo thứ tự tên.',
  '''
import json
import sys

lines = sys.stdin.read().split('\\n')
key = lines[0]
count = {}
for obj in json.loads(lines[1]):
    name = obj[key] if key in obj else 'undefined'
    count[name] = count.get(name, 0) + 1
print('\\n'.join(f'{name} {count[name]}' for name in sorted(count)))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const key = L[0];
const count = new Map();
for (const obj of JSON.parse(L[1])) {
  const name = Object.hasOwn(obj, key) ? obj[key] : 'undefined';
  count.set(name, (count.get(name) || 0) + 1);
}
const names = [...count.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
console.log(names.map((name) => `${name} ${count.get(name)}`).join('\\n'));
''')

X('Promise.all, race và allSettled',
  ['Mỗi hàm Promise kết thúc tại một thời điểm xác định bởi các d_i và kết quả OK/FAIL của từng tác vụ.',
   'Promise.all: nếu có FAIL thì reject tại tác vụ FAIL sớm nhất; ngược lại resolve khi tác vụ chậm nhất xong. Promise.race: tác vụ xong sớm nhất quyết định. allSettled: luôn chờ tác vụ chậm nhất.',
   'Hòa thời điểm thì ưu tiên chỉ số nhỏ hơn: so sánh theo cặp (thời điểm, chỉ số). Dùng min trên danh sách (d, i) tương ứng.'],
  'Dùng cặp (d_i, i) để chọn tác vụ FAIL sớm nhất và tác vụ xong sớm nhất; allSettled lấy d lớn nhất.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
n = int(lines[0])
tasks = []
for i in range(n):
    d, status = lines[1 + i].split()
    tasks.append((int(d), i + 1, status))
fails = [t for t in tasks if t[2] == 'FAIL']
if fails:
    d, i, _ = min(fails)
    print(f'all: rejected at {d} by {i}')
else:
    print(f'all: resolved at {max(t[0] for t in tasks)}')
d, i, status = min(tasks)
print(f"race: {'resolved' if status == 'OK' else 'rejected'} at {d} by {i}")
ok = sum(1 for t in tasks if t[2] == 'OK')
print(f'allSettled: {max(t[0] for t in tasks)} ok={ok} fail={n - ok}')
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const n = Number(L[0]);
const tasks = [];
for (let i = 0; i < n; i++) {
  const [d, status] = L[1 + i].split(' ');
  tasks.push({ d: Number(d), i: i + 1, status });
}
const byTime = (a, b) => a.d - b.d || a.i - b.i;
const fails = tasks.filter((t) => t.status === 'FAIL').sort(byTime);
const lines = [];
lines.push(fails.length ? `all: rejected at ${fails[0].d} by ${fails[0].i}` : `all: resolved at ${Math.max(...tasks.map((t) => t.d))}`);
const first = [...tasks].sort(byTime)[0];
lines.push(`race: ${first.status === 'OK' ? 'resolved' : 'rejected'} at ${first.d} by ${first.i}`);
const ok = tasks.filter((t) => t.status === 'OK').length;
lines.push(`allSettled: ${Math.max(...tasks.map((t) => t.d))} ok=${ok} fail=${n - ok}`);
console.log(lines.join('\\n'));
''')

X('Lấy giá trị theo đường dẫn',
  ['Tách đường dẫn thành các bước: tên khóa (cho đối tượng) và chỉ số trong ngoặc vuông (cho mảng).',
   'Đi từng bước từ đối tượng gốc; nếu bước không hợp lệ (sai loại, khóa không có, chỉ số ngoài phạm vi) thì kết quả là undefined.',
   'Dùng biểu thức chính quy để tách: tên khóa là [A-Za-z_][A-Za-z0-9_]*, chỉ số là \\[(\\d+)\\]. In giá trị bằng JSON gọn; null vẫn là giá trị hợp lệ.'],
  'Tách đường dẫn bằng regex, đi dần xuống và dừng với undefined khi gặp bước sai.',
  '''
import json
import re
import sys

lines = sys.stdin.read().split('\\n')
root = json.loads(lines[0])
q = int(lines[1])
out = []
for path in lines[2:2 + q]:
    steps = [m.group(1) if m.group(1) is not None else int(m.group(2)) for m in re.finditer(r'([A-Za-z_][A-Za-z0-9_]*)|\\[(\\d+)\\]', path)]
    cur, found = root, True
    for step in steps:
        if isinstance(step, int):
            if isinstance(cur, list) and step < len(cur):
                cur = cur[step]
            else:
                found = False
                break
        elif isinstance(cur, dict) and step in cur:
            cur = cur[step]
        else:
            found = False
            break
    out.append(json.dumps(cur, separators=(',', ':'), ensure_ascii=False) if found else 'undefined')
print('\\n'.join(out))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const root = JSON.parse(L[0]);
const q = Number(L[1]);
const out = [];
for (let k = 0; k < q; k++) {
  const steps = [...L[2 + k].matchAll(/([A-Za-z_][A-Za-z0-9_]*)|\\[(\\d+)\\]/g)].map((m) => (m[1] !== undefined ? m[1] : Number(m[2])));
  let cur = root, found = true;
  for (const step of steps) {
    if (typeof step === 'number') {
      if (Array.isArray(cur) && step < cur.length) cur = cur[step];
      else { found = false; break; }
    } else if (cur !== null && typeof cur === 'object' && !Array.isArray(cur) && Object.hasOwn(cur, step)) cur = cur[step];
    else { found = false; break; }
  }
  out.push(found ? JSON.stringify(cur) : 'undefined');
}
console.log(out.join('\\n'));
''')

X('Thứ tự tải module và vòng phụ thuộc',
  ['Đây là bài sắp xếp tô pô: module phải được tải sau mọi module mà nó import.',
   'Dùng thuật toán Kahn: tính số phụ thuộc chưa tải của mỗi module, lần lượt lấy các module đã sẵn sàng (không còn phụ thuộc).',
   'Muốn thứ tự nhỏ nhất theo từ điển thì luôn lấy module sẵn sàng có tên nhỏ nhất (min-heap). Nếu cuối cùng còn module chưa tải thì có vòng phụ thuộc: in CYCLE.'],
  'Kahn với min-heap theo tên: lấy module nhỏ nhất đã sẵn sàng, giảm số phụ thuộc của các module import nó.',
  '''
import heapq
import sys

lines = sys.stdin.read().split('\\n')
n, m = map(int, lines[0].split())
names = lines[1].split()
need = {x: set() for x in names}
users = {x: [] for x in names}
for i in range(m):
    a, b = lines[2 + i].split()
    if b not in need[a]:
        need[a].add(b)
        users[b].append(a)
pending = {x: len(need[x]) for x in names}
heap = [x for x in names if pending[x] == 0]
heapq.heapify(heap)
order = []
while heap:
    x = heapq.heappop(heap)
    order.append(x)
    for y in users[x]:
        pending[y] -= 1
        if pending[y] == 0:
            heapq.heappush(heap, y)
print(' '.join(order) if len(order) == n else 'CYCLE')
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [n, m] = L[0].split(' ').map(Number);
const names = L[1].split(' ');
const need = new Map(names.map((x) => [x, new Set()]));
const users = new Map(names.map((x) => [x, []]));
for (let i = 0; i < m; i++) {
  const [a, b] = L[2 + i].split(' ');
  if (!need.get(a).has(b)) { need.get(a).add(b); users.get(b).push(a); }
}
const pending = new Map(names.map((x) => [x, need.get(x).size]));
const heap = [];
const less = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const push = (x) => {
  heap.push(x);
  let i = heap.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (less(heap[p], heap[i]) <= 0) break;
    [heap[p], heap[i]] = [heap[i], heap[p]];
    i = p;
  }
};
const pop = () => {
  const top = heap[0], last = heap.pop();
  if (heap.length) {
    heap[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let s = i;
      if (l < heap.length && less(heap[l], heap[s]) < 0) s = l;
      if (r < heap.length && less(heap[r], heap[s]) < 0) s = r;
      if (s === i) break;
      [heap[s], heap[i]] = [heap[i], heap[s]];
      i = s;
    }
  }
  return top;
};
for (const x of names) if (pending.get(x) === 0) push(x);
const order = [];
while (heap.length) {
  const x = pop();
  order.push(x);
  for (const y of users.get(x)) {
    pending.set(y, pending.get(y) - 1);
    if (pending.get(y) === 0) push(y);
  }
}
console.log(order.length === n ? order.join(' ') : 'CYCLE');
''')

X('Máy tính biểu thức',
  ['Phép nhân và chia được tính trước phép cộng và trừ; ngoặc đổi thứ tự tính.',
   'Viết bộ phân tích đệ quy theo ba mức: expr (cộng trừ) gọi term (nhân chia), term gọi primary (số, ngoặc, dấu âm đứng trước).',
   'Chia nguyên làm tròn về 0: tính trên giá trị tuyệt đối rồi gán dấu (hoặc Math.trunc trong JavaScript). Dùng chỉ số vị trí để duyệt chuỗi một lần.'],
  'Bộ phân tích đệ quy đi xuống (recursive descent) với ba mức ưu tiên; chia nguyên cắt về 0.',
  '''
import sys

text = sys.stdin.read().split('\\n')[0]
pos = 0


def skip():
    global pos
    while pos < len(text) and text[pos] == ' ':
        pos += 1


def primary():
    global pos
    skip()
    if text[pos] == '(':
        pos += 1
        value = expr()
        skip()
        pos += 1
        return value
    if text[pos] == '-':
        pos += 1
        return -primary()
    start = pos
    while pos < len(text) and text[pos].isdigit():
        pos += 1
    return int(text[start:pos])


def term():
    global pos
    value = primary()
    while True:
        skip()
        if pos < len(text) and text[pos] in '*/':
            op = text[pos]
            pos += 1
            other = primary()
            if op == '*':
                value *= other
            else:
                q = abs(value) // abs(other)
                value = q if (value >= 0) == (other >= 0) else -q
        else:
            return value


def expr():
    global pos
    value = term()
    while True:
        skip()
        if pos < len(text) and text[pos] in '+-':
            op = text[pos]
            pos += 1
            other = term()
            value = value + other if op == '+' else value - other
        else:
            return value


print(expr())
''',
  '''
const s = require('fs').readFileSync(0, 'utf8').split('\\n')[0];
const tokens = s.match(/\\d+|[-+*/()]/g);
let pos = 0;
function primary() {
  const t = tokens[pos++];
  if (t === '(') { const v = expr(); pos++; return v; }
  if (t === '-') return -primary();
  return Number(t);
}
function term() {
  let v = primary();
  while (tokens[pos] === '*' || tokens[pos] === '/') {
    const op = tokens[pos++];
    const w = primary();
    v = op === '*' ? v * w : Math.trunc(v / w);
  }
  return v;
}
function expr() {
  let v = term();
  while (tokens[pos] === '+' || tokens[pos] === '-') {
    const op = tokens[pos++];
    const w = term();
    v = op === '+' ? v + w : v - w;
  }
  return v;
}
console.log(String(expr()));
''')
