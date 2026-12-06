"""Hints and sample solutions for the data-structure problems, keyed by problem title."""
from extras_arrays import X, EXTRAS  # noqa: F401

X('Valid Parentheses',
  ['Mỗi ngoặc đóng phải khớp với ngoặc mở gần nhất chưa được đóng.',
   'Dùng một stack: gặp ngoặc mở thì đẩy vào, gặp ngoặc đóng thì lấy đỉnh stack ra so khớp.',
   'Nếu stack rỗng khi gặp ngoặc đóng, hoặc cuối chuỗi stack còn phần tử, thì không hợp lệ. O(n).'],
  'Stack lưu các ngoặc mở chưa đóng; mỗi ngoặc đóng phải khớp với đỉnh stack.',
  '''
import sys

s = sys.stdin.read().split('\\n')[0]
pairs = {')': '(', ']': '[', '}': '{'}
stack = []
ok = True
for c in s:
    if c in '([{':
        stack.append(c)
    elif not stack or stack.pop() != pairs[c]:
        ok = False
        break
print('YES' if ok and not stack else 'NO')
''',
  '''
const s = require('fs').readFileSync(0, 'utf8').split('\\n')[0];
const pairs = { ')': '(', ']': '[', '}': '{' };
const stack = [];
let ok = true;
for (const c of s) {
  if ('([{'.includes(c)) stack.push(c);
  else if (stack.pop() !== pairs[c]) { ok = false; break; }
}
console.log(ok && stack.length === 0 ? 'YES' : 'NO');
''')

X('Stack hỗ trợ lấy giá trị nhỏ nhất',
  ['Duyệt cả stack để tìm min cho mỗi truy vấn sẽ chậm; cần biết min tại mọi thời điểm ngay lập tức.',
   'Mỗi lần push, lưu kèm giá trị nhỏ nhất của stack tại thời điểm đó (min của x và min trước đó).',
   'Khi pop, min trả về trạng thái trước tự nhiên vì thông tin nằm cùng phần tử. Mọi thao tác O(1).'],
  'Mỗi phần tử của stack lưu cặp (giá trị, min tính đến phần tử đó); min hiện tại là cặp ở đỉnh.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
stack = []
out = []
for line in lines[1:]:
    parts = line.split()
    if not parts:
        continue
    if parts[0] == 'push':
        x = int(parts[1])
        stack.append((x, min(x, stack[-1][1]) if stack else x))
    elif parts[0] == 'pop':
        stack.pop()
    else:
        out.append(stack[-1][1])
print('\\n'.join(map(str, out)))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const stack = [], out = [];
for (let i = 1; i < L.length; i++) {
  const p = L[i].split(' ');
  if (p[0] === 'push') {
    const x = Number(p[1]);
    stack.push([x, stack.length ? Math.min(x, stack[stack.length - 1][1]) : x]);
  } else if (p[0] === 'pop') stack.pop();
  else if (p[0] === 'min') out.push(stack[stack.length - 1][1]);
}
console.log(out.join('\\n'));
''')

X('Phần tử xuất hiện nhiều nhất',
  ['Cần đếm số lần xuất hiện của từng giá trị.',
   'Dùng bảng băm giá trị -> số lần; sau đó tìm số lần lớn nhất.',
   'Khi nhiều giá trị cùng số lần lớn nhất, chọn giá trị nhỏ nhất: so sánh theo cặp (số lần giảm dần, giá trị tăng dần). O(n).'],
  'Đếm bằng bảng băm rồi chọn giá trị có số lần lớn nhất, hòa thì lấy giá trị nhỏ hơn.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
count = {}
for x in map(int, lines[1].split()):
    count[x] = count.get(x, 0) + 1
print(min(count, key=lambda v: (-count[v], v)))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const count = new Map();
for (const x of L[1].split(' ').map(Number)) count.set(x, (count.get(x) || 0) + 1);
let best = null;
for (const [v, c] of count) {
  if (best === null || c > count.get(best) || (c === count.get(best) && v < best)) best = v;
}
console.log(best);
''')

