import heapq
from bisect import bisect_left, bisect_right, insort
from functools import cmp_to_key
from itertools import islice, permutations

from common import P, ints, rng

T = 'Sắp xếp và tìm kiếm'
LIMIT = 58_000  # keep every test input under the 60,000 character budget


def fit(text):
    assert len(text) <= LIMIT, len(text)
    return text


def rd(s):
    return list(map(int, s.split()))


# ---------------------------------------------------------------- EASY
def binary_search_index(s):
    d = rd(s)
    n, q = d[0], d[1]
    a, qs = d[2:2 + n], d[2 + n:2 + n + q]
    out = []
    for x in qs:
        lo, hi, pos = 0, n - 1, -1
        while lo <= hi:
            mid = (lo + hi) // 2
            if a[mid] == x:
                pos = mid
                break
            if a[mid] < x:
                lo = mid + 1
            else:
                hi = mid - 1
        out.append(pos)
    return ints(out)


def binary_search_index_brute(s):
    d = rd(s)
    n, q = d[0], d[1]
    a, qs = d[2:2 + n], d[2 + n:2 + n + q]
    pos = {v: i for i, v in enumerate(a)}
    return ints([pos.get(x, -1) for x in qs])


def gen_bsearch():
    r = rng('bs-index')
    tests = ['1 3\n5\n5 4 6', '3 3\n-7 0 7\n-7 0 7', '4 4\n2 4 6 8\n1 9 5 8']
    for n, q, span in [(10, 10, 30), (200, 200, 600), (1500, 1500, 10**9), (2500, 2500, 10**9), (4000, 4000, 10**5)]:
        a = sorted(r.sample(range(-span, span + 1), n))
        qs = [r.choice(a) if r.random() < 0.5 else r.randint(-span - 3, span + 3) for _ in range(q)]
        tests.append(fit(f'{n} {q}\n{ints(a)}\n{ints(qs)}'))
    return tests


P(T, 'EASY', 'Tìm vị trí bằng tìm kiếm nhị phân',
  'Cho mảng n số nguyên đã sắp xếp tăng dần và các giá trị đều khác nhau, cùng q giá trị cần tìm. Với mỗi giá trị x, in vị trí của nó trong mảng (đánh số từ 0) hoặc -1 nếu x không có trong mảng.\n\nĐầu vào: dòng 1 là n và q; dòng 2 là n số của mảng; dòng 3 là q giá trị cần tìm.\nĐầu ra: một dòng gồm q số nguyên cách nhau bởi dấu cách, là kết quả theo đúng thứ tự truy vấn.',
  '1 <= n, q <= 4000; |a_i|, |x| <= 10^9; mảng tăng ngặt. Nên dùng tìm kiếm nhị phân, mỗi truy vấn O(log n).',
  binary_search_index, [('5 3\n1 3 5 7 9\n7 2 1', '3 -1 0'), ('1 2\n10\n10 5', '0 -1')], gen_bsearch(), brute=binary_search_index_brute)


def insert_position(s):
    d = rd(s)
    n = d[0]
    a, x = d[1:1 + n], d[1 + n]
    lo, hi = 0, n
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < x:
            lo = mid + 1
        else:
            hi = mid
    return str(lo)


def insert_position_brute(s):
    d = rd(s)
    n = d[0]
    a, x = d[1:1 + n], d[1 + n]
    return str(sum(1 for v in a if v < x))


def gen_insert():
    r = rng('insert-pos')
    tests = ['1\n5\n5', '1\n5\n9', '1\n5\n1', '5\n2 2 2 2 2\n2', '5\n2 2 2 2 2\n3', '6\n-4 -1 0 0 3 8\n-9']
    for n, span in [(40, 15), (800, 300), (5000, 10**9), (5000, 10**4)]:
        a = sorted(r.randint(-span, span) for _ in range(n))
        x = r.choice(a) if span != 10**9 else r.randint(-span, span)
        tests.append(fit(f'{n}\n{ints(a)}\n{x}'))
    return tests


