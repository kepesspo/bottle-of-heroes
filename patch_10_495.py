#!/usr/bin/env python3
# v10.495: Winter Wonderland — a bor lekerül az itallapról (a szekció neve „Pezsgő")
import pathlib
P = pathlib.Path('app.src.html')
s = P.read_text(encoding='utf-8')
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, f'{n} != {cnt}: {old[:80]!r}'
    s = s.replace(old, new)
rep("const APP_VERSION = 'v10.494'", "const APP_VERSION = 'v10.495'")
rep("""    { title:'Pezsgő & bor', items:[
      { name:'Pezsgő', desc:'', tag:'' },
      { name:'Bor', desc:'', tag:'' } ] },""", """    { title:'Pezsgő', items:[
      { name:'Pezsgő', desc:'', tag:'' } ] },""")
P.write_text(s, encoding='utf-8')
print('OK v10.495')
