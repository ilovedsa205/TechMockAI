"""Hints and sample solutions for the graphs-and-trees problems, keyed by problem title."""
from extras_arrays import X

JAVA_IN = '''
    static StreamTokenizer in;

    static int ni() throws IOException {
        in.nextToken();
        return (int) in.nval;
    }
'''

# ---------------------------------------------------------------- Đỉnh có bậc lớn nhất
X('Đỉnh có bậc lớn nhất',
  ['Bậc của một đỉnh là số cạnh có đỉnh đó làm một đầu mút; mỗi cạnh làm tăng bậc của đúng hai đỉnh.',
   'Không cần dựng cả đồ thị: chỉ cần một mảng bậc, đọc từng cạnh rồi tăng bậc của cả hai đầu mút.',
   'Sau khi đọc hết cạnh, quét đỉnh từ 1 đến n và chỉ cập nhật khi bậc lớn hơn hẳn giá trị tốt nhất hiện có, nhờ đó khi hòa sẽ giữ đỉnh nhỏ nhất. O(n + m).'],
  'Dùng mảng deg, với mỗi cạnh (u, v) tăng deg[u] và deg[v]. Rồi quét các đỉnh từ nhỏ đến lớn và chọn đỉnh có bậc lớn nhất (chỉ đổi khi bậc lớn hơn hẳn nên đỉnh nhỏ nhất thắng khi hòa). Độ phức tạp O(n + m).',
  r'''
import sys

data = sys.stdin.read().split()
n, m = int(data[0]), int(data[1])
deg = [0] * (n + 1)
for i in range(m):
    deg[int(data[2 + 2 * i])] += 1
    deg[int(data[3 + 2 * i])] += 1
best = max(deg[1:])
print(deg.index(best, 1), best)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], m = t[1];
const deg = new Array(n + 1).fill(0);
for (let i = 0; i < m; i++) {
  deg[t[2 + 2 * i]]++;
  deg[t[3 + 2 * i]]++;
}
let best = 1;
for (let v = 2; v <= n; v++) if (deg[v] > deg[best]) best = v;
console.log(best + ' ' + deg[best]);
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        int n = ni(), m = ni();
        int[] deg = new int[n + 1];
        for (int i = 0; i < m; i++) {
            deg[ni()]++;
            deg[ni()]++;
        }
        int best = 1;
        for (int v = 2; v <= n; v++) if (deg[v] > deg[best]) best = v;
        System.out.println(best + " " + deg[best]);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<int> deg(n + 1, 0);
    for (int i = 0; i < m; i++) {
        int u, v;
        scanf("%d %d", &u, &v);
        deg[u]++;
        deg[v]++;
    }
    int best = 1;
    for (int v = 2; v <= n; v++) if (deg[v] > deg[best]) best = v;
    printf("%d %d\n", best, deg[best]);
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	var n, m int
	fmt.Fscan(in, &n, &m)
	deg := make([]int, n+1)
	for i := 0; i < m; i++ {
		var u, v int
		fmt.Fscan(in, &u, &v)
		deg[u]++
		deg[v]++
	}
	best := 1
	for v := 2; v <= n; v++ {
		if deg[v] > deg[best] {
			best = v
		}
	}
	fmt.Println(best, deg[best])
}
'''})

# ---------------------------------------------------------------- Duyệt cây nhị phân theo từng tầng
X('Duyệt cây nhị phân theo từng tầng',
  ['Tầng d gồm các nút cách gốc đúng d cạnh; hãy nghĩ đến việc xử lý cả một tầng rồi mới sang tầng kế tiếp.',
   'Duyệt theo chiều rộng (BFS): giữ danh sách các nút của tầng hiện tại, in giá trị chúng rồi gom con trái, con phải của chúng thành tầng sau.',
   'Thêm con trái trước con phải để thứ tự trong tầng là từ trái sang phải; dừng khi tầng kế tiếp rỗng. Không dùng đệ quy vì cây có thể là một dây chuyền dài. O(n).'],
  'Dùng BFS theo từng tầng: lấy danh sách nút của tầng hiện tại, in giá trị rồi thêm con trái, con phải (nếu có) vào danh sách tầng sau. Vì con trái luôn được thêm trước nên thứ tự mỗi tầng đúng từ trái sang phải. Mỗi nút được thăm một lần nên O(n).',
  r'''
import sys

t = sys.stdin.read().split()
n = int(t[0])
val = [0] * (n + 1)
left = [0] * (n + 1)
right = [0] * (n + 1)
for i in range(1, n + 1):
    val[i], left[i], right[i] = int(t[3 * i - 2]), int(t[3 * i - 1]), int(t[3 * i])

level = [1]
out = []
while level:
    out.append(' '.join(str(val[x]) for x in level))
    nxt = []
    for x in level:
        if left[x]:
            nxt.append(left[x])
        if right[x]:
            nxt.append(right[x])
    level = nxt
print('\n'.join(out))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0];
const val = [0], left = [0], right = [0];
for (let i = 1; i <= n; i++) {
  val.push(t[3 * i - 2]);
  left.push(t[3 * i - 1]);
  right.push(t[3 * i]);
}
let level = [1];
const out = [];
while (level.length > 0) {
  out.push(level.map((x) => val[x]).join(' '));
  const next = [];
  for (const x of level) {
    if (left[x]) next.push(left[x]);
    if (right[x]) next.push(right[x]);
  }
  level = next;
}
console.log(out.join('\n'));
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        int n = ni();
        int[] val = new int[n + 1], left = new int[n + 1], right = new int[n + 1];
        for (int i = 1; i <= n; i++) {
            val[i] = ni();
            left[i] = ni();
            right[i] = ni();
        }
        StringBuilder sb = new StringBuilder();
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(1);
        while (!queue.isEmpty()) {
            int size = queue.size();
            for (int k = 0; k < size; k++) {
                int x = queue.poll();
                if (k > 0) sb.append(' ');
                sb.append(val[x]);
                if (left[x] != 0) queue.add(left[x]);
                if (right[x] != 0) queue.add(right[x]);
            }
            sb.append('\n');
        }
        System.out.print(sb);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    vector<int> val(n + 1), left(n + 1), right(n + 1);
    for (int i = 1; i <= n; i++) scanf("%d %d %d", &val[i], &left[i], &right[i]);
    vector<int> level = {1};
    while (!level.empty()) {
        vector<int> next;
        for (size_t k = 0; k < level.size(); k++) {
            int x = level[k];
            if (k > 0) printf(" ");
            printf("%d", val[x]);
            if (left[x]) next.push_back(left[x]);
            if (right[x]) next.push_back(right[x]);
        }
        printf("\n");
        level = next;
    }
}
''', 'go': r'''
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
	var n int
	fmt.Fscan(in, &n)
	val := make([]int, n+1)
	left := make([]int, n+1)
	right := make([]int, n+1)
	for i := 1; i <= n; i++ {
		fmt.Fscan(in, &val[i], &left[i], &right[i])
	}
	level := []int{1}
	for len(level) > 0 {
		var next []int
		for k, x := range level {
			if k > 0 {
				fmt.Fprint(out, " ")
			}
			fmt.Fprint(out, val[x])
			if left[x] != 0 {
				next = append(next, left[x])
			}
			if right[x] != 0 {
				next = append(next, right[x])
			}
		}
		fmt.Fprintln(out)
		level = next
	}
}
'''})

# ---------------------------------------------------------------- Kiểm tra đường đi giữa hai đỉnh
X('Kiểm tra đường đi giữa hai đỉnh',
  ['Hai máy liên lạc được khi cùng nằm trong một thành phần liên thông; một máy luôn liên lạc được với chính nó.',
   'Dựng danh sách kề rồi xuất phát từ s, đánh dấu mọi đỉnh đến được bằng BFS hoặc DFS.',
   'Dùng BFS với hàng đợi (tránh đệ quy sâu), sau đó chỉ cần xem t có được đánh dấu chưa. O(n + m).'],
  'Dựng danh sách kề, BFS từ s và đánh dấu các đỉnh đã thăm; đáp án là YES nếu t đã được thăm. Trường hợp s = t được tính tự nhiên vì s luôn được đánh dấu. Mỗi đỉnh và cạnh được xét một lần nên O(n + m).',
  r'''
import sys
from collections import deque

t = sys.stdin.read().split()
n, m = int(t[0]), int(t[1])
adj = [[] for _ in range(n + 1)]
for i in range(m):
    u, v = int(t[2 + 2 * i]), int(t[3 + 2 * i])
    adj[u].append(v)
    adj[v].append(u)
s, d = int(t[2 + 2 * m]), int(t[3 + 2 * m])
seen = [False] * (n + 1)
seen[s] = True
queue = deque([s])
while queue:
    u = queue.popleft()
    for v in adj[u]:
        if not seen[v]:
            seen[v] = True
            queue.append(v)
print('YES' if seen[d] else 'NO')
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], m = t[1];
const adj = Array.from({ length: n + 1 }, () => []);
for (let i = 0; i < m; i++) {
  const u = t[2 + 2 * i], v = t[3 + 2 * i];
  adj[u].push(v);
  adj[v].push(u);
}
const s = t[2 + 2 * m], d = t[3 + 2 * m];
const seen = new Array(n + 1).fill(false);
seen[s] = true;
const queue = [s];
for (let head = 0; head < queue.length; head++) {
  for (const v of adj[queue[head]]) {
    if (!seen[v]) {
      seen[v] = true;
      queue.push(v);
    }
  }
}
console.log(seen[d] ? 'YES' : 'NO');
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        int n = ni(), m = ni();
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int i = 0; i < m; i++) {
            int u = ni(), v = ni();
            adj.get(u).add(v);
            adj.get(v).add(u);
        }
        int s = ni(), d = ni();
        boolean[] seen = new boolean[n + 1];
        seen[s] = true;
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(s);
        while (!queue.isEmpty()) {
            int u = queue.poll();
            for (int v : adj.get(u)) {
                if (!seen[v]) {
                    seen[v] = true;
                    queue.add(v);
                }
            }
        }
        System.out.println(seen[d] ? "YES" : "NO");
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    int s, d;
    scanf("%d %d", &s, &d);
    vector<bool> seen(n + 1, false);
    queue<int> q;
    seen[s] = true;
    q.push(s);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            if (!seen[v]) {
                seen[v] = true;
                q.push(v);
            }
        }
    }
    puts(seen[d] ? "YES" : "NO");
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	var n, m int
	fmt.Fscan(in, &n, &m)
	adj := make([][]int, n+1)
	for i := 0; i < m; i++ {
		var u, v int
		fmt.Fscan(in, &u, &v)
		adj[u] = append(adj[u], v)
		adj[v] = append(adj[v], u)
	}
	var s, d int
	fmt.Fscan(in, &s, &d)
	seen := make([]bool, n+1)
	seen[s] = true
	queue := []int{s}
	for head := 0; head < len(queue); head++ {
		for _, v := range adj[queue[head]] {
			if !seen[v] {
				seen[v] = true
				queue = append(queue, v)
			}
		}
	}
	if seen[d] {
		fmt.Println("YES")
	} else {
		fmt.Println("NO")
	}
}
'''})

