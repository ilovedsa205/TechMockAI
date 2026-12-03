"""Gợi ý và lời giải mẫu (Python, JavaScript, Java, C++, Go) cho các bài chủ đề Toán và số học."""
from extras_arrays import X

# ---------------------------------------------------------------- EASY
X('ƯCLN và BCNN của dãy số',
  ['ƯCLN và BCNN của cả dãy có thể tính dần từng số một: kết quả của hai số đầu rồi gộp tiếp với số thứ ba, v.v.',
   'ƯCLN hai số tính bằng thuật toán Euclid: gcd(a, b) = gcd(b, a mod b). BCNN hai số liên hệ với ƯCLN qua công thức a * b = gcd(a, b) * lcm(a, b).',
   'Giữ g = ƯCLN hiện tại (bắt đầu 0) và l = BCNN hiện tại (bắt đầu 1); với mỗi x: g = gcd(g, x), l = l / gcd(l, x) * x. Chia trước rồi mới nhân để không tràn số.'],
  'Gộp dần từng phần tử: ƯCLN bằng thuật toán Euclid, BCNN bằng công thức lcm(l, x) = l / gcd(l, x) * x (chia trước khi nhân để tránh tràn 64 bit). Độ phức tạp O(n log A) với A là giá trị lớn nhất.',
  r'''
import sys
from math import gcd

data = sys.stdin.read().split()
n = int(data[0])
g, l = 0, 1
for x in map(int, data[1:n + 1]):
    g = gcd(g, x)
    l = l // gcd(l, x) * x  # chia trước, nhân sau
print(g, l)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const n = Number(data[0]);
const gcd = (a, b) => { while (b) { [a, b] = [b, a % b]; } return a; };
// BCNN có thể tới 10^18 nên dùng BigInt
let g = 0n, l = 1n;
for (let i = 1; i <= n; i++) {
  const x = BigInt(data[i]);
  g = gcd(g, x);
  l = l / gcd(l, x) * x;
}
console.log(`${g} ${l}`);
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    static long gcd(long a, long b) {
        while (b != 0) {
            long t = a % b;
            a = b;
            b = t;
        }
        return a;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long g = 0, l = 1;
        for (int i = 0; i < n; i++) {
            long x = sc.nextLong();
            g = gcd(g, x);
            l = l / gcd(l, x) * x; // chia trước, nhân sau
        }
        System.out.println(g + " " + l);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    long long g = 0, l = 1;
    for (int i = 0; i < n; i++) {
        long long x;
        scanf("%lld", &x);
        g = gcd(g, x);
        l = l / gcd(l, x) * x; // chia trước, nhân sau
    }
    printf("%lld %lld\n", g, l);
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func gcd(a, b int64) int64 {
	for b != 0 {
		a, b = b, a%b
	}
	return a
}

func main() {
	in := bufio.NewReader(os.Stdin)
	var n int
	fmt.Fscan(in, &n)
	var g, l int64 = 0, 1
	for i := 0; i < n; i++ {
		var x int64
		fmt.Fscan(in, &x)
		g = gcd(g, x)
		l = l / gcd(l, x) * x // chia trước, nhân sau
	}
	fmt.Println(g, l)
}
'''})

X('Kiểm tra số nguyên tố',
  ['Nếu x có ước d với 1 < d < x thì x cũng có ước x / d; hai ước này không thể cùng lớn hơn căn bậc hai của x.',
   'Vì vậy chỉ cần thử các ước d từ 2 đến căn bậc hai của x (điều kiện d * d <= x), gặp một ước là kết luận hợp số.',
   'Xử lý riêng x < 2 (không nguyên tố), x = 2, 3 (nguyên tố), loại số chẵn và bội của 3, rồi chỉ thử d = 5, 7, 11, 13, ... (dạng 6k - 1 và 6k + 1). Độ phức tạp O(căn x).'],
  'Một hợp số luôn có ước không vượt quá căn bậc hai của nó, nên chỉ cần thử chia đến sqrt(x). Loại trước các số chẵn và bội của 3, sau đó chỉ thử các ước dạng 6k ± 1, giảm còn khoảng sqrt(x) / 3 phép chia, đủ nhanh cho x tới 10^12.',
  r'''
import sys


def is_prime(x):
    if x < 2:
        return False
    if x < 4:
        return True
    if x % 2 == 0 or x % 3 == 0:
        return False
    i = 5
    while i * i <= x:
        if x % i == 0 or x % (i + 2) == 0:
            return False
        i += 6
    return True


data = sys.stdin.read().split()
print('\n'.join('YES' if is_prime(int(x)) else 'NO' for x in data[1:int(data[0]) + 1]))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);

function isPrime(x) {
  if (x < 2) return false;
  if (x < 4) return true;
  if (x % 2 === 0 || x % 3 === 0) return false;
  for (let i = 5; i * i <= x; i += 6) {
    if (x % i === 0 || x % (i + 2) === 0) return false;
  }
  return true;
}

const out = [];
for (let i = 1; i <= data[0]; i++) out.push(isPrime(data[i]) ? 'YES' : 'NO');
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    static boolean isPrime(long x) {
        if (x < 2) return false;
        if (x < 4) return true;
        if (x % 2 == 0 || x % 3 == 0) return false;
        for (long i = 5; i * i <= x; i += 6) {
            if (x % i == 0 || x % (i + 2) == 0) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int t = sc.nextInt();
        StringBuilder sb = new StringBuilder();
        while (t-- > 0) {
            sb.append(isPrime(sc.nextLong()) ? "YES" : "NO").append('\n');
        }
        System.out.print(sb);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

bool isPrime(long long x) {
    if (x < 2) return false;
    if (x < 4) return true;
    if (x % 2 == 0 || x % 3 == 0) return false;
    for (long long i = 5; i * i <= x; i += 6) {
        if (x % i == 0 || x % (i + 2) == 0) return false;
    }
    return true;
}

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long x;
        cin >> x;
        cout << (isPrime(x) ? "YES" : "NO") << "\n";
    }
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func isPrime(x int64) bool {
	if x < 2 {
		return false
	}
	if x < 4 {
		return true
	}
	if x%2 == 0 || x%3 == 0 {
		return false
	}
	for i := int64(5); i*i <= x; i += 6 {
		if x%i == 0 || x%(i+2) == 0 {
			return false
		}
	}
	return true
}

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var t int
	fmt.Fscan(in, &t)
	for ; t > 0; t-- {
		var x int64
		fmt.Fscan(in, &x)
		if isPrime(x) {
			fmt.Fprintln(out, "YES")
		} else {
			fmt.Fprintln(out, "NO")
		}
	}
}
'''})

