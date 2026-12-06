import heapq
from collections import OrderedDict, deque

from common import P, PROBLEMS, ints, rng

T = 'Cấu trúc dữ liệu'


# ---------------------------------------------------------------- EASY
def stack_min(s):
    stack, out = [], []
    for line in s.split('\n')[1:]:
        p = line.split()
        if p[0] == 'push':
            x = int(p[1])
            stack.append((x, min(x, stack[-1][1]) if stack else x))
        elif p[0] == 'pop':
            stack.pop()
        else:
            out.append(str(stack[-1][1]))
    return '\n'.join(out)


def stack_min_brute(s):
    stack, out = [], []
    for line in s.split('\n')[1:]:
        p = line.split()
        if p[0] == 'push':
            stack.append(int(p[1]))
        elif p[0] == 'pop':
            stack.pop()
        else:
            out.append(str(min(stack)))
    return '\n'.join(out)


def gen_stack_min():
    r = rng('sm')
    tests = ['3\npush 5\nmin\nmin', '5\npush 3\npush 1\nmin\npop\nmin', '6\npush -2\npush -2\npop\nmin\npush 7\nmin']
    for q in (20, 300, 3000, 6000):
        lines, size, has_min = [], 0, False
        for _ in range(q):
            c = r.random()
            if size and c < 0.3:
                lines.append('pop')
                size -= 1
            elif size and c < 0.55:
                lines.append('min')
                has_min = True
            else:
                lines.append(f'push {r.randint(-10**6, 10**6)}')
                size += 1
        if not has_min:
            lines.append('min')
        if size == 0:
            lines.append('push 0')
            lines.append('min')
        tests.append(f'{len(lines)}\n' + '\n'.join(lines))
    return tests


P(T, 'EASY', 'Stack hỗ trợ lấy giá trị nhỏ nhất',
  'Cài đặt một stack hỗ trợ ba thao tác: push x (thêm x lên đỉnh), pop (bỏ phần tử ở đỉnh) và min (in giá trị nhỏ nhất đang có trong stack). Thao tác pop và min chỉ xuất hiện khi stack không rỗng.\n\nĐầu vào: dòng 1 là q; q dòng tiếp theo mỗi dòng là một thao tác.\nĐầu ra: với mỗi thao tác min, in kết quả trên một dòng (ít nhất có một thao tác min).',
  '1 <= q <= 10^4; |x| <= 10^9. Mỗi thao tác cần chạy nhanh (không duyệt cả stack).',
  stack_min, [('5\npush 3\npush 1\nmin\npop\nmin', '1\n3'), ('3\npush 5\npush 5\nmin', '5')], gen_stack_min(), brute=stack_min_brute)


def most_frequent(s):
    a = list(map(int, s.split('\n')[1].split()))
    cnt = {}
    for x in a:
        cnt[x] = cnt.get(x, 0) + 1
    best = max(cnt.values())
    return str(min(k for k, v in cnt.items() if v == best))


def gen_mf():
    r = rng('mf')
    tests = ['1\n9', '4\n2 2 1 1', '6\n-1 -1 5 5 5 -1', '5\n1 2 3 4 5']
    for n, lo, hi in [(30, 0, 5), (500, -20, 20), (5000, -1000, 1000), (9000, 0, 3)]:
        tests.append(f'{n}\n{ints([r.randint(lo, hi) for _ in range(n)])}')
    return tests


P(T, 'EASY', 'Phần tử xuất hiện nhiều nhất',
  'Cho mảng n số nguyên. In ra giá trị xuất hiện nhiều lần nhất trong mảng. Nếu có nhiều giá trị cùng số lần xuất hiện lớn nhất, in giá trị nhỏ nhất trong số đó.\n\nĐầu vào: dòng 1 là n, dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= n <= 10^4; |a_i| <= 10^9.',
  most_frequent, [('7\n1 3 3 2 2 2 3', '2'), ('4\n5 5 7 7', '5')], gen_mf())


