from common import P, ints, rng

T = 'Ma trận và mô phỏng'
LIMIT = 60_000


def fmt(m):
    return '\n'.join(ints(row) for row in m)


def rand_matrix(r, rows_rng, lo, hi):
    return [[rows_rng.randint(lo, hi) for _ in range(r[1])] for _ in range(r[0])]


def read_matrix(lines, start, r):
    return [list(map(int, lines[start + i].split())) for i in range(r)]


def done(tests):
    for t in tests:
        assert len(t) <= LIMIT, len(t)
    return tests


# ---------------------------------------------------------------- EASY
def diag_diff(s):
    l = s.split('\n')
    n = int(l[0])
    m = read_matrix(l, 1, n)
    main = sum(m[i][i] for i in range(n))
    anti = sum(m[i][n - 1 - i] for i in range(n))
    return str(abs(main - anti))


def diag_diff_brute(s):
    l = s.split('\n')
    n = int(l[0])
    m = read_matrix(l, 1, n)
    main = anti = 0
    for i in range(n):
        for j in range(n):
            if i == j:
                main += m[i][j]
            if i + j == n - 1:
                anti += m[i][j]
    return str(abs(main - anti))


def gen_diag():
    r = rng('diag')
    tests = ['1\n5', '1\n-7', '2\n2 0\n7 1', '3\n4 4 4\n4 4 4\n4 4 4', '4\n-1 2 -3 4\n5 -6 7 -8\n-9 10 -11 12\n13 -14 15 -16']
    for n in (9, 100):
        tests.append(f'{n}\n' + fmt(rand_matrix((n, n), r, -999, 999)))
    return done(tests)


P(T, 'EASY', 'Hiệu tổng hai đường chéo',
  'Cho ma trận vuông n x n. Đường chéo chính gồm các ô (i, i), đường chéo phụ gồm các ô (i, n-1-i). Tính trị tuyệt đối của hiệu giữa tổng đường chéo chính và tổng đường chéo phụ.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng có n số nguyên.\nĐầu ra: một số nguyên không âm.',
  '1 <= n <= 100; |a_ij| <= 1000. Với n lẻ, ô chính giữa thuộc cả hai đường chéo.',
  diag_diff, [('3\n1 2 3\n4 5 6\n7 8 9', '0'), ('2\n2 0\n7 1', '4')], gen_diag(), brute=diag_diff_brute)