X('Tổng chữ số, số đảo ngược và số đối xứng',
  ['Lấy chữ số cuối của một số bằng phép chia lấy dư cho 10, bỏ chữ số cuối bằng phép chia nguyên cho 10.',
   'Làm việc với giá trị tuyệt đối |n| rồi gắn lại dấu ở cuối. Số 0 ở cuối của n sẽ tự biến mất khi đảo vì rev * 10 + 0 vẫn giữ giá trị.',
   'Với a = |n|: lặp trong khi a > 0: d = a mod 10, tổng += d, rev = rev * 10 + d, a = a div 10. Số đối xứng khi rev = |n|. |n| <= 10^18 nên rev vẫn nằm trong 64 bit.'],
  'Tách từng chữ số bằng mod 10 và div 10, cộng dồn vào tổng và dựng số đảo rev = rev * 10 + chữ số. Số đối xứng khi số đảo bằng |n|; dấu của n được gắn lại cho số đảo ngược. Mỗi số mất O(số chữ số).',
  r'''
import sys

data = sys.stdin.read().split()
out = []
for tok in data[1:int(data[0]) + 1]:
    n = int(tok)
    a = abs(n)
    total = rev = 0
    while a:
        a, d = divmod(a, 10)
        total += d
        rev = rev * 10 + d
    out.append(f"{total} {-rev if n < 0 else rev} {'YES' if rev == abs(n) else 'NO'}")
print('\n'.join(out))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const out = [];
for (let i = 1; i <= Number(data[0]); i++) {
  // xử lý bằng chuỗi chữ số vì |n| có thể lớn hơn 2^53
  const neg = data[i][0] === '-';
  const digits = neg ? data[i].slice(1) : data[i];
  const total = [...digits].reduce((s, c) => s + Number(c), 0);
  const reversed = [...digits].reverse().join('');
  const rev = reversed.replace(/^0+(?=.)/, '');
  out.push(`${total} ${neg ? '-' : ''}${rev} ${digits === reversed ? 'YES' : 'NO'}`);
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int t = sc.nextInt();
        StringBuilder sb = new StringBuilder();
        while (t-- > 0) {
            long n = sc.nextLong();
            long a = Math.abs(n), total = 0, rev = 0;
            while (a > 0) {
                long d = a % 10;
                total += d;
                rev = rev * 10 + d;
                a /= 10;
            }
            sb.append(total).append(' ').append(n < 0 ? -rev : rev).append(' ')
              .append(rev == Math.abs(n) ? "YES" : "NO").append('\n');
        }
        System.out.print(sb);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long n;
        cin >> n;
        long long a = llabs(n), total = 0, rev = 0;
        while (a > 0) {
            int d = a % 10;
            total += d;
            rev = rev * 10 + d;
            a /= 10;
        }
        cout << total << " " << (n < 0 ? -rev : rev) << " " << (rev == llabs(n) ? "YES" : "NO") << "\n";
    }
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var t int
	fmt.Fscan(in, &t)
	for ; t > 0; t-- {
		var n int64
		fmt.Fscan(in, &n)
		a := n
		if a < 0 {
			a = -a
		}
		abs := a
		var total, rev int64
		for a > 0 {
			d := a % 10
			total += d
			rev = rev*10 + d
			a /= 10
		}
		if n < 0 {
			rev = -rev
		}
		pal := "NO"
		if rev == abs || rev == -abs {
			pal = "YES"
		}
		fmt.Fprintln(out, total, rev, pal)
	}
}
'''})

X('Số ước và tổng các ước',
  ['Ước của n đi theo cặp: nếu d là ước thì n / d cũng là ước.',
   'Chỉ cần duyệt d từ 1 đến căn bậc hai của n; mỗi ước d <= sqrt(n) cho ra hai ước d và n / d.',
   'Với mỗi d thỏa d * d <= n và n mod d = 0: nếu d * d = n thì chỉ đếm một ước (cộng d), ngược lại đếm hai ước (cộng d + n / d). Độ phức tạp O(căn n) mỗi số.'],
  'Mỗi cặp ước (d, n / d) được tìm bằng một lần duyệt d tới căn bậc hai của n, chú ý trường hợp n là số chính phương thì d = n / d chỉ tính một lần. Độ phức tạp O(căn n) cho mỗi số, với n <= 10^10 là khoảng 10^5 phép thử.',
  r'''
import sys

data = sys.stdin.read().split()
out = []
for tok in data[1:int(data[0]) + 1]:
    n = int(tok)
    cnt = total = 0
    d = 1
    while d * d <= n:
        if n % d == 0:
            e = n // d
            if d == e:
                cnt += 1
                total += d
            else:
                cnt += 2
                total += d + e
        d += 1
    out.append(f'{cnt} {total}')
print('\n'.join(out))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const out = [];
for (let i = 1; i <= data[0]; i++) {
  const n = data[i];
  let cnt = 0, total = 0;
  for (let d = 1; d * d <= n; d++) {
    if (n % d === 0) {
      const e = n / d;
      if (d === e) { cnt += 1; total += d; }
      else { cnt += 2; total += d + e; }
    }
  }
  out.push(`${cnt} ${total}`);
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int t = sc.nextInt();
        StringBuilder sb = new StringBuilder();
        while (t-- > 0) {
            long n = sc.nextLong();
            long cnt = 0, total = 0;
            for (long d = 1; d * d <= n; d++) {
                if (n % d == 0) {
                    long e = n / d;
                    if (d == e) {
                        cnt += 1;
                        total += d;
                    } else {
                        cnt += 2;
                        total += d + e;
                    }
                }
            }
            sb.append(cnt).append(' ').append(total).append('\n');
        }
        System.out.print(sb);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long n, cnt = 0, total = 0;
        cin >> n;
        for (long long d = 1; d * d <= n; d++) {
            if (n % d == 0) {
                long long e = n / d;
                if (d == e) {
                    cnt += 1;
                    total += d;
                } else {
                    cnt += 2;
                    total += d + e;
                }
            }
        }
        cout << cnt << " " << total << "\n";
    }
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var t int
	fmt.Fscan(in, &t)
	for ; t > 0; t-- {
		var n int64
		fmt.Fscan(in, &n)
		var cnt, total int64
		for d := int64(1); d*d <= n; d++ {
			if n%d == 0 {
				e := n / d
				if d == e {
					cnt++
					total += d
				} else {
					cnt += 2
					total += d + e
				}
			}
		}
		fmt.Fprintln(out, cnt, total)
	}
}
'''})

