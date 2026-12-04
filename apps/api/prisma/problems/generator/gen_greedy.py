import heapq
from bisect import bisect_left, bisect_right

from common import P, ints, rng

T = 'Tham lam và lịch trình'
LIMIT = 58_000  # tổng ký tự của một test không vượt quá 60.000


def fit(tests):
    for t in tests:
        assert len(t) <= LIMIT, len(t)
    return tests


def pairs_input(pairs):
    return f'{len(pairs)}\n' + '\n'.join(f'{a} {b}' for a, b in pairs)


def parse_pairs(s):
    tok = s.split()
    n = int(tok[0])
    return [(int(tok[1 + 2 * i]), int(tok[2 + 2 * i])) for i in range(n)]


# ---------------------------------------------------------------- EASY
def activity(s):
    best, last = 0, -1
    for a, b in sorted(parse_pairs(s), key=lambda x: (x[1], x[0])):
        if a >= last:
            best += 1
            last = b
    return str(best)


def activity_brute(s):
    acts = sorted(parse_pairs(s), key=lambda x: x[1])
    ends = [b for _, b in acts]
    dp = [0] * (len(acts) + 1)
    for i, (a, b) in enumerate(acts):
        j = bisect_right(ends, a, 0, i)  # số hoạt động kết thúc không muộn hơn a
        dp[i + 1] = max(dp[i], dp[j] + 1)
    return str(dp[-1])


def gen_activity():
    r = rng('activity')

    def rand(n, hi, ln):
        out = []
        for _ in range(n):
            a = r.randint(0, hi)
            out.append((a, a + r.randint(1, ln)))
        return out

    tests = [
        pairs_input([(0, 1)]),
        pairs_input([(3, 8)] * 5),
        pairs_input([(0, 1), (1, 2), (2, 3), (3, 4)]),
        pairs_input([(0, 100)] + [(i * 10, i * 10 + 10) for i in range(10)]),  # hoạt động dài che mọi hoạt động ngắn
        pairs_input(rand(12, 30, 8)),
        pairs_input(rand(400, 1000, 40)),
        pairs_input(rand(3500, 10**6, 400)),
    ]
    return fit(tests)


P(T, 'EASY', 'Chọn nhiều hoạt động nhất',
  'Một phòng hội thảo chỉ tổ chức được một hoạt động tại một thời điểm. Có n hoạt động, hoạt động thứ i diễn ra trong khoảng [s_i, e_i). Hai hoạt động được xếp cùng lúc vào lịch nếu khoảng thời gian của chúng không chồng nhau; hoạt động kết thúc đúng lúc t thì hoạt động khác được bắt đầu ngay lúc t. Tìm số hoạt động nhiều nhất có thể chọn.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng gồm hai số nguyên s_i e_i.\nĐầu ra: một số nguyên là số hoạt động tối đa.',
  '1 <= n <= 5000; 0 <= s_i < e_i <= 2*10^6.',
  activity, [('4\n1 3\n2 5\n4 6\n6 8', '3'), ('3\n0 10\n1 2\n2 3', '2')], gen_activity(), brute=activity_brute)


DENOMS = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000]


def coins(s):
    x = int(s.split()[0])
    if x % 1000:
        return '-1'
    lines, total = [], 0
    for d in DENOMS:
        c, x = divmod(x, d)
        if c:
            lines.append(f'{d} {c}')
            total += c
    return '\n'.join([str(total)] + lines)


def gen_coins():
    r = rng('coins')
    tests = ['1000', '1500', '999000', '10000000000000', '1000000000000000']
    tests.append(str(r.randint(1, 10**6) * 1000))
    tests.append(str(r.randint(1, 10**12)))
    return tests


P(T, 'EASY', 'Đổi tiền với mệnh giá chuẩn',
  'Máy ATM có vô hạn tờ tiền các mệnh giá 500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000 và 1000 đồng. Cần rút đúng X đồng bằng số tờ ít nhất. Nếu không thể trả đúng X, in -1.\n\nĐầu vào: một số nguyên X.\nĐầu ra: nếu trả được, dòng đầu là tổng số tờ, sau đó mỗi dòng gồm "mệnh_giá số_tờ" cho từng mệnh giá có dùng, theo thứ tự mệnh giá giảm dần; nếu không, in -1.',
  '1 <= X <= 10^15.',
  coins, [('1700000', '4\n500000 3\n200000 1'), ('37000', '4\n20000 1\n10000 1\n5000 1\n2000 1'), ('1500', '-1')], gen_coins())


