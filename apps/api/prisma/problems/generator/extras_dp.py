"""Hints and sample solutions (5 languages) for the dynamic-programming problems, keyed by problem title."""
from extras_arrays import X

# ------------------------------------------------------------------ Đếm cách leo cầu thang 1, 2 hoặc 3 bậc
X('Đếm cách leo cầu thang 1, 2 hoặc 3 bậc',
  ['Hãy nghĩ xem bước cuối cùng có thể là bước nào: nhảy lên từ đâu để tới bậc n?',
   'Gọi f(i) là số cách tới bậc i. Bước cuối là 1, 2 hoặc 3 bậc nên f(i) được tạo từ các f nhỏ hơn.',
   'f(i) = f(i-1) + f(i-2) + f(i-3), với f(0) = 1 và f của chỉ số âm bằng 0; nhớ lấy modulo ở mỗi bước. Chỉ cần giữ 3 giá trị gần nhất.'],
  'Số cách tới bậc i bằng tổng số cách tới ba bậc ngay trước nó (bước cuối dài 1, 2 hoặc 3), nên f(i) = f(i-1) + f(i-2) + f(i-3) với f(0) = 1. Chỉ cần ba biến luân phiên và lấy modulo mỗi bước nên độ phức tạp O(n) thời gian, O(1) bộ nhớ.',
  r'''
n = int(input())
MOD = 10**9 + 7
# a, b, c = f(i-3), f(i-2), f(i-1); ban đầu f(0) = 1, f(âm) = 0
a, b, c = 0, 0, 1
for _ in range(n):
    a, b, c = b, c, (a + b + c) % MOD
print(c)
''',
  r'''
const n = parseInt(require('fs').readFileSync(0, 'utf8'));
const MOD = 1000000007;
let a = 0, b = 0, c = 1;
for (let i = 0; i < n; i++) {
  [a, b, c] = [b, c, (a + b + c) % MOD];
}
console.log(c);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        final long MOD = 1_000_000_007L;
        long a = 0, b = 0, c = 1; // f(i-3), f(i-2), f(i-1)
        for (int i = 0; i < n; i++) {
            long next = (a + b + c) % MOD;
            a = b;
            b = c;
            c = next;
        }
        System.out.println(c);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    const long long MOD = 1'000'000'007;
    long long a = 0, b = 0, c = 1; // f(i-3), f(i-2), f(i-1)
    for (int i = 0; i < n; i++) {
        long long next = (a + b + c) % MOD;
        a = b;
        b = c;
        c = next;
    }
    cout << c << endl;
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
	var n int
	fmt.Fscan(in, &n)
	const mod = 1_000_000_007
	a, b, c := 0, 0, 1 // f(i-3), f(i-2), f(i-1)
	for i := 0; i < n; i++ {
		a, b, c = b, c, (a+b+c)%mod
	}
	fmt.Println(c)
}
''',
  })

# ------------------------------------------------------------------ Tổng đường đi lớn nhất trong tam giác số
X('Tổng đường đi lớn nhất trong tam giác số',
  ['Thử tính tổng lớn nhất từ một ô đi xuống đáy: nó phụ thuộc vào đâu?',
   'Giá trị tốt nhất từ ô (i, j) bằng chính ô đó cộng với giá trị tốt nhất của một trong hai ô con bên dưới.',
   'Đi từ hàng cuối lên: best[j] = a[r][j] + max(best[j], best[j+1]). Dùng một mảng một chiều ghi đè dần, đáp án là best[0].'],
  'Gọi best(i, j) là tổng lớn nhất khi đi từ ô (i, j) xuống đáy: best(i, j) = a[i][j] + max(best(i+1, j), best(i+1, j+1)). Tính từ hàng cuối lên đỉnh chỉ cần một mảng một chiều, độ phức tạp O(n^2) thời gian và O(n) bộ nhớ.',
  r'''
import sys

data = sys.stdin.read().split()
n = int(data[0])
vals = list(map(int, data[1:]))
rows = [vals[i * (i + 1) // 2:(i + 1) * (i + 2) // 2] for i in range(n)]
best = rows[-1][:]  # best[j]: tổng lớn nhất từ ô j của hàng hiện tại xuống đáy
for r in range(n - 2, -1, -1):
    best = [rows[r][j] + max(best[j], best[j + 1]) for j in range(r + 1)]
print(best[0])
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const rows = [];
let pos = 1;
for (let i = 0; i < n; i++) {
  rows.push(data.slice(pos, pos + i + 1));
  pos += i + 1;
}
let best = rows[n - 1].slice();
for (let r = n - 2; r >= 0; r--) {
  best = rows[r].map((v, j) => v + Math.max(best[j], best[j + 1]));
}
console.log(best[0]);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long[][] tri = new long[n][];
        for (int i = 0; i < n; i++) {
            tri[i] = new long[i + 1];
            for (int j = 0; j <= i; j++) tri[i][j] = Long.parseLong(st.nextToken());
        }
        long[] best = tri[n - 1].clone();
        for (int r = n - 2; r >= 0; r--) {
            for (int j = 0; j <= r; j++) {
                best[j] = tri[r][j] + Math.max(best[j], best[j + 1]);
            }
        }
        System.out.println(best[0]);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<vector<long long>> tri(n);
    for (int i = 0; i < n; i++) {
        tri[i].resize(i + 1);
        for (auto& x : tri[i]) cin >> x;
    }
    vector<long long> best = tri[n - 1];
    for (int r = n - 2; r >= 0; r--) {
        for (int j = 0; j <= r; j++) best[j] = tri[r][j] + max(best[j], best[j + 1]);
    }
    cout << best[0] << endl;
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
	var n int
	fmt.Fscan(in, &n)
	tri := make([][]int, n)
	for i := range tri {
		tri[i] = make([]int, i+1)
		for j := range tri[i] {
			fmt.Fscan(in, &tri[i][j])
		}
	}
	best := append([]int{}, tri[n-1]...)
	for r := n - 2; r >= 0; r-- {
		for j := 0; j <= r; j++ {
			best[j] = tri[r][j] + max(best[j], best[j+1])
		}
	}
	fmt.Println(best[0])
}
''',
  })