# ---------------------------------------------------------------- MEDIUM
X('Đếm số nguyên tố trong đoạn',
  ['Có tới 3000 truy vấn trên đoạn lớn, nên kiểm tra nguyên tố từng số trong mỗi truy vấn là quá chậm. Hãy xử lý trước một lần cho mọi số tới 10^6.',
   'Sàng Eratosthenes: với mỗi số nguyên tố p, đánh dấu hợp số các bội p * p, p * p + p, ... Chỉ cần xét p tới căn của giới hạn.',
   'Sau khi sàng, dựng mảng cộng dồn pre[i] = số nguyên tố trong [1, i]. Mỗi truy vấn trả lời O(1) bằng pre[r] - pre[l - 1]. Sàng mất O(N log log N).'],
  'Sàng Eratosthenes tính trước tính nguyên tố của mọi số tới 10^6 trong O(N log log N), rồi mảng cộng dồn cho phép đếm số nguyên tố trong [l, r] bằng pre[r] - pre[l - 1] ở O(1) mỗi truy vấn.',
  r'''
import sys

data = sys.stdin.read().split()
q = int(data[0])
N = 10**6
sieve = bytearray([1]) * (N + 1)
sieve[0] = sieve[1] = 0
for i in range(2, int(N**0.5) + 1):
    if sieve[i]:
        sieve[i * i::i] = bytearray(len(range(i * i, N + 1, i)))  # đánh dấu các bội của i là hợp số
pre = [0] * (N + 1)
for i in range(1, N + 1):
    pre[i] = pre[i - 1] + sieve[i]
out = []
for k in range(q):
    l, r = int(data[1 + 2 * k]), int(data[2 + 2 * k])
    out.append(pre[r] - pre[l - 1])
print('\n'.join(map(str, out)))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const N = 1000000;
const composite = new Uint8Array(N + 1);
for (let i = 2; i * i <= N; i++) {
  if (!composite[i]) for (let j = i * i; j <= N; j += i) composite[j] = 1;
}
const pre = new Int32Array(N + 1);
for (let i = 2; i <= N; i++) pre[i] = pre[i - 1] + (composite[i] ? 0 : 1);
const out = [];
for (let k = 0; k < data[0]; k++) {
  const l = data[1 + 2 * k], r = data[2 + 2 * k];
  out.push(pre[r] - pre[l - 1]);
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        final int N = 1_000_000;
        boolean[] composite = new boolean[N + 1];
        for (int i = 2; (long) i * i <= N; i++) {
            if (!composite[i]) {
                for (int j = i * i; j <= N; j += i) composite[j] = true;
            }
        }
        int[] pre = new int[N + 1];
        for (int i = 2; i <= N; i++) pre[i] = pre[i - 1] + (composite[i] ? 0 : 1);
        int q = sc.nextInt();
        StringBuilder sb = new StringBuilder();
        while (q-- > 0) {
            int l = sc.nextInt(), r = sc.nextInt();
            sb.append(pre[r] - pre[l - 1]).append('\n');
        }
        System.out.print(sb);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    const int N = 1000000;
    vector<bool> composite(N + 1, false);
    for (long long i = 2; i * i <= N; i++) {
        if (!composite[i]) {
            for (long long j = i * i; j <= N; j += i) composite[j] = true;
        }
    }
    vector<int> pre(N + 1, 0);
    for (int i = 2; i <= N; i++) pre[i] = pre[i - 1] + (composite[i] ? 0 : 1);
    int q;
    scanf("%d", &q);
    while (q--) {
        int l, r;
        scanf("%d %d", &l, &r);
        printf("%d\n", pre[r] - pre[l - 1]);
    }
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	const N = 1000000
	composite := make([]bool, N+1)
	for i := 2; i*i <= N; i++ {
		if !composite[i] {
			for j := i * i; j <= N; j += i {
				composite[j] = true
			}
		}
	}
	pre := make([]int, N+1)
	for i := 2; i <= N; i++ {
		pre[i] = pre[i-1]
		if !composite[i] {
			pre[i]++
		}
	}
	var q int
	fmt.Fscan(in, &q)
	for ; q > 0; q-- {
		var l, r int
		fmt.Fscan(in, &l, &r)
		fmt.Fprintln(out, pre[r]-pre[l-1])
	}
}
'''})

X('Lũy thừa nhanh theo modulo',
  ['Tính a^b bằng b phép nhân là không thể khi b tới 10^18; ngay cả a^b cũng là số khổng lồ. Hãy luôn lấy phần dư sau mỗi phép nhân, vì (x * y) mod m = ((x mod m) * (y mod m)) mod m.',
   'Dùng tính chất a^b = (a^(b/2))^2 khi b chẵn và a^b = a * a^(b-1) khi b lẻ, hoặc tương đương: duyệt từng bit của b.',
   'Giữ base = a mod m và result = 1 mod m. Lặp khi b > 0: nếu bit cuối của b là 1 thì result = result * base mod m; base = base * base mod m; b >>= 1. Mất O(log b) phép nhân; do m <= 10^9 nên tích hai số dư vẫn vừa trong 64 bit.'],
  'Lũy thừa nhị phân: bình phương base dần và nhân vào kết quả ở các bit 1 của b, luôn lấy mod sau mỗi phép nhân. Độ phức tạp O(log b) mỗi truy vấn; với m <= 10^9 tích hai số dư không vượt quá 10^18 nên không tràn số nguyên 64 bit. Khởi tạo result = 1 mod m để xử lý m = 1.',
  r'''
import sys

data = sys.stdin.read().split()
out = []
for i in range(int(data[0])):
    a, b, m = int(data[1 + 3 * i]), int(data[2 + 3 * i]), int(data[3 + 3 * i])
    result, base = 1 % m, a % m
    while b > 0:
        if b & 1:
            result = result * base % m
        base = base * base % m
        b >>= 1
    out.append(result)
print('\n'.join(map(str, out)))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const out = [];
for (let i = 0; i < Number(data[0]); i++) {
  // BigInt vì tích hai số dư có thể vượt 2^53
  let a = BigInt(data[1 + 3 * i]), b = BigInt(data[2 + 3 * i]);
  const m = BigInt(data[3 + 3 * i]);
  let result = 1n % m;
  a %= m;
  while (b > 0n) {
    if (b & 1n) result = result * a % m;
    a = a * a % m;
    b >>= 1n;
  }
  out.push(result.toString());
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    static long powMod(long a, long b, long m) {
        long result = 1 % m;
        a %= m;
        while (b > 0) {
            if ((b & 1) == 1) result = result * a % m;
            a = a * a % m; // m <= 1e9 nên tích < 1e18, không tràn long
            b >>= 1;
        }
        return result;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int t = sc.nextInt();
        StringBuilder sb = new StringBuilder();
        while (t-- > 0) {
            long a = sc.nextLong(), b = sc.nextLong(), m = sc.nextLong();
            sb.append(powMod(a, b, m)).append('\n');
        }
        System.out.print(sb);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

long long powMod(long long a, long long b, long long m) {
    long long result = 1 % m;
    a %= m;
    while (b > 0) {
        if (b & 1) result = result * a % m;
        a = a * a % m; // m <= 1e9 nên tích < 1e18, không tràn long long
        b >>= 1;
    }
    return result;
}

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long a, b, m;
        cin >> a >> b >> m;
        cout << powMod(a, b, m) << "\n";
    }
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func powMod(a, b, m int64) int64 {
	result := 1 % m
	a %= m
	for b > 0 {
		if b&1 == 1 {
			result = result * a % m
		}
		a = a * a % m // m <= 1e9 nên tích < 1e18, không tràn int64
		b >>= 1
	}
	return result
}

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var t int
	fmt.Fscan(in, &t)
	for ; t > 0; t-- {
		var a, b, m int64
		fmt.Fscan(in, &a, &b, &m)
		fmt.Fprintln(out, powMod(a, b, m))
	}
}
'''})

