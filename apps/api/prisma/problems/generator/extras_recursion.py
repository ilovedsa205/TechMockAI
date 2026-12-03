"""Hints and sample solutions for the recursion and backtracking problems, keyed by problem title."""
from extras_arrays import X

# ------------------------------------------------------------------ Lũy thừa nhanh bằng đệ quy
X('Lũy thừa nhanh bằng đệ quy',
  ['Nhân a với chính nó b lần mất b bước, quá chậm khi b lên tới 10^18; cần giảm b thật nhanh.',
   'Chú ý a^b = (a^(b/2))^2 khi b chẵn và a^b = (a^(b/2))^2 * a khi b lẻ; điều kiện dừng là b = 0.',
   'Gọi đệ quy với b/2, bình phương kết quả rồi lấy phần dư theo m ở mỗi bước (nhớ a^0 = 1 mod m, nên m = 1 cho 0). Độ sâu chỉ khoảng 60 và độ phức tạp O(log b).'],
  'Mỗi lần đệ quy ta giảm số mũ đi một nửa nên chỉ cần khoảng log2(b) lời gọi. Ở mỗi mức bình phương kết quả của nửa số mũ, nhân thêm a nếu b lẻ và luôn lấy phần dư theo m để số không bị tràn. Độ phức tạp O(log b) thời gian và O(log b) ngăn xếp.',
  r'''
import sys

a, b, m = map(int, sys.stdin.read().split())


def power(a, b):
    if b == 0:
        return 1 % m
    half = power(a, b // 2)
    res = half * half % m
    return res * a % m if b % 2 else res


print(power(a % m, b))
''',
  r'''
const [a, b, m] = require('fs').readFileSync(0, 'utf8').trim().split(/\s+/).map(BigInt);

// dùng BigInt vì tích hai số tới 10^9 vượt quá 2^53
function power(a, b) {
  if (b === 0n) return 1n % m;
  const half = power(a, b / 2n);
  const res = (half * half) % m;
  return b % 2n === 1n ? (res * a) % m : res;
}

console.log(String(power(a % m, b)));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static long m;

    static long power(long a, long b) {
        if (b == 0) return 1 % m;
        long half = power(a, b / 2);
        long res = half * half % m;
        return b % 2 == 1 ? res * a % m : res;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        long a = in.nextLong(), b = in.nextLong();
        m = in.nextLong();
        System.out.println(power(a % m, b));
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

long long m;

long long power(long long a, long long b) {
    if (b == 0) return 1 % m;
    long long half = power(a, b / 2);
    long long res = half * half % m;
    return b % 2 ? res * a % m : res;
}

int main() {
    long long a, b;
    cin >> a >> b >> m;
    cout << power(a % m, b) << endl;
}
''',
      'go': r'''
package main

import "fmt"

var m int64

func power(a, b int64) int64 {
	if b == 0 {
		return 1 % m
	}
	half := power(a, b/2)
	res := half * half % m
	if b%2 == 1 {
		return res * a % m
	}
	return res
}

func main() {
	var a, b int64
	fmt.Scan(&a, &b, &m)
	fmt.Println(power(a%m, b))
}
''',
  })

# ------------------------------------------------------------------ Tổng chữ số lặp lại
X('Tổng chữ số lặp lại',
  ['Số có tới 50 000 chữ số nên không thể đổi sang số nguyên thông thường; hãy làm việc trực tiếp với chuỗi chữ số.',
   'Sau lần cộng chữ số đầu tiên, số mới nhỏ hơn 450 001 nên các lần sau rất nhanh; điều kiện dừng là chuỗi chỉ còn một ký tự.',
   'Viết hàm đệ quy reduce(s): nếu |s| = 1 trả về (0, s); ngược lại tính tổng chữ số của s, gọi reduce(chuỗi tổng) rồi cộng thêm 1 vào số lần.'],
  'Mỗi bước thay chuỗi bằng tổng các chữ số của nó, rồi đệ quy với chuỗi mới cho tới khi còn một ký tự. Độ dài giảm cực nhanh (50 000 chữ số xuống tối đa 6 chữ số) nên độ sâu đệ quy rất nhỏ; tổng chi phí là O(độ dài chuỗi).',
  r'''
import sys


def reduce(s):
    if len(s) == 1:
        return 0, s
    steps, digit = reduce(str(sum(map(int, s))))
    return steps + 1, digit


steps, digit = reduce(sys.stdin.read().strip())
print(steps, digit)
''',
  r'''
const s = require('fs').readFileSync(0, 'utf8').trim();

function reduce(s) {
  if (s.length === 1) return [0, s];
  let sum = 0;
  for (const c of s) sum += Number(c);
  const [steps, digit] = reduce(String(sum));
  return [steps + 1, digit];
}

const [steps, digit] = reduce(s);
console.log(steps + ' ' + digit);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static int steps = 0;

    static char reduce(String s) {
        if (s.length() == 1) return s.charAt(0);
        int sum = 0;
        for (int i = 0; i < s.length(); i++) sum += s.charAt(i) - '0';
        steps++;
        return reduce(Integer.toString(sum));
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        char digit = reduce(in.next());
        System.out.println(steps + " " + digit);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int steps = 0;

char reduce(const string& s) {
    if (s.size() == 1) return s[0];
    int sum = 0;
    for (char c : s) sum += c - '0';
    steps++;
    return reduce(to_string(sum));
}

int main() {
    string s;
    cin >> s;
    char digit = reduce(s);
    cout << steps << " " << digit << endl;
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
)

var steps int

func reduce(s string) byte {
	if len(s) == 1 {
		return s[0]
	}
	sum := 0
	for i := 0; i < len(s); i++ {
		sum += int(s[i] - '0')
	}
	steps++
	return reduce(strconv.Itoa(sum))
}

func main() {
	in := bufio.NewReader(os.Stdin)
	var s string
	fmt.Fscan(in, &s)
	digit := reduce(s)
	fmt.Printf("%d %c\n", steps, digit)
}
''',
  })

