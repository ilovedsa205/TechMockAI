"""Hints and sample solutions for the 'Ma trận và mô phỏng' problems, keyed by problem title."""
from extras_arrays import X

# ---------------------------------------------------------------- EASY
X('Hiệu tổng hai đường chéo',
  ['Ô (i, j) nằm trên đường chéo chính khi nào, và trên đường chéo phụ khi nào? Hãy viết điều kiện theo i và j.',
   'Không cần lưu cả ma trận: vừa đọc từng số vừa cộng vào tổng chính nếu i == j và vào tổng phụ nếu i + j == n - 1.',
   'Cuối cùng in |tổng chính - tổng phụ|. Ô chính giữa khi n lẻ được cộng vào cả hai tổng. Độ phức tạp O(n^2).'],
  'Ô (i, j) thuộc đường chéo chính khi i == j và thuộc đường chéo phụ khi i + j == n - 1. Ta đọc ma trận một lần, cộng dồn vào hai tổng rồi in trị tuyệt đối hiệu của chúng. Độ phức tạp O(n^2) thời gian, O(1) bộ nhớ thêm.',
  r'''
import sys

t = sys.stdin.read().split()
n = int(t[0])
main_sum = anti_sum = 0
for i in range(n):
    main_sum += int(t[1 + i * n + i])
    anti_sum += int(t[1 + i * n + (n - 1 - i)])
print(abs(main_sum - anti_sum))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0];
let mainSum = 0, antiSum = 0;
for (let i = 0; i < n; i++) {
  mainSum += t[1 + i * n + i];
  antiSum += t[1 + i * n + (n - 1 - i)];
}
console.log(Math.abs(mainSum - antiSum));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long mainSum = 0, antiSum = 0;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                long v = Long.parseLong(st.nextToken());
                if (i == j) mainSum += v;
                if (i + j == n - 1) antiSum += v;
            }
        }
        System.out.println(Math.abs(mainSum - antiSum));
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    long long mainSum = 0, antiSum = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            long long v;
            cin >> v;
            if (i == j) mainSum += v;
            if (i + j == n - 1) antiSum += v;
        }
    }
    cout << llabs(mainSum - antiSum) << "\n";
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
	var mainSum, antiSum int64
	for i := 0; i < n; i++ {
		for j := 0; j < n; j++ {
			var v int64
			fmt.Fscan(in, &v)
			if i == j {
				mainSum += v
			}
			if i+j == n-1 {
				antiSum += v
			}
		}
	}
	d := mainSum - antiSum
	if d < 0 {
		d = -d
	}
	fmt.Println(d)
}
'''})

X('Chuyển vị ma trận',
  ['Phần tử ở hàng i, cột j của ma trận gốc sẽ nằm ở đâu trong ma trận chuyển vị? Kích thước kết quả là bao nhiêu?',
   'Ma trận kết quả có c hàng và r cột, với B[j][i] = A[i][j]. Đọc ma trận vào mảng hai chiều trước.',
   'In theo thứ tự: với mỗi cột j của A (0..c-1), in các phần tử A[0][j], A[1][j], ..., A[r-1][j] trên một dòng. O(r*c).'],
  'Hàng của ma trận gốc trở thành cột của ma trận chuyển vị. Ta lưu ma trận rồi in từng cột j của A thành một dòng: A[0][j], A[1][j], ... Độ phức tạp O(r*c).',
  r'''
import sys

t = sys.stdin.read().split()
r, c = int(t[0]), int(t[1])
a = [t[2 + i * c: 2 + (i + 1) * c] for i in range(r)]
print('\n'.join(' '.join(a[i][j] for i in range(r)) for j in range(c)))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const r = Number(t[0]), c = Number(t[1]);
const lines = [];
for (let j = 0; j < c; j++) {
  const row = [];
  for (let i = 0; i < r; i++) row.push(t[2 + i * c + j]);
  lines.push(row.join(' '));
}
console.log(lines.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken());
        int[][] a = new int[r][c];
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++) a[i][j] = Integer.parseInt(st.nextToken());
        StringBuilder sb = new StringBuilder();
        for (int j = 0; j < c; j++) {
            for (int i = 0; i < r; i++) {
                if (i > 0) sb.append(' ');
                sb.append(a[i][j]);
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
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    cin >> r >> c;
    vector<vector<int>> a(r, vector<int>(c));
    for (auto& row : a)
        for (int& v : row) cin >> v;
    for (int j = 0; j < c; j++) {
        for (int i = 0; i < r; i++) {
            if (i) cout << ' ';
            cout << a[i][j];
        }
        cout << "\n";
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
	var r, c int
	fmt.Fscan(in, &r, &c)
	a := make([][]int, r)
	for i := range a {
		a[i] = make([]int, c)
		for j := range a[i] {
			fmt.Fscan(in, &a[i][j])
		}
	}
	for j := 0; j < c; j++ {
		for i := 0; i < r; i++ {
			if i > 0 {
				fmt.Fprint(out, " ")
			}
			fmt.Fprint(out, a[i][j])
		}
		fmt.Fprintln(out)
	}
}
'''})

X('Hàng và cột có tổng lớn nhất',
  ['Bạn cần hai mảng tổng: một cho từng hàng và một cho từng cột. Cả hai tính được trong một lần duyệt ma trận.',
   'Khi đọc ô (i, j) với giá trị v thì cộng v vào rowSum[i] và colSum[j]. Lưu ý các tổng có thể âm nên đừng khởi tạo "lớn nhất" bằng 0.',
   'Duyệt hai mảng tổng, chỉ cập nhật khi tổng lớn hơn hẳn (dấu >) để giữ chỉ số nhỏ nhất khi bằng nhau. In chỉ số đánh từ 1. O(r*c).'],
  'Một lần duyệt ma trận, cộng mỗi giá trị vào tổng hàng và tổng cột tương ứng. Sau đó tìm phần tử lớn nhất của mỗi mảng tổng với phép so sánh lớn hơn hẳn để ưu tiên chỉ số nhỏ. Độ phức tạp O(r*c).',
  r'''
import sys

t = sys.stdin.read().split()
r, c = int(t[0]), int(t[1])
row_sum = [0] * r
col_sum = [0] * c
for i in range(r):
    for j in range(c):
        v = int(t[2 + i * c + j])
        row_sum[i] += v
        col_sum[j] += v
bi = row_sum.index(max(row_sum))  # index trả về vị trí đầu tiên nên chọn chỉ số nhỏ nhất
bj = col_sum.index(max(col_sum))
print(bi + 1, row_sum[bi])
print(bj + 1, col_sum[bj])
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const r = t[0], c = t[1];
const rowSum = new Array(r).fill(0), colSum = new Array(c).fill(0);
for (let i = 0; i < r; i++) {
  for (let j = 0; j < c; j++) {
    const v = t[2 + i * c + j];
    rowSum[i] += v;
    colSum[j] += v;
  }
}
const bi = rowSum.indexOf(Math.max(...rowSum));
const bj = colSum.indexOf(Math.max(...colSum));
console.log((bi + 1) + ' ' + rowSum[bi]);
console.log((bj + 1) + ' ' + colSum[bj]);
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken());
        long[] rowSum = new long[r], colSum = new long[c];
        for (int i = 0; i < r; i++) {
            for (int j = 0; j < c; j++) {
                long v = Long.parseLong(st.nextToken());
                rowSum[i] += v;
                colSum[j] += v;
            }
        }
        int bi = 0, bj = 0;
        for (int i = 1; i < r; i++) if (rowSum[i] > rowSum[bi]) bi = i;
        for (int j = 1; j < c; j++) if (colSum[j] > colSum[bj]) bj = j;
        System.out.println((bi + 1) + " " + rowSum[bi]);
        System.out.println((bj + 1) + " " + colSum[bj]);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    cin >> r >> c;
    vector<long long> rowSum(r, 0), colSum(c, 0);
    for (int i = 0; i < r; i++) {
        for (int j = 0; j < c; j++) {
            long long v;
            cin >> v;
            rowSum[i] += v;
            colSum[j] += v;
        }
    }
    // max_element trả về phần tử đầu tiên khi có nhiều giá trị bằng nhau
    int bi = max_element(rowSum.begin(), rowSum.end()) - rowSum.begin();
    int bj = max_element(colSum.begin(), colSum.end()) - colSum.begin();
    cout << bi + 1 << " " << rowSum[bi] << "\n";
    cout << bj + 1 << " " << colSum[bj] << "\n";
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
	var r, c int
	fmt.Fscan(in, &r, &c)
	rowSum := make([]int64, r)
	colSum := make([]int64, c)
	for i := 0; i < r; i++ {
		for j := 0; j < c; j++ {
			var v int64
			fmt.Fscan(in, &v)
			rowSum[i] += v
			colSum[j] += v
		}
	}
	bi, bj := 0, 0
	for i := 1; i < r; i++ {
		if rowSum[i] > rowSum[bi] {
			bi = i
		}
	}
	for j := 1; j < c; j++ {
		if colSum[j] > colSum[bj] {
			bj = j
		}
	}
	fmt.Println(bi+1, rowSum[bi])
	fmt.Println(bj+1, colSum[bj])
}
'''})