def cookies(s):
    tok = list(map(int, s.split()))
    n, m = tok[0], tok[1]
    g, c = sorted(tok[2:2 + n]), sorted(tok[2 + n:2 + n + m])
    i = 0
    for x in c:
        if i < n and x >= g[i]:
            i += 1
    return str(i)


def cookies_brute(s):
    tok = list(map(int, s.split()))
    n, m = tok[0], tok[1]
    g, c = sorted(tok[2:2 + n]), sorted(tok[2 + n:2 + n + m])

    def ok(k):  # k trẻ ít tham nhất nhận k cái bánh to nhất
        return k <= m and all(c[m - k + i] >= g[i] for i in range(k))

    lo, hi = 0, min(n, m)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if ok(mid):
            lo = mid
        else:
            hi = mid - 1
    return str(lo)


def gen_cookies():
    r = rng('cookies')

    def mk(n, m, hi1, hi2):
        return f'{n} {m}\n{ints([r.randint(1, hi1) for _ in range(n)])}\n{ints([r.randint(1, hi2) for _ in range(m)])}'

    tests = [
        '1 1\n5\n3',
        '3 3\n2 2 2\n2 2 2',
        '4 2\n1 2 3 4\n10 10',
        '2 5\n7 8\n1 1 1 1 1',
        mk(15, 12, 10, 10),
        mk(1500, 1800, 5000, 5000),
        mk(5000, 5000, 9999, 9999),
    ]
    return fit(tests)


P(T, 'EASY', 'Phát bánh quy cho trẻ em',
  'Cô giáo có m chiếc bánh quy với kích thước s_j và n em nhỏ, em thứ i chỉ vui khi nhận được bánh có kích thước ít nhất g_i. Mỗi em nhận tối đa một chiếc bánh, mỗi bánh chỉ cho một em. Tìm số em vui nhất có thể.\n\nĐầu vào: dòng 1 là n và m; dòng 2 là n số g_i; dòng 3 là m số s_j.\nĐầu ra: một số nguyên.',
  '1 <= n, m <= 5000; 1 <= g_i, s_j <= 10^4.',
  cookies, [('3 2\n1 2 3\n1 1', '1'), ('2 3\n1 2\n1 2 3', '2')], gen_cookies(), brute=cookies_brute)


def gifts(s):
    tok = list(map(int, s.split()))
    n, b = tok[0], tok[1]
    count = spent = 0
    for p in sorted(tok[2:2 + n]):
        if spent + p > b:
            break
        spent += p
        count += 1
    return f'{count} {spent}'


def gifts_brute(s):
    tok = list(map(int, s.split()))
    n, b = tok[0], tok[1]
    a = sorted(tok[2:2 + n])
    pre = [0]
    for x in a:
        pre.append(pre[-1] + x)
    lo, hi = 0, n
    while lo < hi:  # tổng k món rẻ nhất tăng theo k nên tìm nhị phân được
        mid = (lo + hi + 1) // 2
        if pre[mid] <= b:
            lo = mid
        else:
            hi = mid - 1
    return f'{lo} {pre[lo]}'


def gen_gifts():
    r = rng('gifts')
    tests = [
        '1 5\n9',
        '4 100\n7 7 7 7',
        '5 1000000000000000\n5 4 3 2 1',
        '6 10\n4 4 4 4 4 4',
        '10 50\n' + ints([r.randint(1, 30) for _ in range(10)]),
        '2000 700000\n' + ints([r.randint(1, 10**6) for _ in range(2000)]),
        '8000 123456789\n' + ints([r.randint(1, 99999) for _ in range(8000)]),
    ]
    return fit(tests)


