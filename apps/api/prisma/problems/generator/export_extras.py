import importlib
import json
import os
import pathlib
import sys

import extras_arrays

HERE = pathlib.Path(__file__).parent
# EXTRAS_ONLY=<slug> loads just extras_<slug>.py (a topic under development, see check_topic.py).
ONLY = os.environ.get('EXTRAS_ONLY')
if ONLY:
    importlib.import_module(f'extras_{ONLY}')
else:
    for name in ['extras_ds', 'extras_js'] + sorted(p.stem for p in HERE.glob('extras_*.py') if p.stem not in ('extras_arrays', 'extras_ds', 'extras_js')):
        importlib.import_module(name)

ALT_LANGUAGES = {'java', 'cpp', 'c', 'go', 'rust', 'php', 'ruby', 'typescript'}

bank = json.load(open(sys.argv[2], encoding='utf-8'))
titles = {p['title'] for p in bank} | (set() if ONLY else {'Two Sum', 'Valid Parentheses'})
if ONLY:  # extras_arrays itself holds the arrays-topic extras; keep only this topic's problems
    for t in [t for t in extras_arrays.EXTRAS if t not in titles]:
        del extras_arrays.EXTRAS[t]
missing = titles - set(extras_arrays.EXTRAS)
extra = set(extras_arrays.EXTRAS) - titles
assert not missing, missing
assert not extra, extra
out = []
for title, e in extras_arrays.EXTRAS.items():
    assert len(e['hints']) == 3, title
    assert set(e['alt']) <= ALT_LANGUAGES, (title, set(e['alt']) - ALT_LANGUAGES)
    solutions = [{'language': 'python', 'sourceCode': e['py']}, {'language': 'javascript', 'sourceCode': e['js']}]
    solutions += [{'language': lang, 'sourceCode': code} for lang, code in sorted(e['alt'].items())]
    out.append({'title': title, 'hints': e['hints'], 'explanation': e['explain'], 'solutions': solutions})
json.dump(out, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'entries')