X('Đếm điểm yên ngựa',
  ['Kiểm tra từng ô bằng cách quét cả hàng và cả cột sẽ tốn O(r*c*(r+c)). Có thể tính trước thông tin cho mỗi hàng và mỗi cột.',
   'Tính rowMin[i] là giá trị nhỏ nhất của hàng i và colMax[j] là giá trị lớn nhất của cột j, mỗi mảng một lần duyệt.',
   'Ô (i, j) là điểm yên ngựa khi a[i][j] == rowMin[i] và a[i][j] == colMax[j] (dấu bằng, vì phần tử bằng nhau vẫn được tính). Tổng O(r*c).'],
  'Tính trước giá trị nhỏ nhất của từng hàng và lớn nhất của từng cột, sau đó đếm các ô thỏa đồng thời hai điều kiện. Cách này chỉ cần ba lượt duyệt ma trận nên O(r*c) thay vì O(r*c*(r+c)).',
  r'''
import sys

t = sys.stdin.read().split()
r, c = int(t[0]), int(t[1])
a = [[int(t[2 + i * c + j]) for j in range(c)] for i in range(r)]
row_min = [min(row) for row in a]
col_max = [max(a[i][j] for i in range(r)) for j in range(c)]
print(sum(1 for i in range(r) for j in range(c) if a[i][j] == row_min[i] and a[i][j] == col_max[j]))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const r = t[0], c = t[1];
const at = (i, j) => t[2 + i * c + j];
const rowMin = new Array(r).fill(Infinity), colMax = new Array(c).fill(-Infinity);
for (let i = 0; i < r; i++) {
  for (let j = 0; j < c; j++) {
    rowMin[i] = Math.min(rowMin[i], at(i, j));
    colMax[j] = Math.max(colMax[j], at(i, j));
  }
}
let count = 0;
for (let i = 0; i < r; i++) {
  for (let j = 0; j < c; j++) {
    if (at(i, j) === rowMin[i] && at(i, j) === colMax[j]) count++;
  }
}
console.log(count);
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken());
        int[][] a = new int[r][c];
        int[] rowMin = new int[r], colMax = new int[c];
        Arrays.fill(rowMin, Integer.MAX_VALUE);
        Arrays.fill(colMax, Integer.MIN_VALUE);
        for (int i = 0; i < r; i++) {
            for (int j = 0; j < c; j++) {
                a[i][j] = Integer.parseInt(st.nextToken());
                rowMin[i] = Math.min(rowMin[i], a[i][j]);
                colMax[j] = Math.max(colMax[j], a[i][j]);
            }
        }
        int count = 0;
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++)
                if (a[i][j] == rowMin[i] && a[i][j] == colMax[j]) count++;
        System.out.println(count);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    cin >> r >> c;
    vector<vector<int>> a(r, vector<int>(c));
    vector<int> rowMin(r, INT_MAX), colMax(c, INT_MIN);
    for (int i = 0; i < r; i++) {
        for (int j = 0; j < c; j++) {
            cin >> a[i][j];
            rowMin[i] = min(rowMin[i], a[i][j]);
            colMax[j] = max(colMax[j], a[i][j]);
        }
    }
    int count = 0;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++)
            if (a[i][j] == rowMin[i] && a[i][j] == colMax[j]) count++;
    cout << count << "\n";
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"math"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	var r, c int
	fmt.Fscan(in, &r, &c)
	a := make([][]int, r)
	rowMin := make([]int, r)
	colMax := make([]int, c)
	for i := range rowMin {
		rowMin[i] = math.MaxInt32
	}
	for j := range colMax {
		colMax[j] = math.MinInt32
	}
	for i := 0; i < r; i++ {
		a[i] = make([]int, c)
		for j := 0; j < c; j++ {
			fmt.Fscan(in, &a[i][j])
			if a[i][j] < rowMin[i] {
				rowMin[i] = a[i][j]
			}
			if a[i][j] > colMax[j] {
				colMax[j] = a[i][j]
			}
		}
	}
	count := 0
	for i := 0; i < r; i++ {
		for j := 0; j < c; j++ {
			if a[i][j] == rowMin[i] && a[i][j] == colMax[j] {
				count++
			}
		}
	}
	fmt.Println(count)
}
'''})