P(T, 'EASY', 'Mua nhiều quà nhất trong ngân sách',
  'Cửa hàng có n món quà, món thứ i giá a_i; mỗi món chỉ có một. Bạn có ngân sách B đồng và muốn mua được nhiều món nhất. Hãy cho biết số món tối đa và tổng số tiền nhỏ nhất phải trả để mua được số món đó.\n\nĐầu vào: dòng 1 là n và B; dòng 2 là n số a_i.\nĐầu ra: hai số nguyên cách nhau một dấu cách: số món tối đa và tổng tiền nhỏ nhất (nếu không mua được món nào thì in "0 0").',
  '1 <= n <= 10^4; 1 <= a_i <= 10^9; 1 <= B <= 10^15.',
  gifts, [('5 12\n7 3 10 2 5', '3 10'), ('2 1\n5 6', '0 0')], gen_gifts(), brute=gifts_brute)


# ---------------------------------------------------------------- MEDIUM
def rooms(s):
    heap = []
    best = 0
    for a, b in sorted(parse_pairs(s)):
        if heap and heap[0] <= a:
            heapq.heapreplace(heap, b)
        else:
            heapq.heappush(heap, b)
    best = len(heap)
    return str(best)


def rooms_brute(s):
    events = []
    for a, b in parse_pairs(s):
        events.append((a, 1))
        events.append((b, -1))  # -1 < 1: họp kết thúc tại t được xử lý trước họp bắt đầu tại t
    events.sort()
    cur = best = 0
    for _, d in events:
        cur += d
        best = max(best, cur)
    return str(best)


def gen_rooms():
    r = rng('rooms')

    def rand(n, hi, ln):
        out = []
        for _ in range(n):
            a = r.randint(0, hi)
            out.append((a, a + r.randint(1, ln)))
        return out

    tests = [
        pairs_input([(5, 9)]),
        pairs_input([(0, 5)] * 6),
        pairs_input([(0, 1), (1, 2), (2, 3), (3, 4), (4, 5)]),
        pairs_input([(i, i + 100) for i in range(20)]),
        pairs_input(rand(15, 20, 6)),
        pairs_input(rand(600, 500, 60)),
        pairs_input(rand(3800, 10**6, 20000)),
    ]
    return fit(tests)


P(T, 'MEDIUM', 'Số phòng họp tối thiểu',
  'Có n cuộc họp, cuộc họp thứ i diễn ra trong khoảng thời gian [s_i, e_i). Mỗi phòng chỉ tổ chức được một cuộc họp tại một thời điểm, nhưng cuộc họp kết thúc đúng lúc t thì phòng đó có thể dùng ngay cho cuộc họp bắt đầu lúc t. Tìm số phòng họp ít nhất để xếp được tất cả cuộc họp.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng gồm hai số nguyên s_i e_i.\nĐầu ra: một số nguyên.',
  '1 <= n <= 5000; 0 <= s_i < e_i <= 10^6.',
  rooms, [('3\n0 30\n5 10\n15 20', '2'), ('3\n7 10\n2 4\n4 7', '1')], gen_rooms(), brute=rooms_brute)


def jumps(s):
    tok = list(map(int, s.split()))
    n, a = tok[0], tok[1:]
    if n == 1:
        return '0'
    steps = end = far = 0
    for i in range(n - 1):
        far = max(far, i + a[i])
        if i == end:  # hết tầm của lần nhảy hiện tại: buộc phải nhảy thêm
            if far <= i:
                return '-1'
            steps += 1
            end = far
            if end >= n - 1:
                break
    return str(steps)


def jumps_brute(s):
    tok = list(map(int, s.split()))
    n, a = tok[0], tok[1:]
    dist = [-1] * n
    dist[0] = 0
    frontier = [0]
    nxt = 1  # mọi ô < nxt đã được thăm
    while frontier:
        new = []
        for i in frontier:
            reach = min(n - 1, i + a[i])
            for j in range(max(nxt, i + 1), reach + 1):
                dist[j] = dist[i] + 1
                new.append(j)
            nxt = max(nxt, reach + 1)
        frontier = new
    return str(dist[-1])


