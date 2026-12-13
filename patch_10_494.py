#!/usr/bin/env python3
# v10.494: Winter Wonderland — a végleges itallap (a tulajdonos otthoni készletéből összeállított koktélok)
import pathlib
P = pathlib.Path('app.src.html')
s = P.read_text(encoding='utf-8')
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, f'{n} != {cnt}: {old[:80]!r}'
    s = s.replace(old, new)
rep("const APP_VERSION = 'v10.493'", "const APP_VERSION = 'v10.494'")
a = s.index("  drinks: [\n    { title:'Pezsgő & bor'")
b = s.index("  ],\n};", a)
s = s[:a] + """  drinks: [
    { title:'Pezsgő & bor', items:[
      { name:'Pezsgő', desc:'', tag:'' },
      { name:'Bor', desc:'', tag:'' } ] },
    { title:'Koktélok', items:[
      { name:'Merry Chai-stmas', desc:'meleg · Kashmir chai, Baileys, méz, tejszínhab, fahéj', tag:'' },
      { name:'Nutcracker Cream', desc:'Baileys, amaretto, vodka, tejszín', tag:'' } ] },
    { title:'Alkoholmentes', items:[
      { name:'Alkoholmentes pezsgő', desc:'', tag:'0%' },
      { name:"Rudolph's Red Punch", desc:'meleg · almalé, fűszeres gyümölcstea, vörösáfonya, méz, citrom', tag:'0%' },
      { name:'Frosty Elderflower Fizz', desc:'bodzás-citrusos tea, méz, citrom, alkoholmentes pezsgő, cukros perem', tag:'0%' } ] },
""" + s[b:]
P.write_text(s, encoding='utf-8')
print('OK v10.494')
