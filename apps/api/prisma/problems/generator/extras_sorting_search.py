"""Hints and sample solutions (5 languages) for the sorting-and-searching problems, keyed by problem title."""
from extras_arrays import X

# ---------------------------------------------------------------- EASY
X('Tìm vị trí bằng tìm kiếm nhị phân',
  ['Mảng đã sắp xếp nên không cần duyệt hết: so sánh x với phần tử ở giữa là biết x nằm ở nửa trái hay nửa phải.',
   'Giữ một khoảng [lo, hi] còn có thể chứa x; mỗi bước xét phần tử giữa rồi loại bỏ một nửa khoảng.',
   'Nếu a[mid] == x thì trả về mid; nếu a[mid] < x thì lo = mid + 1, ngược lại hi = mid - 1; khi lo > hi thì x không có, in -1. Mỗi truy vấn O(log n).'],
  'Tìm kiếm nhị phân thu hẹp khoảng tìm kiếm một nửa sau mỗi lần so sánh với phần tử giữa. Mỗi truy vấn tốn O(log n), tổng O(q log n).',
  r'''
import sys

data = sys.stdin.read().split()
n, q = int(data[0]), int(data[1])
a = list(map(int, data[2:2 + n]))
queries = list(map(int, data[2 + n:2 + n + q]))

result = []
for x in queries:
    lo, hi, pos = 0, n - 1, -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == x:
            pos = mid
            break
        if a[mid] < x:
            lo = mid + 1
        else:
            hi = mid - 1
    result.append(pos)
print(' '.join(map(str, result)))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], q = t[1];
const a = t.slice(2, 2 + n);
const result = [];
for (let k = 0; k < q; k++) {
  const x = t[2 + n + k];
  let lo = 0, hi = n - 1, pos = -1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (a[mid] === x) { pos = mid; break; }
    if (a[mid] < x) lo = mid + 1;
    else hi = mid - 1;
  }
  result.push(pos);
}
console.log(result.join(' '));
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int q = Integer.parseInt(st.nextToken());
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = Integer.parseInt(st.nextToken());
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k < q; k++) {
            int x = Integer.parseInt(st.nextToken());
            int lo = 0, hi = n - 1, pos = -1;
            while (lo <= hi) {
                int mid = lo + (hi - lo) / 2; // tránh tràn số khi lo + hi quá lớn
                if (a[mid] == x) { pos = mid; break; }
                if (a[mid] < x) lo = mid + 1;
                else hi = mid - 1;
            }
            if (k > 0) sb.append(' ');
            sb.append(pos);
        }
        System.out.println(sb);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (auto& v : a) cin >> v;
    for (int k = 0; k < q; k++) {
        int x;
        cin >> x;
        int lo = 0, hi = n - 1, pos = -1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == x) { pos = mid; break; }
            if (a[mid] < x) lo = mid + 1;
            else hi = mid - 1;
        }
        cout << pos << (k + 1 < q ? ' ' : '\n');
    }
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
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	writer := bufio.NewWriter(os.Stdout)
	defer writer.Flush()
	var n, q int
	fmt.Fscan(reader, &n, &q)
	a := make([]int, n)
	for i := range a {
		fmt.Fscan(reader, &a[i])
	}
	for k := 0; k < q; k++ {
		var x int
		fmt.Fscan(reader, &x)
		lo, hi, pos := 0, n-1, -1
		for lo <= hi {
			mid := lo + (hi-lo)/2
			if a[mid] == x {
				pos = mid
				break
			}
			if a[mid] < x {
				lo = mid + 1
			} else {
				hi = mid - 1
			}
		}
		if k > 0 {
			fmt.Fprint(writer, " ")
		}
		fmt.Fprint(writer, pos)
	}
	fmt.Fprintln(writer)
}
'''})

X('Vị trí chèn trong mảng đã sắp xếp',
  ['Vị trí cần tìm là số phần tử nhỏ hơn x, và vì mảng đã sắp xếp nên các phần tử nhỏ hơn x nằm liền ở đầu mảng.',
   'Đây là tìm kiếm nhị phân cận dưới (lower bound): tìm vị trí đầu tiên có a[i] >= x, nếu không có thì là n.',
   'Dùng lo = 0, hi = n; khi lo < hi xét mid: nếu a[mid] < x thì lo = mid + 1, ngược lại hi = mid (không loại mid). Kết quả là lo. O(log n).'],
  'Cận dưới của x là vị trí đầu tiên có giá trị không nhỏ hơn x. Tìm kiếm nhị phân với khoảng nửa mở [lo, hi) giữ lại mid khi a[mid] >= x nên luôn tìm được vị trí đầu tiên, kể cả khi có giá trị trùng. Độ phức tạp O(log n).',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
n = data[0]
a = data[1:1 + n]
x = data[1 + n]

lo, hi = 0, n
while lo < hi:
    mid = (lo + hi) // 2
    if a[mid] < x:
        lo = mid + 1
    else:
        hi = mid
print(lo)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0];
const a = t.slice(1, 1 + n);
const x = t[1 + n];
let lo = 0, hi = n;
while (lo < hi) {
  const mid = Math.floor((lo + hi) / 2);
  if (a[mid] < x) lo = mid + 1;
  else hi = mid;
}
console.log(lo);
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = Integer.parseInt(st.nextToken());
        int x = Integer.parseInt(st.nextToken());
        int lo = 0, hi = n;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] < x) lo = mid + 1;
            else hi = mid;
        }
        System.out.println(lo);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    vector<int> a(n);
    for (auto& v : a) scanf("%d", &v);
    int x;
    scanf("%d", &x);
    // lower_bound: vị trí đầu tiên có a[i] >= x
    printf("%d\n", (int)(lower_bound(a.begin(), a.end(), x) - a.begin()));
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
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	var n, x int
	fmt.Fscan(reader, &n)
	a := make([]int, n)
	for i := range a {
		fmt.Fscan(reader, &a[i])
	}
	fmt.Fscan(reader, &x)
	lo, hi := 0, n
	for lo < hi {
		mid := lo + (hi-lo)/2
		if a[mid] < x {
			lo = mid + 1
		} else {
			hi = mid
		}
	}
	fmt.Println(lo)
}
'''})

X('Đếm số lần xuất hiện trong mảng đã sắp xếp',
  ['Các giá trị bằng x nằm liền nhau trong mảng đã sắp xếp, nên chỉ cần biết đoạn [đầu, cuối) của chúng.',
   'Số lần xuất hiện bằng (vị trí đầu tiên có giá trị > x) trừ (vị trí đầu tiên có giá trị >= x).',
   'Viết một hàm tìm kiếm nhị phân tìm vị trí đầu tiên thỏa điều kiện, gọi hai lần với x và x + 1 (hoặc dùng lower_bound/upper_bound). Mỗi truy vấn O(log n).'],
  'Hai lần tìm kiếm nhị phân cho biên trái (đầu tiên >= x) và biên phải (đầu tiên > x); hiệu của chúng là số lần xuất hiện. Tổng O(q log n).',
  r'''