def first_repeat(s):
    seen = set()
    for x in map(int, s.split('\n')[1].split()):
        if x in seen:
            return str(x)
        seen.add(x)
    return '-1'


def gen_fr():
    r = rng('fr')
    tests = ['1\n4', '5\n1 2 3 4 5', '6\n2 1 3 1 2 3', '4\n7 7 7 7']
    for n, lo, hi in [(25, 0, 40), (500, 0, 10**6), (5000, 0, 10**9), (8000, 0, 10**9)]:
        a = r.sample(range(lo, hi + 1), min(n, 8000)) if n > 1000 and hi > 10**5 else [r.randint(lo, hi) for _ in range(n)]
        tests.append(f'{len(a)}\n{ints(a)}')
    return tests


P(T, 'EASY', 'Phần tử lặp đầu tiên',
  'Cho mảng n số nguyên. Duyệt mảng từ trái sang phải, in ra giá trị đầu tiên mà đã xuất hiện trước đó (tức là phần tử thứ hai trở đi của một giá trị đã gặp, sớm nhất theo vị trí). Nếu mọi phần tử đều phân biệt, in -1.\n\nĐầu vào: dòng 1 là n, dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= n <= 10^4; 0 <= a_i <= 10^9.',
  first_repeat, [('6\n2 1 3 1 2 3', '1'), ('3\n4 5 6', '-1')], gen_fr())


def queue_ops(s):
    q, out = deque(), []
    for line in s.split('\n')[1:]:
        p = line.split()
        if p[0] == 'enqueue':
            q.append(int(p[1]))
        elif p[0] == 'dequeue':
            out.append(str(q.popleft()) if q else 'EMPTY')
        elif p[0] == 'front':
            out.append(str(q[0]) if q else 'EMPTY')
        else:
            out.append(str(len(q)))
    return '\n'.join(out)


def gen_queue():
    r = rng('qo')
    tests = ['3\ndequeue\nfront\nsize', '6\nenqueue 1\nenqueue 2\nfront\ndequeue\nsize\ndequeue']
    for q in (30, 500, 3000, 6000):
        lines = []
        for _ in range(q):
            c = r.random()
            lines.append(f'enqueue {r.randint(-10**9, 10**9)}' if c < 0.4 else 'dequeue' if c < 0.65 else 'front' if c < 0.85 else 'size')
        tests.append(f'{q}\n' + '\n'.join(lines))
    return tests


P(T, 'EASY', 'Mô phỏng hàng đợi',
  'Mô phỏng một hàng đợi (queue) rỗng ban đầu với bốn thao tác: enqueue x (thêm x vào cuối), dequeue (lấy phần tử ở đầu ra và in nó), front (in phần tử ở đầu mà không lấy ra), size (in số phần tử hiện có). Với dequeue và front khi hàng đợi rỗng, in EMPTY.\n\nĐầu vào: dòng 1 là q; q dòng tiếp theo mỗi dòng là một thao tác.\nĐầu ra: mỗi thao tác dequeue, front, size in một dòng kết quả theo thứ tự xuất hiện.',
  '1 <= q <= 10^4; |x| <= 10^9; có ít nhất một thao tác dequeue, front hoặc size.',
  queue_ops, [('4\nenqueue 5\nfront\ndequeue\ndequeue', '5\n5\nEMPTY'), ('2\nsize\nenqueue 1', '0')], gen_queue())


# ---------------------------------------------------------------- MEDIUM
def tree_height(s):
    l = s.split('\n')
    n = int(l[0])
    p = [0] + list(map(int, l[1].split()))
    kids = [[] for _ in range(n + 1)]
    root = 0
    for i in range(1, n + 1):
        if p[i] == 0:
            root = i
        else:
            kids[p[i]].append(i)
    best, stack = 0, [(root, 1)]
    while stack:
        v, d = stack.pop()
        best = max(best, d)
        for c in kids[v]:
            stack.append((c, d + 1))
    return str(best)


