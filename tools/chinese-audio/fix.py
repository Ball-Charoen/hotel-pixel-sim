# รอบซ่อม: คำที่ตัวตรวจฟังไม่ออก → เสียงคนถ้ามี → สังเคราะห์ใหม่หลายแบบ → ต่อพยางค์จากเสียงคน
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *;import glob,os
exec('def norm'+open(os.path.dirname(os.path.abspath(__file__))+'/make.py').read().split('def norm')[1].split('pl.sort')[0])
k=int(sys.argv[1]);R=os.environ['CMN']+'/';pl=json.load(open(P+'plan.json'));a=ASR();rng=np.random.default_rng(7+k)
bad=sorted((r['i'] for f in glob.glob(P+'res?.jsonl') for r in map(json.loads,open(f)) if not r['ok'] and r['src']=='tts'))[k::4]
CAR=[(['wo','men','shuo',','],[3,5,1,0]),(['zhe','shi',','],[4,4,0]),(['hao',','],[3,0]),(['wo','xue',','],[3,2,0])]
out=open(P+f'resfix{k}.jsonl','w')
for i in bad:
    w=pl[i];s,t=w['s'],sandhi(w['han'],w['t']);src=None;txt=[]
    if w['have'] and not(len(s)==1 and w['han'] in '子头得地过着啊'):
        src='word';x=trim(decode(R+f"96k/hsk/cmn-{w['han']}.mp3",24000),24000);txt.append(a(resample(x,24000,16000)))
    if not src:
        for n in range(36):
            sp,ns=rng.uniform(.6,.95),rng.uniform(.2,.9)
            y=syn(([],[]),s,t,(['.'],[0]),1,sp,ns) if n%3 else last(syn(CAR[n//3%4],s,t,(['.'],[0]),1,sp,ns))[0]
            y=trim(y,44100);h=a(resample(y,44100,16000));txt.append(h)
            if match(h,s): src='tts';x=resample(y,44100,24000);break
    if not src and all(q!=5 and os.path.exists(R+f"64k/syllabs/cmn-{p.replace('ü','v')}{q}.mp3") for p,q in zip(s,t)):
        seg=[]
        for p,q in zip(s,t):
            z=trim(decode(R+f"64k/syllabs/cmn-{p.replace('ü','v')}{q}.mp3",24000),24000);z=z*(.1/np.sqrt((z**2).mean()));f=240;z[:f]*=np.linspace(0,1,f);z[-f:]*=np.linspace(1,0,f);seg.append(z)
        src='syl';x=np.concatenate(seg);txt.append('concat:'+a(resample(x,24000,16000)))
    if not src: src='tts';x=None
    if x is not None: np.save(P+f'clips/{i}.npy',norm(x.copy()).astype(np.float32))
    out.write(json.dumps({'i':i,'han':w['han'],'pin':w['pin'],'src':src,'ok':x is not None,'txt':txt[-3:],'n':len(txt)},ensure_ascii=False)+'\n');out.flush()