def gen_jumps():
    r = rng('jumps')
    def reachable(n, weights):
        a = [r.choice(weights) for _ in range(n)]
        far = 0
        for i in range(n - 1):
            far = max(far, i + a[i])
            if far == i:  # kẹt tại ô i: mở một lối đi để dãy vẫn đến được cuối
                a[i] = r.randint(1, 3)
                far = i + a[i]
        return f'{n}\n{ints(a)}'

    tests = [
        '1\n0',
        '5\n0 0 0 0 0',
        '6\n3 0 0 2 0 5',
        '7\n3 0 0 2 0 1 1',
        reachable(30, [0, 1, 1, 2, 2, 3]),
        '20000\n' + ints([r.randint(1, 3) for _ in range(20000)]),
        reachable(20000, [0, 0, 1, 2, 3, 4]),
    ]
    return fit(tests)


P(T, 'MEDIUM', 'Số bước nhảy tối thiểu đến cuối mảng',
  'Bạn đứng ở ô 0 của một dãy n ô. Ô i có số a_i: từ ô i bạn được nhảy tới bất kỳ ô nào trong các ô i+1, i+2, ..., i+a_i (không nhảy ra ngoài dãy). Tìm số lần nhảy ít nhất để đến ô n-1, hoặc -1 nếu không thể đến được.\n\nĐầu vào: dòng 1 là n; dòng 2 là n số a_i.\nĐầu ra: một số nguyên.',
  '1 <= n <= 20000; 0 <= a_i <= 10^4.',
  jumps, [('5\n2 3 1 1 4', '2'), ('4\n3 2 1 0', '1'), ('5\n1 0 3 1 1', '-1')], gen_jumps(), brute=jumps_brute)


def candy(s):
    tok = list(map(int, s.split()))
    n, r = tok[0], tok[1:]
    c = [1] * n
    for i in range(1, n):
        if r[i] > r[i - 1]:
            c[i] = c[i - 1] + 1
    for i in range(n - 2, -1, -1):
        if r[i] > r[i + 1] and c[i] <= c[i + 1]:
            c[i] = c[i + 1] + 1
    return str(sum(c))


def candy_brute(s):
    tok = list(map(int, s.split()))
    n, r = tok[0], tok[1:]
    c = [0] * n
    for i in sorted(range(n), key=lambda k: r[k]):  # xử lý từ điểm thấp lên cao
        best = 0
        if i and r[i - 1] < r[i]:
            best = max(best, c[i - 1])
        if i + 1 < n and r[i + 1] < r[i]:
            best = max(best, c[i + 1])
        c[i] = best + 1
    return str(sum(c))


def gen_candy():
    r = rng('candy')
    tests = [
        '1\n5',
        '5\n4 4 4 4 4',
        '5\n1 2 3 4 5',
        '5\n5 4 3 2 1',
        '12\n' + ints([r.randint(1, 4) for _ in range(12)]),
        '3000\n' + ints([r.randint(1, 100) for _ in range(3000)]),
        '9000\n' + ints(list(range(1, 4501)) + list(range(4500, 0, -1))),
    ]
    return fit(tests)


P(T, 'MEDIUM', 'Chia kẹo cho học sinh xếp hàng',
  'n học sinh xếp thành một hàng, học sinh thứ i có điểm r_i. Cô giáo chia kẹo sao cho mỗi em có ít nhất một viên và em nào có điểm cao hơn một bạn đứng kề bên (trái hoặc phải) thì phải nhận nhiều kẹo hơn bạn đó. Tìm tổng số kẹo ít nhất cần dùng.\n\nĐầu vào: dòng 1 là n; dòng 2 là n số r_i.\nĐầu ra: một số nguyên.',
  '1 <= n <= 9000; 1 <= r_i <= 10^4.',
  candy, [('3\n1 0 2', '5'), ('3\n1 2 2', '4')], gen_candy(), brute=candy_brute)


def labels(s):
    s = s.split()[0]
    last = {ch: i for i, ch in enumerate(s)}
    out, start, end = [], 0, 0
    for i, ch in enumerate(s):
        end = max(end, last[ch])
        if i == end:
            out.append(end - start + 1)
            start = i + 1
    return ' '.join(map(str, out))


