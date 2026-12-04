import type { Language, RunResult } from "@/types/interview";

/** Same limit as the API's source-code fields. */
export const MAX_CODE_LENGTH = 100_000;
export const CODE_TOO_LONG = `Mã nguồn dài hơn ${MAX_CODE_LENGTH.toLocaleString("vi-VN")} ký tự, hãy rút gọn trước khi chạy hoặc nộp.`;

export const LANGUAGE_LABEL: Record<Language, string> = {
  javascript: "JavaScript (Node.js 24)",
  typescript: "TypeScript (Node.js 24)",
  python: "Python 3.13",
  java: "Java 21",
  cpp: "C++20",
  c: "C17",
  go: "Go 1.23",
  rust: "Rust 1",
  php: "PHP 8.3",
  ruby: "Ruby 3.3",
};

/** Language names in the order the selects list them. */
export const LANGUAGE_KEYS = Object.keys(LANGUAGE_LABEL) as Language[];

/** The language named by a select value, or JavaScript for anything unknown. */
export function toLanguage(value: string): Language {
  return LANGUAGE_KEYS.find((key) => key === value) ?? "javascript";
}

/** Starting code for a new draft: reads stdin, prints to stdout. */
export const STARTER: Record<Language, string> = {
  javascript: "// Đọc dữ liệu từ stdin, in kết quả ra stdout\nconst input = require('fs').readFileSync(0, 'utf8').trim().split('\\n');\n\n",
  typescript: "// Đọc dữ liệu từ stdin, in kết quả ra stdout (chạy bằng Node.js, kiểu chỉ để kiểm tra, không có enum)\nimport { readFileSync } from 'node:fs';\n\nconst input: string[] = readFileSync(0, 'utf8').trim().split('\\n');\n\n",
  python: "# Đọc dữ liệu từ stdin, in kết quả ra stdout\nimport sys\n\ndata = sys.stdin.read().split('\\n')\n\n",
  java: "// Đọc dữ liệu từ stdin, in kết quả ra stdout. Lớp công khai phải có tên là Main.\nimport java.io.*;\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) throws IOException {\n        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));\n\n    }\n}\n",
  cpp: "// Đọc dữ liệu từ stdin (cin), in kết quả ra stdout (cout)\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    return 0;\n}\n",
  c: "// Đọc dữ liệu từ stdin (scanf), in kết quả ra stdout (printf)\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n\nint main(void) {\n\n    return 0;\n}\n",
  go: "// Đọc dữ liệu từ stdin, in kết quả ra stdout\npackage main\n\nimport (\n\t\"bufio\"\n\t\"fmt\"\n\t\"os\"\n)\n\nfunc main() {\n\tin := bufio.NewReader(os.Stdin)\n\tout := bufio.NewWriter(os.Stdout)\n\tdefer out.Flush()\n\n\tvar n int\n\tfmt.Fscan(in, &n)\n\tfmt.Fprintln(out, n)\n}\n",
  rust: "// Đọc dữ liệu từ stdin, in kết quả ra stdout\nuse std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    io::stdin().read_to_string(&mut input).unwrap();\n    let mut tokens = input.split_whitespace();\n\n}\n",
  php: "<?php\n// Đọc dữ liệu từ stdin, in kết quả ra stdout\n$lines = explode(\"\\n\", trim(stream_get_contents(STDIN)));\n\n",
  ruby: "# Đọc dữ liệu từ stdin, in kết quả ra stdout\nlines = STDIN.read.split(\"\\n\")\n\n",
};

export const RESULT_LABEL: Record<RunResult["status"], { text: string; tone: string }> = {
  PASS: { text: "Đạt", tone: "pill-success" },
  FAIL: { text: "Sai kết quả", tone: "pill-danger" },
  ERROR: { text: "Lỗi chạy", tone: "pill-danger" },
  TIMEOUT: { text: "Quá thời gian", tone: "pill-warning" },
  MEMOUT: { text: "Hết bộ nhớ", tone: "pill-warning" },
  QUEUED: { text: "Đang chờ", tone: "pill-neutral" },
};
