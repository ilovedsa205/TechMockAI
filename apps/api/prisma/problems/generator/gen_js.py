import heapq
import json
import re

from common import P, PROBLEMS, ints, rng

T = 'JavaScript và TypeScript'


def jdump(v):
    return json.dumps(v, separators=(',', ':'), ensure_ascii=False)


def kind(v):
    if v is None:
        return 'null'
    if isinstance(v, bool):
        return 'boolean'
    if isinstance(v, (int, float)):
        return 'number'
    if isinstance(v, str):
        return 'string'
    if isinstance(v, list):
        return 'array'
    return 'object'


def rand_value(r, depth=0):
    c = r.random()
    if c < 0.2:
        return r.randint(-50, 50)
    if c < 0.3:
        return round(r.uniform(-5, 5), 2)
    if c < 0.45:
        return ''.join(r.choice('abcxyz ') for _ in range(r.randint(0, 5)))
    if c < 0.55:
        return r.random() < 0.5
    if c < 0.65:
        return None
    if depth >= 2 or c < 0.8:
        return r.randint(0, 9)
    if c < 0.9:
        return [rand_value(r, depth + 1) for _ in range(r.randint(0, 3))]
    return {r.choice('abcd'): rand_value(r, depth + 1) for _ in range(r.randint(0, 3))}


# ---------------------------------------------------------------- EASY
def count_types(s):
    arr = json.loads(s.split('\n')[0])
    names = ['number', 'string', 'boolean', 'null', 'array', 'object']
    cnt = {k: 0 for k in names}
    for v in arr:
        cnt[kind(v)] += 1
    return ' '.join(f'{k}={cnt[k]}' for k in names)


def gen_ct():
    r = rng('ct')
    tests = ['[1,"a",true,null,[],{}]', '[0]', '[true,false,false]', '[[1,2],[3],{"a":1}]', '["","0"," "]']
    for n in (15, 200, 3000):
        tests.append(jdump([rand_value(r) for _ in range(n)]))
    return tests


P(T, 'EASY', 'Đếm kiểu dữ liệu trong JSON',
  'Dòng đầu vào là một mảng JSON hợp lệ. Phân loại mỗi phần tử của mảng (chỉ xét cấp ngoài cùng) theo kiểu của JavaScript: number, string, boolean, null, array, object, rồi in số lượng của từng kiểu.\n\nĐầu vào: một dòng chứa mảng JSON.\nĐầu ra: một dòng theo đúng mẫu number=A string=B boolean=C null=D array=E object=F.',
  '0 <= số phần tử <= 10^4; độ dài dòng không quá 10^5 ký tự. Số 1 và 1.5 đều là number; true và false là boolean, không phải number.',
  count_types, [('[1,"a",true,null,[],{}]', 'number=1 string=1 boolean=1 null=1 array=1 object=1'), ('[0,0.5,"0",false]', 'number=2 string=1 boolean=1 null=0 array=0 object=0')], gen_ct())


def flatten(s):
    out = []

    def walk(v):
        for x in v:
            if isinstance(x, list):
                walk(x)
            else:
                out.append(x)

    walk(json.loads(s.split('\n')[0]))
    return ints(out)


def rand_nested(r, depth=0):
    if depth >= 4 or r.random() < 0.45:
        return r.randint(-99, 99)
    return [rand_nested(r, depth + 1) for _ in range(r.randint(0, 4))]


def gen_fl():
    r = rng('fl')
    tests = ['[1,[2,[3,[4]]]]', '[[],[[]],5]', '[7]', '[[1,2],[3,[4,5]],6]']
    for _ in range(4):
        v = [rand_nested(r) for _ in range(r.randint(3, 40))]
        if not flatten(jdump(v)):
            v.append(1)
        tests.append(jdump(v))
    big = [rand_nested(r) for _ in range(1500)] + [1]
    tests.append(jdump(big))
    return tests