X('Phần tử lặp đầu tiên',
  ['"Lặp đầu tiên" nghĩa là phần tử đầu tiên khi duyệt từ trái sang mà giá trị của nó đã xuất hiện trước đó.',
   'Giữ một tập hợp các giá trị đã gặp khi duyệt.',
   'Với mỗi phần tử, nếu đã có trong tập thì in ra và dừng; nếu duyệt hết không có thì in -1. O(n).'],
  'Tập hợp các giá trị đã gặp cho phép phát hiện lần lặp đầu tiên ngay khi duyệt.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
seen = set()
answer = -1
for x in map(int, lines[1].split()):
    if x in seen:
        answer = x
        break
    seen.add(x)
print(answer)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const seen = new Set();
let answer = -1;
for (const x of L[1].split(' ').map(Number)) {
  if (seen.has(x)) { answer = x; break; }
  seen.add(x);
}
console.log(answer);
''')

X('Mô phỏng hàng đợi',
  ['Hàng đợi lấy ra phần tử vào sớm nhất (FIFO), khác với stack.',
   'Dùng cấu trúc hỗ trợ thêm ở cuối và lấy ở đầu hiệu quả (deque trong Python, mảng kèm chỉ số đầu trong JavaScript).',
   'Nhớ trường hợp hàng đợi rỗng: dequeue và front in EMPTY, còn size in 0. Mỗi thao tác O(1).'],
  'Deque (hoặc mảng với con trỏ đầu) giúp enqueue và dequeue O(1).',
  '''
import sys
from collections import deque

lines = sys.stdin.read().split('\\n')
queue = deque()
out = []
for line in lines[1:]:
    parts = line.split()
    if not parts:
        continue
    if parts[0] == 'enqueue':
        queue.append(int(parts[1]))
    elif parts[0] == 'dequeue':
        out.append(str(queue.popleft()) if queue else 'EMPTY')
    elif parts[0] == 'front':
        out.append(str(queue[0]) if queue else 'EMPTY')
    else:
        out.append(str(len(queue)))
print('\\n'.join(out))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const queue = [];
let head = 0;
const out = [];
for (let i = 1; i < L.length; i++) {
  const p = L[i].split(' ');
  if (p[0] === 'enqueue') queue.push(p[1]);
  else if (p[0] === 'dequeue') out.push(head < queue.length ? queue[head++] : 'EMPTY');
  else if (p[0] === 'front') out.push(head < queue.length ? queue[head] : 'EMPTY');
  else if (p[0] === 'size') out.push(String(queue.length - head));
}
console.log(out.join('\\n'));
''')

X('Chiều cao của cây',
  ['Từ mảng cha, dựng danh sách con của mỗi nút để đi từ gốc xuống.',
   'Tìm nút gốc (p = 0) rồi duyệt cây, ghi lại độ sâu của từng nút; chiều cao là độ sâu lớn nhất.',
   'Cây có thể rất sâu nên dùng stack hoặc hàng đợi tự quản lý thay cho đệ quy. O(n).'],
  'Dựng danh sách con, duyệt từ gốc bằng stack và lấy độ sâu lớn nhất (đếm gốc là 1).',
  '''
import sys

lines = sys.stdin.read().split('\\n')
n = int(lines[0])
parent = [0] + list(map(int, lines[1].split()))
children = [[] for _ in range(n + 1)]
root = 0
for v in range(1, n + 1):
    if parent[v] == 0:
        root = v
    else:
        children[parent[v]].append(v)
best = 0
stack = [(root, 1)]
while stack:
    v, depth = stack.pop()
    best = max(best, depth)
    for c in children[v]:
        stack.append((c, depth + 1))
print(best)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const n = Number(L[0]);
const parent = [0, ...L[1].split(' ').map(Number)];
const children = Array.from({ length: n + 1 }, () => []);
let root = 0;
for (let v = 1; v <= n; v++) {
  if (parent[v] === 0) root = v;
  else children[parent[v]].push(v);
}
let best = 0;
const stack = [[root, 1]];
while (stack.length) {
  const [v, depth] = stack.pop();
  best = Math.max(best, depth);
  for (const c of children[v]) stack.push([c, depth + 1]);
}
console.log(best);
''')

X('Đếm thành phần liên thông',
  ['Mỗi thành phần liên thông là một nhóm đỉnh có đường đi tới nhau; đỉnh cô lập cũng là một thành phần.',
   'Có hai cách: duyệt BFS/DFS từ mỗi đỉnh chưa thăm, hoặc dùng Union-Find gộp hai đầu mỗi cạnh.',
   'Với Union-Find: bắt đầu có n thành phần, mỗi lần gộp thành công hai nhóm khác nhau thì giảm 1. Gần O(n + m).'],
  'Union-Find với nén đường đi; mỗi cạnh nối hai nhóm khác nhau làm số thành phần giảm một.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
n, m = map(int, lines[0].split())
parent = list(range(n + 1))


def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x


components = n
for i in range(m):
    u, v = map(int, lines[1 + i].split())
    a, b = find(u), find(v)
    if a != b:
        parent[a] = b
        components -= 1
print(components)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [n, m] = L[0].split(' ').map(Number);
const parent = Array.from({ length: n + 1 }, (_, i) => i);
const find = (x) => {
  while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; }
  return x;
};
let components = n;
for (let i = 1; i <= m; i++) {
  const [u, v] = L[i].split(' ').map(Number);
  const a = find(u), b = find(v);
  if (a !== b) { parent[a] = b; components--; }
}
console.log(components);
''')

