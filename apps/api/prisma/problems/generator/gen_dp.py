from functools import lru_cache
from itertools import combinations, permutations

from common import P, ints, rng

T = 'Quy hoạch động'
MOD = 10**9 + 7
LIMIT_CHARS = 60_000


def lines_of(s):
    return s.strip().split('\n')


# ---------------------------------------------------------------- EASY: đếm cách leo cầu thang
def stairs(s):
    n = int(s.split()[0])
    f = [0] * (n + 1)
    f[0] = 1
    for i in range(1, n + 1):
        f[i] = (f[i - 1] + (f[i - 2] if i >= 2 else 0) + (f[i - 3] if i >= 3 else 0)) % MOD
    return str(f[n])


def stairs_brute(s):
    n = int(s.split()[0])

    def mul(a, b):
        return [[sum(a[i][k] * b[k][j] for k in range(3)) % MOD for j in range(3)] for i in range(3)]

    result = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    base = [[1, 1, 1], [1, 0, 0], [0, 1, 0]]
    e = n
    while e:
        if e & 1:
            result = mul(result, base)
        base = mul(base, base)
        e >>= 1
    # vector (f(0), f(-1), f(-2)) = (1, 0, 0); f(n) = first component after n steps
    return str(result[0][0] % MOD)


P(T, 'EASY', 'Đếm cách leo cầu thang 1, 2 hoặc 3 bậc',
  'Một cầu thang có n bậc. Mỗi bước bạn có thể leo 1, 2 hoặc 3 bậc. Hai cách leo khác nhau nếu thứ tự các bước khác nhau (ví dụ 1+2 và 2+1 là hai cách). Đếm số cách leo đúng n bậc, lấy kết quả chia dư cho 1 000 000 007.\n\nĐầu vào: một số nguyên n.\nĐầu ra: số cách leo, modulo 1 000 000 007.',
  '1 <= n <= 10^6.',
  stairs, [('3', '4'), ('4', '7')], ['1', '2', '5', '20', '100', '100000', '1000000'], brute=stairs_brute)


# ---------------------------------------------------------------- EASY: tam giác số
def triangle(s):
    rows = [list(map(int, ln.split())) for ln in lines_of(s)[1:]]
    best = rows[-1][:]
    for r in range(len(rows) - 2, -1, -1):
        best = [rows[r][i] + max(best[i], best[i + 1]) for i in range(len(rows[r]))]
    return str(best[0])


def triangle_brute(s):
    rows = [list(map(int, ln.split())) for ln in lines_of(s)[1:]]
    n = len(rows)

    @lru_cache(maxsize=None)
    def f(r, c):  # giá trị lớn nhất của đường đi bắt đầu từ ô (r, c) đi xuống đáy
        if r == n - 1:
            return rows[r][c]
        return rows[r][c] + max(f(r + 1, c), f(r + 1, c + 1))

    return str(f(0, 0))


def gen_triangle():
    r = rng('tri')

    def make(n, lo, hi):
        return f'{n}\n' + '\n'.join(ints([r.randint(lo, hi) for _ in range(i + 1)]) for i in range(n))

    tests = ['1\n-5', '2\n1\n1 1', '5\n-3\n-1 -2\n-9 -4 -7\n-5 -6 -8 -1\n-2 -2 -2 -2 -3',
             make(8, -9, 9), make(40, -100, 100), make(100, -10**4, 10**4)]
    tests.append('100\n' + '\n'.join(ints([10**4] * (i + 1)) for i in range(100)))
    return tests


