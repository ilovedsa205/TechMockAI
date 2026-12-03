import itertools
from collections import Counter

from common import P, ints, rng

T = 'Đệ quy và quay lui'


# ---------------------------------------------------------------- EASY
def power_mod(s):
    a, b, m = map(int, s.split())

    def pw(a, b):
        if b == 0:
            return 1 % m
        half = pw(a, b // 2)
        r = half * half % m
        return r * a % m if b % 2 else r

    return str(pw(a % m, b))


def power_mod_brute(s):
    a, b, m = map(int, s.split())
    return str(pow(a, b, m))


def gen_power():
    r = rng('rec-pow')
    tests = ['2 10 1000', '0 0 7', '5 0 1', '0 5 13', '1000000000 1000000000000000000 1000000000', '7 1000000000000000000 1000000007',
             '123456789 987654321987654321 999999937', '3 1 2']
    for _ in range(4):
        tests.append(f'{r.randint(0, 10**9)} {r.randint(0, 10**18)} {r.randint(1, 10**9)}')
    return tests


P(T, 'EASY', 'Lũy thừa nhanh bằng đệ quy',
  'Tính a^b mod m bằng đệ quy chia đôi số mũ: a^b = (a^(b/2))^2, nhân thêm a khi b lẻ. Quy ước a^0 = 1 (rồi lấy phần dư theo m).\n\nĐầu vào: một dòng gồm ba số nguyên a, b, m.\nĐầu ra: một số nguyên là phần dư của a^b khi chia cho m.',
  '0 <= a <= 10^9; 0 <= b <= 10^18; 1 <= m <= 10^9. Độ sâu đệ quy chỉ khoảng log2(b).',
  power_mod, [('2 10 1000', '24'), ('3 0 5', '1'), ('5 3 7', '6')], gen_power(), brute=power_mod_brute)


def digit_sum_rep(s):
    def f(t):
        if len(t) == 1:
            return 0, t
        k, d = f(str(sum(map(int, t))))
        return k + 1, d

    k, d = f(s.strip())
    return f'{k} {d}'


def digit_sum_rep_brute(s):
    t = s.strip()
    k = 0
    while len(t) > 1:
        t = str(sum(int(c) for c in t))
        k += 1
    return f'{k} {t}'


def gen_digit_sum():
    r = rng('rec-ds')
    tests = ['0', '9', '10', '38', '99', '123456789', '1' + '0' * 49999, '9' * 50000]
    for n in (30, 1000, 20000):
        tests.append(str(r.randint(1, 9)) + ''.join(r.choice('0123456789') for _ in range(n - 1)))
    return tests


P(T, 'EASY', 'Tổng chữ số lặp lại',
  'Cho một số nguyên không âm N rất lớn viết dưới dạng chuỗi chữ số. Lặp lại thao tác "thay số hiện tại bằng tổng các chữ số của nó" cho đến khi chỉ còn một chữ số. Hãy cho biết cần thực hiện thao tác bao nhiêu lần và chữ số cuối cùng là gì (nếu N đã có một chữ số thì số lần là 0).\n\nĐầu vào: một dòng chứa N (không có số 0 ở đầu, trừ khi N = 0).\nĐầu ra: hai số nguyên cách nhau một dấu cách: số lần thực hiện thao tác và chữ số cuối cùng.',
  'N có từ 1 đến 50 000 chữ số.',
  digit_sum_rep, [('38', '2 2'), ('9', '0 9'), ('999999999999', '2 9')], gen_digit_sum(), brute=digit_sum_rep_brute)


def hanoi(s):
    n = int(s.split()[0])
    moves = []

    def move(k, a, b, c):
        if k == 0:
            return
        move(k - 1, a, c, b)
        moves.append(f'{k} {a} {c}')
        move(k - 1, b, a, c)

    move(n, 'A', 'B', 'C')
    return '\n'.join([str(len(moves))] + moves)


def hanoi_brute(s):
    n = int(s.split()[0])
    pegs = {'A': list(range(n, 0, -1)), 'B': [], 'C': []}
    cycle = ['A', 'C', 'B'] if n % 2 else ['A', 'B', 'C']
    moves = []
    while len(pegs['C']) < n:
        # bước lẻ: dời đĩa 1 theo vòng; bước chẵn: dời đĩa hợp lệ khác
        src = next(p for p in cycle if pegs[p] and pegs[p][-1] == 1)
        dst = cycle[(cycle.index(src) + 1) % 3]
        pegs[dst].append(pegs[src].pop())
        moves.append(f'1 {src} {dst}')
        if len(pegs['C']) == n:
            break
        x, y = [p for p in cycle if p != dst]
        tx, ty = (pegs[x][-1] if pegs[x] else 99), (pegs[y][-1] if pegs[y] else 99)
        if tx < ty:
            pegs[y].append(pegs[x].pop())
            moves.append(f'{tx} {x} {y}')
        else:
            pegs[x].append(pegs[y].pop())
            moves.append(f'{ty} {y} {x}')
    return '\n'.join([str(len(moves))] + moves)


P(T, 'EASY', 'Tháp Hà Nội liệt kê các bước',
  'Có ba cọc A, B, C và n đĩa kích thước 1..n (đĩa 1 nhỏ nhất) xếp chồng ở cọc A, đĩa lớn ở dưới. Mỗi bước chuyển đúng một đĩa trên cùng từ cọc này sang cọc khác, không được đặt đĩa lớn lên đĩa nhỏ. Hãy chuyển cả chồng sang cọc C với số bước ít nhất (cách chuyển tối ưu là duy nhất).\n\nĐầu vào: một số nguyên n.\nĐầu ra: dòng đầu là số bước; mỗi dòng tiếp theo mô tả một bước theo định dạng "d X Y" nghĩa là chuyển đĩa d từ cọc X sang cọc Y.',
  '1 <= n <= 10.',
  hanoi, [('1', '1\n1 A C'), ('2', '3\n1 A B\n2 A C\n1 B C'), ('3', '7\n1 A C\n2 A B\n1 C B\n3 A C\n1 B A\n2 B C\n1 A C')], ['1', '2', '3', '4', '5', '6', '7', '8', '10'], brute=hanoi_brute)


def count_subsets(s):
    t = s.split()
    n, target = int(t[0]), int(t[1])
    a = list(map(int, t[2:2 + n]))

    def rec(i, remain):
        if i == n:
            return 1 if remain == 0 else 0
        return rec(i + 1, remain) + rec(i + 1, remain - a[i])

    return str(rec(0, target))


def count_subsets_brute(s):
    t = s.split()
    n, target = int(t[0]), int(t[1])
    ways = Counter({0: 1})
    for x in map(int, t[2:2 + n]):
        nxt = Counter(ways)
        for v, c in ways.items():
            nxt[v + x] += c
        ways = nxt
    return str(ways[target])


def gen_subsets():
    r = rng('rec-cs')
    tests = ['1 0\n5', '1 5\n5', '3 0\n0 0 0', '4 7\n1 2 3 4', '5 -1\n-3 2 1 -4 5', '6 10\n5 5 5 5 5 5']
    for n, lo, hi, in_range in [(10, -5, 5, True), (14, -20, 20, True), (18, -3, 3, True), (18, 0, 10, True), (18, -10**6, 10**6, False)]:
        a = [r.randint(lo, hi) for _ in range(n)]
        pick = r.sample(range(n), r.randint(1, n))
        target = sum(a[i] for i in pick)
        tests.append(f'{n} {target}\n{ints(a)}')
    return tests


P(T, 'EASY', 'Đếm tập con có tổng cho trước',
  'Cho mảng a gồm n số nguyên (có thể âm hoặc bằng 0) và một số S. Đếm số cách chọn một tập con các vị trí (tính cả tập rỗng) sao cho tổng các phần tử được chọn bằng S. Hai cách chọn khác nhau nếu tập vị trí khác nhau, kể cả khi giá trị trùng nhau.\n\nĐầu vào: dòng 1 gồm n và S; dòng 2 gồm n số nguyên.\nĐầu ra: một số nguyên là số cách chọn.',
  '1 <= n <= 18; |a_i| <= 10^6; |S| <= 10^8. Vét cạn 2^n tập con là đủ nhanh.',
  count_subsets, [('4 7\n1 2 3 4', '2'), ('3 0\n0 0 0', '8')], gen_subsets(), brute=count_subsets_brute)


# ---------------------------------------------------------------- MEDIUM
def perms(s):
    cnt = Counter(s.split()[0])
    keys = sorted(cnt)
    n = sum(cnt.values())
    out, cur = [], []

    def rec():
        if len(cur) == n:
            out.append(''.join(cur))
            return
        for ch in keys:
            if cnt[ch]:
                cnt[ch] -= 1
                cur.append(ch)
                rec()
                cur.pop()
                cnt[ch] += 1

    rec()
    return '\n'.join(out)


def perms_brute(s):
    return '\n'.join(sorted({''.join(p) for p in itertools.permutations(s.split()[0])}))


def gen_perms():
    r = rng('rec-perm')
    tests = ['a', 'aa', 'ab', 'zzzzzzz', 'aabb', 'abcd', 'banana', 'abcdefg', 'aabbccd']
    for n in (5, 6, 7):
        tests.append(''.join(r.choice('abcde') for _ in range(n)))
    return tests


P(T, 'MEDIUM', 'Hoán vị theo thứ tự từ điển',
  'Cho chuỗi s gồm các chữ cái thường (có thể có ký tự lặp). Liệt kê tất cả các hoán vị phân biệt của s theo thứ tự từ điển tăng dần, mỗi hoán vị một dòng (hai hoán vị giống hệt nhau chỉ được in một lần).\n\nĐầu vào: một dòng chứa s.\nĐầu ra: mỗi dòng một hoán vị.',
  '1 <= |s| <= 7. Số dòng đầu ra tối đa 5040.',
  perms, [('abc', 'abc\nacb\nbac\nbca\ncab\ncba'), ('aab', 'aab\naba\nbaa')], gen_perms(), brute=perms_brute)


def comb_sum(s):
    t = s.split()
    n, target = int(t[0]), int(t[1])
    cands = sorted(map(int, t[2:2 + n]))
    out, cur = [], []

    def rec(start, remain):
        if remain == 0:
            out.append(' '.join(map(str, cur)))
            return
        for i in range(start, n):
            if cands[i] > remain:
                break
            cur.append(cands[i])
            rec(i, remain - cands[i])
            cur.pop()

    rec(0, target)
    return '\n'.join(out) if out else '-1'


def comb_sum_brute(s):
    t = s.split()
    n, target = int(t[0]), int(t[1])
    dp = [[] for _ in range(target + 1)]
    dp[0] = [()]
    for c in sorted(map(int, t[2:2 + n])):  # knapsack vô hạn: xử lý từng giá trị, dp[v] là các bộ không giảm
        for v in range(c, target + 1):
            for comb in dp[v - c]:
                dp[v].append(comb + (c,))
    res = sorted(dp[target])
    return '\n'.join(' '.join(map(str, x)) for x in res) if res else '-1'


def gen_comb():
    r = rng('rec-comb')
    tests = ['1 5\n5', '1 7\n2', '3 1\n2 3 4', '4 7\n7 3 2 6', '3 8\n5 3 2', '5 12\n1 2 3 4 5']
    for n, hi, tg in [(5, 12, 25), (8, 20, 35), (10, 40, 40), (6, 9, 30), (10, 50, 33)]:
        while True:
            a = r.sample(range(1, hi + 1), n)
            inp = f'{n} {tg}\n{ints(a)}'
            out = comb_sum(inp)
            if 0 < out.count('\n') + 1 <= 2500 and len(out) <= 30000 and out != '-1':
                break
        tests.append(inp)
    return tests


P(T, 'MEDIUM', 'Tổ hợp có tổng bằng mục tiêu',
  'Cho n số nguyên dương phân biệt và một số mục tiêu T. Mỗi số được dùng không giới hạn số lần. Liệt kê mọi tổ hợp (không tính thứ tự các phần tử) có tổng đúng bằng T. Mỗi tổ hợp in theo thứ tự không giảm, các tổ hợp được in theo thứ tự từ điển (so sánh từng phần tử như số). Nếu không có tổ hợp nào, in -1.\n\nĐầu vào: dòng 1 gồm n và T; dòng 2 gồm n số nguyên dương (không nhất thiết đã sắp xếp).\nĐầu ra: mỗi dòng một tổ hợp, các số cách nhau một dấu cách.',
  '1 <= n <= 10; 1 <= a_i <= 50; 1 <= T <= 40. Số tổ hợp tìm được không vượt quá 2500.',
  comb_sum, [('4 7\n2 3 6 7', '2 2 3\n7'), ('3 8\n3 5 2', '2 2 2 2\n2 3 3\n3 5'), ('2 3\n2 4', '-1')], gen_comb(), brute=comb_sum_brute)


def parens(s):
    n = int(s.split()[0])
    out, cur, stack = [], [], []
    match = {'(': ')', '[': ']'}

    def rec(opened):
        if len(cur) == 2 * n:
            out.append(''.join(cur))
            return
        # thứ tự ASCII: '(' < ')' < '[' < ']'
        if opened < n:
            cur.append('(')
            stack.append(')')
            rec(opened + 1)
            stack.pop()
            cur.pop()
        if stack and stack[-1] == ')':
            cur.append(stack.pop())
            rec(opened)
            stack.append(')')
            cur.pop()
        if opened < n:
            cur.append('[')
            stack.append(']')
            rec(opened + 1)
            stack.pop()
            cur.pop()
        if stack and stack[-1] == ']':
            cur.append(stack.pop())
            rec(opened)
            stack.append(']')
            cur.pop()

    rec(0)
    return '\n'.join(out)


def parens_brute(s):
    n = int(s.split()[0])
    memo = {}

    def gen(k):  # S = "" | "(" S ")" S | "[" S "]" S
        if k in memo:
            return memo[k]
        if k == 0:
            res = ['']
        else:
            res = []
            for inner in range(k):
                for a in gen(inner):
                    for b in gen(k - 1 - inner):
                        res.append('(' + a + ')' + b)
                        res.append('[' + a + ']' + b)
        memo[k] = res
        return res

    return '\n'.join(sorted(gen(n)))


P(T, 'MEDIUM', 'Sinh dãy ngoặc hợp lệ hai loại',
  'Một dãy ngoặc hợp lệ gồm n cặp ngoặc, mỗi cặp là "()" hoặc "[]", sao cho mỗi ngoặc mở được đóng đúng loại và đúng thứ tự lồng nhau. Liệt kê tất cả các dãy hợp lệ có đúng n cặp theo thứ tự từ điển tăng dần theo mã ASCII (tức là "(" < ")" < "[" < "]"), mỗi dãy một dòng.\n\nĐầu vào: một số nguyên n.\nĐầu ra: mỗi dòng một dãy ngoặc có độ dài 2n.',
  '1 <= n <= 5. Số dãy là Catalan(n) x 2^n, tối đa 1344.',
  parens, [('1', '()\n[]'), ('2', '(())\n()()\n()[]\n([])\n[()]\n[[]]\n[]()\n[][]')], ['1', '2', '3', '4', '5'], brute=parens_brute)


def pal_partition(s):
    t = s.split()[0]
    n = len(t)
    out, cur = [], []

    def rec(i):
        if i == n:
            out.append(' '.join(cur))
            return
        for j in range(i + 1, n + 1):
            piece = t[i:j]
            if piece == piece[::-1]:
                cur.append(piece)
                rec(j)
                cur.pop()

    rec(0)
    return '\n'.join(out)


def pal_partition_brute(s):
    t = s.split()[0]
    n = len(t)
    res = []
    for mask in range(1 << (n - 1)):
        cuts = [0] + [i + 1 for i in range(n - 1) if mask >> i & 1] + [n]
        pieces = [t[cuts[k]:cuts[k + 1]] for k in range(len(cuts) - 1)]
        if all(p == p[::-1] for p in pieces):
            res.append(([len(p) for p in pieces], ' '.join(pieces)))
    res.sort()
    return '\n'.join(x[1] for x in res)


def gen_pal():
    r = rng('rec-pal')
    tests = ['a', 'ab', 'aa', 'aaaaaaaaaaa', 'abcdefghijk', 'abacaba', 'racecar', 'aabaa']
    for n, alpha in [(8, 'ab'), (10, 'ab'), (11, 'abc'), (11, 'a'), (9, 'abc')]:
        tests.append(''.join(r.choice(alpha) for _ in range(n)))
    return tests


P(T, 'MEDIUM', 'Phân hoạch chuỗi thành palindrome',
  'Cho chuỗi s. Hãy liệt kê mọi cách cắt s thành các chuỗi con liên tiếp sao cho mỗi chuỗi con đều là palindrome. Các cách cắt được in theo thứ tự: so sánh độ dài mảnh đầu tiên (ngắn hơn trước), nếu bằng nhau thì so sánh tiếp mảnh thứ hai, và cứ thế (đây chính là thứ tự duyệt đệ quy thử mảnh đầu ngắn nhất trước).\n\nĐầu vào: một dòng chứa s.\nĐầu ra: mỗi dòng một cách cắt, các mảnh cách nhau một dấu cách.',
  '1 <= |s| <= 11; s gồm chữ cái thường. Số cách cắt tối đa 1024.',
  pal_partition, [('aab', 'a a b\naa b'), ('aba', 'a b a\naba')], gen_pal(), brute=pal_partition_brute)


# ---------------------------------------------------------------- HARD
def queens_obstacles(s):
    t = s.split()
    n = int(t[0])
    allowed = []
    for row in t[1:1 + n]:
        allowed.append(sum(1 << j for j, c in enumerate(row) if c == '.'))
    full = (1 << n) - 1

    def rec(r, cols, d1, d2):
        if r == n:
            return 1
        total = 0
        avail = allowed[r] & ~(cols | d1 | d2) & full
        while avail:
            bit = avail & -avail
            avail ^= bit
            total += rec(r + 1, cols | bit, ((d1 | bit) << 1) & full, (d2 | bit) >> 1)
        return total

    return str(rec(0, 0, 0, 0))


def queens_brute(s):
    t = s.split()
    n = int(t[0])
    g = t[1:1 + n]
    cols, a, b = set(), set(), set()

    def rec(r):
        if r == n:
            return 1
        total = 0
        for c in range(n):
            if g[r][c] == '.' and c not in cols and r - c not in a and r + c not in b:
                cols.add(c)
                a.add(r - c)
                b.add(r + c)
                total += rec(r + 1)
                cols.remove(c)
                a.remove(r - c)
                b.remove(r + c)
        return total

    return str(rec(0))


def gen_queens():
    r = rng('rec-queen')

    def grid(n, blocked):
        g = [['.'] * n for _ in range(n)]
        for (i, j) in blocked:
            g[i][j] = '#'
        return f'{n}\n' + '\n'.join(''.join(row) for row in g)

    tests = [grid(1, []), grid(1, [(0, 0)]), grid(2, []), grid(4, []), grid(5, [(2, 2)]), grid(6, []), grid(8, []), grid(8, [(0, 0), (7, 7), (3, 4)])]
    for n, k in [(9, 3), (10, 5), (10, 0), (11, 4), (11, 0)]:
        cells = [(i, j) for i in range(n) for j in range(n)]
        tests.append(grid(n, r.sample(cells, k)))
    return tests


P(T, 'HARD', 'N quân hậu với ô bị cấm',
  'Trên bàn cờ n x n có một số ô bị cấm (ký hiệu "#"), các ô còn lại trống (ký hiệu "."). Hãy đếm số cách đặt đúng n quân hậu lên các ô trống sao cho không có hai quân nào ăn được nhau (cùng hàng, cùng cột hoặc cùng đường chéo). Ô bị cấm chỉ không được đặt quân; nó không chắn đường đi của quân hậu.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng gồm n ký tự "." hoặc "#".\nĐầu ra: một số nguyên là số cách đặt.',
  '1 <= n <= 11. Cần cắt tỉa tốt (bitmask hoặc tập cột/chéo), vét cạn mọi cách đặt sẽ quá chậm.',
  queens_obstacles, [('4\n....\n....\n....\n....', '2'), ('4\n.#..\n....\n....\n....', '1'), ('3\n...\n...\n...', '0')], gen_queens(), brute=queens_brute)


SUDOKU_INPUTS = [
    '504007300032100800680002054045736209020080706076000085263041078491578623758023900',  # 50 gợi ý
    '000000300650000007002074000005038001200000600860902475300241706576093014120065839',  # 40
    '020070000010908003005300000700000620062000385030026017159800000840207000070005030',  # 32
    '504000000986002050000040800070030005165800000000000780730000901052600070000000040',  # 27
    '304090000020000030080540010600000000032080060010050043000000000000000789041008050',  # 25
    '800000000003600000070090200050007000000045700000100030001000068008500010090000400',  # rất khó với vét cạn
    '000000010400000000020000000000050407008000300001090000300400200050100000000806000',  # 17 gợi ý
]


def _sudoku_inputs(flat_list):
    return ['\n'.join(p[i * 9:(i + 1) * 9] for i in range(9)) for p in flat_list]


def sudoku(s):
    cells = [int(c) for c in ''.join(s.split())]
    rows, cols, boxes = [0] * 9, [0] * 9, [0] * 9
    for i, v in enumerate(cells):
        if v:
            bit = 1 << v
            rows[i // 9] |= bit
            cols[i % 9] |= bit
            boxes[i // 27 * 3 + i % 9 // 3] |= bit

    def candidates(i):
        return ~(rows[i // 9] | cols[i % 9] | boxes[i // 27 * 3 + i % 9 // 3]) & 0x3FE

    def solve():
        best, best_mask, best_cnt = -1, 0, 10
        for i in range(81):
            if cells[i] == 0:
                m = candidates(i)
                c = bin(m).count('1')
                if c < best_cnt:
                    best, best_mask, best_cnt = i, m, c
                    if c <= 1:
                        break
        if best < 0:
            return True
        if best_cnt == 0:
            return False
        r, c, b = best // 9, best % 9, best // 27 * 3 + best % 9 // 3
        for v in range(1, 10):
            bit = 1 << v
            if best_mask & bit:
                cells[best] = v
                rows[r] |= bit
                cols[c] |= bit
                boxes[b] |= bit
                if solve():
                    return True
                cells[best] = 0
                rows[r] &= ~bit
                cols[c] &= ~bit
                boxes[b] &= ~bit
        return False

    assert solve()
    return '\n'.join(''.join(map(str, cells[i * 9:(i + 1) * 9])) for i in range(9))


def sudoku_brute(s):
    """Đếm nghiệm bằng tập ứng viên (chọn ô ít ứng viên nhất), kiểm tra đề có đúng một nghiệm rồi trả về nghiệm đó."""
    g = [int(c) for c in ''.join(s.split())]
    found = []

    def cand(i):
        r, c = divmod(i, 9)
        used = {g[r * 9 + k] for k in range(9)} | {g[k * 9 + c] for k in range(9)}
        br, bc = r // 3 * 3, c // 3 * 3
        used |= {g[(br + x) * 9 + bc + y] for x in range(3) for y in range(3)}
        return [v for v in range(1, 10) if v not in used]

    def rec():
        if len(found) > 1:
            return
        best, options = None, None
        for i in range(81):
            if g[i] == 0:
                c = cand(i)
                if options is None or len(c) < len(options):
                    best, options = i, c
                    if not c:
                        return
        if best is None:
            found.append(g[:])
            return
        for v in options:
            g[best] = v
            rec()
        g[best] = 0

    rec()
    assert len(found) == 1, 'đề không có nghiệm duy nhất'
    return '\n'.join(''.join(map(str, found[0][i * 9:(i + 1) * 9])) for i in range(9))


_FULL = '534678912672195348198342567859761423426853791713924856961537284287419635345286179'
_ONE_BLANK = _FULL[:40] + '0' + _FULL[41:]
_NO_BLANK = _FULL

P(T, 'HARD', 'Giải Sudoku 9x9',
  'Giải một bảng Sudoku 9x9: điền các chữ số 1-9 vào ô trống sao cho mỗi hàng, mỗi cột và mỗi khối con 3x3 đều chứa đủ các chữ số từ 1 đến 9 đúng một lần. Đề bài luôn có đúng một nghiệm.\n\nĐầu vào: 9 dòng, mỗi dòng gồm 9 ký tự chữ số; chữ số 0 là ô trống.\nĐầu ra: 9 dòng, mỗi dòng 9 chữ số của bảng đã điền đầy đủ.',
  'Đề có đúng một nghiệm. Cần chọn ô có ít ứng viên nhất (hoặc cắt tỉa tương đương) để chạy kịp với đề khó.',
  sudoku,
  [('\n'.join(SUDOKU_INPUTS[0][i * 9:(i + 1) * 9] for i in range(9)),
    '514867392\n932154867\n687392154\n845736219\n129485736\n376219485\n263941578\n491578623\n758623941'),
   ('\n'.join(_ONE_BLANK[i * 9:(i + 1) * 9] for i in range(9)), '\n'.join(_FULL[i * 9:(i + 1) * 9] for i in range(9)))],
  _sudoku_inputs(SUDOKU_INPUTS[1:] + [_ONE_BLANK, _NO_BLANK]), brute=sudoku_brute)


def word_search_many(s):
    t = s.split()
    rr, cc = int(t[0]), int(t[1])
    grid = t[2:2 + rr]
    w = int(t[2 + rr])
    words = t[3 + rr:3 + rr + w]
    trie = {}
    for word in words:
        node = trie
        for ch in word:
            node = node.setdefault(ch, {})
        node['$'] = word
    found = set()

    def dfs(i, j, node):
        ch = grid[i][j]
        nxt = node.get(ch)
        if nxt is None:
            return
        if '$' in nxt:
            found.add(nxt['$'])
        grid[i] = grid[i][:j] + '#' + grid[i][j + 1:]
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if 0 <= a < rr and 0 <= b < cc and grid[a][b] != '#':
                dfs(a, b, nxt)
        grid[i] = grid[i][:j] + ch + grid[i][j + 1:]

    for i in range(rr):
        for j in range(cc):
            dfs(i, j, trie)
    res = sorted(found)
    return '\n'.join([str(len(res))] + res)


def word_search_brute(s):
    t = s.split()
    rr, cc = int(t[0]), int(t[1])
    grid = t[2:2 + rr]
    w = int(t[2 + rr])
    words = t[3 + rr:3 + rr + w]

    def exists(word):
        used = set()

        def rec(i, j, k):
            if grid[i][j] != word[k]:
                return False
            if k == len(word) - 1:
                return True
            used.add((i, j))
            for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                a, b = i + di, j + dj
                if 0 <= a < rr and 0 <= b < cc and (a, b) not in used and rec(a, b, k + 1):
                    used.discard((i, j))
                    return True
            used.discard((i, j))
            return False

        return any(rec(i, j, 0) for i in range(rr) for j in range(cc))

    res = sorted(x for x in words if exists(x))
    return '\n'.join([str(len(res))] + res)


def gen_word_search():
    r = rng('rec-ws')

    def build(rr, cc, alpha, w, maxlen, walk_ratio):
        grid = [''.join(r.choice(alpha) for _ in range(cc)) for _ in range(rr)]
        words = set()
        tries = 0
        while len(words) < w and tries < 20000:
            tries += 1
            ln = r.randint(1, maxlen)
            if r.random() < walk_ratio:
                i, j = r.randrange(rr), r.randrange(cc)
                path = [(i, j)]
                while len(path) < ln:
                    opts = [(i + di, j + dj) for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1))
                            if 0 <= i + di < rr and 0 <= j + dj < cc and (i + di, j + dj) not in path]
                    if not opts:
                        break
                    i, j = r.choice(opts)
                    path.append((i, j))
                words.add(''.join(grid[a][b] for a, b in path))
            else:
                words.add(''.join(r.choice(alpha) for _ in range(ln)))
        words = sorted(words)
        r.shuffle(words)
        return f'{rr} {cc}\n' + '\n'.join(grid) + f'\n{len(words)}\n' + '\n'.join(words)

    tests = ['1 1\nA\n2\nA\nB', '2 2\nAB\nCD\n4\nABDC\nABCD\nAC\nDA', '3 3\nAAA\nAAA\nAAA\n3\nAAAAAAAAA\nAAAAAAAAAA\nAAB',
             '2 3\nCAT\nDOG\n3\nCAT\nGOD\nCOG']
    tests.append(build(4, 4, 'ABC', 20, 6, 0.5))
    tests.append(build(5, 6, 'ABCD', 40, 8, 0.5))
    tests.append(build(6, 6, 'ABCDE', 80, 10, 0.4))
    tests.append(build(8, 8, 'ABC', 150, 9, 0.5))
    tests.append(build(8, 8, 'ABCDEFGH', 200, 12, 0.3))
    return tests


P(T, 'HARD', 'Tìm nhiều từ trong lưới chữ cái',
  'Cho lưới R x C chữ cái in hoa và danh sách W từ phân biệt. Một từ "có trong lưới" nếu ghép được từ các ô liền kề nhau theo bốn hướng (lên, xuống, trái, phải), mỗi ô được dùng tối đa một lần trong cùng một từ. Hãy tìm tất cả các từ trong danh sách có trong lưới.\n\nĐầu vào: dòng 1 gồm R và C; R dòng tiếp theo mỗi dòng C chữ cái in hoa; tiếp đến một dòng chứa W; cuối cùng W dòng, mỗi dòng một từ.\nĐầu ra: dòng đầu là số từ tìm thấy; các dòng sau là các từ đó theo thứ tự từ điển tăng dần, mỗi từ một dòng.',
  '1 <= R, C <= 8; 1 <= W <= 200; mỗi từ dài 1 đến 12 chữ cái in hoa. Duyệt riêng từng từ có thể quá chậm: hãy dùng Trie để dùng chung tiền tố.',
  word_search_many,
  [('2 2\nAB\nCD\n4\nABDC\nABCD\nAC\nDA', '2\nABDC\nAC'), ('2 3\nCAT\nDOG\n3\nCAT\nGOD\nCOG', '2\nCAT\nGOD')], gen_word_search(), brute=word_search_brute)


def add_operators(s):
    t = s.split()
    num, target = t[0], int(t[1])
    n = len(num)
    out = []

    def rec(i, expr, val, last):
        if i == n:
            if val == target:
                out.append(expr)
            return
        for j in range(i, n):
            if j > i and num[i] == '0':
                break
            piece = num[i:j + 1]
            cur = int(piece)
            rec(j + 1, expr + '+' + piece, val + cur, cur)
            rec(j + 1, expr + '-' + piece, val - cur, -cur)
            rec(j + 1, expr + '*' + piece, val - last + last * cur, last * cur)

    for j in range(n):
        if j > 0 and num[0] == '0':
            break
        rec(j + 1, num[:j + 1], int(num[:j + 1]), int(num[:j + 1]))
    out.sort()
    return '\n'.join([str(len(out))] + out)


def add_operators_brute(s):
    t = s.split()
    num, target = t[0], int(t[1])
    n = len(num)
    out = []
    for ops in itertools.product(['', '+', '-', '*'], repeat=n - 1):
        expr = num[0] + ''.join(op + d for op, d in zip(ops, num[1:]))
        parts = [p for p in expr.replace('+', ' ').replace('-', ' ').replace('*', ' ').split()]
        if any(len(p) > 1 and p[0] == '0' for p in parts):
            continue
        if eval(expr) == target:
            out.append(expr)
    out.sort()
    return '\n'.join([str(len(out))] + out)


def gen_add_ops():
    r = rng('rec-ops')
    cases = [('5', 5), ('5', 6), ('105', 5), ('00', 0), ('0000', 0), ('123456789', 100), ('123456789', 45), ('999999999', 81),
             ('232', 8), ('34562374', 20)]
    tests = [f'{d}\n{tg}' for d, tg in cases]
    for n in (5, 7, 9, 9, 9):
        while True:
            d = ''.join(r.choice('0123456789') if r.random() < 0.15 else r.choice('123456789') for _ in range(n))
            # chọn mục tiêu là giá trị của một biểu thức ngẫu nhiên để chắc chắn có nghiệm
            ops = [r.choice(['', '+', '-', '*']) for _ in range(n - 1)]
            expr = d[0] + ''.join(op + c for op, c in zip(ops, d[1:]))
            parts = expr.replace('+', ' ').replace('-', ' ').replace('*', ' ').split()
            if any(len(p) > 1 and p[0] == '0' for p in parts):
                continue
            tg = eval(expr)
            cnt = int(add_operators(f'{d}\n{tg}').split('\n')[0])
            if 1 <= cnt <= 3000:
                tests.append(f'{d}\n{tg}')
                break
    return tests


P(T, 'HARD', 'Chèn toán tử để đạt giá trị',
  'Cho một chuỗi chữ số num và một số nguyên target. Giữa các chữ số liền kề, bạn có thể chèn toán tử "+", "-", "*" hoặc không chèn gì (khi đó hai chữ số ghép thành một số nhiều chữ số). Các số trong biểu thức không được có chữ số 0 ở đầu (riêng số "0" thì được). Biểu thức được tính theo quy tắc thông thường: phép nhân ưu tiên hơn cộng/trừ. Liệt kê tất cả biểu thức có giá trị bằng target.\n\nĐầu vào: dòng 1 là chuỗi num; dòng 2 là số nguyên target.\nĐầu ra: dòng đầu là số biểu thức tìm được; các dòng sau là các biểu thức đó, sắp xếp tăng dần theo mã ASCII (do đó "*" < "+" < "-" và các chữ số đứng sau), mỗi biểu thức một dòng.',
  '1 <= |num| <= 9; |target| <= 10^9. Số biểu thức thỏa mãn không vượt quá 3000.',
  add_operators, [('123\n6', '2\n1*2*3\n1+2+3'), ('232\n8', '2\n2*3+2\n2+3*2'), ('105\n5', '2\n1*0+5\n10-5')], gen_add_ops(), brute=add_operators_brute)