def labels_brute(s):
    s = s.split()[0]
    right = {}
    for ch in s:
        right[ch] = right.get(ch, 0) + 1
    left = set()
    cuts, start = [], 0
    for i, ch in enumerate(s):
        left.add(ch)
        right[ch] -= 1
        # cắt sau vị trí i hợp lệ khi không chữ nào còn xuất hiện ở cả hai phía
        if all(right[c] == 0 for c in left):
            cuts.append(i + 1 - start)
            start = i + 1
    return ' '.join(map(str, cuts))


def gen_labels():
    r = rng('labels')

    def blocks(spec):
        out = []
        for letters, ln in spec:
            body = list(letters) + [r.choice(letters) for _ in range(ln - len(letters))]
            r.shuffle(body)
            out.append(''.join(body))
        return ''.join(out)

    alphabet = 'abcdefghijklmnopqrstuvwxyz'
    perm = list(alphabet)
    r.shuffle(perm)
    spec_big = [(perm[i], 700 + r.randint(0, 100)) for i in range(26)]
    spec_mix = [(''.join(perm[0:3]), 5000), (perm[3], 3), (''.join(perm[4:6]), 8000), (''.join(perm[6:26]), 6000)]
    tests = [
        'a',
        'aaaaa',
        'abcdefg',
        'abcabcxyzxyz',
        ''.join(r.choice('abcdef') for _ in range(40)),
        blocks(spec_big),
        blocks(spec_mix),
    ]
    return fit(tests)


P(T, 'MEDIUM', 'Chia chuỗi thành nhiều phần nhất',
  'Cho chuỗi s gồm các chữ cái thường. Hãy cắt s thành nhiều đoạn liên tiếp nhất có thể sao cho mỗi chữ cái chỉ xuất hiện trong đúng một đoạn (nối các đoạn lại theo thứ tự phải ra đúng s). Cách chia nhiều đoạn nhất là duy nhất; in độ dài của từng đoạn theo thứ tự từ trái sang phải.\n\nĐầu vào: một dòng chứa chuỗi s.\nĐầu ra: các độ dài cách nhau một dấu cách.',
  '1 <= |s| <= 20000; s chỉ gồm chữ cái thường a-z.',
  labels, [('ababcbacadefegdehijhklij', '9 7 8'), ('eccbbbbdec', '10')], gen_labels(), brute=labels_brute)


# ---------------------------------------------------------------- HARD
def sequencing(s):
    heap, total = [], 0
    for d, p in sorted(parse_pairs(s)):
        heapq.heappush(heap, p)
        total += p
        if len(heap) > d:  # quá nhiều việc phải xong trước hạn d: bỏ việc lãi thấp nhất
            total -= heapq.heappop(heap)
    return str(total)


def sequencing_brute(s):
    jobs = parse_pairs(s)
    n = len(jobs)
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = 0
    for d, p in sorted(jobs, key=lambda j: -j[1]):  # việc lãi cao nhất chọn trước, xếp vào ô trống muộn nhất
        slot = find(min(d, n))
        if slot > 0:
            parent[slot] = slot - 1
            total += p
    return str(total)


def gen_sequencing():
    r = rng('sequencing')

    def rand(n, dmax, pmax):
        return pairs_input([(r.randint(1, dmax), r.randint(1, pmax)) for _ in range(n)])

    tests = [
        pairs_input([(1, 7)]),
        pairs_input([(1, 5)] * 6 + [(1, 9)]),
        pairs_input([(10**9, p) for p in (3, 1, 4, 1, 5)]),
        pairs_input([(i, 10 - i) for i in range(1, 9)]),
        rand(14, 6, 50),
        rand(900, 400, 10**6),
        rand(3500, 3000, 10**6),
    ]
    return fit(tests)


P(T, 'HARD', 'Lập lịch công việc tối đa lợi nhuận',
  'Có n công việc, mỗi việc mất đúng 1 đơn vị thời gian và chỉ làm được trên một máy duy nhất, mỗi lúc một việc. Thời gian được chia thành các ô 1, 2, 3, ...; việc i có hạn chót d_i nghĩa là phải được làm xong ở một ô không quá d_i, và mang lại lợi nhuận p_i nếu được làm. Chọn và xếp lịch để tổng lợi nhuận lớn nhất.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng gồm d_i và p_i.\nĐầu ra: tổng lợi nhuận lớn nhất.',
  '1 <= n <= 4000; 1 <= d_i <= 10^9; 1 <= p_i <= 10^6.',
  sequencing, [('4\n2 100\n1 19\n2 27\n1 25', '127'), ('3\n3 10\n3 20\n3 30', '60')], gen_sequencing(), brute=sequencing_brute)