import sys
from bisect import bisect_left, bisect_right

data = list(map(int, sys.stdin.read().split()))
n, q = data[0], data[1]
a = data[2:2 + n]
queries = data[2 + n:2 + n + q]
# bisect_right - bisect_left = số phần tử bằng x
print(' '.join(str(bisect_right(a, x) - bisect_left(a, x)) for x in queries))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], q = t[1];
const a = t.slice(2, 2 + n);

// vị trí đầu tiên có a[i] >= x (strict = false) hoặc a[i] > x (strict = true)
function bound(x, strict) {
  let lo = 0, hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] < x || (strict && a[mid] === x)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const result = [];
for (let k = 0; k < q; k++) {
  const x = t[2 + n + k];
  result.push(bound(x, true) - bound(x, false));
}
console.log(result.join(' '));
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    static int[] a;

    // vị trí đầu tiên có a[i] >= x (strict = false) hoặc a[i] > x (strict = true)
    static int bound(int x, boolean strict) {
        int lo = 0, hi = a.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] < x || (strict && a[mid] == x)) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }

    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int q = Integer.parseInt(st.nextToken());
        a = new int[n];
        for (int i = 0; i < n; i++) a[i] = Integer.parseInt(st.nextToken());
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k < q; k++) {
            int x = Integer.parseInt(st.nextToken());
            if (k > 0) sb.append(' ');
            sb.append(bound(x, true) - bound(x, false));
        }
        System.out.println(sb);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (auto& v : a) cin >> v;
    for (int k = 0; k < q; k++) {
        int x;
        cin >> x;
        auto range = equal_range(a.begin(), a.end(), x);
        cout << (range.second - range.first) << (k + 1 < q ? ' ' : '\n');
    }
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
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	writer := bufio.NewWriter(os.Stdout)
	defer writer.Flush()
	var n, q int
	fmt.Fscan(reader, &n, &q)
	a := make([]int, n)
	for i := range a {
		fmt.Fscan(reader, &a[i])
	}
	for k := 0; k < q; k++ {
		var x int
		fmt.Fscan(reader, &x)
		// SearchInts trả về vị trí đầu tiên có a[i] >= giá trị cần tìm
		count := sort.SearchInts(a, x+1) - sort.SearchInts(a, x)
		if k > 0 {
			fmt.Fprint(writer, " ")
		}
		fmt.Fprint(writer, count)
	}
	fmt.Fprintln(writer)
}
'''})

X('Sắp xếp theo tần suất giảm dần',
  ['Cần biết mỗi giá trị xuất hiện bao nhiêu lần trước khi sắp xếp.',
   'Đếm tần suất bằng bảng băm, rồi sắp xếp mảng theo khóa kép: tần suất giảm dần, nếu bằng nhau thì giá trị tăng dần.',
   'Với ngôn ngữ cần comparator: so sánh cnt[b] với cnt[a] trước, hòa thì so sánh a với b. Sau khi sắp xếp các giá trị bằng nhau tự đứng liền nhau. O(n log n).'],
  'Đếm tần suất của từng giá trị bằng bảng băm rồi sắp xếp toàn bộ mảng với khóa (-tần suất, giá trị). Các phần tử bằng nhau có cùng khóa nên đứng liền nhau. Độ phức tạp O(n log n).',
  r'''
import sys
from collections import Counter

data = list(map(int, sys.stdin.read().split()))
a = data[1:1 + data[0]]
cnt = Counter(a)
a.sort(key=lambda v: (-cnt[v], v))
print(' '.join(map(str, a)))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const a = t.slice(1, 1 + t[0]);
const cnt = new Map();
for (const v of a) cnt.set(v, (cnt.get(v) || 0) + 1);
a.sort((x, y) => cnt.get(y) - cnt.get(x) || x - y);
console.log(a.join(' '));
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        Integer[] a = new Integer[n];
        Map<Integer, Integer> cnt = new HashMap<>();
        for (int i = 0; i < n; i++) {
            a[i] = Integer.parseInt(st.nextToken());
            cnt.merge(a[i], 1, Integer::sum);
        }
        Arrays.sort(a, (x, y) -> {
            int cx = cnt.get(x), cy = cnt.get(y);
            if (cx != cy) return Integer.compare(cy, cx); // tần suất giảm dần
            return Integer.compare(x, y);                // hòa thì giá trị tăng dần
        });
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) {
            if (i > 0) sb.append(' ');
            sb.append(a[i]);
        }
        System.out.println(sb);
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
    map<int, int> cnt;
    for (auto& v : a) {
        cin >> v;
        cnt[v]++;
    }
    sort(a.begin(), a.end(), [&](int x, int y) {
        int cx = cnt[x], cy = cnt[y];
        if (cx != cy) return cx > cy;
        return x < y;
    });
    for (int i = 0; i < n; i++) cout << a[i] << (i + 1 < n ? ' ' : '\n');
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
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	writer := bufio.NewWriter(os.Stdout)
	defer writer.Flush()
	var n int
	fmt.Fscan(reader, &n)
	a := make([]int, n)
	cnt := map[int]int{}
	for i := range a {
		fmt.Fscan(reader, &a[i])
		cnt[a[i]]++
	}
	sort.Slice(a, func(i, j int) bool {
		if cnt[a[i]] != cnt[a[j]] {
			return cnt[a[i]] > cnt[a[j]]
		}
		return a[i] < a[j]
	})
	for i, v := range a {
		if i > 0 {
			fmt.Fprint(writer, " ")
		}
		fmt.Fprint(writer, v)
	}
	fmt.Fprintln(writer)
}
'''})

# ---------------------------------------------------------------- MEDIUM
X('Tìm kiếm trong mảng sắp xếp bị xoay',
  ['Dù bị xoay, mảng vẫn gồm hai đoạn tăng dần; tại bất kỳ vị trí giữa nào, ít nhất một nửa (trái hoặc phải) là đoạn tăng liên tục.',
   'Ở mỗi bước xác định nửa nào đang sắp xếp bằng cách so sánh a[lo] với a[mid], rồi kiểm tra x có nằm trong khoảng giá trị của nửa đó không.',
   'Nếu a[lo] <= a[mid] thì nửa trái tăng: x thuộc [a[lo], a[mid]) thì hi = mid - 1, ngược lại lo = mid + 1. Nếu không thì nửa phải tăng, kiểm tra x thuộc (a[mid], a[hi]]. O(log n) mỗi truy vấn.'],
  'Tại mỗi bước, một trong hai nửa quanh mid luôn sắp xếp bình thường. Ta kiểm tra x có nằm trong khoảng giá trị của nửa đó không để giữ lại nửa đúng, loại nửa còn lại. Mỗi truy vấn O(log n) vì các giá trị khác nhau.',
  r'''
