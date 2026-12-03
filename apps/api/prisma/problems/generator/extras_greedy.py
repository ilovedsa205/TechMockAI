"""Gợi ý và lời giải mẫu (5 ngôn ngữ) cho chủ đề Tham lam và lịch trình, khóa theo tên bài."""
from extras_arrays import X

JS_HEAP = r'''
// Min-heap nhị phân tối giản
class MinHeap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  top() { return this.a[0]; }
  push(x) {
    const a = this.a;
    a.push(x);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p] <= a[i]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        let m = i;
        const l = 2 * i + 1, r = l + 1;
        if (l < a.length && a[l] < a[m]) m = l;
        if (r < a.length && a[r] < a[m]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}
'''

GO_HEAP = r'''
// IntHeap là min-heap các số nguyên 64 bit
type IntHeap []int64

func (h IntHeap) Len() int            { return len(h) }
func (h IntHeap) Less(i, j int) bool  { return h[i] < h[j] }
func (h IntHeap) Swap(i, j int)       { h[i], h[j] = h[j], h[i] }
func (h *IntHeap) Push(x any)         { *h = append(*h, x.(int64)) }
func (h *IntHeap) Pop() any {
	old := *h
	x := old[len(old)-1]
	*h = old[:len(old)-1]
	return x
}
'''

# ------------------------------------------------------------------ EASY
X('Chọn nhiều hoạt động nhất',
  ['Nếu chọn một hoạt động thì những hoạt động nào bị loại? Thử nghĩ xem nên giữ lại hoạt động có tính chất gì để còn nhiều chỗ cho các hoạt động sau.',
   'Chọn hoạt động kết thúc sớm nhất có thể: nó để lại nhiều thời gian trống nhất cho phần còn lại. Hoạt động bắt đầu sớm nhất hay ngắn nhất không đảm bảo điều này.',
   'Sắp xếp theo thời điểm kết thúc tăng dần, duyệt lần lượt và nhận hoạt động nào có s >= thời điểm kết thúc của hoạt động vừa chọn. Nhớ dùng >= vì được bắt đầu đúng lúc kết thúc.'],
  'Sắp xếp theo thời điểm kết thúc rồi chọn tham lam: hoạt động kết thúc sớm nhất luôn nằm trong một nghiệm tối ưu (đổi chỗ hoạt động đầu của nghiệm bất kỳ bằng nó không làm xấu đi). Độ phức tạp O(n log n) cho bước sắp xếp.',
  r'''
import sys

data = sys.stdin.read().split()
n = int(data[0])
# lưu (kết thúc, bắt đầu) để sắp xếp theo kết thúc
acts = sorted((int(data[2 + 2 * i]), int(data[1 + 2 * i])) for i in range(n))
count, last_end = 0, -1
for end, start in acts:
    if start >= last_end:
        count += 1
        last_end = end
print(count)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const acts = [];
for (let i = 0; i < n; i++) acts.push([data[2 + 2 * i], data[1 + 2 * i]]); // [kết thúc, bắt đầu]
acts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
let count = 0, lastEnd = -1;
for (const [end, start] of acts) {
  if (start >= lastEnd) {
    count++;
    lastEnd = end;
  }
}
console.log(count);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int[][] acts = new int[n][2];
        for (int i = 0; i < n; i++) {
            acts[i][0] = Integer.parseInt(st.nextToken()); // bắt đầu
            acts[i][1] = Integer.parseInt(st.nextToken()); // kết thúc
        }
        Arrays.sort(acts, (a, b) -> Integer.compare(a[1], b[1]));
        int count = 0, lastEnd = -1;
        for (int[] act : acts) {
            if (act[0] >= lastEnd) {
                count++;
                lastEnd = act[1];
            }
        }
        System.out.println(count);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<pair<int, int>> acts(n);  // (kết thúc, bắt đầu)
    for (auto& [end, start] : acts) cin >> start >> end;
    sort(acts.begin(), acts.end());
    int count = 0, lastEnd = -1;
    for (auto& [end, start] : acts) {
        if (start >= lastEnd) {
            count++;
            lastEnd = end;
        }
    }
    cout << count << "\n";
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
	starts := make([]int, n)
	ends := make([]int, n)
	idx := make([]int, n)
	for i := 0; i < n; i++ {
		fmt.Fscan(in, &starts[i], &ends[i])
		idx[i] = i
	}
	sort.Slice(idx, func(a, b int) bool { return ends[idx[a]] < ends[idx[b]] })
	count, lastEnd := 0, -1
	for _, i := range idx {
		if starts[i] >= lastEnd {
			count++
			lastEnd = ends[i]
		}
	}
	fmt.Println(count)
}
''',
  })

