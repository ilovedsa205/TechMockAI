import heapq
from collections import deque
from itertools import combinations, permutations
from math import comb

from common import P, ints, rng

T = 'Đồ thị và cây'
MOD = 10**9 + 7
INF = float('inf')


# ---------------------------------------------------------------- helpers
def seven(tests):
    """Every problem keeps exactly 7 hidden tests, each small enough for the sandbox (<= 60000 characters)."""
    assert len(tests) == 7, len(tests)
    for t in tests:
        assert len(t) <= 60000, len(t)
    return tests


def graph_text(n, edges, tail=()):
    return '\n'.join([f'{n} {len(edges)}'] + [' '.join(map(str, e)) for e in edges] + list(tail))


def rand_edges(r, n, m):
    """m distinct undirected edges (no loops) on vertices 1..n in random order and orientation."""
    total = n * (n - 1) // 2
    m = min(m, total)
    if total <= 4 * m:
        pairs = [(u, v) for u in range(1, n + 1) for v in range(u + 1, n + 1)]
        chosen = r.sample(pairs, m)
    else:
        used = set()
        while len(used) < m:
            u, v = r.randint(1, n), r.randint(1, n)
            if u != v:
                used.add((min(u, v), max(u, v)))
        chosen = sorted(used)
        r.shuffle(chosen)
    return [(v, u) if r.random() < 0.5 else (u, v) for u, v in chosen]


def chain_edges(r, n):
    perm = r.sample(range(1, n + 1), n)
    return [(perm[i], perm[i + 1]) for i in range(n - 1)]


# ---------------------------------------------------------------- EASY 1: max degree
def max_degree(s):
    t = s.split()
    n, m = int(t[0]), int(t[1])
    deg = [0] * (n + 1)
    for i in range(m):
        deg[int(t[2 + 2 * i])] += 1
        deg[int(t[3 + 2 * i])] += 1
    d = max(deg[1:])
    return f'{deg.index(d, 1)} {d}'


def gen_max_degree():
    r = rng('g-maxdeg')
    star = [(7, v) for v in range(1, 11) if v != 7]
    k6 = [(u, v) for u in range(1, 7) for v in range(u + 1, 7)]
    return seven([
        '1 0',
        '2 1\n1 2',
        graph_text(10, star),
        graph_text(6, k6),
        graph_text(50, rand_edges(r, 50, 80)),
        graph_text(1000, rand_edges(r, 1000, 3000)),
        graph_text(5000, rand_edges(r, 5000, 5000)),
    ])


P(T, 'EASY', 'Đỉnh có bậc lớn nhất',
  'Cho đồ thị vô hướng đơn gồm n đỉnh (đánh số từ 1 đến n) và m cạnh, không có khuyên và không có cạnh lặp. Bậc của một đỉnh là số cạnh nối với nó. Tìm đỉnh có bậc lớn nhất; nếu có nhiều đỉnh cùng bậc lớn nhất thì chọn đỉnh có số hiệu nhỏ nhất.\n\nĐầu vào: dòng 1 là n và m; m dòng tiếp theo, mỗi dòng gồm hai số u v cho biết có cạnh nối u và v.\nĐầu ra: hai số nguyên "v d" cách nhau một dấu cách: đỉnh được chọn và bậc của nó.',
  '1 <= n <= 5000; 0 <= m <= 5000.',
  max_degree, [('5 4\n1 2\n1 3\n1 4\n4 5', '1 3'), ('4 2\n2 3\n3 4', '3 2'), ('3 1\n2 3', '2 1')], gen_max_degree())


# ---------------------------------------------------------------- binary tree helpers
def parse_tree(s):
    t = s.split()
    n = int(t[0])
    val, left, right = [0] * (n + 1), [0] * (n + 1), [0] * (n + 1)
    for i in range(1, n + 1):
        val[i], left[i], right[i] = int(t[3 * i - 2]), int(t[3 * i - 1]), int(t[3 * i])
    return n, val, left, right


def tree_text(val, left, right):
    """0-based arrays (child -1 = none) to the problem format (1-based, 0 = none)."""
    return str(len(val)) + '\n' + '\n'.join(f'{val[i]} {left[i] + 1} {right[i] + 1}' for i in range(len(val)))


def rand_binary(r, n, lo=-99, hi=99, deep=0.0):
    val = [r.randint(lo, hi) for _ in range(n)]
    left, right = [-1] * n, [-1] * n
    slots = [(0, 0), (0, 1)]
    for i in range(1, n):
        k = len(slots) - 1 if r.random() < deep else r.randrange(len(slots))
        slots[k], slots[-1] = slots[-1], slots[k]
        p, side = slots.pop()
        (right if side else left)[p] = i
        slots += [(i, 0), (i, 1)]
    return val, left, right


def chain_tree(r, n, side, lo=-99, hi=99):
    val = [r.randint(lo, hi) for _ in range(n)]
    left, right = [-1] * n, [-1] * n
    for i in range(n - 1):
        (left if side == 0 else right)[i] = i + 1
    return val, left, right


def mirrored(tree):
    val, left, right = tree
    return val[:], right[:], left[:]


def shift(arr, off):
    return [x + off if x >= 0 else -1 for x in arr]


def join_tree(root_val, a, b):
    """New root over subtrees a and b (b may be None)."""
    va, la, ra = a
    val, left, right = [root_val] + va, [1] + shift(la, 1), [-1] + shift(ra, 1)
    if b is not None:
        vb, lb, rb = b
        off = 1 + len(va)
        right[0] = off
        val += vb
        left += shift(lb, off)
        right += shift(rb, off)
    return val, left, right


def symmetric_tree(r, k, lo=-99, hi=99, deep=0.0):
    a = rand_binary(r, k, lo, hi, deep)
    return join_tree(r.randint(lo, hi), a, mirrored(a))


# ---------------------------------------------------------------- EASY 2: level order
def level_order(s):
    n, val, left, right = parse_tree(s)
    cur, out = [1], []
    while cur:
        out.append(' '.join(str(val[x]) for x in cur))
        nxt = []
        for x in cur:
            if left[x]:
                nxt.append(left[x])
            if right[x]:
                nxt.append(right[x])
        cur = nxt
    return '\n'.join(out)


def level_order_brute(s):
    n, val, left, right = parse_tree(s)
    levels = []
    stack = [(1, 0)]
    while stack:  # preorder (left before right) keeps each level in left-to-right order
        x, d = stack.pop()
        if d == len(levels):
            levels.append([])
        levels[d].append(val[x])
        if right[x]:
            stack.append((right[x], d + 1))
        if left[x]:
            stack.append((left[x], d + 1))
    return '\n'.join(' '.join(map(str, lv)) for lv in levels)


