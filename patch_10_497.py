# v10.497 — Ország-Város szó-ellenőrző: Wikipédia helyett Google keresés
import pathlib
P=pathlib.Path('app.src.html'); s=P.read_text(encoding='utf-8')
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:80],s.count(a)); s=s.replace(a,b)
rep("const APP_VERSION = 'v10.496';","const APP_VERSION = 'v10.497';")
a=s.index('// ─── ORSZÁG-VÁROS KIEGÉSZÍTŐ: Betű + Szó-ellenőrző (v10.496) ───')
z=s.index('function OvfjTool() {')
assert a<z
s=s[:a]+pathlib.Path('patch_10_497_block.jsx').read_text(encoding='utf-8')+s[z:]
assert 'ovfjWikiLookup' not in s
P.write_text(s,encoding='utf-8'); print('OK v10.497')