X('Đổi tiền với mệnh giá chuẩn',
  ['Với bộ mệnh giá 1000, 2000, 5000, ... bạn nên dùng tờ nào trước để số tờ ít nhất? Còn những số tiền nào chắc chắn không thể trả được?',
   'Mọi mệnh giá đều là bội của 1000 nên X không chia hết cho 1000 thì in -1. Bộ mệnh giá này "chuẩn" nên lấy tờ lớn nhất có thể mỗi lần luôn tối ưu.',
   'Duyệt mệnh giá từ lớn xuống nhỏ: số tờ = X / mệnh giá, X = X mod mệnh giá. Ghi lại các mệnh giá có số tờ > 0 và cộng tổng số tờ.'],
  'Với hệ mệnh giá dạng 1-2-5 như thế này, chọn tờ lớn nhất không vượt quá số tiền còn lại luôn cho số tờ ít nhất (khác với hệ mệnh giá tuỳ ý, nơi tham lam có thể sai). Chỉ cần 9 phép chia nên độ phức tạp O(1).',
  r'''
import sys

DENOMS = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000]
x = int(sys.stdin.read().split()[0])
if x % 1000:
    print(-1)
else:
    total, lines = 0, []
    for d in DENOMS:
        count, x = divmod(x, d)
        if count:
            total += count
            lines.append(f'{d} {count}')
    print(total)
    print('\n'.join(lines))
''',
  r'''
const DENOMS = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000];
let x = Number(require('fs').readFileSync(0, 'utf8').trim());
if (x % 1000 !== 0) {
  console.log(-1);
} else {
  let total = 0;
  const lines = [];
  for (const d of DENOMS) {
    const count = Math.floor(x / d);
    x -= count * d;
    if (count) {
      total += count;
      lines.push(d + ' ' + count);
    }
  }
  console.log(total + '\n' + lines.join('\n'));
}
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) {
        long x = new Scanner(System.in).nextLong();
        long[] denoms = {500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000};
        if (x % 1000 != 0) {
            System.out.println(-1);
            return;
        }
        long total = 0;
        StringBuilder sb = new StringBuilder();
        for (long d : denoms) {
            long count = x / d;
            x %= d;
            if (count > 0) {
                total += count;
                sb.append(d).append(' ').append(count).append('\n');
            }
        }
        System.out.println(total);
        System.out.print(sb);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    long long x;
    cin >> x;
    if (x % 1000 != 0) {
        cout << -1 << "\n";
        return 0;
    }
    const long long denoms[] = {500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000};
    long long total = 0;
    string lines;
    for (long long d : denoms) {
        long long count = x / d;
        x %= d;
        if (count > 0) {
            total += count;
            lines += to_string(d) + " " + to_string(count) + "\n";
        }
    }
    cout << total << "\n" << lines;
}
''',
      'go': r'''
package main

import (
	"fmt"
	"strings"
)

func main() {
	var x int64
	fmt.Scan(&x)
	if x%1000 != 0 {
		fmt.Println(-1)
		return
	}
	denoms := []int64{500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000}
	var total int64
	var sb strings.Builder
	for _, d := range denoms {
		count := x / d
		x %= d
		if count > 0 {
			total += count
			sb.WriteString(fmt.Sprintf("%d %d\n", d, count))
		}
	}
	fmt.Println(total)
	fmt.Print(sb.String())
}
''',
  })

X('Phát bánh quy cho trẻ em',
  ['Một chiếc bánh quá to cho một em ít tham thì có lãng phí không? Em tham nhất cần được xét thế nào?',
   'Sắp xếp độ tham và kích thước bánh. Với mỗi bánh, nên dành nó cho em ít tham nhất mà chưa vui, vì bánh nhỏ nhất đủ dùng không làm phí bánh lớn.',
   'Dùng hai con trỏ: duyệt bánh từ nhỏ đến lớn, nếu bánh >= g[i] của em ít tham nhất chưa vui thì i++. Kết quả là i sau khi duyệt hết bánh. O(n log n + m log m).'],
  'Sau khi sắp xếp, mỗi chiếc bánh nhỏ nhất còn lại chỉ cần thoả mãn em ít tham nhất còn lại; nếu không đủ cho em đó thì cũng không đủ cho ai tham hơn nên bỏ bánh. Thời gian chủ yếu là sắp xếp, O(n log n + m log m).',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
n, m = data[0], data[1]
greed = sorted(data[2:2 + n])
cookies = sorted(data[2 + n:2 + n + m])
child = 0
for size in cookies:
    if child < n and size >= greed[child]:
        child += 1  # em này đã vui
print(child)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0], m = data[1];
const greed = data.slice(2, 2 + n).sort((a, b) => a - b);
const cookies = data.slice(2 + n, 2 + n + m).sort((a, b) => a - b);
let child = 0;
for (const size of cookies) {
  if (child < n && size >= greed[child]) child++;
}
console.log(child);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken()), m = Integer.parseInt(st.nextToken());
        int[] greed = new int[n], cookies = new int[m];
        for (int i = 0; i < n; i++) greed[i] = Integer.parseInt(st.nextToken());
        for (int j = 0; j < m; j++) cookies[j] = Integer.parseInt(st.nextToken());
        Arrays.sort(greed);
        Arrays.sort(cookies);
        int child = 0;
        for (int size : cookies) {
            if (child < n && size >= greed[child]) child++;
        }
        System.out.println(child);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<int> greed(n), cookies(m);
    for (int& g : greed) cin >> g;
    for (int& s : cookies) cin >> s;
    sort(greed.begin(), greed.end());
    sort(cookies.begin(), cookies.end());
    int child = 0;
    for (int size : cookies) {
        if (child < n && size >= greed[child]) child++;
    }
    cout << child << "\n";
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
	var n, m int
	fmt.Fscan(in, &n, &m)
	greed := make([]int, n)
	cookies := make([]int, m)
	for i := range greed {
		fmt.Fscan(in, &greed[i])
	}
	for j := range cookies {
		fmt.Fscan(in, &cookies[j])
	}
	sort.Ints(greed)
	sort.Ints(cookies)
	child := 0
	for _, size := range cookies {
		if child < n && size >= greed[child] {
			child++
		}
	}
	fmt.Println(child)
}
''',
  })

X('Mua nhiều quà nhất trong ngân sách',
  ['Muốn mua được nhiều món nhất với số tiền cố định, bạn nên ưu tiên những món như thế nào?',
   'Món rẻ nhất luôn nên được mua trước: nếu một cách mua có món đắt hơn mà bỏ sót món rẻ hơn thì thay món đắt bằng món rẻ không làm tăng chi phí.',
   'Sắp xếp giá tăng dần, cộng dồn từng món cho đến khi tổng vượt B thì dừng. In số món và tổng đã cộng. O(n log n).'],
  'Chọn k món rẻ nhất là cách rẻ nhất để mua đúng k món, nên số món tối đa là k lớn nhất mà tổng k giá nhỏ nhất vẫn không vượt B. Sắp xếp rồi cộng dồn, O(n log n).',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
n, budget = data[0], data[1]
count = spent = 0
for price in sorted(data[2:2 + n]):
    if spent + price > budget:
        break
    spent += price
    count += 1
print(count, spent)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0], budget = data[1];
const prices = data.slice(2, 2 + n).sort((a, b) => a - b);
let count = 0, spent = 0;
for (const price of prices) {
  if (spent + price > budget) break;
  spent += price;
  count++;
}
console.log(count + ' ' + spent);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long budget = Long.parseLong(st.nextToken());
        long[] prices = new long[n];
        for (int i = 0; i < n; i++) prices[i] = Long.parseLong(st.nextToken());
        Arrays.sort(prices);
        int count = 0;
        long spent = 0;
        for (long price : prices) {
            if (spent + price > budget) break;
            spent += price;
            count++;
        }
        System.out.println(count + " " + spent);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long budget;
    cin >> n >> budget;
    vector<long long> prices(n);
    for (auto& p : prices) cin >> p;
    sort(prices.begin(), prices.end());
    int count = 0;
    long long spent = 0;
    for (long long price : prices) {
        if (spent + price > budget) break;
        spent += price;
        count++;
    }
    cout << count << " " << spent << "\n";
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
	var budget int64
	fmt.Fscan(in, &n, &budget)
	prices := make([]int64, n)
	for i := range prices {
		fmt.Fscan(in, &prices[i])
	}
	sort.Slice(prices, func(a, b int) bool { return prices[a] < prices[b] })
	count := 0
	var spent int64
	for _, price := range prices {
		if spent+price > budget {
			break
		}
		spent += price
		count++
	}
	fmt.Println(count, spent)
}
''',
  })