# ---------------------------------------------------------------- MEDIUM
X('Duyệt ma trận theo hình xoắn ốc',
  ['Mỗi vòng xoắn đi hết một "khung" chữ nhật bên ngoài rồi thu hẹp vào trong. Hãy theo dõi bốn biên: hàng đầu, hàng cuối, cột trái, cột phải.',
   'Mỗi vòng làm bốn đoạn: đi phải theo hàng top rồi top++, đi xuống theo cột right rồi right--, đi trái theo hàng bottom rồi bottom--, đi lên theo cột left rồi left++.',
   'Sau khi thu hẹp, phải kiểm tra lại top <= bottom trước đoạn đi trái và left <= right trước đoạn đi lên, nếu không ma trận một hàng hoặc một cột sẽ bị in lặp. Mỗi ô được in đúng một lần: O(r*c).'],
  'Duy trì bốn biên top, bottom, left, right và duyệt lần lượt bốn cạnh của khung hiện tại rồi thu hẹp khung. Điểm dễ sai là các trường hợp còn một hàng hoặc một cột, cần kiểm tra biên trước hai cạnh sau. Độ phức tạp O(r*c).',
  r'''
import sys

t = sys.stdin.read().split()
r, c = int(t[0]), int(t[1])
a = [t[2 + i * c: 2 + (i + 1) * c] for i in range(r)]
top, bottom, left, right = 0, r - 1, 0, c - 1
out = []
while top <= bottom and left <= right:
    out.extend(a[top][left:right + 1])            # đi sang phải
    top += 1
    for i in range(top, bottom + 1):              # đi xuống
        out.append(a[i][right])
    right -= 1
    if top <= bottom:                             # đi sang trái
        out.extend(a[bottom][j] for j in range(right, left - 1, -1))
        bottom -= 1
    if left <= right:                             # đi lên
        out.extend(a[i][left] for i in range(bottom, top - 1, -1))
        left += 1
print(' '.join(out))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const r = Number(t[0]), c = Number(t[1]);
const at = (i, j) => t[2 + i * c + j];
let top = 0, bottom = r - 1, left = 0, right = c - 1;
const out = [];
while (top <= bottom && left <= right) {
  for (let j = left; j <= right; j++) out.push(at(top, j));
  top++;
  for (let i = top; i <= bottom; i++) out.push(at(i, right));
  right--;
  if (top <= bottom) {
    for (let j = right; j >= left; j--) out.push(at(bottom, j));
    bottom--;
  }
  if (left <= right) {
    for (let i = bottom; i >= top; i--) out.push(at(i, left));
    left++;
  }
}
console.log(out.join(' '));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken());
        String[][] a = new String[r][c];
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++) a[i][j] = st.nextToken();
        List<String> out = new ArrayList<>();
        int top = 0, bottom = r - 1, left = 0, right = c - 1;
        while (top <= bottom && left <= right) {
            for (int j = left; j <= right; j++) out.add(a[top][j]);
            top++;
            for (int i = top; i <= bottom; i++) out.add(a[i][right]);
            right--;
            if (top <= bottom) {
                for (int j = right; j >= left; j--) out.add(a[bottom][j]);
                bottom--;
            }
            if (left <= right) {
                for (int i = bottom; i >= top; i--) out.add(a[i][left]);
                left++;
            }
        }
        System.out.println(String.join(" ", out));
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    cin >> r >> c;
    vector<vector<int>> a(r, vector<int>(c));
    for (auto& row : a)
        for (int& v : row) cin >> v;
    vector<int> out;
    int top = 0, bottom = r - 1, left = 0, right = c - 1;
    while (top <= bottom && left <= right) {
        for (int j = left; j <= right; j++) out.push_back(a[top][j]);
        top++;
        for (int i = top; i <= bottom; i++) out.push_back(a[i][right]);
        right--;
        if (top <= bottom) {
            for (int j = right; j >= left; j--) out.push_back(a[bottom][j]);
            bottom--;
        }
        if (left <= right) {
            for (int i = bottom; i >= top; i--) out.push_back(a[i][left]);
            left++;
        }
    }
    for (size_t k = 0; k < out.size(); k++) cout << (k ? " " : "") << out[k];
    cout << "\n";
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
	var r, c int
	fmt.Fscan(in, &r, &c)
	a := make([][]int, r)
	for i := range a {
		a[i] = make([]int, c)
		for j := range a[i] {
			fmt.Fscan(in, &a[i][j])
		}
	}
	res := make([]int, 0, r*c)
	top, bottom, left, right := 0, r-1, 0, c-1
	for top <= bottom && left <= right {
		for j := left; j <= right; j++ {
			res = append(res, a[top][j])
		}
		top++
		for i := top; i <= bottom; i++ {
			res = append(res, a[i][right])
		}
		right--
		if top <= bottom {
			for j := right; j >= left; j-- {
				res = append(res, a[bottom][j])
			}
			bottom--
		}
		if left <= right {
			for i := bottom; i >= top; i-- {
				res = append(res, a[i][left])
			}
			left++
		}
	}
	for k, v := range res {
		if k > 0 {
			fmt.Fprint(out, " ")
		}
		fmt.Fprint(out, v)
	}
	fmt.Fprintln(out)
}
'''})

X('Xoay ma trận theo chiều kim đồng hồ',
  ['Xoay 4 lần 90 độ thì trở về ban đầu. Vì vậy với k lên tới 10^9 chỉ cần quan tâm k mod 4.',
   'Với một lần xoay 90 độ thuận chiều kim đồng hồ, ma trận r x c thành c x r và cột đầu của kết quả là hàng cuối của gốc đọc từ trái sang phải. Hãy tìm công thức out[i][j] theo a[..][..].',
   'Với k mod 4: 0 giữ nguyên; 1: out[i][j] = a[r-1-j][i] (kích thước c x r); 2: out[i][j] = a[r-1-i][c-1-j] (r x c); 3: out[i][j] = a[j][c-1-i] (c x r). Mỗi ô xử lý O(1) nên tổng O(r*c).'],
  'Phép xoay có chu kỳ 4 nên chỉ cần xoay k mod 4 lần. Thay vì xoay từng lần, ta dùng thẳng công thức ánh xạ chỉ số cho từng trường hợp 0, 1, 2, 3 và tạo ma trận kết quả với kích thước tương ứng. Độ phức tạp O(r*c).',
  r'''
import sys

t = sys.stdin.read().split()
r, c, k = int(t[0]), int(t[1]), int(t[2])
a = [t[3 + i * c: 3 + (i + 1) * c] for i in range(r)]
k %= 4
if k == 0:
    out = a
elif k == 1:
    out = [[a[r - 1 - j][i] for j in range(r)] for i in range(c)]
elif k == 2:
    out = [[a[r - 1 - i][c - 1 - j] for j in range(c)] for i in range(r)]
else:
    out = [[a[j][c - 1 - i] for j in range(r)] for i in range(c)]
print('\n'.join(' '.join(row) for row in out))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const r = Number(t[0]), c = Number(t[1]), k = Number(t[2]) % 4;
const a = [];
for (let i = 0; i < r; i++) a.push(t.slice(3 + i * c, 3 + (i + 1) * c));
let out;
if (k === 0) out = a;
else if (k === 1) out = Array.from({ length: c }, (_, i) => Array.from({ length: r }, (_, j) => a[r - 1 - j][i]));
else if (k === 2) out = Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => a[r - 1 - i][c - 1 - j]));
else out = Array.from({ length: c }, (_, i) => Array.from({ length: r }, (_, j) => a[j][c - 1 - i]));
console.log(out.map((row) => row.join(' ')).join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken());
        int k = (int) (Long.parseLong(st.nextToken()) % 4);
        String[][] a = new String[r][c];
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++) a[i][j] = st.nextToken();
        int rows = (k % 2 == 0) ? r : c, cols = (k % 2 == 0) ? c : r;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                String v;
                if (k == 0) v = a[i][j];
                else if (k == 1) v = a[r - 1 - j][i];
                else if (k == 2) v = a[r - 1 - i][c - 1 - j];
                else v = a[j][c - 1 - i];
                if (j > 0) sb.append(' ');
                sb.append(v);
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
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    long long k;
    cin >> r >> c >> k;
    k %= 4;
    vector<vector<int>> a(r, vector<int>(c));
    for (auto& row : a)
        for (int& v : row) cin >> v;
    int rows = (k % 2 == 0) ? r : c, cols = (k % 2 == 0) ? c : r;
    for (int i = 0; i < rows; i++) {
        for (int j = 0; j < cols; j++) {
            int v;
            if (k == 0) v = a[i][j];
            else if (k == 1) v = a[r - 1 - j][i];
            else if (k == 2) v = a[r - 1 - i][c - 1 - j];
            else v = a[j][c - 1 - i];
            if (j) cout << ' ';
            cout << v;
        }
        cout << "\n";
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
	var r, c int
	var k int64
	fmt.Fscan(in, &r, &c, &k)
	k %= 4
	a := make([][]int, r)
	for i := range a {
		a[i] = make([]int, c)
		for j := range a[i] {
			fmt.Fscan(in, &a[i][j])
		}
	}
	rows, cols := r, c
	if k%2 == 1 {
		rows, cols = c, r
	}
	for i := 0; i < rows; i++ {
		for j := 0; j < cols; j++ {
			var v int
			switch k {
			case 0:
				v = a[i][j]
			case 1:
				v = a[r-1-j][i]
			case 2:
				v = a[r-1-i][c-1-j]
			default:
				v = a[j][c-1-i]
			}
			if j > 0 {
				fmt.Fprint(out, " ")
			}
			fmt.Fprint(out, v)
		}
		fmt.Fprintln(out)
	}
}
'''})