P(T, 'EASY', 'Làm phẳng mảng lồng nhau',
  'Dòng đầu vào là một mảng JSON có thể lồng nhau nhiều cấp, các phần tử cuối cùng đều là số nguyên. Hãy làm phẳng mảng (giống Array.prototype.flat(Infinity)) và in các số theo thứ tự xuất hiện từ trái sang phải.\n\nĐầu vào: một dòng chứa mảng JSON.\nĐầu ra: các số cách nhau một dấu cách (có ít nhất một số).',
  'Độ dài dòng không quá 10^5 ký tự; độ sâu lồng nhau không quá 50; |số| <= 10^9.',
  flatten, [('[1,[2,[3,[4]]]]', '1 2 3 4'), ('[[],[[]],5]', '5')], gen_fl())


def truthy(s):
    l = s.split('\n')
    n = int(l[0])
    out = []
    for line in l[1:1 + n]:
        v = json.loads(line)
        falsy = v is None or v is False or v == '' or (not isinstance(v, bool) and isinstance(v, (int, float)) and v == 0)
        out.append('FALSY' if falsy else 'TRUTHY')
    return '\n'.join(out)


def gen_tr():
    r = rng('tr')
    base = ['0', '1', '-1', '0.0', '-0', '""', '"0"', '"false"', 'null', 'true', 'false', '[]', '{}', '[0]', '" "', '0e5']
    tests = ['3\n0\n"a"\nnull', '4\ntrue\nfalse\n[]\n{}']
    tests.append(f'{len(base)}\n' + '\n'.join(base))
    for n in (12, 300, 3000):
        vals = [jdump(rand_value(r)) for _ in range(n)]
        tests.append(f'{n}\n' + '\n'.join(vals))
    return tests


P(T, 'EASY', 'Giá trị truthy hay falsy',
  'Trong JavaScript, mỗi giá trị khi dùng làm điều kiện là truthy hoặc falsy. Với các giá trị JSON, falsy gồm: false, null, số 0 (kể cả 0.0 và -0) và chuỗi rỗng "". Mọi giá trị còn lại là truthy (ví dụ "0", "false", [] và {} đều là truthy). Với mỗi giá trị cho trước, in TRUTHY hoặc FALSY.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng là một giá trị JSON.\nĐầu ra: n dòng.',
  '1 <= n <= 10^4; mỗi giá trị JSON nằm trên đúng một dòng.',
  truthy, [('4\ntrue\nfalse\n[]\n{}', 'TRUTHY\nFALSY\nTRUTHY\nTRUTHY'), ('3\n0\n"a"\nnull', 'FALSY\nTRUTHY\nFALSY')], gen_tr())


def snake(s):
    l = s.split('\n')
    n = int(l[0])
    out = []
    for w in l[1:1 + n]:
        out.append(''.join(('_' + c.lower()) if c.isupper() else c for c in w))
    return '\n'.join(out)


def gen_sn():
    r = rng('sn')
    tests = ['1\nhello', '2\nfooBar\nuserId2Name', '3\na\naB\nparseHTMLString']
    letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJ0123456789'
    for n in (15, 300, 3000):
        words = []
        for _ in range(n):
            w = ''.join(r.choice(letters) for _ in range(r.randint(1, 18)))
            words.append(w if w[0].islower() else 'x' + w)
        tests.append(f'{n}\n' + '\n'.join(words))
    return tests


P(T, 'EASY', 'camelCase sang snake_case',
  'Chuyển các tên biến viết theo camelCase sang snake_case theo quy tắc: mỗi chữ cái in hoa được thay bằng dấu gạch dưới theo sau là chữ cái đó viết thường; các ký tự khác giữ nguyên. Ví dụ parseHTML đổi thành parse_h_t_m_l.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng là một tên.\nĐầu ra: n dòng, mỗi dòng là tên đã chuyển.',
  '1 <= n <= 10^4; mỗi tên dài 1 đến 30 ký tự gồm chữ cái và chữ số, ký tự đầu là chữ cái thường.',
  snake, [('2\nfooBar\nuserId2Name', 'foo_bar\nuser_id2_name'), ('1\nhello', 'hello')], gen_sn())


