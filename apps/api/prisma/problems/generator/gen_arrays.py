from common import P, PROBLEMS, ints, rng

T = 'Mảng và chuỗi'


def read_arr(s):
    lines = s.split('\n')
    return lines


# ---------------------------------------------------------------- EASY
def second_largest(s):
    _, a = s.split('\n')[:2]
    vals = sorted(set(map(int, a.split())), reverse=True)
    return str(vals[1])


def gen_second():
    r = rng('sl')
    tests = ['2\n5 9', '5\n7 7 7 7 3', '4\n-5 -1 -1 -9', '6\n10 10 9 9 8 8']
    for n, lo, hi in [(10, -20, 20), (500, -10**9, 10**9), (2000, 0, 5)]:
        a = [r.randint(lo, hi) for _ in range(n)]
        if len(set(a)) < 2:
            a[0] += 1
        tests.append(f'{n}\n{ints(a)}')
    return tests


P(T, 'EASY', 'Số lớn thứ hai',
  'Cho mảng gồm n số nguyên. In ra giá trị lớn thứ hai trong các giá trị phân biệt của mảng (số lớn nhất tính là thứ nhất, các phần tử trùng nhau chỉ tính một lần).\n\nĐầu vào: dòng 1 là n, dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '2 <= n <= 10^4; |a_i| <= 10^9; mảng có ít nhất hai giá trị khác nhau.',
  second_largest, [('5\n3 1 4 4 2', '3'), ('3\n-5 -1 -1', '-5')], gen_second())


def reverse_words(s):
    return ' '.join(w[::-1] for w in s.split('\n')[0].split(' '))


def gen_revw():
    r = rng('rw')
    tests = ['abc', 'a b c d', 'hello123 world456 x']
    for n in (30, 500, 5000):
        words = [''.join(r.choice('abcdefghijklmnopqrstuvwxyz0123456789') for _ in range(r.randint(1, 9))) for _ in range(n)]
        tests.append(' '.join(words))
    return tests


P(T, 'EASY', 'Đảo ngược từng từ',
  'Cho một dòng gồm các từ ngăn cách nhau bởi đúng một dấu cách. Hãy đảo ngược các ký tự của từng từ nhưng giữ nguyên thứ tự các từ.\n\nĐầu vào: một dòng. Đầu ra: dòng sau khi biến đổi.',
  '1 <= độ dài dòng <= 10^4; chỉ gồm chữ cái thường, chữ số và dấu cách đơn giữa các từ, không có dấu cách thừa ở hai đầu.',
  reverse_words, [('hello world', 'olleh dlrow'), ('abc', 'cba')], gen_revw())


def pal_alnum(s):
    line = s.split('\n')[0]
    t = [c.lower() for c in line if c.isalnum() and c.isascii()]
    return 'YES' if t == t[::-1] else 'NO'