X('Tìm kiếm trong ma trận sắp xếp hai chiều',
  ['Hãy tận dụng cả hai tính chất sắp xếp. Thử bắt đầu từ một góc đặc biệt, nơi mỗi lần so sánh loại được cả một hàng hoặc một cột.',
   'Bắt đầu từ góc trên phải: nếu giá trị đó lớn hơn x thì cả cột đó (từ ô này trở xuống) đều lớn hơn x, ta đi sang trái; nếu nhỏ hơn x thì cả hàng (từ ô này trở sang trái) đều nhỏ hơn x, ta đi xuống.',
   'Lặp cho tới khi tìm thấy bằng x (YES) hoặc ra khỏi ma trận (NO). Mỗi bước loại một hàng hoặc một cột nên một truy vấn O(r + c), tổng O(q*(r + c)).'],
  'Duyệt kiểu "bậc thang" từ góc trên phải: ô lớn hơn x thì loại cột, ô nhỏ hơn x thì loại hàng. Mỗi truy vấn tốn tối đa r + c bước, nhanh hơn duyệt toàn bộ O(r*c) hay tìm nhị phân từng hàng O(r log c).',
  r'''
import sys

t = sys.stdin.read().split()
r, c = int(t[0]), int(t[1])
a = [list(map(int, t[2 + i * c: 2 + (i + 1) * c])) for i in range(r)]
q = int(t[2 + r * c])
out = []
for x in map(int, t[3 + r * c: 3 + r * c + q]):
    i, j = 0, c - 1
    found = False
    while i < r and j >= 0:
        if a[i][j] == x:
            found = True
            break
        if a[i][j] > x:
            j -= 1
        else:
            i += 1
    out.append('YES' if found else 'NO')
print('\n'.join(out))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const r = t[0], c = t[1];
const at = (i, j) => t[2 + i * c + j];
const q = t[2 + r * c];
const out = [];
for (let k = 0; k < q; k++) {
  const x = t[3 + r * c + k];
  let i = 0, j = c - 1, found = false;
  while (i < r && j >= 0) {
    const v = at(i, j);
    if (v === x) { found = true; break; }
    if (v > x) j--;
    else i++;
  }
  out.push(found ? 'YES' : 'NO');
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken());
        int[][] a = new int[r][c];
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++) a[i][j] = Integer.parseInt(st.nextToken());
        int q = Integer.parseInt(st.nextToken());
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k < q; k++) {
            int x = Integer.parseInt(st.nextToken());
            int i = 0, j = c - 1;
            boolean found = false;
            while (i < r && j >= 0) {
                if (a[i][j] == x) { found = true; break; }
                if (a[i][j] > x) j--;
                else i++;
            }
            sb.append(found ? "YES" : "NO").append('\n');
        }
        System.out.print(sb);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    cin >> r >> c;
    vector<vector<int>> a(r, vector<int>(c));
    for (auto& row : a)
        for (int& v : row) cin >> v;
    int q;
    cin >> q;
    while (q--) {
        int x;
        cin >> x;
        int i = 0, j = c - 1;
        bool found = false;
        while (i < r && j >= 0) {
            if (a[i][j] == x) { found = true; break; }
            if (a[i][j] > x) j--;
            else i++;
        }
        cout << (found ? "YES" : "NO") << "\n";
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
	var r, c int
	fmt.Fscan(in, &r, &c)
	a := make([][]int, r)
	for i := range a {
		a[i] = make([]int, c)
		for j := range a[i] {
			fmt.Fscan(in, &a[i][j])
		}
	}
	var q int
	fmt.Fscan(in, &q)
	for ; q > 0; q-- {
		var x int
		fmt.Fscan(in, &x)
		i, j := 0, c-1
		found := false
		for i < r && j >= 0 {
			if a[i][j] == x {
				found = true
				break
			}
			if a[i][j] > x {
				j--
			} else {
				i++
			}
		}
		if found {
			fmt.Fprintln(out, "YES")
		} else {
			fmt.Fprintln(out, "NO")
		}
	}
}
'''})