X('Phân tích thừa số nguyên tố',
  ['Chia n cho ước nhỏ nhất của nó nhiều lần cho tới khi không chia hết nữa; ước nhỏ nhất lớn hơn 1 của một số luôn là số nguyên tố.',
   'Thử d = 2, 3, 4, ... (thực tế chỉ cần 2 rồi các số lẻ): khi d chia hết n thì đếm số lần chia để được số mũ, rồi chia hết d khỏi n. Dừng khi d * d > n.',
   'Sau vòng lặp, nếu n còn lớn hơn 1 thì n chính là một thừa số nguyên tố (với số mũ 1) lớn hơn căn của giá trị ban đầu. Ghép các thừa số dạng p^k bằng " * ". Độ phức tạp O(căn n).'],
  'Thử chia lần lượt các ước d từ 2 trở lên, mỗi khi chia hết thì chia liên tục và đếm số mũ. Vì n giảm dần nên chỉ cần dừng khi d * d > n; phần còn lại nếu lớn hơn 1 là một số nguyên tố. Mỗi số mất O(căn n) phép chia.',
  r'''
import sys


def factor(n):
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
        d += 1 if d == 2 else 2  # sau 2 chỉ thử số lẻ
    if n > 1:
        parts.append(f'{n}^1')
    return ' * '.join(parts)


data = sys.stdin.read().split()
print('\n'.join(factor(int(x)) for x in data[1:int(data[0]) + 1]))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);

function factor(n) {
  if (n === 1) return '1';
  const parts = [];
  for (let d = 2; d * d <= n; d += d === 2 ? 1 : 2) {
    if (n % d === 0) {
      let e = 0;
      while (n % d === 0) { n /= d; e++; }
      parts.push(`${d}^${e}`);
    }
  }
  if (n > 1) parts.push(`${n}^1`);
  return parts.join(' * ');
}

const out = [];
for (let i = 1; i <= data[0]; i++) out.push(factor(data[i]));
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    static String factor(long n) {
        if (n == 1) return "1";
        List<String> parts = new ArrayList<>();
        for (long d = 2; d * d <= n; d += (d == 2 ? 1 : 2)) {
            if (n % d == 0) {
                int e = 0;
                while (n % d == 0) {
                    n /= d;
                    e++;
                }
                parts.add(d + "^" + e);
            }
        }
        if (n > 1) parts.add(n + "^1");
        return String.join(" * ", parts);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int t = sc.nextInt();
        StringBuilder sb = new StringBuilder();
        while (t-- > 0) sb.append(factor(sc.nextLong())).append('\n');
        System.out.print(sb);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

string factor(long long n) {
    if (n == 1) return "1";
    string res;
    for (long long d = 2; d * d <= n; d += (d == 2 ? 1 : 2)) {
        if (n % d == 0) {
            int e = 0;
            while (n % d == 0) {
                n /= d;
                e++;
            }
            if (!res.empty()) res += " * ";
            res += to_string(d) + "^" + to_string(e);
        }
    }
    if (n > 1) {
        if (!res.empty()) res += " * ";
        res += to_string(n) + "^1";
    }
    return res;
}

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long n;
        cin >> n;
        cout << factor(n) << "\n";
    }
    return 0;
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

func factor(n int64) string {
	if n == 1 {
		return "1"
	}
	var parts []string
	for d := int64(2); d*d <= n; {
		if n%d == 0 {
			e := 0
			for n%d == 0 {
				n /= d
				e++
			}
			parts = append(parts, fmt.Sprintf("%d^%d", d, e))
		}
		if d == 2 {
			d = 3
		} else {
			d += 2
		}
	}
	if n > 1 {
		parts = append(parts, fmt.Sprintf("%d^1", n))
	}
	return strings.Join(parts, " * ")
}

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var t int
	fmt.Fscan(in, &t)
	for ; t > 0; t-- {
		var n int64
		fmt.Fscan(in, &n)
		fmt.Fprintln(out, factor(n))
	}
}
'''})