# ---------------------------------------------------------------- MEDIUM
def event_loop(s):
    l = s.split('\n')
    n = int(l[0])
    sync, micro, timers = [], [], []
    for i, line in enumerate(l[1:1 + n]):
        p = line.split()
        if p[0] == 'sync':
            sync.append(p[1])
        elif p[0] == 'micro':
            micro.append(p[1])
        else:
            timers.append((int(p[1]), i, p[2]))
    timers.sort()
    return ' '.join(sync + micro + [t[2] for t in timers])


def gen_el():
    r = rng('el')
    tests = ['3\nsync A\nmicro B\ntimeout 0 C', '5\ntimeout 10 a\ntimeout 0 b\nmicro c\nsync d\ntimeout 0 e']
    for n in (10, 60, 400, 2000):
        lines = []
        for i in range(n):
            c = r.random()
            lines.append(f'sync s{i}' if c < 0.35 else f'micro m{i}' if c < 0.65 else f'timeout {r.randint(0, 20)} t{i}')
        tests.append(f'{n}\n' + '\n'.join(lines))
    return tests


P(T, 'MEDIUM', 'Thứ tự thực thi của event loop',
  'Một đoạn mã JavaScript chạy ở mức cao nhất gồm n lệnh theo thứ tự viết. Có ba loại lệnh: sync X (in X ngay khi chạy), micro X (đăng ký một microtask, ví dụ Promise.then, sẽ in X) và timeout D X (đăng ký setTimeout với độ trễ D ms, sẽ in X). Event loop chạy như sau: trước hết toàn bộ lệnh sync theo thứ tự; sau đó toàn bộ microtask theo thứ tự đăng ký; cuối cùng các timeout theo thứ tự độ trễ D tăng dần, các timeout cùng D chạy theo thứ tự đăng ký. Hãy in thứ tự các nhãn X được in ra.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng là một lệnh.\nĐầu ra: các nhãn cách nhau một dấu cách.',
  '1 <= n <= 10^4; 0 <= D <= 10^6; nhãn X gồm chữ cái và chữ số, không chứa dấu cách. Microtask không tự đăng ký thêm tác vụ mới.',
  event_loop, [('3\nsync A\nmicro B\ntimeout 0 C', 'A B C'), ('5\ntimeout 10 a\ntimeout 0 b\nmicro c\nsync d\ntimeout 0 e', 'd c b e a')], gen_el())


def debounce(s):
    l = s.split('\n')
    w, n = map(int, l[0].split())
    t = list(map(int, l[1].split()))
    out = []
    for i, x in enumerate(t):
        if i + 1 == n or t[i + 1] - x >= w:
            out.append(x + w)
    return ints(out)


def debounce_sim(s):
    l = s.split('\n')
    w, n = map(int, l[0].split())
    t = list(map(int, l[1].split()))
    out, pending = [], None
    for x in t:
        if pending is not None and pending <= x:
            out.append(pending)
            pending = None
        pending = x + w
    if pending is not None:
        out.append(pending)
    return ints(out)


def gen_db():
    r = rng('db')
    tests = ['100 1\n5', '100 3\n0 50 100', '10 4\n0 10 20 25', '5 6\n1 1 1 7 7 20']
    for n, w, gap in [(12, 20, 40), (300, 50, 120), (3000, 100, 250), (6000, 7, 15)]:
        t, cur = [], 0
        for _ in range(n):
            cur += r.randint(0, gap)
            t.append(cur)
        tests.append(f'{w} {n}\n{ints(t)}')
    return tests


P(T, 'MEDIUM', 'Mô phỏng debounce',
  'Một hàm được debounce với thời gian chờ w ms: mỗi lần được gọi, nó hủy lần chạy đang chờ (nếu có) và hẹn chạy lại sau w ms. Cho thời điểm của n lần gọi (ms, không giảm). Một lần chạy đang chờ tại thời điểm T chỉ bị hủy bởi lệnh gọi xảy ra tại thời điểm nhỏ hơn T; nếu lệnh gọi tiếp theo xảy ra đúng lúc T hoặc muộn hơn thì lần chạy đó đã diễn ra. In ra các thời điểm hàm thực sự được chạy, theo thứ tự tăng dần.\n\nĐầu vào: dòng 1 là w và n; dòng 2 là n thời điểm.\nĐầu ra: các thời điểm chạy cách nhau một dấu cách.',
  '1 <= n <= 10^4; 1 <= w <= 10^6; 0 <= thời điểm <= 10^9; dãy thời điểm không giảm.',
  debounce, [('100 3\n0 50 100', '200'), ('10 4\n0 10 20 25', '10 20 35')], gen_db(), brute=debounce_sim)