# ------------------------------------------------------------------ Tháp Hà Nội liệt kê các bước
X('Tháp Hà Nội liệt kê các bước',
  ['Muốn chuyển đĩa lớn nhất n sang cọc C thì n - 1 đĩa phía trên phải nằm hết ở cọc B.',
   'Chuyển n đĩa = chuyển n - 1 đĩa sang cọc trung gian, chuyển đĩa n sang đích, rồi chuyển n - 1 đĩa từ cọc trung gian sang đích. Điều kiện dừng: 0 đĩa thì không làm gì.',
   'Viết move(k, nguồn, đích, trung gian) gồm hai lời gọi đệ quy cho k - 1 và một dòng in "k nguồn đích" ở giữa. Số bước là 2^n - 1.'],
  'Bài toán n đĩa quy về hai bài toán n - 1 đĩa với vai trò các cọc đổi cho nhau và một bước chuyển đĩa lớn nhất. Cách này cho đúng 2^n - 1 bước, là số bước tối thiểu và dãy bước là duy nhất. Độ phức tạp O(2^n), độ sâu đệ quy n.',
  r'''
import sys

n = int(sys.stdin.read().split()[0])
moves = []


def move(k, src, dst, via):
    if k == 0:
        return
    move(k - 1, src, via, dst)
    moves.append(f'{k} {src} {dst}')
    move(k - 1, via, dst, src)


move(n, 'A', 'C', 'B')
print(len(moves))
print('\n'.join(moves))
''',
  r'''
const n = Number(require('fs').readFileSync(0, 'utf8').trim());
const moves = [];

function move(k, src, dst, via) {
  if (k === 0) return;
  move(k - 1, src, via, dst);
  moves.push(`${k} ${src} ${dst}`);
  move(k - 1, via, dst, src);
}

move(n, 'A', 'C', 'B');
console.log(moves.length + '\n' + moves.join('\n'));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static StringBuilder sb = new StringBuilder();
    static int count = 0;

    static void move(int k, char src, char dst, char via) {
        if (k == 0) return;
        move(k - 1, src, via, dst);
        sb.append(k).append(' ').append(src).append(' ').append(dst).append('\n');
        count++;
        move(k - 1, via, dst, src);
    }

    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        move(n, 'A', 'C', 'B');
        System.out.println(count);
        System.out.print(sb);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

string out;
int cnt = 0;

void move(int k, char src, char dst, char via) {
    if (k == 0) return;
    move(k - 1, src, via, dst);
    out += to_string(k) + " " + src + " " + dst + "\n";
    cnt++;
    move(k - 1, via, dst, src);
}

int main() {
    int n;
    cin >> n;
    move(n, 'A', 'C', 'B');
    cout << cnt << "\n" << out;
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

var out *bufio.Writer
var lines []string

func move(k int, src, dst, via string) {
	if k == 0 {
		return
	}
	move(k-1, src, via, dst)
	lines = append(lines, fmt.Sprintf("%d %s %s", k, src, dst))
	move(k-1, via, dst, src)
}

func main() {
	out = bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var n int
	fmt.Scan(&n)
	move(n, "A", "C", "B")
	fmt.Fprintln(out, len(lines))
	for _, l := range lines {
		fmt.Fprintln(out, l)
	}
}
''',
  })

# ------------------------------------------------------------------ Đếm tập con có tổng cho trước
X('Đếm tập con có tổng cho trước',
  ['Với mỗi phần tử chỉ có hai lựa chọn: lấy hoặc không lấy; n tối đa 18 nên 2^n lựa chọn vẫn chạy kịp.',
   'Gọi rec(i, còn_lại): xét phần tử thứ i, hoặc bỏ qua nó (còn_lại giữ nguyên) hoặc chọn nó (còn_lại - a[i]).',
   'Điều kiện dừng là i = n: trả về 1 nếu còn_lại = 0, ngược lại 0. Vì có số âm và số 0 nên không được cắt tỉa theo dấu của tổng; kết quả là tổng của hai nhánh.'],
  'Đây là đệ quy nhị phân trên từng phần tử: mỗi phần tử được chọn hoặc bỏ, kết quả là tổng số nhánh dẫn tới hiệu còn lại bằng 0 khi hết mảng. Độ phức tạp O(2^n) thời gian, O(n) ngăn xếp. Do có số âm và số 0 nên mọi nhánh phải được duyệt hết.',
  r'''
import sys

t = sys.stdin.read().split()
n, target = int(t[0]), int(t[1])
a = list(map(int, t[2:2 + n]))


def rec(i, remain):
    if i == n:
        return 1 if remain == 0 else 0
    return rec(i + 1, remain) + rec(i + 1, remain - a[i])


print(rec(0, target))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').trim().split(/\s+/).map(Number);
const n = t[0], target = t[1];
const a = t.slice(2, 2 + n);

function rec(i, remain) {
  if (i === n) return remain === 0 ? 1 : 0;
  return rec(i + 1, remain) + rec(i + 1, remain - a[i]);
}

console.log(rec(0, target));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static int n;
    static long[] a;

    static long rec(int i, long remain) {
        if (i == n) return remain == 0 ? 1 : 0;
        return rec(i + 1, remain) + rec(i + 1, remain - a[i]);
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        n = in.nextInt();
        long target = in.nextLong();
        a = new long[n];
        for (int i = 0; i < n; i++) a[i] = in.nextLong();
        System.out.println(rec(0, target));
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int n;
vector<long long> a;

long long rec(int i, long long remain) {
    if (i == n) return remain == 0 ? 1 : 0;
    return rec(i + 1, remain) + rec(i + 1, remain - a[i]);
}

int main() {
    long long target;
    cin >> n >> target;
    a.resize(n);
    for (auto& x : a) cin >> x;
    cout << rec(0, target) << endl;
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

var n int
var a []int64

func rec(i int, remain int64) int64 {
	if i == n {
		if remain == 0 {
			return 1
		}
		return 0
	}
	return rec(i+1, remain) + rec(i+1, remain-a[i])
}

func main() {
	in := bufio.NewReader(os.Stdin)
	var target int64
	fmt.Fscan(in, &n, &target)
	a = make([]int64, n)
	for i := range a {
		fmt.Fscan(in, &a[i])
	}
	fmt.Println(rec(0, target))
}
''',
  })

# ------------------------------------------------------------------ Hoán vị theo thứ tự từ điển
X('Hoán vị theo thứ tự từ điển',
  ['Xây hoán vị từng vị trí một: ở mỗi vị trí thử lần lượt các chữ cái còn dùng được.',
   'Thử các chữ cái theo thứ tự a, b, c, ... thì các hoán vị sinh ra đã theo thứ tự từ điển; dùng mảng đếm số lần còn lại của từng chữ cái để xử lý ký tự lặp.',
   'rec(): nếu đã đủ n ký tự thì ghi lại; ngược lại với mỗi chữ cái c có cnt[c] > 0 thì giảm cnt, thêm c, gọi rec(), rồi hoàn tác (quay lui). Mỗi chữ cái chỉ thử một lần tại mỗi vị trí nên không có hoán vị trùng.'],
  'Quay lui theo từng vị trí với bảng đếm chữ cái còn lại: duyệt chữ cái tăng dần nên đầu ra tự có thứ tự từ điển, và vì lặp theo chữ cái chứ không theo vị trí nên không sinh bản trùng. Số hoán vị tối đa n! (n <= 7) và mỗi hoán vị tốn O(n), nên tổng O(n * n!).',
  r'''
import sys

s = sys.stdin.read().split()[0]
cnt = [0] * 26
for ch in s:
    cnt[ord(ch) - 97] += 1
n = len(s)
out = []
cur = []


def rec():
    if len(cur) == n:
        out.append(''.join(cur))
        return
    for c in range(26):
        if cnt[c]:
            cnt[c] -= 1
            cur.append(chr(97 + c))
            rec()
            cur.pop()
            cnt[c] += 1


rec()
print('\n'.join(out))
''',
  r'''
const s = require('fs').readFileSync(0, 'utf8').trim();
const cnt = new Array(26).fill(0);
for (const ch of s) cnt[ch.charCodeAt(0) - 97]++;
const n = s.length;
const out = [];
const cur = [];

function rec() {
  if (cur.length === n) {
    out.push(cur.join(''));
    return;
  }
  for (let c = 0; c < 26; c++) {
    if (cnt[c] > 0) {
      cnt[c]--;
      cur.push(String.fromCharCode(97 + c));
      rec();
      cur.pop();
      cnt[c]++;
    }
  }
}

rec();
console.log(out.join('\n'));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static int[] cnt = new int[26];
    static int n;
    static char[] cur;
    static StringBuilder out = new StringBuilder();

    static void rec(int pos) {
        if (pos == n) {
            out.append(cur).append('\n');
            return;
        }
        for (int c = 0; c < 26; c++) {
            if (cnt[c] > 0) {
                cnt[c]--;
                cur[pos] = (char) ('a' + c);
                rec(pos + 1);
                cnt[c]++;
            }
        }
    }

    public static void main(String[] args) {
        String s = new Scanner(System.in).next();
        n = s.length();
        cur = new char[n];
        for (char ch : s.toCharArray()) cnt[ch - 'a']++;
        rec(0);
        System.out.print(out);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int cnt[26], n;
string cur, out;

void rec() {
    if ((int)cur.size() == n) {
        out += cur + "\n";
        return;
    }
    for (int c = 0; c < 26; c++) {
        if (cnt[c] > 0) {
            cnt[c]--;
            cur.push_back('a' + c);
            rec();
            cur.pop_back();
            cnt[c]++;
        }
    }
}

int main() {
    string s;
    cin >> s;
    n = s.size();
    for (char ch : s) cnt[ch - 'a']++;
    rec();
    cout << out;
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

var cnt [26]int
var n int
var cur []byte
var out *bufio.Writer

func rec() {
	if len(cur) == n {
		out.Write(cur)
		out.WriteByte('\n')
		return
	}
	for c := 0; c < 26; c++ {
		if cnt[c] > 0 {
			cnt[c]--
			cur = append(cur, byte('a'+c))
			rec()
			cur = cur[:len(cur)-1]
			cnt[c]++
		}
	}
}

func main() {
	out = bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var s string
	fmt.Scan(&s)
	n = len(s)
	for i := 0; i < n; i++ {
		cnt[s[i]-'a']++
	}
	rec()
}
''',
  })