def gen_level_order():
    r = rng('g-level')
    return seven([
        tree_text([5], [-1], [-1]),
        tree_text(*chain_tree(r, 2, 1)),
        tree_text(*rand_binary(r, 12)),
        tree_text(*chain_tree(r, 300, 0, -10**6, 10**6)),
        tree_text(*rand_binary(r, 200, -10**6, 10**6)),
        tree_text(*rand_binary(r, 1200, -10**6, 10**6, deep=0.7)),
        tree_text(*rand_binary(r, 2000, -10**6, 10**6)),
    ])


P(T, 'EASY', 'Duyệt cây nhị phân theo từng tầng',
  'Cho một cây nhị phân gồm n nút đánh số từ 1 đến n, gốc là nút 1. Nút i chứa giá trị v_i và có con trái l_i, con phải r_i (giá trị 0 nghĩa là không có con). Hãy liệt kê giá trị các nút theo từng tầng: tầng 0 (gốc) trước, rồi tầng 1, ... và trong mỗi tầng đọc từ trái sang phải.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo, dòng thứ i gồm ba số v_i l_i r_i.\nĐầu ra: mỗi tầng một dòng, gồm các giá trị của tầng đó cách nhau một dấu cách.',
  '1 <= n <= 2000; |v_i| <= 10^6. Dữ liệu luôn là một cây nhị phân hợp lệ có gốc là nút 1.',
  level_order, [('5\n3 2 3\n9 0 0\n20 4 5\n15 0 0\n7 0 0', '3\n9 20\n15 7'), ('4\n1 2 3\n2 0 4\n3 0 0\n4 0 0', '1\n2 3\n4'), ('1\n-5 0 0', '-5')],
  gen_level_order(), brute=level_order_brute)


# ---------------------------------------------------------------- EASY 3: path exists
def reachable(s):
    t = s.split()
    n, m = int(t[0]), int(t[1])
    adj = [[] for _ in range(n + 1)]
    for i in range(m):
        u, v = int(t[2 + 2 * i]), int(t[3 + 2 * i])
        adj[u].append(v)
        adj[v].append(u)
    src, dst = int(t[2 + 2 * m]), int(t[3 + 2 * m])
    seen = [False] * (n + 1)
    seen[src] = True
    q = deque([src])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if not seen[v]:
                seen[v] = True
                q.append(v)
    return 'YES' if seen[dst] else 'NO'


def reachable_brute(s):
    t = s.split()
    n, m = int(t[0]), int(t[1])
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i in range(m):
        parent[find(int(t[2 + 2 * i]))] = find(int(t[3 + 2 * i]))
    return 'YES' if find(int(t[2 + 2 * m])) == find(int(t[3 + 2 * m])) else 'NO'


def gen_reachable():
    r = rng('g-reach')
    big_chain = chain_edges(r, 5000)
    half = chain_edges(r, 1500)
    other = [(u + 1500, v + 1500) for u, v in chain_edges(r, 1500)]
    return seven([
        graph_text(1, [], ['1 1']),
        graph_text(2, [], ['1 2']),
        graph_text(40, rand_edges(r, 40, 30), ['3 29']),
        graph_text(500, rand_edges(r, 500, 400), ['17 480']),
        graph_text(5000, big_chain, [f'{big_chain[0][0]} {big_chain[-1][1]}']),
        graph_text(3000, half + other, [f'{half[0][0]} {other[0][0]}']),
        graph_text(3000, rand_edges(r, 3000, 1500), ['1 3000']),
    ])


P(T, 'EASY', 'Kiểm tra đường đi giữa hai đỉnh',
  'Một mạng gồm n máy tính đánh số từ 1 đến n, được nối bằng m dây hai chiều. Hai máy gửi được dữ liệu cho nhau nếu có thể đi từ máy này sang máy kia qua một dãy dây liên tiếp (một máy luôn gửi được cho chính nó). Cho hai máy s và t, kiểm tra xem chúng có liên lạc được không.\n\nĐầu vào: dòng 1 là n và m; m dòng tiếp theo, mỗi dòng gồm hai số u v (có dây nối u và v); dòng cuối cùng gồm hai số s và t.\nĐầu ra: in YES nếu có đường đi từ s đến t, ngược lại in NO.',
  '1 <= n <= 5000; 0 <= m <= 5000; 1 <= s, t <= n.',
  reachable, [('5 3\n1 2\n2 3\n4 5\n1 3', 'YES'), ('5 3\n1 2\n2 3\n4 5\n3 4', 'NO'), ('3 0\n2 2', 'YES')],
  gen_reachable(), brute=reachable_brute)


# ---------------------------------------------------------------- EASY 4: symmetric tree
def symmetric(s):
    n, val, left, right = parse_tree(s)
    stack = [(left[1], right[1])]
    while stack:
        a, b = stack.pop()
        if a == 0 and b == 0:
            continue
        if a == 0 or b == 0 or val[a] != val[b]:
            return 'NO'
        stack.append((left[a], right[b]))
        stack.append((right[a], left[b]))
    return 'YES'


def symmetric_brute(s):
    n, val, left, right = parse_tree(s)

    def serialize(first, second):
        out, stack = [], [1]
        while stack:
            x = stack.pop()
            if x == 0:
                out.append('#')
                continue
            out.append(str(val[x]))
            stack.append(second[x])
            stack.append(first[x])
        return out

    return 'YES' if serialize(left, right) == serialize(right, left) else 'NO'


def gen_symmetric():
    r = rng('g-sym')
    ok_small = symmetric_tree(r, 6, 1, 3)
    bad_value = symmetric_tree(r, 40, 1, 5)
    bad_value[0][-1] += 1  # the last node of the mirrored half now differs by one
    bad_shape = symmetric_tree(r, 30, 1, 3)
    attach = max(i for i in range(len(bad_shape[0])) if bad_shape[1][i] == -1 and bad_shape[2][i] == -1)
    bad_shape[1][attach] = len(bad_shape[0])
    bad_shape[0].append(bad_shape[0][attach])
    bad_shape[1].append(-1)
    bad_shape[2].append(-1)
    return seven([
        tree_text([4], [-1], [-1]),
        tree_text(*join_tree(1, ([2], [-1], [-1]), None)),
        tree_text(*ok_small),
        tree_text(*bad_value),
        tree_text(*bad_shape),
        tree_text(*symmetric_tree(r, 1499, 1, 10**6, deep=0.6)),
        tree_text(*join_tree(1, chain_tree(r, 1200, 0, 1, 1), chain_tree(r, 1200, 1, 1, 1))),
    ])