# ---------------------------------------------------------------- Cây nhị phân đối xứng
X('Cây nhị phân đối xứng',
  ['Cây đối xứng khi cây con trái là ảnh phản chiếu của cây con phải, không chỉ giống nhau về giá trị mà cả về hình dạng.',
   'Hãy so sánh đồng thời một cặp nút (a, b): giá trị phải bằng nhau, và các cặp con cần so tiếp là (con trái của a, con phải của b) và (con phải của a, con trái của b).',
   'Dùng stack hoặc hàng đợi chứa các cặp nút cần so sánh, bắt đầu từ (con trái gốc, con phải gốc). Cặp (rỗng, rỗng) hợp lệ; chỉ một bên rỗng hoặc giá trị khác nhau thì in NO. O(n).'],
  'Duyệt hai cây con của gốc song song theo kiểu gương: với cặp (a, b), hai nút phải cùng tồn tại và cùng giá trị, sau đó đẩy thêm cặp (trái a, phải b) và (phải a, trái b). Dùng stack thay đệ quy để chịu được cây rất sâu. Mỗi nút được xét một lần nên O(n).',
  r'''
import sys

t = sys.stdin.read().split()
n = int(t[0])
val = [0] * (n + 1)
left = [0] * (n + 1)
right = [0] * (n + 1)
for i in range(1, n + 1):
    val[i], left[i], right[i] = int(t[3 * i - 2]), int(t[3 * i - 1]), int(t[3 * i])

ok = True
stack = [(left[1], right[1])]
while stack and ok:
    a, b = stack.pop()
    if a == 0 and b == 0:
        continue
    if a == 0 or b == 0 or val[a] != val[b]:
        ok = False
        break
    stack.append((left[a], right[b]))
    stack.append((right[a], left[b]))
print('YES' if ok else 'NO')
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0];
const val = [0], left = [0], right = [0];
for (let i = 1; i <= n; i++) {
  val.push(t[3 * i - 2]);
  left.push(t[3 * i - 1]);
  right.push(t[3 * i]);
}
let ok = true;
const stack = [[left[1], right[1]]];
while (stack.length > 0) {
  const [a, b] = stack.pop();
  if (a === 0 && b === 0) continue;
  if (a === 0 || b === 0 || val[a] !== val[b]) {
    ok = false;
    break;
  }
  stack.push([left[a], right[b]]);
  stack.push([right[a], left[b]]);
}
console.log(ok ? 'YES' : 'NO');
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        int n = ni();
        int[] val = new int[n + 1], left = new int[n + 1], right = new int[n + 1];
        for (int i = 1; i <= n; i++) {
            val[i] = ni();
            left[i] = ni();
            right[i] = ni();
        }
        boolean ok = true;
        ArrayDeque<int[]> stack = new ArrayDeque<>();
        stack.push(new int[]{left[1], right[1]});
        while (!stack.isEmpty()) {
            int[] p = stack.pop();
            int a = p[0], b = p[1];
            if (a == 0 && b == 0) continue;
            if (a == 0 || b == 0 || val[a] != val[b]) {
                ok = false;
                break;
            }
            stack.push(new int[]{left[a], right[b]});
            stack.push(new int[]{right[a], left[b]});
        }
        System.out.println(ok ? "YES" : "NO");
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    vector<int> val(n + 1), left(n + 1), right(n + 1);
    for (int i = 1; i <= n; i++) scanf("%d %d %d", &val[i], &left[i], &right[i]);
    bool ok = true;
    vector<pair<int, int>> stack = {{left[1], right[1]}};
    while (!stack.empty()) {
        auto [a, b] = stack.back();
        stack.pop_back();
        if (a == 0 && b == 0) continue;
        if (a == 0 || b == 0 || val[a] != val[b]) {
            ok = false;
            break;
        }
        stack.push_back({left[a], right[b]});
        stack.push_back({right[a], left[b]});
    }
    puts(ok ? "YES" : "NO");
}
''', 'go': r'''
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
	val := make([]int, n+1)
	left := make([]int, n+1)
	right := make([]int, n+1)
	for i := 1; i <= n; i++ {
		fmt.Fscan(in, &val[i], &left[i], &right[i])
	}
	ok := true
	stack := [][2]int{{left[1], right[1]}}
	for len(stack) > 0 {
		p := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		a, b := p[0], p[1]
		if a == 0 && b == 0 {
			continue
		}
		if a == 0 || b == 0 || val[a] != val[b] {
			ok = false
			break
		}
		stack = append(stack, [2]int{left[a], right[b]}, [2]int{right[a], left[b]})
	}
	if ok {
		fmt.Println("YES")
	} else {
		fmt.Println("NO")
	}
}
'''})

# ---------------------------------------------------------------- Thời gian lây lan trên lưới
X('Thời gian lây lan trên lưới',
  ['Mỗi phút bệnh lan ra các ô kề cạnh, giống như sóng lan ra từng lớp: thời điểm một cây bị nhiễm chính là khoảng cách ngắn nhất từ nguồn bệnh gần nhất tới nó.',
   'Có nhiều nguồn bệnh cùng lúc, nên hãy đưa tất cả ô X vào hàng đợi với khoảng cách 0 rồi chạy một lần BFS chung (BFS đa nguồn).',
   'Chỉ đi qua ô không phải #. Đáp án là khoảng cách lớn nhất trong các ô ".", hoặc -1 nếu có ô "." mà BFS không chạm tới; không có ô "." thì đáp án 0. O(h * w).'],
  'Chạy BFS đa nguồn từ tất cả ô X cùng lúc, mỗi bước sang ô kề cạnh không phải tường tăng khoảng cách thêm 1. Đáp án là khoảng cách lớn nhất của các cây khỏe; nếu còn cây khỏe chưa được thăm thì in -1. Mỗi ô vào hàng đợi một lần nên O(h * w).',
  r'''
import sys
from collections import deque

lines = sys.stdin.read().split('\n')
h, w = map(int, lines[0].split())
grid = lines[1:1 + h]
dist = [[-1] * w for _ in range(h)]
queue = deque()
for i in range(h):
    for j in range(w):
        if grid[i][j] == 'X':
            dist[i][j] = 0
            queue.append((i, j))
while queue:
    i, j = queue.popleft()
    for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
        if 0 <= a < h and 0 <= b < w and grid[a][b] != '#' and dist[a][b] < 0:
            dist[a][b] = dist[i][j] + 1
            queue.append((a, b))
answer = 0
for i in range(h):
    for j in range(w):
        if grid[i][j] == '.':
            if dist[i][j] < 0:
                answer = -1
                break
            answer = max(answer, dist[i][j])
    if answer < 0:
        break
print(answer)
''',
  r'''
const lines = require('fs').readFileSync(0, 'utf8').split('\n');
const [h, w] = lines[0].split(' ').map(Number);
const grid = lines.slice(1, 1 + h);
const dist = Array.from({ length: h }, () => new Array(w).fill(-1));
const queue = [];
for (let i = 0; i < h; i++) {
  for (let j = 0; j < w; j++) {
    if (grid[i][j] === 'X') {
      dist[i][j] = 0;
      queue.push([i, j]);
    }
  }
}
const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
for (let head = 0; head < queue.length; head++) {
  const [i, j] = queue[head];
  for (const [di, dj] of dirs) {
    const a = i + di, b = j + dj;
    if (a >= 0 && a < h && b >= 0 && b < w && grid[a][b] !== '#' && dist[a][b] < 0) {
      dist[a][b] = dist[i][j] + 1;
      queue.push([a, b]);
    }
  }
}
let answer = 0;
for (let i = 0; i < h && answer >= 0; i++) {
  for (let j = 0; j < w; j++) {
    if (grid[i][j] === '.') {
      if (dist[i][j] < 0) {
        answer = -1;
        break;
      }
      answer = Math.max(answer, dist[i][j]);
    }
  }
}
console.log(answer);
''',
  alt={'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int h = Integer.parseInt(st.nextToken()), w = Integer.parseInt(st.nextToken());
        String[] grid = new String[h];
        for (int i = 0; i < h; i++) grid[i] = br.readLine().trim();
        int[][] dist = new int[h][w];
        int[] queue = new int[h * w];
        int head = 0, tail = 0;
        for (int i = 0; i < h; i++) {
            for (int j = 0; j < w; j++) {
                dist[i][j] = -1;
                if (grid[i].charAt(j) == 'X') {
                    dist[i][j] = 0;
                    queue[tail++] = i * w + j;
                }
            }
        }
        int[] di = {1, -1, 0, 0}, dj = {0, 0, 1, -1};
        while (head < tail) {
            int cur = queue[head++];
            int i = cur / w, j = cur % w;
            for (int k = 0; k < 4; k++) {
                int a = i + di[k], b = j + dj[k];
                if (a >= 0 && a < h && b >= 0 && b < w && grid[a].charAt(b) != '#' && dist[a][b] < 0) {
                    dist[a][b] = dist[i][j] + 1;
                    queue[tail++] = a * w + b;
                }
            }
        }
        int answer = 0;
        for (int i = 0; i < h && answer >= 0; i++) {
            for (int j = 0; j < w; j++) {
                if (grid[i].charAt(j) == '.') {
                    if (dist[i][j] < 0) {
                        answer = -1;
                        break;
                    }
                    answer = Math.max(answer, dist[i][j]);
                }
            }
        }
        System.out.println(answer);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int h, w;
    cin >> h >> w;
    vector<string> grid(h);
    for (auto& row : grid) cin >> row;
    vector<vector<int>> dist(h, vector<int>(w, -1));
    queue<pair<int, int>> q;
    for (int i = 0; i < h; i++)
        for (int j = 0; j < w; j++)
            if (grid[i][j] == 'X') {
                dist[i][j] = 0;
                q.push({i, j});
            }
    const int di[] = {1, -1, 0, 0}, dj[] = {0, 0, 1, -1};
    while (!q.empty()) {
        auto [i, j] = q.front();
        q.pop();
        for (int k = 0; k < 4; k++) {
            int a = i + di[k], b = j + dj[k];
            if (a >= 0 && a < h && b >= 0 && b < w && grid[a][b] != '#' && dist[a][b] < 0) {
                dist[a][b] = dist[i][j] + 1;
                q.push({a, b});
            }
        }
    }
    int answer = 0;
    for (int i = 0; i < h && answer >= 0; i++)
        for (int j = 0; j < w; j++)
            if (grid[i][j] == '.') {
                if (dist[i][j] < 0) {
                    answer = -1;
                    break;
                }
                answer = max(answer, dist[i][j]);
            }
    cout << answer << endl;
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	var h, w int
	fmt.Fscan(in, &h, &w)
	grid := make([]string, h)
	for i := range grid {
		fmt.Fscan(in, &grid[i])
	}
	dist := make([][]int, h)
	queue := make([][2]int, 0, h*w)
	for i := 0; i < h; i++ {
		dist[i] = make([]int, w)
		for j := 0; j < w; j++ {
			dist[i][j] = -1
			if grid[i][j] == 'X' {
				dist[i][j] = 0
				queue = append(queue, [2]int{i, j})
			}
		}
	}
	di := []int{1, -1, 0, 0}
	dj := []int{0, 0, 1, -1}
	for head := 0; head < len(queue); head++ {
		i, j := queue[head][0], queue[head][1]
		for k := 0; k < 4; k++ {
			a, b := i+di[k], j+dj[k]
			if a >= 0 && a < h && b >= 0 && b < w && grid[a][b] != '#' && dist[a][b] < 0 {
				dist[a][b] = dist[i][j] + 1
				queue = append(queue, [2]int{a, b})
			}
		}
	}
	answer := 0
	for i := 0; i < h && answer >= 0; i++ {
		for j := 0; j < w; j++ {
			if grid[i][j] == '.' {
				if dist[i][j] < 0 {
					answer = -1
					break
				}
				if dist[i][j] > answer {
					answer = dist[i][j]
				}
			}
		}
	}
	fmt.Println(answer)
}
'''})

# ---------------------------------------------------------------- Thứ tự học môn tiên quyết
X('Thứ tự học môn tiên quyết',
  ['Ràng buộc "a trước b" là một cạnh có hướng a -> b; một thứ tự hợp lệ chính là sắp xếp tô-pô, và không tồn tại khi có chu trình.',
   'Dùng thuật toán Kahn: đếm số môn tiên quyết (bậc vào) của mỗi môn; môn có bậc vào 0 là học được ngay. Mỗi lần học một môn, giảm bậc vào của các môn phụ thuộc vào nó.',
   'Để có thứ tự từ điển nhỏ nhất, thay hàng đợi bằng min-heap chứa các môn đang học được và luôn lấy môn nhỏ nhất. Nếu cuối cùng học được ít hơn n môn thì có chu trình, in -1. O((n + m) log n).'],
  'Sắp xếp tô-pô theo Kahn: lưu bậc vào của mỗi đỉnh, đẩy các đỉnh bậc 0 vào min-heap, mỗi lần lấy đỉnh nhỏ nhất ra và giảm bậc vào của các đỉnh kề, đỉnh nào về 0 thì đẩy vào heap. Lấy nhỏ nhất ở mỗi bước cho thứ tự từ điển nhỏ nhất; nếu số đỉnh lấy ra nhỏ hơn n thì có chu trình. Độ phức tạp O((n + m) log n).',
  r'''
import heapq
import sys

t = sys.stdin.read().split()
n, m = int(t[0]), int(t[1])
adj = [[] for _ in range(n + 1)]
indeg = [0] * (n + 1)
for i in range(m):
    a, b = int(t[2 + 2 * i]), int(t[3 + 2 * i])
    adj[a].append(b)
    indeg[b] += 1
heap = [v for v in range(1, n + 1) if indeg[v] == 0]
heapq.heapify(heap)
order = []
while heap:
    u = heapq.heappop(heap)
    order.append(u)
    for v in adj[u]:
        indeg[v] -= 1
        if indeg[v] == 0:
            heapq.heappush(heap, v)
print(' '.join(map(str, order)) if len(order) == n else -1)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], m = t[1];
const adj = Array.from({ length: n + 1 }, () => []);
const indeg = new Array(n + 1).fill(0);
for (let i = 0; i < m; i++) {
  const a = t[2 + 2 * i], b = t[3 + 2 * i];
  adj[a].push(b);
  indeg[b]++;
}