import sys

data = sys.stdin.read().split()
n, q = int(data[0]), int(data[1])
a = list(map(int, data[2:2 + n]))
queries = list(map(int, data[2 + n:2 + n + q]))

result = []
for x in queries:
    lo, hi, pos = 0, n - 1, -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == x:
            pos = mid
            break
        if a[lo] <= a[mid]:  # nửa trái sắp xếp tăng
            if a[lo] <= x < a[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:  # nửa phải sắp xếp tăng
            if a[mid] < x <= a[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    result.append(pos)
print(' '.join(map(str, result)))
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], q = t[1];
const a = t.slice(2, 2 + n);
const result = [];
for (let k = 0; k < q; k++) {
  const x = t[2 + n + k];
  let lo = 0, hi = n - 1, pos = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === x) { pos = mid; break; }
    if (a[lo] <= a[mid]) { // nửa trái tăng
      if (a[lo] <= x && x < a[mid]) hi = mid - 1;
      else lo = mid + 1;
    } else { // nửa phải tăng
      if (a[mid] < x && x <= a[hi]) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  result.push(pos);
}
console.log(result.join(' '));
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int q = Integer.parseInt(st.nextToken());
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = Integer.parseInt(st.nextToken());
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k < q; k++) {
            int x = Integer.parseInt(st.nextToken());
            int lo = 0, hi = n - 1, pos = -1;
            while (lo <= hi) {
                int mid = lo + (hi - lo) / 2;
                if (a[mid] == x) { pos = mid; break; }
                if (a[lo] <= a[mid]) { // nửa trái tăng
                    if (a[lo] <= x && x < a[mid]) hi = mid - 1;
                    else lo = mid + 1;
                } else { // nửa phải tăng
                    if (a[mid] < x && x <= a[hi]) lo = mid + 1;
                    else hi = mid - 1;
                }
            }
            if (k > 0) sb.append(' ');
            sb.append(pos);
        }
        System.out.println(sb);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (auto& v : a) cin >> v;
    for (int k = 0; k < q; k++) {
        int x;
        cin >> x;
        int lo = 0, hi = n - 1, pos = -1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (a[mid] == x) { pos = mid; break; }
            if (a[lo] <= a[mid]) {  // nửa trái tăng
                if (a[lo] <= x && x < a[mid]) hi = mid - 1;
                else lo = mid + 1;
            } else {  // nửa phải tăng
                if (a[mid] < x && x <= a[hi]) lo = mid + 1;
                else hi = mid - 1;
            }
        }
        cout << pos << (k + 1 < q ? ' ' : '\n');
    }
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
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	writer := bufio.NewWriter(os.Stdout)
	defer writer.Flush()
	var n, q int
	fmt.Fscan(reader, &n, &q)
	a := make([]int, n)
	for i := range a {
		fmt.Fscan(reader, &a[i])
	}
	for k := 0; k < q; k++ {
		var x int
		fmt.Fscan(reader, &x)
		lo, hi, pos := 0, n-1, -1
		for lo <= hi {
			mid := lo + (hi-lo)/2
			if a[mid] == x {
				pos = mid
				break
			}
			if a[lo] <= a[mid] { // nửa trái tăng
				if a[lo] <= x && x < a[mid] {
					hi = mid - 1
				} else {
					lo = mid + 1
				}
			} else { // nửa phải tăng
				if a[mid] < x && x <= a[hi] {
					lo = mid + 1
				} else {
					hi = mid - 1
				}
			}
		}
		if k > 0 {
			fmt.Fprint(writer, " ")
		}
		fmt.Fprint(writer, pos)
	}
	fmt.Fprintln(writer)
}
'''})

X('Cắt dây thành các đoạn bằng nhau',
  ['Thử một độ dài L cụ thể: mỗi sợi dây a_i cho được a_i // L đoạn, cộng lại là biết có đủ k đoạn hay không.',
   'Nếu L cắt được đủ k đoạn thì mọi L nhỏ hơn cũng được, nên tính khả thi đơn điệu và có thể tìm kiếm nhị phân trên đáp án L.',
   'Tìm kiếm nhị phân L trong [1, max(a)]: nếu sum(a_i // mid) >= k thì lưu mid và tăng lo, ngược lại giảm hi. Nếu tổng độ dài < k in 0. Độ phức tạp O(n log max(a)).'],
  'Tính khả thi của độ dài L là đơn điệu (L càng nhỏ càng dễ), nên ta tìm kiếm nhị phân trên L và kiểm tra bằng tổng a_i // L. Mỗi lần kiểm tra O(n), tổng O(n log max(a)).',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
a = data[2:2 + n]

if sum(a) < k:
    print(0)
else:
    lo, hi = 1, max(a)  # lo = 1 luôn khả thi vì tổng >= k
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if sum(x // mid for x in a) >= k:
            lo = mid
        else:
            hi = mid - 1
    print(lo)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], k = t[1];
const a = t.slice(2, 2 + n);

const pieces = (len) => a.reduce((s, x) => s + Math.floor(x / len), 0);
let lo = 1, hi = Math.max(...a);
if (pieces(1) < k) {
  console.log(0);
} else {
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (pieces(mid) >= k) lo = mid;
    else hi = mid - 1;
  }
  console.log(lo);
}
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    static long[] a;

    static long pieces(long len) {
        long total = 0;
        for (long x : a) total += x / len;
        return total;
    }

    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long k = Long.parseLong(st.nextToken());
        a = new long[n];
        long max = 0;
        for (int i = 0; i < n; i++) {
            a[i] = Long.parseLong(st.nextToken());
            max = Math.max(max, a[i]);
        }
        if (pieces(1) < k) {
            System.out.println(0);
            return;
        }
        long lo = 1, hi = max;
        while (lo < hi) {
            long mid = (lo + hi + 1) / 2;
            if (pieces(mid) >= k) lo = mid;
            else hi = mid - 1;
        }
        System.out.println(lo);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long k;
    scanf("%d %lld", &n, &k);
    vector<long long> a(n);
    for (auto& v : a) scanf("%lld", &v);
    auto pieces = [&](long long len) {
        long long total = 0;
        for (long long x : a) total += x / len;
        return total;
    };
    if (pieces(1) < k) {
        puts("0");
        return 0;
    }
    long long lo = 1, hi = *max_element(a.begin(), a.end());
    while (lo < hi) {
        long long mid = (lo + hi + 1) / 2;
        if (pieces(mid) >= k) lo = mid;
        else hi = mid - 1;
    }
    printf("%lld\n", lo);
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
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	var n int
	var k int64
	fmt.Fscan(reader, &n, &k)
	a := make([]int64, n)
	var hi int64
	for i := range a {
		fmt.Fscan(reader, &a[i])
		if a[i] > hi {
			hi = a[i]
		}
	}
	pieces := func(length int64) int64 {
		var total int64
		for _, x := range a {
			total += x / length
		}
		return total
	}
	if pieces(1) < k {
		fmt.Println(0)
		return
	}
	var lo int64 = 1
	for lo < hi {
		mid := (lo + hi + 1) / 2
		if pieces(mid) >= k {
			lo = mid
		} else {
			hi = mid - 1
		}
	}
	fmt.Println(lo)
}
'''})