X('Trò chơi sự sống của Conway',
  ['Các ô cập nhật đồng thời: nếu sửa ngay trên lưới đang đọc thì các ô phía sau sẽ đếm hàng xóm sai. Cần một lưới mới cho thế hệ kế tiếp.',
   'Với mỗi thế hệ, đếm số hàng xóm sống của từng ô bằng cách duyệt 8 hướng, bỏ qua ô ngoài lưới (coi như chết). Có thể thêm viền chết quanh lưới để khỏi kiểm tra biên.',
   'Quy tắc: sống nếu có đúng 3 hàng xóm, hoặc có 2 hàng xóm và hiện đang sống; còn lại chết. Ghi vào lưới mới rồi hoán đổi. Tổng O(g*r*c*8).'],
  'Mỗi thế hệ tính lưới mới dựa hoàn toàn trên lưới cũ (cập nhật đồng thời), đếm 8 hàng xóm với viền chết quanh lưới để đơn giản hóa biên. Ô sống khi có đúng 3 hàng xóm, hoặc 2 hàng xóm nếu đang sống. Độ phức tạp O(g*r*c).',
  r'''
import sys

t = sys.stdin.read().split()
r, c, g = int(t[0]), int(t[1]), int(t[2])
# lưới có viền chết quanh: kích thước (r + 2) x (c + 2)
cur = [[0] * (c + 2)] + [[0] + [1 if ch == '#' else 0 for ch in t[3 + i]] + [0] for i in range(r)] + [[0] * (c + 2)]
for _ in range(g):
    nxt = [[0] * (c + 2) for _ in range(r + 2)]
    for i in range(1, r + 1):
        up, mid, down, new = cur[i - 1], cur[i], cur[i + 1], nxt[i]
        for j in range(1, c + 1):
            n = up[j - 1] + up[j] + up[j + 1] + mid[j - 1] + mid[j + 1] + down[j - 1] + down[j] + down[j + 1]
            if n == 3 or (n == 2 and mid[j]):
                new[j] = 1
    cur = nxt
print('\n'.join(''.join('#' if v else '.' for v in cur[i][1:c + 1]) for i in range(1, r + 1)))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const r = Number(t[0]), c = Number(t[1]), g = Number(t[2]);
const W = c + 2;
// lưới phẳng có viền chết quanh: (r + 2) x (c + 2)
let cur = new Uint8Array((r + 2) * W);
for (let i = 0; i < r; i++) {
  for (let j = 0; j < c; j++) if (t[3 + i][j] === '#') cur[(i + 1) * W + j + 1] = 1;
}
for (let step = 0; step < g; step++) {
  const nxt = new Uint8Array((r + 2) * W);
  for (let i = 1; i <= r; i++) {
    for (let j = 1; j <= c; j++) {
      const p = i * W + j;
      const n = cur[p - W - 1] + cur[p - W] + cur[p - W + 1] + cur[p - 1] + cur[p + 1] + cur[p + W - 1] + cur[p + W] + cur[p + W + 1];
      if (n === 3 || (n === 2 && cur[p])) nxt[p] = 1;
    }
  }
  cur = nxt;
}
const out = [];
for (let i = 1; i <= r; i++) {
  let row = '';
  for (let j = 1; j <= c; j++) row += cur[i * W + j] ? '#' : '.';
  out.push(row);
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken()), g = Integer.parseInt(st.nextToken());
        int[][] cur = new int[r + 2][c + 2];
        for (int i = 1; i <= r; i++) {
            String row = st.nextToken();
            for (int j = 1; j <= c; j++) cur[i][j] = row.charAt(j - 1) == '#' ? 1 : 0;
        }
        for (int step = 0; step < g; step++) {
            int[][] nxt = new int[r + 2][c + 2];
            for (int i = 1; i <= r; i++) {
                for (int j = 1; j <= c; j++) {
                    int n = 0;
                    for (int di = -1; di <= 1; di++)
                        for (int dj = -1; dj <= 1; dj++)
                            if (di != 0 || dj != 0) n += cur[i + di][j + dj];
                    nxt[i][j] = (n == 3 || (n == 2 && cur[i][j] == 1)) ? 1 : 0;
                }
            }
            cur = nxt;
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 1; i <= r; i++) {
            for (int j = 1; j <= c; j++) sb.append(cur[i][j] == 1 ? '#' : '.');
            sb.append('\n');
        }
        System.out.print(sb);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c, g;
    cin >> r >> c >> g;
    vector<vector<int>> cur(r + 2, vector<int>(c + 2, 0));
    for (int i = 1; i <= r; i++) {
        string row;
        cin >> row;
        for (int j = 1; j <= c; j++) cur[i][j] = row[j - 1] == '#';
    }
    while (g--) {
        vector<vector<int>> nxt(r + 2, vector<int>(c + 2, 0));
        for (int i = 1; i <= r; i++) {
            for (int j = 1; j <= c; j++) {
                int n = 0;
                for (int di = -1; di <= 1; di++)
                    for (int dj = -1; dj <= 1; dj++)
                        if (di || dj) n += cur[i + di][j + dj];
                nxt[i][j] = (n == 3 || (n == 2 && cur[i][j])) ? 1 : 0;
            }
        }
        cur = move(nxt);
    }
    for (int i = 1; i <= r; i++) {
        for (int j = 1; j <= c; j++) cout << (cur[i][j] ? '#' : '.');
        cout << "\n";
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
	var r, c, g int
	fmt.Fscan(in, &r, &c, &g)
	newGrid := func() [][]int {
		m := make([][]int, r+2)
		for i := range m {
			m[i] = make([]int, c+2)
		}
		return m
	}
	cur := newGrid()
	for i := 1; i <= r; i++ {
		var row string
		fmt.Fscan(in, &row)
		for j := 1; j <= c; j++ {
			if row[j-1] == '#' {
				cur[i][j] = 1
			}
		}
	}
	for ; g > 0; g-- {
		nxt := newGrid()
		for i := 1; i <= r; i++ {
			for j := 1; j <= c; j++ {
				n := 0
				for di := -1; di <= 1; di++ {
					for dj := -1; dj <= 1; dj++ {
						if di != 0 || dj != 0 {
							n += cur[i+di][j+dj]
						}
					}
				}
				if n == 3 || (n == 2 && cur[i][j] == 1) {
					nxt[i][j] = 1
				}
			}
		}
		cur = nxt
	}
	for i := 1; i <= r; i++ {
		for j := 1; j <= c; j++ {
			if cur[i][j] == 1 {
				fmt.Fprint(out, "#")
			} else {
				fmt.Fprint(out, ".")
			}
		}
		fmt.Fprintln(out)
	}
}
'''})