# ------------------------------------------------------------------ Tổ hợp có tổng bằng mục tiêu
X('Tổ hợp có tổng bằng mục tiêu',
  ['Tổ hợp không tính thứ tự, nên hãy ép các phần tử được chọn theo thứ tự không giảm để mỗi tổ hợp chỉ xuất hiện một lần.',
   'Sắp xếp các số tăng dần, rồi đệ quy rec(start, còn_lại): thử từng ứng viên i >= start; vì được dùng lại nên gọi tiếp với chính i, không phải i + 1.',
   'Khi còn_lại = 0 thì ghi tổ hợp hiện tại; khi ứng viên lớn hơn còn_lại thì dừng vòng lặp (các số sau còn lớn hơn). Duyệt theo thứ tự tăng cho ra thứ tự từ điển.'],
  'Sau khi sắp xếp, quay lui chọn dần các phần tử với chỉ số không giảm (cho phép dùng lại cùng phần tử), cắt tỉa khi phần tử vượt quá phần còn lại của tổng. Do đi theo thứ tự tăng nên các tổ hợp tự được in theo thứ tự từ điển. Số nhánh bị chặn bởi số tổ hợp và độ sâu T/min.',
  r'''
import sys

t = sys.stdin.read().split()
n, target = int(t[0]), int(t[1])
cands = sorted(map(int, t[2:2 + n]))
out = []
cur = []


def rec(start, remain):
    if remain == 0:
        out.append(' '.join(map(str, cur)))
        return
    for i in range(start, n):
        if cands[i] > remain:
            break  # các số sau còn lớn hơn
        cur.append(cands[i])
        rec(i, remain - cands[i])  # được dùng lại cùng một số
        cur.pop()


rec(0, target)
print('\n'.join(out) if out else -1)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').trim().split(/\s+/).map(Number);
const n = t[0], target = t[1];
const cands = t.slice(2, 2 + n).sort((a, b) => a - b);
const out = [];
const cur = [];

function rec(start, remain) {
  if (remain === 0) {
    out.push(cur.join(' '));
    return;
  }
  for (let i = start; i < n; i++) {
    if (cands[i] > remain) break; // các số sau còn lớn hơn
    cur.push(cands[i]);
    rec(i, remain - cands[i]); // được dùng lại cùng một số
    cur.pop();
  }
}

rec(0, target);
console.log(out.length ? out.join('\n') : '-1');
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static int n;
    static int[] cands;
    static int[] cur = new int[64];
    static StringBuilder out = new StringBuilder();

    static void rec(int start, int remain, int len) {
        if (remain == 0) {
            for (int i = 0; i < len; i++) {
                if (i > 0) out.append(' ');
                out.append(cur[i]);
            }
            out.append('\n');
            return;
        }
        for (int i = start; i < n; i++) {
            if (cands[i] > remain) break;
            cur[len] = cands[i];
            rec(i, remain - cands[i], len + 1);
        }
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        n = in.nextInt();
        int target = in.nextInt();
        cands = new int[n];
        for (int i = 0; i < n; i++) cands[i] = in.nextInt();
        Arrays.sort(cands);
        rec(0, target, 0);
        System.out.print(out.length() == 0 ? "-1\n" : out.toString());
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int n;
vector<int> cands, cur;
string out;

void rec(int start, int remain) {
    if (remain == 0) {
        for (size_t i = 0; i < cur.size(); i++) {
            if (i) out += ' ';
            out += to_string(cur[i]);
        }
        out += '\n';
        return;
    }
    for (int i = start; i < n; i++) {
        if (cands[i] > remain) break;
        cur.push_back(cands[i]);
        rec(i, remain - cands[i]);
        cur.pop_back();
    }
}

int main() {
    int target;
    cin >> n >> target;
    cands.resize(n);
    for (auto& x : cands) cin >> x;
    sort(cands.begin(), cands.end());
    rec(0, target);
    cout << (out.empty() ? "-1\n" : out);
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"sort"
	"strconv"
)

var n int
var cands, cur []int
var out *bufio.Writer
var found bool

func rec(start, remain int) {
	if remain == 0 {
		found = true
		for i, v := range cur {
			if i > 0 {
				out.WriteByte(' ')
			}
			out.WriteString(strconv.Itoa(v))
		}
		out.WriteByte('\n')
		return
	}
	for i := start; i < n; i++ {
		if cands[i] > remain {
			break
		}
		cur = append(cur, cands[i])
		rec(i, remain-cands[i])
		cur = cur[:len(cur)-1]
	}
}

func main() {
	in := bufio.NewReader(os.Stdin)
	out = bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var target int
	fmt.Fscan(in, &n, &target)
	cands = make([]int, n)
	for i := range cands {
		fmt.Fscan(in, &cands[i])
	}
	sort.Ints(cands)
	rec(0, target)
	if !found {
		fmt.Fprintln(out, -1)
	}
}
''',
  })