X('Ghép các số thành số lớn nhất',
  ['Sắp xếp theo giá trị số học không đúng: 9 và 91 cho 991 chứ không phải 919. Cần quy tắc so sánh riêng cho hai số.',
   'Hai số x, y (viết dưới dạng chuỗi) nên đặt x trước y khi chuỗi x+y lớn hơn y+x; quan hệ này nhất quán nên dùng được làm comparator.',
   'Sắp xếp các chuỗi theo comparator đó rồi nối lại; nếu kết quả bắt đầu bằng ký tự 0 thì mọi số đều là 0, in "0". O(n log n) so sánh, mỗi so sánh O(độ dài).'],
  'Với hai chuỗi x, y, đặt x trước y nếu x+y > y+x; thứ tự này có tính bắc cầu nên sắp xếp theo nó cho đáp án tối ưu. Nối các chuỗi sau khi sắp xếp, và trả về 0 nếu số đầu tiên là 0.',
  r'''
import sys
from functools import cmp_to_key

data = sys.stdin.read().split()
a = data[1:1 + int(data[0])]


def compare(x, y):
    if x + y > y + x:
        return -1  # x đứng trước
    if x + y < y + x:
        return 1
    return 0


a.sort(key=cmp_to_key(compare))
result = ''.join(a)
print('0' if result[0] == '0' else result)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean);
const a = t.slice(1, 1 + Number(t[0]));
a.sort((x, y) => {
  if (x + y > y + x) return -1; // x đứng trước
  if (x + y < y + x) return 1;
  return 0;
});
const result = a.join('');
console.log(result[0] === '0' ? '0' : result);
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        String[] a = new String[n];
        for (int i = 0; i < n; i++) a[i] = st.nextToken();
        // x đứng trước y khi x+y lớn hơn y+x
        Arrays.sort(a, (x, y) -> (y + x).compareTo(x + y));
        StringBuilder sb = new StringBuilder();
        for (String s : a) sb.append(s);
        System.out.println(sb.charAt(0) == '0' ? "0" : sb.toString());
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
    vector<string> a(n);
    for (auto& s : a) cin >> s;
    sort(a.begin(), a.end(), [](const string& x, const string& y) { return x + y > y + x; });
    string result;
    for (auto& s : a) result += s;
    cout << (result[0] == '0' ? string("0") : result) << '\n';
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
	"sort"
	"strings"
)

func main() {
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	var n int
	fmt.Fscan(reader, &n)
	a := make([]string, n)
	for i := range a {
		fmt.Fscan(reader, &a[i])
	}
	sort.Slice(a, func(i, j int) bool { return a[i]+a[j] > a[j]+a[i] })
	result := strings.Join(a, "")
	if result[0] == '0' {
		result = "0"
	}
	fmt.Println(result)
}
'''})

X('Đếm số nghịch thế',
  ['Đếm từng cặp (i, j) là O(n^2), quá chậm khi n lớn. Cần đếm nhiều nghịch thế cùng lúc.',
   'Khi sắp xếp trộn, hai nửa trái/phải đã sắp xếp: khi phần tử của nửa phải được lấy trước một phần tử của nửa trái thì nó nhỏ hơn mọi phần tử còn lại của nửa trái.',
   'Trong bước trộn, nếu right[j] < left[i] thì cộng thêm (số phần tử còn lại của left) vào đáp án. Tổng = nghịch thế trái + phải + chéo. O(n log n).'],
  'Dùng sắp xếp trộn và đếm các nghịch thế chéo trong lúc trộn: mỗi khi phần tử bên phải nhỏ hơn phần tử trái đang xét, nó tạo nghịch thế với mọi phần tử còn lại của nửa trái. Độ phức tạp O(n log n).',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
a = data[1:1 + data[0]]


def sort_count(arr):
    """Trả về (mảng đã sắp xếp, số nghịch thế)."""
    if len(arr) <= 1:
        return arr, 0
    mid = len(arr) // 2
    left, count_left = sort_count(arr[:mid])
    right, count_right = sort_count(arr[mid:])
    merged, i, j, cross = [], 0, 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            cross += len(left) - i  # right[j] nhỏ hơn mọi phần tử còn lại của left
            j += 1
    merged += left[i:]
    merged += right[j:]
    return merged, count_left + count_right + cross


print(sort_count(a)[1])
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const a = t.slice(1, 1 + t[0]);

function sortCount(arr) {
  if (arr.length <= 1) return [arr, 0];
  const mid = arr.length >> 1;
  const [left, cl] = sortCount(arr.slice(0, mid));
  const [right, cr] = sortCount(arr.slice(mid));
  const merged = [];
  let i = 0, j = 0, cross = 0;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) {
      merged.push(left[i++]);
    } else {
      merged.push(right[j++]);
      cross += left.length - i; // right[j] nhỏ hơn mọi phần tử còn lại của left
    }
  }
  while (i < left.length) merged.push(left[i++]);
  while (j < right.length) merged.push(right[j++]);
  return [merged, cl + cr + cross];
}

