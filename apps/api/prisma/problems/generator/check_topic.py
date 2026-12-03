"""Build and verify ONE topic under development.

    python check_topic.py <slug> [--lang python,javascript,java,cpp,go]

Builds gen_<slug>.py into _check_<slug>/bank.json, extras_<slug>.py into _check_<slug>/solutions.json (every sample solution
must exist for the languages you pass; default python,javascript,java,cpp,go), then runs every solution against every test
with verify_solutions.py. The topic is ready when it ends with "N solutions checked, 0 failed".
"""
import os
import pathlib
import subprocess
import sys

slug = sys.argv[1]
langs = 'python,javascript,java,cpp,go'
if '--lang' in sys.argv:
    langs = sys.argv[sys.argv.index('--lang') + 1]
here = pathlib.Path(__file__).parent
out = here / f'_check_{slug}'
out.mkdir(exist_ok=True)
env = dict(os.environ, GEN_ONLY=slug, EXTRAS_ONLY=slug, PYTHONIOENCODING='utf-8')
for cmd in (
    [sys.executable, 'export.py', str(out / 'bank.json')],
    [sys.executable, 'export_extras.py', str(out / 'solutions.json'), str(out / 'bank.json')],
):
    r = subprocess.run(cmd, cwd=here, env=env)
    if r.returncode:
        sys.exit(r.returncode)
import json

sols = json.load(open(out / 'solutions.json', encoding='utf-8'))
wanted = set(langs.split(','))
for s in sols:
    have = {x['language'] for x in s['solutions']}
    if wanted - have:
        print('MISSING LANGUAGES', s['title'], sorted(wanted - have))
        sys.exit(1)
sys.exit(subprocess.run([sys.executable, 'verify_solutions.py', str(out / 'bank.json'), str(out / 'solutions.json'), '--lang', langs], cwd=here, env=env).returncode)