# ------------------------------------------------------------------ MEDIUM
X('Số phòng họp tối thiểu',
  ['Xét các cuộc họp theo thứ tự thời gian bắt đầu. Khi một cuộc họp mới bắt đầu, bạn cần biết điều gì về các phòng đang dùng?',
   'Sắp xếp theo giờ bắt đầu. Với mỗi cuộc họp, nếu có phòng nào trống sớm nhất (kết thúc <= giờ bắt đầu) thì dùng lại phòng đó, ngược lại mở phòng mới.',
   'Dùng min-heap lưu thời điểm kết thúc của các phòng đang dùng. Nếu đỉnh heap <= s thì thay đỉnh bằng e, không thì push e. Đáp án là kích thước heap cuối cùng. O(n log n).'],
  'Khi duyệt các cuộc họp theo giờ bắt đầu, heap giữ giờ kết thúc của từng phòng; phòng trống sớm nhất được tái sử dụng nếu rảnh, nếu không phải thêm phòng. Số phòng bằng số cuộc họp chồng nhau nhiều nhất tại một thời điểm, độ phức tạp O(n log n).',
  r'''
import heapq
import sys

data = sys.stdin.read().split()
n = int(data[0])
meetings = sorted((int(data[1 + 2 * i]), int(data[2 + 2 * i])) for i in range(n))
ends = []  # min-heap giờ kết thúc của các phòng đang dùng
for start, end in meetings:
    if ends and ends[0] <= start:
        heapq.heapreplace(ends, end)  # dùng lại phòng trống sớm nhất
    else:
        heapq.heappush(ends, end)
print(len(ends))
''',
  JS_HEAP + r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const meetings = [];
for (let i = 0; i < n; i++) meetings.push([data[1 + 2 * i], data[2 + 2 * i]]);
meetings.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const ends = new MinHeap();
for (const [start, end] of meetings) {
  if (ends.size && ends.top() <= start) ends.pop();
  ends.push(end);
}
console.log(ends.size);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int[][] meetings = new int[n][2];
        for (int i = 0; i < n; i++) {
            meetings[i][0] = Integer.parseInt(st.nextToken());
            meetings[i][1] = Integer.parseInt(st.nextToken());
        }
        Arrays.sort(meetings, (a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));
        PriorityQueue<Integer> ends = new PriorityQueue<>();
        for (int[] m : meetings) {
            if (!ends.isEmpty() && ends.peek() <= m[0]) ends.poll();
            ends.add(m[1]);
        }
        System.out.println(ends.size());
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<pair<int, int>> meetings(n);
    for (auto& [s, e] : meetings) cin >> s >> e;
    sort(meetings.begin(), meetings.end());
    priority_queue<int, vector<int>, greater<int>> ends;
    for (auto& [s, e] : meetings) {
        if (!ends.empty() && ends.top() <= s) ends.pop();
        ends.push(e);
    }
    cout << ends.size() << "\n";
}
''',
      'go': r'''
package main