X('Bộ nhớ đệm LRU',
  ['Cần biết khóa nào được dùng gần đây nhất và khóa nào lâu nhất, đồng thời tra cứu theo khóa nhanh.',
   'Kết hợp bảng băm với một danh sách có thứ tự theo thời gian dùng (OrderedDict trong Python, Map trong JavaScript giữ thứ tự chèn).',
   'Mỗi lần get hoặc put một khóa: chuyển nó về cuối (mới nhất). Khi vượt sức chứa, xóa khóa ở đầu (lâu nhất). Mọi thao tác O(1).'],
  'Cấu trúc có thứ tự: truy cập một khóa thì đưa về cuối; thêm quá sức chứa thì bỏ phần tử đầu tiên.',
  '''
import sys
from collections import OrderedDict

lines = sys.stdin.read().split('\\n')
cap, q = map(int, lines[0].split())
cache = OrderedDict()
out = []
for line in lines[1:1 + q]:
    parts = line.split()
    if parts[0] == 'put':
        key, value = int(parts[1]), int(parts[2])
        if key in cache:
            cache.move_to_end(key)
        cache[key] = value
        if len(cache) > cap:
            cache.popitem(last=False)
    else:
        key = int(parts[1])
        if key in cache:
            cache.move_to_end(key)
            out.append(cache[key])
        else:
            out.append(-1)
print('\\n'.join(map(str, out)))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [cap, q] = L[0].split(' ').map(Number);
const cache = new Map();
const out = [];
for (let i = 1; i <= q; i++) {
  const p = L[i].split(' ');
  const key = Number(p[1]);
  if (p[0] === 'put') {
    if (cache.has(key)) cache.delete(key);
    cache.set(key, Number(p[2]));
    if (cache.size > cap) cache.delete(cache.keys().next().value);
  } else if (cache.has(key)) {
    const value = cache.get(key);
    cache.delete(key);
    cache.set(key, value);
    out.push(value);
  } else out.push(-1);
}
console.log(out.join('\\n'));
''')

X('Đường đi ngắn nhất trên lưới',
  ['Mỗi bước đi có chi phí như nhau (1 bước), nên bài toán là tìm đường ngắn nhất trên đồ thị không trọng số.',
   'Dùng BFS (hàng đợi) bắt đầu từ ô trên cùng bên trái; BFS thăm các ô theo thứ tự tăng dần số bước.',
   'Lưu khoảng cách của từng ô, chỉ đi vào ô trống chưa thăm. Nếu ô xuất phát hoặc đích là tường thì in -1. O(r x c).'],
  'BFS trên lưới theo bốn hướng, lưu số bước tới mỗi ô; đáp án là khoảng cách tới ô cuối.',
  '''
import sys
from collections import deque

lines = sys.stdin.read().split('\\n')
r, c = map(int, lines[0].split())
grid = lines[1:1 + r]
dist = {}
if grid[0][0] == '.' and grid[r - 1][c - 1] == '.':
    dist[(0, 0)] = 0
queue = deque(dist)
while queue:
    x, y = queue.popleft()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < r and 0 <= ny < c and grid[nx][ny] == '.' and (nx, ny) not in dist:
            dist[(nx, ny)] = dist[(x, y)] + 1
            queue.append((nx, ny))
print(dist.get((r - 1, c - 1), -1))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [r, c] = L[0].split(' ').map(Number);
const grid = L.slice(1, 1 + r);
const dist = Array.from({ length: r }, () => new Array(c).fill(-1));
const queue = [];
if (grid[0][0] === '.' && grid[r - 1][c - 1] === '.') { dist[0][0] = 0; queue.push([0, 0]); }
for (let head = 0; head < queue.length; head++) {
  const [x, y] = queue[head];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && nx < r && ny >= 0 && ny < c && grid[nx][ny] === '.' && dist[nx][ny] < 0) {
      dist[nx][ny] = dist[x][y] + 1;
      queue.push([nx, ny]);
    }
  }
}
console.log(dist[r - 1][c - 1]);
''')