P(T, 'EASY', 'Tổng đường đi lớn nhất trong tam giác số',
  'Cho một tam giác số gồm n hàng, hàng thứ i có i số. Bắt đầu từ số ở đỉnh (hàng 1), mỗi bước bạn đi xuống hàng kế tiếp, tới một trong hai số kề ngay bên dưới: nếu đang ở vị trí j của hàng i thì có thể xuống vị trí j hoặc j+1 của hàng i+1. Tìm tổng lớn nhất của các số trên một đường đi từ đỉnh xuống hàng cuối.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo, dòng thứ i chứa i số nguyên.\nĐầu ra: tổng lớn nhất.',
  '1 <= n <= 100; |giá trị| <= 10^4.',
  triangle, [('4\n3\n7 4\n2 4 6\n8 5 9 3', '23'), ('3\n2\n3 4\n6 5 7', '13')], gen_triangle(), brute=triangle_brute)


# ---------------------------------------------------------------- EASY: tổng không kề nhau
def non_adjacent(s):
    a = list(map(int, lines_of(s)[1].split()))
    prev2, prev1 = 0, 0
    for x in a:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return str(prev1)


def non_adjacent_brute(s):
    a = list(map(int, lines_of(s)[1].split()))
    n = len(a)
    if n <= 14:
        best = 0
        for mask in range(1 << n):
            if mask & (mask >> 1):
                continue
            best = max(best, sum(a[i] for i in range(n) if mask >> i & 1))
        return str(best)
    take, skip = 0, 0  # take: tổng tốt nhất khi chọn phần tử cuối; skip: khi không chọn
    for x in a:
        take, skip = skip + x, max(take, skip)
    return str(max(take, skip))


def gen_non_adjacent():
    r = rng('na')
    tests = ['1\n7', '3\n4 1 4', '6\n0 0 0 0 0 0', '5\n5 5 5 5 5']
    tests.append('12\n' + ints([r.randint(0, 20) for _ in range(12)]))
    tests.append('2000\n' + ints([r.randint(0, 10**9) for _ in range(2000)]))
    tests.append('5000\n' + ints([r.randint(0, 10**9) for _ in range(5000)]))
    return tests


P(T, 'EASY', 'Tổng không kề nhau lớn nhất',
  'Cho dãy n số nguyên không âm a_1..a_n. Hãy chọn một số phần tử sao cho không có hai phần tử nào được chọn ở hai vị trí liền kề, và tổng các phần tử được chọn là lớn nhất (có thể chọn rỗng, khi đó tổng là 0). In ra tổng lớn nhất.\n\nĐầu vào: dòng 1 là n; dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= n <= 5000; 0 <= a_i <= 10^9.',
  non_adjacent, [('4\n2 7 9 3', '11'), ('5\n1 2 3 1 5', '9')], gen_non_adjacent(), brute=non_adjacent_brute)


# ---------------------------------------------------------------- EASY: chi phí leo cầu thang
def climb_cost(s):
    lines = lines_of(s)
    cost = list(map(int, lines[1].split()))
    a, b = 0, 0  # chi phí tối thiểu để đứng tại bậc i-2 và i-1 (chưa trả tiền bậc đó)
    for i in range(2, len(cost) + 1):
        a, b = b, min(b + cost[i - 1], a + cost[i - 2])
    return str(b)


def climb_cost_brute(s):
    import heapq
    cost = list(map(int, lines_of(s)[1].split()))
    n = len(cost)
    # Dijkstra trên đồ thị các bậc; vào bậc i thì trả cost[i], đích là nút n
    dist = {0: cost[0], 1: cost[1]}
    heap = [(cost[0], 0), (cost[1], 1)]
    while heap:
        d, i = heapq.heappop(heap)
        if d > dist.get(i, float('inf')):
            continue
        if i >= n:
            return str(d)
        for j in (i + 1, i + 2):
            nd = d + (cost[j] if j < n else 0)
            if nd < dist.get(j, float('inf')):
                dist[j] = nd
                heapq.heappush(heap, (nd, j))
    return ''