P(T, 'EASY', 'Cây nhị phân đối xứng',
  'Một cây nhị phân gọi là đối xứng nếu hai cây con của gốc là ảnh phản chiếu của nhau qua một gương đặt dọc: hình dạng đối xứng và giá trị của các nút tương ứng bằng nhau. Cây được mô tả như sau: n nút đánh số từ 1 đến n, gốc là nút 1; nút i có giá trị v_i, con trái l_i và con phải r_i (giá trị 0 nghĩa là không có con).\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo, dòng thứ i gồm ba số v_i l_i r_i.\nĐầu ra: in YES nếu cây đối xứng, ngược lại in NO.',
  '1 <= n <= 3000; |v_i| <= 10^6. Dữ liệu luôn là một cây nhị phân hợp lệ có gốc là nút 1.',
  symmetric, [('3\n1 2 3\n2 0 0\n2 0 0', 'YES'), ('3\n1 2 3\n2 0 0\n3 0 0', 'NO'), ('5\n1 2 3\n2 0 4\n2 5 0\n9 0 0\n9 0 0', 'YES'), ('3\n1 2 0\n2 0 3\n2 0 0', 'NO')],
  gen_symmetric(), brute=symmetric_brute)


# ---------------------------------------------------------------- MEDIUM 1: infection on a grid
def bfs_dist(grid, h, w):
    dist = [[-1] * w for _ in range(h)]
    q = deque()
    for i in range(h):
        for j in range(w):
            if grid[i][j] == 'X':
                dist[i][j] = 0
                q.append((i, j))
    while q:
        i, j = q.popleft()
        for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if 0 <= a < h and 0 <= b < w and grid[a][b] != '#' and dist[a][b] < 0:
                dist[a][b] = dist[i][j] + 1
                q.append((a, b))
    return dist


def spread(s):
    lines = s.split('\n')
    h, w = map(int, lines[0].split())
    grid = lines[1:1 + h]
    dist = bfs_dist(grid, h, w)
    best = 0
    for i in range(h):
        for j in range(w):
            if grid[i][j] == '.':
                if dist[i][j] < 0:
                    return '-1'
                best = max(best, dist[i][j])
    return str(best)


def spread_brute(s):
    lines = s.split('\n')
    h, w = map(int, lines[0].split())
    grid = lines[1:1 + h]
    best = [[INF] * w for _ in range(h)]
    for si in range(h):
        for sj in range(w):
            if grid[si][sj] != 'X':
                continue
            d = {(si, sj): 0}
            q = deque([(si, sj)])
            while q:
                i, j = q.popleft()
                for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                    if 0 <= a < h and 0 <= b < w and grid[a][b] != '#' and (a, b) not in d:
                        d[(a, b)] = d[(i, j)] + 1
                        q.append((a, b))
            for (i, j), v in d.items():
                best[i][j] = min(best[i][j], v)
    res = 0
    for i in range(h):
        for j in range(w):
            if grid[i][j] == '.':
                if best[i][j] == INF:
                    return '-1'
                res = max(res, best[i][j])
    return str(res)


def grid_text(g):
    return f'{len(g)} {len(g[0])}\n' + '\n'.join(''.join(row) for row in g)


def rand_grid(r, h, w, wall, sources, reachable_only):
    g = [['#' if r.random() < wall else '.' for _ in range(w)] for _ in range(h)]
    for i, j in r.sample([(i, j) for i in range(h) for j in range(w)], sources):
        g[i][j] = 'X'
    if reachable_only:
        dist = bfs_dist(g, h, w)
        for i in range(h):
            for j in range(w):
                if g[i][j] == '.' and dist[i][j] < 0:
                    g[i][j] = '#'
    return g