// min-heap các số nguyên
const heap = [];
function push(x) {
  heap.push(x);
  let i = heap.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (heap[p] <= heap[i]) break;
    [heap[p], heap[i]] = [heap[i], heap[p]];
    i = p;
  }
}
function pop() {
  const top = heap[0];
  const last = heap.pop();
  if (heap.length > 0) {
    heap[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let s = i;
      if (l < heap.length && heap[l] < heap[s]) s = l;
      if (r < heap.length && heap[r] < heap[s]) s = r;
      if (s === i) break;
      [heap[s], heap[i]] = [heap[i], heap[s]];
      i = s;
    }
  }
  return top;
}

for (let v = 1; v <= n; v++) if (indeg[v] === 0) push(v);
const order = [];
while (heap.length > 0) {
  const u = pop();
  order.push(u);
  for (const v of adj[u]) {
    if (--indeg[v] === 0) push(v);
  }
}
console.log(order.length === n ? order.join(' ') : '-1');
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        int n = ni(), m = ni();
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n + 1];
        for (int i = 0; i < m; i++) {
            int a = ni(), b = ni();
            adj.get(a).add(b);
            indeg[b]++;
        }
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        for (int v = 1; v <= n; v++) if (indeg[v] == 0) heap.add(v);
        StringBuilder sb = new StringBuilder();
        int count = 0;
        while (!heap.isEmpty()) {
            int u = heap.poll();
            if (count++ > 0) sb.append(' ');
            sb.append(u);
            for (int v : adj.get(u)) {
                if (--indeg[v] == 0) heap.add(v);
            }
        }
        System.out.println(count == n ? sb.toString() : "-1");
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<vector<int>> adj(n + 1);
    vector<int> indeg(n + 1, 0);
    for (int i = 0; i < m; i++) {
        int a, b;
        scanf("%d %d", &a, &b);
        adj[a].push_back(b);
        indeg[b]++;
    }
    priority_queue<int, vector<int>, greater<int>> heap;
    for (int v = 1; v <= n; v++)
        if (indeg[v] == 0) heap.push(v);
    vector<int> order;
    while (!heap.empty()) {
        int u = heap.top();
        heap.pop();
        order.push_back(u);
        for (int v : adj[u])
            if (--indeg[v] == 0) heap.push(v);
    }
    if ((int)order.size() != n) {
        puts("-1");
        return 0;
    }
    for (int i = 0; i < n; i++) printf("%d%c", order[i], i + 1 < n ? ' ' : '\n');
}
''', 'go': r'''
package main

import (
	"bufio"
	"container/heap"
	"fmt"
	"os"
	"strconv"
	"strings"
)

type IntHeap []int

func (h IntHeap) Len() int           { return len(h) }
func (h IntHeap) Less(i, j int) bool { return h[i] < h[j] }
func (h IntHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *IntHeap) Push(x any)        { *h = append(*h, x.(int)) }
func (h *IntHeap) Pop() any {
	old := *h
	x := old[len(old)-1]
	*h = old[:len(old)-1]
	return x
}

func main() {
	in := bufio.NewReader(os.Stdin)
	var n, m int
	fmt.Fscan(in, &n, &m)
	adj := make([][]int, n+1)
	indeg := make([]int, n+1)
	for i := 0; i < m; i++ {
		var a, b int
		fmt.Fscan(in, &a, &b)
		adj[a] = append(adj[a], b)
		indeg[b]++
	}
	h := &IntHeap{}
	for v := 1; v <= n; v++ {
		if indeg[v] == 0 {
			heap.Push(h, v)
		}
	}
	order := []string{}
	for h.Len() > 0 {
		u := heap.Pop(h).(int)
		order = append(order, strconv.Itoa(u))
		for _, v := range adj[u] {
			indeg[v]--
			if indeg[v] == 0 {
				heap.Push(h, v)
			}
		}
	}
	if len(order) != n {
		fmt.Println(-1)
		return
	}
	fmt.Println(strings.Join(order, " "))
}
'''})

# ---------------------------------------------------------------- Số đảo và diện tích đảo lớn nhất
X('Số đảo và diện tích đảo lớn nhất',
  ['Mỗi đảo là một thành phần liên thông của các ô 1 (nối qua cạnh chung); cần đếm chúng và đo kích thước.',
   'Quét từng ô; gặp ô 1 chưa thăm thì đó là đảo mới: tăng bộ đếm đảo và "loang" (flood fill) ra mọi ô 1 liên thông, đếm số ô đã loang.',
   'Dùng stack hoặc hàng đợi thay đệ quy (một đảo có thể có 40000 ô), đánh dấu thăm bằng cách đổi ô thành 0 ngay khi đưa vào stack. Đáp án là số lần loang và diện tích lớn nhất. O(h * w).'],
  'Duyệt toàn bộ lưới, mỗi khi gặp ô đất chưa thăm thì bắt đầu một flood fill bằng stack: đánh dấu ô, đẩy các ô đất kề cạnh vào stack và đếm diện tích. Số lần bắt đầu flood fill là số đảo, diện tích lớn nhất là giá trị cực đại của các lần loang. Mỗi ô được xử lý một lần nên O(h * w).',
  r'''
import sys

lines = sys.stdin.read().split('\n')
h, w = map(int, lines[0].split())
grid = [list(row) for row in lines[1:1 + h]]
count = best = 0
for i in range(h):
    for j in range(w):
        if grid[i][j] != '1':
            continue
        count += 1
        grid[i][j] = '0'
        stack = [(i, j)]
        area = 0
        while stack:
            a, b = stack.pop()
            area += 1
            for x, y in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= x < h and 0 <= y < w and grid[x][y] == '1':
                    grid[x][y] = '0'
                    stack.append((x, y))
        best = max(best, area)
print(count, best)
''',
  r'''