X('Tổ hợp chập k theo modulo',
  ['Công thức C(n, k) = n! / (k! * (n - k)!) cho giá trị khổng lồ; ta chỉ cần kết quả theo modulo p = 10^9 + 7. Phép chia theo modulo không thực hiện trực tiếp được.',
   'Vì p là số nguyên tố, chia cho x tương đương nhân với nghịch đảo modular x^(p-2) mod p (định lý Fermat nhỏ), tính bằng lũy thừa nhanh.',
   'Tính trước fact[i] = i! mod p với i tới max n, rồi nghịch đảo giai thừa: invFact[max] = fact[max]^(p-2), invFact[i-1] = invFact[i] * i. Mỗi truy vấn: fact[n] * invFact[k] % p * invFact[n-k] % p, O(1). Tiền xử lý O(N + log p).'],
  'Tính trước giai thừa và nghịch đảo giai thừa theo modulo nguyên tố p bằng định lý Fermat nhỏ (chỉ một lần lũy thừa nhanh, các nghịch đảo còn lại suy ra bằng invFact[i-1] = invFact[i] * i). Mỗi truy vấn C(n, k) = n! * (k!)^-1 * ((n-k)!)^-1 mod p tính trong O(1); tiền xử lý O(N).',
  r'''
import sys

MOD = 10**9 + 7
data = sys.stdin.read().split()
q = int(data[0])
queries = [(int(data[1 + 2 * i]), int(data[2 + 2 * i])) for i in range(q)]
top = max(n for n, _ in queries)
fact = [1] * (top + 1)
for i in range(1, top + 1):
    fact[i] = fact[i - 1] * i % MOD
inv_fact = [1] * (top + 1)
inv_fact[top] = pow(fact[top], MOD - 2, MOD)  # định lý Fermat nhỏ
for i in range(top, 0, -1):
    inv_fact[i - 1] = inv_fact[i] * i % MOD
print('\n'.join(str(fact[n] * inv_fact[k] % MOD * inv_fact[n - k] % MOD) for n, k in queries))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const MOD = 1000000007;

// Nhân hai số < 2^30 theo modulo mà không vượt 2^53: tách số thứ hai thành 16 bit cao và 16 bit thấp
function mul(a, b) {
  return ((a * (b >>> 16)) % MOD * 65536 + a * (b & 65535)) % MOD;
}

function power(base, exp) {
  let result = 1;
  while (exp > 0) {
    if (exp & 1) result = mul(result, base);
    base = mul(base, base);
    exp = Math.floor(exp / 2);
  }
  return result;
}

const q = data[0];
let top = 0;
for (let i = 0; i < q; i++) top = Math.max(top, data[1 + 2 * i]);
const fact = new Array(top + 1).fill(1);
for (let i = 1; i <= top; i++) fact[i] = mul(fact[i - 1], i);
const invFact = new Array(top + 1).fill(1);
invFact[top] = power(fact[top], MOD - 2);
for (let i = top; i > 0; i--) invFact[i - 1] = mul(invFact[i], i);
const out = [];
for (let i = 0; i < q; i++) {
  const n = data[1 + 2 * i], k = data[2 + 2 * i];
  out.push(mul(mul(fact[n], invFact[k]), invFact[n - k]));
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    static final long MOD = 1_000_000_007L;

    static long power(long base, long exp) {
        long result = 1;
        base %= MOD;
        while (exp > 0) {
            if ((exp & 1) == 1) result = result * base % MOD;
            base = base * base % MOD;
            exp >>= 1;
        }
        return result;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int q = sc.nextInt();
        int[] ns = new int[q], ks = new int[q];
        int top = 0;
        for (int i = 0; i < q; i++) {
            ns[i] = sc.nextInt();
            ks[i] = sc.nextInt();
            top = Math.max(top, ns[i]);
        }
        long[] fact = new long[top + 1], invFact = new long[top + 1];
        fact[0] = 1;
        for (int i = 1; i <= top; i++) fact[i] = fact[i - 1] * i % MOD;
        invFact[top] = power(fact[top], MOD - 2); // định lý Fermat nhỏ
        for (int i = top; i > 0; i--) invFact[i - 1] = invFact[i] * i % MOD;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < q; i++) {
            sb.append(fact[ns[i]] * invFact[ks[i]] % MOD * invFact[ns[i] - ks[i]] % MOD).append('\n');
        }
        System.out.print(sb);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1000000007LL;

long long power(long long base, long long exp) {
    long long result = 1;
    base %= MOD;
    while (exp > 0) {
        if (exp & 1) result = result * base % MOD;
        base = base * base % MOD;
        exp >>= 1;
    }
    return result;
}

int main() {
    int q;
    scanf("%d", &q);
    vector<int> ns(q), ks(q);
    int top = 0;
    for (int i = 0; i < q; i++) {
        scanf("%d %d", &ns[i], &ks[i]);
        top = max(top, ns[i]);
    }
    vector<long long> fact(top + 1, 1), invFact(top + 1, 1);
    for (int i = 1; i <= top; i++) fact[i] = fact[i - 1] * i % MOD;
    invFact[top] = power(fact[top], MOD - 2); // định lý Fermat nhỏ
    for (int i = top; i > 0; i--) invFact[i - 1] = invFact[i] * i % MOD;
    for (int i = 0; i < q; i++) {
        printf("%lld\n", fact[ns[i]] * invFact[ks[i]] % MOD * invFact[ns[i] - ks[i]] % MOD);
    }
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

const MOD = 1000000007

func power(base, exp int64) int64 {
	result := int64(1)
	base %= MOD
	for exp > 0 {
		if exp&1 == 1 {
			result = result * base % MOD
		}
		base = base * base % MOD
		exp >>= 1
	}
	return result
}

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var q int
	fmt.Fscan(in, &q)
	ns := make([]int, q)
	ks := make([]int, q)
	top := 0
	for i := 0; i < q; i++ {
		fmt.Fscan(in, &ns[i], &ks[i])
		if ns[i] > top {
			top = ns[i]
		}
	}
	fact := make([]int64, top+1)
	invFact := make([]int64, top+1)
	fact[0] = 1
	for i := 1; i <= top; i++ {
		fact[i] = fact[i-1] * int64(i) % MOD
	}
	invFact[top] = power(fact[top], MOD-2) // định lý Fermat nhỏ
	for i := top; i > 0; i-- {
		invFact[i-1] = invFact[i] * int64(i) % MOD
	}
	for i := 0; i < q; i++ {
		fmt.Fprintln(out, fact[ns[i]]*invFact[ks[i]]%MOD*invFact[ns[i]-ks[i]]%MOD)
	}
}
'''})

# ---------------------------------------------------------------- HARD
X('Fibonacci cực lớn bằng nhân ma trận',
  ['n tới 10^18 nên không thể tính từng số hạng. Hãy biểu diễn bước chuyển từ số hạng k sang k + 1 bằng một phép nhân ma trận cố định.',
   'Với vector (F(k+1), F(k), S(k)), một bước chuyển cho (F(k+1) + F(k), F(k+1), S(k) + F(k+1)), tức là nhân với ma trận 3x3 M = [[1,1,0],[1,0,0],[1,0,1]]. Sau n bước ta có M^n nhân vector ban đầu (1, 0, 0).',
   'Tính M^n bằng lũy thừa ma trận nhị phân (bình phương dần), mọi phần tử lấy mod m sau mỗi phép nhân. F(n) và S(n) là hàng thứ hai và thứ ba của cột đầu tiên của M^n. Mỗi truy vấn O(27 * log n).'],
  'Trạng thái (F(k+1), F(k), S(k)) chuyển sang bước sau bằng ma trận cố định 3x3, nên kết quả sau n bước là M^n nhân vector (1, 0, 0). Lũy thừa ma trận nhị phân cho độ phức tạp O(27 log n) mỗi truy vấn; mọi phép nhân lấy mod m (m <= 10^9 nên tích vẫn nằm trong 64 bit).',
  r'''
import sys

data = sys.stdin.read().split()
out = []
for i in range(int(data[0])):
    n, m = int(data[1 + 2 * i]), int(data[2 + 2 * i])

    def mul(A, B):
        return [[sum(A[x][z] * B[z][y] for z in range(3)) % m for y in range(3)] for x in range(3)]

    # (F(k+1), F(k), S(k)) -> (F(k+1) + F(k), F(k+1), S(k) + F(k+1))
    M = [[1, 1, 0], [1, 0, 0], [1, 0, 1]]
    R = [[1 % m if x == y else 0 for y in range(3)] for x in range(3)]
    while n:
        if n & 1:
            R = mul(R, M)
        M = mul(M, M)
        n >>= 1
    # vector đầu (1, 0, 0) nên chỉ cần cột đầu của R
    out.append(f'{R[1][0]} {R[2][0]}')
print('\n'.join(out))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const out = [];
for (let i = 0; i < Number(data[0]); i++) {
  let n = BigInt(data[1 + 2 * i]);
  const m = BigInt(data[2 + 2 * i]);
  const mul = (A, B) => A.map((row, x) => [0, 1, 2].map((y) => (row[0] * B[0][y] + row[1] * B[1][y] + row[2] * B[2][y]) % m));
  let M = [[1n, 1n, 0n], [1n, 0n, 0n], [1n, 0n, 1n]];
  let R = [[1n % m, 0n, 0n], [0n, 1n % m, 0n], [0n, 0n, 1n % m]];
  while (n > 0n) {
    if (n & 1n) R = mul(R, M);
    M = mul(M, M);
    n >>= 1n;
  }
  out.push(`${R[1][0]} ${R[2][0]}`);
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    static long m;

    static long[][] mul(long[][] a, long[][] b) {
        long[][] c = new long[3][3];
        for (int i = 0; i < 3; i++)
            for (int j = 0; j < 3; j++) {
                long s = 0;
                for (int k = 0; k < 3; k++) s = (s + a[i][k] * b[k][j]) % m; // mỗi tích < 1e18
                c[i][j] = s;
            }
        return c;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int q = sc.nextInt();
        StringBuilder sb = new StringBuilder();
        while (q-- > 0) {
            long n = sc.nextLong();
            m = sc.nextLong();
            long[][] M = {{1, 1, 0}, {1, 0, 0}, {1, 0, 1}};
            long[][] R = new long[3][3];
            for (int i = 0; i < 3; i++) R[i][i] = 1 % m;
            while (n > 0) {
                if ((n & 1) == 1) R = mul(R, M);
                M = mul(M, M);
                n >>= 1;
            }
            sb.append(R[1][0]).append(' ').append(R[2][0]).append('\n');
        }
        System.out.print(sb);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

typedef array<array<long long, 3>, 3> Mat;
long long m;

Mat mul(const Mat& a, const Mat& b) {
    Mat c{};
    for (int i = 0; i < 3; i++)
        for (int j = 0; j < 3; j++) {
            long long s = 0;
            for (int k = 0; k < 3; k++) s = (s + a[i][k] * b[k][j]) % m; // mỗi tích < 1e18
            c[i][j] = s;
        }
    return c;
}

int main() {
    int q;
    cin >> q;
    while (q--) {
        long long n;
        cin >> n >> m;
        Mat M = {{{1, 1, 0}, {1, 0, 0}, {1, 0, 1}}};
        Mat R{};
        for (int i = 0; i < 3; i++) R[i][i] = 1 % m;
        while (n > 0) {
            if (n & 1) R = mul(R, M);
            M = mul(M, M);
            n >>= 1;
        }
        cout << R[1][0] << " " << R[2][0] << "\n";
    }
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

type Mat [3][3]int64

var m int64

func mul(a, b Mat) Mat {
	var c Mat
	for i := 0; i < 3; i++ {
		for j := 0; j < 3; j++ {
			var s int64
			for k := 0; k < 3; k++ {
				s = (s + a[i][k]*b[k][j]) % m // mỗi tích < 1e18
			}
			c[i][j] = s
		}
	}
	return c
}

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var q int
	fmt.Fscan(in, &q)
	for ; q > 0; q-- {
		var n int64
		fmt.Fscan(in, &n, &m)
		M := Mat{{1, 1, 0}, {1, 0, 0}, {1, 0, 1}}
		var R Mat
		for i := 0; i < 3; i++ {
			R[i][i] = 1 % m
		}
		for n > 0 {
			if n&1 == 1 {
				R = mul(R, M)
			}
			M = mul(M, M)
			n >>= 1
		}
		fmt.Fprintln(out, R[1][0], R[2][0])
	}
}
'''})