P(T, 'EASY', 'Vị trí chèn trong mảng đã sắp xếp',
  'Cho mảng n số nguyên đã sắp xếp không giảm (có thể có giá trị trùng nhau) và một số x. Tìm vị trí nhỏ nhất (đánh số từ 0) mà nếu chèn x vào đó thì mảng vẫn sắp xếp không giảm. Nếu x đã có trong mảng, đó là vị trí xuất hiện đầu tiên của x; nếu x lớn hơn mọi phần tử, vị trí là n.\n\nĐầu vào: dòng 1 là n; dòng 2 là n số của mảng; dòng 3 là x.\nĐầu ra: một số nguyên.',
  '1 <= n <= 5000; |a_i|, |x| <= 10^9. Yêu cầu O(log n).',
  insert_position, [('4\n1 3 5 6\n5', '2'), ('4\n1 3 5 6\n7', '4'), ('5\n1 2 2 2 3\n2', '1')], gen_insert(), brute=insert_position_brute)


def count_occurrences(s):
    d = rd(s)
    n, q = d[0], d[1]
    a, qs = d[2:2 + n], d[2 + n:2 + n + q]
    return ints([bisect_right(a, x) - bisect_left(a, x) for x in qs])


def count_occurrences_brute(s):
    d = rd(s)
    n, q = d[0], d[1]
    a, qs = d[2:2 + n], d[2 + n:2 + n + q]
    return ints([a.count(x) for x in qs])


def gen_count():
    r = rng('count-occ')
    tests = ['1 2\n7\n7 8', '5 3\n4 4 4 4 4\n4 3 5', '6 4\n-3 -3 0 2 2 2\n-3 2 1 -4']
    for n, q, span in [(30, 30, 8), (500, 500, 40), (2500, 2500, 10**9), (3000, 3000, 60), (4000, 4000, 2)]:
        a = sorted(r.randint(-span, span) for _ in range(n))
        qs = [r.randint(-span - 1, span + 1) for _ in range(q)]
        tests.append(fit(f'{n} {q}\n{ints(a)}\n{ints(qs)}'))
    return tests


P(T, 'EASY', 'Đếm số lần xuất hiện trong mảng đã sắp xếp',
  'Cho mảng n số nguyên đã sắp xếp không giảm (có thể trùng nhau) và q giá trị x. Với mỗi x, đếm xem x xuất hiện bao nhiêu lần trong mảng (0 nếu không có).\n\nĐầu vào: dòng 1 là n và q; dòng 2 là n số của mảng; dòng 3 là q giá trị.\nĐầu ra: một dòng gồm q số nguyên cách nhau bởi dấu cách.',
  '1 <= n, q <= 4000; |a_i|, |x| <= 10^9. Mỗi truy vấn nên trả lời trong O(log n) bằng hai lần tìm kiếm nhị phân.',
  count_occurrences, [('7 3\n1 2 2 2 5 5 9\n2 5 4', '3 2 0'), ('3 2\n4 4 4\n4 3', '3 0')], gen_count(), brute=count_occurrences_brute)


def sort_by_frequency(s):
    d = rd(s)
    a = d[1:1 + d[0]]
    cnt = {}
    for x in a:
        cnt[x] = cnt.get(x, 0) + 1
    return ints(sorted(a, key=lambda v: (-cnt[v], v)))


def sort_by_frequency_brute(s):
    d = rd(s)
    a = d[1:1 + d[0]]
    # selection: lặp lấy giá trị tốt nhất còn lại
    left = list(a)
    out = []
    while left:
        best = min(set(left), key=lambda v: (-left.count(v), v))
        out += [best] * left.count(best)
        left = [v for v in left if v != best]
    return ints(out)


def gen_freq():
    r = rng('sort-freq')
    tests = ['1\n5', '4\n7 7 7 7', '5\n3 1 2 2 1', '6\n5 4 3 2 1 0', '6\n-1 -1 -2 -2 -3 -3']
    for n, lo, hi in [(30, -5, 5), (400, -50, 50), (2000, 0, 6), (5000, -10**9, 10**9)]:
        a = [r.randint(lo, hi) for _ in range(n)]
        if hi == 10**9:
            pool = [r.randint(lo, hi) for _ in range(600)]
            a = [r.choice(pool) for _ in range(n)]
        tests.append(fit(f'{n}\n{ints(a)}'))
    return tests