def gen_climb_cost():
    r = rng('cc')
    tests = ['2\n5 3', '2\n0 0', '3\n10 15 20', '5\n7 7 7 7 7']
    tests.append('12\n' + ints([r.randint(0, 20) for _ in range(12)]))
    tests.append('2000\n' + ints([r.randint(0, 999) for _ in range(2000)]))
    tests.append('9000\n' + ints([r.randint(0, 999) for _ in range(9000)]))
    return tests


P(T, 'EASY', 'Chi phí tối thiểu leo cầu thang',
  'Một cầu thang có n bậc, đi qua bậc i (đứng lên bậc đó) phải trả cost[i] đồng. Bạn có thể bắt đầu ở bậc 0 hoặc bậc 1. Mỗi bước leo 1 hoặc 2 bậc. Mục tiêu là vượt qua bậc cuối cùng, tức là tới vị trí ngay sau bậc n-1 (vị trí này không mất tiền). Tìm tổng chi phí nhỏ nhất.\n\nĐầu vào: dòng 1 là n; dòng 2 là n số cost[0..n-1].\nĐầu ra: chi phí nhỏ nhất.',
  '2 <= n <= 9000; 0 <= cost[i] <= 999.',
  climb_cost, [('3\n10 15 20', '15'), ('10\n1 100 1 1 1 100 1 1 100 1', '6')], gen_climb_cost(), brute=climb_cost_brute)


# ---------------------------------------------------------------- MEDIUM: đổi tiền
def coin_change(s):
    lines = lines_of(s)
    _, target = map(int, lines[0].split())
    coins = sorted(set(map(int, lines[1].split())))
    inf = target + 1
    dp = [0] + [inf] * target
    for x in range(1, target + 1):
        best = inf
        for c in coins:
            if c > x:
                break
            if dp[x - c] + 1 < best:
                best = dp[x - c] + 1
        dp[x] = best
    return str(dp[target] if dp[target] < inf else -1)


def coin_change_brute(s):
    lines = lines_of(s)
    _, target = map(int, lines[0].split())
    coins = set(map(int, lines[1].split()))
    seen = {0}
    frontier = [0]
    steps = 0
    while frontier:
        if target in seen:
            return str(steps)
        nxt = []
        for v in frontier:
            for c in coins:
                w = v + c
                if w <= target and w not in seen:
                    seen.add(w)
                    nxt.append(w)
        frontier = nxt
        steps += 1
    return '-1'


def gen_coin():
    r = rng('coin')
    tests = ['1 7\n2', '3 6\n1 3 4', '4 27\n10 9 5 1']
    k = 12
    tests.append(f'{k} 997\n' + ints(r.sample(range(2, 200), k)))
    tests.append('50 9999\n' + ints(r.sample(range(30, 5000), 50)))
    tests.append('100 10000\n' + ints(r.sample(range(1, 9000), 100)))
    tests.append('3 10000\n2 4 6')
    return tests


P(T, 'MEDIUM', 'Số đồng xu ít nhất để đổi tiền',
  'Có k loại đồng xu, mệnh giá của loại thứ i là c_i, mỗi loại có số lượng không giới hạn. Cần trả đúng số tiền S. Tìm số đồng xu ít nhất để tạo thành đúng S, hoặc in -1 nếu không thể.\n\nĐầu vào: dòng 1 gồm k và S; dòng 2 gồm k mệnh giá.\nĐầu ra: số đồng xu ít nhất hoặc -1.',
  '1 <= k <= 100; 1 <= S <= 10^4; 1 <= c_i <= 10^4. Chú ý: tham lam (luôn lấy đồng lớn nhất) có thể cho kết quả sai.',
  coin_change, [('3 11\n1 2 5', '3'), ('1 3\n2', '-1'), ('3 6\n1 3 4', '2')], gen_coin(), brute=coin_change_brute)


# ---------------------------------------------------------------- MEDIUM: LIS
def lis(s):
    from bisect import bisect_left
    a = list(map(int, lines_of(s)[1].split()))
    tails = []
    for x in a:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return str(len(tails))