X('Hệ phương trình đồng dư',
  ['Hãy gộp từng cặp phương trình thành một phương trình duy nhất x ≡ r (mod L); lặp lại cho tới hết. Mỗi lần chỉ cần giải bài toán hai phương trình.',
   'Có x ≡ r1 (mod L) và x ≡ r2 (mod m): viết x = r1 + L * k, khi đó L * k ≡ r2 - r1 (mod m). Với g = gcd(L, m), phương trình có nghiệm khi và chỉ khi g chia hết r2 - r1.',
   'Chia cả hai vế cho g: (L/g) * k ≡ (r2 - r1)/g (mod m/g), hai hệ số nguyên tố cùng nhau nên k = ((r2 - r1)/g) * inv(L/g mod m/g) mod (m/g), với inv tìm bằng Euclid mở rộng. Nghiệm mới x = r1 + L * k, modulo mới là L * (m/g) = lcm(L, m).'],
  'Gộp từng phương trình vào nghiệm hiện tại x (mod L). Với g = gcd(L, m), vô nghiệm nếu g không chia hết r - x; ngược lại giải (L/g) * k ≡ (r - x)/g (mod m/g) bằng nghịch đảo modular tìm qua Euclid mở rộng, rồi cập nhật x += L * k và L = lcm(L, m). Vì BCNN tất cả modulo <= 2*10^9 nên mọi tích trung gian vừa trong 64 bit; tổng cộng O(n log m).',
  r'''
import sys


def inverse(a, m):
    """Nghịch đảo của a theo modulo m (a, m nguyên tố cùng nhau) bằng Euclid mở rộng."""
    r0, r1, s0, s1 = a, m, 1, 0
    while r1:
        q = r0 // r1
        r0, r1 = r1, r0 - q * r1
        s0, s1 = s1, s0 - q * s1
    return s0 % m


def gcd(a, b):
    while b:
        a, b = b, a % b
    return a


data = sys.stdin.read().split()
n = int(data[0])
x, L = 0, 1
for i in range(n):
    r, m = int(data[1 + 2 * i]), int(data[2 + 2 * i])
    g = gcd(L, m)
    diff = r - x
    if diff % g != 0:
        print(-1)
        sys.exit()
    m2 = m // g
    k = 0
    if m2 > 1:
        k = (diff // g) % m2 * inverse((L // g) % m2, m2) % m2
    x += L * k
    L *= m2
    x %= L
print(x)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(BigInt);
const n = Number(data[0]);
const gcd = (a, b) => { while (b) { [a, b] = [b, a % b]; } return a; };
const mod = (a, m) => ((a % m) + m) % m;

// Nghịch đảo của a theo modulo m (nguyên tố cùng nhau) bằng Euclid mở rộng
function inverse(a, m) {
  let [r0, r1, s0, s1] = [a, m, 1n, 0n];
  while (r1) {
    const q = r0 / r1;
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return mod(s0, m);
}

let x = 0n, L = 1n, ok = true;
for (let i = 0; i < n; i++) {
  const r = data[1 + 2 * i], m = data[2 + 2 * i];
  const g = gcd(L, m);
  const diff = r - x;
  if (diff % g !== 0n) { ok = false; break; }
  const m2 = m / g;
  let k = 0n;
  if (m2 > 1n) k = mod(diff / g, m2) * inverse((L / g) % m2, m2) % m2;
  x += L * k;
  L *= m2;
  x %= L;
}
console.log(ok ? String(x) : '-1');
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    static long gcd(long a, long b) {
        while (b != 0) {
            long t = a % b;
            a = b;
            b = t;
        }
        return a;
    }

    // Nghịch đảo của a theo modulo m (nguyên tố cùng nhau) bằng Euclid mở rộng
    static long inverse(long a, long m) {
        long r0 = a, r1 = m, s0 = 1, s1 = 0;
        while (r1 != 0) {
            long q = r0 / r1;
            long t = r0 - q * r1;
            r0 = r1;
            r1 = t;
            t = s0 - q * s1;
            s0 = s1;
            s1 = t;
        }
        return Math.floorMod(s0, m);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long x = 0, L = 1;
        for (int i = 0; i < n; i++) {
            long r = sc.nextLong(), m = sc.nextLong();
            long g = gcd(L, m);
            long diff = r - x;
            if (diff % g != 0) {
                System.out.println(-1);
                return;
            }
            long m2 = m / g;
            long k = 0;
            if (m2 > 1) {
                k = Math.floorMod(diff / g, m2) * inverse((L / g) % m2, m2) % m2; // cả hai thừa số < 2e9
            }
            x += L * k;
            L *= m2;
            x %= L;
        }
        System.out.println(x);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

// Nghịch đảo của a theo modulo m (nguyên tố cùng nhau) bằng Euclid mở rộng
ll inverse(ll a, ll m) {
    ll r0 = a, r1 = m, s0 = 1, s1 = 0;
    while (r1 != 0) {
        ll q = r0 / r1;
        ll t = r0 - q * r1;
        r0 = r1;
        r1 = t;
        t = s0 - q * s1;
        s0 = s1;
        s1 = t;
    }
    return ((s0 % m) + m) % m;
}

int main() {
    int n;
    cin >> n;
    ll x = 0, L = 1;
    for (int i = 0; i < n; i++) {
        ll r, m;
        cin >> r >> m;
        ll g = gcd(L, m);
        ll diff = r - x;
        if (diff % g != 0) {
            cout << -1 << "\n";
            return 0;
        }
        ll m2 = m / g;
        ll k = 0;
        if (m2 > 1) {
            k = (((diff / g) % m2 + m2) % m2) * inverse((L / g) % m2, m2) % m2; // cả hai thừa số < 2e9
        }
        x += L * k;
        L *= m2;
        x %= L;
    }
    cout << x << "\n";
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func gcd(a, b int64) int64 {
	for b != 0 {
		a, b = b, a%b
	}
	return a
}

// Nghịch đảo của a theo modulo m (nguyên tố cùng nhau) bằng Euclid mở rộng
func inverse(a, m int64) int64 {
	r0, r1, s0, s1 := a, m, int64(1), int64(0)
	for r1 != 0 {
		q := r0 / r1
		r0, r1 = r1, r0-q*r1
		s0, s1 = s1, s0-q*s1
	}
	return ((s0 % m) + m) % m
}

func main() {
	in := bufio.NewReader(os.Stdin)
	var n int
	fmt.Fscan(in, &n)
	var x, L int64 = 0, 1
	for i := 0; i < n; i++ {
		var r, m int64
		fmt.Fscan(in, &r, &m)
		g := gcd(L, m)
		diff := r - x
		if diff%g != 0 {
			fmt.Println(-1)
			return
		}
		m2 := m / g
		var k int64
		if m2 > 1 {
			k = (((diff/g)%m2+m2)%m2) * inverse((L/g)%m2, m2) % m2 // cả hai thừa số < 2e9
		}
		x += L * k
		L *= m2
		x %= L
	}
	fmt.Println(x)
}
'''})