import (
	"bufio"
	"container/heap"
	"fmt"
	"os"
	"sort"
)
''' + GO_HEAP + r'''
func main() {
	in := bufio.NewReader(os.Stdin)
	var n int
	fmt.Fscan(in, &n)
	starts := make([]int, n)
	ends := make([]int, n)
	idx := make([]int, n)
	for i := 0; i < n; i++ {
		fmt.Fscan(in, &starts[i], &ends[i])
		idx[i] = i
	}
	sort.Slice(idx, func(a, b int) bool { return starts[idx[a]] < starts[idx[b]] })
	rooms := &IntHeap{}
	for _, i := range idx {
		if rooms.Len() > 0 && (*rooms)[0] <= int64(starts[i]) {
			heap.Pop(rooms)
		}
		heap.Push(rooms, int64(ends[i]))
	}
	fmt.Println(rooms.Len())
}
''',
  })

X('Số bước nhảy tối thiểu đến cuối mảng',
  ['Sau k lần nhảy, tập các ô đến được là một đoạn liên tục. Làm sao biết đoạn đó kéo dài đến đâu khi thêm một lần nhảy?',
   'Giữ end: ô xa nhất đến được bằng số lần nhảy hiện tại, và far: ô xa nhất có thể đến nếu nhảy thêm từ các ô trong vùng hiện tại.',
   'Duyệt i từ 0 tới n-2, cập nhật far = max(far, i + a[i]). Khi i == end, phải tăng thêm một lần nhảy và đặt end = far; nếu far <= i thì bị kẹt, in -1. O(n).'],
  'Đây là BFS theo "tầng" nhưng nén thành một lượt duyệt: mỗi tầng là đoạn ô đến được bằng k lần nhảy, và far cho biết giới hạn của tầng kế tiếp. Mỗi ô được xét đúng một lần nên O(n) thời gian, O(1) bộ nhớ.',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
n, a = data[0], data[1:]
steps = end = far = 0
result = 0 if n == 1 else None
for i in range(n - 1):
    far = max(far, i + a[i])
    if i == end:  # hết tầm của lần nhảy hiện tại, buộc phải nhảy thêm
        if far <= i:
            result = -1
            break
        steps += 1
        end = far
        if end >= n - 1:
            result = steps
            break
print(result)
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const a = data.slice(1);
let steps = 0, end = 0, far = 0;
let result = n === 1 ? 0 : null;
for (let i = 0; i < n - 1; i++) {
  far = Math.max(far, i + a[i]);
  if (i === end) { // hết tầm của lần nhảy hiện tại, buộc phải nhảy thêm
    if (far <= i) { result = -1; break; }
    steps++;
    end = far;
    if (end >= n - 1) { result = steps; break; }
  }
}
console.log(result);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = Integer.parseInt(st.nextToken());
        int steps = 0, end = 0, far = 0;
        int result = n == 1 ? 0 : Integer.MIN_VALUE;
        for (int i = 0; i < n - 1; i++) {
            far = Math.max(far, i + a[i]);
            if (i == end) {  // hết tầm của lần nhảy hiện tại, buộc phải nhảy thêm
                if (far <= i) {
                    result = -1;
                    break;
                }
                steps++;
                end = far;
                if (end >= n - 1) {
                    result = steps;
                    break;
                }
            }
        }
        System.out.println(result);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> a(n);
    for (int& x : a) cin >> x;
    int steps = 0, end = 0, far = 0;
    int result = n == 1 ? 0 : INT_MIN;
    for (int i = 0; i < n - 1; i++) {
        far = max(far, i + a[i]);
        if (i == end) {  // hết tầm của lần nhảy hiện tại, buộc phải nhảy thêm
            if (far <= i) {
                result = -1;
                break;
            }
            steps++;
            end = far;
            if (end >= n - 1) {
                result = steps;
                break;
            }
        }
    }
    cout << result << "\n";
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
	a := make([]int, n)
	for i := range a {
		fmt.Fscan(in, &a[i])
	}
	steps, end, far := 0, 0, 0
	result := 0
	if n > 1 {
		result = -2 // chưa xác định
	}
	for i := 0; i < n-1; i++ {
		if i+a[i] > far {
			far = i + a[i]
		}
		if i == end { // hết tầm của lần nhảy hiện tại, buộc phải nhảy thêm
			if far <= i {
				result = -1
				break
			}
			steps++
			end = far
			if end >= n-1 {
				result = steps
				break
			}
		}
	}
	fmt.Println(result)
}
''',
  })