def gen_pal():
    r = rng('pal')
    tests = ['!!!', 'ab', "No 'x' in Nixon", '0P', 'Was it a car or a cat I saw?']
    for n in (50, 2000, 8000):
        half = ''.join(r.choice('abcXYZ019') for _ in range(n))
        full = half + r.choice(['', 'q']) + half[::-1]
        noisy = ''.join(c + r.choice(['', ' ', ',', '.', '-']) for c in full)
        tests.append(noisy)
        if r.random() < 2:
            lst = list(full)
            lst[len(lst) // 3] = '#' if lst[len(lst) // 3] != '#' else 'a'
            lst[len(lst) // 3 + 1] = 'Z' if lst[len(lst) // 3 + 1] != 'Z' else 'Y'
            tests.append(''.join(lst))
    return [t for t in tests if t.strip()]


P(T, 'EASY', 'Palindrome bỏ qua ký tự đặc biệt',
  'Cho một dòng văn bản. Chỉ xét các chữ cái và chữ số (bỏ qua mọi ký tự khác, không phân biệt chữ hoa chữ thường). In YES nếu dãy ký tự đó đọc xuôi và ngược giống nhau, ngược lại in NO. Nếu không có ký tự nào để xét thì in YES.\n\nĐầu vào: một dòng. Đầu ra: YES hoặc NO.',
  '1 <= độ dài dòng <= 2 x 10^4; ký tự ASCII hiển thị được và dấu cách.',
  pal_alnum, [('A man, a plan, a canal: Panama', 'YES'), ('race a car', 'NO')], gen_pal())


def merge_sorted(s):
    l = s.split('\n')
    a = list(map(int, l[1].split()))
    b = list(map(int, l[2].split()))
    return ints(sorted(a + b))


def gen_merge():
    r = rng('mg')
    tests = ['1 1\n1\n1', '3 2\n1 2 3\n4 5', '2 3\n-5 0\n-9 -5 100']
    for n, m in [(10, 15), (400, 300), (3000, 2500)]:
        a = sorted(r.randint(-10**6, 10**6) for _ in range(n))
        b = sorted(r.randint(-10**6, 10**6) for _ in range(m))
        tests.append(f'{n} {m}\n{ints(a)}\n{ints(b)}')
    return tests


P(T, 'EASY', 'Gộp hai mảng đã sắp xếp',
  'Cho hai mảng số nguyên đã sắp xếp không giảm, độ dài n và m. Hãy gộp chúng thành một mảng sắp xếp không giảm (giữ lại cả phần tử trùng nhau).\n\nĐầu vào: dòng 1 là n và m; dòng 2 là n số của mảng thứ nhất; dòng 3 là m số của mảng thứ hai.\nĐầu ra: mảng sau khi gộp, các số cách nhau một dấu cách.',
  '1 <= n, m <= 10^4; |a_i| <= 10^9.',
  merge_sorted, [('3 2\n1 3 5\n2 4', '1 2 3 4 5'), ('2 2\n1 1\n1 2', '1 1 1 2')], gen_merge())


# ---------------------------------------------------------------- MEDIUM
def longest_unique(s):
    t = s.split('\n')[0]
    last, best, left = {}, 0, 0
    for i, c in enumerate(t):
        if c in last and last[c] >= left:
            left = last[c] + 1
        last[c] = i
        best = max(best, i - left + 1)
    return str(best)


def longest_unique_brute(s):
    t = s.split('\n')[0]
    best = 0
    for i in range(len(t)):
        seen = set()
        for j in range(i, len(t)):
            if t[j] in seen:
                break
            seen.add(t[j])
            best = max(best, j - i + 1)
    return str(best)


def gen_lu():
    r = rng('lu')
    tests = ['a', 'aaaaa', 'abcabcbb', 'pwwkew', 'abcdefghijklmnopqrstuvwxyz']
    for n, alpha in [(60, 'abc'), (300, 'abcdefg'), (5000, 'abcdefghijklmnopqrstuvwxyz'), (20000, 'ab')]:
        tests.append(''.join(r.choice(alpha) for _ in range(n)))
    tests.append('abcdefghijklmnopqrstuvwxyz' * 400 + 'a')
    return tests


P(T, 'MEDIUM', 'Chuỗi con dài nhất không lặp ký tự',
  'Cho chuỗi s. Tìm độ dài của chuỗi con liên tiếp dài nhất trong s mà không có ký tự nào xuất hiện hai lần.\n\nĐầu vào: một dòng chứa s. Đầu ra: một số nguyên.',
  '1 <= |s| <= 2 x 10^4; s gồm chữ cái thường.',
  longest_unique, [('abcabcbb', '3'), ('bbbbb', '1')], gen_lu(), brute=longest_unique_brute)


def max_subarray(s):
    a = list(map(int, s.split('\n')[1].split()))
    best = cur = a[0]
    for x in a[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    return str(best)


def max_subarray_brute(s):
    a = list(map(int, s.split('\n')[1].split()))
    best = a[0]
    for i in range(len(a)):
        t = 0
        for j in range(i, len(a)):
            t += a[j]
            best = max(best, t)
    return str(best)


def gen_ms():
    r = rng('ms')
    tests = ['1\n-7', '5\n-3 -1 -2 -8 -4', '8\n-2 1 -3 4 -1 2 1 -5', '4\n5 4 -1 7']
    for n, lo, hi in [(30, -50, 50), (400, -100, 100), (4000, -10**6, 10**6)]:
        a = [r.randint(lo, hi) for _ in range(n)]
        tests.append(f'{n}\n{ints(a)}')
    a = [-1] * 500 + [10**6] * 2000 + [-10**9] + [10**6] * 500
    tests.append(f'{len(a)}\n{ints(a)}')
    return tests


P(T, 'MEDIUM', 'Tổng mảng con lớn nhất',
  'Cho mảng n số nguyên (có thể âm). Tìm tổng lớn nhất của một mảng con gồm các phần tử liên tiếp, mảng con phải có ít nhất một phần tử.\n\nĐầu vào: dòng 1 là n, dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= n <= 10^4; |a_i| <= 10^9. Kết quả vừa trong số nguyên 64 bit.',
  max_subarray, [('9\n-2 1 -3 4 -1 2 1 -5 4', '6'), ('3\n-3 -1 -2', '-1')], gen_ms(), brute=max_subarray_brute)


def anagram_groups(s):
    l = s.split('\n')
    n = int(l[0])
    return str(len({''.join(sorted(w)) for w in l[1:1 + n]}))


def gen_ag():
    r = rng('ag')
    tests = ['1\nabc', '3\nlisten\nsilent\nenlist', '4\nab\nba\nabc\ncab', '5\naa\naa\naa\naa\naa']
    for n, alpha, ln in [(30, 'abc', 4), (400, 'abcd', 6), (3000, 'abcdefghij', 8)]:
        words = [''.join(r.choice(alpha) for _ in range(r.randint(1, ln))) for _ in range(n)]
        tests.append(f'{n}\n' + '\n'.join(words))
    return tests


P(T, 'MEDIUM', 'Đếm nhóm anagram',
  'Cho n từ. Hai từ thuộc cùng một nhóm nếu chúng là anagram của nhau (cùng gồm các chữ cái giống nhau với cùng số lần xuất hiện, thứ tự bất kỳ). Đếm số nhóm khác nhau.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng một từ.\nĐầu ra: số nhóm.',
  '1 <= n <= 10^4; mỗi từ dài 1 đến 20 ký tự, gồm chữ cái thường.',
  anagram_groups, [('5\neat\ntea\ntan\nate\nnat', '2'), ('2\nab\nabc', '2')], gen_ag())


def range_sums(s):
    l = s.split('\n')
    n, q = map(int, l[0].split())
    a = list(map(int, l[1].split()))
    pre = [0]
    for x in a:
        pre.append(pre[-1] + x)
    out = []
    for i in range(q):
        lo, hi = map(int, l[2 + i].split())
        out.append(str(pre[hi] - pre[lo - 1]))
    return '\n'.join(out)


def range_sums_brute(s):
    l = s.split('\n')
    n, q = map(int, l[0].split())
    a = list(map(int, l[1].split()))
    return '\n'.join(str(sum(a[int(x) - 1:int(y)])) for x, y in (l[2 + i].split() for i in range(q)))


def gen_rs():
    r = rng('rs')
    tests = ['1 1\n5\n1 1', '5 3\n1 2 3 4 5\n1 5\n2 3\n5 5']
    for n, q in [(20, 15), (500, 500), (3000, 3000)]:
        a = [r.randint(-10**6, 10**6) for _ in range(n)]
        qs = []
        for _ in range(q):
            x, y = sorted((r.randint(1, n), r.randint(1, n)))
            qs.append(f'{x} {y}')
        tests.append(f'{n} {q}\n{ints(a)}\n' + '\n'.join(qs))
    tests.append(f'3 2\n{10**9} {10**9} {10**9}\n1 3\n2 3')
    return tests


P(T, 'MEDIUM', 'Tổng đoạn nhiều truy vấn',
  'Cho mảng n số nguyên và q truy vấn. Mỗi truy vấn gồm hai chỉ số l, r (đánh số từ 1, l <= r). Với mỗi truy vấn, in tổng các phần tử từ vị trí l đến vị trí r.\n\nĐầu vào: dòng 1 là n và q; dòng 2 là n số nguyên; q dòng tiếp theo mỗi dòng gồm l và r.\nĐầu ra: q dòng, mỗi dòng là một tổng.',
  '1 <= n, q <= 10^4; |a_i| <= 10^9. Mỗi truy vấn cần được xử lý nhanh (không duyệt lại cả đoạn).',
  range_sums, [('5 2\n1 2 3 4 5\n1 3\n2 5', '6\n14'), ('1 1\n-4\n1 1', '-4')], gen_rs(), brute=range_sums_brute)


# ---------------------------------------------------------------- HARD
def three_sum_count(s):
    a = sorted(map(int, s.split('\n')[1].split()))
    n, res = len(a), 0
    for i in range(n - 2):
        if i and a[i] == a[i - 1]:
            continue
        lo, hi = i + 1, n - 1
        while lo < hi:
            t = a[i] + a[lo] + a[hi]
            if t < 0:
                lo += 1
            elif t > 0:
                hi -= 1
            else:
                res += 1
                lo += 1
                hi -= 1
                while lo < hi and a[lo] == a[lo - 1]:
                    lo += 1
                while lo < hi and a[hi] == a[hi + 1]:
                    hi -= 1
    return str(res)


def three_sum_brute(s):
    a = list(map(int, s.split('\n')[1].split()))
    seen = set()
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            for k in range(j + 1, len(a)):
                if a[i] + a[j] + a[k] == 0:
                    seen.add(tuple(sorted((a[i], a[j], a[k]))))
    return str(len(seen))


def gen_3s():
    r = rng('3s')
    tests = ['3\n0 0 0', '3\n1 2 3', '6\n-1 0 1 2 -1 -4', '7\n0 0 0 0 0 0 0']
    for n, lo, hi in [(15, -5, 5), (60, -20, 20), (120, -100, 100)]:
        tests.append(f'{n}\n{ints([r.randint(lo, hi) for _ in range(n)])}')
    tests.append('1500\n' + ints([r.randint(-300, 300) for _ in range(1500)]))
    return tests


def three_sum_fast_only(s):
    return three_sum_count(s)


P(T, 'HARD', 'Đếm bộ ba có tổng bằng 0',
  'Cho mảng n số nguyên. Một bộ ba là ba phần tử ở ba vị trí khác nhau có tổng bằng 0. Hai bộ ba được coi là giống nhau nếu chúng gồm cùng ba giá trị (không tính thứ tự). Đếm số bộ ba khác nhau.\n\nĐầu vào: dòng 1 là n, dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '3 <= n <= 3000; |a_i| <= 10^5. Cách duyệt ba vòng lặp sẽ quá chậm.',
  three_sum_count, [('6\n-1 0 1 2 -1 -4', '2'), ('3\n0 0 0', '1')], gen_3s(), brute=None)
# Cross-check the two-pointer solution against brute force on the small random cases.
for _inp in PROBLEMS[-1]['hidden'][:7]:
    assert three_sum_count(_inp) == three_sum_brute(_inp), _inp


def min_window(s):
    l = s.split('\n')
    a, b = l[0], l[1]
    need = {}
    for c in b:
        need[c] = need.get(c, 0) + 1
    missing, left, best = len(b), 0, None
    have = {}
    for right, c in enumerate(a):
        if c in need:
            have[c] = have.get(c, 0) + 1
            if have[c] <= need[c]:
                missing -= 1
        while missing == 0:
            if best is None or right - left + 1 < best:
                best = right - left + 1
            d = a[left]
            if d in need:
                have[d] -= 1
                if have[d] < need[d]:
                    missing += 1
            left += 1
    return str(best if best is not None else -1)


def min_window_brute(s):
    l = s.split('\n')
    a, b = l[0], l[1]
    from collections import Counter
    nb = Counter(b)
    best = None
    for i in range(len(a)):
        for j in range(i, len(a)):
            c = Counter(a[i:j + 1])
            if all(c[k] >= v for k, v in nb.items()):
                if best is None or j - i + 1 < best:
                    best = j - i + 1
                break
    return str(best if best is not None else -1)


def gen_mw():
    r = rng('mw')
    tests = ['ADOBECODEBANC\nABC', 'a\naa', 'abc\nd', 'aab\naab', 'xyzzyx\nzz']
    for n, alpha, m in [(40, 'abc', 4), (200, 'abcd', 6), (5000, 'abcdefgh', 12), (15000, 'abcdefghijklmnopqrstuvwxyz', 26)]:
        sa = ''.join(r.choice(alpha) for _ in range(n))
        sb = ''.join(r.choice(alpha) for _ in range(m))
        tests.append(f'{sa}\n{sb}')
    return tests


P(T, 'HARD', 'Cửa sổ nhỏ nhất chứa đủ ký tự',
  'Cho hai chuỗi s và t. Tìm độ dài ngắn nhất của một chuỗi con liên tiếp của s sao cho mọi ký tự của t đều xuất hiện trong chuỗi con đó với số lần ít nhất bằng số lần xuất hiện trong t. Nếu không tồn tại, in -1.\n\nĐầu vào: dòng 1 là s, dòng 2 là t.\nĐầu ra: một số nguyên.',
  '1 <= |t| <= |s| <= 2 x 10^4 trong các test hợp lệ về độ dài; s, t gồm chữ cái.',
  min_window, [('ADOBECODEBANC\nABC', '4'), ('a\naa', '-1')], gen_mw(), brute=None)
for _inp in PROBLEMS[-1]['hidden'][:9]:
    if len(_inp.split('\n')[0]) <= 220:
        assert min_window(_inp) == min_window_brute(_inp), _inp


def count_sub_k(s):
    l = s.split('\n')
    n, k = map(int, l[0].split())
    a = list(map(int, l[1].split()))
    cnt, pre, res = {0: 1}, 0, 0
    for x in a:
        pre += x
        res += cnt.get(pre - k, 0)
        cnt[pre] = cnt.get(pre, 0) + 1
    return str(res)


def count_sub_k_brute(s):
    l = s.split('\n')
    n, k = map(int, l[0].split())
    a = list(map(int, l[1].split()))
    res = 0
    for i in range(n):
        t = 0
        for j in range(i, n):
            t += a[j]
            res += t == k
    return str(res)


def gen_csk():
    r = rng('csk')
    tests = ['1 5\n5', '3 0\n0 0 0', '5 3\n1 -1 1 2 1', '4 7\n1 2 3 4']
    for n, k, lo, hi in [(30, 3, -4, 4), (400, 0, -3, 3), (3000, 10, -5, 8), (8000, -7, -2, 2)]:
        tests.append(f'{n} {k}\n{ints([r.randint(lo, hi) for _ in range(n)])}')
    return tests


P(T, 'HARD', 'Số mảng con có tổng bằng k',
  'Cho mảng n số nguyên (có thể âm) và số nguyên k. Đếm số mảng con gồm các phần tử liên tiếp có tổng đúng bằng k. Hai mảng con khác nhau nếu khác vị trí bắt đầu hoặc kết thúc.\n\nĐầu vào: dòng 1 là n và k; dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= n <= 10^4; |a_i| <= 10^4; |k| <= 10^9. Vì có số âm nên cách cửa sổ trượt không dùng được.',
  count_sub_k, [('3 2\n1 1 1', '2'), ('4 3\n1 2 1 2', '3')], gen_csk(), brute=count_sub_k_brute)


def kth_largest(s):
    l = s.split('\n')
    n, k = map(int, l[0].split())
    a = sorted(map(int, l[1].split()), reverse=True)
    return str(a[k - 1])


def gen_kth():
    r = rng('kth')
    tests = ['1 1\n7', '5 5\n3 2 1 5 6', '6 2\n3 2 3 1 2 4', '4 1\n-1 -1 -1 -1']
    for n, k, lo, hi in [(20, 7, -50, 50), (500, 1, -10**9, 10**9), (5000, 2500, -1000, 1000), (7000, 7000, -10**9, 10**9)]:
        tests.append(f'{n} {k}\n{ints([r.randint(lo, hi) for _ in range(n)])}')
    return tests


P(T, 'HARD', 'Phần tử lớn thứ k',
  'Cho mảng n số nguyên và số k. Sắp xếp mảng giảm dần (giữ cả phần tử trùng nhau), in phần tử đứng ở vị trí thứ k (vị trí 1 là phần tử lớn nhất).\n\nĐầu vào: dòng 1 là n và k; dòng 2 là n số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= k <= n <= 10^4; |a_i| <= 10^9.',
  kth_largest, [('6 2\n3 2 3 1 2 4', '3'), ('5 5\n3 2 1 5 6', '1')], gen_kth())