# ------------------------------------------------------------------ Tổng không kề nhau lớn nhất
X('Tổng không kề nhau lớn nhất',
  ['Xét phần tử cuối cùng: hoặc ta chọn nó, hoặc không chọn. Mỗi trường hợp dẫn tới bài toán nhỏ hơn.',
   'Nếu chọn a[i] thì không được chọn a[i-1], nên tổng là a[i] + best(i-2); nếu bỏ a[i] thì tổng là best(i-1).',
   'best(i) = max(best(i-1), best(i-2) + a[i]). Chỉ cần nhớ hai giá trị gần nhất nên dùng O(1) bộ nhớ.'],
  'Gọi best(i) là tổng lớn nhất xét i phần tử đầu: hoặc bỏ phần tử i (best(i-1)), hoặc chọn nó và cộng với best(i-2). Công thức best(i) = max(best(i-1), best(i-2) + a[i]) chạy trong O(n) thời gian, O(1) bộ nhớ.',
  r'''
import sys

data = sys.stdin.read().split()
n = int(data[0])
a = list(map(int, data[1:n + 1]))
prev2, prev1 = 0, 0  # best(i-2), best(i-1)
for x in a:
    prev2, prev1 = prev1, max(prev1, prev2 + x)
print(prev1)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
let prev2 = 0, prev1 = 0;
for (let i = 1; i <= n; i++) {
  [prev2, prev1] = [prev1, Math.max(prev1, prev2 + data[i])];
}
console.log(prev1);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long prev2 = 0, prev1 = 0;
        for (int i = 0; i < n; i++) {
            long x = Long.parseLong(st.nextToken());
            long cur = Math.max(prev1, prev2 + x);
            prev2 = prev1;
            prev1 = cur;
        }
        System.out.println(prev1);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long prev2 = 0, prev1 = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        long long cur = max(prev1, prev2 + x);
        prev2 = prev1;
        prev1 = cur;
    }
    cout << prev1 << endl;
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
	var n int
	fmt.Fscan(in, &n)
	var prev2, prev1 int64
	for i := 0; i < n; i++ {
		var x int64
		fmt.Fscan(in, &x)
		prev2, prev1 = prev1, max(prev1, prev2+x)
	}
	fmt.Println(prev1)
}
''',
  })

# ------------------------------------------------------------------ Chi phí tối thiểu leo cầu thang
X('Chi phí tối thiểu leo cầu thang',
  ['Đích nằm ngay sau bậc cuối, tới đó từ bậc n-1 hoặc bậc n-2. Hãy định nghĩa trạng thái là chi phí tối thiểu để tới một vị trí.',
   'Gọi dp[i] là chi phí tối thiểu để đứng tại vị trí i mà chưa trả tiền bậc i. Vị trí i đến từ i-1 (trả cost[i-1]) hoặc i-2 (trả cost[i-2]).',
   'dp[0] = dp[1] = 0 (được chọn bắt đầu ở bậc 0 hoặc 1), dp[i] = min(dp[i-1] + cost[i-1], dp[i-2] + cost[i-2]); đáp án là dp[n].'],
  'dp[i] là chi phí nhỏ nhất để tới vị trí i (chưa trả tiền bậc i): dp[i] = min(dp[i-1] + cost[i-1], dp[i-2] + cost[i-2]) với dp[0] = dp[1] = 0. Đáp án là dp[n]; chỉ cần hai biến nên O(n) thời gian, O(1) bộ nhớ.',
  r'''
import sys

data = sys.stdin.read().split()
n = int(data[0])
cost = list(map(int, data[1:n + 1]))
a, b = 0, 0  # dp[i-2], dp[i-1]
for i in range(2, n + 1):
    a, b = b, min(b + cost[i - 1], a + cost[i - 2])
print(b)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const cost = data.slice(1, n + 1);
let a = 0, b = 0;
for (let i = 2; i <= n; i++) {
  [a, b] = [b, Math.min(b + cost[i - 1], a + cost[i - 2])];
}
console.log(b);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long[] cost = new long[n];
        for (int i = 0; i < n; i++) cost[i] = Long.parseLong(st.nextToken());
        long a = 0, b = 0; // dp[i-2], dp[i-1]
        for (int i = 2; i <= n; i++) {
            long cur = Math.min(b + cost[i - 1], a + cost[i - 2]);
            a = b;
            b = cur;
        }
        System.out.println(b);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> cost(n);
    for (auto& c : cost) cin >> c;
    long long a = 0, b = 0; // dp[i-2], dp[i-1]
    for (int i = 2; i <= n; i++) {
        long long cur = min(b + cost[i - 1], a + cost[i - 2]);
        a = b;
        b = cur;
    }
    cout << b << endl;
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
	var n int
	fmt.Fscan(in, &n)
	cost := make([]int, n)
	for i := range cost {
		fmt.Fscan(in, &cost[i])
	}
	a, b := 0, 0 // dp[i-2], dp[i-1]
	for i := 2; i <= n; i++ {
		a, b = b, min(b+cost[i-1], a+cost[i-2])
	}
	fmt.Println(b)
}
''',
  })