X('Đường đi ngắn nhất có trọng số',
  ['Trọng số khác nhau và không âm nên BFS thường không đủ; cần thuật toán Dijkstra.',
   'Giữ khoảng cách tốt nhất tới mỗi đỉnh và một hàng đợi ưu tiên (min-heap) theo khoảng cách; luôn xử lý đỉnh gần nguồn nhất.',
   'Với mỗi cạnh u -> v, nếu dist[u] + w < dist[v] thì cập nhật và đẩy vào heap. Bỏ qua phần tử heap đã cũ. O((n + m) log n).'],
  'Dijkstra với min-heap: mỗi lần lấy đỉnh có khoảng cách nhỏ nhất rồi nới lỏng (relax) các cạnh ra.',
  '''
import heapq
import sys

lines = sys.stdin.read().split('\\n')
n, m, s, t = map(int, lines[0].split())
graph = [[] for _ in range(n + 1)]
for i in range(m):
    u, v, w = map(int, lines[1 + i].split())
    graph[u].append((v, w))
INF = float('inf')
dist = [INF] * (n + 1)
dist[s] = 0
heap = [(0, s)]
while heap:
    d, u = heapq.heappop(heap)
    if d > dist[u]:
        continue
    for v, w in graph[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(heap, (dist[v], v))
print(dist[t] if dist[t] != INF else -1)
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [n, m, s, t] = L[0].split(' ').map(Number);
const graph = Array.from({ length: n + 1 }, () => []);
for (let i = 1; i <= m; i++) {
  const [u, v, w] = L[i].split(' ').map(Number);
  graph[u].push([v, w]);
}
class MinHeap {
  constructor() { this.a = []; }
  push(item) {
    const a = this.a;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        let l = 2 * i + 1, r = l + 1, s = i;
        if (l < a.length && a[l][0] < a[s][0]) s = l;
        if (r < a.length && a[r][0] < a[s][0]) s = r;
        if (s === i) break;
        [a[s], a[i]] = [a[i], a[s]];
        i = s;
      }
    }
    return top;
  }
  get size() { return this.a.length; }
}
const dist = new Array(n + 1).fill(Infinity);
dist[s] = 0;
const heap = new MinHeap();
heap.push([0, s]);
while (heap.size) {
  const [d, u] = heap.pop();
  if (d > dist[u]) continue;
  for (const [v, w] of graph[u]) {
    if (d + w < dist[v]) { dist[v] = d + w; heap.push([dist[v], v]); }
  }
}
console.log(dist[t] === Infinity ? -1 : dist[t]);
''')

