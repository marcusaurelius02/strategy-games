import json,sys
src,out,local=sys.argv[1],sys.argv[2],len(sys.argv)>3
d={}
for lv in ('basic','hard','vhard'):
    d[lv]={}
    for side in 'wb':
        src_json=json.load(open(f'out_{lv}_{"wb" if lv!="vhard" else side}.json'))
        ps=src_json[side][:30]
        d[lv][side]=[{'fen':p['fen'],'sol':p['keys'],'san':p['san'],'piece':p['piece'],
          'tags':([] if p['check'] else ['quiet'])+(['sacrifice'] if p['sacrifice'] else [])+(['capture'] if p['capture'] else [])+(['promotion'] if p['promotion'] else [])} for p in ps]
json.dump(d,open('puzzles2.json','w'))
h=open(src).read().replace('/*PUZZLES*/null',json.dumps(d,separators=(',',':')))
if local:
    h=h.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','node_modules/three/build/three.min.js')
    h=h.replace('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js','node_modules/three/examples/js/controls/OrbitControls.js')
    h=h.replace('https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js','node_modules/chess010/chess.js')
    h=h.replace('// ---------- board state ----------','window.__px=sq=>{const v=pos(sq).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]};window.__S=()=>S;')
    h='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">'+h
if not local: h='<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">'+h
open(out,'w').write(h)