def lis_brute(s):
    a = list(map(int, lines_of(s)[1].split()))
    n = len(a)
    if n <= 2500:
        dp = [1] * n
        for i in range(n):
            for j in range(i):
                if a[j] < a[i] and dp[j] + 1 > dp[i]:
                    dp[i] = dp[j] + 1
        return str(max(dp))
    # cây Fenwick lấy max theo giá trị (đã nén)
    vals = sorted(set(a))
    idx = {v: i + 1 for i, v in enumerate(vals)}
    m = len(vals)
    tree = [0] * (m + 1)
    best = 0
    for x in a:
        i = idx[x] - 1
        res = 0
        while i > 0:
            res = max(res, tree[i])
            i -= i & -i
        res += 1
        best = max(best, res)
        i = idx[x]
        while i <= m:
            tree[i] = max(tree[i], res)
            i += i & -i
    return str(best)


def gen_lis():
    r = rng('lis')
    tests = ['1\n5', '5\n3 3 3 3 3', '6\n1 2 3 4 5 6', '6\n6 5 4 3 2 1']
    tests.append('30\n' + ints([r.randint(-20, 20) for _ in range(30)]))
    tests.append('8000\n' + ints([r.randint(-10**4, 10**4) for _ in range(8000)]))
    tests.append('8000\n' + ints(sorted(r.randint(-10**4, 10**4) for _ in range(8000))))
    return tests


P(T, 'MEDIUM', 'Độ dài dãy con tăng dài nhất',
  'Cho dãy n số nguyên. Dãy con là dãy thu được bằng cách xóa một số phần tử (có thể không xóa) và giữ nguyên thứ tự còn lại. Tìm độ dài lớn nhất của một dãy con tăng ngặt (mỗi phần tử lớn hơn phần tử đứng trước nó).\n\nĐầu vào: dòng 1 là n; dòng 2 là n số nguyên.\nĐầu ra: độ dài dãy con tăng ngặt dài nhất.',
  '1 <= n <= 8000; |a_i| <= 10^4. Thuật toán O(n log n) được khuyến khích.',
  lis, [('8\n10 9 2 5 3 7 101 18', '4'), ('5\n7 7 7 7 7', '1')], gen_lis(), brute=lis_brute)


# ---------------------------------------------------------------- MEDIUM: LCS
def lcs(s):
    a, b = lines_of(s)[:2]
    prev = [0] * (len(b) + 1)
    for ch in a:
        cur = [0] * (len(b) + 1)
        for j, cb in enumerate(b, 1):
            cur[j] = prev[j - 1] + 1 if ch == cb else max(prev[j], cur[j - 1])
        prev = cur
    return str(prev[-1])


def lcs_brute(s):
    a, b = lines_of(s)[:2]
    n, m = len(a), len(b)
    f = [[0] * (m + 1) for _ in range(n + 1)]  # f[i][j]: LCS của hậu tố a[i:] và b[j:]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            f[i][j] = f[i + 1][j + 1] + 1 if a[i] == b[j] else max(f[i + 1][j], f[i][j + 1])
    return str(f[0][0])


def gen_lcs():
    r = rng('lcs')

    def word(n, alpha):
        return ''.join(r.choice(alpha) for _ in range(n))

    base = word(300, 'abcdefghijklmnopqrstuvwxyz')
    noisy = ''.join(c if r.random() < 0.8 else r.choice('abc') for c in base)
    return ['a\nb', 'abc\ndef', word(15, 'ab') + '\n' + word(12, 'ab'),
            word(200, 'abcd') + '\n' + word(250, 'abcd'),
            word(1000, 'abc') + '\n' + word(1000, 'abc'),
            base + '\n' + noisy,
            'a' * 1000 + '\n' + 'a' * 1000]