# ------------------------------------------------------------------ Số đồng xu ít nhất để đổi tiền
X('Số đồng xu ít nhất để đổi tiền',
  ['Chọn đồng lớn nhất trước (tham lam) có thể sai, ví dụ mệnh giá 1, 3, 4 và số tiền 6. Hãy xét mọi lựa chọn cho đồng xu cuối cùng.',
   'Gọi dp[x] là số đồng ít nhất để tạo đúng x. Nếu dùng một đồng mệnh giá c thì phần còn lại là x - c.',
   'dp[0] = 0, dp[x] = 1 + min(dp[x - c]) với mọi c <= x; dùng giá trị vô cực cho trạng thái không tạo được. Đáp án -1 nếu dp[S] vẫn là vô cực. O(k * S).'],
  'dp[x] = số đồng ít nhất tạo đúng x, dp[x] = 1 + min(dp[x - c]) trên mọi mệnh giá c <= x, dp[0] = 0, trạng thái không tới được là vô cực. Độ phức tạp O(k * S) thời gian, O(S) bộ nhớ; tham lam không đúng với hệ mệnh giá bất kỳ.',
  r'''
import sys

data = sys.stdin.read().split()
k, S = int(data[0]), int(data[1])
coins = list(map(int, data[2:2 + k]))
INF = S + 1
dp = [0] + [INF] * S
for c in coins:
    for x in range(c, S + 1):
        if dp[x - c] + 1 < dp[x]:
            dp[x] = dp[x - c] + 1
print(dp[S] if dp[S] < INF else -1)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const k = data[0], S = data[1];
const INF = S + 1;
const dp = new Array(S + 1).fill(INF);
dp[0] = 0;
for (let i = 0; i < k; i++) {
  const c = data[2 + i];
  for (let x = c; x <= S; x++) {
    if (dp[x - c] + 1 < dp[x]) dp[x] = dp[x - c] + 1;
  }
}
console.log(dp[S] < INF ? dp[S] : -1);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int k = Integer.parseInt(st.nextToken());
        int S = Integer.parseInt(st.nextToken());
        int[] coins = new int[k];
        for (int i = 0; i < k; i++) coins[i] = Integer.parseInt(st.nextToken());
        int INF = S + 1;
        int[] dp = new int[S + 1];
        Arrays.fill(dp, INF);
        dp[0] = 0;
        for (int c : coins) {
            for (int x = c; x <= S; x++) {
                dp[x] = Math.min(dp[x], dp[x - c] + 1);
            }
        }
        System.out.println(dp[S] < INF ? dp[S] : -1);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int k, S;
    cin >> k >> S;
    vector<int> coins(k);
    for (auto& c : coins) cin >> c;
    const int INF = S + 1;
    vector<int> dp(S + 1, INF);
    dp[0] = 0;
    for (int c : coins) {
        for (int x = c; x <= S; x++) dp[x] = min(dp[x], dp[x - c] + 1);
    }
    cout << (dp[S] < INF ? dp[S] : -1) << endl;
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
	var k, S int
	fmt.Fscan(in, &k, &S)
	inf := S + 1
	dp := make([]int, S+1)
	for i := 1; i <= S; i++ {
		dp[i] = inf
	}
	for i := 0; i < k; i++ {
		var c int
		fmt.Fscan(in, &c)
		for x := c; x <= S; x++ {
			dp[x] = min(dp[x], dp[x-c]+1)
		}
	}
	if dp[S] < inf {
		fmt.Println(dp[S])
	} else {
		fmt.Println(-1)
	}
}
''',
  })

# ------------------------------------------------------------------ Độ dài dãy con tăng dài nhất
X('Độ dài dãy con tăng dài nhất',
  ['Cách O(n^2): dp[i] là độ dài dãy tăng dài nhất kết thúc tại i, xét mọi j < i có a[j] < a[i]. Với n lớn hơn bạn cần cách nhanh hơn.',
   'Với mỗi độ dài L, chỉ cần nhớ giá trị kết thúc NHỎ NHẤT có thể của một dãy tăng độ dài L; mảng các giá trị này luôn tăng dần.',
   'Duyệt từng x: tìm bằng chặt nhị phân vị trí đầu tiên trong mảng tails có giá trị >= x rồi ghi đè, nếu không có thì thêm vào cuối. Đáp án là độ dài tails. O(n log n).'],
  'Giữ mảng tails, trong đó tails[L] là giá trị cuối nhỏ nhất của một dãy tăng độ dài L + 1; mảng này tăng dần nên với mỗi phần tử dùng chặt nhị phân (lower bound) để ghi đè hoặc nối thêm. Độ dài mảng tails là đáp án, độ phức tạp O(n log n) thời gian, O(n) bộ nhớ.',
  r'''
import sys
from bisect import bisect_left

data = sys.stdin.read().split()
n = int(data[0])
tails = []
for x in map(int, data[1:n + 1]):
    i = bisect_left(tails, x)  # tăng ngặt nên dùng lower bound
    if i == len(tails):
        tails.append(x)
    else:
        tails[i] = x
print(len(tails))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const tails = [];
for (let t = 1; t <= n; t++) {
  const x = data[t];
  let lo = 0, hi = tails.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (tails[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  tails[lo] = x;
}
console.log(tails.length);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int[] tails = new int[n];
        int len = 0;
        for (int t = 0; t < n; t++) {
            int x = Integer.parseInt(st.nextToken());
            int lo = 0, hi = len;
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (tails[mid] < x) lo = mid + 1;
                else hi = mid;
            }
            tails[lo] = x;
            if (lo == len) len++;
        }
        System.out.println(len);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> tails;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        auto it = lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) tails.push_back(x);
        else *it = x;
    }
    cout << tails.size() << endl;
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

func main() {
	in := bufio.NewReader(os.Stdin)
	var n int
	fmt.Fscan(in, &n)
	tails := []int{}
	for i := 0; i < n; i++ {
		var x int
		fmt.Fscan(in, &x)
		pos := sort.SearchInts(tails, x) // vị trí đầu tiên có giá trị >= x
		if pos == len(tails) {
			tails = append(tails, x)
		} else {
			tails[pos] = x
		}
	}
	fmt.Println(len(tails))
}
''',
  })

