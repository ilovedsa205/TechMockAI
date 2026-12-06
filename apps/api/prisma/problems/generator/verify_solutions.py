"""Run every sample solution of solutions.json against every test of bank.json and report mismatches.

    python verify_solutions.py <bank.json> <solutions.json> [--title SUBSTR] [--lang python,javascript,java,cpp,go]

python and javascript run locally (python, node on PATH); java, cpp, c and go run in the same Docker images the sandbox
uses (one container per solution: compile once, run every test). Exit code 1 when anything fails.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

IMAGES = {
    'java': ('eclipse-temurin:21-jdk-alpine', 'Main.java',
             'javac -d /o Main.java && for f in /w/in_*.txt; do n=${f##*/in_}; timeout 10 java -Xmx256m -XX:+UseSerialGC -cp /o Main < $f > /w/out_$n 2> /w/err_$n; done'),
    'cpp': ('techmock/runner-gcc:1', 'main.cpp',
            'g++ -O2 -std=c++20 -o /o/m main.cpp && for f in /w/in_*.txt; do n=${f##*/in_}; timeout 10 /o/m < $f > /w/out_$n 2> /w/err_$n; done'),
    'c': ('techmock/runner-gcc:1', 'main.c',
          'gcc -O2 -std=c17 -o /o/m main.c -lm && for f in /w/in_*.txt; do n=${f##*/in_}; timeout 10 /o/m < $f > /w/out_$n 2> /w/err_$n; done'),
    'go': ('golang:1.23-alpine', 'main.go',
           'export GOCACHE=/tmp/gc HOME=/tmp && go build -o /o/m main.go && for f in /w/in_*.txt; do n=${f##*/in_}; timeout 10 /o/m < $f > /w/out_$n 2> /w/err_$n; done'),
    'rust': ('rust:1-alpine', 'main.rs',
             'rustc -O -o /o/m main.rs && for f in /w/in_*.txt; do n=${f##*/in_}; timeout 10 /o/m < $f > /w/out_$n 2> /w/err_$n; done'),
    'php': ('php:8.3-cli-alpine', 'main.php',
            'for f in /w/in_*.txt; do n=${f##*/in_}; timeout 10 php main.php < $f > /w/out_$n 2> /w/err_$n; done'),
    'ruby': ('ruby:3.3-alpine', 'main.rb',
             'for f in /w/in_*.txt; do n=${f##*/in_}; timeout 10 ruby main.rb < $f > /w/out_$n 2> /w/err_$n; done'),
}
LOCAL = {'python': ('main.py', [sys.executable, 'main.py']), 'javascript': ('main.js', ['node', 'main.js'])}


def norm(s):
    return '\n'.join(line.rstrip() for line in s.strip().replace('\r\n', '\n').split('\n'))


def run_solution(lang, code, tests, root):
    work = tempfile.mkdtemp(dir=root)
    results = []
    if lang in LOCAL:
        name, cmd = LOCAL[lang]
        open(os.path.join(work, name), 'w', encoding='utf-8', newline='\n').write(code)
        for t in tests:
            try:
                p = subprocess.run(cmd, cwd=work, input=t['input'].encode(), capture_output=True, timeout=15)
                results.append((p.stdout.decode('utf-8', 'replace'), p.stderr.decode('utf-8', 'replace')[-300:]))
            except subprocess.TimeoutExpired:
                results.append(('', 'TIMEOUT'))
    else:
        image, name, script = IMAGES[lang]
        open(os.path.join(work, name), 'w', encoding='utf-8', newline='\n').write(code)
        for i, t in enumerate(tests):
            open(os.path.join(work, f'in_{i:03d}.txt'), 'w', encoding='utf-8', newline='\n').write(t['input'])
        # Compile in /w (source dir); outputs land in /w as well, the binary in /o inside the container.
        cmd = ['docker', 'run', '--rm', '-v', f'{work}:/w', '-w', '/w', image, 'sh', '-c', 'mkdir -p /o && ' + script]
        p = subprocess.run(cmd, capture_output=True, timeout=600)
        if p.returncode != 0 and not os.path.exists(os.path.join(work, 'out_000.txt')):
            return [('', 'COMPILE/RUN FAILED: ' + (p.stderr + p.stdout).decode('utf-8', 'replace')[-400:])] * len(tests)
        for i in range(len(tests)):
            o = os.path.join(work, f'out_{i:03d}.txt')
            e = os.path.join(work, f'err_{i:03d}.txt')
            results.append((open(o, encoding='utf-8', errors='replace').read() if os.path.exists(o) else '',
                            open(e, encoding='utf-8', errors='replace').read()[-300:] if os.path.exists(e) else ''))
    shutil.rmtree(work, ignore_errors=True)
    return results


def main():
    bank = json.load(open(sys.argv[1], encoding='utf-8'))
    sols = json.load(open(sys.argv[2], encoding='utf-8'))
    title_filter = None
    langs = None
    args = sys.argv[3:]
    while args:
        a = args.pop(0)
        if a == '--title':
            title_filter = args.pop(0).lower()
        elif a == '--lang':
            langs = set(args.pop(0).split(','))
    tests_by_title = {p['title']: p['tests'] for p in bank}
    root = tempfile.mkdtemp(prefix='verify_', dir=os.environ.get('VERIFY_TMP', None))
    bad = checked = 0
    try:
        for s in sols:
            title = s['title']
            if title not in tests_by_title or (title_filter and title_filter not in title.lower()):
                continue
            tests = tests_by_title[title]
            for sol in s['solutions']:
                lang = sol['language']
                if langs and lang not in langs:
                    continue
                if lang not in LOCAL and lang not in IMAGES:
                    print('SKIP (no runner)', title, lang)
                    continue
                res = run_solution(lang, sol['sourceCode'], tests, root)
                fails = [i for i, (t, (out, err)) in enumerate(zip(tests, res)) if norm(out) != norm(t['output'])]
                checked += 1
                if fails:
                    bad += 1
                    i = fails[0]
                    print(f'FAIL {title} [{lang}] {len(fails)}/{len(tests)} tests; first #{i} ({tests[i]["visibility"]}): expected {norm(tests[i]["output"])[:60]!r} got {norm(res[i][0])[:60]!r} err={res[i][1][-200:]!r}')
                else:
                    print(f'ok   {title} [{lang}]')
    finally:
        shutil.rmtree(root, ignore_errors=True)
    print(f'{checked} solutions checked, {bad} failed')
    sys.exit(1 if bad else 0)


main()