P(T, 'MEDIUM', 'Độ dài dãy con chung dài nhất',
  'Cho hai chuỗi s và t gồm chữ cái thường. Dãy con của một chuỗi là chuỗi thu được bằng cách xóa một số ký tự (có thể không xóa) và giữ nguyên thứ tự các ký tự còn lại. Tìm độ dài lớn nhất của một chuỗi là dãy con của cả s lẫn t.\n\nĐầu vào: dòng 1 là chuỗi s; dòng 2 là chuỗi t.\nĐầu ra: độ dài dãy con chung dài nhất.',
  '1 <= |s|, |t| <= 1000; chỉ gồm chữ cái a-z.',
  lcs, [('abcde\nace', '3'), ('abc\ndef', '0')], gen_lcs(), brute=lcs_brute)


# ---------------------------------------------------------------- MEDIUM: lưới có vật cản
def grid_paths(s):
    lines = lines_of(s)
    r, c = map(int, lines[0].split())
    grid = lines[1:1 + r]
    row = [0] * c
    for i in range(r):
        for j in range(c):
            if grid[i][j] == '#':
                row[j] = 0
            elif i == 0 and j == 0:
                row[j] = 1
            else:
                row[j] = ((row[j] if i else 0) + (row[j - 1] if j else 0)) % MOD
    return str(row[-1])


def grid_paths_brute(s):
    lines = lines_of(s)
    r, c = map(int, lines[0].split())
    grid = lines[1:1 + r]
    f = [[0] * (c + 1) for _ in range(r + 1)]  # f[i][j]: số đường đi từ ô (i, j) tới ô cuối
    for i in range(r - 1, -1, -1):
        for j in range(c - 1, -1, -1):
            if grid[i][j] == '#':
                continue
            if i == r - 1 and j == c - 1:
                f[i][j] = 1
            else:
                f[i][j] = (f[i + 1][j] + f[i][j + 1]) % MOD
    return str(f[0][0])


def gen_grid():
    r = rng('grid')

    def make(rows, cols, p):
        g = [[('#' if r.random() < p else '.') for _ in range(cols)] for _ in range(rows)]
        g[0][0] = '.'
        g[rows - 1][cols - 1] = '.'
        return f'{rows} {cols}\n' + '\n'.join(''.join(x) for x in g)

    tests = ['1 1\n.', '1 5\n.....', '3 3\n.#.\n.#.\n.#.', make(6, 7, 0.2),
             make(150, 150, 0.03), make(200, 200, 0.0), make(200, 200, 0.02)]
    return tests


P(T, 'MEDIUM', 'Số đường đi trong lưới có vật cản',
  'Cho lưới gồm R hàng và C cột; mỗi ô là ô trống "." hoặc vật cản "#". Một robot đứng ở ô trên cùng bên trái (hàng 1, cột 1) và muốn tới ô dưới cùng bên phải (hàng R, cột C). Mỗi bước robot chỉ được đi sang phải hoặc xuống dưới, vào một ô trống. Đếm số đường đi khác nhau, lấy kết quả chia dư cho 1 000 000 007.\n\nĐầu vào: dòng 1 là R và C; R dòng tiếp theo, mỗi dòng là C ký tự "." hoặc "#". Ô đầu và ô cuối luôn là ô trống.\nĐầu ra: số đường đi modulo 1 000 000 007 (có thể bằng 0).',
  '1 <= R, C <= 200.',
  grid_paths, [('3 3\n...\n.#.\n...', '2'), ('3 3\n.#.\n.#.\n.#.', '0')], gen_grid(), brute=grid_paths_brute)


# ---------------------------------------------------------------- HARD: cái túi 0/1 với sức chứa lớn
def knapsack_big(s):
    lines = lines_of(s)
    n, cap = map(int, lines[0].split())
    items = [tuple(map(int, ln.split())) for ln in lines[1:1 + n]]
    total = sum(v for _, v in items)
    inf = float('inf')
    least = [0] + [inf] * total  # least[v]: khối lượng nhỏ nhất để đạt đúng tổng giá trị v
    for w, v in items:
        for x in range(total, v - 1, -1):
            if least[x - v] + w < least[x]:
                least[x] = least[x - v] + w
    return str(max(v for v in range(total + 1) if least[v] <= cap))