def random_tree(r, n, deep=False):
    labels = list(range(1, n + 1))
    r.shuffle(labels)
    parent = [0] * (n + 1)
    for i in range(1, n):
        j = i - 1 if deep and r.random() < 0.9 else r.randrange(0, i)
        parent[labels[i]] = labels[j]
    return parent[1:]


def gen_th():
    r = rng('th')
    tests = ['1\n0', '3\n0 1 1', '4\n2 0 2 3', '5\n0 1 2 3 4']
    for n, deep in [(30, False), (500, True), (5000, False), (9000, True)]:
        tests.append(f'{n}\n{ints(random_tree(r, n, deep))}')
    return tests


P(T, 'MEDIUM', 'Chiều cao của cây',
  'Cho một cây có gốc gồm n nút đánh số từ 1 đến n, mô tả bằng mảng cha: p_i là nút cha của nút i, riêng nút gốc có p_i = 0 (đúng một nút gốc). Chiều cao của cây là số nút trên đường đi dài nhất từ gốc xuống một nút lá.\n\nĐầu vào: dòng 1 là n, dòng 2 là n số p_1 đến p_n.\nĐầu ra: chiều cao của cây.',
  '1 <= n <= 10^4; dữ liệu luôn là một cây hợp lệ. Cây có thể rất sâu nên cần tránh đệ quy quá sâu.',
  tree_height, [('3\n0 1 1', '2'), ('5\n0 1 2 3 4', '5')], gen_th())


def components(s):
    l = s.split('\n')
    n, m = map(int, l[0].split())
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    comp = n
    for i in range(m):
        u, v = map(int, l[1 + i].split())
        a, b = find(u), find(v)
        if a != b:
            parent[a] = b
            comp -= 1
    return str(comp)


def components_bfs(s):
    l = s.split('\n')
    n, m = map(int, l[0].split())
    g = [[] for _ in range(n + 1)]
    for i in range(m):
        u, v = map(int, l[1 + i].split())
        g[u].append(v)
        g[v].append(u)
    seen, comp = [False] * (n + 1), 0
    for st in range(1, n + 1):
        if not seen[st]:
            comp += 1
            dq = deque([st])
            seen[st] = True
            while dq:
                x = dq.popleft()
                for y in g[x]:
                    if not seen[y]:
                        seen[y] = True
                        dq.append(y)
    return str(comp)


def gen_cc():
    r = rng('cc')
    tests = ['1 0', '4 2\n1 2\n3 4', '5 4\n1 2\n2 3\n3 1\n4 5', '3 3\n1 1\n2 2\n3 3']
    for n, m in [(20, 12), (300, 200), (3000, 2000), (6000, 7000)]:
        edges = [f'{r.randint(1, n)} {r.randint(1, n)}' for _ in range(m)]
        tests.append(f'{n} {m}\n' + '\n'.join(edges))
    return tests


P(T, 'MEDIUM', 'Đếm thành phần liên thông',
  'Cho đồ thị vô hướng gồm n đỉnh (đánh số từ 1) và m cạnh. Đếm số thành phần liên thông của đồ thị (đỉnh không có cạnh nào cũng tính là một thành phần).\n\nĐầu vào: dòng 1 là n và m; m dòng tiếp theo mỗi dòng gồm hai đỉnh u v của một cạnh (có thể có cạnh lặp và khuyên).\nĐầu ra: số thành phần liên thông.',
  '1 <= n <= 10^4; 0 <= m <= 10^4.',
  components, [('4 2\n1 2\n3 4', '2'), ('5 4\n1 2\n2 3\n3 1\n4 5', '2')], gen_cc(), brute=components_bfs)