const lines = require('fs').readFileSync(0, 'utf8').split('\n');
const [h, w] = lines[0].split(' ').map(Number);
const grid = lines.slice(1, 1 + h).map((row) => row.split(''));
let count = 0, best = 0;
for (let i = 0; i < h; i++) {
  for (let j = 0; j < w; j++) {
    if (grid[i][j] !== '1') continue;
    count++;
    grid[i][j] = '0';
    const stack = [[i, j]];
    let area = 0;
    while (stack.length > 0) {
      const [a, b] = stack.pop();
      area++;
      for (const [x, y] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) {
        if (x >= 0 && x < h && y >= 0 && y < w && grid[x][y] === '1') {
          grid[x][y] = '0';
          stack.push([x, y]);
        }
      }
    }
    best = Math.max(best, area);
  }
}
console.log(count + ' ' + best);
''',
  alt={'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int h = Integer.parseInt(st.nextToken()), w = Integer.parseInt(st.nextToken());
        char[][] grid = new char[h][];
        for (int i = 0; i < h; i++) grid[i] = br.readLine().trim().toCharArray();
        int[] stack = new int[h * w];
        int[] di = {1, -1, 0, 0}, dj = {0, 0, 1, -1};
        int count = 0, best = 0;
        for (int i = 0; i < h; i++) {
            for (int j = 0; j < w; j++) {
                if (grid[i][j] != '1') continue;
                count++;
                grid[i][j] = '0';
                int top = 0, area = 0;
                stack[top++] = i * w + j;
                while (top > 0) {
                    int cur = stack[--top];
                    int a = cur / w, b = cur % w;
                    area++;
                    for (int k = 0; k < 4; k++) {
                        int x = a + di[k], y = b + dj[k];
                        if (x >= 0 && x < h && y >= 0 && y < w && grid[x][y] == '1') {
                            grid[x][y] = '0';
                            stack[top++] = x * w + y;
                        }
                    }
                }
                best = Math.max(best, area);
            }
        }
        System.out.println(count + " " + best);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int h, w;
    cin >> h >> w;
    vector<string> grid(h);
    for (auto& row : grid) cin >> row;
    const int di[] = {1, -1, 0, 0}, dj[] = {0, 0, 1, -1};
    int count = 0, best = 0;
    for (int i = 0; i < h; i++)
        for (int j = 0; j < w; j++) {
            if (grid[i][j] != '1') continue;
            count++;
            grid[i][j] = '0';
            vector<pair<int, int>> stack = {{i, j}};
            int area = 0;
            while (!stack.empty()) {
                auto [a, b] = stack.back();
                stack.pop_back();
                area++;
                for (int k = 0; k < 4; k++) {
                    int x = a + di[k], y = b + dj[k];
                    if (x >= 0 && x < h && y >= 0 && y < w && grid[x][y] == '1') {
                        grid[x][y] = '0';
                        stack.push_back({x, y});
                    }
                }
            }
            best = max(best, area);
        }
    cout << count << " " << best << endl;
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	var h, w int
	fmt.Fscan(in, &h, &w)
	grid := make([][]byte, h)
	for i := range grid {
		var row string
		fmt.Fscan(in, &row)
		grid[i] = []byte(row)
	}
	di := []int{1, -1, 0, 0}
	dj := []int{0, 0, 1, -1}
	count, best := 0, 0
	for i := 0; i < h; i++ {
		for j := 0; j < w; j++ {
			if grid[i][j] != '1' {
				continue
			}
			count++
			grid[i][j] = '0'
			stack := [][2]int{{i, j}}
			area := 0
			for len(stack) > 0 {
				cur := stack[len(stack)-1]
				stack = stack[:len(stack)-1]
				area++
				for k := 0; k < 4; k++ {
					x, y := cur[0]+di[k], cur[1]+dj[k]
					if x >= 0 && x < h && y >= 0 && y < w && grid[x][y] == '1' {
						grid[x][y] = '0'
						stack = append(stack, [2]int{x, y})
					}
				}
			}
			if area > best {
				best = area
			}
		}
	}
	fmt.Println(count, best)
}
'''})

# ---------------------------------------------------------------- Chia hai nhóm không xung đột
X('Chia hai nhóm không xung đột',
  ['Mỗi cặp không ưa nhau là một cạnh; yêu cầu "hai đầu cạnh khác nhóm" chính là bài toán tô hai màu đồ thị (đồ thị hai phía).',
   'Tô màu bằng BFS/DFS: đỉnh đầu tiên của mỗi thành phần có màu 0, mọi hàng xóm được tô màu ngược lại. Nếu gặp cạnh nối hai đỉnh cùng màu thì không chia được.',
   'Duyệt đỉnh theo thứ tự 1..n và bắt đầu BFS ở đỉnh chưa tô, như vậy đỉnh nhỏ nhất của mỗi thành phần luôn có màu 0 (nhóm 1), khớp với quy ước. In các đỉnh màu 0. O(n + m).'],
  'Đồ thị chia được thành hai nhóm khi và chỉ khi nó là đồ thị hai phía (không có chu trình lẻ). Duyệt các đỉnh từ 1 đến n, mỗi đỉnh chưa tô là gốc của một BFS với màu 0; hàng xóm nhận màu ngược lại và nếu gặp cạnh cùng màu thì in NO. Gốc của mỗi thành phần là đỉnh nhỏ nhất nên quy ước nhóm 1 được thỏa. O(n + m).',
  r'''
import sys
from collections import deque

t = sys.stdin.read().split()
n, m = int(t[0]), int(t[1])
adj = [[] for _ in range(n + 1)]
for i in range(m):
    u, v = int(t[2 + 2 * i]), int(t[3 + 2 * i])
    adj[u].append(v)
    adj[v].append(u)
color = [-1] * (n + 1)
ok = True
for start in range(1, n + 1):
    if color[start] != -1:
        continue
    color[start] = 0
    queue = deque([start])
    while queue and ok:
        u = queue.popleft()
        for v in adj[u]:
            if color[v] == -1:
                color[v] = color[u] ^ 1
                queue.append(v)
            elif color[v] == color[u]:
                ok = False
                break
    if not ok:
        break
if ok:
    print('YES')
    print(' '.join(str(v) for v in range(1, n + 1) if color[v] == 0))
else:
    print('NO')
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], m = t[1];
const adj = Array.from({ length: n + 1 }, () => []);
for (let i = 0; i < m; i++) {
  const u = t[2 + 2 * i], v = t[3 + 2 * i];
  adj[u].push(v);
  adj[v].push(u);
}
const color = new Array(n + 1).fill(-1);
let ok = true;
for (let start = 1; start <= n && ok; start++) {
  if (color[start] !== -1) continue;
  color[start] = 0;
  const queue = [start];
  for (let head = 0; head < queue.length && ok; head++) {
    const u = queue[head];
    for (const v of adj[u]) {
      if (color[v] === -1) {
        color[v] = color[u] ^ 1;
        queue.push(v);
      } else if (color[v] === color[u]) {
        ok = false;
        break;
      }
    }
  }
}
if (ok) {
  const first = [];
  for (let v = 1; v <= n; v++) if (color[v] === 0) first.push(v);
  console.log('YES\n' + first.join(' '));
} else {
  console.log('NO');
}
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        int n = ni(), m = ni();
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int i = 0; i < m; i++) {
            int u = ni(), v = ni();
            adj.get(u).add(v);
            adj.get(v).add(u);
        }
        int[] color = new int[n + 1];
        Arrays.fill(color, -1);
        boolean ok = true;
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        for (int start = 1; start <= n && ok; start++) {
            if (color[start] != -1) continue;
            color[start] = 0;
            queue.add(start);
            while (!queue.isEmpty() && ok) {
                int u = queue.poll();
                for (int v : adj.get(u)) {
                    if (color[v] == -1) {
                        color[v] = color[u] ^ 1;
                        queue.add(v);
                    } else if (color[v] == color[u]) {
                        ok = false;
                        break;
                    }
                }
            }
            queue.clear();
        }
        if (!ok) {
            System.out.println("NO");
            return;
        }
        StringBuilder sb = new StringBuilder("YES\n");
        boolean first = true;
        for (int v = 1; v <= n; v++) {
            if (color[v] == 0) {
                if (!first) sb.append(' ');
                sb.append(v);
                first = false;
            }
        }
        System.out.println(sb);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    vector<int> color(n + 1, -1);
    bool ok = true;
    for (int start = 1; start <= n && ok; start++) {
        if (color[start] != -1) continue;
        color[start] = 0;
        queue<int> q;
        q.push(start);
        while (!q.empty() && ok) {
            int u = q.front();
            q.pop();
            for (int v : adj[u]) {
                if (color[v] == -1) {
                    color[v] = color[u] ^ 1;
                    q.push(v);
                } else if (color[v] == color[u]) {
                    ok = false;
                    break;
                }
            }
        }
    }
    if (!ok) {
        puts("NO");
        return 0;
    }
    puts("YES");
    bool first = true;
    for (int v = 1; v <= n; v++) {
        if (color[v] == 0) {
            if (!first) printf(" ");
            printf("%d", v);
            first = false;
        }
    }
    printf("\n");
}
''', 'go': r'''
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
	var n, m int
	fmt.Fscan(in, &n, &m)
	adj := make([][]int, n+1)
	for i := 0; i < m; i++ {
		var u, v int
		fmt.Fscan(in, &u, &v)
		adj[u] = append(adj[u], v)
		adj[v] = append(adj[v], u)
	}
	color := make([]int, n+1)
	for i := range color {
		color[i] = -1
	}
	ok := true
	for start := 1; start <= n && ok; start++ {
		if color[start] != -1 {
			continue
		}
		color[start] = 0
		queue := []int{start}
		for head := 0; head < len(queue) && ok; head++ {
			u := queue[head]
			for _, v := range adj[u] {
				if color[v] == -1 {
					color[v] = color[u] ^ 1
					queue = append(queue, v)
				} else if color[v] == color[u] {
					ok = false
					break
				}
			}
		}
	}
	if !ok {
		fmt.Println("NO")
		return
	}
	var group []string
	for v := 1; v <= n; v++ {
		if color[v] == 0 {
			group = append(group, strconv.Itoa(v))
		}
	}
	fmt.Println("YES")
	fmt.Println(strings.Join(group, " "))
}
'''})