# ------------------------------------------------------------------ Sinh dãy ngoặc hợp lệ hai loại
X('Sinh dãy ngoặc hợp lệ hai loại',
  ['Một dãy hợp lệ được xây dần từ trái sang phải: ở mỗi bước chỉ có thể mở thêm ngoặc hoặc đóng ngoặc đang mở gần nhất.',
   'Dùng một stack lưu loại ngoặc đóng cần có. Có tối đa bốn lựa chọn theo thứ tự ASCII: "(", ")", "[", "]"; mở chỉ khi chưa đủ n cặp, đóng chỉ khi đỉnh stack đúng loại đó.',
   'rec(số_cặp_đã_mở): nếu độ dài là 2n thì ghi lại; với từng ký tự trong "()[]": mở thì đẩy ngoặc đóng tương ứng vào stack, đóng thì lấy đỉnh ra, rồi gọi đệ quy và hoàn tác. Thử theo đúng thứ tự trên thì đầu ra đã theo thứ tự từ điển.'],
  'Quay lui với stack giữ các ngoặc đang chờ đóng; mỗi vị trí thử bốn ký tự theo thứ tự ASCII và chỉ đi tiếp khi hợp lệ, nên mọi nhánh đều dẫn tới một đáp án và không cần kiểm tra lại. Số đáp án là Catalan(n) * 2^n, mỗi đáp án O(n).',
  r'''
import sys

n = int(sys.stdin.read().split()[0])
out = []
cur = []
stack = []  # các ngoặc đóng đang chờ


def rec(opened):
    if len(cur) == 2 * n:
        out.append(''.join(cur))
        return
    for ch in '()[]':
        if ch in '([':
            if opened < n:
                cur.append(ch)
                stack.append(')' if ch == '(' else ']')
                rec(opened + 1)
                stack.pop()
                cur.pop()
        elif stack and stack[-1] == ch:
            stack.pop()
            cur.append(ch)
            rec(opened)
            cur.pop()
            stack.append(ch)


rec(0)
print('\n'.join(out))
''',
  r'''
const n = Number(require('fs').readFileSync(0, 'utf8').trim());
const out = [];
const cur = [];
const stack = []; // các ngoặc đóng đang chờ

function rec(opened) {
  if (cur.length === 2 * n) {
    out.push(cur.join(''));
    return;
  }
  for (const ch of '()[]') {
    if (ch === '(' || ch === '[') {
      if (opened < n) {
        cur.push(ch);
        stack.push(ch === '(' ? ')' : ']');
        rec(opened + 1);
        stack.pop();
        cur.pop();
      }
    } else if (stack.length && stack[stack.length - 1] === ch) {
      stack.pop();
      cur.push(ch);
      rec(opened);
      cur.pop();
      stack.push(ch);
    }
  }
}

rec(0);
console.log(out.join('\n'));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static int n;
    static char[] cur;
    static char[] stack;
    static int top = 0;
    static StringBuilder out = new StringBuilder();

    static void rec(int pos, int opened) {
        if (pos == 2 * n) {
            out.append(cur).append('\n');
            return;
        }
        for (char ch : "()[]".toCharArray()) {
            if (ch == '(' || ch == '[') {
                if (opened < n) {
                    cur[pos] = ch;
                    stack[top++] = ch == '(' ? ')' : ']';
                    rec(pos + 1, opened + 1);
                    top--;
                }
            } else if (top > 0 && stack[top - 1] == ch) {
                top--;
                cur[pos] = ch;
                rec(pos + 1, opened);
                stack[top++] = ch; // khôi phục ngoặc đóng đã lấy ra
            }
        }
    }

    public static void main(String[] args) {
        n = new Scanner(System.in).nextInt();
        cur = new char[2 * n];
        stack = new char[n + 1];
        rec(0, 0);
        System.out.print(out);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int n;
string cur, out;
string stk;

void rec(int opened) {
    if ((int)cur.size() == 2 * n) {
        out += cur + "\n";
        return;
    }
    for (char ch : string("()[]")) {
        if (ch == '(' || ch == '[') {
            if (opened < n) {
                cur.push_back(ch);
                stk.push_back(ch == '(' ? ')' : ']');
                rec(opened + 1);
                stk.pop_back();
                cur.pop_back();
            }
        } else if (!stk.empty() && stk.back() == ch) {
            stk.pop_back();
            cur.push_back(ch);
            rec(opened);
            cur.pop_back();
            stk.push_back(ch);
        }
    }
}

int main() {
    cin >> n;
    rec(0);
    cout << out;
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

var n int
var cur, stack []byte
var out *bufio.Writer

func rec(opened int) {
	if len(cur) == 2*n {
		out.Write(cur)
		out.WriteByte('\n')
		return
	}
	for _, ch := range []byte("()[]") {
		if ch == '(' || ch == '[' {
			if opened < n {
				cur = append(cur, ch)
				if ch == '(' {
					stack = append(stack, ')')
				} else {
					stack = append(stack, ']')
				}
				rec(opened + 1)
				stack = stack[:len(stack)-1]
				cur = cur[:len(cur)-1]
			}
		} else if len(stack) > 0 && stack[len(stack)-1] == ch {
			stack = stack[:len(stack)-1]
			cur = append(cur, ch)
			rec(opened)
			cur = cur[:len(cur)-1]
			stack = append(stack, ch)
		}
	}
}

func main() {
	out = bufio.NewWriter(os.Stdout)
	defer out.Flush()
	fmt.Scan(&n)
	rec(0)
}
''',
  })

# ------------------------------------------------------------------ Phân hoạch chuỗi thành palindrome
X('Phân hoạch chuỗi thành palindrome',
  ['Hãy nghĩ theo "cắt mảnh đầu tiên": mảnh đầu là s[i..j] phải là palindrome, phần còn lại là bài toán nhỏ hơn.',
   'rec(i): nếu i = n thì đã cắt xong một cách; ngược lại thử mọi j từ i đến n - 1 sao cho s[i..j] là palindrome, thêm mảnh vào danh sách rồi gọi rec(j + 1).',
   'Thử j tăng dần (mảnh đầu ngắn trước) thì thứ tự đầu ra đúng yêu cầu. Chỉ đi tiếp khi mảnh là palindrome nên không nhánh nào bị phí; quay lui bằng cách bỏ mảnh vừa thêm.'],
  'Quay lui trên vị trí bắt đầu mảnh tiếp theo: thử mọi độ dài tăng dần, chỉ giữ mảnh là palindrome. Đây là cắt tỉa sớm nên chỉ duyệt đúng các cách cắt hợp lệ; số cách tối đa 2^(n-1) và mỗi cách tốn O(n), kiểm tra palindrome mỗi mảnh O(n).',
  r'''
import sys

s = sys.stdin.read().split()[0]
n = len(s)
out = []
cur = []


def rec(i):
    if i == n:
        out.append(' '.join(cur))
        return
    for j in range(i + 1, n + 1):
        piece = s[i:j]
        if piece == piece[::-1]:
            cur.append(piece)
            rec(j)
            cur.pop()


rec(0)
print('\n'.join(out))
''',
  r'''
const s = require('fs').readFileSync(0, 'utf8').trim();
const n = s.length;
const out = [];
const cur = [];

function isPal(piece) {
  return piece === [...piece].reverse().join('');
}

function rec(i) {
  if (i === n) {
    out.push(cur.join(' '));
    return;
  }
  for (let j = i + 1; j <= n; j++) {
    const piece = s.slice(i, j);
    if (isPal(piece)) {
      cur.push(piece);
      rec(j);
      cur.pop();
    }
  }
}

rec(0);
console.log(out.join('\n'));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static String s;
    static int n;
    static List<String> cur = new ArrayList<>();
    static StringBuilder out = new StringBuilder();

    static boolean isPal(int l, int r) {
        while (l < r) {
            if (s.charAt(l++) != s.charAt(r--)) return false;
        }
        return true;
    }

    static void rec(int i) {
        if (i == n) {
            out.append(String.join(" ", cur)).append('\n');
            return;
        }
        for (int j = i; j < n; j++) {
            if (isPal(i, j)) {
                cur.add(s.substring(i, j + 1));
                rec(j + 1);
                cur.remove(cur.size() - 1);
            }
        }
    }

    public static void main(String[] args) {
        s = new Scanner(System.in).next();
        n = s.length();
        rec(0);
        System.out.print(out);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

string s, out;
int n;
vector<string> cur;

bool isPal(int l, int r) {
    while (l < r) {
        if (s[l++] != s[r--]) return false;
    }
    return true;
}

void rec(int i) {
    if (i == n) {
        for (size_t k = 0; k < cur.size(); k++) {
            if (k) out += ' ';
            out += cur[k];
        }
        out += '\n';
        return;
    }
    for (int j = i; j < n; j++) {
        if (isPal(i, j)) {
            cur.push_back(s.substr(i, j - i + 1));
            rec(j + 1);
            cur.pop_back();
        }
    }
}

int main() {
    cin >> s;
    n = s.size();
    rec(0);
    cout << out;
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"strings"
)

var s string
var n int
var cur []string
var out *bufio.Writer

func isPal(l, r int) bool {
	for l < r {
		if s[l] != s[r] {
			return false
		}
		l++
		r--
	}
	return true
}

func rec(i int) {
	if i == n {
		fmt.Fprintln(out, strings.Join(cur, " "))
		return
	}
	for j := i; j < n; j++ {
		if isPal(i, j) {
			cur = append(cur, s[i:j+1])
			rec(j + 1)
			cur = cur[:len(cur)-1]
		}
	}
}

func main() {
	out = bufio.NewWriter(os.Stdout)
	defer out.Flush()
	fmt.Scan(&s)
	n = len(s)
	rec(0)
}
''',
  })

