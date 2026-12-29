# รอบเข้ม: เสียงสังเคราะห์ที่ฟังไม่ออกหลังบีบอัด → ต้องผ่านทั้งก่อนบีบอัด หลังบีบอัด และตอนมีเสียงรบกวน
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *;import glob,os,time
exec('def norm'+open(os.path.dirname(os.path.abspath(__file__))+'/make.py').read().split('def norm')[1].split('pl.sort')[0])
k=int(sys.argv[1]);R=os.environ['CMN']+'/';pl=json.load(open(P+'plan.json'));a=ASR();rng=np.random.default_rng(70+k)
bad=sorted(r['i'] for f in glob.glob(P+'fin?.jsonl') for r in map(json.loads,open(f)) if not r['ok'] and r['src']=='t')[k::4]
def codec(x):
    y=np.concatenate([np.zeros(1152),x,np.zeros(2304)]).astype(np.float32).tobytes()
    b=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','32k','-reservoir','0','-write_xing','0','-f','mp3','-'],input=y,capture_output=True,check=True).stdout
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','mp3','-i','-','-ar','16000','-f','f32le','-'],input=b,capture_output=True,check=True).stdout,np.float32)
def score(x,s):
    c=codec(x); 
    if not match(a(c),s): return 0
    return 1+match(a(c+rng.normal(0,.004,len(c)).astype(np.float32)),s)+match(a(resample(x,24000,16000)),s)
out=open(P+f'resstrict{k}.jsonl','w');T0=time.time()
for i in bad:
    w=pl[i];s,t=w['s'],sandhi(w['han'],w['t']);best=(0,None,'tts')
    for n in range(24):
        sp,ns=rng.uniform(.6,.9),rng.uniform(.2,.8)
        y=syn(([],[]),s,t,(['.'],[0]),1,sp,ns) if n%4 else last(syn((['wo','men','shuo',','],[3,5,1,0]),s,t,(['.'],[0]),1,sp,ns))[0]
        x=norm(resample(trim(y,44100),44100,24000).copy());c=score(x,s)
        if c>best[0]: best=(c,x,'tts')
        if c==3: break
    if best[0]<2 and all(q!=5 and os.path.exists(R+f"64k/syllabs/cmn-{p.replace('ü','v')}{q}.mp3") for p,q in zip(s,t)):
        seg=[]
        for p,q in zip(s,t):
            z=trim(decode(R+f"64k/syllabs/cmn-{p.replace('ü','v')}{q}.mp3",24000),24000);z=z*(.1/np.sqrt((z**2).mean()));f=240;z[:f]*=np.linspace(0,1,f);z[-f:]*=np.linspace(1,0,f);seg.append(z)
        x=norm(np.concatenate(seg));best=(max(1,score(x,s)),x,'syl')
    if best[1] is not None: np.save(P+f'clips/{i}.npy',best[1].astype(np.float32))
    out.write(json.dumps({'i':i,'han':w['han'],'src':best[2],'ok':best[1] is not None,'sc':int(best[0]),'n':n},ensure_ascii=False)+'\n');out.flush()