# ---------------------------------------------------------------- Đếm số đường đi ngắn nhất
X('Đếm số đường đi ngắn nhất',
  ['Độ dài đường đi ngắn nhất với trọng số dương tìm bằng Dijkstra. Việc đếm số đường đi chỉ cần thêm một mảng đếm song song với mảng khoảng cách.',
   'Gọi cnt[v] là số đường ngắn nhất từ 1 đến v. Khi nới lỏng cạnh u -> v: nếu tìm được khoảng cách nhỏ hơn thì cnt[v] = cnt[u]; nếu bằng khoảng cách hiện tại thì cnt[v] += cnt[u].',
   'Vì mọi trọng số đều dương, đỉnh u được lấy ra khỏi heap thì cnt[u] đã hoàn chỉnh (mọi đường tới u đi qua các đỉnh gần hơn). Cộng theo modulo 10^9+7, in "dist[n] cnt[n]" hoặc -1 nếu dist[n] vô hạn. O((n + m) log n).'],
  'Chạy Dijkstra từ đỉnh 1 và giữ thêm cnt[v]: khi tìm được đường ngắn hơn thì đặt cnt[v] = cnt[u], khi bằng độ dài hiện tại thì cộng cnt[u] vào cnt[v] (modulo 10^9+7). Trọng số dương đảm bảo cnt[u] đã đầy đủ khi u được lấy ra khỏi heap. Độ phức tạp O((n + m) log n).',
  r'''
import heapq
import sys

MOD = 10**9 + 7
t = sys.stdin.read().split()
n, m = int(t[0]), int(t[1])
adj = [[] for _ in range(n + 1)]
for i in range(m):
    u, v, w = int(t[2 + 3 * i]), int(t[3 + 3 * i]), int(t[4 + 3 * i])
    adj[u].append((v, w))
INF = float('inf')
dist = [INF] * (n + 1)
cnt = [0] * (n + 1)
dist[1], cnt[1] = 0, 1
heap = [(0, 1)]
while heap:
    d, u = heapq.heappop(heap)
    if d > dist[u]:
        continue
    for v, w in adj[u]:
        nd = d + w
        if nd < dist[v]:
            dist[v], cnt[v] = nd, cnt[u]
            heapq.heappush(heap, (nd, v))
        elif nd == dist[v]:
            cnt[v] = (cnt[v] + cnt[u]) % MOD
print(f'{dist[n]} {cnt[n]}' if dist[n] < INF else -1)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const MOD = 1000000007;
const n = t[0], m = t[1];
const adj = Array.from({ length: n + 1 }, () => []);
for (let i = 0; i < m; i++) {
  adj[t[2 + 3 * i]].push([t[3 + 3 * i], t[4 + 3 * i]]);
}

// min-heap các cặp [khoảng cách, đỉnh]
const heap = [];
function push(x) {
  heap.push(x);
  let i = heap.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (heap[p][0] <= heap[i][0]) break;
    [heap[p], heap[i]] = [heap[i], heap[p]];
    i = p;
  }
}
function pop() {
  const top = heap[0];
  const last = heap.pop();
  if (heap.length > 0) {
    heap[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let s = i;
      if (l < heap.length && heap[l][0] < heap[s][0]) s = l;
      if (r < heap.length && heap[r][0] < heap[s][0]) s = r;
      if (s === i) break;
      [heap[s], heap[i]] = [heap[i], heap[s]];
      i = s;
    }
  }
  return top;
}

const dist = new Array(n + 1).fill(Infinity);
const cnt = new Array(n + 1).fill(0);
dist[1] = 0;
cnt[1] = 1;
push([0, 1]);
while (heap.length > 0) {
  const [d, u] = pop();
  if (d > dist[u]) continue;
  for (const [v, w] of adj[u]) {
    const nd = d + w;
    if (nd < dist[v]) {
      dist[v] = nd;
      cnt[v] = cnt[u];
      push([nd, v]);
    } else if (nd === dist[v]) {
      cnt[v] = (cnt[v] + cnt[u]) % MOD;
    }
  }
}
console.log(dist[n] === Infinity ? '-1' : dist[n] + ' ' + cnt[n]);
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        final long MOD = 1_000_000_007L;
        int n = ni(), m = ni();
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int i = 0; i < m; i++) {
            int u = ni(), v = ni(), w = ni();
            adj.get(u).add(new int[]{v, w});
        }
        long[] dist = new long[n + 1];
        Arrays.fill(dist, Long.MAX_VALUE);
        long[] cnt = new long[n + 1];
        dist[1] = 0;
        cnt[1] = 1;
        PriorityQueue<long[]> heap = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
        heap.add(new long[]{0, 1});
        while (!heap.isEmpty()) {
            long[] cur = heap.poll();
            int u = (int) cur[1];
            if (cur[0] > dist[u]) continue;
            for (int[] e : adj.get(u)) {
                long nd = cur[0] + e[1];
                int v = e[0];
                if (nd < dist[v]) {
                    dist[v] = nd;
                    cnt[v] = cnt[u];
                    heap.add(new long[]{nd, v});
                } else if (nd == dist[v]) {
                    cnt[v] = (cnt[v] + cnt[u]) % MOD;
                }
            }
        }
        System.out.println(dist[n] == Long.MAX_VALUE ? "-1" : dist[n] + " " + cnt[n]);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    const long long MOD = 1000000007LL, INF = LLONG_MAX;
    int n, m;
    scanf("%d %d", &n, &m);
    vector<vector<pair<int, int>>> adj(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v, w;
        scanf("%d %d %d", &u, &v, &w);
        adj[u].push_back({v, w});
    }
    vector<long long> dist(n + 1, INF), cnt(n + 1, 0);
    dist[1] = 0;
    cnt[1] = 1;
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
    heap.push({0, 1});
    while (!heap.empty()) {
        auto [d, u] = heap.top();
        heap.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            long long nd = d + w;
            if (nd < dist[v]) {
                dist[v] = nd;
                cnt[v] = cnt[u];
                heap.push({nd, v});
            } else if (nd == dist[v]) {
                cnt[v] = (cnt[v] + cnt[u]) % MOD;
            }
        }
    }
    if (dist[n] == INF) puts("-1");
    else printf("%lld %lld\n", dist[n], cnt[n]);
}
''', 'go': r'''
package main

import (
	"bufio"
	"container/heap"
	"fmt"
	"math"
	"os"
)

type item struct {
	d int64
	v int
}
type MinHeap []item

func (h MinHeap) Len() int           { return len(h) }
func (h MinHeap) Less(i, j int) bool { return h[i].d < h[j].d }
func (h MinHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *MinHeap) Push(x any)        { *h = append(*h, x.(item)) }
func (h *MinHeap) Pop() any {
	old := *h
	x := old[len(old)-1]
	*h = old[:len(old)-1]
	return x
}

type edge struct {
	to int
	w  int64
}

func main() {
	const mod = 1000000007
	in := bufio.NewReader(os.Stdin)
	var n, m int
	fmt.Fscan(in, &n, &m)
	adj := make([][]edge, n+1)
	for i := 0; i < m; i++ {
		var u, v int
		var w int64
		fmt.Fscan(in, &u, &v, &w)
		adj[u] = append(adj[u], edge{v, w})
	}
	dist := make([]int64, n+1)
	cnt := make([]int64, n+1)
	for i := range dist {
		dist[i] = math.MaxInt64
	}
	dist[1], cnt[1] = 0, 1
	h := &MinHeap{{0, 1}}
	for h.Len() > 0 {
		cur := heap.Pop(h).(item)
		u := cur.v
		if cur.d > dist[u] {
			continue
		}
		for _, e := range adj[u] {
			nd := cur.d + e.w
			if nd < dist[e.to] {
				dist[e.to] = nd
				cnt[e.to] = cnt[u]
				heap.Push(h, item{nd, e.to})
			} else if nd == dist[e.to] {
				cnt[e.to] = (cnt[e.to] + cnt[u]) % mod
			}
		}
	}
	if dist[n] == math.MaxInt64 {
		fmt.Println(-1)
	} else {
		fmt.Println(dist[n], cnt[n])
	}
}
'''})