def deep_equal_value(a, b):
    if kind(a) != kind(b):
        return False
    k = kind(a)
    if k == 'array':
        return len(a) == len(b) and all(deep_equal_value(x, y) for x, y in zip(a, b))
    if k == 'object':
        return a.keys() == b.keys() and all(deep_equal_value(a[x], b[x]) for x in a)
    return a == b


def deep_equal(s):
    l = s.split('\n')
    return 'YES' if deep_equal_value(json.loads(l[0]), json.loads(l[1])) else 'NO'


def mutate(r, v):
    k = kind(v)
    if k == 'number':
        return v + 1
    if k == 'string':
        return v + 'x'
    if k == 'boolean':
        return not v
    if k == 'null':
        return 0
    if k == 'array':
        if v and r.random() < 0.7:
            i = r.randrange(len(v))
            return v[:i] + [mutate(r, v[i])] + v[i + 1:]
        return v + [1]
    if v and r.random() < 0.7:
        key = r.choice(list(v))
        return {**v, key: mutate(r, v[key])}
    return {**v, 'zz': 1}


def shuffle_keys(r, v):
    if isinstance(v, list):
        return [shuffle_keys(r, x) for x in v]
    if isinstance(v, dict):
        items = list(v.items())
        r.shuffle(items)
        return {k: shuffle_keys(r, x) for k, x in items}
    return v


def gen_de():
    r = rng('de')
    tests = ['1\n1.0', '[1,2,3]\n[1,2,3]', '{"a":1,"b":[1,2]}\n{"b":[1,2],"a":1}', '[true]\n[1]', '[null]\n[false]', '{"a":1}\n{"a":1,"b":2}', '[1,2]\n[2,1]']
    tests[0] = '1\n1.0'
    for _ in range(8):
        v = rand_value(r)
        while kind(v) not in ('array', 'object') or not v:
            v = rand_value(r)
        same = shuffle_keys(r, json.loads(jdump(v)))
        other = mutate(r, v) if r.random() < 0.5 else same
        tests.append(f'{jdump(v)}\n{jdump(other)}')
    big = [rand_value(r) for _ in range(800)]
    tests.append(f'{jdump(big)}\n{jdump(shuffle_keys(r, big))}')
    return tests


P(T, 'MEDIUM', 'So sánh sâu hai giá trị JSON',
  'Hai dòng đầu vào là hai giá trị JSON hợp lệ. In YES nếu chúng bằng nhau theo nghĩa so sánh sâu, ngược lại in NO. Quy tắc: hai đối tượng bằng nhau khi có cùng tập khóa và giá trị tương ứng bằng nhau (thứ tự khóa không quan trọng); hai mảng bằng nhau khi cùng độ dài và các phần tử cùng vị trí bằng nhau; hai số bằng nhau khi giá trị bằng nhau (1 và 1.0 là một); các giá trị khác kiểu thì không bằng nhau (true khác 1, null khác false, "1" khác 1).\n\nĐầu vào: hai dòng, mỗi dòng một giá trị JSON.\nĐầu ra: YES hoặc NO.',
  'Mỗi dòng không quá 4 x 10^4 ký tự; độ sâu lồng nhau không quá 100.',
  deep_equal, [('{"a":1,"b":[1,2]}\n{"b":[1,2],"a":1}', 'YES'), ('[true]\n[1]', 'NO')], gen_de())


def group_by(s):
    l = s.split('\n')
    key = l[0]
    arr = json.loads(l[1])
    cnt = {}
    for o in arr:
        k = o[key] if key in o else 'undefined'
        cnt[k] = cnt.get(k, 0) + 1
    return '\n'.join(f'{k} {cnt[k]}' for k in sorted(cnt))