console.log(String(sortCount(a)[1]));
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    static int[] a, tmp;

    // sắp xếp a[lo, hi) và trả về số nghịch thế trong đoạn đó
    static long sortCount(int lo, int hi) {
        if (hi - lo <= 1) return 0;
        int mid = (lo + hi) / 2;
        long count = sortCount(lo, mid) + sortCount(mid, hi);
        int i = lo, j = mid, k = lo;
        while (i < mid && j < hi) {
            if (a[i] <= a[j]) {
                tmp[k++] = a[i++];
            } else {
                tmp[k++] = a[j++];
                count += mid - i; // a[j] nhỏ hơn mọi phần tử còn lại của nửa trái
            }
        }
        while (i < mid) tmp[k++] = a[i++];
        while (j < hi) tmp[k++] = a[j++];
        System.arraycopy(tmp, lo, a, lo, hi - lo);
        return count;
    }

    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        a = new int[n];
        tmp = new int[n];
        for (int i = 0; i < n; i++) a[i] = Integer.parseInt(st.nextToken());
        System.out.println(sortCount(0, n));
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

vector<int> a, tmp;

// sắp xếp a[lo, hi) và trả về số nghịch thế trong đoạn đó
long long sortCount(int lo, int hi) {
    if (hi - lo <= 1) return 0;
    int mid = (lo + hi) / 2;
    long long count = sortCount(lo, mid) + sortCount(mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) {
        if (a[i] <= a[j]) {
            tmp[k++] = a[i++];
        } else {
            tmp[k++] = a[j++];
            count += mid - i;  // a[j] nhỏ hơn mọi phần tử còn lại của nửa trái
        }
    }
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    copy(tmp.begin() + lo, tmp.begin() + hi, a.begin() + lo);
    return count;
}

int main() {
    int n;
    scanf("%d", &n);
    a.resize(n);
    tmp.resize(n);
    for (auto& v : a) scanf("%d", &v);
    printf("%lld\n", sortCount(0, n));
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

var a, tmp []int

// sắp xếp a[lo:hi] và trả về số nghịch thế trong đoạn đó
func sortCount(lo, hi int) int64 {
	if hi-lo <= 1 {
		return 0
	}
	mid := (lo + hi) / 2
	count := sortCount(lo, mid) + sortCount(mid, hi)
	i, j, k := lo, mid, lo
	for i < mid && j < hi {
		if a[i] <= a[j] {
			tmp[k] = a[i]
			i++
		} else {
			tmp[k] = a[j]
			j++
			count += int64(mid - i) // a[j] nhỏ hơn mọi phần tử còn lại của nửa trái
		}
		k++
	}
	for ; i < mid; i++ {
		tmp[k] = a[i]
		k++
	}
	for ; j < hi; j++ {
		tmp[k] = a[j]
		k++
	}
	copy(a[lo:hi], tmp[lo:hi])
	return count
}

func main() {
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	var n int
	fmt.Fscan(reader, &n)
	a = make([]int, n)
	tmp = make([]int, n)
	for i := range a {
		fmt.Fscan(reader, &a[i])
	}
	fmt.Println(sortCount(0, n))
}
'''})

# ---------------------------------------------------------------- HARD
X('Chia mảng thành k đoạn có tổng lớn nhất nhỏ nhất',
  ['Thử một giá trị giới hạn S: nếu mọi đoạn đều phải có tổng <= S, ta cần ít nhất bao nhiêu đoạn? Có thể trả lời bằng tham lam.',
   'Số đoạn tối thiểu giảm khi S tăng, nên tính khả thi (số đoạn <= k) đơn điệu theo S: dùng tìm kiếm nhị phân trên đáp án thay vì quy hoạch động O(n^2 k).',
   'Tìm S trong [max(a), sum(a)]. Kiểm tra: duyệt mảng, cộng dồn, khi cộng thêm vượt S thì mở đoạn mới; nếu số đoạn <= k thì hi = mid, ngược lại lo = mid + 1. Vì a_i >= 0 và k <= n nên có thể chia thành đúng k đoạn. O(n log sum).'],
  'Tính khả thi "chia được thành không quá k đoạn có tổng <= S" đơn điệu theo S, nên tìm kiếm nhị phân S nhỏ nhất thỏa. Mỗi lần kiểm tra dùng tham lam O(n): ghép tiếp vào đoạn hiện tại tới khi vượt S thì mở đoạn mới. Vì các số không âm, chia ít đoạn hơn k luôn có thể tách thêm thành đúng k đoạn mà không làm tăng tổng lớn nhất. Độ phức tạp O(n log(sum)).',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
a = data[2:2 + n]


def parts_needed(limit):
    """Số đoạn tối thiểu để mọi đoạn có tổng <= limit (tham lam)."""
    count, current = 1, 0
    for x in a:
        if current + x > limit:
            count += 1
            current = x
        else:
            current += x
    return count


lo, hi = max(a), sum(a)
while lo < hi:
    mid = (lo + hi) // 2
    if parts_needed(mid) <= k:
        hi = mid
    else:
        lo = mid + 1
print(lo)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], k = t[1];
const a = t.slice(2, 2 + n);

function partsNeeded(limit) {
  let count = 1, current = 0;
  for (const x of a) {
    if (current + x > limit) {
      count++;
      current = x;
    } else {
      current += x;
    }
  }
  return count;
}

let lo = Math.max(...a);
let hi = a.reduce((s, x) => s + x, 0);
while (lo < hi) {
  const mid = Math.floor((lo + hi) / 2);
  if (partsNeeded(mid) <= k) hi = mid;
  else lo = mid + 1;
}
console.log(lo);
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    static long[] a;

    // số đoạn tối thiểu để mọi đoạn có tổng <= limit
    static int partsNeeded(long limit) {
        int count = 1;
        long current = 0;
        for (long x : a) {
            if (current + x > limit) {
                count++;
                current = x;
            } else {
                current += x;
            }
        }
        return count;
    }

    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int k = Integer.parseInt(st.nextToken());
        a = new long[n];
        long lo = 0, hi = 0;
        for (int i = 0; i < n; i++) {
            a[i] = Long.parseLong(st.nextToken());
            lo = Math.max(lo, a[i]);
            hi += a[i];
        }
        while (lo < hi) {
            long mid = (lo + hi) / 2;
            if (partsNeeded(mid) <= k) hi = mid;
            else lo = mid + 1;
        }
        System.out.println(lo);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    scanf("%d %d", &n, &k);
    vector<long long> a(n);
    long long lo = 0, hi = 0;
    for (auto& v : a) {
        scanf("%lld", &v);
        lo = max(lo, v);
        hi += v;
    }
    // số đoạn tối thiểu để mọi đoạn có tổng <= limit
    auto partsNeeded = [&](long long limit) {
        int count = 1;
        long long current = 0;
        for (long long x : a) {
            if (current + x > limit) {
                count++;
                current = x;
            } else {
                current += x;
            }
        }
        return count;
    };
    while (lo < hi) {
        long long mid = (lo + hi) / 2;
        if (partsNeeded(mid) <= k) hi = mid;
        else lo = mid + 1;
    }
    printf("%lld\n", lo);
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
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	var n, k int
	fmt.Fscan(reader, &n, &k)
	a := make([]int64, n)
	var lo, hi int64
	for i := range a {
		fmt.Fscan(reader, &a[i])
		if a[i] > lo {
			lo = a[i]
		}
		hi += a[i]
	}
	// số đoạn tối thiểu để mọi đoạn có tổng <= limit
	partsNeeded := func(limit int64) int {
		count := 1
		var current int64
		for _, x := range a {
			if current+x > limit {
				count++
				current = x
			} else {
				current += x
			}
		}
		return count
	}
	for lo < hi {
		mid := (lo + hi) / 2
		if partsNeeded(mid) <= k {
			hi = mid
		} else {
			lo = mid + 1
		}
	}
	fmt.Println(lo)
}
'''})

