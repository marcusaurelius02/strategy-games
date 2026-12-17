import json,sys
src,data,out,local=sys.argv[1],sys.argv[2],sys.argv[3],len(sys.argv)>4
d=json.load(open(data))
slim={lv:{s:[{k:p[k] for k in ('fen','sol','san','piece','tags')} for p in d[lv][s]] for s in d[lv]} for lv in d}
h=open(src).read().replace('/*PUZZLES*/null',json.dumps(slim,separators=(',',':')))
if local:
    h=h.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','node_modules/three/build/three.min.js')
    h=h.replace('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js','node_modules/three/examples/js/controls/OrbitControls.js')
    h=h.replace('https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js','node_modules/chess.js/chess.js')
    h=h.replace('// ---------- board state ----------','window.__px=sq=>{const v=pos(sq).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]};')
    h='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">'+h
open(out,'w').write(h)
