import sys;sys.path.insert(0,'/tmp/claude-0/s/100477127014/scratchpad/tts')
from lib import *
import os
k=int(sys.argv[1]);pl=json.load(open(P+'plan.json'))[k::4];a=ASR();R='/home/user/hugolpz/audio-cmn/';out=open(P+f'res{k}.jsonl','w')
def norm(x):
    n=len(x)//240;e=np.sqrt((x[:n*240].reshape(n,240)**2).mean(1));act=e[e>e.max()*.1];g=.11/np.sqrt((act**2).mean());x=x*g
    p=np.abs(x).max(); 
    if p>.89: x=np.tanh(x/.89*1.0)*.89 if p<1.3 else x*.89/p
    f=min(120,len(x)//4);x[:f]*=np.linspace(0,1,f);x[-f*4:]*=np.linspace(1,0,f*4);return x
pl.sort(key=lambda w:w['src']!='tts')
for w in pl:
    src=w['src'];ok=False;txt=[]
    if src=='tts':
        t=sandhi(w['han'],w['t']);best=None
        cf=[('p',.8,.4),('p',.75,.3),('p',.85,.6),('p',.7,.4),('p',.8,.6),('p',.75,.8),('p',.9,.4),('z',.8,.4),('z',.75,.6),('p',.65,.5),('z',.7,.3),('p',.8,.9)]
        for md,sp,ns in cf:
            if md=='p': y=syn(([],[]),w['s'],t,(['.'],[0]),1,sp,ns)
            else: y,_=last(syn((['wo','men','shuo',','],[3,5,1,0]),w['s'],t,(['.'],[0]),1,sp,ns))
            y=trim(y,44100);h=a(resample(y,44100,16000));txt.append(h);ok=match(h,w['s'])
            if best is None or ok: best=y
            if ok: break
        x=resample(best,44100,24000)
    else:
        f=R+(f"96k/hsk/cmn-{w['han']}.mp3" if src=='word' else f"64k/syllabs/cmn-{w['key']}.mp3")
        x=trim(decode(f,24000),24000);h=a(resample(x,24000,16000));txt.append(h);ok=match(h,w['s'])
    np.save(P+f"clips/{w['i']}.npy",norm(x.copy()).astype(np.float32))
    out.write(json.dumps({'i':w['i'],'han':w['han'],'src':src,'ok':ok,'txt':txt,'dur':round(len(x)/24000,2)},ensure_ascii=False)+'\n');out.flush()