# ---------------------------------------------------------------- HARD
X('Tổng hình chữ nhật với cập nhật ô',
  ['Mảng tổng tiền tố 2D trả lời truy vấn rất nhanh nhưng mỗi lần cập nhật phải dựng lại cả bảng. Cần cấu trúc cân bằng giữa cập nhật và truy vấn.',
   'Cây Fenwick (BIT) một chiều lưu tổng tiền tố với cập nhật và truy vấn O(log n); có thể lồng hai cây như vậy thành BIT hai chiều, mỗi thao tác O(log r * log c).',
   'Với prefix(x, y) = tổng hình chữ nhật từ (1,1) đến (x,y), kết quả truy vấn = prefix(x2,y2) - prefix(x1-1,y2) - prefix(x2,y1-1) + prefix(x1-1,y1-1) (bù trừ). Cập nhật: i += i & -i ở vòng ngoài, j += j & -j ở vòng trong.'],
  'Dùng cây Fenwick hai chiều: cập nhật điểm và truy vấn tổng tiền tố đều tốn O(log r * log c). Tổng một hình chữ nhật được suy ra từ bốn tổng tiền tố theo nguyên lý bù trừ. Tổng độ phức tạp O(q * log r * log c) với bộ nhớ O(r*c).',
  r'''
import sys

data = sys.stdin.read().split()
r, c, q = int(data[0]), int(data[1]), int(data[2])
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


def prefix(x, y):
    total = 0
    i = x
    while i > 0:
        row = tree[i]
        j = y
        while j > 0:
            total += row[j]
            j -= j & -j
        i -= i & -i
    return total


pos = 3
out = []
for _ in range(q):
    if data[pos] == '1':
        add(int(data[pos + 1]), int(data[pos + 2]), int(data[pos + 3]))
        pos += 4
    else:
        x1, y1, x2, y2 = (int(v) for v in data[pos + 1: pos + 5])
        out.append(prefix(x2, y2) - prefix(x1 - 1, y2) - prefix(x2, y1 - 1) + prefix(x1 - 1, y1 - 1))
        pos += 5
print('\n'.join(map(str, out)))
''',
  r'''
const data = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const r = data[0], c = data[1], q = data[2];
const W = c + 1;
const tree = new Float64Array((r + 1) * W); // tổng nhỏ (<= 3000 * 100) nên số thực 64 bit vẫn chính xác

function add(x, y, v) {
  for (let i = x; i <= r; i += i & -i)
    for (let j = y; j <= c; j += j & -j) tree[i * W + j] += v;
}

function prefix(x, y) {
  let total = 0;
  for (let i = x; i > 0; i -= i & -i)
    for (let j = y; j > 0; j -= j & -j) total += tree[i * W + j];
  return total;
}

let pos = 3;
const out = [];
for (let k = 0; k < q; k++) {
  if (data[pos] === 1) {
    add(data[pos + 1], data[pos + 2], data[pos + 3]);
    pos += 4;
  } else {
    const [x1, y1, x2, y2] = data.slice(pos + 1, pos + 5);
    out.push(prefix(x2, y2) - prefix(x1 - 1, y2) - prefix(x2, y1 - 1) + prefix(x1 - 1, y1 - 1));
    pos += 5;
  }
}
console.log(out.join('\n'));
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    static int r, c;
    static long[][] tree;

    static void add(int x, int y, long v) {
        for (int i = x; i <= r; i += i & -i)
            for (int j = y; j <= c; j += j & -j) tree[i][j] += v;
    }

    static long prefix(int x, int y) {
        long total = 0;
        for (int i = x; i > 0; i -= i & -i)
            for (int j = y; j > 0; j -= j & -j) total += tree[i][j];
        return total;
    }

    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        r = Integer.parseInt(st.nextToken());
        c = Integer.parseInt(st.nextToken());
        int q = Integer.parseInt(st.nextToken());
        tree = new long[r + 1][c + 1];
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k < q; k++) {
            int type = Integer.parseInt(st.nextToken());
            if (type == 1) {
                int x = Integer.parseInt(st.nextToken()), y = Integer.parseInt(st.nextToken());
                add(x, y, Long.parseLong(st.nextToken()));
            } else {
                int x1 = Integer.parseInt(st.nextToken()), y1 = Integer.parseInt(st.nextToken());
                int x2 = Integer.parseInt(st.nextToken()), y2 = Integer.parseInt(st.nextToken());
                long res = prefix(x2, y2) - prefix(x1 - 1, y2) - prefix(x2, y1 - 1) + prefix(x1 - 1, y1 - 1);
                sb.append(res).append('\n');
            }
        }
        System.out.print(sb);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int r, c;
vector<vector<long long>> tree;

void add(int x, int y, long long v) {
    for (int i = x; i <= r; i += i & -i)
        for (int j = y; j <= c; j += j & -j) tree[i][j] += v;
}

long long prefix(int x, int y) {
    long long total = 0;
    for (int i = x; i > 0; i -= i & -i)
        for (int j = y; j > 0; j -= j & -j) total += tree[i][j];
    return total;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> r >> c >> q;
    tree.assign(r + 1, vector<long long>(c + 1, 0));
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int x, y;
            long long v;
            cin >> x >> y >> v;
            add(x, y, v);
        } else {
            int x1, y1, x2, y2;
            cin >> x1 >> y1 >> x2 >> y2;
            cout << prefix(x2, y2) - prefix(x1 - 1, y2) - prefix(x2, y1 - 1) + prefix(x1 - 1, y1 - 1) << "\n";
        }
    }
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

var (
	r, c int
	tree [][]int64
)

func add(x, y int, v int64) {
	for i := x; i <= r; i += i & -i {
		for j := y; j <= c; j += j & -j {
			tree[i][j] += v
		}
	}
}

func prefix(x, y int) int64 {
	var total int64
	for i := x; i > 0; i -= i & -i {
		for j := y; j > 0; j -= j & -j {
			total += tree[i][j]
		}
	}
	return total
}

func main() {
	in := bufio.NewReader(os.Stdin)
	out := bufio.NewWriter(os.Stdout)
	defer out.Flush()
	var q int
	fmt.Fscan(in, &r, &c, &q)
	tree = make([][]int64, r+1)
	for i := range tree {
		tree[i] = make([]int64, c+1)
	}
	for ; q > 0; q-- {
		var t int
		fmt.Fscan(in, &t)
		if t == 1 {
			var x, y int
			var v int64
			fmt.Fscan(in, &x, &y, &v)
			add(x, y, v)
		} else {
			var x1, y1, x2, y2 int
			fmt.Fscan(in, &x1, &y1, &x2, &y2)
			fmt.Fprintln(out, prefix(x2, y2)-prefix(x1-1, y2)-prefix(x2, y1-1)+prefix(x1-1, y1-1))
		}
	}
}
'''})

X('Hình chữ nhật lớn nhất toàn số 1',
  ['Nếu chỉ xét một hàng, bài toán trở thành tìm hình chữ nhật lớn nhất trong biểu đồ cột (histogram). Làm sao biến từng hàng của ma trận thành một histogram?',
   'Với mỗi hàng, h[j] = số ô 1 liên tiếp tính từ hàng hiện tại đi lên trong cột j (gặp 0 thì h[j] = 0). Sau đó tìm hình chữ nhật lớn nhất trong histogram h.',
   'Histogram giải bằng stack đơn điệu tăng: khi cột hiện tại thấp hơn đỉnh stack, lấy đỉnh ra, chiều cao là cột đó, chiều rộng kéo từ phần tử dưới nó trong stack + 1 tới cột trước hiện tại. Thêm một cột cao 0 ở cuối để đẩy hết stack. Mỗi hàng O(c), tổng O(r*c).'],
  'Với mỗi hàng, dựng histogram chiều cao các cột toàn số 1 kết thúc ở hàng đó, rồi tìm hình chữ nhật lớn nhất trong histogram bằng stack đơn điệu, mỗi cột vào và ra stack đúng một lần. Tổng độ phức tạp O(r*c), vượt trội so với cách thử mọi cặp biên O(r^2*c^2).',
  r'''
import sys

t = sys.stdin.read().split()
r, c = int(t[0]), int(t[1])
heights = [0] * c
best = 0
for i in range(r):
    row = t[2 + i]
    for j in range(c):
        heights[j] = heights[j] + 1 if row[j] == '1' else 0
    stack = []  # chỉ số các cột, chiều cao tăng dần
    for j in range(c + 1):
        h = heights[j] if j < c else 0  # cột giả cao 0 ở cuối để đẩy hết stack
        while stack and heights[stack[-1]] >= h:
            height = heights[stack.pop()]
            left = stack[-1] + 1 if stack else 0
            best = max(best, height * (j - left))
        stack.append(j)
print(best)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const r = Number(t[0]), c = Number(t[1]);
const heights = new Array(c).fill(0);
let best = 0;
for (let i = 0; i < r; i++) {
  const row = t[2 + i];
  for (let j = 0; j < c; j++) heights[j] = row[j] === '1' ? heights[j] + 1 : 0;
  const stack = [];
  for (let j = 0; j <= c; j++) {
    const h = j < c ? heights[j] : 0;
    while (stack.length && heights[stack[stack.length - 1]] >= h) {
      const height = heights[stack.pop()];
      const left = stack.length ? stack[stack.length - 1] + 1 : 0;
      best = Math.max(best, height * (j - left));
    }
    stack.push(j);
  }
}
console.log(best);
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken());
        int[] heights = new int[c + 1]; // phần tử cuối là cột giả cao 0
        int[] stack = new int[c + 2];
        int best = 0;
        for (int i = 0; i < r; i++) {
            String row = st.nextToken();
            for (int j = 0; j < c; j++) heights[j] = row.charAt(j) == '1' ? heights[j] + 1 : 0;
            int top = 0;
            for (int j = 0; j <= c; j++) {
                while (top > 0 && heights[stack[top - 1]] >= heights[j]) {
                    int height = heights[stack[--top]];
                    int left = top > 0 ? stack[top - 1] + 1 : 0;
                    best = Math.max(best, height * (j - left));
                }
                stack[top++] = j;
            }
        }
        System.out.println(best);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    cin >> r >> c;
    vector<int> heights(c + 1, 0);  // phần tử cuối là cột giả cao 0
    int best = 0;
    for (int i = 0; i < r; i++) {
        string row;
        cin >> row;
        for (int j = 0; j < c; j++) heights[j] = row[j] == '1' ? heights[j] + 1 : 0;
        vector<int> stack;
        for (int j = 0; j <= c; j++) {
            while (!stack.empty() && heights[stack.back()] >= heights[j]) {
                int height = heights[stack.back()];
                stack.pop_back();
                int left = stack.empty() ? 0 : stack.back() + 1;
                best = max(best, height * (j - left));
            }
            stack.push_back(j);
        }
    }
    cout << best << "\n";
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
	var r, c int
	fmt.Fscan(in, &r, &c)
	heights := make([]int, c+1) // phần tử cuối là cột giả cao 0
	best := 0
	for i := 0; i < r; i++ {
		var row string
		fmt.Fscan(in, &row)
		for j := 0; j < c; j++ {
			if row[j] == '1' {
				heights[j]++
			} else {
				heights[j] = 0
			}
		}
		stack := []int{}
		for j := 0; j <= c; j++ {
			for len(stack) > 0 && heights[stack[len(stack)-1]] >= heights[j] {
				height := heights[stack[len(stack)-1]]
				stack = stack[:len(stack)-1]
				left := 0
				if len(stack) > 0 {
					left = stack[len(stack)-1] + 1
				}
				if height*(j-left) > best {
					best = height * (j - left)
				}
			}
			stack = append(stack, j)
		}
	}
	fmt.Println(best)
}
'''})