def knapsack_big_brute(s):
    lines = lines_of(s)
    n, cap = map(int, lines[0].split())
    items = [tuple(map(int, ln.split())) for ln in lines[1:1 + n]]
    if n <= 16:
        best = 0
        for k in range(n + 1):
            for comb in combinations(items, k):
                if sum(w for w, _ in comb) <= cap:
                    best = max(best, sum(v for _, v in comb))
        return str(best)
    # tập các cặp (khối lượng, giá trị) không bị lấn át: giữ giá trị tăng dần theo khối lượng
    front = [(0, 0)]
    for w, v in items:
        merged = sorted(front + [(a + w, b + v) for a, b in front if a + w <= cap])
        front, top = [], -1
        for a, b in merged:
            if b > top:
                front.append((a, b))
                top = b
    return str(front[-1][1])


def gen_knapsack():
    r = rng('knap')

    def make(n, cap, wlo, whi, vlo, vhi):
        return f'{n} {cap}\n' + '\n'.join(f'{r.randint(wlo, whi)} {r.randint(vlo, vhi)}' for _ in range(n))

    tests = ['1 5\n6 100', '3 10\n5 4\n6 5\n4 3', '5 1000000000\n300000000 10\n400000000 20\n500000000 30\n600000000 40\n200000000 5',
             make(12, 50, 5, 30, 1, 30), make(15, 10**9, 10**8, 6 * 10**8, 1, 100),
             make(100, 10**9, 1, 10**9, 90, 100),
             make(100, 4 * 10**9, 10**7, 10**9, 1, 100)]
    return tests


P(T, 'HARD', 'Cái túi 0/1 với sức chứa cực lớn',
  'Có n món đồ, món thứ i có khối lượng w_i và giá trị v_i. Một chiếc túi chịu được tổng khối lượng tối đa W. Mỗi món được chọn tối đa một lần. Tìm tổng giá trị lớn nhất có thể mang theo mà tổng khối lượng không vượt quá W.\n\nĐầu vào: dòng 1 là n và W; n dòng tiếp theo, mỗi dòng là w_i và v_i.\nĐầu ra: tổng giá trị lớn nhất.',
  '1 <= n <= 100; 1 <= W <= 4*10^9; 1 <= w_i <= 10^9; 1 <= v_i <= 100. Vì W rất lớn nên bảng quy hoạch động theo khối lượng không khả thi.',
  knapsack_big, [('3 50\n10 60\n20 100\n30 120', '220'), ('2 5\n6 10\n7 20', '0')], gen_knapsack(), brute=knapsack_big_brute)


# ---------------------------------------------------------------- HARD: khoảng cách chỉnh sửa có chi phí
def edit_cost(s):
    lines = lines_of(s)
    ci, cd, cr = map(int, lines[0].split())
    a, b = lines[1], lines[2]
    prev = [j * ci for j in range(len(b) + 1)]
    for i in range(1, len(a) + 1):
        cur = [i * cd] + [0] * len(b)
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = min(prev[j - 1] + cr, prev[j] + cd, cur[j - 1] + ci)
        prev = cur
    return str(prev[-1])


def edit_cost_brute(s):
    lines = lines_of(s)
    ci, cd, cr = map(int, lines[0].split())
    a, b = lines[1], lines[2]
    n, m = len(a), len(b)
    f = [[0] * (m + 1) for _ in range(n + 1)]  # f[i][j]: chi phí biến hậu tố a[i:] thành b[j:]
    for i in range(n, -1, -1):
        for j in range(m, -1, -1):
            if i == n:
                f[i][j] = (m - j) * ci
            elif j == m:
                f[i][j] = (n - i) * cd
            else:
                best = min(f[i + 1][j] + cd, f[i][j + 1] + ci)
                best = min(best, f[i + 1][j + 1] + (0 if a[i] == b[j] else cr))
                f[i][j] = best
    return str(f[0][0])


