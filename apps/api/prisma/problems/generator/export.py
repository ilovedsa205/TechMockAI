import importlib
import json
import os
import pathlib
import sys

import common

# Existing modules first (their topic order fixes the position rotation of the problems already seeded),
# then every other gen_*.py in alphabetical order. A new topic is added by dropping a gen_<slug>.py next to this file.
FIRST = ['gen_arrays', 'gen_ds', 'gen_js']
HERE = pathlib.Path(__file__).parent
# GEN_ONLY=<slug> builds just gen_<slug>.py (a topic under development, see check_topic.py).
ONLY = os.environ.get('GEN_ONLY')
for name in [f'gen_{ONLY}'] if ONLY else FIRST + sorted(p.stem for p in HERE.glob('gen_*.py') if p.stem not in FIRST):
    importlib.import_module(name)

POSITIONS = ['Backend Developer', 'Frontend Developer', 'Fullstack Developer']
TOPICS = ['Mảng và chuỗi', 'Cấu trúc dữ liệu', 'JavaScript và TypeScript']
for _p in common.PROBLEMS:
    if _p['topic'] not in TOPICS:
        TOPICS.append(_p['topic'])
DIFFS = ['EASY', 'MEDIUM', 'HARD']
MAX_HIDDEN = 7
MAX_TOTAL_CHARS = 110_000

def label(visibility, data):
    """A short description of what a hidden test checks; it never reveals the data itself."""
    if visibility == 'SAMPLE':
        return None
    n = len(data)
    if n <= 80:
        return 'Trường hợp biên: dữ liệu rất nhỏ hoặc đặc biệt'
    if n <= 1500:
        return 'Dữ liệu ngẫu nhiên cỡ nhỏ'
    if n <= 8000:
        return 'Dữ liệu ngẫu nhiên cỡ vừa'
    return 'Dữ liệu lớn: kiểm tra độ phức tạp thuật toán'


problems = common.build()
out = []
counter = {}
for p in problems:
    key = (p['topic'], p['diff'])
    i = counter.get(key, 0)
    counter[key] = i + 1
    shift = TOPICS.index(p['topic']) + DIFFS.index(p['diff'])
    position = POSITIONS[(i + shift) % 3]

    samples = [t for t in p['tests'] if t[0] == 'SAMPLE']
    hidden = [t for t in p['tests'] if t[0] == 'HIDDEN']
    if len(hidden) > MAX_HIDDEN:
        idx = sorted({round(k * (len(hidden) - 1) / (MAX_HIDDEN - 1)) for k in range(MAX_HIDDEN)})
        hidden = [hidden[k] for k in idx]
    # Keep the bank light: drop the largest hidden inputs until the whole problem fits the budget (at least 5 stay).
    while sum(len(t[1]) + len(t[2]) for t in samples + hidden) > MAX_TOTAL_CHARS and len(hidden) > 5:
        hidden.remove(max(hidden, key=lambda t: len(t[1])))
    tests = samples + hidden
    out.append(
        {
            'topic': p['topic'],
            'position': position,
            'difficulty': p['diff'],
            'title': p['title'],
            'description': p['desc'],
            'constraints': p['cons'],
            'tests': [{'visibility': v, 'input': a, 'output': b, 'label': label(v, a)} for v, a, b in tests],
        }
    )

with open(sys.argv[1], 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, indent=1)

by = {}
for p in out:
    by.setdefault((p['topic'], p['difficulty']), []).append(p['position'][:4])
for k, v in by.items():
    print(k, v)
print(len(out), 'problems', sum(len(p['tests']) for p in out), 'tests')