# ---------------------------------------------------------------- Cây khung nhỏ nhất thứ hai
X('Cây khung nhỏ nhất thứ hai',
  ['Trước hết tìm cây khung nhỏ nhất T bằng Kruskal (sắp xếp cạnh, dùng Union-Find). Nếu không nối được đủ n - 1 cạnh thì đồ thị không liên thông.',
   'Cây khung thứ hai chỉ khác T đúng một cạnh: thêm một cạnh ngoài cây (u, v, w) rồi bỏ đi cạnh nặng nhất trên đường đi u -> v trong T. Trọng số đổi một lượng w - (cạnh nặng nhất trên đường đó).',
   'Dựng binary lifting trên T lưu thêm cạnh nặng nhất của mỗi bước nhảy để tính "cạnh nặng nhất trên đường u - v" trong O(log n). Đáp án = tổng T + giá trị nhỏ nhất của w - maxPath(u, v) trên mọi cạnh ngoài cây; không có cạnh ngoài cây thì in -1. Khi hòa trọng số, độ lệch bằng 0 nên đáp án bằng chính tổng T.'],
  'Dùng Kruskal tìm cây khung nhỏ nhất T; kết quả -1 nếu không liên thông. Cây khung nhỏ thứ hai đạt được bằng cách thay đúng một cạnh của T: với mỗi cạnh ngoài cây (u, v, w) thêm vào rồi bỏ cạnh nặng nhất trên đường u - v của T, nên cần truy vấn max cạnh trên đường đi bằng binary lifting. Độ phức tạp O(m log m + m log n).',
  r'''
import sys
from collections import deque

t = sys.stdin.read().split()
n, m = int(t[0]), int(t[1])
edges = [(int(t[2 + 3 * i]), int(t[3 + 3 * i]), int(t[4 + 3 * i])) for i in range(m)]
parent = list(range(n + 1))


def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x


in_tree = [False] * m
adj = [[] for _ in range(n + 1)]
total = joined = 0
for i in sorted(range(m), key=lambda i: edges[i][2]):
    u, v, w = edges[i]
    a, b = find(u), find(v)
    if a != b:
        parent[a] = b
        in_tree[i] = True
        total += w
        joined += 1
        adj[u].append((v, w))
        adj[v].append((u, w))
if joined != n - 1:
    print(-1)
    sys.exit()

LOG = max(1, n.bit_length())
up = [[1] * (n + 1) for _ in range(LOG)]
mx = [[0] * (n + 1) for _ in range(LOG)]
depth = [0] * (n + 1)
seen = [False] * (n + 1)
seen[1] = True
queue = deque([1])
while queue:
    u = queue.popleft()
    for v, w in adj[u]:
        if not seen[v]:
            seen[v] = True
            depth[v] = depth[u] + 1
            up[0][v], mx[0][v] = u, w
            queue.append(v)
for k in range(1, LOG):
    for v in range(1, n + 1):
        mid = up[k - 1][v]
        up[k][v] = up[k - 1][mid]
        mx[k][v] = max(mx[k - 1][v], mx[k - 1][mid])


def path_max(u, v):
    """Trọng số lớn nhất của cạnh trên đường đi u - v trong cây."""
    best = 0
    if depth[u] < depth[v]:
        u, v = v, u
    diff = depth[u] - depth[v]
    for k in range(LOG):
        if (diff >> k) & 1:
            best = max(best, mx[k][u])
            u = up[k][u]
    if u == v:
        return best
    for k in range(LOG - 1, -1, -1):
        if up[k][u] != up[k][v]:
            best = max(best, mx[k][u], mx[k][v])
            u, v = up[k][u], up[k][v]
    return max(best, mx[0][u], mx[0][v])


delta = None
for i, (u, v, w) in enumerate(edges):
    if not in_tree[i]:
        d = w - path_max(u, v)
        if delta is None or d < delta:
            delta = d
print(-1 if delta is None else total + delta)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], m = t[1];
const eu = [], ev = [], ew = [];
for (let i = 0; i < m; i++) {
  eu.push(t[2 + 3 * i]);
  ev.push(t[3 + 3 * i]);
  ew.push(t[4 + 3 * i]);
}
const parent = Array.from({ length: n + 1 }, (_, i) => i);
function find(x) {
  while (parent[x] !== x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}
const order = Array.from({ length: m }, (_, i) => i).sort((a, b) => ew[a] - ew[b] || a - b);
const inTree = new Array(m).fill(false);
const adj = Array.from({ length: n + 1 }, () => []);
let total = 0, joined = 0;
for (const i of order) {
  const a = find(eu[i]), b = find(ev[i]);
  if (a !== b) {
    parent[a] = b;
    inTree[i] = true;
    total += ew[i];
    joined++;
    adj[eu[i]].push([ev[i], ew[i]]);
    adj[ev[i]].push([eu[i], ew[i]]);
  }
}
if (joined !== n - 1) {
  console.log(-1);
} else {
  let LOG = 1;
  while ((1 << LOG) <= n) LOG++;
  const up = Array.from({ length: LOG }, () => new Array(n + 1).fill(1));
  const mx = Array.from({ length: LOG }, () => new Array(n + 1).fill(0));
  const depth = new Array(n + 1).fill(0);
  const seen = new Array(n + 1).fill(false);
  seen[1] = true;
  const queue = [1];
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    for (const [v, w] of adj[u]) {
      if (!seen[v]) {
        seen[v] = true;
        depth[v] = depth[u] + 1;
        up[0][v] = u;
        mx[0][v] = w;
        queue.push(v);
      }
    }
  }
  for (let k = 1; k < LOG; k++) {
    for (let v = 1; v <= n; v++) {
      const mid = up[k - 1][v];
      up[k][v] = up[k - 1][mid];
      mx[k][v] = Math.max(mx[k - 1][v], mx[k - 1][mid]);
    }
  }
  // trọng số lớn nhất của cạnh trên đường đi u - v trong cây
  const pathMax = (u, v) => {
    let best = 0;
    if (depth[u] < depth[v]) [u, v] = [v, u];
    const diff = depth[u] - depth[v];
    for (let k = 0; k < LOG; k++) {
      if ((diff >> k) & 1) {
        best = Math.max(best, mx[k][u]);
        u = up[k][u];
      }
    }
    if (u === v) return best;
    for (let k = LOG - 1; k >= 0; k--) {
      if (up[k][u] !== up[k][v]) {
        best = Math.max(best, mx[k][u], mx[k][v]);
        u = up[k][u];
        v = up[k][v];
      }
    }
    return Math.max(best, mx[0][u], mx[0][v]);
  };
  let delta = Infinity;
  for (let i = 0; i < m; i++) {
    if (!inTree[i]) delta = Math.min(delta, ew[i] - pathMax(eu[i], ev[i]));
  }
  console.log(delta === Infinity ? '-1' : String(total + delta));
}
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    static int[] parent;

    static int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        int n = ni(), m = ni();
        int[] eu = new int[m], ev = new int[m], ew = new int[m];
        Integer[] order = new Integer[m];
        for (int i = 0; i < m; i++) {
            eu[i] = ni();
            ev[i] = ni();
            ew[i] = ni();
            order[i] = i;
        }
        Arrays.sort(order, (a, b) -> ew[a] != ew[b] ? Integer.compare(ew[a], ew[b]) : Integer.compare(a, b));
        parent = new int[n + 1];
        for (int i = 0; i <= n; i++) parent[i] = i;
        boolean[] inTree = new boolean[m];
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        long total = 0;
        int joined = 0;
        for (int i : order) {
            int a = find(eu[i]), b = find(ev[i]);
            if (a != b) {
                parent[a] = b;
                inTree[i] = true;
                total += ew[i];
                joined++;
                adj.get(eu[i]).add(new int[]{ev[i], ew[i]});
                adj.get(ev[i]).add(new int[]{eu[i], ew[i]});
            }
        }
        if (joined != n - 1) {
            System.out.println(-1);
            return;
        }
        int LOG = 1;
        while ((1 << LOG) <= n) LOG++;
        int[][] up = new int[LOG][n + 1];
        int[][] mx = new int[LOG][n + 1];
        for (int[] row : up) Arrays.fill(row, 1);
        int[] depth = new int[n + 1];
        boolean[] seen = new boolean[n + 1];
        seen[1] = true;
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(1);
        while (!queue.isEmpty()) {
            int u = queue.poll();
            for (int[] e : adj.get(u)) {
                int v = e[0];
                if (!seen[v]) {
                    seen[v] = true;
                    depth[v] = depth[u] + 1;
                    up[0][v] = u;
                    mx[0][v] = e[1];
                    queue.add(v);
                }
            }
        }
        for (int k = 1; k < LOG; k++) {
            for (int v = 1; v <= n; v++) {
                int mid = up[k - 1][v];
                up[k][v] = up[k - 1][mid];
                mx[k][v] = Math.max(mx[k - 1][v], mx[k - 1][mid]);
            }
        }
        long delta = Long.MAX_VALUE;
        for (int i = 0; i < m; i++) {
            if (inTree[i]) continue;
            int u = eu[i], v = ev[i], best = 0;
            if (depth[u] < depth[v]) {
                int tmp = u;
                u = v;
                v = tmp;
            }
            int diff = depth[u] - depth[v];
            for (int k = 0; k < LOG; k++) {
                if (((diff >> k) & 1) != 0) {
                    best = Math.max(best, mx[k][u]);
                    u = up[k][u];
                }
            }
            if (u != v) {
                for (int k = LOG - 1; k >= 0; k--) {
                    if (up[k][u] != up[k][v]) {
                        best = Math.max(best, Math.max(mx[k][u], mx[k][v]));
                        u = up[k][u];
                        v = up[k][v];
                    }
                }
                best = Math.max(best, Math.max(mx[0][u], mx[0][v]));
            }
            delta = Math.min(delta, ew[i] - best);
        }
        System.out.println(delta == Long.MAX_VALUE ? "-1" : String.valueOf(total + delta));
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

vector<int> par;

int find(int x) {
    while (par[x] != x) {
        par[x] = par[par[x]];
        x = par[x];
    }
    return x;
}

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<int> eu(m), ev(m), ew(m);
    for (int i = 0; i < m; i++) scanf("%d %d %d", &eu[i], &ev[i], &ew[i]);
    vector<int> order(m);
    iota(order.begin(), order.end(), 0);
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return ew[a] < ew[b]; });
    par.resize(n + 1);
    iota(par.begin(), par.end(), 0);
    vector<bool> inTree(m, false);
    vector<vector<pair<int, int>>> adj(n + 1);
    long long total = 0;
    int joined = 0;
    for (int i : order) {
        int a = find(eu[i]), b = find(ev[i]);
        if (a != b) {
            par[a] = b;
            inTree[i] = true;
            total += ew[i];
            joined++;
            adj[eu[i]].push_back({ev[i], ew[i]});
            adj[ev[i]].push_back({eu[i], ew[i]});
        }
    }
    if (joined != n - 1) {
        puts("-1");
        return 0;
    }
    int LOG = 1;
    while ((1 << LOG) <= n) LOG++;
    vector<vector<int>> up(LOG, vector<int>(n + 1, 1)), mx(LOG, vector<int>(n + 1, 0));
    vector<int> depth(n + 1, 0);
    vector<bool> seen(n + 1, false);
    queue<int> q;
    seen[1] = true;
    q.push(1);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (auto [v, w] : adj[u]) {
            if (!seen[v]) {
                seen[v] = true;
                depth[v] = depth[u] + 1;
                up[0][v] = u;
                mx[0][v] = w;
                q.push(v);
            }
        }
    }
    for (int k = 1; k < LOG; k++)
        for (int v = 1; v <= n; v++) {
            int mid = up[k - 1][v];
            up[k][v] = up[k - 1][mid];
            mx[k][v] = max(mx[k - 1][v], mx[k - 1][mid]);
        }
    // trọng số lớn nhất của cạnh trên đường đi u - v trong cây
    auto pathMax = [&](int u, int v) {
        int best = 0;
        if (depth[u] < depth[v]) swap(u, v);
        int diff = depth[u] - depth[v];
        for (int k = 0; k < LOG; k++)
            if ((diff >> k) & 1) {
                best = max(best, mx[k][u]);
                u = up[k][u];
            }
        if (u == v) return best;
        for (int k = LOG - 1; k >= 0; k--)
            if (up[k][u] != up[k][v]) {
                best = max({best, mx[k][u], mx[k][v]});
                u = up[k][u];
                v = up[k][v];
            }
        return max({best, mx[0][u], mx[0][v]});
    };
    long long delta = LLONG_MAX;
    for (int i = 0; i < m; i++)
        if (!inTree[i]) delta = min(delta, (long long)ew[i] - pathMax(eu[i], ev[i]));
    if (delta == LLONG_MAX) puts("-1");
    else printf("%lld\n", total + delta);
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"sort"
)

var parent []int

func find(x int) int {
	for parent[x] != x {
		parent[x] = parent[parent[x]]
		x = parent[x]
	}
	return x
}

type edge struct{ to, w int }

func main() {
	in := bufio.NewReader(os.Stdin)
	var n, m int
	fmt.Fscan(in, &n, &m)
	eu := make([]int, m)
	ev := make([]int, m)
	ew := make([]int, m)
	order := make([]int, m)
	for i := 0; i < m; i++ {
		fmt.Fscan(in, &eu[i], &ev[i], &ew[i])
		order[i] = i
	}
	sort.SliceStable(order, func(a, b int) bool { return ew[order[a]] < ew[order[b]] })
	parent = make([]int, n+1)
	for i := range parent {
		parent[i] = i
	}
	inTree := make([]bool, m)
	adj := make([][]edge, n+1)
	total, joined := 0, 0
	for _, i := range order {
		a, b := find(eu[i]), find(ev[i])
		if a != b {
			parent[a] = b
			inTree[i] = true
			total += ew[i]
			joined++
			adj[eu[i]] = append(adj[eu[i]], edge{ev[i], ew[i]})
			adj[ev[i]] = append(adj[ev[i]], edge{eu[i], ew[i]})
		}
	}
	if joined != n-1 {
		fmt.Println(-1)
		return
	}
	LOG := 1
	for (1 << LOG) <= n {
		LOG++
	}
	up := make([][]int, LOG)
	mx := make([][]int, LOG)
	for k := 0; k < LOG; k++ {
		up[k] = make([]int, n+1)
		mx[k] = make([]int, n+1)
		for v := range up[k] {
			up[k][v] = 1
		}
	}
	depth := make([]int, n+1)
	seen := make([]bool, n+1)
	seen[1] = true
	queue := []int{1}
	for head := 0; head < len(queue); head++ {
		u := queue[head]
		for _, e := range adj[u] {
			if !seen[e.to] {
				seen[e.to] = true
				depth[e.to] = depth[u] + 1
				up[0][e.to] = u
				mx[0][e.to] = e.w
				queue = append(queue, e.to)
			}
		}
	}
	for k := 1; k < LOG; k++ {
		for v := 1; v <= n; v++ {
			mid := up[k-1][v]
			up[k][v] = up[k-1][mid]
			mx[k][v] = max(mx[k-1][v], mx[k-1][mid])
		}
	}
	// trọng số lớn nhất của cạnh trên đường đi u - v trong cây
	pathMax := func(u, v int) int {
		best := 0
		if depth[u] < depth[v] {
			u, v = v, u
		}
		diff := depth[u] - depth[v]
		for k := 0; k < LOG; k++ {
			if (diff>>k)&1 == 1 {
				best = max(best, mx[k][u])
				u = up[k][u]
			}
		}
		if u == v {
			return best
		}
		for k := LOG - 1; k >= 0; k-- {
			if up[k][u] != up[k][v] {
				best = max(best, max(mx[k][u], mx[k][v]))
				u, v = up[k][u], up[k][v]
			}
		}
		return max(best, max(mx[0][u], mx[0][v]))
	}
	found := false
	delta := 0
	for i := 0; i < m; i++ {
		if inTree[i] {
			continue
		}
		d := ew[i] - pathMax(eu[i], ev[i])
		if !found || d < delta {
			found, delta = true, d
		}
	}
	if !found {
		fmt.Println(-1)
	} else {
		fmt.Println(total + delta)
	}
}
'''})