X('Chia kẹo cho học sinh xếp hàng',
  ['Điều kiện chỉ so sánh với hàng xóm trái và hàng xóm phải. Nếu chỉ xét hàng xóm bên trái thì phân phối tối thiểu thế nào?',
   'Làm hai lượt riêng: lượt trái sang phải bảo đảm em điểm cao hơn bạn bên trái có nhiều kẹo hơn; lượt phải sang trái bảo đảm tương tự với bạn bên phải.',
   'Khởi tạo mọi em 1 viên. Lượt 1: nếu r[i] > r[i-1] thì c[i] = c[i-1]+1. Lượt 2 (từ phải): nếu r[i] > r[i+1] thì c[i] = max(c[i], c[i+1]+1). Tổng c là đáp án, O(n).'],
  'Hai ràng buộc (trái, phải) độc lập nên xử lý riêng từng chiều và lấy max, mỗi em chỉ nhận đúng mức tối thiểu cần thiết. Độ phức tạp O(n) thời gian và O(n) bộ nhớ.',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
n, rating = data[0], data[1:]
candy = [1] * n
for i in range(1, n):  # thỏa mãn so với bạn bên trái
    if rating[i] > rating[i - 1]:
        candy[i] = candy[i - 1] + 1
for i in range(n - 2, -1, -1):  # thỏa mãn so với bạn bên phải
    if rating[i] > rating[i + 1]:
        candy[i] = max(candy[i], candy[i + 1] + 1)
print(sum(candy))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const rating = data.slice(1);
const candy = new Array(n).fill(1);
for (let i = 1; i < n; i++) { // so với bạn bên trái
  if (rating[i] > rating[i - 1]) candy[i] = candy[i - 1] + 1;
}
for (let i = n - 2; i >= 0; i--) { // so với bạn bên phải
  if (rating[i] > rating[i + 1]) candy[i] = Math.max(candy[i], candy[i + 1] + 1);
}
console.log(candy.reduce((x, y) => x + y, 0));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int[] rating = new int[n];
        for (int i = 0; i < n; i++) rating[i] = Integer.parseInt(st.nextToken());
        int[] candy = new int[n];
        Arrays.fill(candy, 1);
        for (int i = 1; i < n; i++) {
            if (rating[i] > rating[i - 1]) candy[i] = candy[i - 1] + 1;
        }
        for (int i = n - 2; i >= 0; i--) {
            if (rating[i] > rating[i + 1]) candy[i] = Math.max(candy[i], candy[i + 1] + 1);
        }
        long total = 0;
        for (int c : candy) total += c;
        System.out.println(total);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> rating(n);
    for (int& r : rating) cin >> r;
    vector<int> candy(n, 1);
    for (int i = 1; i < n; i++) {
        if (rating[i] > rating[i - 1]) candy[i] = candy[i - 1] + 1;
    }
    for (int i = n - 2; i >= 0; i--) {
        if (rating[i] > rating[i + 1]) candy[i] = max(candy[i], candy[i + 1] + 1);
    }
    cout << accumulate(candy.begin(), candy.end(), 0LL) << "\n";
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
	rating := make([]int, n)
	candy := make([]int, n)
	for i := range rating {
		fmt.Fscan(in, &rating[i])
		candy[i] = 1
	}
	for i := 1; i < n; i++ {
		if rating[i] > rating[i-1] {
			candy[i] = candy[i-1] + 1
		}
	}
	for i := n - 2; i >= 0; i-- {
		if rating[i] > rating[i+1] && candy[i] <= candy[i+1] {
			candy[i] = candy[i+1] + 1
		}
	}
	total := 0
	for _, c := range candy {
		total += c
	}
	fmt.Println(total)
}
''',
  })

X('Chia chuỗi thành nhiều phần nhất',
  ['Nếu đoạn hiện tại chứa chữ cái c thì nó phải kéo dài ít nhất đến lần xuất hiện cuối cùng của c. Có thể cắt ngay khi nào?',
   'Tính trước vị trí xuất hiện cuối cùng của mỗi chữ cái. Duyệt chuỗi, duy trì end là vị trí xa nhất mà đoạn hiện tại bắt buộc phải phủ tới.',
   'Với mỗi i: end = max(end, last[s[i]]). Khi i == end, đoạn đã "đóng" vì không chữ nào còn xuất hiện về sau: ghi độ dài end - start + 1 và đặt start = i + 1. O(n).'],
  'Mỗi chữ cái ép đoạn chứa nó mở rộng tới lần xuất hiện cuối; ta chỉ cắt khi vị trí hiện tại trùng với giới hạn mở rộng xa nhất đó. Như vậy mọi đoạn đều nhỏ nhất có thể nên số đoạn là nhiều nhất. Hai lượt duyệt O(n).',
  r'''
import sys

s = sys.stdin.read().split()[0]
last = {ch: i for i, ch in enumerate(s)}
sizes = []
start = end = 0
for i, ch in enumerate(s):
    end = max(end, last[ch])
    if i == end:  # mọi chữ trong đoạn đã xuất hiện hết ở đây
        sizes.append(end - start + 1)
        start = i + 1
print(' '.join(map(str, sizes)))
''',
  r'''
const s = require('fs').readFileSync(0, 'utf8').trim();
const last = {};
for (let i = 0; i < s.length; i++) last[s[i]] = i;
const sizes = [];
let start = 0, end = 0;
for (let i = 0; i < s.length; i++) {
  end = Math.max(end, last[s[i]]);
  if (i === end) { // mọi chữ trong đoạn đã xuất hiện hết ở đây
    sizes.push(end - start + 1);
    start = i + 1;
  }
}
console.log(sizes.join(' '));
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        String s = new String(System.in.readAllBytes()).trim();
        int[] last = new int[26];
        for (int i = 0; i < s.length(); i++) last[s.charAt(i) - 'a'] = i;
        StringBuilder sb = new StringBuilder();
        int start = 0, end = 0;
        for (int i = 0; i < s.length(); i++) {
            end = Math.max(end, last[s.charAt(i) - 'a']);
            if (i == end) {  // mọi chữ trong đoạn đã xuất hiện hết ở đây
                if (sb.length() > 0) sb.append(' ');
                sb.append(end - start + 1);
                start = i + 1;
            }
        }
        System.out.println(sb);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    cin >> s;
    int last[26];
    for (int i = 0; i < (int)s.size(); i++) last[s[i] - 'a'] = i;
    vector<int> sizes;
    int start = 0, end = 0;
    for (int i = 0; i < (int)s.size(); i++) {
        end = max(end, last[s[i] - 'a']);
        if (i == end) {  // mọi chữ trong đoạn đã xuất hiện hết ở đây
            sizes.push_back(end - start + 1);
            start = i + 1;
        }
    }
    for (size_t i = 0; i < sizes.size(); i++) cout << (i ? " " : "") << sizes[i];
    cout << "\n";
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	var s string
	fmt.Fscan(in, &s)
	var last [26]int
	for i := 0; i < len(s); i++ {
		last[s[i]-'a'] = i
	}
	sizes := []string{}
	start, end := 0, 0
	for i := 0; i < len(s); i++ {
		if last[s[i]-'a'] > end {
			end = last[s[i]-'a']
		}
		if i == end { // mọi chữ trong đoạn đã xuất hiện hết ở đây
			sizes = append(sizes, strconv.Itoa(end-start+1))
			start = i + 1
		}
	}
	fmt.Println(strings.Join(sizes, " "))
}
''',
  })

# ------------------------------------------------------------------ HARD
X('Lập lịch công việc tối đa lợi nhuận',
  ['Mỗi việc chiếm 1 ô thời gian. Nếu có quá nhiều việc cùng phải xong trước một hạn chót thì chỉ giữ lại được một số việc; nên giữ những việc nào?',
   'Xét các việc theo hạn chót tăng dần. Tập việc đang chọn phải có kích thước không vượt quá hạn chót của việc đang xét, vì chúng đều cần ô trong [1, d].',
   'Đẩy lợi nhuận mỗi việc vào min-heap; nếu kích thước heap > d thì bỏ việc lợi nhuận nhỏ nhất (pop). Tổng phần tử còn lại trong heap là đáp án. O(n log n).'],
  'Sắp xếp theo hạn chót và giữ một min-heap lợi nhuận các việc đang chọn; tập chọn luôn xếp được vì kích thước không vượt hạn chót hiện tại. Khi vượt thì loại việc lãi nhỏ nhất, vì mọi việc còn lại đều có hạn chót không nhỏ hơn. Độ phức tạp O(n log n).',
  r'''