# ------------------------------------------------------------------ Độ dài dãy con chung dài nhất
X('Độ dài dãy con chung dài nhất',
  ['Xét hai ký tự cuối của hai tiền tố. Nếu chúng bằng nhau thì sao? Nếu khác nhau thì sao?',
   'Gọi dp[i][j] là đáp án cho i ký tự đầu của s và j ký tự đầu của t. Nếu s[i] = t[j] thì ghép cặp chúng, còn nếu không thì bỏ đi một trong hai ký tự.',
   'dp[i][j] = dp[i-1][j-1] + 1 khi s[i] = t[j], ngược lại max(dp[i-1][j], dp[i][j-1]). Mỗi hàng chỉ phụ thuộc hàng trước nên có thể dùng hai hàng. O(|s| * |t|).'],
  'dp[i][j] là độ dài LCS của i ký tự đầu của s và j ký tự đầu của t: nếu hai ký tự cuối bằng nhau thì dp[i-1][j-1] + 1, ngược lại max(dp[i-1][j], dp[i][j-1]). Độ phức tạp O(|s| * |t|) thời gian, tối ưu còn O(|t|) bộ nhớ bằng cách giữ hai hàng.',
  r'''
import sys

s, t = sys.stdin.read().split()[:2]
prev = [0] * (len(t) + 1)
for ch in s:
    cur = [0] * (len(t) + 1)
    for j, ct in enumerate(t, 1):
        if ch == ct:
            cur[j] = prev[j - 1] + 1
        else:
            cur[j] = max(prev[j], cur[j - 1])
    prev = cur
print(prev[-1])
''',
  r'''
const [s, t] = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
let prev = new Array(t.length + 1).fill(0);
for (let i = 0; i < s.length; i++) {
  const cur = new Array(t.length + 1).fill(0);
  for (let j = 1; j <= t.length; j++) {
    cur[j] = s[i] === t[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
  }
  prev = cur;
}
console.log(prev[t.length]);
''',
  alt={
      'java': r'''
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String s = br.readLine().trim();
        String t = br.readLine().trim();
        int m = t.length();
        int[] prev = new int[m + 1];
        for (int i = 0; i < s.length(); i++) {
            int[] cur = new int[m + 1];
            for (int j = 1; j <= m; j++) {
                if (s.charAt(i) == t.charAt(j - 1)) cur[j] = prev[j - 1] + 1;
                else cur[j] = Math.max(prev[j], cur[j - 1]);
            }
            prev = cur;
        }
        System.out.println(prev[m]);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    string s, t;
    cin >> s >> t;
    int m = t.size();
    vector<int> prev(m + 1, 0), cur(m + 1, 0);
    for (char ch : s) {
        for (int j = 1; j <= m; j++) {
            cur[j] = (ch == t[j - 1]) ? prev[j - 1] + 1 : max(prev[j], cur[j - 1]);
        }
        swap(prev, cur);
    }
    cout << prev[m] << endl;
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
	var s, t string
	fmt.Fscan(in, &s, &t)
	m := len(t)
	prev := make([]int, m+1)
	cur := make([]int, m+1)
	for i := 0; i < len(s); i++ {
		for j := 1; j <= m; j++ {
			if s[i] == t[j-1] {
				cur[j] = prev[j-1] + 1
			} else {
				cur[j] = max(prev[j], cur[j-1])
			}
		}
		prev, cur = cur, prev
	}
	fmt.Println(prev[m])
}
''',
  })

