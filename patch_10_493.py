#!/usr/bin/env python3
# v10.493: Winter Wonderland — új fogásnevek (Holly Jolly Camembert, Truffle Snow Pork) + a valódi itallap
import pathlib
P = pathlib.Path('app.src.html')
s = P.read_text(encoding='utf-8')
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, f'{n} != {cnt}: {old[:80]!r}'
    s = s.replace(old, new)
rep("const APP_VERSION = 'v10.492'", "const APP_VERSION = 'v10.493'")
rep("""{ name:'Christmas Cheese Tree', desc:'karácsonyfa alakú leveles tészta · leveles tésztás koszorú · sült camembert mártogatós · áfonyalekvár, dió, parmezán · friss rozmaring és méz', tag:'' }""",
    """{ name:'Holly Jolly Camembert', desc:'leveles tészta karácsonyfa és nap, közepén sült camembert · áfonyalekvár, dió, parmezán · friss rozmaring és méz', tag:'' }""")
rep("""{ name:'Winter Pork Tenderloin', desc:""", """{ name:'Truffle Snow Pork', desc:""")
# az itallap (a tulajdonos listája: pezsgő sima + alkoholmentes, bor, 2 Baileys-koktél, 2 alkoholmentes koktél)
a = s.index("  drinks: [\n    { title:'Melegítők'")
b = s.index("  ],\n};", a)
s = s[:a] + """  drinks: [
    { title:'Pezsgő & bor', items:[
      { name:'Pezsgő', desc:'', tag:'' },
      { name:'Alkoholmentes pezsgő', desc:'', tag:'0%' },
      { name:'Bor', desc:'', tag:'' } ] },
    { title:'Koktélok', items:[
      { name:'White Christmas', desc:'Baileys, vaníliás vodka, tejszín, szerecsendió', tag:'' },
      { name:'Hot Cocoa Hug', desc:'Baileys, forró csoki, tejszínhab, mályvacukor', tag:'' } ] },
    { title:'Alkoholmentes koktélok', items:[
      { name:"Rudolph's Punch", desc:'áfonya, narancs, fahéj, gyömbér', tag:'0%' },
      { name:'Frosty Apple Fizz', desc:'alma, lime, menta, szóda', tag:'0%' } ] },
""" + s[b:]
P.write_text(s, encoding='utf-8')
print('OK v10.493')