def gen_spread():
    r = rng('g-spread')
    snake = [['.'] * 151 for _ in range(151)]
    for i in range(1, 151, 2):
        snake[i] = ['#'] * 151
        snake[i][150 if (i // 2) % 2 == 0 else 0] = '.'
    snake[0][0] = 'X'
    open_grid = [['.'] * 150 for _ in range(150)]
    open_grid[75][75] = 'X'
    return seven([
        '1 1\nX',
        '1 5\n.X.#.',
        grid_text(rand_grid(r, 6, 8, 0.25, 2, True)),
        grid_text(rand_grid(r, 30, 40, 0.2, 6, True)),
        grid_text(snake),
        grid_text(open_grid),
        grid_text(rand_grid(r, 200, 200, 0.25, 12, True)),
    ])


P(T, 'MEDIUM', 'Thời gian lây lan trên lưới',
  'Một khu vườn hình chữ nhật gồm h hàng và w cột. Mỗi ô là X (cây đã nhiễm bệnh), . (cây khỏe) hoặc # (ô trống, không có cây). Mỗi phút, mọi cây khỏe có chung cạnh (trên, dưới, trái, phải) với một cây đang nhiễm bệnh sẽ bị nhiễm. Hỏi sau tối thiểu bao nhiêu phút thì mọi cây đều đã nhiễm bệnh? Nếu không bao giờ xảy ra thì in -1; nếu ngay từ đầu không có cây khỏe nào thì in 0.\n\nĐầu vào: dòng 1 là h và w; h dòng tiếp theo, mỗi dòng gồm w ký tự X, . hoặc #. Có ít nhất một ô X.\nĐầu ra: một số nguyên.',
  '1 <= h, w <= 200.',
  spread, [('2 3\nX..\n.#.', '3'), ('1 4\nX#..', '-1'), ('1 1\nX', '0')], gen_spread(), brute=spread_brute)


# ---------------------------------------------------------------- MEDIUM 2: lexicographically smallest topological order
def topo_smallest(s):
    t = s.split()
    n, m = int(t[0]), int(t[1])
    adj = [[] for _ in range(n + 1)]
    indeg = [0] * (n + 1)
    for i in range(m):
        a, b = int(t[2 + 2 * i]), int(t[3 + 2 * i])
        adj[a].append(b)
        indeg[b] += 1
    heap = [v for v in range(1, n + 1) if indeg[v] == 0]
    heapq.heapify(heap)
    order = []
    while heap:
        u = heapq.heappop(heap)
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                heapq.heappush(heap, v)
    return ' '.join(map(str, order)) if len(order) == n else '-1'


def topo_brute(s):
    t = s.split()
    n, m = int(t[0]), int(t[1])
    edges = [(int(t[2 + 2 * i]), int(t[3 + 2 * i])) for i in range(m)]
    if n <= 7:
        for perm in permutations(range(1, n + 1)):  # generated in lexicographic order
            pos = {v: i for i, v in enumerate(perm)}
            if all(pos[a] < pos[b] for a, b in edges):
                return ' '.join(map(str, perm))
        return '-1'
    preds = [set() for _ in range(n + 1)]
    for a, b in edges:
        preds[b].add(a)
    done, order = set(), []
    for _ in range(n):
        ready = [v for v in range(1, n + 1) if v not in done and preds[v] <= done]
        if not ready:
            return '-1'
        v = min(ready)
        order.append(v)
        done.add(v)
    return ' '.join(map(str, order))


def rand_dag(r, n, m, dup=0.0):
    perm = r.sample(range(1, n + 1), n)
    edges = []
    while len(edges) < m:
        if edges and r.random() < dup:
            edges.append(r.choice(edges))
            continue
        i, j = sorted(r.sample(range(n), 2))
        edges.append((perm[i], perm[j]))
    return perm, edges


def gen_topo():
    r = rng('g-topo')
    _, small = rand_dag(r, 7, 9)
    _, mid = rand_dag(r, 60, 120)
    _, big = rand_dag(r, 4000, 4500, dup=0.05)
    perm, cyc = rand_dag(r, 2500, 2500)
    cyc += [(perm[i], perm[i + 1]) for i in range(0, 1000)] + [(perm[1000], perm[0])]
    return seven([
        '1 0',
        '3 3\n1 2\n2 3\n3 1',
        graph_text(6, [(i + 1, i) for i in range(1, 6)]),
        graph_text(7, small),
        graph_text(60, mid),
        graph_text(4000, big),
        graph_text(2500, cyc),
    ])


P(T, 'MEDIUM', 'Thứ tự học môn tiên quyết',
  'Một chương trình đào tạo có n môn học đánh số từ 1 đến n và m ràng buộc dạng "a b": phải học xong môn a trước khi học môn b. Mỗi lần chỉ học một môn. Hãy sắp xếp thứ tự học tất cả các môn thỏa mọi ràng buộc; nếu có nhiều cách thì chọn thứ tự có từ điển nhỏ nhất (so sánh dãy số theo thứ tự từ trái sang phải). Nếu không thể sắp xếp (có vòng phụ thuộc) thì in -1.\n\nĐầu vào: dòng 1 là n và m; m dòng tiếp theo, mỗi dòng gồm hai số a b (a khác b; có thể có ràng buộc lặp lại).\nĐầu ra: n số nguyên cách nhau một dấu cách, hoặc -1.',
  '1 <= n <= 5000; 0 <= m <= 5000.',
  topo_smallest, [('4 3\n4 1\n3 1\n2 4', '2 3 4 1'), ('3 3\n1 2\n2 3\n3 1', '-1'), ('3 0', '1 2 3')], gen_topo(), brute=topo_brute)


# ---------------------------------------------------------------- MEDIUM 3: islands
def islands(s):
    lines = s.split('\n')
    h, w = map(int, lines[0].split())
    grid = [list(x) for x in lines[1:1 + h]]
    count = best = 0
    for i in range(h):
        for j in range(w):
            if grid[i][j] != '1':
                continue
            count += 1
            grid[i][j] = '0'
            stack, area = [(i, j)], 0
            while stack:
                a, b = stack.pop()
                area += 1
                for x, y in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if 0 <= x < h and 0 <= y < w and grid[x][y] == '1':
                        grid[x][y] = '0'
                        stack.append((x, y))
            best = max(best, area)
    return f'{count} {best}'


def islands_brute(s):
    lines = s.split('\n')
    h, w = map(int, lines[0].split())
    grid = lines[1:1 + h]
    parent = list(range(h * w))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i in range(h):
        for j in range(w):
            if grid[i][j] == '1':
                if i + 1 < h and grid[i + 1][j] == '1':
                    parent[find(i * w + j)] = find((i + 1) * w + j)
                if j + 1 < w and grid[i][j + 1] == '1':
                    parent[find(i * w + j)] = find(i * w + j + 1)
    sizes = {}
    for i in range(h):
        for j in range(w):
            if grid[i][j] == '1':
                root = find(i * w + j)
                sizes[root] = sizes.get(root, 0) + 1
    return f'{len(sizes)} {max(sizes.values()) if sizes else 0}'


def spiral(n):
    g = [[0] * n for _ in range(n)]
    x = y = 0
    dx, dy = 0, 1
    g[0][0] = 1
    turns = 0
    while turns < 2:
        nx, ny, nnx, nny = x + dx, y + dy, x + 2 * dx, y + 2 * dy
        free = 0 <= nx < n and 0 <= ny < n and not g[nx][ny]
        if free and not (0 <= nnx < n and 0 <= nny < n and g[nnx][nny]):
            x, y = nx, ny
            g[x][y] = 1
            turns = 0
        else:
            dx, dy = dy, -dx
            turns += 1
    return [''.join(map(str, row)) for row in g]


def bits_grid(r, h, w, p):
    return [''.join('1' if r.random() < p else '0' for _ in range(w)) for _ in range(h)]


def bits_text(rows):
    return f'{len(rows)} {len(rows[0])}\n' + '\n'.join(rows)


def gen_islands():
    r = rng('g-islands')
    checker = [''.join('1' if (i + j) % 2 == 0 else '0' for j in range(200)) for i in range(200)]
    return seven([
        '1 1\n1',
        '1 5\n10101',
        bits_text(bits_grid(r, 8, 9, 0.5)),
        bits_text(spiral(41)),
        bits_text(checker),
        bits_text(['1' * 150] * 150),
        bits_text(bits_grid(r, 150, 150, 0.58)),
    ])


P(T, 'MEDIUM', 'Số đảo và diện tích đảo lớn nhất',
  'Bản đồ là một lưới h hàng, w cột gồm các ô 1 (đất) và 0 (nước). Một đảo là tập các ô đất liên thông với nhau qua cạnh chung (trên, dưới, trái, phải; hai ô chỉ chung đỉnh thì không nối với nhau). Diện tích của đảo là số ô đất của nó. Hãy đếm số đảo và tìm diện tích lớn nhất của một đảo (nếu không có đảo nào thì diện tích là 0).\n\nĐầu vào: dòng 1 là h và w; h dòng tiếp theo, mỗi dòng gồm w ký tự 0 hoặc 1 viết liền nhau.\nĐầu ra: hai số nguyên "k a" cách nhau một dấu cách: số đảo và diện tích đảo lớn nhất.',
  '1 <= h, w <= 200. Cần duyệt không đệ quy hoặc tăng giới hạn đệ quy vì một đảo có thể rất lớn.',
  islands, [('4 5\n11000\n11000\n00100\n00011', '3 4'), ('2 2\n00\n00', '0 0'), ('2 2\n10\n01', '2 1')], gen_islands(), brute=islands_brute)


# ---------------------------------------------------------------- MEDIUM 4: bipartite groups
def parse_graph(s):
    t = s.split()
    n, m = int(t[0]), int(t[1])
    return n, [(int(t[2 + 2 * i]), int(t[3 + 2 * i])) for i in range(m)]


def two_groups(s):
    n, edges = parse_graph(s)
    adj = [[] for _ in range(n + 1)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    color = [-1] * (n + 1)
    for start in range(1, n + 1):
        if color[start] >= 0:
            continue
        color[start] = 0
        q = deque([start])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if color[v] < 0:
                    color[v] = color[u] ^ 1
                    q.append(v)
                elif color[v] == color[u]:
                    return 'NO'
    return 'YES\n' + ' '.join(str(v) for v in range(1, n + 1) if color[v] == 0)


def two_groups_brute(s):
    n, edges = parse_graph(s)
    parent = list(range(n + 1))
    if n <= 14:
        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        for u, v in edges:
            a, b = find(u), find(v)
            if a != b:
                parent[max(a, b)] = min(a, b)  # the root is the smallest vertex of the component
        roots = [find(v) for v in range(n + 1)]
        found = []
        for mask in range(1 << n):
            if any((mask >> (roots[v] - 1)) & 1 for v in range(1, n + 1)):
                continue
            if all(((mask >> (u - 1)) ^ (mask >> (v - 1))) & 1 for u, v in edges):
                found.append(mask)
        assert len(found) <= 1
        if not found:
            return 'NO'
        return 'YES\n' + ' '.join(str(v) for v in range(1, n + 1) if not (found[0] >> (v - 1)) & 1)
    # weighted union-find with parity
    par = list(range(n + 1))
    rel = [0] * (n + 1)

    def find(x):
        path = []
        while par[x] != x:
            path.append(x)
            x = par[x]
        acc = 0
        for node in reversed(path):
            acc ^= rel[node]
            rel[node] = acc
            par[node] = x
        return x

    for u, v in edges:
        a, b = find(u), find(v)
        if a == b:
            if rel[u] == rel[v]:
                return 'NO'
        else:
            par[a] = b
            rel[a] = rel[u] ^ rel[v] ^ 1
    roots = [0] + [find(v) for v in range(1, n + 1)]
    first = {}
    for v in range(1, n + 1):
        first.setdefault(roots[v], v)
    group = [0] + [rel[v] ^ rel[first[roots[v]]] for v in range(1, n + 1)]
    return 'YES\n' + ' '.join(str(v) for v in range(1, n + 1) if group[v] == 0)


def bip_edges(r, n, m, spoil=False):
    side = [r.randint(0, 1) for _ in range(n + 1)]
    side[1], side[2] = 0, 1
    a = [v for v in range(1, n + 1) if side[v] == 0]
    b = [v for v in range(1, n + 1) if side[v] == 1]
    used = set()
    m = min(m, len(a) * len(b))
    while len(used) < m:
        u, v = r.choice(a), r.choice(b)
        used.add((min(u, v), max(u, v)))
    if spoil:
        while True:
            u, v = r.sample(a, 2)
            if (min(u, v), max(u, v)) not in used:
                used.add((min(u, v), max(u, v)))
                break
    out = sorted(used)
    r.shuffle(out)
    return [(v, u) if r.random() < 0.5 else (u, v) for u, v in out]


def gen_two_groups():
    r = rng('g-bip')
    k33 = [(i, j) for i in (1, 2, 3) for j in (4, 5, 6)]
    path = chain_edges(r, 3000)
    odd = chain_edges(r, 3500)
    odd.append((odd[100][0], odd[2100][0]))
    return seven([
        '1 0',
        graph_text(6, k33),
        graph_text(13, bip_edges(r, 13, 14, spoil=True)),
        graph_text(14, bip_edges(r, 14, 20)),
        graph_text(1500, bip_edges(r, 1500, 2000)),
        graph_text(3000, path[:2999]),
        graph_text(3500, odd),
    ])


P(T, 'MEDIUM', 'Chia hai nhóm không xung đột',
  'Một lớp có n học sinh đánh số từ 1 đến n và m cặp học sinh không ưa nhau. Cô giáo muốn chia lớp thành hai nhóm (nhóm 1 và nhóm 2) sao cho hai học sinh trong cùng một cặp không bị xếp chung nhóm; một nhóm được phép rỗng. Nếu không thể chia thì in NO. Nếu chia được thì in YES, rồi in danh sách các học sinh của nhóm 1 theo thứ tự tăng dần, với quy ước duy nhất: trong mỗi thành phần liên thông của đồ thị (các cặp không ưa nhau tạo thành cạnh), học sinh có số nhỏ nhất luôn thuộc nhóm 1 (học sinh không thuộc cặp nào cũng ở nhóm 1).\n\nĐầu vào: dòng 1 là n và m; m dòng tiếp theo, mỗi dòng gồm hai số u v (u khác v, các cặp không lặp).\nĐầu ra: NO; hoặc hai dòng: dòng 1 là YES, dòng 2 là các số hiệu của nhóm 1 cách nhau một dấu cách.',
  '1 <= n <= 5000; 0 <= m <= 5000.',
  two_groups, [('4 4\n1 2\n2 3\n3 4\n4 1', 'YES\n1 3'), ('3 3\n1 2\n2 3\n3 1', 'NO'), ('5 2\n2 3\n4 5', 'YES\n1 2 4')], gen_two_groups(), brute=two_groups_brute)


# ---------------------------------------------------------------- HARD 1: count shortest paths
def parse_weighted(s):
    t = s.split()
    n, m = int(t[0]), int(t[1])
    return n, [(int(t[2 + 3 * i]), int(t[3 + 3 * i]), int(t[4 + 3 * i])) for i in range(m)]


def shortest_count(s):
    n, edges = parse_weighted(s)
    adj = [[] for _ in range(n + 1)]
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = [INF] * (n + 1)
    cnt = [0] * (n + 1)
    dist[1], cnt[1] = 0, 1
    heap = [(0, 1)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v], cnt[v] = nd, cnt[u]
                heapq.heappush(heap, (nd, v))
            elif nd == dist[v]:
                cnt[v] = (cnt[v] + cnt[u]) % MOD
    return f'{dist[n]} {cnt[n]}' if dist[n] < INF else '-1'


def shortest_count_brute(s):
    n, edges = parse_weighted(s)
    if n <= 9:
        adj = [[] for _ in range(n + 1)]
        for u, v, w in edges:
            adj[u].append((v, w))
        best, ways = [INF], [0]

        def dfs(u, seen, d):
            if u == n:
                if d < best[0]:
                    best[0], ways[0] = d, 1
                elif d == best[0]:
                    ways[0] += 1
                return
            for v, w in adj[u]:
                if v not in seen:
                    seen.add(v)
                    dfs(v, seen, d + w)
                    seen.discard(v)

        dfs(1, {1}, 0)
        return f'{best[0]} {ways[0] % MOD}' if best[0] < INF else '-1'
    dist = [INF] * (n + 1)
    dist[1] = 0
    changed = True
    while changed:  # Bellman-Ford
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
    if dist[n] == INF:
        return '-1'
    incoming = [[] for _ in range(n + 1)]
    for u, v, w in edges:
        if dist[u] + w == dist[v]:
            incoming[v].append(u)
    cnt = [0] * (n + 1)
    cnt[1] = 1
    for v in sorted((v for v in range(1, n + 1) if dist[v] < INF), key=lambda x: dist[x]):
        if v != 1:
            cnt[v] = sum(cnt[u] for u in incoming[v]) % MOD
    return f'{dist[n]} {cnt[n]}'


def rand_digraph(r, n, m, wlo, whi, backbone=False):
    used = set()
    if backbone:
        used.update((i, i + 1) for i in range(1, n))
    m = min(m, n * (n - 1))
    while len(used) < m:
        u, v = r.randint(1, n), r.randint(1, n)
        if u != v:
            used.add((u, v))
    edges = sorted(used)
    r.shuffle(edges)
    return [(u, v, r.randint(wlo, whi)) for u, v in edges]


def layered(layers):
    n = 2 * layers + 2
    edges = [(1, 2, 1), (1, 3, 1)]
    for k in range(layers - 1):
        a = 2 + 2 * k
        edges += [(a, a + 2, 1), (a, a + 3, 1), (a + 1, a + 2, 1), (a + 1, a + 3, 1)]
    last = 2 + 2 * (layers - 1)
    edges += [(last, n, 1), (last + 1, n, 1)]
    return n, edges


def gen_shortest_count():
    r = rng('g-spc')
    unreachable = rand_digraph(r, 5, 3, 1, 5)
    unreachable = [(u, v, w) for u, v, w in unreachable if v != 5]

    def tied(n, m, wmax, min_dist):  # a random graph whose answer has several shortest paths
        for k in range(200):
            edges = rand_digraph(rng(f'g-spc-{n}-{k}'), n, m, 1, wmax, backbone=True)
            d, c = map(int, shortest_count(graph_text(n, edges)).split())
            if d >= min_dist and c >= 2:
                return edges
        raise AssertionError('no tied graph found')

    n60, e60 = layered(29)
    n1600, e1600 = layered(799)
    return seven([
        '1 0',
        graph_text(5, unreachable),
        graph_text(8, tied(8, 14, 2, 3)),
        graph_text(n60, e60),
        graph_text(500, tied(500, 1500, 2, 6)),
        graph_text(n1600, e1600),
        graph_text(1500, tied(1500, 3200, 2, 8)),
    ])


P(T, 'HARD', 'Đếm số đường đi ngắn nhất',
  'Một mạng giao thông có n nút (đánh số từ 1 đến n) và m đường một chiều; đường "u v w" đi từ u đến v với độ dài w. Các cặp (u, v) khác nhau đôi một, không có đường từ một nút đến chính nó. Hãy tìm độ dài đường đi ngắn nhất từ nút 1 đến nút n và đếm xem có bao nhiêu đường đi khác nhau đạt độ dài đó (hai đường đi khác nhau nếu dãy các nút đi qua khác nhau). Vì số đường đi có thể rất lớn, in kết quả đếm theo modulo 1000000007. Nếu không có đường từ 1 đến n thì in -1. Nếu n = 1 thì độ dài là 0 và có đúng một đường đi.\n\nĐầu vào: dòng 1 là n và m; m dòng tiếp theo, mỗi dòng gồm ba số u v w.\nĐầu ra: hai số nguyên "d c" cách nhau một dấu cách (độ dài ngắn nhất, số đường đi theo modulo 10^9+7), hoặc -1.',
  '1 <= n <= 3000; 0 <= m <= 3500; 1 <= w <= 10^4.',
  shortest_count, [('4 5\n1 2 1\n1 3 1\n2 4 1\n3 4 1\n2 3 5', '2 2'), ('3 1\n1 2 5', '-1'), ('1 0', '0 1')], gen_shortest_count(), brute=shortest_count_brute)


# ---------------------------------------------------------------- HARD 2: second best MST
def second_mst(s):
    n, edges = parse_weighted(s)
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    order = sorted(range(len(edges)), key=lambda i: (edges[i][2], i))
    in_tree = [False] * len(edges)
    adj = [[] for _ in range(n + 1)]
    total = joined = 0
    for i in order:
        u, v, w = edges[i]
        a, b = find(u), find(v)
        if a != b:
            parent[a] = b
            in_tree[i] = True
            total += w
            joined += 1
            adj[u].append((v, w))
            adj[v].append((u, w))
    if joined != n - 1:
        return '-1'
    LOG = max(1, n.bit_length())
    up = [[0] * (n + 1) for _ in range(LOG)]
    mx = [[0] * (n + 1) for _ in range(LOG)]
    depth = [0] * (n + 1)
    up[0][1] = 1
    seen = [False] * (n + 1)
    seen[1] = True
    q = deque([1])
    while q:
        u = q.popleft()
        for v, w in adj[u]:
            if not seen[v]:
                seen[v] = True
                depth[v] = depth[u] + 1
                up[0][v], mx[0][v] = u, w
                q.append(v)
    for k in range(1, LOG):
        for v in range(1, n + 1):
            mid = up[k - 1][v]
            up[k][v] = up[k - 1][mid]
            mx[k][v] = max(mx[k - 1][v], mx[k - 1][mid])

    def path_max(u, v):
        best = 0
        if depth[u] < depth[v]:
            u, v = v, u
        diff = depth[u] - depth[v]
        for k in range(LOG):
            if (diff >> k) & 1:
                best = max(best, mx[k][u])
                u = up[k][u]
        if u == v:
            return best
        for k in range(LOG - 1, -1, -1):
            if up[k][u] != up[k][v]:
                best = max(best, mx[k][u], mx[k][v])
                u, v = up[k][u], up[k][v]
        return max(best, mx[0][u], mx[0][v])

    delta = INF
    for i, (u, v, w) in enumerate(edges):
        if not in_tree[i]:
            delta = min(delta, w - path_max(u, v))
    return '-1' if delta == INF else str(total + delta)


def second_mst_brute(s):
    n, edges = parse_weighted(s)
    m = len(edges)
    if n == 1:
        return '-1'
    if comb(m, n - 1) <= 20000:
        weights = []
        for subset in combinations(range(m), n - 1):
            parent = list(range(n + 1))

            def find(x):
                while parent[x] != x:
                    x = parent[x]
                return x

            ok = True
            for i in subset:
                a, b = find(edges[i][0]), find(edges[i][1])
                if a == b:
                    ok = False
                    break
                parent[a] = b
            if ok:
                weights.append(sum(edges[i][2] for i in subset))
        weights.sort()
        return str(weights[1]) if len(weights) >= 2 else '-1'
    # larger inputs: Prim for an MST, then try every non-tree edge by walking the tree path
    adj = [[] for _ in range(n + 1)]
    for i, (u, v, w) in enumerate(edges):
        adj[u].append((w, i, v))
        adj[v].append((w, i, u))
    seen = [False] * (n + 1)
    par = [0] * (n + 1)
    pw = [0] * (n + 1)
    depth = [0] * (n + 1)
    tree = set()
    seen[1] = True
    heap = [(w, i, v, 1) for w, i, v in adj[1]]
    heapq.heapify(heap)
    total = 0
    count = 1
    while heap:
        w, i, v, u = heapq.heappop(heap)
        if seen[v]:
            continue
        seen[v] = True
        count += 1
        total += w
        tree.add(i)
        par[v], pw[v], depth[v] = u, w, depth[u] + 1
        for w2, i2, v2 in adj[v]:
            if not seen[v2]:
                heapq.heappush(heap, (w2, i2, v2, v))
    if count != n:
        return '-1'
    best = INF
    for i, (u, v, w) in enumerate(edges):
        if i in tree:
            continue
        top = 0
        while u != v:
            if depth[u] < depth[v]:
                u, v = v, u
            top = max(top, pw[u])
            u = par[u]
        best = min(best, w - top)
    return '-1' if best == INF else str(total + best)


def rand_connected(r, n, m, wlo, whi, deep=False, wtree=None):
    perm = r.sample(range(1, n + 1), n)
    tree = set()
    for i in range(1, n):
        j = r.randint(max(0, i - 3) if deep else 0, i - 1)
        tree.add((min(perm[i], perm[j]), max(perm[i], perm[j])))
    used = set(tree)
    m = min(m, n * (n - 1) // 2)
    while len(used) < m:
        u, v = r.randint(1, n), r.randint(1, n)
        if u != v:
            used.add((min(u, v), max(u, v)))
    out = []
    for u, v in sorted(used):
        lo, hi = wtree if wtree and (u, v) in tree else (wlo, whi)
        out.append((u, v, r.randint(lo, hi)))
    r.shuffle(out)
    return [(v, u, w) if r.random() < 0.5 else (u, v, w) for u, v, w in out]


def gen_second_mst():
    r = rng('g-mst2')
    all_equal = [(u, v, 5) for u, v, _ in rand_connected(r, 600, 1500, 1, 1)]
    return seven([
        '1 0',
        '4 2\n1 2 3\n3 4 1',
        graph_text(7, rand_connected(r, 7, 11, 1, 4)),
        graph_text(300, rand_connected(r, 300, 700, 1, 50)),
        graph_text(600, all_equal),
        graph_text(1500, rand_connected(r, 1500, 2800, 1, 10000)),
        graph_text(2000, rand_connected(r, 2000, 3200, 1000, 10000, deep=True, wtree=(1, 100))),
    ])


P(T, 'HARD', 'Cây khung nhỏ nhất thứ hai',
  'Cho đồ thị vô hướng đơn có trọng số gồm n đỉnh (đánh số từ 1 đến n) và m cạnh. Cây khung là tập n - 1 cạnh nối tất cả các đỉnh mà không tạo chu trình; hai cây khung khác nhau nếu tập cạnh khác nhau (kể cả khi trọng số bằng nhau). Sắp xếp trọng số của mọi cây khung từ nhỏ đến lớn (cây nào cũng được tính riêng, trọng số có thể lặp lại), hãy in giá trị thứ hai trong dãy đó, tức là tổng trọng số nhỏ nhất của một cây khung không phải là cây khung nhỏ nhất đã chọn. Nếu đồ thị không liên thông hoặc chỉ có đúng một cây khung thì in -1.\n\nĐầu vào: dòng 1 là n và m; m dòng tiếp theo, mỗi dòng gồm ba số u v w (cạnh vô hướng nối u và v với trọng số w; không có khuyên, không có cạnh lặp).\nĐầu ra: một số nguyên.',
  '1 <= n <= 2000; 0 <= m <= 3200; 1 <= w <= 10^4.',
  second_mst, [('3 3\n1 2 1\n2 3 2\n1 3 3', '4'), ('4 3\n1 2 1\n2 3 1\n3 4 1', '-1'), ('3 3\n1 2 1\n2 3 1\n1 3 1', '2')],
  gen_second_mst(), brute=second_mst_brute)


# ---------------------------------------------------------------- HARD 3: k-th node on a tree path
def parse_tree_queries(s):
    t = list(map(int, s.split()))
    n, q = t[0], t[1]
    par = [0, 0] + t[2:2 + n - 1]
    queries = [tuple(t[n + 1 + 3 * i:n + 4 + 3 * i]) for i in range(q)]
    return n, par, queries


def path_kth(s):
    n, par, queries = parse_tree_queries(s)
    children = [[] for _ in range(n + 1)]
    for v in range(2, n + 1):
        children[par[v]].append(v)
    LOG = max(1, n.bit_length())
    up = [[1] * (n + 1) for _ in range(LOG)]
    depth = [0] * (n + 1)
    q = deque([1])
    while q:
        u = q.popleft()
        for v in children[u]:
            depth[v] = depth[u] + 1
            up[0][v] = u
            q.append(v)
    for k in range(1, LOG):
        prev, cur = up[k - 1], up[k]
        for v in range(1, n + 1):
            cur[v] = prev[prev[v]]

    def climb(v, steps):
        k = 0
        while steps:
            if steps & 1:
                v = up[k][v]
            steps >>= 1
            k += 1
        return v

    out = []
    for u, v, k in queries:
        a, b = u, v
        if depth[a] < depth[b]:
            a, b = b, a
        a = climb(a, depth[a] - depth[b])
        if a != b:
            for j in range(LOG - 1, -1, -1):
                if up[j][a] != up[j][b]:
                    a, b = up[j][a], up[j][b]
            a = up[0][a]
        lca = a
        dist = depth[u] + depth[v] - 2 * depth[lca]
        if k > dist:
            out.append('-1')
        elif k <= depth[u] - depth[lca]:
            out.append(str(climb(u, k)))
        else:
            out.append(str(climb(v, dist - k)))
    return '\n'.join(out)


def path_kth_brute(s):
    n, par, queries = parse_tree_queries(s)
    out = []
    for u, v, k in queries:
        anc = []
        x = u
        while x:
            anc.append(x)
            x = par[x]
        index = {x: i for i, x in enumerate(anc)}
        down = []
        x = v
        while x not in index:
            down.append(x)
            x = par[x]
        path = anc[:index[x] + 1] + down[::-1]
        out.append(str(path[k]) if k < len(path) else '-1')
    return '\n'.join(out)


def rand_parents(r, n, mode):
    p = [0, 0]
    for i in range(2, n + 1):
        if mode == 'chain':
            p.append(i - 1)
        elif mode == 'deep':
            p.append(r.randint(max(1, i - 4), i - 1))
        elif mode == 'binary':
            p.append(i // 2)
        else:
            p.append(r.randint(1, i - 1))
    return p


def tree_queries_text(r, n, q, mode):
    p = rand_parents(r, n, mode)
    depth = [0] * (n + 1)
    for i in range(2, n + 1):
        depth[i] = depth[p[i]] + 1
    perm = [0, 1] + r.sample(range(2, n + 1), n - 1)
    parent = [0] * (n + 1)
    dep = [0] * (n + 1)
    for i in range(2, n + 1):
        parent[perm[i]] = perm[p[i]]
    for i in range(1, n + 1):
        dep[perm[i]] = depth[i]
    lines = [f'{n} {q}', ' '.join(str(parent[v]) for v in range(2, n + 1))]
    for _ in range(q):
        u, v = r.randint(1, n), r.randint(1, n)
        lines.append(f'{u} {v} {r.randint(0, min(n, dep[u] + dep[v] + 1))}')
    return '\n'.join(lines)


def gen_path_kth():
    r = rng('g-pathk')
    return seven([
        '1 3\n\n1 1 0\n1 1 1\n1 1 5',
        '2 3\n1\n2 1 0\n2 1 1\n1 2 2',
        tree_queries_text(r, 15, 20, 'random'),
        tree_queries_text(r, 400, 200, 'chain'),
        tree_queries_text(r, 1500, 800, 'random'),
        tree_queries_text(r, 5000, 800, 'chain'),
        tree_queries_text(r, 3000, 800, 'deep'),
    ])


P(T, 'HARD', 'Nút thứ k trên đường đi giữa hai nút',
  'Cho một cây có gốc gồm n nút đánh số từ 1 đến n; gốc là nút 1. Cây được cho bằng mảng cha: p_i là nút cha của nút i với i từ 2 đến n (nhãn các nút được xáo trộn, không có quan hệ nào giữa p_i và i). Có q truy vấn "u v k": xét đường đi đơn duy nhất từ u đến v trong cây, các nút trên đường đi được đánh số từ 0 theo thứ tự đi từ u (nút 0 là u). In nút thứ k của đường đi, hoặc -1 nếu đường đi không có nút thứ k.\n\nĐầu vào: dòng 1 là n và q; dòng 2 gồm n - 1 số p_2 ... p_n (dòng này để trống khi n = 1); q dòng tiếp theo, mỗi dòng gồm ba số u v k.\nĐầu ra: q dòng, mỗi dòng là đáp án của một truy vấn.',
  '1 <= n <= 5000; 1 <= q <= 800; 0 <= k <= n. Gợi ý: mỗi truy vấn nên xử lý trong O(log n).',
  path_kth, [('7 4\n1 1 2 2 3 3\n4 7 2\n4 5 1\n6 6 0\n4 7 5', '1\n2\n6\n-1'), ('4 2\n1 2 3\n4 1 3\n1 4 2', '1\n3')],
  gen_path_kth(), brute=path_kth_brute)


# ---------------------------------------------------------------- HARD 4: bridges
def find_bridges(s):
    n, edges = parse_graph(s)
    adj = [[] for _ in range(n + 1)]
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))
        adj[v].append((u, i))
    tin = [0] * (n + 1)
    low = [0] * (n + 1)
    pe = [-1] * (n + 1)
    it = [0] * (n + 1)
    timer = 1
    res = []
    for root in range(1, n + 1):
        if tin[root]:
            continue
        tin[root] = low[root] = timer
        timer += 1
        stack = [root]
        while stack:
            u = stack[-1]
            if it[u] < len(adj[u]):
                v, e = adj[u][it[u]]
                it[u] += 1
                if e == pe[u]:
                    continue
                if tin[v]:
                    low[u] = min(low[u], tin[v])
                else:
                    tin[v] = low[v] = timer
                    timer += 1
                    pe[v] = e
                    stack.append(v)
            else:
                stack.pop()
                if stack:
                    p = stack[-1]
                    low[p] = min(low[p], low[u])
                    if low[u] > tin[p]:
                        res.append((min(p, u), max(p, u)))
    res.sort()
    return '\n'.join([str(len(res))] + [f'{a} {b}' for a, b in res])


def count_components(n, edges, skip=-1):
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    comps = n
    for i, (u, v) in enumerate(edges):
        if i != skip:
            a, b = find(u), find(v)
            if a != b:
                parent[a] = b
                comps -= 1
    return comps


def find_bridges_brute(s):
    n, edges = parse_graph(s)
    if len(edges) <= 400:  # remove every edge in turn and see whether the component count grows
        base = count_components(n, edges)
        res = sorted((min(u, v), max(u, v)) for i, (u, v) in enumerate(edges) if count_components(n, edges, i) > base)
    else:  # BFS forest + mark the tree edges covered by non-tree edges
        adj = [[] for _ in range(n + 1)]
        for i, (u, v) in enumerate(edges):
            adj[u].append((v, i))
            adj[v].append((u, i))
        par = [0] * (n + 1)
        depth = [0] * (n + 1)
        seen = [False] * (n + 1)
        tree = set()
        for root in range(1, n + 1):
            if seen[root]:
                continue
            seen[root] = True
            par[root] = root
            q = deque([root])
            while q:
                u = q.popleft()
                for v, i in adj[u]:
                    if not seen[v]:
                        seen[v] = True
                        par[v], depth[v] = u, depth[u] + 1
                        tree.add(i)
                        q.append(v)
        jump = list(range(n + 1))

        def find(x):
            while jump[x] != x:
                jump[x] = jump[jump[x]]
                x = jump[x]
            return x

        for i, (u, v) in enumerate(edges):
            if i in tree:
                continue
            u, v = find(u), find(v)
            while u != v:
                if depth[u] < depth[v]:
                    u, v = v, u
                jump[u] = par[u]
                u = find(u)
        res = sorted((min(v, par[v]), max(v, par[v])) for v in range(1, n + 1) if par[v] != v and jump[v] == v)
    return '\n'.join([str(len(res))] + [f'{a} {b}' for a, b in res])


def gen_bridges():
    r = rng('g-bridge')
    ring = [(i, i % 6 + 1) for i in range(1, 7)]
    return seven([
        '1 0',
        '2 1\n1 2',
        graph_text(6, ring),
        graph_text(12, rand_edges(r, 12, 14)),
        graph_text(300, rand_edges(r, 300, 330)),
        graph_text(2000, chain_edges(r, 2000)),
        graph_text(5000, rand_edges(r, 5000, 4500)),
    ])


P(T, 'HARD', 'Tìm các cầu của đồ thị',
  'Một mạng lưới có n nút (đánh số từ 1 đến n) và m cáp nối hai chiều giữa các cặp nút (không có khuyên, không có cáp lặp; mạng có thể không liên thông). Một cáp được gọi là cầu (cáp xung yếu) nếu khi gỡ riêng cáp đó ra thì số thành phần liên thông của mạng tăng lên. Hãy tìm tất cả các cầu.\n\nĐầu vào: dòng 1 là n và m; m dòng tiếp theo, mỗi dòng gồm hai số u v.\nĐầu ra: dòng 1 là số cầu k; sau đó k dòng, mỗi dòng gồm hai số "a b" với a < b, sắp xếp tăng dần theo a rồi theo b.',
  '1 <= n <= 5000; 0 <= m <= 5000. Một đường đi dài có thể sâu tới n, nên cần duyệt không đệ quy hoặc tăng giới hạn đệ quy.',
  find_bridges, [('5 5\n1 2\n2 3\n3 1\n3 4\n4 5', '2\n3 4\n4 5'), ('3 3\n1 2\n2 3\n1 3', '0'), ('4 2\n1 2\n3 4', '2\n1 2\n3 4')],
  gen_bridges(), brute=find_bridges_brute)