X('Kết nối động với Union-Find',
  ['Cần gộp nhóm và kiểm tra hai phần tử cùng nhóm rất nhiều lần.',
   'Dùng Union-Find (DSU): mỗi nhóm là một cây với một đại diện (gốc); find trả về gốc, union nối hai gốc.',
   'Tăng tốc bằng nén đường đi trong find và nối cây nhỏ vào cây lớn. Mỗi thao tác gần như O(1).'],
  'DSU với nén đường đi và gộp theo kích thước; connected so sánh gốc của hai phần tử.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
n, q = map(int, lines[0].split())
parent = list(range(n + 1))
size = [1] * (n + 1)


def find(x):
    root = x
    while parent[root] != root:
        root = parent[root]
    while parent[x] != root:
        parent[x], x = root, parent[x]
    return root


out = []
for line in lines[1:1 + q]:
    kind, a, b = line.split()
    ra, rb = find(int(a)), find(int(b))
    if kind == 'union':
        if ra != rb:
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
    else:
        out.append('YES' if ra == rb else 'NO')
print('\\n'.join(out))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [n, q] = L[0].split(' ').map(Number);
const parent = Array.from({ length: n + 1 }, (_, i) => i);
const size = new Array(n + 1).fill(1);
const find = (x) => {
  let root = x;
  while (parent[root] !== root) root = parent[root];
  while (parent[x] !== root) { const next = parent[x]; parent[x] = root; x = next; }
  return root;
};
const out = [];
for (let i = 1; i <= q; i++) {
  const [kind, a, b] = L[i].split(' ');
  let ra = find(Number(a)), rb = find(Number(b));
  if (kind === 'union') {
    if (ra !== rb) {
      if (size[ra] < size[rb]) [ra, rb] = [rb, ra];
      parent[rb] = ra;
      size[ra] += size[rb];
    }
  } else out.push(ra === rb ? 'YES' : 'NO');
}
console.log(out.join('\\n'));
''')

X('Trung vị của luồng số',
  ['Sau mỗi lần thêm số, cần trung vị (phần tử giữa bên trái nếu số lượng chẵn) của tất cả số đã có.',
   'Sắp xếp lại toàn bộ sau mỗi lần thêm sẽ chậm. Hãy giữ hai nửa: nửa nhỏ (max-heap) và nửa lớn (min-heap), cân bằng kích thước.',
   'Trung vị là đỉnh của nửa nhỏ nếu nửa nhỏ không ít hơn nửa lớn. Mỗi lần thêm O(log n).'],
  'Hai heap: nửa nhỏ lưu số âm để dùng min-heap như max-heap; luôn giữ len(nhỏ) bằng len(lớn) hoặc hơn 1.',
  '''
import heapq
import sys

lines = sys.stdin.read().split('\\n')
a = list(map(int, lines[1].split()))
low, high = [], []
out = []
for x in a:
    if not low or x <= -low[0]:
        heapq.heappush(low, -x)
    else:
        heapq.heappush(high, x)
    if len(low) > len(high) + 1:
        heapq.heappush(high, -heapq.heappop(low))
    elif len(high) > len(low):
        heapq.heappush(low, -heapq.heappop(high))
    out.append(-low[0])
print(*out)
''',
  '''
// Với n <= 10^4, chèn vào mảng đã sắp xếp bằng tìm kiếm nhị phân là đủ nhanh.
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const a = L[1].split(' ').map(Number);
const sorted = [];
const out = [];
for (const x of a) {
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  sorted.splice(lo, 0, x);
  out.push(sorted[(sorted.length - 1) >> 1]);
}
console.log(out.join(' '));
''')

X('Cập nhật điểm và truy vấn tổng đoạn',
  ['Tính tổng đoạn bằng vòng lặp là O(n) mỗi truy vấn, còn tổng tiền tố lại phải dựng lại sau mỗi cập nhật.',
   'Dùng cây Fenwick (Binary Indexed Tree): cho phép cập nhật một điểm và lấy tổng tiền tố đều trong O(log n).',
   'Cập nhật a_i = x tương đương cộng (x - a_i) vào vị trí i. Tổng đoạn [l, r] = prefix(r) - prefix(l - 1).'],
  'Cây Fenwick lưu tổng các đoạn có độ dài là lũy thừa của 2; thao tác duyệt theo bit thấp nhất.',
  '''
import sys

lines = sys.stdin.read().split('\\n')
n, q = map(int, lines[0].split())
a = [0] + list(map(int, lines[1].split()))
tree = [0] * (n + 1)


def add(i, delta):
    while i <= n:
        tree[i] += delta
        i += i & -i


def prefix(i):
    total = 0
    while i > 0:
        total += tree[i]
        i -= i & -i
    return total


for i in range(1, n + 1):
    add(i, a[i])
out = []
for line in lines[2:2 + q]:
    p = line.split()
    if p[0] == 'update':
        i, x = int(p[1]), int(p[2])
        add(i, x - a[i])
        a[i] = x
    else:
        out.append(prefix(int(p[2])) - prefix(int(p[1]) - 1))
print('\\n'.join(map(str, out)))
''',
  '''
const L = require('fs').readFileSync(0, 'utf8').split('\\n');
const [n, q] = L[0].split(' ').map(Number);
const a = [0, ...L[1].split(' ').map(Number)];
const tree = new Array(n + 1).fill(0);
const add = (i, delta) => { for (; i <= n; i += i & -i) tree[i] += delta; };
const prefix = (i) => { let total = 0; for (; i > 0; i -= i & -i) total += tree[i]; return total; };
for (let i = 1; i <= n; i++) add(i, a[i]);
const out = [];
for (let k = 0; k < q; k++) {
  const p = L[2 + k].split(' ');
  if (p[0] === 'update') {
    const i = Number(p[1]), x = Number(p[2]);
    add(i, x - a[i]);
    a[i] = x;
  } else out.push(prefix(Number(p[2])) - prefix(Number(p[1]) - 1));
}
console.log(out.join('\\n'));
''')