import heapq
import sys

data = sys.stdin.read().split()
n = int(data[0])
jobs = sorted((int(data[1 + 2 * i]), int(data[2 + 2 * i])) for i in range(n))
chosen = []  # min-heap lợi nhuận các việc đang giữ
total = 0
for deadline, profit in jobs:
    heapq.heappush(chosen, profit)
    total += profit
    if len(chosen) > deadline:  # không đủ ô thời gian: bỏ việc lãi thấp nhất
        total -= heapq.heappop(chosen)
print(total)
''',
  JS_HEAP + r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const jobs = [];
for (let i = 0; i < n; i++) jobs.push([data[1 + 2 * i], data[2 + 2 * i]]);
jobs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const chosen = new MinHeap();
let total = 0;
for (const [deadline, profit] of jobs) {
  chosen.push(profit);
  total += profit;
  if (chosen.size > deadline) total -= chosen.pop(); // bỏ việc lãi thấp nhất
}
console.log(total);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long[][] jobs = new long[n][2];
        for (int i = 0; i < n; i++) {
            jobs[i][0] = Long.parseLong(st.nextToken());
            jobs[i][1] = Long.parseLong(st.nextToken());
        }
        Arrays.sort(jobs, (a, b) -> Long.compare(a[0], b[0]));
        PriorityQueue<Long> chosen = new PriorityQueue<>();
        long total = 0;
        for (long[] job : jobs) {
            chosen.add(job[1]);
            total += job[1];
            if (chosen.size() > job[0]) total -= chosen.poll();
        }
        System.out.println(total);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<pair<long long, long long>> jobs(n);  // (hạn chót, lợi nhuận)
    for (auto& [d, p] : jobs) cin >> d >> p;
    sort(jobs.begin(), jobs.end());
    priority_queue<long long, vector<long long>, greater<long long>> chosen;
    long long total = 0;
    for (auto& [d, p] : jobs) {
        chosen.push(p);
        total += p;
        if ((long long)chosen.size() > d) {
            total -= chosen.top();
            chosen.pop();
        }
    }
    cout << total << "\n";
}
''',
      'go': r'''
package main

import (
	"bufio"
	"container/heap"
	"fmt"
	"os"
	"sort"
)
''' + GO_HEAP + r'''
func main() {
	in := bufio.NewReader(os.Stdin)
	var n int
	fmt.Fscan(in, &n)
	deadline := make([]int64, n)
	profit := make([]int64, n)
	idx := make([]int, n)
	for i := 0; i < n; i++ {
		fmt.Fscan(in, &deadline[i], &profit[i])
		idx[i] = i
	}
	sort.Slice(idx, func(a, b int) bool { return deadline[idx[a]] < deadline[idx[b]] })
	chosen := &IntHeap{}
	var total int64
	for _, i := range idx {
		heap.Push(chosen, profit[i])
		total += profit[i]
		if int64(chosen.Len()) > deadline[i] {
			total -= heap.Pop(chosen).(int64)
		}
	}
	fmt.Println(total)
}
''',
  })