def sticks(s):
    tok = list(map(int, s.split()))
    heap = tok[1:1 + tok[0]]
    heapq.heapify(heap)
    total = 0
    while len(heap) > 1:
        x = heapq.heappop(heap) + heapq.heappop(heap)
        total += x
        heapq.heappush(heap, x)
    return str(total)


def sticks_brute(s):
    from collections import deque
    tok = list(map(int, s.split()))
    a = deque(sorted(tok[1:1 + tok[0]]))
    merged = deque()  # hàng đợi thứ hai: các cọc đã nối, được sinh ra theo thứ tự không giảm
    total = 0

    def take():
        if not merged or (a and a[0] <= merged[0]):
            return a.popleft()
        return merged.popleft()

    while len(a) + len(merged) > 1:
        x = take() + take()
        total += x
        merged.append(x)
    return str(total)


def gen_sticks():
    r = rng('sticks')
    tests = [
        '1\n42',
        '2\n5 5',
        '4\n1 1 1 1',
        '5\n10 20 30 40 50',
        '12\n' + ints([r.randint(1, 100) for _ in range(12)]),
        '1500\n' + ints([r.randint(1, 10**9) for _ in range(1500)]),
        '7000\n' + ints([r.randint(1, 10**6) for _ in range(7000)]),
    ]
    return fit(tests)


P(T, 'HARD', 'Nối cọc gỗ với chi phí nhỏ nhất',
  'Có n cọc gỗ với độ dài l_i. Mỗi lần bạn chọn hai cọc bất kỳ và nối thành một cọc có độ dài bằng tổng hai cọc, chi phí của lần nối đó bằng độ dài cọc mới. Lặp lại cho đến khi chỉ còn một cọc. Tìm tổng chi phí nhỏ nhất.\n\nĐầu vào: dòng 1 là n; dòng 2 là n số l_i.\nĐầu ra: một số nguyên (nếu n = 1 thì in 0).',
  '1 <= n <= 10^4; 1 <= l_i <= 10^9.',
  sticks, [('4\n2 4 3 1', '19'), ('3\n1 8 9', '27')], gen_sticks(), brute=sticks_brute)


def refuel(s):
    tok = list(map(int, s.split()))
    target, fuel, n = tok[0], tok[1], tok[2]
    stations = [(tok[3 + 2 * i], tok[4 + 2 * i]) for i in range(n)]
    heap, stops, i = [], 0, 0
    while fuel < target:
        while i < n and stations[i][0] <= fuel:  # mọi trạm đã đi qua có thể là nơi ta "đã đổ"
            heapq.heappush(heap, -stations[i][1])
            i += 1
        if not heap:
            return '-1'
        fuel -= heapq.heappop(heap)
        stops += 1
    return str(stops)


def refuel_brute(s):
    tok = list(map(int, s.split()))
    target, fuel, n = tok[0], tok[1], tok[2]
    dp = [fuel] + [-1] * n  # dp[k]: quãng đường xa nhất đạt được với đúng k lần đổ
    for i in range(n):
        pos, f = tok[3 + 2 * i], tok[4 + 2 * i]
        for k in range(i, -1, -1):
            if dp[k] >= pos:
                dp[k + 1] = max(dp[k + 1], dp[k] + f)
    for k in range(n + 1):
        if dp[k] >= target:
            return str(k)
    return '-1'


def gen_refuel():
    r = rng('refuel')

    def mk(target, fuel, n, fmax):
        pos = sorted(r.sample(range(1, target), n))
        return f'{target} {fuel} {n}\n' + '\n'.join(f'{p} {r.randint(1, fmax)}' for p in pos)

    def reach(make, least):
        while True:
            t = make()
            if refuel(t) != '-1' and int(refuel(t)) >= least:
                return t

    tests = [
        '10 10 1\n5 3',
        '100 10 1\n20 100',
        '100 1 2\n10 100\n50 100',
        '100 50 3\n20 10\n40 20\n60 100',
        reach(lambda: mk(60, 12, 14, 20), 3),
        reach(lambda: mk(10**6, 3000, 2000, 1200), 100),
        reach(lambda: mk(10**6, 5000, 3000, 1000), 100),
    ]
    return fit(tests)