X('Đếm hình chữ nhật con có tổng bằng k',
  ['Có tới O(r^2 * c^2) hình chữ nhật; kể cả khi mỗi hình tính tổng O(1) bằng mảng tổng tiền tố 2D thì vẫn chậm. Hãy cố định bớt một chiều.',
   'Cố định cặp hàng (top, bottom). Cộng dồn các hàng này theo từng cột để được mảng một chiều colSum, lúc đó bài toán thành: đếm số đoạn con liên tiếp của colSum có tổng bằng k.',
   'Đếm đoạn con có tổng k bằng tổng tiền tố và bảng băm: duyệt cột, run += colSum[j], cộng seen[run - k] vào đáp án rồi tăng seen[run] (khởi tạo seen[0] = 1). Tổng O(r^2 * c); nên chọn chiều nhỏ hơn làm chiều cặp hàng.'],
  'Cố định cặp hàng (top, bottom) rồi gộp thành mảng cột colSum; khi đó mỗi hình chữ nhật tương ứng với một đoạn con của colSum, đếm các đoạn có tổng k bằng tổng tiền tố cùng bảng băm. Độ phức tạp O(r^2 * c) (hoán vị ma trận để r là chiều nhỏ hơn), bộ nhớ O(c).',
  r'''
import sys

t = sys.stdin.read().split()
r, c, k = int(t[0]), int(t[1]), int(t[2])
a = [list(map(int, t[3 + i * c: 3 + (i + 1) * c])) for i in range(r)]
if r > c:  # chuyển vị để cặp hàng chạy trên chiều nhỏ hơn
    a = [list(col) for col in zip(*a)]
    r, c = c, r
total = 0
for top in range(r):
    col_sum = [0] * c
    for bottom in range(top, r):
        row = a[bottom]
        seen = {0: 1}
        run = 0
        for j in range(c):
            col_sum[j] += row[j]
            run += col_sum[j]
            total += seen.get(run - k, 0)
            seen[run] = seen.get(run, 0) + 1
print(total)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
let r = t[0], c = t[1];
const k = t[2];
let a = [];
for (let i = 0; i < r; i++) a.push(t.slice(3 + i * c, 3 + (i + 1) * c));
if (r > c) { // chuyển vị để cặp hàng chạy trên chiều nhỏ hơn
  a = Array.from({ length: c }, (_, j) => a.map((row) => row[j]));
  [r, c] = [c, r];
}
let total = 0;
for (let top = 0; top < r; top++) {
  const colSum = new Array(c).fill(0);
  for (let bottom = top; bottom < r; bottom++) {
    const seen = new Map([[0, 1]]);
    let run = 0;
    for (let j = 0; j < c; j++) {
      colSum[j] += a[bottom][j];
      run += colSum[j];
      total += seen.get(run - k) || 0;
      seen.set(run, (seen.get(run) || 0) + 1);
    }
  }
}
console.log(total);
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken());
        long k = Long.parseLong(st.nextToken());
        int[][] a = new int[r][c];
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++) a[i][j] = Integer.parseInt(st.nextToken());
        if (r > c) { // chuyển vị để cặp hàng chạy trên chiều nhỏ hơn
            int[][] b = new int[c][r];
            for (int i = 0; i < r; i++)
                for (int j = 0; j < c; j++) b[j][i] = a[i][j];
            a = b;
            int tmp = r;
            r = c;
            c = tmp;
        }
        long total = 0;
        for (int top = 0; top < r; top++) {
            long[] colSum = new long[c];
            for (int bottom = top; bottom < r; bottom++) {
                HashMap<Long, Integer> seen = new HashMap<>();
                seen.put(0L, 1);
                long run = 0;
                for (int j = 0; j < c; j++) {
                    colSum[j] += a[bottom][j];
                    run += colSum[j];
                    total += seen.getOrDefault(run - k, 0);
                    seen.merge(run, 1, Integer::sum);
                }
            }
        }
        System.out.println(total);
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    long long k;
    cin >> r >> c >> k;
    vector<vector<int>> a(r, vector<int>(c));
    for (auto& row : a)
        for (int& v : row) cin >> v;
    if (r > c) {  // chuyển vị để cặp hàng chạy trên chiều nhỏ hơn
        vector<vector<int>> b(c, vector<int>(r));
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++) b[j][i] = a[i][j];
        a = move(b);
        swap(r, c);
    }
    long long total = 0;
    for (int top = 0; top < r; top++) {
        vector<long long> colSum(c, 0);
        for (int bottom = top; bottom < r; bottom++) {
            unordered_map<long long, int> seen;
            seen[0] = 1;
            long long run = 0;
            for (int j = 0; j < c; j++) {
                colSum[j] += a[bottom][j];
                run += colSum[j];
                auto it = seen.find(run - k);
                if (it != seen.end()) total += it->second;
                seen[run]++;
            }
        }
    }
    cout << total << "\n";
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
	var r, c int
	var k int64
	fmt.Fscan(in, &r, &c, &k)
	a := make([][]int64, r)
	for i := range a {
		a[i] = make([]int64, c)
		for j := range a[i] {
			fmt.Fscan(in, &a[i][j])
		}
	}
	if r > c { // chuyển vị để cặp hàng chạy trên chiều nhỏ hơn
		b := make([][]int64, c)
		for j := range b {
			b[j] = make([]int64, r)
			for i := 0; i < r; i++ {
				b[j][i] = a[i][j]
			}
		}
		a = b
		r, c = c, r
	}
	var total int64
	for top := 0; top < r; top++ {
		colSum := make([]int64, c)
		for bottom := top; bottom < r; bottom++ {
			seen := map[int64]int64{0: 1}
			var run int64
			for j := 0; j < c; j++ {
				colSum[j] += a[bottom][j]
				run += colSum[j]
				total += seen[run-k]
				seen[run]++
			}
		}
	}
	fmt.Println(total)
}
'''})

