import math
from functools import lru_cache

from common import P, ints, rng

T = 'Toán và số học'
MOD = 10**9 + 7


def tokens(s):
    return s.split()


def is_prime_mr(n):
    """Miller-Rabin tất định (chỉ dùng để sinh dữ liệu kiểm thử)."""
    if n < 2:
        return False
    small = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37)
    for p in small:
        if n % p == 0:
            return n == p
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    for a in small:
        x = pow(a, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(s - 1):
            x = x * x % n
            if x == n - 1:
                break
        else:
            return False
    return True


def prime_below(x):
    while not is_prime_mr(x):
        x -= 1
    return x


def prime_above(x):
    while not is_prime_mr(x):
        x += 1
    return x


# ================================================================ EASY
def gcd_lcm(s):
    t = tokens(s)
    a = list(map(int, t[1:1 + int(t[0])]))
    g, l = 0, 1
    for x in a:
        g = math.gcd(g, x)
        l = l // math.gcd(l, x) * x
    return f'{g} {l}'


def gcd_lcm_brute(s):
    t = tokens(s)
    a = list(map(int, t[1:1 + int(t[0])]))
    return f'{math.gcd(*a)} {math.lcm(*a)}'


# 897612484786617600 = 2^8 * 3^4 * 5^2 * 7^2 * 11 * 13 * 17 * 19 * 23 * 29 * 31 * 37 (<= 10^18), mọi ước của nó đều có BCNN <= 10^18
HCN = [(2, 8), (3, 4), (5, 2), (7, 2), (11, 1), (13, 1), (17, 1), (19, 1), (23, 1), (29, 1), (31, 1), (37, 1)]


def random_divisors(r, n, cap=10**9):
    out = []
    while len(out) < n:
        d = 1
        for p, e in HCN:
            d *= p ** r.randint(0, e)
        if d <= cap:
            out.append(d)
    return out


def gen_gcd_lcm():
    r = rng('gcdlcm')
    tests = [
        '1\n1',
        '1\n1000000000',
        '3\n6 6 6',
        '4\n2 3 5 7',
        f'2\n{prime_below(10**9)} {prime_below(10**9 - 1000)}',
        f'12\n{ints(random_divisors(r, 12))}',
        f'5000\n{ints(random_divisors(r, 5000, 10**9))}',
    ]
    return tests


P(T, 'EASY', 'ƯCLN và BCNN của dãy số',
  'Cho dãy gồm n số nguyên dương. Hãy tìm ước chung lớn nhất (ƯCLN) và bội chung nhỏ nhất (BCNN) của toàn bộ dãy.\n\nĐầu vào: dòng 1 là n; dòng 2 là n số nguyên dương.\nĐầu ra: một dòng gồm hai số cách nhau một dấu cách: ƯCLN rồi BCNN.',
  '1 <= n <= 5000; 1 <= a_i <= 10^9; đảm bảo BCNN của cả dãy không vượt quá 10^18 (vừa trong số nguyên 64 bit).',
  gcd_lcm, [('3\n12 18 30', '6 180'), ('2\n7 13', '1 91'), ('1\n5', '5 5')], gen_gcd_lcm(), brute=gcd_lcm_brute)


def prime_check(s):
    t = tokens(s)
    out = []
    for x in map(int, t[1:1 + int(t[0])]):
        if x < 2:
            out.append('NO')
            continue
        if x < 4:
            out.append('YES')
            continue
        if x % 2 == 0 or x % 3 == 0:
            out.append('NO')
            continue
        ok, i = True, 5
        while i * i <= x:
            if x % i == 0 or x % (i + 2) == 0:
                ok = False
                break
            i += 6
        out.append('YES' if ok else 'NO')
    return '\n'.join(out)


def prime_check_brute(s):
    t = tokens(s)
    out = []
    for x in map(int, t[1:1 + int(t[0])]):
        ok = x >= 2
        i = 2
        while ok and i * i <= x:
            if x % i == 0:
                ok = False
            i += 1
        out.append('YES' if ok else 'NO')
    return '\n'.join(out)


def gen_prime_check():
    r = rng('primecheck')
    big = [prime_below(10**12 - 12 * k) for k in range(5)] + [prime_above(10**11 + 777 * k) for k in range(5)]
    p1, p2 = prime_below(10**6), prime_below(prime_below(10**6) - 1)
    squares = [prime_below(10**6 - 5000 * k) ** 2 for k in range(10)]
    semis = [prime_below(r.randint(5 * 10**5, 10**6)) * prime_below(r.randint(5 * 10**5, 10**6)) for _ in range(10)]
    semis = [x for x in semis if x <= 10**12]
    while len(semis) < 10:
        semis.append(p1 * p2)
    mixed = [r.randint(10**11, 10**12) for _ in range(10)]
    return [
        '5\n1\n2\n3\n4\n5',
        '6\n9\n25\n49\n561\n1105\n6601',
        '4\n999999937\n1000000007\n1000000009\n999999999',
        f'10\n{chr(10).join(str(r.randint(1, 1000)) for _ in range(10))}',
        f'10\n{chr(10).join(map(str, big))}',
        f'10\n{chr(10).join(map(str, squares))}',
        f'10\n{chr(10).join(map(str, semis[:5] + mixed[:5]))}',
    ]


P(T, 'EASY', 'Kiểm tra số nguyên tố',
  'Cho t số nguyên. Với mỗi số, cho biết nó có phải là số nguyên tố hay không. Số nguyên tố là số lớn hơn 1 chỉ có đúng hai ước dương là 1 và chính nó.\n\nĐầu vào: dòng 1 là t; t dòng tiếp theo, mỗi dòng một số nguyên x.\nĐầu ra: với mỗi số in YES nếu x là số nguyên tố, ngược lại in NO (mỗi kết quả một dòng).',
  '1 <= t <= 10; 1 <= x <= 10^12. Duyệt mọi ước từ 2 đến x - 1 sẽ quá chậm.',
  prime_check, [('5\n1\n2\n9\n17\n21', 'NO\nYES\nNO\nYES\nNO'), ('3\n97\n100\n7919', 'YES\nNO\nYES')], gen_prime_check(), brute=prime_check_brute)


def digit_info(s):
    t = tokens(s)
    out = []
    for tok in t[1:1 + int(t[0])]:
        neg = tok.startswith('-')
        d = tok.lstrip('-')
        total = sum(int(c) for c in d)
        rev = int(d[::-1])
        pal = 'YES' if d == d[::-1] else 'NO'
        out.append(f'{total} {-rev if neg else rev} {pal}')
    return '\n'.join(out)


def digit_info_brute(s):
    t = tokens(s)
    out = []
    for x in map(int, t[1:1 + int(t[0])]):
        a = abs(x)
        total, rev, orig = 0, 0, a
        while a:
            a, dg = divmod(a, 10)
            total += dg
            rev = rev * 10 + dg
        pal = 'YES' if rev == orig else 'NO'
        out.append(f'{total} {-rev if x < 0 else rev} {pal}')
    return '\n'.join(out)


def gen_digit_info():
    r = rng('digitinfo')
    edge = [0, 5, -7, 10, 1200, -305, 121, -1221, 10**18, -10**18, 999999999999999999, -999999999999999999, 100000000000000001, 123456789012345678]
    rand = []
    for _ in range(1000):
        digits = r.randint(1, 18)
        v = r.randint(10 ** (digits - 1), 10**digits - 1)
        rand.append(v if r.random() < 0.6 else -v)
    pals = []
    for _ in range(60):
        h = str(r.randint(1, 10**8))
        pals.append(int(h + h[::-1][r.randint(0, 1):]))
    return [
        f'1\n0',
        f'{len(edge)}\n{chr(10).join(map(str, edge))}',
        '3\n-10\n-100\n7',
        f'{len(pals)}\n{chr(10).join(map(str, pals))}',
        f'30\n{chr(10).join(map(str, rand[:30]))}',
        f'300\n{chr(10).join(map(str, rand[:300]))}',
        f'1000\n{chr(10).join(map(str, rand))}',
    ]


P(T, 'EASY', 'Tổng chữ số, số đảo ngược và số đối xứng',
  'Cho t số nguyên. Với mỗi số n, hãy tính: (1) tổng các chữ số của |n|; (2) số đảo ngược của n, tức là viết các chữ số của |n| theo thứ tự ngược lại rồi bỏ các chữ số 0 đứng đầu, giữ nguyên dấu của n (ví dụ 1200 đảo thành 21, -305 đảo thành -503); (3) n có phải số đối xứng không, tức là dãy chữ số của |n| đọc xuôi và ngược giống nhau (YES hoặc NO).\n\nĐầu vào: dòng 1 là t; t dòng tiếp theo, mỗi dòng một số nguyên n.\nĐầu ra: với mỗi n in một dòng gồm ba giá trị cách nhau một dấu cách: tổng chữ số, số đảo ngược, YES/NO.',
  '1 <= t <= 1000; |n| <= 10^18.',
  digit_info, [('3\n1200\n-305\n121', '3 21 NO\n8 -503 NO\n4 121 YES'), ('2\n0\n999', '0 0 YES\n27 999 YES')], gen_digit_info(), brute=digit_info_brute)


def divisors_info(s):
    t = tokens(s)
    out = []
    for n in map(int, t[1:1 + int(t[0])]):
        cnt = total = 0
        i = 1
        while i * i <= n:
            if n % i == 0:
                j = n // i
                cnt += 1 if i == j else 2
                total += i if i == j else i + j
            i += 1
        out.append(f'{cnt} {total}')
    return '\n'.join(out)


def factorize(n):
    f = {}
    d = 2
    while d * d <= n:
        while n % d == 0:
            f[d] = f.get(d, 0) + 1
            n //= d
        d += 1 if d == 2 else 2
    if n > 1:
        f[n] = f.get(n, 0) + 1
    return f


def divisors_info_brute(s):
    t = tokens(s)
    out = []
    for n in map(int, t[1:1 + int(t[0])]):
        if n <= 3000:
            ds = [d for d in range(1, n + 1) if n % d == 0]
            out.append(f'{len(ds)} {sum(ds)}')
        else:
            cnt, total = 1, 1
            for p, e in factorize(n).items():
                cnt *= e + 1
                total *= (p ** (e + 1) - 1) // (p - 1)
            out.append(f'{cnt} {total}')
    return '\n'.join(out)


def gen_divisors_info():
    r = rng('divinfo')
    big_p = prime_below(10**10)
    return [
        '4\n1\n2\n3\n4',
        '6\n6\n12\n28\n36\n100\n496',
        f'3\n{big_p}\n{99999 ** 2}\n6983776800',
        f'20\n{chr(10).join(str(r.randint(1, 3000)) for _ in range(20))}',
        f'20\n{chr(10).join(str(r.randint(10**5, 10**7)) for _ in range(20))}',
        f'20\n{chr(10).join(str(r.randint(10**9, 10**10)) for _ in range(20))}',
        f'20\n{chr(10).join(map(str, [big_p, 10**10, 9999999999, 9999999967, 6983776800, 9699690000, 8648640000, 99999 ** 2, 99989 * 99991, 2**33, 3**20, 5**14, 7**11, 10**10 - 1, 10**10 - 3, 9876543210, 9000000000, 9999999991, 8589934592, 7**11 + 2]))}',
    ]


P(T, 'EASY', 'Số ước và tổng các ước',
  'Cho t số nguyên dương. Với mỗi số n, hãy đếm số ước dương của n và tính tổng các ước dương đó (bao gồm 1 và chính n). Ví dụ n = 12 có các ước 1, 2, 3, 4, 6, 12: có 6 ước và tổng bằng 28.\n\nĐầu vào: dòng 1 là t; t dòng tiếp theo, mỗi dòng một số nguyên n.\nĐầu ra: với mỗi n in một dòng gồm hai số cách nhau một dấu cách: số lượng ước, tổng các ước.',
  '1 <= t <= 20; 1 <= n <= 10^10. Duyệt mọi số từ 1 đến n sẽ quá chậm; chỉ cần duyệt đến căn bậc hai của n.',
  divisors_info, [('3\n12\n1\n97', '6 28\n1 1\n2 98'), ('2\n36\n100', '9 91\n9 217')], gen_divisors_info(), brute=divisors_info_brute)


# ================================================================ MEDIUM
SIEVE_LIMIT = 10**6


@lru_cache(maxsize=None)
def prime_prefix():
    sieve = bytearray([1]) * (SIEVE_LIMIT + 1)
    sieve[0] = sieve[1] = 0
    for i in range(2, int(SIEVE_LIMIT**0.5) + 1):
        if sieve[i]:
            sieve[i * i::i] = bytearray(len(range(i * i, SIEVE_LIMIT + 1, i)))
    pre = [0] * (SIEVE_LIMIT + 1)
    for i in range(1, SIEVE_LIMIT + 1):
        pre[i] = pre[i - 1] + sieve[i]
    return pre


def count_primes_range(s):
    t = tokens(s)
    q = int(t[0])
    pre = prime_prefix()
    return '\n'.join(str(pre[int(t[2 + 2 * i])] - pre[int(t[1 + 2 * i]) - 1]) for i in range(q))


@lru_cache(maxsize=None)
def slow_prime_prefix():
    small = [p for p in range(2, 1001) if all(p % d for d in range(2, int(p**0.5) + 1))]
    pre = [0] * (SIEVE_LIMIT + 1)
    for n in range(2, SIEVE_LIMIT + 1):
        ok = True
        for p in small:
            if p * p > n:
                break
            if n % p == 0:
                ok = False
                break
        pre[n] = pre[n - 1] + (1 if ok else 0)
    return pre


def count_primes_range_brute(s):
    t = tokens(s)
    q = int(t[0])
    pre = slow_prime_prefix()
    return '\n'.join(str(pre[int(t[2 + 2 * i])] - pre[int(t[1 + 2 * i]) - 1]) for i in range(q))


def gen_count_primes():
    r = rng('countprimes')
    tests = ['1\n1 1', '3\n1 2\n2 2\n1 1000000', '4\n999983 999983\n999984 1000000\n1 1\n2 3']

    def queries(q, wide):
        lines = []
        for _ in range(q):
            if wide:
                a, b = sorted((r.randint(1, SIEVE_LIMIT), r.randint(1, SIEVE_LIMIT)))
            else:
                a = r.randint(1, SIEVE_LIMIT)
                b = min(SIEVE_LIMIT, a + r.randint(0, 200))
            lines.append(f'{a} {b}')
        return f'{q}\n' + '\n'.join(lines)

    tests += [queries(50, False), queries(500, True), queries(1500, False), queries(3000, True)]
    return tests


P(T, 'MEDIUM', 'Đếm số nguyên tố trong đoạn',
  'Có q truy vấn, mỗi truy vấn cho hai số l và r. Hãy đếm xem trong đoạn [l, r] có bao nhiêu số nguyên tố.\n\nĐầu vào: dòng 1 là q; q dòng tiếp theo, mỗi dòng hai số nguyên l và r.\nĐầu ra: với mỗi truy vấn in một dòng là số lượng số nguyên tố trong [l, r].',
  '1 <= q <= 3000; 1 <= l <= r <= 10^6. Cần xử lý trước (sàng Eratosthenes + mảng cộng dồn) để mỗi truy vấn trả lời nhanh.',
  count_primes_range, [('3\n1 10\n10 20\n14 16', '4\n4\n0'), ('2\n2 2\n1 1', '1\n0')], gen_count_primes(), brute=count_primes_range_brute)


def pow_mod(s):
    t = tokens(s)
    out = []
    for i in range(int(t[0])):
        a, b, m = int(t[1 + 3 * i]), int(t[2 + 3 * i]), int(t[3 + 3 * i])
        res, base = 1 % m, a % m
        while b:
            if b & 1:
                res = res * base % m
            base = base * base % m
            b >>= 1
        out.append(str(res))
    return '\n'.join(out)


def pow_mod_brute(s):
    t = tokens(s)
    out = []
    for i in range(int(t[0])):
        a, b, m = int(t[1 + 3 * i]), int(t[2 + 3 * i]), int(t[3 + 3 * i])
        if b <= 3000:
            res = 1 % m
            for _ in range(b):
                res = res * a % m
        else:
            res = pow(a, b, m)
        out.append(str(res))
    return '\n'.join(out)


def gen_pow_mod():
    r = rng('powmod')

    def rows(q, amax, bmax, mmax):
        return f'{q}\n' + '\n'.join(f'{r.randint(0, amax)} {r.randint(0, bmax)} {r.randint(1, mmax)}' for _ in range(q))

    edge = ['0 0 1', '0 0 5', '0 7 13', f'1 {10**18} 97', f'{10**18} {10**18} {10**9}', f'{10**18} 1 {10**9}',
            '2 62 1000000000', '2 1000000000000000000 1000000007', f'{10**9 - 1} {10**18} {10**9}', '5 3 1', '123456789 987654321 999999937', '10 18 1000000007']
    return [
        f'{len(edge)}\n' + '\n'.join(edge),
        rows(20, 20, 30, 100),
        rows(200, 10**6, 3000, 10**4),
        rows(300, 10**9, 10**9, 10**9),
        rows(600, 10**18, 10**18, 10**9),
        '1\n2 1000000000000000000 1000000000',
        '300\n' + '\n'.join(f'{10**18 - r.randint(0, 99)} {10**18 - r.randint(0, 99)} {10**9 - r.randint(0, 99)}' for _ in range(300)),
    ]


P(T, 'MEDIUM', 'Lũy thừa nhanh theo modulo',
  'Có t truy vấn, mỗi truy vấn cho ba số a, b, m. Hãy tính a^b mod m (phần dư của a mũ b khi chia cho m). Quy ước a^0 = 1 (rồi lấy phần dư theo m, nên khi m = 1 kết quả luôn là 0).\n\nĐầu vào: dòng 1 là t; t dòng tiếp theo, mỗi dòng ba số nguyên a, b, m.\nĐầu ra: với mỗi truy vấn in một dòng là giá trị a^b mod m.',
  '1 <= t <= 600; 0 <= a, b <= 10^18; 1 <= m <= 10^9. Lặp b lần phép nhân sẽ quá chậm, cần luỹ thừa nhị phân (O(log b)).',
  pow_mod, [('3\n2 10 1000\n3 0 7\n5 3 1', '24\n1\n0'), ('2\n10 18 1000000007\n7 100 13', '49\n9')], gen_pow_mod(), brute=pow_mod_brute)


def factor_line(n):
    if n == 1:
        return '1'
    parts = []
    d = 2
    while d * d <= n:
        if n % d == 0:
            e = 0
            while n % d == 0:
                n //= d
                e += 1
            parts.append(f'{d}^{e}')
        d += 1 if d == 2 else 2
    if n > 1:
        parts.append(f'{n}^1')
    return ' * '.join(parts)


def factorize_text(s):
    t = tokens(s)
    return '\n'.join(factor_line(int(x)) for x in t[1:1 + int(t[0])])


def factorize_text_brute(s):
    t = tokens(s)
    out = []
    for x in map(int, t[1:1 + int(t[0])]):
        f = factorize(x)  # cách viết khác: duyệt d = 2 rồi các số lẻ
        out.append(' * '.join(f'{p}^{e}' for p, e in sorted(f.items())) if f else '1')
        assert math.prod(p**e for p, e in f.items()) == x
    return '\n'.join(out)


def gen_factorize():
    r = rng('factorize')
    p1 = prime_below(10**6)
    p2 = prime_below(p1 - 1)
    return [
        '3\n1\n2\n3',
        '5\n4\n12\n360\n1024\n9973',
        f'5\n{prime_below(10**12)}\n{p1 ** 2}\n{10**12}\n{2**39}\n963761198400',
        f'5\n{p1 * p2}\n{p2 * p2}\n{p1 * 2}\n{p2 * 3 * 3}\n{p1 * p2 - 1}',
        f'5\n{chr(10).join(str(r.randint(1, 10**6)) for _ in range(5))}',
        f'5\n{chr(10).join(str(r.randint(10**9, 10**12)) for _ in range(5))}',
        f'5\n{chr(10).join(str(prime_below(r.randint(10**11, 10**12))) for _ in range(5))}',
    ]


P(T, 'MEDIUM', 'Phân tích thừa số nguyên tố',
  'Cho t số nguyên dương. Hãy phân tích mỗi số thành tích các luỹ thừa của số nguyên tố, sắp xếp theo thứ tự thừa số nguyên tố tăng dần. Mỗi thừa số viết dạng p^k (kể cả khi k = 1), các thừa số cách nhau bởi " * ". Riêng số 1 in ra 1.\n\nĐầu vào: dòng 1 là t; t dòng tiếp theo, mỗi dòng một số nguyên n.\nĐầu ra: với mỗi n in một dòng là phân tích tương ứng, ví dụ 12 -> 2^2 * 3^1.',
  '1 <= t <= 5; 1 <= n <= 10^12. Chỉ cần thử chia đến căn bậc hai của n.',
  factorize_text, [('3\n12\n1\n97', '2^2 * 3^1\n1\n97^1'), ('2\n360\n1000000007', '2^3 * 3^2 * 5^1\n1000000007^1')], gen_factorize(), brute=factorize_text_brute)


def binom_mod(s):
    t = tokens(s)
    q = int(t[0])
    qs = [(int(t[1 + 2 * i]), int(t[2 + 2 * i])) for i in range(q)]
    top = max(n for n, _ in qs)
    fact = [1] * (top + 1)
    for i in range(1, top + 1):
        fact[i] = fact[i - 1] * i % MOD
    inv = [1] * (top + 1)
    inv[top] = pow(fact[top], MOD - 2, MOD)
    for i in range(top, 0, -1):
        inv[i - 1] = inv[i] * i % MOD
    return '\n'.join(str(fact[n] * inv[k] % MOD * inv[n - k] % MOD) for n, k in qs)


@lru_cache(maxsize=None)
def fact_prefix(top):
    f = [1] * (top + 1)
    for i in range(1, top + 1):
        f[i] = f[i - 1] * i % MOD
    return f


def binom_mod_brute(s):
    t = tokens(s)
    q = int(t[0])
    out = []
    for i in range(q):
        n, k = int(t[1 + 2 * i]), int(t[2 + 2 * i])
        k = min(k, n - k)
        if n <= 2000:
            out.append(str(math.comb(n, k) % MOD))
        elif k <= 3000:
            num = den = 1
            for j in range(k):
                num = num * (n - j) % MOD
                den = den * (j + 1) % MOD
            out.append(str(num * pow(den, MOD - 2, MOD) % MOD))
        else:
            f = fact_prefix(10**6)
            out.append(str(f[n] * pow(f[k], MOD - 2, MOD) % MOD * pow(f[n - k], MOD - 2, MOD) % MOD))
    return '\n'.join(out)


def gen_binom():
    r = rng('binom')

    def rows(q, nmax, fixed=()):
        lines = [f'{n} {k}' for n, k in fixed]
        while len(lines) < q:
            n = r.randint(0, nmax)
            lines.append(f'{n} {r.randint(0, n)}')
        return f'{len(lines)}\n' + '\n'.join(lines)

    allsmall = [(n, k) for n in range(0, 21) for k in range(0, n + 1)]
    return [
        '3\n0 0\n1 0\n1 1',
        f'{len(allsmall)}\n' + '\n'.join(f'{n} {k}' for n, k in allsmall),
        rows(200, 1000),
        rows(500, 10**5),
        rows(1500, 10**6, [(10**6, 0), (10**6, 10**6), (10**6, 500000), (10**6, 1), (10**6, 999999), (999999, 499999), (999983, 12345)]),
        rows(600, 10**6),
        rows(500, 10**6, [(10**6, k) for k in range(250000, 250050)]),
    ]


P(T, 'MEDIUM', 'Tổ hợp chập k theo modulo',
  'Có q truy vấn, mỗi truy vấn cho hai số n và k. Hãy tính số cách chọn k phần tử từ n phần tử khác nhau (tổ hợp chập k của n, ký hiệu C(n, k)), lấy phần dư khi chia cho 1000000007 (là số nguyên tố).\n\nĐầu vào: dòng 1 là q; q dòng tiếp theo, mỗi dòng hai số nguyên n và k.\nĐầu ra: với mỗi truy vấn in một dòng là C(n, k) mod 1000000007.',
  '1 <= q <= 1500; 0 <= k <= n <= 10^6. Cần tính trước giai thừa và nghịch đảo giai thừa theo modulo nguyên tố.',
  binom_mod, [('3\n5 2\n10 0\n10 10', '10\n1\n1'), ('2\n100 50\n6 3', '538992043\n20')], gen_binom(), brute=binom_mod_brute)


# ================================================================ HARD
def fib_mod(s):
    t = tokens(s)
    out = []
    for i in range(int(t[0])):
        n, m = int(t[1 + 2 * i]), int(t[2 + 2 * i])

        def mul(A, B):
            return [[sum(A[x][z] * B[z][y] for z in range(3)) % m for y in range(3)] for x in range(3)]

        # trạng thái (F(k+1), F(k), S(k)) với S(k) = F(1)+...+F(k)
        M = [[1, 1, 0], [1, 0, 0], [1, 0, 1]]
        R = [[1 % m if x == y else 0 for y in range(3)] for x in range(3)]
        e = n
        while e:
            if e & 1:
                R = mul(R, M)
            M = mul(M, M)
            e >>= 1
        v = [1 % m, 0, 0]
        f = sum(R[1][z] * v[z] for z in range(3)) % m
        sm = sum(R[2][z] * v[z] for z in range(3)) % m
        out.append(f'{f} {sm}')
    return '\n'.join(out)


def fib_pair(n, m):
    """Nhân đôi nhanh: trả (F(n), F(n+1)) mod m."""
    if n == 0:
        return 0, 1 % m
    a, b = fib_pair(n // 2, m)
    c = a * ((2 * b - a) % m) % m
    d = (a * a + b * b) % m
    return (d, (c + d) % m) if n % 2 else (c, d)


def fib_mod_brute(s):
    t = tokens(s)
    out = []
    for i in range(int(t[0])):
        n, m = int(t[1 + 2 * i]), int(t[2 + 2 * i])
        if n <= 2000:
            a, b, total = 0, 1 % m, 0
            for _ in range(n):
                a, b = b, (a + b) % m
                total = (total + a) % m
            out.append(f'{a % m} {total}')
        else:
            f_n, f_n1 = fib_pair(n, m)
            f_n2 = (f_n + f_n1) % m
            out.append(f'{f_n} {(f_n2 - 1) % m}')
    return '\n'.join(out)


def gen_fib():
    r = rng('fib')
    edge = [(n, m) for n in range(0, 12) for m in (1, 2, 10)]
    big = [(10**18, 10**9), (10**18, 1), (10**18 - 1, 999999937), (1500000000, 10**9), (3000000000, 10**9), (2 * 10**17, 2), (10**18, 7), (999999999999999999, 1000000000), (12345678901234567, 123456789), (10**9 + 6, 999999999)]
    rnd = [(r.randint(0, 10**18), r.randint(1, 10**9)) for _ in range(100)]
    small = [(r.randint(0, 2000), r.randint(1, 10**9)) for _ in range(100)]

    def fmt(pairs):
        return f'{len(pairs)}\n' + '\n'.join(f'{n} {m}' for n, m in pairs)

    return [fmt(edge[:20]), fmt(edge), fmt(small), fmt(big), fmt(rnd[:50]), fmt([(10**18 - i, 10**9 - 7 * i) for i in range(100)]), fmt(rnd)]


P(T, 'HARD', 'Fibonacci cực lớn bằng nhân ma trận',
  'Dãy Fibonacci được định nghĩa F(0) = 0, F(1) = 1, F(k) = F(k-1) + F(k-2) với k >= 2. Với mỗi truy vấn (n, m), hãy tính F(n) mod m và S(n) mod m, trong đó S(n) = F(1) + F(2) + ... + F(n) (S(0) = 0).\n\nĐầu vào: dòng 1 là q; q dòng tiếp theo, mỗi dòng hai số nguyên n và m.\nĐầu ra: với mỗi truy vấn in một dòng gồm hai số cách nhau một dấu cách: F(n) mod m và S(n) mod m.',
  '1 <= q <= 100; 0 <= n <= 10^18; 1 <= m <= 10^9. Duyệt từng số hạng là không khả thi khi n rất lớn.',
  fib_mod, [('3\n10 1000\n0 5\n7 1', '55 143\n0 0\n0 0'), ('2\n1 100\n50 1000000007', '1 1\n586268941 951279874')], gen_fib(), brute=fib_mod_brute)


def crt(s):
    t = tokens(s)
    n = int(t[0])
    x, L = 0, 1
    for i in range(n):
        r, m = int(t[1 + 2 * i]), int(t[2 + 2 * i])
        g = math.gcd(L, m)
        diff = r - x
        if diff % g:
            return '-1'
        m2 = m // g
        # giải (L/g) * k ≡ diff/g (mod m/g) bằng nghịch đảo modular
        a = (L // g) % m2
        inv = ext_inverse(a, m2)
        k = (diff // g) % m2 * inv % m2 if m2 > 1 else 0
        x += L * k
        L *= m2
        x %= L
    return str(x)


def ext_inverse(a, m):
    if m == 1:
        return 0
    old_r, r, old_s, s = a, m, 1, 0
    while r:
        q = old_r // r
        old_r, r = r, old_r - q * r
        old_s, s = s, old_s - q * s
    assert old_r == 1
    return old_s % m


def crt_brute(s):
    t = tokens(s)
    n = int(t[0])
    eqs = [(int(t[1 + 2 * i]), int(t[2 + 2 * i])) for i in range(n)]
    L = 1
    for _, m in eqs:
        L = math.lcm(L, m)
    if L <= 300000:
        for x in range(L):
            if all(x % m == r for r, m in eqs):
                return str(x)
        return '-1'
    x, step = 0, 1  # cách khác: dùng pow(a, -1, m) của Python
    for r, m in eqs:
        g = math.gcd(step, m)
        if (r - x) % g:
            return '-1'
        m2 = m // g
        k = ((r - x) // g * pow(step // g, -1, m2)) % m2 if m2 > 1 else 0
        x = (x + step * k) % (step * m2)
        step *= m2
    return str(x)


def gen_crt():
    r = rng('crt')
    M = 1396755360  # số có nhiều ước, <= 2*10^9
    divs = [d for d in range(1, 100000) if M % d == 0]
    divs += [M // d for d in divs]
    divs = sorted(set(divs))

    def system(n, bound, perturb=False):
        ds = [r.choice(divs) for _ in range(n)]
        X = r.randint(0, bound - 1)
        eqs = [(X % d, d) for d in ds]
        if perturb:
            k = r.randrange(n)
            eqs[k] = ((eqs[k][0] + r.randint(1, 5)) % eqs[k][1], eqs[k][1])
        return f'{n}\n' + '\n'.join(f'{a} {b}' for a, b in eqs)

    coprime = [(1, 3), (2, 5), (3, 7)]
    big_coprime = [(123456 % 1000003, 1000003), (r.randint(0, 1998), 1999)]
    return [
        '2\n0 1\n3 5',
        f'{len(coprime)}\n' + '\n'.join(f'{a} {b}' for a, b in coprime),
        f'2\n{big_coprime[0][0]} {big_coprime[0][1]}\n{big_coprime[1][0]} {big_coprime[1][1]}',
        system(6, M),
        system(20, M),
        system(20, M, perturb=True),
        f'2\n{M - 1} {M}\n{M // 2 - 1} {M // 2}',
    ]


P(T, 'HARD', 'Hệ phương trình đồng dư',
  'Cho hệ gồm n phương trình đồng dư: x ≡ r_i (mod m_i) với i = 1..n. Các modulo m_i không nhất thiết nguyên tố cùng nhau. Hãy tìm số nguyên x nhỏ nhất, x >= 0, thỏa mãn mọi phương trình. Nếu hệ vô nghiệm in -1.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo, mỗi dòng hai số nguyên r_i và m_i.\nĐầu ra: một số nguyên: nghiệm x nhỏ nhất hoặc -1.',
  '1 <= n <= 20; 1 <= m_i; 0 <= r_i < m_i; BCNN của tất cả các m_i không vượt quá 2*10^9. Gợi ý: gộp dần từng phương trình bằng ước chung lớn nhất và nghịch đảo modular (Euclid mở rộng).',
  crt, [('2\n2 3\n3 5', '8'), ('2\n1 4\n2 6', '-1'), ('3\n2 4\n4 6\n10 14', '10')], gen_crt(), brute=crt_brute)


COPRIME_MAX = 10**5


@lru_cache(maxsize=None)
def pair_tables():
    n = COPRIME_MAX
    phi = list(range(n + 1))
    for i in range(2, n + 1):
        if phi[i] == i:
            for j in range(i, n + 1, i):
                phi[j] -= phi[j] // i
    pil = [0] * (n + 1)  # Pillai: pil[k] = sum_{i=1..k} gcd(i, k) = sum_{d | k} d * phi(k / d)
    for d in range(1, n + 1):
        for k in range(d, n + 1, d):
            pil[k] += d * phi[k // d]
    cop = [0] * (n + 1)
    gsum = [0] * (n + 1)
    for k in range(2, n + 1):
        cop[k] = cop[k - 1] + phi[k]
        gsum[k] = gsum[k - 1] + pil[k] - k
    return cop, gsum


def pairs_gcd(s):
    t = tokens(s)
    cop, gsum = pair_tables()
    return '\n'.join(f'{cop[n]} {gsum[n]}' for n in map(int, t[1:1 + int(t[0])]))


@lru_cache(maxsize=None)
def alt_tables():
    """Cách tính độc lập: phân tích bằng sàng ước nguyên tố nhỏ nhất, phi và hàm Pillai theo công thức nhân tính."""
    n = COPRIME_MAX
    spf = list(range(n + 1))
    for i in range(2, int(n**0.5) + 1):
        if spf[i] == i:
            for j in range(i * i, n + 1, i):
                if spf[j] == j:
                    spf[j] = i
    cop = [0] * (n + 1)
    gsum = [0] * (n + 1)
    for k in range(2, n + 1):
        ph, pil, x = 1, 1, k
        while x > 1:
            p, e = spf[x], 0
            while x % p == 0:
                x //= p
                e += 1
            ph *= p ** (e - 1) * (p - 1)
            pil *= (e + 1) * p**e - e * p ** (e - 1)
        cop[k] = cop[k - 1] + ph
        gsum[k] = gsum[k - 1] + pil - k
    return cop, gsum


def pairs_gcd_brute(s):
    t = tokens(s)
    cop, gsum = alt_tables()
    out = []
    for n in map(int, t[1:1 + int(t[0])]):
        if n <= 150:
            c = g = 0
            for i in range(1, n + 1):
                for j in range(i + 1, n + 1):
                    d = math.gcd(i, j)
                    g += d
                    c += d == 1
            out.append(f'{c} {g}')
        else:
            out.append(f'{cop[n]} {gsum[n]}')
    return '\n'.join(out)


def gen_pairs():
    r = rng('pairs')
    return [
        '1\n1',
        '4\n1\n2\n3\n4',
        '10\n' + '\n'.join(map(str, range(1, 11))),
        f'200\n{chr(10).join(str(r.randint(1, 150)) for _ in range(200))}',
        f'1000\n{chr(10).join(str(r.randint(1, 10**5)) for _ in range(1000))}',
        '3\n100000\n99999\n65536',
        f'1000\n{chr(10).join(str(r.randint(90000, 10**5)) for _ in range(1000))}',
    ]


P(T, 'HARD', 'Đếm cặp nguyên tố cùng nhau và tổng ƯCLN',
  'Có q truy vấn, mỗi truy vấn cho một số n. Xét tất cả các cặp (i, j) với 1 <= i < j <= n. Hãy đếm số cặp có ƯCLN(i, j) = 1 và tính tổng ƯCLN(i, j) của mọi cặp. Ví dụ n = 4 có 6 cặp, trong đó 5 cặp nguyên tố cùng nhau; ƯCLN của các cặp lần lượt là 1, 1, 1, 1, 2, 1 nên tổng bằng 7.\n\nĐầu vào: dòng 1 là q; q dòng tiếp theo, mỗi dòng một số nguyên n.\nĐầu ra: với mỗi truy vấn in một dòng gồm hai số cách nhau một dấu cách: số cặp nguyên tố cùng nhau, tổng ƯCLN của mọi cặp (0 0 nếu n = 1).',
  '1 <= q <= 1000; 1 <= n <= 10^5. Duyệt mọi cặp là O(n^2) cho mỗi truy vấn nên quá chậm; hãy dùng hàm phi Euler và xử lý trước một lần.',
  pairs_gcd, [('3\n1\n4\n10', '0 0\n5 7\n31 67'), ('2\n2\n3', '1 1\n3 3')], gen_pairs(), brute=pairs_gcd_brute)


def not_divisible(s):
    t = tokens(s)
    n, k = int(t[0]), int(t[1])
    a = list(map(int, t[2:2 + k]))
    total = 0

    def dfs(start, l, sign):
        nonlocal total
        for j in range(start, k):
            g = math.gcd(l, a[j])
            step = l // g
            if step > n // a[j]:  # BCNN mới vượt quá n: mọi tập chứa nó đều đóng góp 0
                continue
            nl = step * a[j]
            total += -sign * (n // nl)
            dfs(j + 1, nl, -sign)

    total = n
    dfs(0, 1, 1)
    return str(total)


def not_divisible_brute(s):
    t = tokens(s)
    n, k = int(t[0]), int(t[1])
    a = list(map(int, t[2:2 + k]))
    if n <= 300000:
        return str(sum(1 for x in range(1, n + 1) if all(x % v for v in a)))
    coef = {1: 1}  # BCNN -> hệ số (+1 / -1 cộng dồn)
    for v in a:
        new = dict(coef)
        for l, c in coef.items():
            nl = l // math.gcd(l, v) * v
            if nl <= n:
                new[nl] = new.get(nl, 0) - c
        coef = new
    return str(sum(c * (n // l) for l, c in coef.items()))


def gen_not_divisible():
    r = rng('notdiv')
    primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]
    divs720720 = [d for d in range(2, 720721) if 720720 % d == 0]

    def fmt(n, a):
        return f'{n} {len(a)}\n{ints(a)}'

    return [
        fmt(1, [1]),
        fmt(10**18, primes),
        fmt(10**18, r.sample(divs720720, 18)),
        fmt(10**18, [10**18, 10**9, 999999937, 999999929, 10**17, 3 * 10**17, 2, 4 * 10**9 + 1]),
        fmt(10**5, [r.randint(2, 40) for _ in range(10)]),
        fmt(10**18, [r.randint(2, 60) for _ in range(18)]),
        fmt(123456789012345678, [r.randint(2, 10**6) for _ in range(18)]),
    ]


P(T, 'HARD', 'Đếm số không chia hết cho tập số cho trước',
  'Cho số nguyên n và k số nguyên dương a_1, ..., a_k. Hãy đếm có bao nhiêu số nguyên x trong đoạn [1, n] mà x không chia hết cho bất kỳ a_i nào. Các giá trị a_i có thể trùng nhau.\n\nĐầu vào: dòng 1 gồm hai số n và k; dòng 2 gồm k số a_1..a_k.\nĐầu ra: một số nguyên là số lượng x thỏa mãn.',
  '1 <= n <= 10^18; 1 <= k <= 18; 1 <= a_i <= 10^18. Chú ý BCNN của nhiều số có thể vượt quá giới hạn 64 bit.',
  not_divisible, [('10 2\n2 3', '3'), ('100 3\n2 3 5', '26'), ('1000000000000000000 1\n1', '0')], gen_not_divisible(), brute=not_divisible_brute)