def gen_edit():
    r = rng('edit')

    def word(n, alpha):
        return ''.join(r.choice(alpha) for _ in range(n))

    base = word(600, 'abcdefghij')
    mutated = ''.join(c for c in (x if r.random() < 0.9 else r.choice(['', 'z', 'y', x + 'q']) for x in base))
    return ['1 1 1\na\nb', '5 5 1\nabcdef\nazced',
            '1 100 100\nabcdefgh\nabcdefghijkl',
            f'3 2 4\n{word(20, "abc")}\n{word(25, "abc")}',
            f'2 3 5\n{word(300, "abcd")}\n{word(250, "abcd")}',
            f'1 1 2\n{word(800, "ab")}\n{word(800, "ab")}',
            f'3 2 4\n{base}\n{mutated}']


P(T, 'HARD', 'Khoảng cách chỉnh sửa có chi phí',
  'Cho hai chuỗi s và t. Bạn có thể biến đổi s bằng ba loại thao tác: chèn một ký tự vào vị trí bất kỳ (chi phí ci), xóa một ký tự bất kỳ (chi phí cd), thay một ký tự bằng ký tự khác (chi phí cr). Tìm tổng chi phí nhỏ nhất để biến s thành t.\n\nĐầu vào: dòng 1 gồm ba số ci, cd, cr; dòng 2 là chuỗi s; dòng 3 là chuỗi t.\nĐầu ra: chi phí nhỏ nhất.',
  '1 <= |s|, |t| <= 800; chỉ gồm chữ cái a-z; 1 <= ci, cd, cr <= 100.',
  edit_cost, [('1 1 1\nkitten\nsitting', '3'), ('2 3 4\nab\nba', '5')], gen_edit(), brute=edit_cost_brute)


# ---------------------------------------------------------------- HARD: nhân chuỗi ma trận
def matrix_chain(s):
    lines = lines_of(s)
    n = int(lines[0])
    p = list(map(int, lines[1].split()))
    inf = float('inf')
    dp = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            best = inf
            for k in range(i, j):
                cost = dp[i][k] + dp[k + 1][j] + p[i] * p[k + 1] * p[j + 1]
                if cost < best:
                    best = cost
            dp[i][j] = best
    return str(dp[0][n - 1])


def matrix_chain_brute(s):
    lines = lines_of(s)
    n = int(lines[0])
    p = list(map(int, lines[1].split()))

    @lru_cache(maxsize=None)
    def f(i, j):  # chi phí nhỏ nhất để nhân các ma trận i..j (top-down)
        if i == j:
            return 0
        return min(f(i, k) + f(k + 1, j) + p[i] * p[k + 1] * p[j + 1] for k in range(i, j))

    return str(f(0, n - 1))


def gen_matrix_chain():
    r = rng('mc')

    def make(n, lo, hi):
        return f'{n}\n' + ints([r.randint(lo, hi) for _ in range(n + 1)])

    return ['1\n5 7', '2\n10 20 30', '5\n1 1 1 1 1 1', make(8, 1, 20), make(30, 1, 100),
            make(100, 1, 1000), '150\n' + ints([1000] * 151)]