# ------------------------------------------------------------------ N quân hậu với ô bị cấm
X('N quân hậu với ô bị cấm',
  ['Mỗi hàng có đúng một quân hậu, nên hãy đặt lần lượt từng hàng và chỉ cần chọn cột cho hàng đó.',
   'Một ô (hàng r, cột c) an toàn nếu cột c, đường chéo r - c và đường chéo r + c chưa bị chiếm và ô không bị cấm. Dùng bitmask cho cột và hai đường chéo; khi sang hàng sau thì dịch chéo trái/phải một bit.',
   'rec(r, cols, d1, d2): các ô có thể đặt là mask các ô trống của hàng r bỏ đi cols | d1 | d2. Lặp qua từng bit (lowbit = x & -x), đặt quân rồi gọi rec(r + 1, cols | b, (d1 | b) << 1, (d2 | b) >> 1) và cộng kết quả.'],
  'Quay lui theo hàng với bitmask các cột và hai đường chéo bị chiếm, giao với mặt nạ ô trống của hàng. Mỗi nhánh chỉ đi tiếp với ô hợp lệ nên số nút duyệt nhỏ hơn rất nhiều so với n^n; với n = 11 chỉ khoảng vài trăm nghìn nút.',
  r'''
import sys

t = sys.stdin.read().split()
n = int(t[0])
allowed = [sum(1 << j for j, c in enumerate(row) if c == '.') for row in t[1:1 + n]]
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


print(rec(0, 0, 0, 0))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').trim().split(/\s+/);
const n = parseInt(t[0]);
const allowed = [];
for (let i = 0; i < n; i++) {
  let m = 0;
  for (let j = 0; j < n; j++) if (t[1 + i][j] === '.') m |= 1 << j;
  allowed.push(m);
}
const full = (1 << n) - 1;

function rec(r, cols, d1, d2) {
  if (r === n) return 1;
  let total = 0;
  let avail = allowed[r] & ~(cols | d1 | d2) & full;
  while (avail) {
    const bit = avail & -avail;
    avail ^= bit;
    total += rec(r + 1, cols | bit, ((d1 | bit) << 1) & full, (d2 | bit) >> 1);
  }
  return total;
}

console.log(rec(0, 0, 0, 0));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static int n, full;
    static int[] allowed;

    static long rec(int r, int cols, int d1, int d2) {
        if (r == n) return 1;
        long total = 0;
        int avail = allowed[r] & ~(cols | d1 | d2) & full;
        while (avail != 0) {
            int bit = avail & -avail;
            avail ^= bit;
            total += rec(r + 1, cols | bit, ((d1 | bit) << 1) & full, (d2 | bit) >> 1);
        }
        return total;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        n = in.nextInt();
        full = (1 << n) - 1;
        allowed = new int[n];
        for (int i = 0; i < n; i++) {
            String row = in.next();
            for (int j = 0; j < n; j++) {
                if (row.charAt(j) == '.') allowed[i] |= 1 << j;
            }
        }
        System.out.println(rec(0, 0, 0, 0));
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int n, full;
int allowed[16];

long long rec(int r, int cols, int d1, int d2) {
    if (r == n) return 1;
    long long total = 0;
    int avail = allowed[r] & ~(cols | d1 | d2) & full;
    while (avail) {
        int bit = avail & -avail;
        avail ^= bit;
        total += rec(r + 1, cols | bit, ((d1 | bit) << 1) & full, (d2 | bit) >> 1);
    }
    return total;
}

int main() {
    cin >> n;
    full = (1 << n) - 1;
    for (int i = 0; i < n; i++) {
        string row;
        cin >> row;
        for (int j = 0; j < n; j++) {
            if (row[j] == '.') allowed[i] |= 1 << j;
        }
    }
    cout << rec(0, 0, 0, 0) << endl;
}
''',
      'go': r'''
package main

import "fmt"

var n, full int
var allowed [16]int

func rec(r, cols, d1, d2 int) int {
	if r == n {
		return 1
	}
	total := 0
	avail := allowed[r] &^ (cols | d1 | d2) & full
	for avail != 0 {
		bit := avail & -avail
		avail ^= bit
		total += rec(r+1, cols|bit, ((d1|bit)<<1)&full, (d2|bit)>>1)
	}
	return total
}

func main() {
	fmt.Scan(&n)
	full = (1 << n) - 1
	for i := 0; i < n; i++ {
		var row string
		fmt.Scan(&row)
		for j := 0; j < n; j++ {
			if row[j] == '.' {
				allowed[i] |= 1 << j
			}
		}
	}
	fmt.Println(rec(0, 0, 0, 0))
}
''',
  })