P(T, 'EASY', 'Sắp xếp theo tần suất giảm dần',
  'Cho mảng n số nguyên. Hãy sắp xếp lại mảng sao cho các giá trị xuất hiện nhiều lần hơn đứng trước. Nếu hai giá trị có cùng số lần xuất hiện thì giá trị nhỏ hơn đứng trước. Các phần tử bằng nhau phải đứng liền nhau (mỗi giá trị lặp đúng số lần ban đầu).\n\nĐầu vào: dòng 1 là n; dòng 2 là n số nguyên.\nĐầu ra: một dòng gồm n số của mảng sau khi sắp xếp, cách nhau bởi dấu cách.',
  '1 <= n <= 5000; |a_i| <= 10^9.',
  sort_by_frequency, [('7\n4 6 4 2 6 4 9', '4 4 4 6 6 2 9'), ('5\n3 1 2 2 1', '1 1 2 2 3')], gen_freq(), brute=sort_by_frequency_brute)


# ---------------------------------------------------------------- MEDIUM
def search_rotated(s):
    d = rd(s)
    n, q = d[0], d[1]
    a, qs = d[2:2 + n], d[2 + n:2 + n + q]
    out = []
    for x in qs:
        lo, hi, pos = 0, n - 1, -1
        while lo <= hi:
            mid = (lo + hi) // 2
            if a[mid] == x:
                pos = mid
                break
            if a[lo] <= a[mid]:  # nửa trái đã sắp xếp
                if a[lo] <= x < a[mid]:
                    hi = mid - 1
                else:
                    lo = mid + 1
            else:  # nửa phải đã sắp xếp
                if a[mid] < x <= a[hi]:
                    lo = mid + 1
                else:
                    hi = mid - 1
        out.append(pos)
    return ints(out)


def search_rotated_brute(s):
    d = rd(s)
    n, q = d[0], d[1]
    a, qs = d[2:2 + n], d[2 + n:2 + n + q]
    return ints([a.index(x) if x in a else -1 for x in qs])


def gen_rotated():
    r = rng('rotated')
    tests = ['1 2\n1\n1 0', '2 4\n3 1\n1 3 2 0', '5 5\n3 4 5 1 2\n1 5 3 2 6', '6 3\n1 2 3 4 5 6\n1 6 7', '6 3\n6 1 2 3 4 5\n6 1 5']
    for n, q, span in [(12, 12, 40), (300, 300, 2000), (1500, 1500, 10**9), (2500, 2500, 10**9), (4000, 4000, 10**5)]:
        base = sorted(r.sample(range(-span, span + 1), n))
        k = r.randint(0, n - 1)
        a = base[k:] + base[:k]
        qs = [r.choice(a) if r.random() < 0.6 else r.randint(-span - 2, span + 2) for _ in range(q)]
        tests.append(fit(f'{n} {q}\n{ints(a)}\n{ints(qs)}'))
    return tests


P(T, 'MEDIUM', 'Tìm kiếm trong mảng sắp xếp bị xoay',
  'Một mảng gồm n số nguyên đôi một khác nhau, ban đầu sắp xếp tăng dần, sau đó bị xoay vòng tại một vị trí chưa biết (ví dụ [4, 5, 6, 7, 0, 1, 2] là mảng [0, 1, 2, 4, 5, 6, 7] bị xoay; xoay 0 lần cũng hợp lệ). Với mỗi giá trị x trong q truy vấn, in vị trí của x trong mảng đã cho (đánh số từ 0) hoặc -1 nếu không có.\n\nĐầu vào: dòng 1 là n và q; dòng 2 là mảng; dòng 3 là q giá trị.\nĐầu ra: một dòng gồm q số nguyên cách nhau bởi dấu cách.',
  '1 <= n, q <= 4000; |a_i|, |x| <= 10^9; các a_i khác nhau. Mỗi truy vấn nên O(log n).',
  search_rotated, [('7 3\n4 5 6 7 0 1 2\n0 3 6', '4 -1 2'), ('5 2\n3 4 5 1 2\n1 5', '3 2')], gen_rotated(), brute=search_rotated_brute)