def gen_gb():
    r = rng('gb')
    tests = ['type\n[{"type":"a"},{"type":"b"},{"type":"a"}]', 'k\n[{"x":1},{"k":"z"}]', 'k\n[{"k":"b"},{"k":"a"},{"k":"b"},{"k":"B"}]']
    for n, kinds in [(15, 4), (300, 10), (3000, 60)]:
        arr = []
        for i in range(n):
            o = {'id': i}
            if r.random() < 0.85:
                o['role'] = 'r' + str(r.randint(1, kinds))
            arr.append(o)
        tests.append('role\n' + jdump(arr))
    return tests


P(T, 'MEDIUM', 'Nhóm đối tượng theo khóa',
  'Dòng 1 là tên một khóa. Dòng 2 là mảng JSON các đối tượng, giá trị của khóa đó trong mỗi đối tượng (nếu có) là một chuỗi. Nhóm các đối tượng theo giá trị của khóa (giống lodash groupBy); đối tượng không có khóa đó được xếp vào nhóm có tên undefined. In mỗi nhóm trên một dòng theo mẫu "tên số_lượng", sắp xếp theo tên nhóm tăng dần (so sánh theo mã ký tự).\n\nĐầu vào: hai dòng như mô tả.\nĐầu ra: mỗi nhóm một dòng.',
  '1 <= số đối tượng <= 10^4; tên khóa và giá trị nhóm gồm chữ cái, chữ số, không chứa dấu cách.',
  group_by, [('type\n[{"type":"a"},{"type":"b"},{"type":"a"}]', 'a 2\nb 1'), ('k\n[{"x":1},{"k":"z"}]', 'undefined 1\nz 1')], gen_gb())


# ---------------------------------------------------------------- HARD
def promises(s):
    l = s.split('\n')
    n = int(l[0])
    tasks = []
    for i in range(n):
        d, st = l[1 + i].split()
        tasks.append((int(d), i + 1, st))
    fails = [t for t in tasks if t[2] == 'FAIL']
    if fails:
        d, i, _ = min(fails)
        line1 = f'all: rejected at {d} by {i}'
    else:
        line1 = f'all: resolved at {max(t[0] for t in tasks)}'
    d, i, st = min(tasks)
    line2 = f"race: {'resolved' if st == 'OK' else 'rejected'} at {d} by {i}"
    ok = sum(1 for t in tasks if t[2] == 'OK')
    line3 = f'allSettled: {max(t[0] for t in tasks)} ok={ok} fail={n - ok}'
    return '\n'.join([line1, line2, line3])


def gen_pr():
    r = rng('pr')
    tests = ['1\n5 OK', '3\n30 OK\n10 FAIL\n10 FAIL', '3\n7 OK\n7 OK\n9 OK', '4\n20 FAIL\n5 OK\n5 FAIL\n50 OK']
    for n, md, pf in [(8, 20, 0.3), (60, 100, 0.0), (500, 1000, 0.05), (4000, 10**6, 0.002)]:
        lines = [f"{r.randint(0, md)} {'FAIL' if r.random() < pf else 'OK'}" for _ in range(n)]
        tests.append(f'{n}\n' + '\n'.join(lines))
    return tests


P(T, 'HARD', 'Promise.all, race và allSettled',
  'Có n tác vụ bất đồng bộ, tất cả bắt đầu tại thời điểm 0. Tác vụ i hoàn tất sau d_i ms với kết quả OK (resolve) hoặc FAIL (reject). Khi hai sự kiện xảy ra cùng thời điểm, tác vụ có chỉ số nhỏ hơn được xử lý trước. Hãy mô phỏng ba hàm:\n- Promise.all: nếu mọi tác vụ đều OK thì resolve tại thời điểm lớn nhất của các d_i; nếu có tác vụ FAIL thì reject ngay tại thời điểm của tác vụ FAIL sớm nhất (ưu tiên chỉ số nhỏ hơn).\n- Promise.race: kết thúc tại tác vụ hoàn tất sớm nhất (ưu tiên chỉ số nhỏ hơn), resolve hoặc reject theo kết quả của nó.\n- Promise.allSettled: luôn kết thúc tại thời điểm lớn nhất của các d_i, kèm số tác vụ OK và FAIL.\n\nĐầu vào: dòng 1 là n; n dòng tiếp theo mỗi dòng gồm d_i và OK hoặc FAIL.\nĐầu ra: đúng ba dòng:\nall: resolved at T  hoặc  all: rejected at T by i\nrace: resolved at T by i  hoặc  race: rejected at T by i\nallSettled: T ok=A fail=B',
  '1 <= n <= 10^4; 0 <= d_i <= 10^6; chỉ số i tính từ 1.',
  promises, [('3\n30 OK\n10 FAIL\n10 FAIL', 'all: rejected at 10 by 2\nrace: rejected at 10 by 2\nallSettled: 30 ok=1 fail=2'), ('2\n5 OK\n7 OK', 'all: resolved at 7\nrace: resolved at 5 by 1\nallSettled: 7 ok=2 fail=0')], gen_pr())


