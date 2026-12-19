#!/usr/bin/env python3
# v10.496: Kiegészítők — a Betűsorsoló helyén „Ország-Város": Betű + Szó-ellenőrző fül
import pathlib
P = pathlib.Path('app.src.html')
s = P.read_text(encoding='utf-8')
block = pathlib.Path('patch_10_496_block.jsx').read_text(encoding='utf-8')
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, f'{n} != {cnt}: {old[:80]!r}'
    s = s.replace(old, new)
rep("const APP_VERSION = 'v10.495'", "const APP_VERSION = 'v10.496'")
rep("  { id:'letter', name:'Betűsorsoló', emoji:'🔤', sub:'Véletlen betű Ország-Városhoz és szójátékokhoz' },",
    "  { id:'ovfj', name:'Ország-Város', emoji:'🌍', sub:'Betűsorsoló és szó-ellenőrző' },")
rep("function LetterDrawTool() {", "function LetterDrawTool({ onLetter, onGoWord } = {}) {")
rep("""          setFace(final); setSpinning(false);
          setUsed(u => [...u, final]);""", """          setFace(final); setSpinning(false);
          setUsed(u => [...u, final]);
          if (onLetter) onLetter(final);""")
rep("""          <span data-letter-draw>{exhausted ? 'Minden betű elfogyott — újrakezdés' : spinning ? 'Sorsolás…' : face ? 'Új betű' : 'Sorsolás'}</span>
        </PrimaryButton>
      </div>
""", """          <span data-letter-draw>{exhausted ? 'Minden betű elfogyott — újrakezdés' : spinning ? 'Sorsolás…' : face ? 'Új betű' : 'Sorsolás'}</span>
        </PrimaryButton>
        {face && !spinning && onGoWord && (
          <button data-letter-goword onClick={onGoWord}
            style={{ display:'block', margin:'10px auto 0', border:'none', background:'transparent', cursor:'pointer', fontFamily:T.font, fontWeight:800, fontSize:13.5, color:T.mint, padding:'4px 8px' }}>
            Szó ellenőrzése {face} betűvel ›
          </button>
        )}
      </div>
""")
rep("            {tool.id === 'letter' && <LetterDrawTool />}", "            {tool.id === 'ovfj' && <OvfjTool />}")
rep("function GameToolsSheet({ onClose }) {", block + "\nfunction GameToolsSheet({ onClose }) {")
P.write_text(s, encoding='utf-8')
print('OK v10.496')