# ------------------------------------------------------------------ Giải Sudoku 9x9
X('Giải Sudoku 9x9',
  ['Với mỗi ô trống, tập các chữ số có thể điền là những số chưa xuất hiện trong hàng, cột và khối của nó.',
   'Vét cạn theo thứ tự ô sẽ rất chậm với đề khó. Hãy luôn chọn ô trống có ÍT ứng viên nhất để điền trước: ô chỉ còn 0 ứng viên nghĩa là nhánh hiện tại sai, ô còn 1 ứng viên là bước bắt buộc.',
   'Giữ ba mảng bitmask cho hàng, cột, khối; ứng viên = ~(hàng | cột | khối) & 0x3FE. Đệ quy: chọn ô tốt nhất, thử từng bit, điền và gọi tiếp; nếu thất bại thì hoàn tác (quay lui). Đề có nghiệm duy nhất nên dừng ngay khi tìm được.'],
  'Quay lui với bitmask các chữ số đã dùng ở từng hàng, cột, khối và heuristic chọn ô có ít ứng viên nhất (MRV). Heuristic này cắt tỉa mạnh khiến cả các đề rất khó chỉ cần vài chục nghìn nút; mỗi nút tốn O(81) để chọn ô.',
  r'''
import sys

cells = [int(c) for c in ''.join(sys.stdin.read().split())]
rows, cols, boxes = [0] * 9, [0] * 9, [0] * 9
for i, v in enumerate(cells):
    if v:
        bit = 1 << v
        rows[i // 9] |= bit
        cols[i % 9] |= bit
        boxes[i // 27 * 3 + i % 9 // 3] |= bit


def solve():
    # chọn ô trống có ít ứng viên nhất
    best, best_mask, best_cnt = -1, 0, 10
    for i in range(81):
        if cells[i] == 0:
            m = ~(rows[i // 9] | cols[i % 9] | boxes[i // 27 * 3 + i % 9 // 3]) & 0x3FE
            c = bin(m).count('1')
            if c < best_cnt:
                best, best_mask, best_cnt = i, m, c
                if c <= 1:
                    break
    if best < 0:
        return True  # hết ô trống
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


solve()
print('\n'.join(''.join(map(str, cells[i * 9:(i + 1) * 9])) for i in range(9)))
''',
  r'''
const cells = require('fs').readFileSync(0, 'utf8').split(/\s+/).join('').split('').map(Number);
const rows = new Array(9).fill(0), cols = new Array(9).fill(0), boxes = new Array(9).fill(0);
const boxOf = (i) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
cells.forEach((v, i) => {
  if (v) {
    const bit = 1 << v;
    rows[Math.floor(i / 9)] |= bit;
    cols[i % 9] |= bit;
    boxes[boxOf(i)] |= bit;
  }
});

function popcount(x) {
  let c = 0;
  while (x) { x &= x - 1; c++; }
  return c;
}

function solve() {
  // chọn ô trống có ít ứng viên nhất
  let best = -1, bestMask = 0, bestCnt = 10;
  for (let i = 0; i < 81; i++) {
    if (cells[i] === 0) {
      const m = ~(rows[Math.floor(i / 9)] | cols[i % 9] | boxes[boxOf(i)]) & 0x3fe;
      const c = popcount(m);
      if (c < bestCnt) {
        best = i; bestMask = m; bestCnt = c;
        if (c <= 1) break;
      }
    }
  }
  if (best < 0) return true;
  if (bestCnt === 0) return false;
  const r = Math.floor(best / 9), c = best % 9, b = boxOf(best);
  for (let v = 1; v <= 9; v++) {
    const bit = 1 << v;
    if (bestMask & bit) {
      cells[best] = v; rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
      if (solve()) return true;
      cells[best] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
    }
  }
  return false;
}

solve();
const out = [];
for (let i = 0; i < 9; i++) out.push(cells.slice(i * 9, i * 9 + 9).join(''));
console.log(out.join('\n'));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static int[] cells = new int[81];
    static int[] rows = new int[9], cols = new int[9], boxes = new int[9];

    static int boxOf(int i) {
        return i / 27 * 3 + i % 9 / 3;
    }

    static boolean solve() {
        int best = -1, bestMask = 0, bestCnt = 10;
        for (int i = 0; i < 81; i++) {
            if (cells[i] == 0) {
                int m = ~(rows[i / 9] | cols[i % 9] | boxes[boxOf(i)]) & 0x3FE;
                int c = Integer.bitCount(m);
                if (c < bestCnt) {
                    best = i;
                    bestMask = m;
                    bestCnt = c;
                    if (c <= 1) break;
                }
            }
        }
        if (best < 0) return true;
        if (bestCnt == 0) return false;
        int r = best / 9, c = best % 9, b = boxOf(best);
        for (int v = 1; v <= 9; v++) {
            int bit = 1 << v;
            if ((bestMask & bit) != 0) {
                cells[best] = v;
                rows[r] |= bit;
                cols[c] |= bit;
                boxes[b] |= bit;
                if (solve()) return true;
                cells[best] = 0;
                rows[r] &= ~bit;
                cols[c] &= ~bit;
                boxes[b] &= ~bit;
            }
        }
        return false;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        for (int i = 0; i < 9; i++) {
            String line = in.next();
            for (int j = 0; j < 9; j++) cells[i * 9 + j] = line.charAt(j) - '0';
        }
        for (int i = 0; i < 81; i++) {
            if (cells[i] != 0) {
                int bit = 1 << cells[i];
                rows[i / 9] |= bit;
                cols[i % 9] |= bit;
                boxes[boxOf(i)] |= bit;
            }
        }
        solve();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 81; i++) {
            sb.append(cells[i]);
            if (i % 9 == 8) sb.append('\n');
        }
        System.out.print(sb);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int cells[81], rowsM[9], colsM[9], boxesM[9];

int boxOf(int i) { return i / 27 * 3 + i % 9 / 3; }

bool solve() {
    int best = -1, bestMask = 0, bestCnt = 10;
    for (int i = 0; i < 81; i++) {
        if (cells[i] == 0) {
            int m = ~(rowsM[i / 9] | colsM[i % 9] | boxesM[boxOf(i)]) & 0x3FE;
            int c = __builtin_popcount(m);
            if (c < bestCnt) {
                best = i;
                bestMask = m;
                bestCnt = c;
                if (c <= 1) break;
            }
        }
    }
    if (best < 0) return true;
    if (bestCnt == 0) return false;
    int r = best / 9, c = best % 9, b = boxOf(best);
    for (int v = 1; v <= 9; v++) {
        int bit = 1 << v;
        if (bestMask & bit) {
            cells[best] = v;
            rowsM[r] |= bit;
            colsM[c] |= bit;
            boxesM[b] |= bit;
            if (solve()) return true;
            cells[best] = 0;
            rowsM[r] &= ~bit;
            colsM[c] &= ~bit;
            boxesM[b] &= ~bit;
        }
    }
    return false;
}

int main() {
    for (int i = 0; i < 9; i++) {
        string line;
        cin >> line;
        for (int j = 0; j < 9; j++) cells[i * 9 + j] = line[j] - '0';
    }
    for (int i = 0; i < 81; i++) {
        if (cells[i]) {
            int bit = 1 << cells[i];
            rowsM[i / 9] |= bit;
            colsM[i % 9] |= bit;
            boxesM[boxOf(i)] |= bit;
        }
    }
    solve();
    for (int i = 0; i < 81; i++) {
        cout << cells[i];
        if (i % 9 == 8) cout << "\n";
    }
}
''',
      'go': r'''
package main

import (
	"fmt"
	"math/bits"
)

var cells [81]int
var rows, cols, boxes [9]int

func boxOf(i int) int { return i/27*3 + i%9/3 }

func solve() bool {
	best, bestMask, bestCnt := -1, 0, 10
	for i := 0; i < 81; i++ {
		if cells[i] == 0 {
			m := ^(rows[i/9] | cols[i%9] | boxes[boxOf(i)]) & 0x3FE
			c := bits.OnesCount(uint(m))
			if c < bestCnt {
				best, bestMask, bestCnt = i, m, c
				if c <= 1 {
					break
				}
			}
		}
	}
	if best < 0 {
		return true
	}
	if bestCnt == 0 {
		return false
	}
	r, c, b := best/9, best%9, boxOf(best)
	for v := 1; v <= 9; v++ {
		bit := 1 << v
		if bestMask&bit != 0 {
			cells[best] = v
			rows[r] |= bit
			cols[c] |= bit
			boxes[b] |= bit
			if solve() {
				return true
			}
			cells[best] = 0
			rows[r] &^= bit
			cols[c] &^= bit
			boxes[b] &^= bit
		}
	}
	return false
}

func main() {
	for i := 0; i < 9; i++ {
		var line string
		fmt.Scan(&line)
		for j := 0; j < 9; j++ {
			cells[i*9+j] = int(line[j] - '0')
		}
	}
	for i := 0; i < 81; i++ {
		if cells[i] != 0 {
			bit := 1 << cells[i]
			rows[i/9] |= bit
			cols[i%9] |= bit
			boxes[boxOf(i)] |= bit
		}
	}
	solve()
	for i := 0; i < 81; i++ {
		fmt.Print(cells[i])
		if i%9 == 8 {
			fmt.Println()
		}
	}
}
''',
  })

