"""Problem bank generator: every expected output is produced by a reference solution, never typed by hand.

A problem is registered with P(...). `samples` are (input, expected) pairs written by hand and ASSERTED against the
reference solution; `hidden` are inputs (edge cases and seeded random ones) whose outputs come from the solution.
"""
import random

PROBLEMS = []
MAX_CHARS = 90_000


def P(topic, diff, title, desc, cons, solve, samples, hidden, brute=None):
    PROBLEMS.append(dict(topic=topic, diff=diff, title=title, desc=desc.strip(), cons=cons, solve=solve, samples=samples, hidden=hidden, brute=brute))


def ints(values):
    return ' '.join(str(v) for v in values)


def rng(name):
    return random.Random(name)


def build():
    out = []
    titles = set()
    for p in PROBLEMS:
        assert p['title'] not in titles, p['title']
        titles.add(p['title'])
        tests = []
        for inp, exp in p['samples']:
            got = p['solve'](inp).strip()
            assert got == exp.strip(), f"{p['title']}: sample {inp!r} expected {exp!r} got {got!r}"
            tests.append(('SAMPLE', inp, got))
        assert len(p['samples']) >= 2, p['title']
        for inp in p['hidden']:
            assert len(inp) <= MAX_CHARS, (p['title'], len(inp))
            res = p['solve'](inp).strip()
            assert res, p['title']
            assert len(res) <= MAX_CHARS, (p['title'], len(res))
            if p['brute']:
                b = p['brute'](inp).strip()
                assert b == res, f"{p['title']}: brute {b!r} != solve {res!r} on {inp[:80]!r}"
            tests.append(('HIDDEN', inp, res))
        assert sum(1 for t in tests if t[0] == 'HIDDEN') >= 4, p['title']
        out.append(dict(topic=p['topic'], diff=p['diff'], title=p['title'], desc=p['desc'], cons=p['cons'], tests=tests))
    return out