# ------------------------------------------------------------------ Số đường đi trong lưới có vật cản
X('Số đường đi trong lưới có vật cản',
  ['Robot chỉ đi phải hoặc xuống, vậy để tới một ô thì trước đó nó phải ở ô nào?',
   'Số đường tới ô (i, j) bằng số đường tới ô phía trên cộng số đường tới ô bên trái; ô vật cản thì có 0 đường.',
   'ways[i][j] = 0 nếu là "#", ways[0][0] = 1, còn lại ways[i-1][j] + ways[i][j-1] (mod 1e9+7). Có thể dùng một mảng một chiều cho cả hàng. O(R * C).'],
  'ways[i][j] là số đường tới ô (i, j): bằng 0 nếu là vật cản, ngược lại bằng ways[i-1][j] + ways[i][j-1] modulo 1e9+7, ways[0][0] = 1. Chỉ cần giữ một hàng nên O(R * C) thời gian, O(C) bộ nhớ.',
  r'''
import sys

MOD = 10**9 + 7
data = sys.stdin.read().split()
R, C = int(data[0]), int(data[1])
grid = data[2:2 + R]
row = [0] * C  # row[j]: số đường tới ô (hàng hiện tại, cột j)
for i in range(R):
    for j in range(C):
        if grid[i][j] == '#':
            row[j] = 0
        elif i == 0 and j == 0:
            row[j] = 1
        else:
            # row[j] đang giữ giá trị của hàng trên, row[j-1] là ô bên trái ở hàng này
            row[j] = ((row[j] if i else 0) + (row[j - 1] if j else 0)) % MOD
print(row[C - 1])
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const R = parseInt(data[0]), C = parseInt(data[1]);
const MOD = 1000000007;
const row = new Array(C).fill(0);
for (let i = 0; i < R; i++) {
  const line = data[2 + i];
  for (let j = 0; j < C; j++) {
    if (line[j] === '#') row[j] = 0;
    else if (i === 0 && j === 0) row[j] = 1;
    else row[j] = ((i ? row[j] : 0) + (j ? row[j - 1] : 0)) % MOD;
  }
}
console.log(row[C - 1]);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int R = Integer.parseInt(st.nextToken());
        int C = Integer.parseInt(st.nextToken());
        final long MOD = 1_000_000_007L;
        long[] row = new long[C];
        for (int i = 0; i < R; i++) {
            String line = st.nextToken();
            for (int j = 0; j < C; j++) {
                if (line.charAt(j) == '#') row[j] = 0;
                else if (i == 0 && j == 0) row[j] = 1;
                else row[j] = ((i > 0 ? row[j] : 0) + (j > 0 ? row[j - 1] : 0)) % MOD;
            }
        }
        System.out.println(row[C - 1]);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int R, C;
    cin >> R >> C;
    const long long MOD = 1'000'000'007;
    vector<long long> row(C, 0);
    for (int i = 0; i < R; i++) {
        string line;
        cin >> line;
        for (int j = 0; j < C; j++) {
            if (line[j] == '#') row[j] = 0;
            else if (i == 0 && j == 0) row[j] = 1;
            else row[j] = ((i > 0 ? row[j] : 0) + (j > 0 ? row[j - 1] : 0)) % MOD;
        }
    }
    cout << row[C - 1] << endl;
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
	var r, c int
	fmt.Fscan(in, &r, &c)
	const mod = 1_000_000_007
	row := make([]int, c)
	for i := 0; i < r; i++ {
		var line string
		fmt.Fscan(in, &line)
		for j := 0; j < c; j++ {
			if line[j] == '#' {
				row[j] = 0
			} else if i == 0 && j == 0 {
				row[j] = 1
			} else {
				up, left := 0, 0
				if i > 0 {
					up = row[j]
				}
				if j > 0 {
					left = row[j-1]
				}
				row[j] = (up + left) % mod
			}
		}
	}
	fmt.Println(row[c-1])
}
''',
  })

# ------------------------------------------------------------------ Cái túi 0/1 với sức chứa cực lớn
X('Cái túi 0/1 với sức chứa cực lớn',
  ['Bảng dp theo khối lượng (0..W) quá lớn vì W tới 4*10^9. Nhưng giá trị mỗi món rất nhỏ, tổng giá trị tối đa chỉ khoảng 10^4.',
   'Hãy đảo vai trò: gọi least[v] là khối lượng NHỎ NHẤT để mang đúng tổng giá trị v (vô cực nếu không thể).',
   'Với mỗi món (w, v), duyệt x từ tổng giá trị xuống v: least[x] = min(least[x], least[x - v] + w). Đáp án là v lớn nhất có least[v] <= W. O(n * tổng giá trị).'],
  'Vì W rất lớn còn tổng giá trị nhỏ nên đảo bảng: least[v] là khối lượng nhỏ nhất để đạt đúng tổng giá trị v, cập nhật kiểu cái túi 0/1 (duyệt v giảm dần). Đáp án là v lớn nhất mà least[v] <= W, độ phức tạp O(n * sum(v)).',
  r'''
import sys

data = sys.stdin.read().split()
n, W = int(data[0]), int(data[1])
items = [(int(data[2 + 2 * i]), int(data[3 + 2 * i])) for i in range(n)]
total = sum(v for _, v in items)
INF = float('inf')
least = [0] + [INF] * total  # least[v]: khối lượng nhỏ nhất để đạt đúng giá trị v
for w, v in items:
    for x in range(total, v - 1, -1):  # giảm dần để mỗi món chỉ dùng một lần
        if least[x - v] + w < least[x]:
            least[x] = least[x - v] + w
print(max(v for v in range(total + 1) if least[v] <= W))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0], W = data[1];
let total = 0;
for (let i = 0; i < n; i++) total += data[3 + 2 * i];
const least = new Array(total + 1).fill(Infinity);
least[0] = 0;
for (let i = 0; i < n; i++) {
  const w = data[2 + 2 * i], v = data[3 + 2 * i];
  for (let x = total; x >= v; x--) {
    if (least[x - v] + w < least[x]) least[x] = least[x - v] + w;
  }
}
let best = 0;
for (let v = 0; v <= total; v++) if (least[v] <= W) best = v;
console.log(best);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long W = Long.parseLong(st.nextToken());
        long[] w = new long[n];
        int[] v = new int[n];
        int total = 0;
        for (int i = 0; i < n; i++) {
            w[i] = Long.parseLong(st.nextToken());
            v[i] = Integer.parseInt(st.nextToken());
            total += v[i];
        }
        long INF = Long.MAX_VALUE / 4;
        long[] least = new long[total + 1];
        Arrays.fill(least, INF);
        least[0] = 0;
        for (int i = 0; i < n; i++) {
            for (int x = total; x >= v[i]; x--) {
                least[x] = Math.min(least[x], least[x - v[i]] + w[i]);
            }
        }
        int best = 0;
        for (int val = 0; val <= total; val++) if (least[val] <= W) best = val;
        System.out.println(best);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long W;
    cin >> n >> W;
    vector<long long> w(n);
    vector<int> v(n);
    int total = 0;
    for (int i = 0; i < n; i++) {
        cin >> w[i] >> v[i];
        total += v[i];
    }
    const long long INF = LLONG_MAX / 4;
    vector<long long> least(total + 1, INF);
    least[0] = 0;
    for (int i = 0; i < n; i++) {
        for (int x = total; x >= v[i]; x--) least[x] = min(least[x], least[x - v[i]] + w[i]);
    }
    int best = 0;
    for (int val = 0; val <= total; val++) if (least[val] <= W) best = val;
    cout << best << endl;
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
	var n int
	var W int64
	fmt.Fscan(in, &n, &W)
	w := make([]int64, n)
	v := make([]int, n)
	total := 0
	for i := 0; i < n; i++ {
		fmt.Fscan(in, &w[i], &v[i])
		total += v[i]
	}
	const inf = int64(1) << 60
	least := make([]int64, total+1)
	for i := 1; i <= total; i++ {
		least[i] = inf
	}
	for i := 0; i < n; i++ {
		for x := total; x >= v[i]; x-- {
			least[x] = min(least[x], least[x-v[i]]+w[i])
		}
	}
	best := 0
	for val := 0; val <= total; val++ {
		if least[val] <= W {
			best = val
		}
	}
	fmt.Println(best)
}
''',
  })