# ------------------------------------------------------------------ Tìm nhiều từ trong lưới chữ cái
X('Tìm nhiều từ trong lưới chữ cái',
  ['Tìm từng từ riêng bằng DFS trên lưới thì lặp lại rất nhiều công việc cho các từ chung tiền tố.',
   'Xây Trie (cây tiền tố) từ tất cả các từ rồi chỉ chạy DFS từ mỗi ô của lưới một lần, đi theo cạnh của Trie; nếu chữ cái ô kế tiếp không phải con của nút Trie hiện tại thì dừng ngay.',
   'DFS(r, c, nút): đi vào nút con theo chữ cái của ô, nếu nút đó kết thúc một từ thì ghi lại (rồi xóa dấu kết thúc để không ghi hai lần); đánh dấu ô đang dùng (ví dụ ký tự #), thử 4 hướng, rồi bỏ đánh dấu khi quay lui. Cuối cùng sắp xếp danh sách từ tìm được.'],
  'Trie gộp các tiền tố chung của mọi từ, DFS trên lưới đồng thời đi theo Trie và dừng khi không còn tiền tố nào khớp, nên mỗi đường đi trên lưới chỉ được thử một lần cho tất cả các từ. Đánh dấu ô đã dùng khi đệ quy và hoàn tác khi quay lui; độ phức tạp tệ nhất O(R*C*4*3^(L-1)) nhưng bị cắt tỉa rất mạnh bởi Trie.',
  r'''
import sys

t = sys.stdin.read().split()
R, C = int(t[0]), int(t[1])
grid = [list(row) for row in t[2:2 + R]]
w = int(t[2 + R])
words = t[3 + R:3 + R + w]

trie = {}
for word in words:
    node = trie
    for ch in word:
        node = node.setdefault(ch, {})
    node['$'] = word

found = []


def dfs(r, c, node):
    ch = grid[r][c]
    nxt = node.get(ch)
    if nxt is None:
        return
    if '$' in nxt:
        found.append(nxt.pop('$'))  # xóa dấu để không ghi hai lần
    grid[r][c] = '#'
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        a, b = r + dr, c + dc
        if 0 <= a < R and 0 <= b < C and grid[a][b] != '#':
            dfs(a, b, nxt)
    grid[r][c] = ch


for i in range(R):
    for j in range(C):
        dfs(i, j, trie)

found.sort()
print(len(found))
if found:
    print('\n'.join(found))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').trim().split(/\s+/);
const R = Number(t[0]), C = Number(t[1]);
const grid = t.slice(2, 2 + R).map((row) => row.split(''));
const w = Number(t[2 + R]);
const words = t.slice(3 + R, 3 + R + w);

const trie = {};
for (const word of words) {
  let node = trie;
  for (const ch of word) {
    if (!node[ch]) node[ch] = {};
    node = node[ch];
  }
  node.word = word;
}

const found = [];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function dfs(r, c, node) {
  const ch = grid[r][c];
  const nxt = node[ch];
  if (!nxt) return;
  if (nxt.word) {
    found.push(nxt.word);
    nxt.word = null; // tránh ghi hai lần
  }
  grid[r][c] = '#';
  for (const [dr, dc] of DIRS) {
    const a = r + dr, b = c + dc;
    if (a >= 0 && a < R && b >= 0 && b < C && grid[a][b] !== '#') dfs(a, b, nxt);
  }
  grid[r][c] = ch;
}

for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) dfs(i, j, trie);

found.sort();
console.log([String(found.length), ...found].join('\n'));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static class Node {
        Node[] next = new Node[26];
        String word;
    }

    static char[][] grid;
    static int rows, cols;
    static List<String> found = new ArrayList<>();
    static final int[] DR = {1, -1, 0, 0}, DC = {0, 0, 1, -1};

    static void dfs(int r, int c, Node node) {
        char ch = grid[r][c];
        Node nxt = node.next[ch - 'A'];
        if (nxt == null) return;
        if (nxt.word != null) {
            found.add(nxt.word);
            nxt.word = null; // tránh ghi hai lần
        }
        grid[r][c] = '#';
        for (int d = 0; d < 4; d++) {
            int a = r + DR[d], b = c + DC[d];
            if (a >= 0 && a < rows && b >= 0 && b < cols && grid[a][b] != '#') dfs(a, b, nxt);
        }
        grid[r][c] = ch;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        rows = in.nextInt();
        cols = in.nextInt();
        grid = new char[rows][];
        for (int i = 0; i < rows; i++) grid[i] = in.next().toCharArray();
        int w = in.nextInt();
        Node root = new Node();
        for (int k = 0; k < w; k++) {
            String word = in.next();
            Node node = root;
            for (char ch : word.toCharArray()) {
                if (node.next[ch - 'A'] == null) node.next[ch - 'A'] = new Node();
                node = node.next[ch - 'A'];
            }
            node.word = word;
        }
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) dfs(i, j, root);
        }
        Collections.sort(found);
        StringBuilder sb = new StringBuilder();
        sb.append(found.size()).append('\n');
        for (String s : found) sb.append(s).append('\n');
        System.out.print(sb);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

struct Node {
    int next[26];
    int word = -1;  // chỉ số của từ kết thúc tại nút này
    Node() { memset(next, -1, sizeof(next)); }
};

vector<Node> trie(1);
vector<string> words, found;
vector<string> grid;
int R, C;

void dfs(int r, int c, int node) {
    char ch = grid[r][c];
    int nxt = trie[node].next[ch - 'A'];
    if (nxt < 0) return;
    if (trie[nxt].word >= 0) {
        found.push_back(words[trie[nxt].word]);
        trie[nxt].word = -1;  // tránh ghi hai lần
    }
    grid[r][c] = '#';
    const int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    for (int d = 0; d < 4; d++) {
        int a = r + dr[d], b = c + dc[d];
        if (a >= 0 && a < R && b >= 0 && b < C && grid[a][b] != '#') dfs(a, b, nxt);
    }
    grid[r][c] = ch;
}

int main() {
    cin >> R >> C;
    grid.resize(R);
    for (auto& row : grid) cin >> row;
    int w;
    cin >> w;
    words.resize(w);
    for (int k = 0; k < w; k++) {
        cin >> words[k];
        int node = 0;
        for (char ch : words[k]) {
            if (trie[node].next[ch - 'A'] < 0) {
                trie[node].next[ch - 'A'] = trie.size();
                trie.emplace_back();
            }
            node = trie[node].next[ch - 'A'];
        }
        trie[node].word = k;
    }
    for (int i = 0; i < R; i++)
        for (int j = 0; j < C; j++) dfs(i, j, 0);
    sort(found.begin(), found.end());
    cout << found.size() << "\n";
    for (auto& s : found) cout << s << "\n";
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"sort"
)

type Node struct {
	next [26]*Node
	word string
	end  bool
}

var grid [][]byte
var rows, cols int
var found []string

var dr = [4]int{1, -1, 0, 0}
var dc = [4]int{0, 0, 1, -1}

func dfs(r, c int, node *Node) {
	ch := grid[r][c]
	nxt := node.next[ch-'A']
	if nxt == nil {
		return
	}
	if nxt.end {
		found = append(found, nxt.word)
		nxt.end = false // tránh ghi hai lần
	}
	grid[r][c] = '#'
	for d := 0; d < 4; d++ {
		a, b := r+dr[d], c+dc[d]
		if a >= 0 && a < rows && b >= 0 && b < cols && grid[a][b] != '#' {
			dfs(a, b, nxt)
		}
	}
	grid[r][c] = ch
}

func main() {
	in := bufio.NewReader(os.Stdin)
	fmt.Fscan(in, &rows, &cols)
	grid = make([][]byte, rows)
	for i := range grid {
		var row string
		fmt.Fscan(in, &row)
		grid[i] = []byte(row)
	}
	var w int
	fmt.Fscan(in, &w)
	root := &Node{}
	for k := 0; k < w; k++ {
		var word string
		fmt.Fscan(in, &word)
		node := root
		for i := 0; i < len(word); i++ {
			idx := word[i] - 'A'
			if node.next[idx] == nil {
				node.next[idx] = &Node{}
			}
			node = node.next[idx]
		}
		node.word = word
		node.end = true
	}
	for i := 0; i < rows; i++ {
		for j := 0; j < cols; j++ {
			dfs(i, j, root)
		}
	}
	sort.Strings(found)
	fmt.Println(len(found))
	for _, s := range found {
		fmt.Println(s)
	}
}
''',
  })