def parse_path(path):
    toks, i = [], 0
    while i < len(path):
        if path[i] == '.':
            i += 1
        elif path[i] == '[':
            j = path.index(']', i)
            toks.append(int(path[i + 1:j]))
            i = j + 1
        else:
            m = re.match(r'[A-Za-z_][A-Za-z0-9_]*', path[i:])
            toks.append(m.group(0))
            i += len(m.group(0))
    return toks


def get_path(s):
    l = s.split('\n')
    obj = json.loads(l[0])
    q = int(l[1])
    out = []
    for line in l[2:2 + q]:
        cur, ok = obj, True
        for tok in parse_path(line):
            if isinstance(tok, int):
                if isinstance(cur, list) and 0 <= tok < len(cur):
                    cur = cur[tok]
                else:
                    ok = False
                    break
            elif isinstance(cur, dict) and tok in cur:
                cur = cur[tok]
            else:
                ok = False
                break
        out.append(jdump(cur) if ok else 'undefined')
    return '\n'.join(out)


def gen_gp():
    r = rng('gp')
    base = {'user': {'name': 'An', 'tags': ['a', 'b', {'x': 1}], 'age': 30, 'ok': True, 'nick': None}, 'list': [[1, 2], [3, 4]], 'a_b': {'c1': []}}
    tests = [jdump(base) + '\n6\nuser.name\nuser.tags[2].x\nlist[1][0]\nuser.missing\nuser.nick\nuser.tags[5]']
    tests.append(jdump(base) + '\n5\nuser\nlist\na_b.c1\nuser.name.length\nlist.x')
    tests.append('{"a":{"b":{"c":{"d":[10,20,{"e":"deep"}]}}}}\n3\na.b.c.d[2].e\na.b\na.b.c.d[3]')
    for depth, q in [(3, 20), (5, 60), (6, 200)]:
        def build(d):
            if d == 0:
                return r.choice([1, 'v', True, None, [1, 2, 3], {'k': 'z'}])
            if r.random() < 0.3:
                return [build(d - 1) for _ in range(r.randint(1, 3))]
            return {r.choice(['a', 'b', 'c_1', 'dd']): build(d - 1) for _ in range(r.randint(1, 3))}

        obj = {'root': build(depth), 'other': build(depth)}
        paths = []

        def collect(v, prefix):
            paths.append(prefix)
            if isinstance(v, dict):
                for k, x in v.items():
                    collect(x, f'{prefix}.{k}' if prefix else k)
            elif isinstance(v, list):
                for i, x in enumerate(v):
                    collect(x, f'{prefix}[{i}]')

        collect(obj, '')
        paths = [p for p in paths if p]
        chosen = [r.choice(paths) for _ in range(q)]
        chosen = [c + ('.zz' if r.random() < 0.15 else '') for c in chosen]
        tests.append(jdump(obj) + f'\n{len(chosen)}\n' + '\n'.join(chosen))
    return tests