X('Robot đi thẳng rẽ phải',
  ['Với k lên tới 10^12 ta không thể mô phỏng từng bước. Hãy nghĩ xem có bao nhiêu trạng thái khác nhau mà robot có thể ở.',
   'Trạng thái là bộ (hàng, cột, hướng): tối đa 4*r*c. Bước kế tiếp hoàn toàn được xác định bởi trạng thái hiện tại, nên sau tối đa 4*r*c + 1 bước một trạng thái phải lặp lại (nguyên lý chuồng bồ câu) và từ đó robot đi theo chu kỳ.',
   'Mô phỏng và ghi lại bước đầu tiên gặp mỗi trạng thái. Khi gặp lại trạng thái đã thấy tại bước t (đã gặp lần đầu ở bước s) thì chu kỳ dài t - s. Trạng thái sau k bước (k > s) là trạng thái đã ghi ở bước s + (k - s) mod (t - s). Nếu k nhỏ hơn thì mô phỏng thẳng.'],
  'Hành vi của robot là hàm xác định của trạng thái (hàng, cột, hướng) và có tối đa 4*r*c trạng thái, nên quỹ đạo sớm đi vào một chu kỳ. Ta mô phỏng đến khi gặp lại trạng thái đã có, rồi dùng phép chia lấy dư theo độ dài chu kỳ để nhảy thẳng tới bước k. Độ phức tạp O(r*c) thay vì O(k).',
  r'''
import sys

t = sys.stdin.read().split()
r, c, k = int(t[0]), int(t[1]), int(t[2])
i, j, d = int(t[3]) - 1, int(t[4]) - 1, 'NESW'.index(t[5])
grid = t[6:6 + r]
dr = [-1, 0, 1, 0]
dc = [0, 1, 0, -1]
first = {}  # trạng thái -> bước đầu tiên gặp
path = []   # path[s] = trạng thái sau s bước
step = 0
while step < k and (i, j, d) not in first:
    first[(i, j, d)] = step
    path.append((i, j, d))
    ni, nj = i + dr[d], j + dc[d]
    if 0 <= ni < r and 0 <= nj < c and grid[ni][nj] != '#':
        i, j = ni, nj
    else:
        d = (d + 1) % 4
    step += 1
if step < k:  # trạng thái hiện tại đã gặp ở bước start: có chu kỳ
    start = first[(i, j, d)]
    i, j, d = path[start + (k - start) % (step - start)]
print(i + 1, j + 1, 'NESW'[d])
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const r = Number(t[0]), c = Number(t[1]), k = Number(t[2]);
let i = Number(t[3]) - 1, j = Number(t[4]) - 1, d = 'NESW'.indexOf(t[5]);
const grid = t.slice(6, 6 + r);
const dr = [-1, 0, 1, 0], dc = [0, 1, 0, -1];
const first = new Int32Array(r * c * 4).fill(-1); // bước đầu tiên gặp mỗi trạng thái
const path = [];
let step = 0;
while (step < k && first[(i * c + j) * 4 + d] < 0) {
  first[(i * c + j) * 4 + d] = step;
  path.push([i, j, d]);
  const ni = i + dr[d], nj = j + dc[d];
  if (ni >= 0 && ni < r && nj >= 0 && nj < c && grid[ni][nj] !== '#') { i = ni; j = nj; }
  else d = (d + 1) % 4;
  step++;
}
if (step < k) {
  const start = first[(i * c + j) * 4 + d];
  [i, j, d] = path[start + ((k - start) % (step - start))];
}
console.log((i + 1) + ' ' + (j + 1) + ' ' + 'NESW'[d]);
''',
  alt={'java': r'''
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int r = Integer.parseInt(st.nextToken()), c = Integer.parseInt(st.nextToken());
        long k = Long.parseLong(st.nextToken());
        int i = Integer.parseInt(st.nextToken()) - 1, j = Integer.parseInt(st.nextToken()) - 1;
        int d = "NESW".indexOf(st.nextToken().charAt(0));
        String[] grid = new String[r];
        for (int x = 0; x < r; x++) grid[x] = st.nextToken();
        int[] dr = {-1, 0, 1, 0}, dc = {0, 1, 0, -1};
        int[] first = new int[r * c * 4];
        Arrays.fill(first, -1);
        int[] path = new int[r * c * 4 + 1]; // path[s] = trạng thái sau s bước
        int step = 0;
        while (step < k && first[(i * c + j) * 4 + d] < 0) {
            first[(i * c + j) * 4 + d] = step;
            path[step] = (i * c + j) * 4 + d;
            int ni = i + dr[d], nj = j + dc[d];
            if (ni >= 0 && ni < r && nj >= 0 && nj < c && grid[ni].charAt(nj) != '#') {
                i = ni;
                j = nj;
            } else {
                d = (d + 1) % 4;
            }
            step++;
        }
        if (step < k) {
            int start = first[(i * c + j) * 4 + d];
            int state = path[(int) (start + (k - start) % (step - start))];
            d = state % 4;
            j = (state / 4) % c;
            i = (state / 4) / c;
        }
        System.out.println((i + 1) + " " + (j + 1) + " " + "NESW".charAt(d));
    }
}
''', 'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    long long k;
    cin >> r >> c >> k;
    int i, j;
    string dir;
    cin >> i >> j >> dir;
    i--, j--;
    int d = string("NESW").find(dir[0]);
    vector<string> grid(r);
    for (auto& row : grid) cin >> row;
    const int dr[] = {-1, 0, 1, 0}, dc[] = {0, 1, 0, -1};
    vector<long long> first(r * c * 4, -1);  // bước đầu tiên gặp mỗi trạng thái
    vector<int> path;                        // path[s] = trạng thái sau s bước
    long long step = 0;
    while (step < k && first[(i * c + j) * 4 + d] < 0) {
        first[(i * c + j) * 4 + d] = step;
        path.push_back((i * c + j) * 4 + d);
        int ni = i + dr[d], nj = j + dc[d];
        if (ni >= 0 && ni < r && nj >= 0 && nj < c && grid[ni][nj] != '#') {
            i = ni;
            j = nj;
        } else {
            d = (d + 1) % 4;
        }
        step++;
    }
    if (step < k) {
        long long start = first[(i * c + j) * 4 + d];
        int state = path[start + (k - start) % (step - start)];
        d = state % 4;
        j = (state / 4) % c;
        i = (state / 4) / c;
    }
    cout << i + 1 << " " << j + 1 << " " << "NESW"[d] << "\n";
}
''', 'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"strings"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	var r, c int
	var k int64
	var dir string
	var i, j int
	fmt.Fscan(in, &r, &c, &k, &i, &j, &dir)
	i--
	j--
	d := strings.Index("NESW", dir)
	grid := make([]string, r)
	for x := range grid {
		fmt.Fscan(in, &grid[x])
	}
	dr := []int{-1, 0, 1, 0}
	dc := []int{0, 1, 0, -1}
	first := make([]int64, r*c*4) // bước đầu tiên gặp mỗi trạng thái, -1 nếu chưa gặp
	for x := range first {
		first[x] = -1
	}
	path := []int{} // path[s] = trạng thái sau s bước
	var step int64
	for step < k && first[(i*c+j)*4+d] < 0 {
		first[(i*c+j)*4+d] = step
		path = append(path, (i*c+j)*4+d)
		ni, nj := i+dr[d], j+dc[d]
		if ni >= 0 && ni < r && nj >= 0 && nj < c && grid[ni][nj] != '#' {
			i, j = ni, nj
		} else {
			d = (d + 1) % 4
		}
		step++
	}
	if step < k {
		start := first[(i*c+j)*4+d]
		state := path[start+(k-start)%(step-start)]
		d = state % 4
		j = (state / 4) % c
		i = (state / 4) / c
	}
	fmt.Println(i+1, j+1, string("NESW"[d]))
}
'''})