# ------------------------------------------------------------------ Chèn toán tử để đạt giá trị
X('Chèn toán tử để đạt giá trị',
  ['Hãy thử mọi cách cắt chuỗi thành các số, và giữa các số chọn +, - hoặc *; số cách tối đa 4^8 nên vét cạn có cắt tỉa là đủ.',
   'Tính giá trị khi đang duyệt: giữ val (giá trị hiện tại) và last (số hạng cuối cùng được cộng/trừ vào val) để xử lý phép nhân ưu tiên hơn. Số có nhiều chữ số không được bắt đầu bằng 0 (trừ chính "0").',
   'rec(i, biểu thức, val, last): với mỗi số cur = num[i..j]: "+" cho val + cur, last = cur; "-" cho val - cur, last = -cur; "*" cho val - last + last * cur, last = last * cur (hoàn lại số hạng cuối rồi nhân). Khi i = n và val = target thì ghi biểu thức; cuối cùng sắp xếp.'],
  'Quay lui trên cách cắt số và toán tử, nhưng thay vì tính lại cả biểu thức ta duy trì giá trị hiện tại và số hạng cuối để xử lý phép nhân đúng độ ưu tiên trong O(1). Số biểu thức tối đa khoảng 4^(n-1), mỗi biểu thức được ghi O(n); kết quả sắp xếp theo thứ tự ASCII.',
  r'''
import sys

num, target = sys.stdin.read().split()
target = int(target)
n = len(num)
out = []


def rec(i, expr, val, last):
    if i == n:
        if val == target:
            out.append(expr)
        return
    for j in range(i, n):
        if j > i and num[i] == '0':
            break  # không có số 0 ở đầu
        piece = num[i:j + 1]
        cur = int(piece)
        rec(j + 1, expr + '+' + piece, val + cur, cur)
        rec(j + 1, expr + '-' + piece, val - cur, -cur)
        # phép nhân: hoàn lại số hạng cuối rồi thay bằng tích
        rec(j + 1, expr + '*' + piece, val - last + last * cur, last * cur)


for j in range(n):
    if j > 0 and num[0] == '0':
        break
    first = int(num[:j + 1])
    rec(j + 1, num[:j + 1], first, first)

out.sort()
print(len(out))
if out:
    print('\n'.join(out))
''',
  r'''
const [num, targetStr] = require('fs').readFileSync(0, 'utf8').trim().split(/\s+/);
const target = Number(targetStr);
const n = num.length;
const out = [];

function rec(i, expr, val, last) {
  if (i === n) {
    if (val === target) out.push(expr);
    return;
  }
  for (let j = i; j < n; j++) {
    if (j > i && num[i] === '0') break; // không có số 0 ở đầu
    const piece = num.slice(i, j + 1);
    const cur = Number(piece);
    rec(j + 1, expr + '+' + piece, val + cur, cur);
    rec(j + 1, expr + '-' + piece, val - cur, -cur);
    // phép nhân: hoàn lại số hạng cuối rồi thay bằng tích
    rec(j + 1, expr + '*' + piece, val - last + last * cur, last * cur);
  }
}

for (let j = 0; j < n; j++) {
  if (j > 0 && num[0] === '0') break;
  const first = Number(num.slice(0, j + 1));
  rec(j + 1, num.slice(0, j + 1), first, first);
}

out.sort();
console.log([String(out.length), ...out].join('\n'));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    static String num;
    static long target;
    static int n;
    static List<String> out = new ArrayList<>();

    static void rec(int i, String expr, long val, long last) {
        if (i == n) {
            if (val == target) out.add(expr);
            return;
        }
        for (int j = i; j < n; j++) {
            if (j > i && num.charAt(i) == '0') break; // không có số 0 ở đầu
            String piece = num.substring(i, j + 1);
            long cur = Long.parseLong(piece);
            rec(j + 1, expr + "+" + piece, val + cur, cur);
            rec(j + 1, expr + "-" + piece, val - cur, -cur);
            // phép nhân: hoàn lại số hạng cuối rồi thay bằng tích
            rec(j + 1, expr + "*" + piece, val - last + last * cur, last * cur);
        }
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        num = in.next();
        target = in.nextLong();
        n = num.length();
        for (int j = 0; j < n; j++) {
            if (j > 0 && num.charAt(0) == '0') break;
            String first = num.substring(0, j + 1);
            long v = Long.parseLong(first);
            rec(j + 1, first, v, v);
        }
        Collections.sort(out);
        StringBuilder sb = new StringBuilder();
        sb.append(out.size()).append('\n');
        for (String s : out) sb.append(s).append('\n');
        System.out.print(sb);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

string num;
long long target;
int n;
vector<string> out;

void rec(int i, const string& expr, long long val, long long last) {
    if (i == n) {
        if (val == target) out.push_back(expr);
        return;
    }
    for (int j = i; j < n; j++) {
        if (j > i && num[i] == '0') break;  // không có số 0 ở đầu
        string piece = num.substr(i, j - i + 1);
        long long cur = stoll(piece);
        rec(j + 1, expr + "+" + piece, val + cur, cur);
        rec(j + 1, expr + "-" + piece, val - cur, -cur);
        // phép nhân: hoàn lại số hạng cuối rồi thay bằng tích
        rec(j + 1, expr + "*" + piece, val - last + last * cur, last * cur);
    }
}

int main() {
    cin >> num >> target;
    n = num.size();
    for (int j = 0; j < n; j++) {
        if (j > 0 && num[0] == '0') break;
        string first = num.substr(0, j + 1);
        long long v = stoll(first);
        rec(j + 1, first, v, v);
    }
    sort(out.begin(), out.end());
    cout << out.size() << "\n";
    for (auto& s : out) cout << s << "\n";
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"sort"
	"strconv"
)

var num string
var target int64
var n int
var out []string

func rec(i int, expr string, val, last int64) {
	if i == n {
		if val == target {
			out = append(out, expr)
		}
		return
	}
	for j := i; j < n; j++ {
		if j > i && num[i] == '0' {
			break // không có số 0 ở đầu
		}
		piece := num[i : j+1]
		cur, _ := strconv.ParseInt(piece, 10, 64)
		rec(j+1, expr+"+"+piece, val+cur, cur)
		rec(j+1, expr+"-"+piece, val-cur, -cur)
		// phép nhân: hoàn lại số hạng cuối rồi thay bằng tích
		rec(j+1, expr+"*"+piece, val-last+last*cur, last*cur)
	}
}

func main() {
	in := bufio.NewReader(os.Stdin)
	fmt.Fscan(in, &num, &target)
	n = len(num)
	for j := 0; j < n; j++ {
		if j > 0 && num[0] == '0' {
			break
		}
		first := num[:j+1]
		v, _ := strconv.ParseInt(first, 10, 64)
		rec(j+1, first, v, v)
	}
	sort.Strings(out)
	fmt.Println(len(out))
	for _, s := range out {
		fmt.Println(s)
	}
}
''',
  })