P(T, 'HARD', 'Lấy giá trị theo đường dẫn',
  'Dòng 1 là một đối tượng JSON. Tiếp theo là q đường dẫn dạng lodash.get, gồm các tên khóa ngăn cách bằng dấu chấm và các chỉ số mảng trong ngoặc vuông, ví dụ user.tags[2].x hoặc list[1][0]. Với mỗi đường dẫn, in giá trị tìm được dưới dạng JSON gọn (không có dấu cách thừa, như JSON.stringify), hoặc undefined nếu không tồn tại. Tên khóa chỉ dùng cho đối tượng, chỉ số trong ngoặc chỉ dùng cho mảng; truy cập sai loại, khóa không có hoặc chỉ số ngoài phạm vi đều cho undefined. Giá trị null là hợp lệ và in ra null.\n\nĐầu vào: dòng 1 là đối tượng JSON; dòng 2 là q; q dòng tiếp theo mỗi dòng một đường dẫn.\nĐầu ra: q dòng.',
  '1 <= q <= 10^4; tên khóa khớp [A-Za-z_][A-Za-z0-9_]*; chỉ số là số nguyên không âm; dòng 1 không quá 4 x 10^4 ký tự.',
  get_path, [('{"user":{"name":"An","tags":["a","b",{"x":1}]},"list":[[1,2],[3,4]]}\n4\nuser.name\nuser.tags[2].x\nlist[1][0]\nuser.age', '"An"\n1\n3\nundefined'), ('{"a":null,"b":[]}\n3\na\nb\nc', 'null\n[]\nundefined')], gen_gp())


def module_order(s):
    l = s.split('\n')
    n, m = map(int, l[0].split())
    names = l[1].split()
    deps = {x: set() for x in names}
    rev = {x: [] for x in names}
    for i in range(m):
        a, b = l[2 + i].split()
        if b not in deps[a]:
            deps[a].add(b)
            rev[b].append(a)
    indeg = {x: len(deps[x]) for x in names}
    h = [x for x in names if indeg[x] == 0]
    heapq.heapify(h)
    order = []
    while h:
        x = heapq.heappop(h)
        order.append(x)
        for y in rev[x]:
            indeg[y] -= 1
            if indeg[y] == 0:
                heapq.heappush(h, y)
    return ' '.join(order) if len(order) == n else 'CYCLE'


def gen_mo():
    r = rng('mo')
    tests = ['3 2\napp lib util\napp lib\nlib util', '2 2\na b\na b\nb a', '4 0\nd c b a', '3 3\na b c\na b\nb c\nc a']
    for n, m, cyc in [(10, 14, False), (60, 120, False), (1000, 2500, False), (1500, 3000, True), (3000, 6000, False)]:
        names = [f'm{i}' for i in range(n)]
        perm = names[:]
        r.shuffle(perm)
        edges = set()
        for _ in range(m):
            i, j = sorted(r.sample(range(n), 2))
            edges.add((perm[j], perm[i]))
        edges = sorted(edges)
        if cyc:
            edges.append((perm[0], perm[-1]))
            edges.append((perm[-1], perm[0]))
        shuffled = names[:]
        r.shuffle(shuffled)
        tests.append(f'{n} {len(edges)}\n{" ".join(shuffled)}\n' + '\n'.join(f'{a} {b}' for a, b in edges))
    return tests


P(T, 'HARD', 'Thứ tự tải module và vòng phụ thuộc',
  'Một ứng dụng có n module. Dòng "A B" nghĩa là module A import module B, nên B phải được tải trước A. Hãy in một thứ tự tải hợp lệ cho mọi module. Nếu có nhiều thứ tự hợp lệ, in thứ tự nhỏ nhất theo từ điển (so sánh danh sách tên từ trái sang phải, mỗi tên so sánh theo mã ký tự). Nếu tồn tại vòng phụ thuộc (kể cả module import chính nó) thì không có thứ tự hợp lệ và in CYCLE.\n\nĐầu vào: dòng 1 là n và m; dòng 2 là n tên module; m dòng tiếp theo mỗi dòng là một cặp A B (có thể lặp).\nĐầu ra: các tên cách nhau một dấu cách, hoặc CYCLE.',
  '1 <= n <= 10^4; 0 <= m <= 2 x 10^4; tên gồm chữ cái, chữ số, gạch dưới, không trùng nhau.',
  module_order, [('3 2\napp lib util\napp lib\nlib util', 'util lib app'), ('2 2\na b\na b\nb a', 'CYCLE')], gen_mo())


CALC_MAX = [0]