# ------------------------------------------------------------------ Khoảng cách chỉnh sửa có chi phí
X('Khoảng cách chỉnh sửa có chi phí',
  ['Xét hai ký tự cuối của hai tiền tố s[1..i] và t[1..j]. Có những cách nào để "khớp" chúng với nhau?',
   'Gọi dp[i][j] là chi phí biến i ký tự đầu của s thành j ký tự đầu của t. Các lựa chọn: xóa s[i], chèn t[j], hoặc thay s[i] bằng t[j] (miễn phí nếu hai ký tự đã bằng nhau).',
   'dp[i][0] = i * cd, dp[0][j] = j * ci; dp[i][j] = min(dp[i-1][j] + cd, dp[i][j-1] + ci, dp[i-1][j-1] + (0 nếu bằng nhau, cr nếu khác)). Chỉ cần hai hàng. O(|s| * |t|).'],
  'dp[i][j] là chi phí nhỏ nhất biến i ký tự đầu của s thành j ký tự đầu của t, lấy min của ba thao tác (xóa, chèn, thay hoặc giữ nguyên nếu ký tự bằng nhau); biên là dp[i][0] = i * cd và dp[0][j] = j * ci. Độ phức tạp O(|s| * |t|) thời gian, O(|t|) bộ nhớ với hai hàng.',
  r'''
import sys

data = sys.stdin.read().split()
ci, cd, cr = int(data[0]), int(data[1]), int(data[2])
s, t = data[3], data[4]
prev = [j * ci for j in range(len(t) + 1)]  # biến chuỗi rỗng thành t[:j]
for i in range(1, len(s) + 1):
    cur = [i * cd] + [0] * len(t)
    for j in range(1, len(t) + 1):
        if s[i - 1] == t[j - 1]:
            cur[j] = prev[j - 1]
        else:
            cur[j] = min(prev[j - 1] + cr, prev[j] + cd, cur[j - 1] + ci)
    prev = cur
print(prev[-1])
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const ci = parseInt(data[0]), cd = parseInt(data[1]), cr = parseInt(data[2]);
const s = data[3], t = data[4];
let prev = Array.from({ length: t.length + 1 }, (_, j) => j * ci);
for (let i = 1; i <= s.length; i++) {
  const cur = new Array(t.length + 1).fill(0);
  cur[0] = i * cd;
  for (let j = 1; j <= t.length; j++) {
    if (s[i - 1] === t[j - 1]) cur[j] = prev[j - 1];
    else cur[j] = Math.min(prev[j - 1] + cr, prev[j] + cd, cur[j - 1] + ci);
  }
  prev = cur;
}
console.log(prev[t.length]);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int ci = Integer.parseInt(st.nextToken());
        int cd = Integer.parseInt(st.nextToken());
        int cr = Integer.parseInt(st.nextToken());
        String s = st.nextToken();
        String t = st.nextToken();
        int m = t.length();
        int[] prev = new int[m + 1];
        for (int j = 0; j <= m; j++) prev[j] = j * ci;
        for (int i = 1; i <= s.length(); i++) {
            int[] cur = new int[m + 1];
            cur[0] = i * cd;
            for (int j = 1; j <= m; j++) {
                if (s.charAt(i - 1) == t.charAt(j - 1)) {
                    cur[j] = prev[j - 1];
                } else {
                    cur[j] = Math.min(prev[j - 1] + cr, Math.min(prev[j] + cd, cur[j - 1] + ci));
                }
            }
            prev = cur;
        }
        System.out.println(prev[m]);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int ci, cd, cr;
    string s, t;
    cin >> ci >> cd >> cr >> s >> t;
    int n = s.size(), m = t.size();
    vector<int> prev(m + 1), cur(m + 1);
    for (int j = 0; j <= m; j++) prev[j] = j * ci;
    for (int i = 1; i <= n; i++) {
        cur[0] = i * cd;
        for (int j = 1; j <= m; j++) {
            if (s[i - 1] == t[j - 1]) cur[j] = prev[j - 1];
            else cur[j] = min({prev[j - 1] + cr, prev[j] + cd, cur[j - 1] + ci});
        }
        swap(prev, cur);
    }
    cout << prev[m] << endl;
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
	var ci, cd, cr int
	var s, t string
	fmt.Fscan(in, &ci, &cd, &cr, &s, &t)
	m := len(t)
	prev := make([]int, m+1)
	cur := make([]int, m+1)
	for j := 0; j <= m; j++ {
		prev[j] = j * ci
	}
	for i := 1; i <= len(s); i++ {
		cur[0] = i * cd
		for j := 1; j <= m; j++ {
			if s[i-1] == t[j-1] {
				cur[j] = prev[j-1]
			} else {
				cur[j] = min(prev[j-1]+cr, prev[j]+cd, cur[j-1]+ci)
			}
		}
		prev, cur = cur, prev
	}
	fmt.Println(prev[m])
}
''',
  })