P(T, 'HARD', 'Số lần dừng đổ xăng tối thiểu',
  'Một ô tô xuất phát tại vị trí 0 trên đường thẳng và cần đến vị trí target. Xe tiêu thụ 1 đơn vị xăng cho mỗi đơn vị quãng đường, bình xăng không giới hạn dung tích và ban đầu có sẵn start đơn vị. Dọc đường có n trạm xăng ở các vị trí khác nhau, trạm thứ i ở vị trí pos_i (0 < pos_i < target, cho theo thứ tự tăng dần) và cho thêm f_i đơn vị xăng khi xe dừng (đổ toàn bộ). Xe có thể tới một trạm khi còn đúng 0 xăng. Tìm số lần dừng đổ xăng ít nhất để đến target, hoặc -1 nếu không thể.\n\nĐầu vào: dòng 1 là target, start và n; n dòng tiếp theo mỗi dòng gồm pos_i và f_i.\nĐầu ra: một số nguyên.',
  '1 <= target <= 10^9; 1 <= start <= 10^9; 1 <= n <= 3000; 1 <= f_i <= 10^9.',
  refuel, [('100 10 4\n10 60\n20 30\n30 30\n60 40', '2'), ('100 1 1\n50 100', '-1')], gen_refuel(), brute=refuel_brute)


def courses(s):
    heap, time = [], 0  # heap lưu thời lượng (âm) các môn đang chọn
    for t, d in sorted(parse_pairs(s), key=lambda x: (x[1], x[0])):
        heapq.heappush(heap, -t)
        time += t
        if time > d:  # vượt hạn: bỏ môn dài nhất đang chọn
            time += heapq.heappop(heap)
    return str(len(heap))


def courses_brute(s):
    best = [0]  # best[j]: tổng thời gian nhỏ nhất để học đúng j môn trong các môn đã xét
    for t, d in sorted(parse_pairs(s), key=lambda x: x[1]):
        best.append(10**18)
        for j in range(len(best) - 1, 0, -1):
            if best[j - 1] + t <= d and best[j - 1] + t < best[j]:
                best[j] = best[j - 1] + t
    return str(max(j for j, v in enumerate(best) if v < 10**18))


def gen_courses():
    r = rng('courses')

    def rand(n, tmax, dmax):
        return pairs_input([(r.randint(1, tmax), r.randint(1, dmax)) for _ in range(n)])

    tests = [
        pairs_input([(5, 4)]),
        pairs_input([(3, 3)] * 4),
        pairs_input([(100, 200), (200, 1300), (1000, 1250), (2000, 3200)]),
        pairs_input([(i, 30) for i in range(1, 12)]),
        rand(14, 9, 40),
        rand(1500, 100, 30000),
        rand(4000, 9999, 10**6),
    ]
    return fit(tests)


P(T, 'HARD', 'Học nhiều môn nhất trước hạn',
  'Có n môn học; môn thứ i cần liên tục t_i ngày và phải kết thúc không muộn hơn ngày d_i. Bạn bắt đầu từ ngày 1, mỗi lúc chỉ học một môn và đã học thì học liền một mạch đến hết (môn học trong khoảng ngày [x, x + t_i - 1] hợp lệ nếu x + t_i - 1 <= d_i); giữa hai môn có thể nghỉ nhưng không có lý do gì để nghỉ. Hãy tìm số môn nhiều nhất có thể học.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng gồm t_i và d_i.\nĐầu ra: một số nguyên.',
  '1 <= n <= 5000; 1 <= t_i <= 10^4; 1 <= d_i <= 10^9.',
  courses, [('4\n100 200\n200 1300\n1000 1250\n2000 3200', '3'), ('2\n5 4\n3 2', '0')], gen_courses(), brute=courses_brute)