# ---------------------------------------------------------------- Nút thứ k trên đường đi giữa hai nút
X('Nút thứ k trên đường đi giữa hai nút',
  ['Đường đi u -> v đi lên từ u đến tổ tiên chung gần nhất L (LCA) rồi đi xuống v. Độ dài đường đi (số cạnh) là depth[u] + depth[v] - 2 * depth[L].',
   'Nếu k lớn hơn số cạnh của đường đi thì in -1. Nếu k <= depth[u] - depth[L] thì nút cần tìm là tổ tiên bậc k của u; ngược lại nó nằm ở nửa đi xuống, là tổ tiên bậc (dist - k) của v.',
   'Dựng bảng binary lifting up[j][v] (tổ tiên cách 2^j bậc) bằng BFS từ gốc: dùng nó để đưa hai nút về cùng độ sâu, tìm LCA, và nhảy lên k bậc bằng cách phân tích k thành các bit. Mỗi truy vấn O(log n).'],
  'Dựng cha và độ sâu bằng BFS từ gốc 1, rồi bảng binary lifting up[j][v]. Với truy vấn, tìm LCA L, tính dist = depth[u] + depth[v] - 2 * depth[L]; nếu k > dist thì -1, nếu k thuộc nửa đi lên thì nhảy k bậc từ u, còn lại nhảy dist - k bậc từ v. Tiền xử lý O(n log n), mỗi truy vấn O(log n).',
  r'''
import sys
from collections import deque

t = list(map(int, sys.stdin.read().split()))
n, q = t[0], t[1]
children = [[] for _ in range(n + 1)]
LOG = max(1, n.bit_length())
up = [[1] * (n + 1) for _ in range(LOG)]
for i in range(2, n + 1):
    children[t[i]].append(i)
    up[0][i] = t[i]
depth = [0] * (n + 1)
queue = deque([1])
while queue:
    u = queue.popleft()
    for v in children[u]:
        depth[v] = depth[u] + 1
        queue.append(v)
for k in range(1, LOG):
    prev, cur = up[k - 1], up[k]
    for v in range(1, n + 1):
        cur[v] = prev[prev[v]]


def climb(v, steps):
    """Tổ tiên cách v đúng steps bậc."""
    k = 0
    while steps:
        if steps & 1:
            v = up[k][v]
        steps >>= 1
        k += 1
    return v


out = []
pos = n + 1
for _ in range(q):
    u, v, k = t[pos], t[pos + 1], t[pos + 2]
    pos += 3
    a, b = u, v
    if depth[a] < depth[b]:
        a, b = b, a
    a = climb(a, depth[a] - depth[b])
    if a != b:
        for j in range(LOG - 1, -1, -1):
            if up[j][a] != up[j][b]:
                a, b = up[j][a], up[j][b]
        a = up[0][a]
    lca = a
    dist = depth[u] + depth[v] - 2 * depth[lca]
    if k > dist:
        out.append(-1)
    elif k <= depth[u] - depth[lca]:
        out.append(climb(u, k))
    else:
        out.append(climb(v, dist - k))
print('\n'.join(map(str, out)))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], q = t[1];
let LOG = 1;
while ((1 << LOG) <= n) LOG++;
const up = Array.from({ length: LOG }, () => new Array(n + 1).fill(1));
const children = Array.from({ length: n + 1 }, () => []);
for (let i = 2; i <= n; i++) {
  children[t[i]].push(i);
  up[0][i] = t[i];
}
const depth = new Array(n + 1).fill(0);
const queue = [1];
for (let head = 0; head < queue.length; head++) {
  const u = queue[head];
  for (const v of children[u]) {
    depth[v] = depth[u] + 1;
    queue.push(v);
  }
}
for (let k = 1; k < LOG; k++) {
  for (let v = 1; v <= n; v++) up[k][v] = up[k - 1][up[k - 1][v]];
}
// tổ tiên cách v đúng steps bậc
function climb(v, steps) {
  for (let k = 0; steps > 0; k++, steps >>= 1) {
    if (steps & 1) v = up[k][v];
  }
  return v;
}
const out = [];
let pos = n + 1;
for (let i = 0; i < q; i++) {
  const u = t[pos], v = t[pos + 1], k = t[pos + 2];
  pos += 3;
  let a = u, b = v;
  if (depth[a] < depth[b]) [a, b] = [b, a];
  a = climb(a, depth[a] - depth[b]);
  if (a !== b) {
    for (let j = LOG - 1; j >= 0; j--) {
      if (up[j][a] !== up[j][b]) {
        a = up[j][a];
        b = up[j][b];
      }
    }
    a = up[0][a];
  }
  const dist = depth[u] + depth[v] - 2 * depth[a];
  if (k > dist) out.push(-1);
  else if (k <= depth[u] - depth[a]) out.push(climb(u, k));
  else out.push(climb(v, dist - k));
}
console.log(out.join('\n'));
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    static int[][] up;

    static int climb(int v, int steps) {
        for (int k = 0; steps > 0; k++, steps >>= 1) {
            if ((steps & 1) != 0) v = up[k][v];
        }
        return v;
    }

    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        int n = ni(), q = ni();
        int LOG = 1;
        while ((1 << LOG) <= n) LOG++;
        up = new int[LOG][n + 1];
        for (int[] row : up) Arrays.fill(row, 1);
        List<List<Integer>> children = new ArrayList<>();
        for (int i = 0; i <= n; i++) children.add(new ArrayList<>());
        for (int i = 2; i <= n; i++) {
            int p = ni();
            children.get(p).add(i);
            up[0][i] = p;
        }
        int[] depth = new int[n + 1];
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(1);
        while (!queue.isEmpty()) {
            int u = queue.poll();
            for (int v : children.get(u)) {
                depth[v] = depth[u] + 1;
                queue.add(v);
            }
        }
        for (int k = 1; k < LOG; k++) {
            for (int v = 1; v <= n; v++) up[k][v] = up[k - 1][up[k - 1][v]];
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < q; i++) {
            int u = ni(), v = ni(), k = ni();
            int a = u, b = v;
            if (depth[a] < depth[b]) {
                int tmp = a;
                a = b;
                b = tmp;
            }
            a = climb(a, depth[a] - depth[b]);
            if (a != b) {
                for (int j = LOG - 1; j >= 0; j--) {
                    if (up[j][a] != up[j][b]) {
                        a = up[j][a];
                        b = up[j][b];
                    }
                }
                a = up[0][a];
            }
            int dist = depth[u] + depth[v] - 2 * depth[a];
            int ans;
            if (k > dist) ans = -1;
            else if (k <= depth[u] - depth[a]) ans = climb(u, k);
            else ans = climb(v, dist - k);
            sb.append(ans).append('\n');
        }
        System.out.print(sb);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int LOG;
vector<vector<int>> up;

int climb(int v, int steps) {
    for (int k = 0; steps > 0; k++, steps >>= 1)
        if (steps & 1) v = up[k][v];
    return v;
}

int main() {
    int n, q;
    scanf("%d %d", &n, &q);
    LOG = 1;
    while ((1 << LOG) <= n) LOG++;
    up.assign(LOG, vector<int>(n + 1, 1));
    vector<vector<int>> children(n + 1);
    for (int i = 2; i <= n; i++) {
        int p;
        scanf("%d", &p);
        children[p].push_back(i);
        up[0][i] = p;
    }
    vector<int> depth(n + 1, 0);
    queue<int> bfs;
    bfs.push(1);
    while (!bfs.empty()) {
        int u = bfs.front();
        bfs.pop();
        for (int v : children[u]) {
            depth[v] = depth[u] + 1;
            bfs.push(v);
        }
    }
    for (int k = 1; k < LOG; k++)
        for (int v = 1; v <= n; v++) up[k][v] = up[k - 1][up[k - 1][v]];
    while (q--) {
        int u, v, k;
        scanf("%d %d %d", &u, &v, &k);
        int a = u, b = v;
        if (depth[a] < depth[b]) swap(a, b);
        a = climb(a, depth[a] - depth[b]);
        if (a != b) {
            for (int j = LOG - 1; j >= 0; j--)
                if (up[j][a] != up[j][b]) {
                    a = up[j][a];
                    b = up[j][b];
                }
            a = up[0][a];
        }
        int dist = depth[u] + depth[v] - 2 * depth[a];
        int ans;
        if (k > dist) ans = -1;
        else if (k <= depth[u] - depth[a]) ans = climb(u, k);
        else ans = climb(v, dist - k);
        printf("%d\n", ans);
    }
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

var up [][]int

func climb(v, steps int) int {
	for k := 0; steps > 0; k, steps = k+1, steps>>1 {
		if steps&1 == 1 {
			v = up[k][v]
		}
	}
	return v
}

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var n, q int
	fmt.Fscan(in, &n, &q)
	LOG := 1
	for (1 << LOG) <= n {
		LOG++
	}
	up = make([][]int, LOG)
	for k := range up {
		up[k] = make([]int, n+1)
		for v := range up[k] {
			up[k][v] = 1
		}
	}
	children := make([][]int, n+1)
	for i := 2; i <= n; i++ {
		var p int
		fmt.Fscan(in, &p)
		children[p] = append(children[p], i)
		up[0][i] = p
	}
	depth := make([]int, n+1)
	queue := []int{1}
	for head := 0; head < len(queue); head++ {
		u := queue[head]
		for _, v := range children[u] {
			depth[v] = depth[u] + 1
			queue = append(queue, v)
		}
	}
	for k := 1; k < LOG; k++ {
		for v := 1; v <= n; v++ {
			up[k][v] = up[k-1][up[k-1][v]]
		}
	}
	for ; q > 0; q-- {
		var u, v, k int
		fmt.Fscan(in, &u, &v, &k)
		a, b := u, v
		if depth[a] < depth[b] {
			a, b = b, a
		}
		a = climb(a, depth[a]-depth[b])
		if a != b {
			for j := LOG - 1; j >= 0; j-- {
				if up[j][a] != up[j][b] {
					a, b = up[j][a], up[j][b]
				}
			}
			a = up[0][a]
		}
		dist := depth[u] + depth[v] - 2*depth[a]
		ans := 0
		if k > dist {
			ans = -1
		} else if k <= depth[u]-depth[a] {
			ans = climb(u, k)
		} else {
			ans = climb(v, dist-k)
		}
		fmt.Fprintln(out, ans)
	}
}
'''})