def calc(s):
    text = s.split('\n')[0]
    pos = 0
    CALC_MAX[0] = 0

    def skip():
        nonlocal pos
        while pos < len(text) and text[pos] == ' ':
            pos += 1

    def number():
        nonlocal pos
        skip()
        if text[pos] == '(':
            pos += 1
            v = expr()
            skip()
            pos += 1
            return v
        if text[pos] == '-':
            pos += 1
            return -number()
        start = pos
        while pos < len(text) and text[pos].isdigit():
            pos += 1
        return int(text[start:pos])

    def term():
        nonlocal pos
        v = number()
        while True:
            skip()
            if pos < len(text) and text[pos] in '*/':
                op = text[pos]
                pos += 1
                w = number()
                if op == '*':
                    v *= w
                else:
                    q = abs(v) // abs(w)
                    v = q if (v >= 0) == (w >= 0) else -q
                CALC_MAX[0] = max(CALC_MAX[0], abs(v))
            else:
                return v

    def expr():
        nonlocal pos
        v = term()
        while True:
            skip()
            if pos < len(text) and text[pos] in '+-':
                op = text[pos]
                pos += 1
                w = term()
                v = v + w if op == '+' else v - w
                CALC_MAX[0] = max(CALC_MAX[0], abs(v))
            else:
                return v

    return str(expr())


def calc_eval(s):
    """Independent check: a trunc-division evaluator built on Python's own parser."""
    import ast
    tree = ast.parse(s.split('\n')[0].replace('/', '@'), mode='eval')

    def ev(node):
        if isinstance(node, ast.Expression):
            return ev(node.body)
        if isinstance(node, ast.Constant):
            return node.value
        if isinstance(node, ast.UnaryOp):
            return -ev(node.operand)
        a, b = ev(node.left), ev(node.right)
        if isinstance(node.op, ast.Add):
            return a + b
        if isinstance(node.op, ast.Sub):
            return a - b
        if isinstance(node.op, ast.Mult):
            return a * b
        q = abs(a) // abs(b)
        return q if (a >= 0) == (b >= 0) else -q

    return str(ev(tree))


def rand_expr(r, depth):
    if depth == 0 or r.random() < 0.25:
        return str(r.randint(0, 99))
    a, b = rand_expr(r, depth - 1), rand_expr(r, depth - 1)
    op = r.choice('+-*/')
    if op == '/':
        b = f'({r.randint(1, 9)}+{b})' if True else b
    e = f'{a} {op} {b}'
    return f'({e})' if r.random() < 0.5 else e


def gen_calc():
    r = rng('calc')
    tests = ['7', '2 + 3 * 4', '(2 + 3) * 4', '7 / 2', '-7 / 2', '10 - 2 - 3', '8 / 4 / 2', '-(3 + 4) * 2', '100/(5+5)*3 - 4']
    for depth, n in [(3, 6), (5, 6), (7, 6)]:
        made = 0
        while made < n:
            e = rand_expr(r, depth)
            calc(e)
            if len(e) < 9000 and CALC_MAX[0] <= 10**15:
                tests.append(e)
                made += 1
    deep = '1'
    for i in range(120):
        deep = f'({deep} + {i % 9 + 1}) * 1'
    tests.append(deep)
    return tests


P(T, 'HARD', 'Máy tính biểu thức',
  'Tính giá trị của một biểu thức số học gồm số nguyên không âm, các phép + - * /, dấu ngoặc ( ) và dấu cách. Độ ưu tiên: ngoặc, rồi * và / (từ trái sang phải), rồi + và - (từ trái sang phải). Phép / là chia nguyên làm tròn về 0 (7/2 = 3, -7/2 = -3). Dấu - cũng có thể đứng trước một số hoặc một biểu thức trong ngoặc như dấu âm. Dữ liệu luôn hợp lệ và không chia cho 0.\n\nĐầu vào: một dòng chứa biểu thức.\nĐầu ra: giá trị biểu thức.',
  'Độ dài biểu thức không quá 10^4 ký tự; mọi giá trị trung gian có trị tuyệt đối không quá 10^18.',
  calc, [('2 + 3 * 4', '14'), ('-7 / 2', '-3')], gen_calc(), brute=calc_eval)