X('Đếm cặp nguyên tố cùng nhau và tổng ƯCLN',
  ['Số cặp i < j <= n có ƯCLN bằng 1 liên quan tới hàm phi Euler: với mỗi j, có phi(j) số i <= j nguyên tố cùng nhau với j.',
   'Nếu ƯCLN(i, j) = d thì i/d và j/d nguyên tố cùng nhau và cùng <= n/d. Vậy số cặp có ƯCLN đúng bằng d chính là số cặp nguyên tố cùng nhau trong [1, n/d].',
   'Gọi C(m) = phi(2) + ... + phi(m) (số cặp i < j <= m nguyên tố cùng nhau, C(1) = 0). Khi đó đáp án thứ nhất là C(n) và tổng ƯCLN là S(n) = Σ_d d * C(n / d). Sàng phi một lần cho mọi giá trị tới max n, tính S(n) theo từng khối các d có cùng n / d để mỗi truy vấn O(căn n).'],
  'Sàng hàm phi Euler tới giá trị lớn nhất, cộng dồn được C(m) = số cặp nguyên tố cùng nhau trong [1, m]. Số cặp có ƯCLN đúng bằng d là C(n / d), nên tổng ƯCLN S(n) = Σ_d d * C(n / d); gộp các d có cùng giá trị n / d (tổng d tính bằng công thức cấp số cộng) cho mỗi truy vấn O(căn n) sau tiền xử lý O(N log log N).',
  r'''
import sys

data = sys.stdin.read().split()
q = int(data[0])
qs = list(map(int, data[1:q + 1]))
N = max(qs)
phi = list(range(N + 1))
for p in range(2, N + 1):
    if phi[p] == p:  # p nguyên tố
        for j in range(p, N + 1, p):
            phi[j] -= phi[j] // p
C = [0] * (N + 1)  # C[m] = số cặp i < j <= m nguyên tố cùng nhau
for k in range(2, N + 1):
    C[k] = C[k - 1] + phi[k]
out = []
for n in qs:
    total, d = 0, 1
    while d <= n:
        v = n // d
        hi = n // v  # mọi d trong [d, hi] cùng có n // d = v
        total += (d + hi) * (hi - d + 1) // 2 * C[v]
        d = hi + 1
    out.append(f'{C[n]} {total}')
print('\n'.join(out))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const q = data[0];
const qs = data.slice(1, q + 1);
const N = Math.max(...qs);
const phi = Array.from({ length: N + 1 }, (_, i) => i);
for (let p = 2; p <= N; p++) {
  if (phi[p] === p) { // p nguyên tố
    for (let j = p; j <= N; j += p) phi[j] -= phi[j] / p;
  }
}
const C = new Array(N + 1).fill(0); // C[m] = số cặp i < j <= m nguyên tố cùng nhau
for (let k = 2; k <= N; k++) C[k] = C[k - 1] + phi[k];
const out = [];
for (const n of qs) {
  let total = 0, d = 1;
  while (d <= n) {
    const v = Math.floor(n / d);
    const hi = Math.floor(n / v); // mọi d trong [d, hi] cùng có n / d = v
    total += ((d + hi) * (hi - d + 1) / 2) * C[v];
    d = hi + 1;
  }
  out.push(`${C[n]} ${total}`);
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int q = sc.nextInt();
        int[] qs = new int[q];
        int N = 1;
        for (int i = 0; i < q; i++) {
            qs[i] = sc.nextInt();
            N = Math.max(N, qs[i]);
        }
        int[] phi = new int[N + 1];
        for (int i = 0; i <= N; i++) phi[i] = i;
        for (int p = 2; p <= N; p++) {
            if (phi[p] == p) { // p nguyên tố
                for (int j = p; j <= N; j += p) phi[j] -= phi[j] / p;
            }
        }
        long[] C = new long[N + 1]; // C[m] = số cặp i < j <= m nguyên tố cùng nhau
        for (int k = 2; k <= N; k++) C[k] = C[k - 1] + phi[k];
        StringBuilder sb = new StringBuilder();
        for (int n : qs) {
            long total = 0;
            for (long d = 1; d <= n; ) {
                long v = n / d;
                long hi = n / v; // mọi d trong [d, hi] cùng có n / d = v
                total += (d + hi) * (hi - d + 1) / 2 * C[(int) v];
                d = hi + 1;
            }
            sb.append(C[n]).append(' ').append(total).append('\n');
        }
        System.out.print(sb);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

int main() {
    int q;
    scanf("%d", &q);
    vector<int> qs(q);
    int N = 1;
    for (int i = 0; i < q; i++) {
        scanf("%d", &qs[i]);
        N = max(N, qs[i]);
    }
    vector<int> phi(N + 1);
    iota(phi.begin(), phi.end(), 0);
    for (int p = 2; p <= N; p++) {
        if (phi[p] == p) { // p nguyên tố
            for (int j = p; j <= N; j += p) phi[j] -= phi[j] / p;
        }
    }
    vector<ll> C(N + 1, 0); // C[m] = số cặp i < j <= m nguyên tố cùng nhau
    for (int k = 2; k <= N; k++) C[k] = C[k - 1] + phi[k];
    for (int n : qs) {
        ll total = 0;
        for (ll d = 1; d <= n;) {
            ll v = n / d;
            ll hi = n / v; // mọi d trong [d, hi] cùng có n / d = v
            total += (d + hi) * (hi - d + 1) / 2 * C[v];
            d = hi + 1;
        }
        printf("%lld %lld\n", C[n], total);
    }
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var q int
	fmt.Fscan(in, &q)
	qs := make([]int, q)
	N := 1
	for i := range qs {
		fmt.Fscan(in, &qs[i])
		if qs[i] > N {
			N = qs[i]
		}
	}
	phi := make([]int, N+1)
	for i := range phi {
		phi[i] = i
	}
	for p := 2; p <= N; p++ {
		if phi[p] == p { // p nguyên tố
			for j := p; j <= N; j += p {
				phi[j] -= phi[j] / p
			}
		}
	}
	C := make([]int64, N+1) // C[m] = số cặp i < j <= m nguyên tố cùng nhau
	for k := 2; k <= N; k++ {
		C[k] = C[k-1] + int64(phi[k])
	}
	for _, n := range qs {
		var total int64
		for d := 1; d <= n; {
			v := n / d
			hi := n / v // mọi d trong [d, hi] cùng có n / d = v
			total += int64(d+hi) * int64(hi-d+1) / 2 * C[v]
			d = hi + 1
		}
		fmt.Fprintln(out, C[n], total)
	}
}
'''})