def lru(s):
    l = s.split('\n')
    cap, q = map(int, l[0].split())
    cache, out = OrderedDict(), []
    for line in l[1:1 + q]:
        p = line.split()
        if p[0] == 'put':
            k, v = int(p[1]), int(p[2])
            if k in cache:
                cache.move_to_end(k)
            cache[k] = v
            if len(cache) > cap:
                cache.popitem(last=False)
        else:
            k = int(p[1])
            if k in cache:
                cache.move_to_end(k)
                out.append(str(cache[k]))
            else:
                out.append('-1')
    return '\n'.join(out)


def lru_brute(s):
    l = s.split('\n')
    cap, q = map(int, l[0].split())
    order, store, out = [], {}, []
    for line in l[1:1 + q]:
        p = line.split()
        if p[0] == 'put':
            k, v = int(p[1]), int(p[2])
            if k in store:
                order.remove(k)
            elif len(order) == cap:
                del store[order.pop(0)]
            order.append(k)
            store[k] = v
        else:
            k = int(p[1])
            if k in store:
                order.remove(k)
                order.append(k)
                out.append(str(store[k]))
            else:
                out.append('-1')
    return '\n'.join(out)


def gen_lru():
    r = rng('lru')
    tests = ['1 3\nget 1\nput 1 5\nget 1', '2 7\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2\nput 4 4\nget 1']
    for cap, q, keys in [(3, 40, 6), (10, 500, 25), (50, 4000, 120), (500, 5000, 800)]:
        lines = []
        for _ in range(q):
            k = r.randint(1, keys)
            lines.append(f'put {k} {r.randint(0, 10**9)}' if r.random() < 0.5 else f'get {k}')
        lines.append('get 1')
        tests.append(f'{cap} {len(lines)}\n' + '\n'.join(lines))
    return tests


P(T, 'MEDIUM', 'Bộ nhớ đệm LRU',
  'Cài đặt bộ nhớ đệm LRU (Least Recently Used) có sức chứa c. Thao tác put k v: ghi cặp (k, v); nếu k đã có thì cập nhật giá trị, và k trở thành khóa vừa dùng gần nhất; nếu thêm khóa mới làm vượt sức chứa thì xóa khóa ít được dùng gần đây nhất. Thao tác get k: in giá trị của k hoặc -1 nếu không có, và nếu có thì k trở thành khóa vừa dùng gần nhất.\n\nĐầu vào: dòng 1 là c và q; q dòng tiếp theo mỗi dòng là một thao tác.\nĐầu ra: mỗi thao tác get in một dòng (có ít nhất một get).',
  '1 <= c <= 1000; 1 <= q <= 10^4; 1 <= k <= 10^9; 0 <= v <= 10^9. Mỗi thao tác cần chạy nhanh.',
  lru, [('2 7\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2\nput 4 4\nget 1', '1\n-1\n-1'), ('1 3\nget 1\nput 1 5\nget 1', '-1\n5')], gen_lru(), brute=lru_brute)