def rope_cut(s):
    d = rd(s)
    n, k = d[0], d[1]
    a = d[2:2 + n]
    if sum(a) < k:
        return '0'
    lo, hi = 1, max(a)  # lo luôn khả thi
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if sum(x // mid for x in a) >= k:
            lo = mid
        else:
            hi = mid - 1
    return str(lo)


def rope_cut_brute(s):
    d = rd(s)
    n, k = d[0], d[1]
    a = d[2:2 + n]
    m = max(a)
    if m <= 3000:
        for length in range(m, 0, -1):
            if sum(x // length for x in a) >= k:
                return str(length)
        return '0'
    # dây dài: kiểm tra tính tối ưu của đáp án bằng điều kiện biên
    ans = rope_cut(s)
    ans = int(ans)
    ok = ans >= 1 and sum(x // ans for x in a) >= k and sum(x // (ans + 1) for x in a) < k
    return str(ans) if ok else 'BAD'


def gen_rope():
    r = rng('rope')
    tests = ['1 1\n1', '1 5\n4', '2 10\n3 4', '4 11\n802 743 457 539', '3 3\n7 7 7', '3 1\n10 20 30']
    for n, k, hi in [(10, 20, 50), (200, 5000, 1000), (3000, 10**6, 10**9), (4000, 7, 10**9), (4000, 10**9, 10**9), (4000, 3000, 10**5)]:
        a = [r.randint(1, hi) for _ in range(n)]
        tests.append(fit(f'{n} {k}\n{ints(a)}'))
    return tests


P(T, 'MEDIUM', 'Cắt dây thành các đoạn bằng nhau',
  'Có n sợi dây với độ dài nguyên a_1, ..., a_n. Bạn cần cắt ra ít nhất k đoạn dây có cùng độ dài L, trong đó L là số nguyên dương; mỗi đoạn phải cắt từ một sợi dây (không được nối dây) và phần dư có thể bỏ đi. Tìm L lớn nhất thỏa mãn. Nếu tổng độ dài các dây nhỏ hơn k (không thể cắt kể cả với L = 1) thì in 0.\n\nĐầu vào: dòng 1 là n và k; dòng 2 là n độ dài dây.\nĐầu ra: một số nguyên.',
  '1 <= n <= 4000; 1 <= k <= 10^9; 1 <= a_i <= 10^9. Gợi ý: tìm kiếm nhị phân trên đáp án.',
  rope_cut, [('4 11\n802 743 457 539', '200'), ('2 10\n3 4', '0')], gen_rope(), brute=rope_cut_brute)


def largest_number(s):
    t = s.split()
    a = t[1:1 + int(t[0])]
    a.sort(key=cmp_to_key(lambda x, y: -1 if x + y > y + x else (1 if x + y < y + x else 0)))
    res = ''.join(a)
    return '0' if res[0] == '0' else res


def largest_number_brute(s):
    t = s.split()
    a = t[1:1 + int(t[0])]
    if len(a) <= 7:
        res = max(''.join(p) for p in permutations(a))
    else:
        # chuỗi lặp vô hạn: so sánh x*100 với y*100 cho cùng thứ tự với x+y so với y+x
        res = ''.join(sorted(a, key=lambda x: x * 100, reverse=True))
    return '0' if res[0] == '0' else res


def gen_largest():
    r = rng('largest-number')
    tests = ['1\n0', '1\n12345', '3\n0 0 0', '4\n9 91 90 9', '5\n3 30 34 5 9', '4\n121 12 1212 1', '6\n824 8247 82 8 80 8249']
    for n, hi in [(7, 100), (40, 100), (300, 1000), (1000, 10**4), (4500, 10**9), (4500, 12), (5000, 99)]:
        a = [r.randint(0, hi) for _ in range(n)]
        tests.append(fit(f'{n}\n{ints(a)}'))
    return tests


P(T, 'MEDIUM', 'Ghép các số thành số lớn nhất',
  'Cho n số nguyên không âm. Hãy sắp xếp lại thứ tự rồi viết liền chúng (nối chuỗi các chữ số của từng số) để được số lớn nhất có thể. Vì kết quả có thể rất dài nên in ra dưới dạng chuỗi chữ số; nếu toàn bộ các số đều bằng 0 thì in 0. Gợi ý: số x đứng trước số y khi chuỗi xy lớn hơn yx.\n\nĐầu vào: dòng 1 là n; dòng 2 là n số nguyên không âm (không có chữ số 0 thừa ở đầu).\nĐầu ra: một chuỗi chữ số.',
  '1 <= n <= 5000; 0 <= a_i <= 10^9.',
  largest_number, [('5\n3 30 34 5 9', '9534330'), ('2\n10 2', '210'), ('3\n0 0 0', '0')], gen_largest(), brute=largest_number_brute)


def count_inversions(s):
    d = rd(s)
    a = d[1:1 + d[0]]

    def sort_count(arr):
        if len(arr) <= 1:
            return arr, 0
        mid = len(arr) // 2
        left, cl = sort_count(arr[:mid])
        right, cr = sort_count(arr[mid:])
        merged, i, j, cross = [], 0, 0, 0
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                merged.append(left[i])
                i += 1
            else:
                merged.append(right[j])
                cross += len(left) - i
                j += 1
        merged += left[i:] + right[j:]
        return merged, cl + cr + cross

    return str(sort_count(a)[1])


def count_inversions_brute(s):
    d = rd(s)
    a = d[1:1 + d[0]]
    seen, total = [], 0
    for x in a:
        total += len(seen) - bisect_right(seen, x)
        insort(seen, x)
    return str(total)


def gen_inv():
    r = rng('inversions')
    tests = ['1\n5', '2\n2 1', '5\n1 2 3 4 5', '5\n5 4 3 2 1', '5\n3 3 3 3 3', '6\n2 4 1 3 5 1']
    for n, hi in [(30, 20), (500, 10**9), (3000, 50), (8000, 5000)]:
        tests.append(fit(f'{n}\n{ints([r.randint(-hi, hi) for _ in range(n)])}'))
    tests.append(fit(f'10000\n{ints(range(10000, 0, -1))}'))
    tests.append(fit(f'9500\n{ints([9500 - i if i % 2 else i for i in range(9500)])}'))
    return tests


P(T, 'MEDIUM', 'Đếm số nghịch thế',
  'Một nghịch thế trong mảng a là một cặp chỉ số (i, j) với i < j và a_i > a_j. Cho mảng n số nguyên, hãy đếm số nghịch thế. Mảng đã sắp xếp tăng có 0 nghịch thế, mảng giảm dần có n(n-1)/2 nghịch thế. Cặp có hai giá trị bằng nhau không phải là nghịch thế.\n\nĐầu vào: dòng 1 là n; dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= n <= 10^4; |a_i| <= 10^9. Cách O(n^2) có thể chậm với n lớn; hãy nghĩ tới sắp xếp trộn (merge sort).',
  count_inversions, [('5\n2 4 1 3 5', '3'), ('4\n4 3 2 1', '6')], gen_inv(), brute=count_inversions_brute)


# ---------------------------------------------------------------- HARD
def split_array(s):
    d = rd(s)
    n, k = d[0], d[1]
    a = d[2:2 + n]

    def parts(limit):
        cnt, cur = 1, 0
        for x in a:
            if cur + x > limit:
                cnt += 1
                cur = x
            else:
                cur += x
        return cnt

    lo, hi = max(a), sum(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if parts(mid) <= k:
            hi = mid
        else:
            lo = mid + 1
    return str(lo)


def split_array_brute(s):
    d = rd(s)
    n, k = d[0], d[1]
    a = d[2:2 + n]
    if n <= 120:
        pre = [0]
        for x in a:
            pre.append(pre[-1] + x)
        INF = float('inf')
        dp = [[INF] * (n + 1) for _ in range(k + 1)]
        dp[0][0] = 0
        for j in range(1, k + 1):
            for i in range(j, n + 1):
                dp[j][i] = min(max(dp[j - 1][t], pre[i] - pre[t]) for t in range(j - 1, i))
        return str(dp[k][n])
    # lớn: kiểm tra tính tối ưu bằng chia tham lam hai phía (đáp án khả thi, đáp án - 1 thì không)
    ans = int(split_array(s))

    def greedy_parts(limit):
        cnt, cur = 1, 0
        for x in reversed(a):  # duyệt ngược để khác thuật toán chính
            if x > limit:
                return n + 1
            if cur + x > limit:
                cnt += 1
                cur = x
            else:
                cur += x
        return cnt

    ok = greedy_parts(ans) <= k and (ans == max(a) or greedy_parts(ans - 1) > k)
    return str(ans) if ok else 'BAD'


def gen_split():
    r = rng('split-array')
    tests = ['1 1\n0', '1 1\n9', '3 3\n5 1 7', '3 1\n5 1 7', '5 2\n7 2 5 10 8', '4 2\n0 0 0 0', '6 3\n1 1 1 1 1 100']
    for n, k, hi in [(12, 4, 20), (80, 7, 100), (120, 119, 1000), (1500, 40, 10**9), (4000, 100, 10**9), (4500, 3000, 10**9), (8000, 2, 10**4), (4500, 4500, 10**9)]:
        a = [r.randint(0, hi) for _ in range(n)]
        tests.append(fit(f'{n} {k}\n{ints(a)}'))
    return tests


P(T, 'HARD', 'Chia mảng thành k đoạn có tổng lớn nhất nhỏ nhất',
  'Cho mảng n số nguyên không âm và số nguyên k. Hãy chia mảng thành đúng k đoạn liên tiếp, không rỗng, phủ kín mảng theo thứ tự (không đảo vị trí). Trong mọi cách chia, hãy tìm cách làm cho tổng lớn nhất trong các tổng của k đoạn là nhỏ nhất có thể và in giá trị đó.\n\nĐầu vào: dòng 1 là n và k; dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= k <= n <= 4500; 0 <= a_i <= 10^9. Gợi ý: tìm kiếm nhị phân trên giá trị đáp án và kiểm tra bằng tham lam.',
  split_array, [('5 2\n7 2 5 10 8', '18'), ('4 4\n1 2 3 4', '4'), ('3 2\n1 4 4', '5')], gen_split(), brute=split_array_brute)


def median_two(s):
    d = rd(s)
    n, m = d[0], d[1]
    a, b = d[2:2 + n], d[2 + n:2 + n + m]
    total = n + m

    def kth(k):  # phần tử nhỏ thứ k (1-based) bằng cách loại bỏ k/2 phần tử mỗi bước
        i = j = 0
        while True:
            if i == n:
                return b[j + k - 1]
            if j == m:
                return a[i + k - 1]
            if k == 1:
                return min(a[i], b[j])
            h = k // 2
            ni, nj = min(i + h, n), min(j + h, m)
            if a[ni - 1] <= b[nj - 1]:
                k -= ni - i
                i = ni
            else:
                k -= nj - j
                j = nj

    if total % 2:
        return str(kth(total // 2 + 1))
    s2 = kth(total // 2) + kth(total // 2 + 1)
    if s2 % 2 == 0:
        return str(s2 // 2)
    return ('-' if s2 < 0 else '') + str(abs(s2) // 2) + '.5'


def median_two_brute(s):
    d = rd(s)
    n, m = d[0], d[1]
    c = sorted(d[2:2 + n + m])
    t = n + m
    if t % 2:
        return str(c[t // 2])
    s2 = c[t // 2 - 1] + c[t // 2]
    if s2 % 2 == 0:
        return str(s2 // 2)
    return ('-' if s2 < 0 else '') + str(abs(s2) // 2) + '.5'


def gen_median():
    r = rng('median-two')
    tests = ['1 1\n1\n2', '1 1\n5\n5', '2 1\n1 3\n2', '2 2\n1 2\n3 4', '2 2\n-5 -3\n-2 -1', '1 4\n100\n1 2 3 4', '3 3\n1 1 1\n1 1 1', '4 1\n-10 -9 -8 -7\n50']
    for n, m, span in [(5, 8, 20), (60, 40, 100), (1000, 10, 10**9), (2000, 2500, 10**9), (2500, 2500, 10**6), (1, 5000, 10**5), (3000, 3000, 5)]:
        a = sorted(r.randint(-span, span) for _ in range(n))
        b = sorted(r.randint(-span, span) for _ in range(m))
        if span == 10**6 and n == 2500:
            a = [x + 3 * span for x in a]  # hai mảng tách rời hoàn toàn
        tests.append(fit(f'{n} {m}\n{ints(a)}\n{ints(b)}'))
    return tests


P(T, 'HARD', 'Trung vị của hai mảng đã sắp xếp',
  'Cho hai mảng số nguyên đã sắp xếp không giảm, có n và m phần tử. Hãy tìm trung vị của mảng gộp từ cả hai mảng (n + m phần tử). Nếu n + m lẻ, trung vị là phần tử ở giữa; nếu chẵn, trung vị là trung bình cộng của hai phần tử ở giữa. Kết quả là số nguyên hoặc số có đúng một chữ số thập phân ".5": in số nguyên không có phần thập phân (ví dụ 3), hoặc dạng x.5 (ví dụ 2.5, -2.5). Gợi ý: làm trong O(log(n + m)) bằng cách loại dần một nửa phần tử.\n\nĐầu vào: dòng 1 là n và m; dòng 2 là n số của mảng thứ nhất; dòng 3 là m số của mảng thứ hai.\nĐầu ra: một số theo định dạng trên.',
  '1 <= n, m <= 3000; |a_i|, |b_i| <= 10^9; cả hai mảng sắp xếp không giảm.',
  median_two, [('2 1\n1 3\n2', '2'), ('2 2\n1 2\n3 4', '2.5'), ('2 2\n-5 -3\n-2 -1', '-2.5')], gen_median(), brute=median_two_brute)


def k_smallest_pair_sums(s):
    d = rd(s)
    n, m, k = d[0], d[1], d[2]
    a, b = d[3:3 + n], d[3 + n:3 + n + m]
    heap = [(a[i] + b[0], i, 0) for i in range(min(n, k))]  # hàng i chỉ cần xét khi i < k
    heapq.heapify(heap)
    total = 0
    for _ in range(k):
        v, i, j = heapq.heappop(heap)
        total += v
        if j + 1 < m:
            heapq.heappush(heap, (a[i] + b[j + 1], i, j + 1))
    return str(total)


def k_smallest_pair_sums_brute(s):
    d = rd(s)
    n, m, k = d[0], d[1], d[2]
    a, b = d[3:3 + n], d[3 + n:3 + n + m]
    if n * m <= 250_000:
        return str(sum(sorted(x + y for x in a for y in b)[:k]))
    rows = [map(x.__add__, b) for x in a[:k]]
    return str(sum(islice(heapq.merge(*rows), k)))


def gen_pairs():
    r = rng('k-pair-sums')
    tests = ['1 1 1\n3\n4', '3 3 3\n1 7 11\n2 4 6', '2 2 4\n1 2\n3 4', '3 3 9\n-5 0 5\n-5 0 5', '1 4 3\n10\n1 2 3 4', '4 1 4\n1 1 2 9\n3', '3 3 5\n2 2 2\n2 2 2']
    for n, m, k, span in [(6, 7, 20, 20), (50, 40, 300, 100), (300, 400, 5000, 10**9), (2500, 2500, 100000, 10**9), (2500, 2500, 100000, 5), (1000, 2500, 100000, 10**4)]:
        a = sorted(r.randint(-span, span) for _ in range(n))
        b = sorted(r.randint(-span, span) for _ in range(m))
        k = min(k, n * m)
        tests.append(fit(f'{n} {m} {k}\n{ints(a)}\n{ints(b)}'))
    return tests


P(T, 'HARD', 'K cặp có tổng nhỏ nhất',
  'Cho hai mảng số nguyên a (n phần tử) và b (m phần tử), cả hai đã sắp xếp không giảm. Xét mọi cặp (i, j) với 1 <= i <= n, 1 <= j <= m và tổng a_i + b_j (n*m cặp, các cặp khác vị trí nhưng cùng giá trị vẫn tính riêng). Hãy chọn k cặp có tổng nhỏ nhất và in ra tổng của k giá trị đó.\n\nĐầu vào: dòng 1 là n, m, k; dòng 2 là n số của a; dòng 3 là m số của b.\nĐầu ra: một số nguyên (có thể âm).',
  '1 <= n, m <= 2500; 1 <= k <= min(n*m, 10^5); |a_i|, |b_i| <= 10^9. Không liệt kê hết n*m cặp: hãy dùng heap.',
  k_smallest_pair_sums, [('3 3 3\n1 7 11\n2 4 6', '15'), ('2 2 4\n1 2\n3 4', '20')], gen_pairs(), brute=k_smallest_pair_sums_brute)


def kth_pair_distance(s):
    d = rd(s)
    n, k = d[0], d[1]
    a = sorted(d[2:2 + n])

    def at_most(x):  # số cặp có hiệu <= x (hai con trỏ)
        cnt = j = 0
        for i in range(n):
            while a[i] - a[j] > x:
                j += 1
            cnt += i - j
        return cnt

    lo, hi = 0, a[-1] - a[0]
    while lo < hi:
        mid = (lo + hi) // 2
        if at_most(mid) >= k:
            hi = mid
        else:
            lo = mid + 1
    return str(lo)


def kth_pair_distance_brute(s):
    d = rd(s)
    n, k = d[0], d[1]
    a = sorted(d[2:2 + n])
    if n <= 1200:
        return str(sorted(abs(a[i] - a[j]) for i in range(n) for j in range(i + 1, n))[k - 1])

    def at_most(x):  # đếm bằng bisect thay vì hai con trỏ
        return sum(bisect_right(a, v + x) - i - 1 for i, v in enumerate(a))

    lo, hi = 0, a[-1] - a[0]
    while lo < hi:
        mid = (lo + hi) // 2
        if at_most(mid) >= k:
            hi = mid
        else:
            lo = mid + 1
    return str(lo)


def gen_kdist():
    r = rng('kth-distance')
    tests = ['2 1\n5 5', '2 1\n-4 9', '3 1\n1 3 1', '4 4\n1 3 6 10', '4 6\n1 3 6 10', '5 10\n7 7 7 7 7', '6 3\n-3 -2 -1 0 1 2']
    for n, k, span in [(10, 20, 30), (200, 5000, 1000), (1000, 100000, 10**9), (1200, 700000, 10**4), (6000, 3, 10**5), (6000, 9000000, 99999), (6000, 17997000, 99999)]:
        a = [r.randint(-span, span) for _ in range(n)]
        k = max(1, min(k, n * (n - 1) // 2))
        tests.append(fit(f'{n} {k}\n{ints(a)}'))
    return tests


P(T, 'HARD', 'Khoảng cách nhỏ nhất thứ k giữa các cặp',
  'Cho mảng n số nguyên. Với mỗi cặp chỉ số i < j, khoảng cách của cặp là |a_i - a_j|. Có n(n-1)/2 cặp (các cặp khác vị trí vẫn tính riêng dù cùng khoảng cách). Hãy sắp xếp các khoảng cách tăng dần (giữ cả giá trị trùng) và in khoảng cách đứng ở vị trí thứ k (vị trí 1 là nhỏ nhất).\n\nĐầu vào: dòng 1 là n và k; dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '2 <= n <= 6000; 1 <= k <= n(n-1)/2; |a_i| <= 10^9. Không liệt kê hết n^2 cặp: hãy sắp xếp mảng rồi tìm kiếm nhị phân trên khoảng cách.',
  kth_pair_distance, [('3 1\n1 3 1', '0'), ('4 4\n1 3 6 10', '5')], gen_kdist(), brute=kth_pair_distance_brute)
