import { CodeRunnerService, LANGUAGE_KEYS, type Language } from './../src/sandbox/code-runner.service.js';

// Each program reads two integers from stdin and prints their sum.
const SUM: Partial<Record<Language, string>> = {
  go: 'package main\nimport ("bufio";"fmt";"os")\nfunc main(){ in:=bufio.NewReader(os.Stdin); var a,b int; fmt.Fscan(in,&a,&b); fmt.Println(a+b) }\n',
  rust: 'use std::io::{self, Read};\nfn main(){ let mut s=String::new(); io::stdin().read_to_string(&mut s).unwrap(); let v:Vec<i64>=s.split_whitespace().map(|x|x.parse().unwrap()).collect(); println!("{}", v[0]+v[1]); }\n',
  php: '<?php\n[$a,$b]=array_map("intval", preg_split("/\\s+/", trim(stream_get_contents(STDIN))));\necho $a+$b, "\\n";\n',
  ruby: 'a,b = STDIN.read.split.map(&:to_i)\nputs a+b\n',
};

describe('Ngôn ngữ chạy mã bổ sung (e2e, cần Docker)', () => {
  const runner = new CodeRunnerService();

  it('khai báo đủ mười ngôn ngữ', () => {
    expect(LANGUAGE_KEYS.toSorted()).toEqual(['c', 'cpp', 'go', 'java', 'javascript', 'php', 'python', 'ruby', 'rust', 'typescript']);
  });

  it.each(Object.keys(SUM) as Language[])('%s: biên dịch/chạy và in đúng kết quả', async (language) => {
    const result = await runner.run(language, SUM[language]!, '2 40\n', 4000, 262144);

    expect(result.status).toBe('OK');
    expect(result.stdout.trim()).toBe('42');
  }, 60_000);

  it('Go: lỗi biên dịch trả về thông báo tiếng Việt, không phải kết quả sai', async () => {
    const result = await runner.run('go', 'package main\nfunc main(){ x }\n', '', 2000, 262144);

    expect(result.status).toBe('ERROR');
    expect(result.stderr).toContain('Lỗi biên dịch');
  }, 60_000);

  it('PHP: vòng lặp vô hạn bị cắt bởi giới hạn thời gian', async () => {
    const result = await runner.run('php', '<?php while (true) {}\n', '', 1000, 262144);

    expect(result.status).toBe('TIMEOUT');
  }, 60_000);
});