X('Nối cọc gỗ với chi phí nhỏ nhất',
  ['Cọc nào được nối sớm sẽ bị cộng chi phí nhiều lần ở các lần nối sau. Vậy nên nối những cọc nào trước?',
   'Mỗi lần nối, chọn hai cọc ngắn nhất: cọc mới sinh ra được cộng lại ở các bước sau nên muốn cọc đó càng ngắn càng tốt (đây chính là thuật toán Huffman).',
   'Dùng min-heap: pop hai nhỏ nhất a, b; cộng a + b vào tổng chi phí; push a + b trở lại. Lặp cho đến khi heap còn một phần tử. O(n log n).'],
  'Mỗi cọc ban đầu bị cộng vào chi phí một lần ở mỗi lần nối nó tham gia (trực tiếp hoặc qua cọc chứa nó), tức là bằng độ sâu của nó trong cây nối; cây tối ưu là cây Huffman, xây bằng cách luôn gộp hai nút nhỏ nhất. Độ phức tạp O(n log n).',
  r'''
import heapq
import sys

data = list(map(int, sys.stdin.read().split()))
sticks = data[1:1 + data[0]]
heapq.heapify(sticks)
cost = 0
while len(sticks) > 1:
    merged = heapq.heappop(sticks) + heapq.heappop(sticks)
    cost += merged
    heapq.heappush(sticks, merged)
print(cost)
''',
  JS_HEAP + r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const heap = new MinHeap();
for (let i = 1; i <= data[0]; i++) heap.push(data[i]);
let cost = 0;
while (heap.size > 1) {
  const merged = heap.pop() + heap.pop();
  cost += merged;
  heap.push(merged);
}
console.log(cost);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        PriorityQueue<Long> sticks = new PriorityQueue<>();
        for (int i = 0; i < n; i++) sticks.add(Long.parseLong(st.nextToken()));
        long cost = 0;
        while (sticks.size() > 1) {
            long merged = sticks.poll() + sticks.poll();
            cost += merged;
            sticks.add(merged);
        }
        System.out.println(cost);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    priority_queue<long long, vector<long long>, greater<long long>> sticks;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        sticks.push(x);
    }
    long long cost = 0;
    while (sticks.size() > 1) {
        long long a = sticks.top();
        sticks.pop();
        long long b = sticks.top();
        sticks.pop();
        cost += a + b;
        sticks.push(a + b);
    }
    cout << cost << "\n";
}
''',
      'go': r'''
package main

import (
	"bufio"
	"container/heap"
	"fmt"
	"os"
)
''' + GO_HEAP + r'''
func main() {
	in := bufio.NewReader(os.Stdin)
	var n int
	fmt.Fscan(in, &n)
	sticks := make(IntHeap, n)
	for i := range sticks {
		fmt.Fscan(in, &sticks[i])
	}
	heap.Init(&sticks)
	var cost int64
	for sticks.Len() > 1 {
		merged := heap.Pop(&sticks).(int64) + heap.Pop(&sticks).(int64)
		cost += merged
		heap.Push(&sticks, merged)
	}
	fmt.Println(cost)
}
''',
  })

X('Số lần dừng đổ xăng tối thiểu',
  ['Khi xe đi qua một trạm mà chưa đổ, bạn có thể "tiếc" và quay lại đổ ở đó. Làm sao hoãn quyết định đổ ở trạm nào cho đến khi thật sự cần?',
   'Chỉ đổ xăng khi hết xăng không đi tiếp được. Khi đó, trong số các trạm đã đi qua (trong tầm hiện tại), nên chọn đã đổ ở trạm có nhiều xăng nhất.',
   'Duy trì max-heap lượng xăng của các trạm có vị trí <= tầm đi xa hiện tại. Khi tầm < target: pop phần tử lớn nhất cộng vào tầm, tăng số lần dừng; nếu heap rỗng thì in -1. O(n log n).'],
  'Ta coi như xe luôn "trì hoãn" đổ xăng: mọi trạm đã đi qua được cho vào max-heap, và chỉ khi không tới được trạm kế/đích mới lấy trạm nhiều xăng nhất từ heap (như thể đã dừng ở đó). Cách này cho số lần dừng ít nhất, độ phức tạp O(n log n).',
  r'''
import heapq
import sys

data = list(map(int, sys.stdin.read().split()))
target, reach, n = data[0], data[1], data[2]
stations = [(data[3 + 2 * i], data[4 + 2 * i]) for i in range(n)]
heap = []  # max-heap (lưu số âm) lượng xăng các trạm đã vượt qua
stops = i = 0
while reach < target:
    while i < n and stations[i][0] <= reach:
        heapq.heappush(heap, -stations[i][1])
        i += 1
    if not heap:
        stops = -1
        break
    reach -= heapq.heappop(heap)  # đổ ở trạm nhiều xăng nhất
    stops += 1
print(stops)
''',
  JS_HEAP + r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const target = data[0], n = data[2];
let reach = data[1];
const heap = new MinHeap(); // lưu số âm để dùng như max-heap
let stops = 0, i = 0;
while (reach < target) {
  while (i < n && data[3 + 2 * i] <= reach) {
    heap.push(-data[4 + 2 * i]);
    i++;
  }
  if (heap.size === 0) { stops = -1; break; }
  reach -= heap.pop(); // đổ ở trạm nhiều xăng nhất
  stops++;
}
console.log(stops);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        long target = Long.parseLong(st.nextToken());
        long reach = Long.parseLong(st.nextToken());
        int n = Integer.parseInt(st.nextToken());
        long[] pos = new long[n], fuel = new long[n];
        for (int i = 0; i < n; i++) {
            pos[i] = Long.parseLong(st.nextToken());
            fuel[i] = Long.parseLong(st.nextToken());
        }
        PriorityQueue<Long> heap = new PriorityQueue<>(Collections.reverseOrder());
        int stops = 0, i = 0;
        while (reach < target) {
            while (i < n && pos[i] <= reach) heap.add(fuel[i++]);
            if (heap.isEmpty()) {
                stops = -1;
                break;
            }
            reach += heap.poll();  // đổ ở trạm nhiều xăng nhất
            stops++;
        }
        System.out.println(stops);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long target, reach;
    int n;
    cin >> target >> reach >> n;
    vector<long long> pos(n), fuel(n);
    for (int i = 0; i < n; i++) cin >> pos[i] >> fuel[i];
    priority_queue<long long> heap;
    int stops = 0, i = 0;
    while (reach < target) {
        while (i < n && pos[i] <= reach) heap.push(fuel[i++]);
        if (heap.empty()) {
            stops = -1;
            break;
        }
        reach += heap.top();  // đổ ở trạm nhiều xăng nhất
        heap.pop();
        stops++;
    }
    cout << stops << "\n";
}
''',
      'go': r'''
package main

import (
	"bufio"
	"container/heap"
	"fmt"
	"os"
)
''' + GO_HEAP + r'''
func main() {
	in := bufio.NewReader(os.Stdin)
	var target, reach int64
	var n int
	fmt.Fscan(in, &target, &reach, &n)
	pos := make([]int64, n)
	fuel := make([]int64, n)
	for i := 0; i < n; i++ {
		fmt.Fscan(in, &pos[i], &fuel[i])
	}
	h := &IntHeap{} // lưu số âm để dùng như max-heap
	stops, i := 0, 0
	for reach < target {
		for i < n && pos[i] <= reach {
			heap.Push(h, -fuel[i])
			i++
		}
		if h.Len() == 0 {
			stops = -1
			break
		}
		reach -= heap.Pop(h).(int64) // đổ ở trạm nhiều xăng nhất
		stops++
	}
	fmt.Println(stops)
}
''',
  })