# ------------------------------------------------------------------ Nhân chuỗi ma trận với chi phí nhỏ nhất
X('Nhân chuỗi ma trận với chi phí nhỏ nhất',
  ['Tích A_i ... A_j cuối cùng luôn được tính bằng cách nhân hai nhóm liên tiếp. Hãy thử mọi vị trí chia.',
   'Gọi dp[i][j] là chi phí nhỏ nhất để nhân các ma trận i..j. Nếu chia tại k thì hai nửa là i..k và k+1..j, cộng thêm chi phí nhân hai ma trận kết quả: p[i-1] * p[k] * p[j].',
   'dp[i][i] = 0; dp[i][j] = min theo k của dp[i][k] + dp[k+1][j] + p[i-1]*p[k]*p[j]. Điền bảng theo độ dài đoạn tăng dần. O(n^3) thời gian, O(n^2) bộ nhớ.'],
  'Quy hoạch động theo đoạn: dp[i][j] là chi phí nhỏ nhất nhân các ma trận i..j, thử mọi điểm chia k và cộng chi phí ghép hai nửa p[i-1]*p[k]*p[j]. Điền bảng theo độ dài đoạn tăng dần, độ phức tạp O(n^3) thời gian, O(n^2) bộ nhớ.',
  r'''
import sys

data = sys.stdin.read().split()
n = int(data[0])
p = list(map(int, data[1:n + 2]))
# dp[i][j] (0-based, ma trận i..j): chi phí nhỏ nhất để nhân các ma trận i..j
dp = [[0] * n for _ in range(n)]
for length in range(2, n + 1):
    for i in range(n - length + 1):
        j = i + length - 1
        best = float('inf')
        for k in range(i, j):
            cost = dp[i][k] + dp[k + 1][j] + p[i] * p[k + 1] * p[j + 1]
            if cost < best:
                best = cost
        dp[i][j] = best
print(dp[0][n - 1])
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const p = data.slice(1, n + 2);
const dp = Array.from({ length: n }, () => new Array(n).fill(0));
for (let len = 2; len <= n; len++) {
  for (let i = 0; i + len - 1 < n; i++) {
    const j = i + len - 1;
    let best = Infinity;
    for (let k = i; k < j; k++) {
      const cost = dp[i][k] + dp[k + 1][j] + p[i] * p[k + 1] * p[j + 1];
      if (cost < best) best = cost;
    }
    dp[i][j] = best;
  }
}
console.log(String(dp[0][n - 1]));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long[] p = new long[n + 1];
        for (int i = 0; i <= n; i++) p[i] = Long.parseLong(st.nextToken());
        long[][] dp = new long[n][n];
        for (int len = 2; len <= n; len++) {
            for (int i = 0; i + len - 1 < n; i++) {
                int j = i + len - 1;
                long best = Long.MAX_VALUE;
                for (int k = i; k < j; k++) {
                    best = Math.min(best, dp[i][k] + dp[k + 1][j] + p[i] * p[k + 1] * p[j + 1]);
                }
                dp[i][j] = best;
            }
        }
        System.out.println(dp[0][n - 1]);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> p(n + 1);
    for (auto& x : p) cin >> x;
    vector<vector<long long>> dp(n, vector<long long>(n, 0));
    for (int len = 2; len <= n; len++) {
        for (int i = 0; i + len - 1 < n; i++) {
            int j = i + len - 1;
            long long best = LLONG_MAX;
            for (int k = i; k < j; k++) {
                best = min(best, dp[i][k] + dp[k + 1][j] + p[i] * p[k + 1] * p[j + 1]);
            }
            dp[i][j] = best;
        }
    }
    cout << dp[0][n - 1] << endl;
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"math"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	var n int
	fmt.Fscan(in, &n)
	p := make([]int64, n+1)
	for i := range p {
		fmt.Fscan(in, &p[i])
	}
	dp := make([][]int64, n)
	for i := range dp {
		dp[i] = make([]int64, n)
	}
	for length := 2; length <= n; length++ {
		for i := 0; i+length-1 < n; i++ {
			j := i + length - 1
			best := int64(math.MaxInt64)
			for k := i; k < j; k++ {
				best = min(best, dp[i][k]+dp[k+1][j]+p[i]*p[k+1]*p[j+1])
			}
			dp[i][j] = best
		}
	}
	fmt.Println(dp[0][n-1])
}
''',
  })