P(T, 'HARD', 'Nhân chuỗi ma trận với chi phí nhỏ nhất',
  'Cho n ma trận A_1, A_2, ..., A_n cần nhân với nhau theo đúng thứ tự (phép nhân ma trận có tính kết hợp nên ta được chọn cách đặt dấu ngoặc). Ma trận A_i có kích thước p_{i-1} x p_i. Nhân hai ma trận kích thước a x b và b x c tốn a*b*c phép nhân số. Tìm số phép nhân số nhỏ nhất để tính tích A_1 x ... x A_n.\n\nĐầu vào: dòng 1 là n; dòng 2 gồm n+1 số p_0, p_1, ..., p_n.\nĐầu ra: số phép nhân nhỏ nhất (bằng 0 nếu n = 1).',
  '1 <= n <= 150; 1 <= p_i <= 1000.',
  matrix_chain, [('3\n10 30 5 60', '4500'), ('4\n40 20 30 10 30', '26000')], gen_matrix_chain(), brute=matrix_chain_brute)


# ---------------------------------------------------------------- HARD: TSP bitmask
def tsp(s):
    lines = lines_of(s)
    n = int(lines[0])
    d = [list(map(int, ln.split())) for ln in lines[1:1 + n]]
    if n == 1:
        return '0'
    inf = float('inf')
    full = 1 << n
    dp = [[inf] * n for _ in range(full)]  # dp[mask][i]: đi từ 0 qua tập mask, đang ở i
    dp[1][0] = 0
    for mask in range(1, full, 2):
        row = dp[mask]
        for i in range(n):
            cur = row[i]
            if cur == inf:
                continue
            for j in range(1, n):
                if mask >> j & 1:
                    continue
                nm = mask | 1 << j
                v = cur + d[i][j]
                if v < dp[nm][j]:
                    dp[nm][j] = v
    return str(min(dp[full - 1][i] + d[i][0] for i in range(1, n)))


def tsp_brute(s):
    lines = lines_of(s)
    n = int(lines[0])
    d = [list(map(int, ln.split())) for ln in lines[1:1 + n]]
    if n == 1:
        return '0'
    if n <= 8:
        best = min(sum(d[a][b] for a, b in zip((0,) + perm, perm + (0,))) for perm in permutations(range(1, n)))
        return str(best)

    @lru_cache(maxsize=None)
    def f(pos, rest):  # chi phí nhỏ nhất đi từ pos qua các thành phố trong rest rồi về 0
        if rest == 0:
            return d[pos][0]
        return min(d[pos][j] + f(j, rest & ~(1 << j)) for j in range(1, n) if rest >> j & 1)

    return str(f(0, ((1 << n) - 1) & ~1))


def gen_tsp():
    r = rng('tsp')

    def make(n, lo, hi, symmetric=False):
        d = [[0 if i == j else r.randint(lo, hi) for j in range(n)] for i in range(n)]
        if symmetric:
            for i in range(n):
                for j in range(i):
                    d[i][j] = d[j][i]
        return f'{n}\n' + '\n'.join(ints(row) for row in d)

    return ['1\n0', '2\n0 5\n7 0', make(5, 1, 20), make(8, 1, 100, True),
            make(11, 1, 50), make(12, 1, 1000), '12\n' + '\n'.join(ints([0 if i == j else 7 for j in range(12)]) for i in range(12))]


P(T, 'HARD', 'Chu trình qua mọi thành phố ngắn nhất',
  'Một người giao hàng xuất phát từ thành phố 0, phải đi qua mỗi thành phố khác đúng một lần rồi quay về thành phố 0. Cho ma trận d, trong đó d[i][j] là chi phí đi thẳng từ thành phố i tới thành phố j (không nhất thiết d[i][j] = d[j][i]). Tìm tổng chi phí nhỏ nhất của một hành trình như vậy.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo, mỗi dòng gồm n số của ma trận d.\nĐầu ra: tổng chi phí nhỏ nhất (bằng 0 nếu n = 1).',
  '1 <= n <= 12; d[i][i] = 0; 1 <= d[i][j] <= 1000 với i khác j.',
  tsp, [('4\n0 10 15 20\n10 0 35 25\n15 35 0 30\n20 25 30 0', '80'), ('3\n0 1 100\n100 0 1\n1 100 0', '3')], gen_tsp(), brute=tsp_brute)