X('Trung vị của hai mảng đã sắp xếp',
  ['Gộp rồi sắp xếp mất O(n + m) hoặc hơn; vì hai mảng đã sắp xếp, ta có thể không cần gộp cả hai. Bài toán quy về tìm phần tử nhỏ thứ k.',
   'Trung vị là phần tử nhỏ thứ (t+1)/2 nếu t = n + m lẻ, hoặc trung bình của hai phần tử nhỏ thứ t/2 và t/2 + 1 nếu chẵn.',
   'Tìm phần tử nhỏ thứ k: so sánh a[i + k/2 - 1] với b[j + k/2 - 1]; phần tử nhỏ hơn cùng k/2 phần tử đứng trước nó chắc chắn nhỏ hơn phần tử thứ k nên loại bỏ được. Mỗi bước k giảm một nửa: O(log(n + m)). Để in chính xác, cộng hai phần tử giữa rồi in s/2 hoặc s/2 kèm ".5".'],
  'Quy về tìm phần tử nhỏ thứ k trong hai mảng đã sắp xếp: mỗi bước so sánh hai ứng viên cách k/2 vị trí và loại bỏ k/2 phần tử chắc chắn không phải đáp án, nên k giảm một nửa mỗi lần. Với tổng chẵn, cộng hai phần tử giữa rồi in nguyên hoặc thêm ".5", tránh số thực. O(log(n + m)).',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
n, m = data[0], data[1]
a = data[2:2 + n]
b = data[2 + n:2 + n + m]


def kth(k):
    """Phần tử nhỏ thứ k (đánh số từ 1) trong hợp của a và b."""
    i = j = 0
    while True:
        if i == n:
            return b[j + k - 1]
        if j == m:
            return a[i + k - 1]
        if k == 1:
            return min(a[i], b[j])
        half = k // 2
        ni, nj = min(i + half, n), min(j + half, m)
        if a[ni - 1] <= b[nj - 1]:  # a[i..ni-1] chắc chắn đứng trước phần tử thứ k
            k -= ni - i
            i = ni
        else:
            k -= nj - j
            j = nj


total = n + m
if total % 2:
    print(kth(total // 2 + 1))
else:
    s = kth(total // 2) + kth(total // 2 + 1)
    if s % 2 == 0:
        print(s // 2)
    else:
        print(('-' if s < 0 else '') + str(abs(s) // 2) + '.5')
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], m = t[1];
const a = t.slice(2, 2 + n);
const b = t.slice(2 + n, 2 + n + m);

// phần tử nhỏ thứ k (đánh số từ 1) trong hợp của a và b
function kth(k) {
  let i = 0, j = 0;
  for (;;) {
    if (i === n) return b[j + k - 1];
    if (j === m) return a[i + k - 1];
    if (k === 1) return Math.min(a[i], b[j]);
    const half = Math.floor(k / 2);
    const ni = Math.min(i + half, n), nj = Math.min(j + half, m);
    if (a[ni - 1] <= b[nj - 1]) { // a[i..ni-1] chắc chắn đứng trước phần tử thứ k
      k -= ni - i;
      i = ni;
    } else {
      k -= nj - j;
      j = nj;
    }
  }
}

const total = n + m;
if (total % 2 === 1) {
  console.log(String(kth((total + 1) / 2)));
} else {
  const s = kth(total / 2) + kth(total / 2 + 1);
  if (s % 2 === 0) console.log(String(s / 2));
  else console.log((s < 0 ? '-' : '') + Math.floor(Math.abs(s) / 2) + '.5');
}
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    static long[] a, b;

    // phần tử nhỏ thứ k (đánh số từ 1) trong hợp của a và b
    static long kth(int k) {
        int n = a.length, m = b.length, i = 0, j = 0;
        while (true) {
            if (i == n) return b[j + k - 1];
            if (j == m) return a[i + k - 1];
            if (k == 1) return Math.min(a[i], b[j]);
            int half = k / 2;
            int ni = Math.min(i + half, n), nj = Math.min(j + half, m);
            if (a[ni - 1] <= b[nj - 1]) { // a[i..ni-1] chắc chắn đứng trước phần tử thứ k
                k -= ni - i;
                i = ni;
            } else {
                k -= nj - j;
                j = nj;
            }
        }
    }

    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int m = Integer.parseInt(st.nextToken());
        a = new long[n];
        b = new long[m];
        for (int i = 0; i < n; i++) a[i] = Long.parseLong(st.nextToken());
        for (int i = 0; i < m; i++) b[i] = Long.parseLong(st.nextToken());
        int total = n + m;
        if (total % 2 == 1) {
            System.out.println(kth(total / 2 + 1));
        } else {
            long s = kth(total / 2) + kth(total / 2 + 1);
            if (s % 2 == 0) System.out.println(s / 2);
            else System.out.println((s < 0 ? "-" : "") + (Math.abs(s) / 2) + ".5");
        }
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int n, m;
vector<long long> a, b;

// phần tử nhỏ thứ k (đánh số từ 1) trong hợp của a và b
long long kth(int k) {
    int i = 0, j = 0;
    while (true) {
        if (i == n) return b[j + k - 1];
        if (j == m) return a[i + k - 1];
        if (k == 1) return min(a[i], b[j]);
        int half = k / 2;
        int ni = min(i + half, n), nj = min(j + half, m);
        if (a[ni - 1] <= b[nj - 1]) {  // a[i..ni-1] chắc chắn đứng trước phần tử thứ k
            k -= ni - i;
            i = ni;
        } else {
            k -= nj - j;
            j = nj;
        }
    }
}

int main() {
    scanf("%d %d", &n, &m);
    a.resize(n);
    b.resize(m);
    for (auto& v : a) scanf("%lld", &v);
    for (auto& v : b) scanf("%lld", &v);
    int total = n + m;
    if (total % 2 == 1) {
        printf("%lld\n", kth(total / 2 + 1));
    } else {
        long long s = kth(total / 2) + kth(total / 2 + 1);
        if (s % 2 == 0) printf("%lld\n", s / 2);
        else printf("%s%lld.5\n", s < 0 ? "-" : "", llabs(s) / 2);
    }
}
''',
      'go': r'''
package main

import (
	"bufio"
	"fmt"
	"os"
)

var a, b []int64

// phần tử nhỏ thứ k (đánh số từ 1) trong hợp của a và b
func kth(k int) int64 {
	n, m := len(a), len(b)
	i, j := 0, 0
	for {
		if i == n {
			return b[j+k-1]
		}
		if j == m {
			return a[i+k-1]
		}
		if k == 1 {
			if a[i] < b[j] {
				return a[i]
			}
			return b[j]
		}
		half := k / 2
		ni, nj := min(i+half, n), min(j+half, m)
		if a[ni-1] <= b[nj-1] { // a[i..ni-1] chắc chắn đứng trước phần tử thứ k
			k -= ni - i
			i = ni
		} else {
			k -= nj - j
			j = nj
		}
	}
}

func main() {
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	var n, m int
	fmt.Fscan(reader, &n, &m)
	a = make([]int64, n)
	b = make([]int64, m)
	for i := range a {
		fmt.Fscan(reader, &a[i])
	}
	for i := range b {
		fmt.Fscan(reader, &b[i])
	}
	total := n + m
	if total%2 == 1 {
		fmt.Println(kth(total/2 + 1))
		return
	}
	s := kth(total/2) + kth(total/2+1)
	if s%2 == 0 {
		fmt.Println(s / 2)
		return
	}
	sign := ""
	if s < 0 {
		sign = "-"
		s = -s
	}
	fmt.Printf("%s%d.5\n", sign, s/2)
}
'''})

X('K cặp có tổng nhỏ nhất',
  ['Có tới n*m cặp nên không thể liệt kê hết; nhưng chỉ cần k cặp nhỏ nhất, và mảng đã sắp xếp cho biết cặp nào chắc chắn lớn hơn cặp nào.',
   'Nếu coi mỗi i là một "hàng" gồm các tổng a[i] + b[0], a[i] + b[1], ... tăng dần thì bài toán thành gộp n dãy tăng, lấy k phần tử nhỏ nhất.',
   'Đưa (a[i] + b[0], i, 0) cho các i < min(n, k) vào min-heap; mỗi lần lấy phần tử nhỏ nhất ra, cộng vào đáp án và đẩy (a[i] + b[j+1], i, j+1) nếu còn. Lặp k lần. O((min(n,k) + k) log min(n,k))'],
  'Mỗi chỉ số i tạo một dãy tăng a[i] + b[j] theo j, nên bài toán là lấy k phần tử nhỏ nhất của n dãy tăng bằng min-heap (gộp k đường). Chỉ cần đưa vào heap min(n, k) dãy đầu vì các dãy sau không thể nằm trong k nhỏ nhất trước khi các dãy đầu đã dùng hết. Độ phức tạp O((min(n, k) + k) log min(n, k)).',
  r'''
import heapq
import sys

data = list(map(int, sys.stdin.read().split()))
n, m, k = data[0], data[1], data[2]
a = data[3:3 + n]
b = data[3 + n:3 + n + m]

# heap chứa (tổng, i, j); khởi tạo với b[0] cho các hàng i < k
heap = [(a[i] + b[0], i, 0) for i in range(min(n, k))]
heapq.heapify(heap)
total = 0
for _ in range(k):
    value, i, j = heapq.heappop(heap)
    total += value
    if j + 1 < m:
        heapq.heappush(heap, (a[i] + b[j + 1], i, j + 1))
print(total)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], m = t[1], k = t[2];
const a = t.slice(3, 3 + n);
const b = t.slice(3 + n, 3 + n + m);

// min-heap nhỏ gọn lưu các bộ [tổng, i, j]
class MinHeap {
  constructor() { this.h = []; }
  get size() { return this.h.length; }
  push(item) {
    const h = this.h;
    h.push(item);
    let c = h.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (h[p][0] <= h[c][0]) break;
      [h[p], h[c]] = [h[c], h[p]];
      c = p;
    }
  }
  pop() {
    const h = this.h;
    const top = h[0];
    const last = h.pop();
    if (h.length > 0) {
      h[0] = last;
      let p = 0;
      for (;;) {
        let s = p;
        const l = 2 * p + 1, r = l + 1;
        if (l < h.length && h[l][0] < h[s][0]) s = l;
        if (r < h.length && h[r][0] < h[s][0]) s = r;
        if (s === p) break;
        [h[p], h[s]] = [h[s], h[p]];
        p = s;
      }
    }
    return top;
  }
}

const heap = new MinHeap();
for (let i = 0; i < Math.min(n, k); i++) heap.push([a[i] + b[0], i, 0]);
let total = 0;
for (let step = 0; step < k; step++) {
  const [value, i, j] = heap.pop();
  total += value;
  if (j + 1 < m) heap.push([a[i] + b[j + 1], i, j + 1]);
}
console.log(String(total));
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        int m = Integer.parseInt(st.nextToken());
        int k = Integer.parseInt(st.nextToken());
        long[] a = new long[n], b = new long[m];
        for (int i = 0; i < n; i++) a[i] = Long.parseLong(st.nextToken());
        for (int i = 0; i < m; i++) b[i] = Long.parseLong(st.nextToken());
        // phần tử heap: {tổng, i, j}
        PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
        for (int i = 0; i < Math.min(n, k); i++) heap.add(new long[]{a[i] + b[0], i, 0});
        long total = 0;
        for (int step = 0; step < k; step++) {
            long[] top = heap.poll();
            total += top[0];
            int i = (int) top[1], j = (int) top[2];
            if (j + 1 < m) heap.add(new long[]{a[i] + b[j + 1], i, j + 1});
        }
        System.out.println(total);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m, k;
    scanf("%d %d %d", &n, &m, &k);
    vector<long long> a(n), b(m);
    for (auto& v : a) scanf("%lld", &v);
    for (auto& v : b) scanf("%lld", &v);
    using Item = tuple<long long, int, int>;  // tổng, i, j
    priority_queue<Item, vector<Item>, greater<Item>> heap;
    for (int i = 0; i < min(n, k); i++) heap.emplace(a[i] + b[0], i, 0);
    long long total = 0;
    for (int step = 0; step < k; step++) {
        auto [value, i, j] = heap.top();
        heap.pop();
        total += value;
        if (j + 1 < m) heap.emplace(a[i] + b[j + 1], i, j + 1);
    }
    printf("%lld\n", total);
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

type item struct {
	sum  int64
	i, j int
}

type minHeap []item

func (h minHeap) Len() int           { return len(h) }
func (h minHeap) Less(x, y int) bool { return h[x].sum < h[y].sum }
func (h minHeap) Swap(x, y int)      { h[x], h[y] = h[y], h[x] }
func (h *minHeap) Push(v any)        { *h = append(*h, v.(item)) }
func (h *minHeap) Pop() any {
	old := *h
	last := old[len(old)-1]
	*h = old[:len(old)-1]
	return last
}

func main() {
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	var n, m, k int
	fmt.Fscan(reader, &n, &m, &k)
	a := make([]int64, n)
	b := make([]int64, m)
	for i := range a {
		fmt.Fscan(reader, &a[i])
	}
	for i := range b {
		fmt.Fscan(reader, &b[i])
	}
	h := &minHeap{}
	for i := 0; i < min(n, k); i++ {
		*h = append(*h, item{a[i] + b[0], i, 0})
	}
	heap.Init(h)
	var total int64
	for step := 0; step < k; step++ {
		top := heap.Pop(h).(item)
		total += top.sum
		if top.j+1 < m {
			heap.Push(h, item{a[top.i] + b[top.j+1], top.i, top.j + 1})
		}
	}
	fmt.Println(total)
}
'''})

X('Khoảng cách nhỏ nhất thứ k giữa các cặp',
  ['Có n(n-1)/2 cặp nên không thể liệt kê và sắp xếp tất cả. Hãy nghĩ ngược lại: với một giá trị d, có bao nhiêu cặp có khoảng cách <= d?',
   'Sắp xếp mảng trước: khi đó |a_i - a_j| với i > j chính là a_i - a_j, và số cặp có hiệu <= d đếm được bằng hai con trỏ trong O(n).',
   'Số cặp có hiệu <= d tăng theo d nên tìm kiếm nhị phân d trong [0, max - min]: d nhỏ nhất mà count(d) >= k chính là đáp án. Độ phức tạp O(n log n + n log(max - min)).'],
  'Sau khi sắp xếp, số cặp có khoảng cách không quá d đếm được bằng hai con trỏ trong O(n), và hàm này tăng theo d. Ta tìm kiếm nhị phân d nhỏ nhất để có ít nhất k cặp. Độ phức tạp O(n log n + n log(max - min)).',
  r'''
import sys

data = list(map(int, sys.stdin.read().split()))
n, k = data[0], data[1]
a = sorted(data[2:2 + n])


def count_at_most(d):
    """Số cặp (j < i) có a[i] - a[j] <= d, đếm bằng hai con trỏ."""
    count = j = 0
    for i in range(n):
        while a[i] - a[j] > d:
            j += 1
        count += i - j
    return count


lo, hi = 0, a[-1] - a[0]
while lo < hi:
    mid = (lo + hi) // 2
    if count_at_most(mid) >= k:
        hi = mid
    else:
        lo = mid + 1
print(lo)
''',
  r'''
const t = require('fs').readFileSync(0, 'utf8').split(/\s+/).filter(Boolean).map(Number);
const n = t[0], k = t[1];
const a = t.slice(2, 2 + n).sort((x, y) => x - y);

// số cặp (j < i) có a[i] - a[j] <= d, đếm bằng hai con trỏ
function countAtMost(d) {
  let count = 0, j = 0;
  for (let i = 0; i < n; i++) {
    while (a[i] - a[j] > d) j++;
    count += i - j;
  }
  return count;
}

let lo = 0, hi = a[n - 1] - a[0];
while (lo < hi) {
  const mid = Math.floor((lo + hi) / 2);
  if (countAtMost(mid) >= k) hi = mid;
  else lo = mid + 1;
}
console.log(lo);
''',
  alt={
      'java': r'''
import java.io.*;
import java.util.*;

public class Main {
    static long[] a;

    // số cặp (j < i) có a[i] - a[j] <= d, đếm bằng hai con trỏ
    static long countAtMost(long d) {
        long count = 0;
        int j = 0;
        for (int i = 0; i < a.length; i++) {
            while (a[i] - a[j] > d) j++;
            count += i - j;
        }
        return count;
    }

    public static void main(String[] args) throws IOException {
        StringTokenizer st = new StringTokenizer(new String(System.in.readAllBytes()));
        int n = Integer.parseInt(st.nextToken());
        long k = Long.parseLong(st.nextToken());
        a = new long[n];
        for (int i = 0; i < n; i++) a[i] = Long.parseLong(st.nextToken());
        Arrays.sort(a);
        long lo = 0, hi = a[n - 1] - a[0];
        while (lo < hi) {
            long mid = (lo + hi) / 2;
            if (countAtMost(mid) >= k) hi = mid;
            else lo = mid + 1;
        }
        System.out.println(lo);
    }
}
''',
      'cpp': r'''
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long k;
    scanf("%d %lld", &n, &k);
    vector<long long> a(n);
    for (auto& v : a) scanf("%lld", &v);
    sort(a.begin(), a.end());
    // số cặp (j < i) có a[i] - a[j] <= d, đếm bằng hai con trỏ
    auto countAtMost = [&](long long d) {
        long long count = 0;
        int j = 0;
        for (int i = 0; i < n; i++) {
            while (a[i] - a[j] > d) j++;
            count += i - j;
        }
        return count;
    };
    long long lo = 0, hi = a[n - 1] - a[0];
    while (lo < hi) {
        long long mid = (lo + hi) / 2;
        if (countAtMost(mid) >= k) hi = mid;
        else lo = mid + 1;
    }
    printf("%lld\n", lo);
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
	reader := bufio.NewReaderSize(os.Stdin, 1<<20)
	var n int
	var k int64
	fmt.Fscan(reader, &n, &k)
	a := make([]int64, n)
	for i := range a {
		fmt.Fscan(reader, &a[i])
	}
	sort.Slice(a, func(x, y int) bool { return a[x] < a[y] })
	// số cặp (j < i) có a[i] - a[j] <= d, đếm bằng hai con trỏ
	countAtMost := func(d int64) int64 {
		var count int64
		j := 0
		for i := 0; i < n; i++ {
			for a[i]-a[j] > d {
				j++
			}
			count += int64(i - j)
		}
		return count
	}
	lo, hi := int64(0), a[n-1]-a[0]
	for lo < hi {
		mid := (lo + hi) / 2
		if countAtMost(mid) >= k {
			hi = mid
		} else {
			lo = mid + 1
		}
	}
	fmt.Println(lo)
}
'''})