# ------------------------------------------------------------------ Chu trình qua mọi thành phố ngắn nhất
X('Chu trình qua mọi thành phố ngắn nhất',
  ['n chỉ tối đa 12, nên có thể mã hóa tập thành phố đã thăm bằng một mặt nạ bit (2^12 = 4096 tập). Thử mọi hoán vị (11!) thì quá chậm.',
   'Gọi dp[mask][i] là chi phí nhỏ nhất đi từ thành phố 0, đi qua đúng các thành phố trong mask và đang đứng ở i. Chuyển sang thành phố j chưa thăm: dp[mask | 1<<j][j] = dp[mask][i] + d[i][j].',
   'Khởi tạo dp[1][0] = 0; đáp án là min theo i của dp[toàn bộ][i] + d[i][0]. Chú ý trường hợp n = 1 (đáp án 0). O(2^n * n^2).'],
  'Quy hoạch động bitmask: dp[mask][i] là chi phí nhỏ nhất đi từ thành phố 0 qua đúng tập mask và đang ở i, chuyển tiếp sang thành phố j chưa thăm. Đáp án là min của dp[tất cả][i] + d[i][0], độ phức tạp O(2^n * n^2) thời gian và O(2^n * n) bộ nhớ.',
  r'''
import sys

data = sys.stdin.read().split()
n = int(data[0])
d = [[int(data[1 + i * n + j]) for j in range(n)] for i in range(n)]
if n == 1:
    print(0)
    sys.exit()
INF = float('inf')
full = 1 << n
dp = [[INF] * n for _ in range(full)]  # dp[mask][i]: đã đi qua tập mask (luôn chứa 0), đang ở i
dp[1][0] = 0
for mask in range(1, full, 2):
    row = dp[mask]
    for i in range(n):
        cur = row[i]
        if cur == INF:
            continue
        for j in range(1, n):
            if mask >> j & 1:
                continue
            nm = mask | 1 << j
            if cur + d[i][j] < dp[nm][j]:
                dp[nm][j] = cur + d[i][j]
print(min(dp[full - 1][i] + d[i][0] for i in range(1, n)))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const d = (i, j) => data[1 + i * n + j];
if (n === 1) {
  console.log(0);
} else {
  const INF = 1e9;
  const full = 1 << n;
  const dp = new Int32Array(full * n).fill(INF); // dp[mask * n + i]
  dp[1 * n + 0] = 0;
  for (let mask = 1; mask < full; mask += 2) {
    for (let i = 0; i < n; i++) {
      const cur = dp[mask * n + i];
      if (cur >= INF) continue;
      for (let j = 1; j < n; j++) {
        if ((mask >> j) & 1) continue;
        const idx = (mask | (1 << j)) * n + j;
        const v = cur + d(i, j);
        if (v < dp[idx]) dp[idx] = v;
      }
    }
  }
  let ans = INF;
  for (let i = 1; i < n; i++) ans = Math.min(ans, dp[(full - 1) * n + i] + d(i, 0));
  console.log(ans);
}
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int[][] d = new int[n][n];
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++) d[i][j] = Integer.parseInt(st.nextToken());
        if (n == 1) {
            System.out.println(0);
            return;
        }
        final int INF = 1_000_000_000;
        int full = 1 << n;
        int[][] dp = new int[full][n];
        for (int[] row : dp) Arrays.fill(row, INF);
        dp[1][0] = 0;
        for (int mask = 1; mask < full; mask += 2) {
            for (int i = 0; i < n; i++) {
                if (dp[mask][i] >= INF) continue;
                for (int j = 1; j < n; j++) {
                    if ((mask >> j & 1) == 1) continue;
                    int nm = mask | (1 << j);
                    dp[nm][j] = Math.min(dp[nm][j], dp[mask][i] + d[i][j]);
                }
            }
        }
        int ans = INF;
        for (int i = 1; i < n; i++) ans = Math.min(ans, dp[full - 1][i] + d[i][0]);
        System.out.println(ans);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<vector<int>> d(n, vector<int>(n));
    for (auto& row : d)
        for (auto& x : row) cin >> x;
    if (n == 1) {
        cout << 0 << endl;
        return 0;
    }
    const int INF = 1e9;
    int full = 1 << n;
    vector<vector<int>> dp(full, vector<int>(n, INF));
    dp[1][0] = 0;
    for (int mask = 1; mask < full; mask += 2) {
        for (int i = 0; i < n; i++) {
            if (dp[mask][i] >= INF) continue;
            for (int j = 1; j < n; j++) {
                if (mask >> j & 1) continue;
                int nm = mask | (1 << j);
                dp[nm][j] = min(dp[nm][j], dp[mask][i] + d[i][j]);
            }
        }
    }
    int ans = INF;
    for (int i = 1; i < n; i++) ans = min(ans, dp[full - 1][i] + d[i][0]);
    cout << ans << endl;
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
	var n int
	fmt.Fscan(in, &n)
	d := make([][]int, n)
	for i := range d {
		d[i] = make([]int, n)
		for j := range d[i] {
			fmt.Fscan(in, &d[i][j])
		}
	}
	if n == 1 {
		fmt.Println(0)
		return
	}
	const inf = 1_000_000_000
	full := 1 << n
	dp := make([][]int, full)
	for m := range dp {
		dp[m] = make([]int, n)
		for i := range dp[m] {
			dp[m][i] = inf
		}
	}
	dp[1][0] = 0
	for mask := 1; mask < full; mask += 2 {
		for i := 0; i < n; i++ {
			if dp[mask][i] >= inf {
				continue
			}
			for j := 1; j < n; j++ {
				if mask>>j&1 == 1 {
					continue
				}
				nm := mask | 1<<j
				dp[nm][j] = min(dp[nm][j], dp[mask][i]+d[i][j])
			}
		}
	}
	ans := inf
	for i := 1; i < n; i++ {
		ans = min(ans, dp[full-1][i]+d[i][0])
	}
	fmt.Println(ans)
}
''',
  })