# ---------------------------------------------------------------- Tìm các cầu của đồ thị
X('Tìm các cầu của đồ thị',
  ['Một cạnh là cầu khi nó không nằm trên chu trình nào; nếu có đường khác nối hai đầu cạnh thì gỡ nó đi không làm mất liên thông.',
   'Chạy DFS và ghi thời điểm vào tin[v]; gọi low[v] là thời điểm vào nhỏ nhất đạt được từ cây con của v bằng đúng một cạnh ngược (back edge). Cạnh ngược cho phép "đi vòng" qua cạnh cây.',
   'Cạnh cây (p, v) là cầu khi low[v] > tin[p], tức là cây con của v không thể thoát lên p hoặc tổ tiên của p bằng đường khác. Bỏ qua đúng cạnh cha khi duyệt, và viết DFS không đệ quy vì đồ thị có thể là đường dài 5000 đỉnh. O(n + m).'],
  'Dùng thuật toán low-link của Tarjan: tin[v] là thời điểm vào đỉnh v, low[v] là tin nhỏ nhất đạt được từ cây con của v qua tối đa một cạnh ngược. Cạnh cây (p, v) là cầu khi low[v] > tin[p]. Duyệt từng thành phần liên thông bằng DFS dùng stack tự quản, cuối cùng sắp xếp các cầu; O(n + m) cộng sắp xếp.',
  r'''
import sys

t = sys.stdin.read().split()
n, m = int(t[0]), int(t[1])
adj = [[] for _ in range(n + 1)]
for i in range(m):
    u, v = int(t[2 + 2 * i]), int(t[3 + 2 * i])
    adj[u].append((v, i))
    adj[v].append((u, i))
tin = [0] * (n + 1)
low = [0] * (n + 1)
parent_edge = [-1] * (n + 1)
ptr = [0] * (n + 1)
timer = 1
bridges = []
for root in range(1, n + 1):
    if tin[root]:
        continue
    tin[root] = low[root] = timer
    timer += 1
    stack = [root]
    while stack:
        u = stack[-1]
        if ptr[u] < len(adj[u]):
            v, e = adj[u][ptr[u]]
            ptr[u] += 1
            if e == parent_edge[u]:
                continue
            if tin[v]:
                low[u] = min(low[u], tin[v])  # cạnh ngược
            else:
                tin[v] = low[v] = timer
                timer += 1
                parent_edge[v] = e
                stack.append(v)
        else:
            stack.pop()
            if stack:
                p = stack[-1]
                low[p] = min(low[p], low[u])
                if low[u] > tin[p]:
                    bridges.append((min(p, u), max(p, u)))
bridges.sort()
print('\n'.join([str(len(bridges))] + [f'{a} {b}' for a, b in bridges]))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], m = t[1];
const adj = Array.from({ length: n + 1 }, () => []);
for (let i = 0; i < m; i++) {
  const u = t[2 + 2 * i], v = t[3 + 2 * i];
  adj[u].push([v, i]);
  adj[v].push([u, i]);
}
const tin = new Array(n + 1).fill(0);
const low = new Array(n + 1).fill(0);
const parentEdge = new Array(n + 1).fill(-1);
const ptr = new Array(n + 1).fill(0);
let timer = 1;
const bridges = [];
for (let root = 1; root <= n; root++) {
  if (tin[root]) continue;
  tin[root] = low[root] = timer++;
  const stack = [root];
  while (stack.length > 0) {
    const u = stack[stack.length - 1];
    if (ptr[u] < adj[u].length) {
      const [v, e] = adj[u][ptr[u]++];
      if (e === parentEdge[u]) continue;
      if (tin[v]) {
        low[u] = Math.min(low[u], tin[v]); // cạnh ngược
      } else {
        tin[v] = low[v] = timer++;
        parentEdge[v] = e;
        stack.push(v);
      }
    } else {
      stack.pop();
      if (stack.length > 0) {
        const p = stack[stack.length - 1];
        low[p] = Math.min(low[p], low[u]);
        if (low[u] > tin[p]) bridges.push([Math.min(p, u), Math.max(p, u)]);
      }
    }
  }
}
bridges.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
console.log([String(bridges.length)].concat(bridges.map(([a, b]) => a + ' ' + b)).join('\n'));
''',
  alt={'java': '''
import java.io.*;
import java.util.*;

public class Main {''' + JAVA_IN + r'''
    public static void main(String[] args) throws IOException {
        in = new StreamTokenizer(new BufferedReader(new InputStreamReader(System.in)));
        int n = ni(), m = ni();
        int[] head = new int[n + 1], next = new int[2 * m], to = new int[2 * m];
        Arrays.fill(head, -1);
        for (int i = 0; i < m; i++) {
            int u = ni(), v = ni();
            to[2 * i] = v;
            next[2 * i] = head[u];
            head[u] = 2 * i;
            to[2 * i + 1] = u;
            next[2 * i + 1] = head[v];
            head[v] = 2 * i + 1;
        }
        int[] tin = new int[n + 1], low = new int[n + 1], parentEdge = new int[n + 1], ptr = new int[n + 1];
        Arrays.fill(parentEdge, -1);
        System.arraycopy(head, 0, ptr, 0, n + 1);
        int[] stack = new int[n + 1];
        int timer = 1;
        List<long[]> bridges = new ArrayList<>();
        for (int root = 1; root <= n; root++) {
            if (tin[root] != 0) continue;
            tin[root] = low[root] = timer++;
            int top = 0;
            stack[top++] = root;
            while (top > 0) {
                int u = stack[top - 1];
                if (ptr[u] != -1) {
                    int id = ptr[u];
                    ptr[u] = next[id];
                    if ((id >> 1) == parentEdge[u]) continue;
                    int v = to[id];
                    if (tin[v] != 0) {
                        low[u] = Math.min(low[u], tin[v]);
                    } else {
                        tin[v] = low[v] = timer++;
                        parentEdge[v] = id >> 1;
                        stack[top++] = v;
                    }
                } else {
                    top--;
                    if (top > 0) {
                        int p = stack[top - 1];
                        low[p] = Math.min(low[p], low[u]);
                        if (low[u] > tin[p]) bridges.add(new long[]{Math.min(p, u), Math.max(p, u)});
                    }
                }
            }
        }
        bridges.sort((x, y) -> x[0] != y[0] ? Long.compare(x[0], y[0]) : Long.compare(x[1], y[1]));
        StringBuilder sb = new StringBuilder();
        sb.append(bridges.size()).append('\n');
        for (long[] b : bridges) sb.append(b[0]).append(' ').append(b[1]).append('\n');
        System.out.print(sb);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<vector<pair<int, int>>> adj(n + 1);
    for (int i = 0; i < m; i++) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u].push_back({v, i});
        adj[v].push_back({u, i});
    }
    vector<int> tin(n + 1, 0), low(n + 1, 0), parentEdge(n + 1, -1), ptr(n + 1, 0);
    int timer = 1;
    vector<pair<int, int>> bridges;
    for (int root = 1; root <= n; root++) {
        if (tin[root]) continue;
        tin[root] = low[root] = timer++;
        vector<int> stack = {root};
        while (!stack.empty()) {
            int u = stack.back();
            if (ptr[u] < (int)adj[u].size()) {
                auto [v, e] = adj[u][ptr[u]++];
                if (e == parentEdge[u]) continue;
                if (tin[v]) {
                    low[u] = min(low[u], tin[v]);  // cạnh ngược
                } else {
                    tin[v] = low[v] = timer++;
                    parentEdge[v] = e;
                    stack.push_back(v);
                }
            } else {
                stack.pop_back();
                if (!stack.empty()) {
                    int p = stack.back();
                    low[p] = min(low[p], low[u]);
                    if (low[u] > tin[p]) bridges.push_back({min(p, u), max(p, u)});
                }
            }
        }
    }
    sort(bridges.begin(), bridges.end());
    printf("%d\n", (int)bridges.size());
    for (auto [a, b] : bridges) printf("%d %d\n", a, b);
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"sort"
)

type edge struct{ to, id int }

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var n, m int
	fmt.Fscan(in, &n, &m)
	adj := make([][]edge, n+1)
	for i := 0; i < m; i++ {
		var u, v int
		fmt.Fscan(in, &u, &v)
		adj[u] = append(adj[u], edge{v, i})
		adj[v] = append(adj[v], edge{u, i})
	}
	tin := make([]int, n+1)
	low := make([]int, n+1)
	parentEdge := make([]int, n+1)
	ptr := make([]int, n+1)
	for i := range parentEdge {
		parentEdge[i] = -1
	}
	timer := 1
	var bridges [][2]int
	for root := 1; root <= n; root++ {
		if tin[root] != 0 {
			continue
		}
		tin[root], low[root] = timer, timer
		timer++
		stack := []int{root}
		for len(stack) > 0 {
			u := stack[len(stack)-1]
			if ptr[u] < len(adj[u]) {
				e := adj[u][ptr[u]]
				ptr[u]++
				if e.id == parentEdge[u] {
					continue
				}
				if tin[e.to] != 0 {
					low[u] = min(low[u], tin[e.to]) // cạnh ngược
				} else {
					tin[e.to], low[e.to] = timer, timer
					timer++
					parentEdge[e.to] = e.id
					stack = append(stack, e.to)
				}
			} else {
				stack = stack[:len(stack)-1]
				if len(stack) > 0 {
					p := stack[len(stack)-1]
					low[p] = min(low[p], low[u])
					if low[u] > tin[p] {
						bridges = append(bridges, [2]int{min(p, u), max(p, u)})
					}
				}
			}
		}
	}
	sort.Slice(bridges, func(i, j int) bool {
		if bridges[i][0] != bridges[j][0] {
			return bridges[i][0] < bridges[j][0]
		}
		return bridges[i][1] < bridges[j][1]
	})
	fmt.Fprintln(out, len(bridges))
	for _, b := range bridges {
		fmt.Fprintln(out, b[0], b[1])
	}
}
'''})
