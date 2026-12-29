# Remove kerning pairs that involve the space glyph from a variable font.
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot
src,dst=sys.argv[1:3]; f=TTFont(src); sp={f.getBestCmap()[c] for c in (0x20,0xA0) if c in f.getBestCmap()}; n=0
def subs(l):
    for s in l.SubTable: yield s.ExtSubTable if s.LookupType==9 else s
feat={i for r in f['GPOS'].table.FeatureList.FeatureRecord if r.FeatureTag=='kern' for i in r.Feature.LookupListIndex}
for i in feat:
    for s in subs(f['GPOS'].table.LookupList.Lookup[i]):
        if s.LookupType!=2: continue
        if s.Format==1:
            keep=[(g,p) for g,p in zip(s.Coverage.glyphs,s.PairSet) if g not in sp]; n+=len(s.Coverage.glyphs)-len(keep)
            for g,p in keep:
                a=[r for r in p.PairValueRecord if r.SecondGlyph not in sp]; n+=len(p.PairValueRecord)-len(a); p.PairValueRecord=a; p.PairValueCount=len(a)
            s.Coverage.glyphs=[g for g,_ in keep]; s.PairSet=[p for _,p in keep]; s.PairSetCount=len(keep)
        else:
            for g in sp:
                if g in s.Coverage.glyphs: s.Coverage.glyphs.remove(g); s.ClassDef1.classDefs.pop(g,None); n+=1
                if s.ClassDef2.classDefs.pop(g,None) is not None: n+=1
f.flavor='woff2'; f.save(dst); print('space glyphs',sp,'kerning entries removed',n)