X('Học nhiều môn nhất trước hạn',
  ['Nếu học các môn theo thứ tự hạn chót tăng dần thì việc kiểm tra một tập môn có xếp được hay không trở nên đơn giản thế nào?',
   'Duyệt các môn theo hạn chót tăng dần, cứ thêm môn vào tập đang học. Nếu tổng thời gian vượt hạn chót của môn vừa xét thì phải bỏ đi một môn; bỏ môn nào có lợi nhất?',
   'Bỏ môn dài nhất trong tập (kể cả môn vừa thêm) vì nó giải phóng nhiều thời gian nhất mà chỉ mất một môn. Dùng max-heap thời lượng và biến tổng thời gian; đáp án là kích thước heap. O(n log n).'],
  'Sắp xếp theo hạn chót; giữ tập các môn đang chọn cùng tổng thời gian. Nếu thêm môn làm tổng vượt hạn chót thì loại môn dài nhất trong tập: số môn không đổi so với trước khi thêm nhưng tổng thời gian không tăng, nên về sau càng dễ xếp. Độ phức tạp O(n log n).',
  r'''
import heapq
import sys

data = sys.stdin.read().split()
n = int(data[0])
courses = sorted(((int(data[2 + 2 * i]), int(data[1 + 2 * i])) for i in range(n)))  # (hạn, thời lượng)
taken = []  # max-heap thời lượng (số âm) các môn đang chọn
elapsed = 0
for deadline, duration in courses:
    heapq.heappush(taken, -duration)
    elapsed += duration
    if elapsed > deadline:  # vượt hạn: bỏ môn dài nhất
        elapsed += heapq.heappop(taken)
print(len(taken))
''',
  JS_HEAP + r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = data[0];
const courses = [];
for (let i = 0; i < n; i++) courses.push([data[2 + 2 * i], data[1 + 2 * i]]); // [hạn, thời lượng]
courses.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const taken = new MinHeap(); // lưu số âm để dùng như max-heap
let elapsed = 0;
for (const [deadline, duration] of courses) {
  taken.push(-duration);
  elapsed += duration;
  if (elapsed > deadline) elapsed += taken.pop(); // bỏ môn dài nhất
}
console.log(taken.size);
''',
  alt={
      'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long[][] courses = new long[n][2];
        for (int i = 0; i < n; i++) {
            courses[i][1] = Long.parseLong(st.nextToken());  // thời lượng
            courses[i][0] = Long.parseLong(st.nextToken());  // hạn chót
        }
        Arrays.sort(courses, (a, b) -> Long.compare(a[0], b[0]));
        PriorityQueue<Long> taken = new PriorityQueue<>(Collections.reverseOrder());
        long elapsed = 0;
        for (long[] c : courses) {
            taken.add(c[1]);
            elapsed += c[1];
            if (elapsed > c[0]) elapsed -= taken.poll();  // bỏ môn dài nhất
        }
        System.out.println(taken.size());
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<pair<long long, long long>> courses(n);  // (hạn chót, thời lượng)
    for (auto& [deadline, duration] : courses) cin >> duration >> deadline;
    sort(courses.begin(), courses.end());
    priority_queue<long long> taken;
    long long elapsed = 0;
    for (auto& [deadline, duration] : courses) {
        taken.push(duration);
        elapsed += duration;
        if (elapsed > deadline) {  // bỏ môn dài nhất
            elapsed -= taken.top();
            taken.pop();
        }
    }
    cout << taken.size() << "\n";
}
''',
      'go': r'''
package main

import (
	"bufio"
	"container/heap"
	"fmt"
	"os"
	"sort"
)
''' + GO_HEAP + r'''
func main() {
	in := bufio.NewReader(os.Stdin)
	var n int
	fmt.Fscan(in, &n)
	duration := make([]int64, n)
	deadline := make([]int64, n)
	idx := make([]int, n)
	for i := 0; i < n; i++ {
		fmt.Fscan(in, &duration[i], &deadline[i])
		idx[i] = i
	}
	sort.Slice(idx, func(a, b int) bool { return deadline[idx[a]] < deadline[idx[b]] })
	taken := &IntHeap{} // lưu số âm để dùng như max-heap
	var elapsed int64
	for _, i := range idx {
		heap.Push(taken, -duration[i])
		elapsed += duration[i]
		if elapsed > deadline[i] { // bỏ môn dài nhất
			elapsed += heap.Pop(taken).(int64)
		}
	}
	fmt.Println(taken.Len())
}
''',
  })