def transpose(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    return '\n'.join(ints(m[i][j] for i in range(r)) for j in range(c))


def gen_transpose():
    r = rng('transpose')
    tests = ['1 1\n8', '1 5\n3 -1 4 1 5', '4 1\n2\n-7\n0\n9', '3 3\n1 2 3\n4 5 6\n7 8 9']
    for dims in ((7, 4), (30, 50), (100, 100)):
        tests.append(f'{dims[0]} {dims[1]}\n' + fmt(rand_matrix(dims, r, -999, 999)))
    return done(tests)


P(T, 'EASY', 'Chuyển vị ma trận',
  'Ma trận chuyển vị của ma trận A kích thước r x c là ma trận B kích thước c x r với B[j][i] = A[i][j] (hàng của A trở thành cột của B). Hãy in ma trận chuyển vị.\n\nĐầu vào: dòng 1 là r và c; r dòng tiếp theo mỗi dòng có c số nguyên.\nĐầu ra: c dòng, mỗi dòng gồm r số nguyên cách nhau bởi một dấu cách.',
  '1 <= r, c <= 100; |a_ij| <= 1000.',
  transpose, [('2 3\n1 2 3\n4 5 6', '1 4\n2 5\n3 6'), ('1 2\n7 -1', '7\n-1')], gen_transpose(), brute=lambda s: '\n'.join(ints(col) for col in zip(*[list(map(int, x.split())) for x in s.split('\n')[1:]])))


def best_row_col(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    rows = [sum(row) for row in m]
    cols = [sum(m[i][j] for i in range(r)) for j in range(c)]
    bi = max(range(r), key=lambda i: (rows[i], -i))
    bj = max(range(c), key=lambda j: (cols[j], -j))
    return f'{bi + 1} {rows[bi]}\n{bj + 1} {cols[bj]}'


def best_row_col_brute(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    bi, bs = 0, None
    for i in range(r):
        t = 0
        for j in range(c):
            t += m[i][j]
        if bs is None or t > bs:
            bi, bs = i, t
    bj, bt = 0, None
    for j in range(c):
        t = 0
        for i in range(r):
            t += m[i][j]
        if bt is None or t > bt:
            bj, bt = j, t
    return f'{bi + 1} {bs}\n{bj + 1} {bt}'


def gen_best():
    r = rng('best')
    tests = ['1 1\n-4', '2 2\n3 3\n3 3', '1 4\n5 -2 9 9', '3 1\n-5\n-1\n-1', '3 4\n-1 -2 -3 -4\n-5 -6 -7 -8\n-9 -10 -11 -12']
    for dims, lo, hi in (((12, 9), -50, 50), ((100, 100), -999, 999)):
        tests.append(f'{dims[0]} {dims[1]}\n' + fmt(rand_matrix(dims, r, lo, hi)))
    return done(tests)


P(T, 'EASY', 'Hàng và cột có tổng lớn nhất',
  'Cho ma trận r x c. Tìm hàng có tổng các phần tử lớn nhất và cột có tổng các phần tử lớn nhất. Nếu có nhiều hàng (hoặc cột) cùng tổng lớn nhất thì chọn chỉ số nhỏ nhất. Chỉ số đánh từ 1.\n\nĐầu vào: dòng 1 là r và c; r dòng tiếp theo mỗi dòng có c số nguyên.\nĐầu ra: dòng 1 gồm chỉ số hàng và tổng của hàng đó; dòng 2 gồm chỉ số cột và tổng của cột đó.',
  '1 <= r, c <= 100; |a_ij| <= 1000.',
  best_row_col, [('2 3\n1 2 3\n4 -5 8', '2 7\n3 11'), ('2 2\n3 3\n3 3', '1 6\n1 6')], gen_best(), brute=best_row_col_brute)


def saddle(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    row_min = [min(row) for row in m]
    col_max = [max(m[i][j] for i in range(r)) for j in range(c)]
    return str(sum(1 for i in range(r) for j in range(c) if m[i][j] == row_min[i] == col_max[j]))


def saddle_brute(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    cnt = 0
    for i in range(r):
        for j in range(c):
            if all(m[i][k] >= m[i][j] for k in range(c)) and all(m[k][j] <= m[i][j] for k in range(r)):
                cnt += 1
    return str(cnt)


def gen_saddle():
    r = rng('saddle')
    tests = ['1 1\n0', '2 2\n5 5\n5 5', '3 3\n9 8 7\n6 5 4\n3 2 1', '3 4\n1 2 3 4\n1 2 3 4\n1 2 3 4', '2 3\n3 1 2\n2 4 1']
    for dims, lo, hi in (((10, 10), 0, 9), ((20, 15), 0, 3), ((100, 100), 0, 3)):
        tests.append(f'{dims[0]} {dims[1]}\n' + fmt(rand_matrix(dims, r, lo, hi)))
    return done(tests)


P(T, 'EASY', 'Đếm điểm yên ngựa',
  'Trong ma trận r x c, một ô được gọi là điểm yên ngựa nếu giá trị của nó nhỏ nhất trong hàng chứa nó (không có phần tử nào trong hàng nhỏ hơn) đồng thời lớn nhất trong cột chứa nó (không có phần tử nào trong cột lớn hơn). Các phần tử bằng nhau vẫn được tính. Đếm số điểm yên ngựa.\n\nĐầu vào: dòng 1 là r và c; r dòng tiếp theo mỗi dòng có c số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= r, c <= 100; |a_ij| <= 1000. Cần nhanh hơn O(r*c*(r+c)).',
  saddle, [('3 3\n1 2 3\n4 5 6\n7 8 9', '1'), ('2 2\n5 5\n5 5', '4')], gen_saddle(), brute=saddle_brute)


# ---------------------------------------------------------------- MEDIUM
def spiral(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    top, bottom, left, right = 0, r - 1, 0, c - 1
    out = []
    while top <= bottom and left <= right:
        out.extend(m[top][left:right + 1])
        top += 1
        out.extend(m[i][right] for i in range(top, bottom + 1))
        right -= 1
        if top <= bottom:
            out.extend(m[bottom][j] for j in range(right, left - 1, -1))
            bottom -= 1
        if left <= right:
            out.extend(m[i][left] for i in range(bottom, top - 1, -1))
            left += 1
    return ints(out)


def spiral_brute(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    seen = [[False] * c for _ in range(r)]
    i = j = d = 0
    dirs = [(0, 1), (1, 0), (0, -1), (-1, 0)]
    out = []
    for _ in range(r * c):
        out.append(m[i][j])
        seen[i][j] = True
        ni, nj = i + dirs[d][0], j + dirs[d][1]
        if not (0 <= ni < r and 0 <= nj < c) or seen[ni][nj]:
            d = (d + 1) % 4
            ni, nj = i + dirs[d][0], j + dirs[d][1]
        i, j = ni, nj
    return ints(out)


def gen_spiral():
    r = rng('spiral')
    tests = ['1 1\n5', '1 6\n1 2 3 4 5 6', '5 1\n1\n2\n3\n4\n5', '3 3\n1 2 3\n4 5 6\n7 8 9', '4 3\n1 2 3\n4 5 6\n7 8 9\n10 11 12', '3 5\n' + fmt([[5 * i + j + 1 for j in range(5)] for i in range(3)])]
    for dims in ((6, 9), (30, 150), (100, 100)):
        tests.append(f'{dims[0]} {dims[1]}\n' + fmt(rand_matrix(dims, r, -999, 999)))
    return done(tests[:3] + tests[4:])


P(T, 'MEDIUM', 'Duyệt ma trận theo hình xoắn ốc',
  'Cho ma trận r x c. Hãy liệt kê tất cả phần tử theo thứ tự xoắn ốc: bắt đầu từ ô trên cùng bên trái, đi sang phải hết hàng đầu, rồi đi xuống hết cột cuối, rồi đi sang trái hết hàng cuối, rồi đi lên, và cứ thế thu hẹp dần vào trong cho tới khi hết phần tử.\n\nĐầu vào: dòng 1 là r và c; r dòng tiếp theo mỗi dòng có c số nguyên.\nĐầu ra: một dòng gồm r*c số nguyên cách nhau bởi dấu cách theo thứ tự duyệt.',
  '1 <= r, c <= 100; |a_ij| <= 1000. Ma trận có thể chỉ có một hàng hoặc một cột.',
  spiral, [('3 3\n1 2 3\n4 5 6\n7 8 9', '1 2 3 6 9 8 7 4 5'), ('2 4\n1 2 3 4\n5 6 7 8', '1 2 3 4 8 7 6 5')], gen_spiral(), brute=spiral_brute)


def rotate(s):
    l = s.split('\n')
    r, c, k = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    k %= 4
    if k == 0:
        out = m
    elif k == 1:
        out = [[m[r - 1 - j][i] for j in range(r)] for i in range(c)]
    elif k == 2:
        out = [[m[r - 1 - i][c - 1 - j] for j in range(c)] for i in range(r)]
    else:
        out = [[m[j][c - 1 - i] for j in range(r)] for i in range(c)]
    return fmt(out)


def rotate_brute(s):
    l = s.split('\n')
    r, c, k = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    for _ in range(k % 4):
        m = [list(row) for row in zip(*m[::-1])]
    return fmt(m)


def gen_rotate():
    r = rng('rotate')
    tests = ['1 1 3\n9', '2 3 1\n1 2 3\n4 5 6', '2 2 2\n1 2\n3 4', '3 2 3\n1 2\n3 4\n5 6', '2 3 4\n1 2 3\n4 5 6']
    for dims, k in (((15, 8), 10 ** 9 + 7), ((100, 100), 10 ** 9 - 2), ((100, 100), 1_000_000_001)):
        tests.append(f'{dims[0]} {dims[1]} {k}\n' + fmt(rand_matrix(dims, r, -999, 999)))
    return done(tests[1:])


P(T, 'MEDIUM', 'Xoay ma trận theo chiều kim đồng hồ',
  'Cho ma trận r x c và số lần xoay k. Mỗi lần xoay là xoay ma trận 90 độ theo chiều kim đồng hồ (hàng cuối cùng trở thành cột đầu tiên, nên ma trận r x c thành c x r). Hãy in ma trận sau khi xoay k lần.\n\nĐầu vào: dòng 1 là r, c và k; r dòng tiếp theo mỗi dòng có c số nguyên.\nĐầu ra: ma trận kết quả, mỗi hàng một dòng, các số cách nhau bởi dấu cách.',
  '1 <= r, c <= 100; 0 <= k <= 10^9; |a_ij| <= 1000. Không được xoay từng lần một khi k lớn.',
  rotate, [('2 3 1\n1 2 3\n4 5 6', '4 1\n5 2\n6 3'), ('2 2 2\n1 2\n3 4', '4 3\n2 1')], gen_rotate(), brute=rotate_brute)


def sorted_search(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    q = int(l[1 + r])
    xs = list(map(int, l[2 + r].split()))
    out = []
    for x in xs:
        i, j, found = 0, c - 1, False
        while i < r and j >= 0:
            if m[i][j] == x:
                found = True
                break
            if m[i][j] > x:
                j -= 1
            else:
                i += 1
        out.append('YES' if found else 'NO')
    return '\n'.join(out)


def sorted_search_brute(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    values = {v for row in read_matrix(l, 1, r) for v in row}
    return '\n'.join('YES' if x in values else 'NO' for x in map(int, l[2 + r].split()))


def sorted_matrix(rg, r, c, step):
    m = [[0] * c for _ in range(r)]
    for i in range(r):
        for j in range(c):
            up = m[i - 1][j] if i else 0
            left = m[i][j - 1] if j else 0
            m[i][j] = max(up, left) + rg.randint(0, step)
    return m


def gen_sorted_search():
    r = rng('sortsearch')
    tests = ['1 1\n5\n3\n4 5 6', '1 4\n1 3 5 7\n4\n0 3 4 8', '3 1\n-2\n0\n9\n3\n0 -2 10', '3 3\n1 4 7\n2 5 8\n3 6 9\n9\n1 2 3 4 5 6 7 8 9']
    for dims, step, q in (((10, 12), 3, 40), ((50, 30), 2, 300), ((100, 100), 4, 1500)):
        m = sorted_matrix(r, dims[0], dims[1], step)
        flat = [v for row in m for v in row]
        xs = []
        for _ in range(q):
            t = r.random()
            if t < 0.4:
                xs.append(r.choice(flat))
            elif t < 0.8:
                xs.append(r.randint(-3, flat[-1] + 3))
            else:
                xs.append(r.choice([-5, flat[-1] + 1, flat[0] - 1]))
        tests.append(f'{dims[0]} {dims[1]}\n' + fmt(m) + f'\n{q}\n' + ints(xs))
    return done(tests)


P(T, 'MEDIUM', 'Tìm kiếm trong ma trận sắp xếp hai chiều',
  'Cho ma trận r x c trong đó mỗi hàng được sắp xếp không giảm từ trái sang phải và mỗi cột được sắp xếp không giảm từ trên xuống dưới (nhưng cuối hàng này có thể lớn hơn đầu hàng sau). Với mỗi truy vấn x, cho biết x có xuất hiện trong ma trận không.\n\nĐầu vào: dòng 1 là r và c; r dòng tiếp theo là ma trận; dòng tiếp theo là q; dòng cuối gồm q số nguyên x.\nĐầu ra: q dòng, mỗi dòng là YES nếu x có trong ma trận, ngược lại là NO.',
  '1 <= r, c <= 100; 1 <= q <= 1500; |a_ij|, |x| <= 10^6. Mỗi truy vấn nên giải trong O(r + c).',
  sorted_search, [('3 3\n1 4 7\n2 5 8\n3 6 9\n3\n5 10 0', 'YES\nNO\nNO'), ('2 2\n1 1\n1 2\n2\n1 2', 'YES\nYES')], gen_sorted_search(), brute=sorted_search_brute)


def life(s):
    l = s.split('\n')
    r, c, g = map(int, l[0].split())
    cur = [[1 if ch == '#' else 0 for ch in l[1 + i]] for i in range(r)]
    for _ in range(g):
        pad = [[0] * (c + 2) for _ in range(r + 2)]
        for i in range(r):
            pad[i + 1][1:c + 1] = cur[i]
        nxt = [[0] * c for _ in range(r)]
        for i in range(1, r + 1):
            up, mid, down = pad[i - 1], pad[i], pad[i + 1]
            for j in range(1, c + 1):
                n = up[j - 1] + up[j] + up[j + 1] + mid[j - 1] + mid[j + 1] + down[j - 1] + down[j] + down[j + 1]
                nxt[i - 1][j - 1] = 1 if n == 3 or (n == 2 and mid[j]) else 0
        cur = nxt
    return '\n'.join(''.join('#' if v else '.' for v in row) for row in cur)


def life_brute(s):
    l = s.split('\n')
    r, c, g = map(int, l[0].split())
    live = {(i, j) for i in range(r) for j in range(c) if l[1 + i][j] == '#'}
    for _ in range(g):
        counts = {}
        for i, j in live:
            for di in (-1, 0, 1):
                for dj in (-1, 0, 1):
                    if (di or dj) and 0 <= i + di < r and 0 <= j + dj < c:
                        counts[(i + di, j + dj)] = counts.get((i + di, j + dj), 0) + 1
        live = {p for p, n in counts.items() if n == 3 or (n == 2 and p in live)}
    return '\n'.join(''.join('#' if (i, j) in live else '.' for j in range(c)) for i in range(r))


def gen_life():
    r = rng('life')
    tests = ['1 1 5\n#', '3 3 1\n.#.\n.#.\n.#.', '4 4 6\n....\n.##.\n.##.\n....', '5 5 4\n.#...\n..#..\n###..\n.....\n.....', '3 4 3\n####\n####\n####']
    for dims, dens, g in (((8, 8), 0.4, 10), ((20, 30), 0.35, 40), ((40, 40), 0.3, 100)):
        rows = [''.join('#' if r.random() < dens else '.' for _ in range(dims[1])) for _ in range(dims[0])]
        tests.append(f'{dims[0]} {dims[1]} {g}\n' + '\n'.join(rows))
    return done(tests[1:])


P(T, 'MEDIUM', 'Trò chơi sự sống của Conway',
  'Trên lưới r x c, mỗi ô là sống (#) hoặc chết (.). Ở mỗi thế hệ, tất cả ô cập nhật đồng thời dựa trên 8 ô lân cận (kể cả đường chéo): ô sống có 2 hoặc 3 hàng xóm sống thì tiếp tục sống, ngược lại chết; ô chết có đúng 3 hàng xóm sống thì trở thành sống. Các ô ngoài lưới luôn được coi là chết. Hãy in trạng thái lưới sau g thế hệ.\n\nĐầu vào: dòng 1 là r, c và g; r dòng tiếp theo mỗi dòng gồm c ký tự # hoặc .\nĐầu ra: r dòng, mỗi dòng c ký tự mô tả lưới sau g thế hệ.',
  '1 <= r, c <= 40; 1 <= g <= 100.',
  life, [('3 3 1\n.#.\n.#.\n.#.', '...\n###\n...'), ('4 4 5\n....\n.##.\n.##.\n....', '....\n.##.\n.##.\n....')], gen_life(), brute=life_brute)


# ---------------------------------------------------------------- HARD
def rect_updates(s):
    l = s.split('\n')
    r, c, q = map(int, l[0].split())
    tree = [[0] * (c + 1) for _ in range(r + 1)]

    def add(x, y, v):
        i = x
        while i <= r:
            row = tree[i]
            j = y
            while j <= c:
                row[j] += v
                j += j & -j
            i += i & -i

    def pref(x, y):
        t = 0
        i = x
        while i > 0:
            row = tree[i]
            j = y
            while j > 0:
                t += row[j]
                j -= j & -j
            i -= i & -i
        return t

    out = []
    for line in l[1:1 + q]:
        p = list(map(int, line.split()))
        if p[0] == 1:
            add(p[1], p[2], p[3])
        else:
            _, x1, y1, x2, y2 = p
            out.append(str(pref(x2, y2) - pref(x1 - 1, y2) - pref(x2, y1 - 1) + pref(x1 - 1, y1 - 1)))
    return '\n'.join(out)


def rect_updates_brute(s):
    l = s.split('\n')
    r, c, q = map(int, l[0].split())
    pts = []
    out = []
    for line in l[1:1 + q]:
        p = list(map(int, line.split()))
        if p[0] == 1:
            pts.append((p[1], p[2], p[3]))
        else:
            out.append(str(sum(v for x, y, v in pts if p[1] <= x <= p[3] and p[2] <= y <= p[4])))
    return '\n'.join(out)


def gen_rect_updates():
    r = rng('rectupd')
    tests = ['3 4 5\n1 1 1 5\n1 3 4 -2\n2 1 1 3 4\n2 2 2 3 3\n2 3 4 3 4', '1 1 3\n1 1 1 7\n1 1 1 -7\n2 1 1 1 1']
    for (R, C), q, vmax, hot in (((5, 5), 30, 9, False), ((1000, 1000), 1200, 99, False), ((1000, 1000), 2500, 99, False), ((1000, 1000), 2800, 99, True), ((2, 1000), 2500, 99, False)):
        lines, has_query = [], False
        spots = [(r.randint(1, R), r.randint(1, C)) for _ in range(20)]
        for i in range(q):
            if r.random() < 0.55 or (i == q - 1 and not has_query):
                x1, x2 = sorted((r.randint(1, R), r.randint(1, R)))
                y1, y2 = sorted((r.randint(1, C), r.randint(1, C)))
                if i == q - 1 and not has_query:
                    x1, y1, x2, y2 = 1, 1, R, C
                lines.append(f'2 {x1} {y1} {x2} {y2}')
                has_query = True
            else:
                x, y = r.choice(spots) if hot and r.random() < 0.7 else (r.randint(1, R), r.randint(1, C))
                lines.append(f'1 {x} {y} {r.randint(-vmax, vmax)}')
        tests.append(f'{R} {C} {q}\n' + '\n'.join(lines))
    return done(tests)


P(T, 'HARD', 'Tổng hình chữ nhật với cập nhật ô',
  'Có một bảng r x c ban đầu toàn số 0. Bạn cần xử lý q thao tác theo thứ tự:\n- "1 x y v": cộng v vào ô ở hàng x, cột y;\n- "2 x1 y1 x2 y2": in tổng các ô trong hình chữ nhật có góc trên trái (x1, y1) và góc dưới phải (x2, y2) tại thời điểm đó.\nChỉ số đánh từ 1.\n\nĐầu vào: dòng 1 là r, c và q; q dòng tiếp theo mỗi dòng là một thao tác.\nĐầu ra: với mỗi thao tác loại 2, in kết quả trên một dòng (đảm bảo có ít nhất một thao tác loại 2).',
  '1 <= r, c <= 1000; 1 <= q <= 3000; 1 <= x <= r, 1 <= y <= c; 1 <= x1 <= x2 <= r, 1 <= y1 <= y2 <= c; |v| <= 100.',
  rect_updates, [('3 4 5\n1 1 1 5\n1 3 4 -2\n2 1 1 3 4\n2 2 2 3 3\n2 3 4 3 4', '3\n0\n-2'), ('2 2 4\n1 1 2 4\n1 1 2 6\n1 2 1 -3\n2 1 1 2 2', '7')], gen_rect_updates(), brute=rect_updates_brute)


def largest_ones(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    heights = [0] * c
    best = 0
    for i in range(r):
        row = l[1 + i]
        for j in range(c):
            heights[j] = heights[j] + 1 if row[j] == '1' else 0
        stack = []  # chỉ số cột có chiều cao tăng dần
        for j in range(c + 1):
            h = heights[j] if j < c else 0
            while stack and heights[stack[-1]] >= h:
                height = heights[stack.pop()]
                left = stack[-1] + 1 if stack else 0
                best = max(best, height * (j - left))
            stack.append(j)
    return str(best)


def largest_ones_brute(s):
    l = s.split('\n')
    r, c = map(int, l[0].split())
    heights = [0] * c
    best = 0
    for i in range(r):
        for j in range(c):
            heights[j] = heights[j] + 1 if l[1 + i][j] == '1' else 0
        for left in range(c):
            low = 10 ** 9
            for right in range(left, c):
                low = min(low, heights[right])
                if low == 0:
                    break
                best = max(best, low * (right - left + 1))
    return str(best)


def gen_largest_ones():
    r = rng('ones')
    tests = ['1 1\n0', '1 1\n1', '2 2\n11\n11', '3 4\n0000\n0000\n0000', '4 5\n10100\n10111\n11111\n10010']
    for (R, C), dens in (((10, 12), 0.8), ((60, 60), 0.9), ((200, 250), 0.98), ((250, 200), 0.995)):
        rows = [''.join('1' if r.random() < dens else '0' for _ in range(C)) for _ in range(R)]
        tests.append(f'{R} {C}\n' + '\n'.join(rows))
    return done(tests[1:3] + tests[3:])


P(T, 'HARD', 'Hình chữ nhật lớn nhất toàn số 1',
  'Cho ma trận nhị phân r x c chỉ gồm các số 0 và 1. Tìm hình chữ nhật con (các hàng liên tiếp, các cột liên tiếp) có diện tích lớn nhất mà mọi ô bên trong đều bằng 1, rồi in diện tích đó (số ô). Nếu không có ô 1 nào, in 0.\n\nĐầu vào: dòng 1 là r và c; r dòng tiếp theo mỗi dòng là một chuỗi c ký tự 0 hoặc 1 (không có dấu cách).\nĐầu ra: một số nguyên.',
  '1 <= r, c <= 300; r * c <= 50000. Cần thuật toán gần O(r * c).',
  largest_ones, [('4 5\n10100\n10111\n11111\n10010', '6'), ('2 3\n010\n000', '1')], gen_largest_ones(), brute=largest_ones_brute)


def count_sum_rects(s):
    l = s.split('\n')
    r, c, k = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    if r > c:
        m = [list(col) for col in zip(*m)]
        r, c = c, r
    total = 0
    for top in range(r):
        col_sum = [0] * c
        for bottom in range(top, r):
            seen = {0: 1}
            run = 0
            row = m[bottom]
            for j in range(c):
                col_sum[j] += row[j]
                run += col_sum[j]
                total += seen.get(run - k, 0)
                seen[run] = seen.get(run, 0) + 1
    return str(total)


def count_sum_rects_brute(s):
    l = s.split('\n')
    r, c, k = map(int, l[0].split())
    m = read_matrix(l, 1, r)
    pre = [[0] * (c + 1) for _ in range(r + 1)]
    for i in range(r):
        for j in range(c):
            pre[i + 1][j + 1] = m[i][j] + pre[i][j + 1] + pre[i + 1][j] - pre[i][j]
    total = 0
    for x1 in range(r):
        for x2 in range(x1 + 1, r + 1):
            for y1 in range(c):
                for y2 in range(y1 + 1, c + 1):
                    if pre[x2][y2] - pre[x1][y2] - pre[x2][y1] + pre[x1][y1] == k:
                        total += 1
    return str(total)


def gen_count_sum():
    r = rng('countsum')
    tests = ['1 1 5\n5', '1 1 0\n3', '2 2 0\n0 0\n0 0', '2 3 0\n1 -1 0\n-1 1 0', '3 3 -2\n-1 -1 -1\n-1 -1 -1\n-1 -1 -1']
    for (R, C), k, lo, hi in (((8, 9), 3, -3, 3), ((30, 25), 0, -2, 2), ((20, 70), -4, -5, 5), ((70, 70), 5, -3, 4)):
        tests.append(f'{R} {C} {k}\n' + fmt(rand_matrix((R, C), r, lo, hi)))
    return done(tests[1:])


P(T, 'HARD', 'Đếm hình chữ nhật con có tổng bằng k',
  'Cho ma trận r x c các số nguyên (có thể âm) và số nguyên k. Đếm số hình chữ nhật con (tập các hàng liên tiếp và các cột liên tiếp, có ít nhất một ô) mà tổng các phần tử bằng đúng k. Hai hình chữ nhật khác vị trí được tính là khác nhau.\n\nĐầu vào: dòng 1 là r, c và k; r dòng tiếp theo mỗi dòng có c số nguyên.\nĐầu ra: một số nguyên.',
  '1 <= r, c <= 70; |a_ij| <= 100; |k| <= 10^6. Duyệt mọi hình chữ nhật với O(1) mỗi hình (O(r^2 c^2)) là chưa đủ nhanh; hướng tới O(min(r,c)^2 * max(r,c)).',
  count_sum_rects, [('2 2 2\n1 1\n1 1', '4'), ('2 3 0\n1 -1 0\n-1 1 0', '12')], gen_count_sum(), brute=count_sum_rects_brute)


DIRS = 'NESW'
DR = [-1, 0, 1, 0]
DC = [0, 1, 0, -1]


def robot_state(r, c, k, sr, sc, d, grid):
    def step(state):
        i, j, dd = state
        ni, nj = i + DR[dd], j + DC[dd]
        if 0 <= ni < r and 0 <= nj < c and grid[ni][nj] != '#':
            return (ni, nj, dd)
        return (i, j, (dd + 1) % 4)

    return step


def robot(s):
    l = s.split('\n')
    r, c, k = map(int, l[0].split())
    p = l[1].split()
    sr, sc, d = int(p[0]) - 1, int(p[1]) - 1, DIRS.index(p[2])
    grid = l[2:2 + r]
    step = robot_state(r, c, k, sr, sc, d, grid)
    seen = {}
    path = []
    state = (sr, sc, d)
    t = 0
    while state not in seen and t < k:
        seen[state] = t
        path.append(state)
        state = step(state)
        t += 1
    if t < k:  # đã gặp lại một trạng thái: có chu kỳ
        start = seen[state]
        cycle = t - start
        state = path[start + (k - start) % cycle]
    return f'{state[0] + 1} {state[1] + 1} {DIRS[state[2]]}'


def robot_brute(s):
    l = s.split('\n')
    r, c, k = map(int, l[0].split())
    p = l[1].split()
    sr, sc, d = int(p[0]) - 1, int(p[1]) - 1, DIRS.index(p[2])
    grid = l[2:2 + r]
    step = robot_state(r, c, k, sr, sc, d, grid)
    # nhân đôi bước (binary lifting) trên bảng trạng thái
    ids = {}
    states = [(i, j, dd) for i in range(r) for j in range(c) for dd in range(4)]
    for idx, st in enumerate(states):
        ids[st] = idx
    jump = [ids[step(st)] for st in states]
    cur = ids[(sr, sc, d)]
    power = jump
    while k:
        if k & 1:
            cur = power[cur]
        power = [power[x] for x in power]
        k >>= 1
    i, j, dd = states[cur]
    return f'{i + 1} {j + 1} {DIRS[dd]}'


def gen_robot():
    r = rng('robot')
    tests = ['3 3 0\n2 2 E\n...\n...\n...', '1 1 10\n1 1 N\n.', '3 3 1000000000000\n2 2 N\n###\n#.#\n###',
             '4 5 7\n1 1 E\n.....\n..#..\n.....\n.....', '5 5 1000000000000\n3 3 E\n.....\n.....\n.....\n.....\n.....']
    for (R, C), dens, k in (((10, 12), 0.2, 10 ** 12), ((30, 40), 0.25, 123456789012), ((60, 60), 0.15, 10 ** 12), ((100, 100), 0.1, 999999999999)):
        rows = [''.join('#' if r.random() < dens else '.' for _ in range(C)) for _ in range(R)]
        while True:
            si, sj = r.randrange(R), r.randrange(C)
            if rows[si][sj] == '.':
                break
        tests.append(f'{R} {C} {k}\n{si + 1} {sj + 1} {r.choice(DIRS)}\n' + '\n'.join(rows))
    return done(tests[1:])


P(T, 'HARD', 'Robot đi thẳng rẽ phải',
  'Một robot đứng trên lưới r x c, mỗi ô là trống (.) hoặc chướng ngại (#). Robot ban đầu ở một ô trống và quay mặt về một trong bốn hướng N (lên), E (phải), S (xuống), W (trái). Mỗi bước, nếu ô ngay phía trước nằm trong lưới và không phải chướng ngại thì robot tiến vào ô đó (giữ nguyên hướng); ngược lại robot đứng yên và quay 90 độ sang phải (N -> E -> S -> W -> N), lần quay này cũng tính là một bước. Hãy cho biết vị trí và hướng của robot sau đúng k bước.\n\nĐầu vào: dòng 1 là r, c và k; dòng 2 gồm hàng sr, cột sc (đánh số từ 1) và hướng ban đầu d; r dòng tiếp theo mô tả lưới (c ký tự . hoặc # mỗi dòng).\nĐầu ra: một dòng gồm hàng, cột và hướng của robot sau k bước, cách nhau bởi dấu cách.',
  '1 <= r, c <= 100; 0 <= k <= 10^12; ô xuất phát là ô trống. Mô phỏng từng bước cho k lớn sẽ quá chậm: hãy tận dụng việc trạng thái (hàng, cột, hướng) lặp lại.',
  robot, [('3 3 4\n1 1 E\n...\n...\n...', '2 3 S'), ('3 3 10\n2 2 N\n###\n#.#\n###', '2 2 S')], gen_robot(), brute=robot_brute)