X('Đếm số không chia hết cho tập số cho trước',
  ['Đếm trực tiếp các số không chia hết cho cả k số rất khó; ngược lại, số lượng số chia hết cho một số a bất kỳ trong [1, n] là n / a (chia nguyên) rất dễ tính.',
   'Áp dụng bao hàm - loại trừ: đáp án = Σ trên mọi tập con T của {a_i} của (-1)^|T| * (số x <= n chia hết cho BCNN của T) = Σ (-1)^|T| * floor(n / lcm(T)), tập rỗng có lcm = 1.',
   'Duyệt tập con bằng DFS, giữ BCNN hiện tại. Khi thêm a, tính step = l / gcd(l, a); nếu step > n / a thì BCNN mới vượt n (và mọi tập chứa nó đều đóng góp 0 nên cắt nhánh, đồng thời tránh tràn số). Tối đa 2^18 tập con.'],
  'Bao hàm - loại trừ trên 2^k tập con: tổng các (-1)^|T| * floor(n / lcm(T)). BCNN được cập nhật dần bằng lcm = l / gcd(l, a) * a; nếu l / gcd(l, a) > n / a thì BCNN vượt n nên cả nhánh đóng góp 0 và cắt đi, nhờ đó không bao giờ tràn 64 bit. Độ phức tạp O(2^k log) trong trường hợp xấu nhất.',
  r'''
import sys
from math import gcd

data = sys.stdin.read().split()
n, k = int(data[0]), int(data[1])
a = list(map(int, data[2:2 + k]))
total = n


def dfs(start, l, sign):
    """sign là dấu của tập con hiện tại; thêm một phần tử đổi dấu."""
    global total
    for j in range(start, k):
        step = l // gcd(l, a[j])
        if step > n // a[j]:  # BCNN mới > n: nhánh này đóng góp 0
            continue
        nl = step * a[j]
        total -= sign * (n // nl)
        dfs(j + 1, nl, -sign)


dfs(0, 1, 1)
print(total)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const n = BigInt(data[0]);
const k = Number(data[1]);
const a = data.slice(2, 2 + k).map(BigInt);
const gcd = (x, y) => { while (y) { [x, y] = [y, x % y]; } return x; };
let total = n;

// sign là dấu của tập con hiện tại; thêm một phần tử đổi dấu
function dfs(start, l, sign) {
  for (let j = start; j < k; j++) {
    const step = l / gcd(l, a[j]);
    if (step > n / a[j]) continue; // BCNN mới > n: nhánh này đóng góp 0
    const nl = step * a[j];
    total -= sign * (n / nl);
    dfs(j + 1, nl, -sign);
  }
}

dfs(0, 1n, 1n);
console.log(String(total));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    static long n, total;
    static long[] a;

    static long gcd(long x, long y) {
        while (y != 0) {
            long t = x % y;
            x = y;
            y = t;
        }
        return x;
    }

    // sign là dấu của tập con hiện tại; thêm một phần tử đổi dấu
    static void dfs(int start, long l, long sign) {
        for (int j = start; j < a.length; j++) {
            long step = l / gcd(l, a[j]);
            if (step > n / a[j]) continue; // BCNN mới > n: nhánh này đóng góp 0
            long nl = step * a[j];
            total -= sign * (n / nl);
            dfs(j + 1, nl, -sign);
        }
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        n = sc.nextLong();
        int k = sc.nextInt();
        a = new long[k];
        for (int i = 0; i < k; i++) a[i] = sc.nextLong();
        total = n;
        dfs(0, 1, 1);
        System.out.println(total);
    }
}
''',
       'cpp': r'''
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

ll n, total_;
vector<ll> a;

// sign là dấu của tập con hiện tại; thêm một phần tử đổi dấu
void dfs(int start, ll l, ll sign) {
    for (int j = start; j < (int)a.size(); j++) {
        ll step = l / gcd(l, a[j]);
        if (step > n / a[j]) continue; // BCNN mới > n: nhánh này đóng góp 0
        ll nl = step * a[j];
        total_ -= sign * (n / nl);
        dfs(j + 1, nl, -sign);
    }
}

int main() {
    int k;
    cin >> n >> k;
    a.resize(k);
    for (auto& x : a) cin >> x;
    total_ = n;
    dfs(0, 1, 1);
    cout << total_ << "\n";
    return 0;
}
''',
       'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

var (
	n     int64
	total int64
	a     []int64
)

func gcd(x, y int64) int64 {
	for y != 0 {
		x, y = y, x%y
	}
	return x
}

// sign là dấu của tập con hiện tại; thêm một phần tử đổi dấu
func dfs(start int, l, sign int64) {
	for j := start; j < len(a); j++ {
		step := l / gcd(l, a[j])
		if step > n/a[j] { // BCNN mới > n: nhánh này đóng góp 0
			continue
		}
		nl := step * a[j]
		total -= sign * (n / nl)
		dfs(j+1, nl, -sign)
	}
}

func main() {
	in := bufio.NewReader(os.Stdin)
	var k int
	fmt.Fscan(in, &n, &k)
	a = make([]int64, k)
	for i := range a {
		fmt.Fscan(in, &a[i])
	}
	total = n
	dfs(0, 1, 1)
	fmt.Println(total)
}
'''})