def grid_bfs(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    g = l[1:1 + r]
    if g[0][0] == '#' or g[r - 1][c - 1] == '#':
        return '-1'
    dist = [[-1] * c for _ in range(r)]
    dist[0][0] = 0
    dq = deque([(0, 0)])
    while dq:
        x, y = dq.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < r and 0 <= ny < c and g[nx][ny] == '.' and dist[nx][ny] < 0:
                dist[nx][ny] = dist[x][y] + 1
                dq.append((nx, ny))
    return str(dist[r - 1][c - 1])


def gen_grid():
    r = rng('grid')
    tests = ['1 1\n.', '2 2\n.#\n#.', '3 3\n...\n.#.\n...', '3 4\n.#..\n.#.#\n....']
    for h, w, p in [(8, 8, 0.25), (40, 60, 0.3), (120, 120, 0.2), (200, 150, 0.15), (150, 200, 0.45)]:
        g = [['#' if r.random() < p else '.' for _ in range(w)] for _ in range(h)]
        g[0][0] = g[h - 1][w - 1] = '.'
        tests.append(f'{h} {w}\n' + '\n'.join(''.join(row) for row in g))
    h, w = 60, 60
    snake = [['.'] * w for _ in range(h)]
    for i in range(1, h, 2):
        for j in range(w):
            snake[i][j] = '#'
        snake[i][w - 1 if (i // 2) % 2 == 0 else 0] = '.'
    tests.append(f'{h} {w}\n' + '\n'.join(''.join(row) for row in snake))
    return tests


P(T, 'MEDIUM', 'Đường đi ngắn nhất trên lưới',
  'Cho lưới r hàng c cột, mỗi ô là . (đi được) hoặc # (tường). Xuất phát từ ô trên cùng bên trái, mỗi bước đi sang một ô kề cạnh (trên, dưới, trái, phải) không phải tường. Tìm số bước ít nhất để đến ô dưới cùng bên phải, hoặc -1 nếu không thể.\n\nĐầu vào: dòng 1 là r và c; r dòng tiếp theo mỗi dòng gồm c ký tự . hoặc #.\nĐầu ra: một số nguyên.',
  '1 <= r, c <= 200. Nếu ô xuất phát hoặc ô đích là tường thì in -1.',
  grid_bfs, [('3 3\n...\n.#.\n...', '4'), ('2 2\n.#\n#.', '-1')], gen_grid())


# ---------------------------------------------------------------- HARD
INF = float('inf')


def dijkstra(s):
    l = s.split('\n')
    n, m, src, dst = map(int, l[0].split())
    g = [[] for _ in range(n + 1)]
    for i in range(m):
        u, v, w = map(int, l[1 + i].split())
        g[u].append((v, w))
    dist = [INF] * (n + 1)
    dist[src] = 0
    h = [(0, src)]
    while h:
        d, u = heapq.heappop(h)
        if d > dist[u]:
            continue
        for v, w in g[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(h, (d + w, v))
    return str(dist[dst] if dist[dst] != INF else -1)


def bellman(s):
    l = s.split('\n')
    n, m, src, dst = map(int, l[0].split())
    edges = [tuple(map(int, l[1 + i].split())) for i in range(m)]
    dist = [INF] * (n + 1)
    dist[src] = 0
    for _ in range(n):
        ch = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                ch = True
        if not ch:
            break
    return str(dist[dst] if dist[dst] != INF else -1)


def gen_dj():
    r = rng('dj')
    tests = ['1 0 1 1', '3 3 1 3\n1 2 4\n2 3 5\n1 3 10', '3 1 1 3\n1 2 1', '4 5 1 4\n1 2 1\n1 3 5\n2 3 1\n3 4 1\n2 4 10']
    for n, m, mw in [(8, 15, 9), (60, 200, 50), (1000, 3000, 10**6), (3000, 4000, 10**4)]:
        edges = [f'{r.randint(1, n)} {r.randint(1, n)} {r.randint(0, mw)}' for _ in range(m)]
        tests.append(f'{n} {m} 1 {n}\n' + '\n'.join(edges))
    return tests


P(T, 'HARD', 'Đường đi ngắn nhất có trọng số',
  'Cho đồ thị có hướng gồm n đỉnh (đánh số từ 1) và m cạnh, cạnh u -> v có trọng số w (không âm). Tìm tổng trọng số nhỏ nhất của một đường đi từ đỉnh s đến đỉnh t, hoặc -1 nếu không có đường đi.\n\nĐầu vào: dòng 1 là n, m, s, t; m dòng tiếp theo mỗi dòng gồm u, v, w.\nĐầu ra: một số nguyên.',
  '1 <= n <= 10^4; 0 <= m <= 2 x 10^4; 0 <= w <= 10^6. Có thể có cạnh lặp và khuyên.',
  dijkstra, [('3 3 1 3\n1 2 4\n2 3 5\n1 3 10', '9'), ('3 1 1 3\n1 2 1', '-1')], gen_dj(), brute=bellman)


def dsu_ops(s):
    l = s.split('\n')
    n, q = map(int, l[0].split())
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
    for line in l[1:1 + q]:
        t, a, b = line.split()
        a, b = int(a), int(b)
        if t == 'union':
            ra, rb = find(a), find(b)
            if ra != rb:
                if size[ra] < size[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                size[ra] += size[rb]
        else:
            out.append('YES' if find(a) == find(b) else 'NO')
    return '\n'.join(out)


def dsu_brute(s):
    l = s.split('\n')
    n, q = map(int, l[0].split())
    comp = list(range(n + 1))
    out = []
    for line in l[1:1 + q]:
        t, a, b = line.split()
        a, b = int(a), int(b)
        if t == 'union':
            ca, cb = comp[a], comp[b]
            if ca != cb:
                comp = [ca if x == cb else x for x in comp]
        else:
            out.append('YES' if comp[a] == comp[b] else 'NO')
    return '\n'.join(out)


def gen_dsu():
    r = rng('dsu')
    tests = ['2 2\nconnected 1 2\nunion 1 2', '3 4\nunion 1 2\nconnected 1 2\nconnected 2 3\nconnected 3 3']
    for n, q in [(10, 30), (100, 400), (2000, 3000), (5000, 5000)]:
        lines = []
        for _ in range(q):
            lines.append(f"{'union' if r.random() < 0.45 else 'connected'} {r.randint(1, n)} {r.randint(1, n)}")
        lines.append('connected 1 1')
        tests.append(f'{n} {len(lines)}\n' + '\n'.join(lines))
    return tests


P(T, 'HARD', 'Kết nối động với Union-Find',
  'Có n đối tượng đánh số từ 1, ban đầu mỗi đối tượng thuộc một nhóm riêng. Thao tác union a b gộp nhóm chứa a và nhóm chứa b. Thao tác connected a b: in YES nếu a và b cùng nhóm, ngược lại in NO.\n\nĐầu vào: dòng 1 là n và q; q dòng tiếp theo mỗi dòng là một thao tác.\nĐầu ra: mỗi thao tác connected in một dòng (có ít nhất một thao tác connected).',
  '1 <= n <= 10^4; 1 <= q <= 10^4.',
  dsu_ops, [('3 4\nunion 1 2\nconnected 1 2\nconnected 2 3\nconnected 3 3', 'YES\nNO\nYES'), ('2 2\nconnected 1 2\nunion 1 2', 'NO')], gen_dsu(), brute=dsu_brute)


def running_median(s):
    l = s.split('\n')
    a = list(map(int, l[1].split()))
    lo, hi, out = [], [], []
    for x in a:
        if not lo or x <= -lo[0]:
            heapq.heappush(lo, -x)
        else:
            heapq.heappush(hi, x)
        if len(lo) > len(hi) + 1:
            heapq.heappush(hi, -heapq.heappop(lo))
        elif len(hi) > len(lo):
            heapq.heappush(lo, -heapq.heappop(hi))
        out.append(-lo[0])
    return ints(out)


def running_median_brute(s):
    a = list(map(int, s.split('\n')[1].split()))
    out = []
    cur = []
    for x in a:
        cur.append(x)
        srt = sorted(cur)
        out.append(srt[(len(srt) - 1) // 2])
    return ints(out)


def gen_rm():
    r = rng('rm')
    tests = ['1\n5', '4\n2 1 5 7', '6\n3 3 3 1 1 1', '5\n-1 -2 -3 -4 -5']
    for n, lo, hi in [(20, -9, 9), (300, -100, 100), (2500, -10**9, 10**9), (6000, 0, 10**5)]:
        tests.append(f'{n}\n{ints([r.randint(lo, hi) for _ in range(n)])}')
    return tests


P(T, 'HARD', 'Trung vị của luồng số',
  'Các số nguyên a_1, a_2, ..., a_n lần lượt được đưa vào. Sau khi đưa vào mỗi số, hãy in trung vị của tất cả các số đã có: sắp xếp các số đã có tăng dần, trung vị là phần tử ở vị trí giữa; nếu có số lượng chẵn các số thì lấy phần tử ở vị trí giữa bên trái (phần tử thứ k khi có 2k số).\n\nĐầu vào: dòng 1 là n, dòng 2 là n số nguyên.\nĐầu ra: n số cách nhau một dấu cách, số thứ i là trung vị sau khi đưa vào a_i.',
  '1 <= n <= 10^4; |a_i| <= 10^9. Cần xử lý nhanh mỗi lần đưa số vào (ví dụ dùng hai heap).',
  running_median, [('4\n2 1 5 7', '2 1 2 2'), ('3\n3 3 1', '3 3 3')], gen_rm(), brute=running_median_brute)


def fenwick(s):
    l = s.split('\n')
    n, q = map(int, l[0].split())
    a = [0] + list(map(int, l[1].split()))
    tree = [0] * (n + 1)

    def add(i, d):
        while i <= n:
            tree[i] += d
            i += i & -i

    def pref(i):
        t = 0
        while i > 0:
            t += tree[i]
            i -= i & -i
        return t

    for i in range(1, n + 1):
        add(i, a[i])
    out = []
    for line in l[2:2 + q]:
        p = line.split()
        if p[0] == 'update':
            i, x = int(p[1]), int(p[2])
            add(i, x - a[i])
            a[i] = x
        else:
            lo, hi = int(p[1]), int(p[2])
            out.append(str(pref(hi) - pref(lo - 1)))
    return '\n'.join(out)


def fenwick_brute(s):
    l = s.split('\n')
    n, q = map(int, l[0].split())
    a = [0] + list(map(int, l[1].split()))
    out = []
    for line in l[2:2 + q]:
        p = line.split()
        if p[0] == 'update':
            a[int(p[1])] = int(p[2])
        else:
            out.append(str(sum(a[int(p[1]):int(p[2]) + 1])))
    return '\n'.join(out)


def gen_fw():
    r = rng('fw')
    tests = ['1 2\n5\nsum 1 1\nupdate 1 9', '3 4\n1 2 3\nsum 1 3\nupdate 2 10\nsum 1 3\nsum 2 2']
    for n, q in [(10, 30), (200, 500), (2000, 3000), (3000, 3000)]:
        a = [r.randint(-10**6, 10**6) for _ in range(n)]
        ops = []
        for _ in range(q):
            if r.random() < 0.5:
                ops.append(f'update {r.randint(1, n)} {r.randint(-10**6, 10**6)}')
            else:
                x, y = sorted((r.randint(1, n), r.randint(1, n)))
                ops.append(f'sum {x} {y}')
        ops.append(f'sum 1 {n}')
        tests.append(f'{n} {len(ops)}\n{ints(a)}\n' + '\n'.join(ops))
    return tests


P(T, 'HARD', 'Cập nhật điểm và truy vấn tổng đoạn',
  'Cho mảng n số nguyên. Cần xử lý q thao tác: update i x (gán a_i = x) và sum l r (in tổng các phần tử từ vị trí l đến r, đánh số từ 1).\n\nĐầu vào: dòng 1 là n và q; dòng 2 là n số nguyên; q dòng tiếp theo mỗi dòng là một thao tác.\nĐầu ra: mỗi thao tác sum in một dòng (có ít nhất một thao tác sum).',
  '1 <= n, q <= 10^4; |a_i|, |x| <= 10^9. Mỗi thao tác cần xử lý nhanh hơn O(n) (ví dụ cây Fenwick).',
  fenwick, [('3 4\n1 2 3\nsum 1 3\nupdate 2 10\nsum 1 3\nsum 2 2', '6\n14\n10'), ('1 2\n5\nsum 1 1\nupdate 1 9', '5')], gen_fw(), brute=fenwick_brute)
