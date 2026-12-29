import sys;sys.path.insert(0,'/tmp/claude-0/s/100477127014/scratchpad/tts')
import numpy as np,json,glob,os,subprocess
from concurrent.futures import ThreadPoolExecutor
P='/tmp/claude-0/s/100477127014/scratchpad/tts/';O='/home/user/hotel-pixel-sim/chinese-game/audio/';os.makedirs(O,exist_ok=True)
order=json.load(open(P+'order.json'));src={}
for f in glob.glob(P+'res*.jsonl'):
    for l in open(f): r=json.loads(l);src[r['i']]=r['src'][0]
def one(p):
    name,ids=p;buf=[];ln=[]
    for i in ids:
        x=np.load(P+f'clips/{i}.npy');n=2+int(np.ceil(len(x)/576))+4;y=np.zeros(n*576,np.float32);y[1152:1152+len(x)]=x;buf.append(y);ln.append(n)
    # 5 เฟรมเงียบปิดท้ายไฟล์
    buf.append(np.zeros(576*4,np.float32))
    pcm=(np.clip(np.concatenate(buf),-1,1)*32767).astype('<i2').tobytes()
    b=subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','32k','-reservoir','0','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=pcm,capture_output=True,check=True).stdout
    assert len(b)%96==0 and len(b)//96>=sum(ln),(name,len(b)/96,sum(ln)); assert all(b[k*96]==255 for k in range(len(b)//96))
    open(O+name+'.mp3','wb').write(b);return [name,ids,ln]
if __name__=='__main__':
    with ThreadPoolExecutor(4) as e: r=list(e.map(one,order))
    s=''.join(src[i] for i in range(5400))
    open(O+'index.js','w').write('// สร้างโดย tools/chinese-audio/pack.py อย่าแก้มือ: packs = [ไฟล์, ลำดับคำใน WORDS, จำนวนเฟรม], src: w = คนอ่านทั้งคำ, s = คนอ่านพยางค์, t = เสียงสังเคราะห์\nconst CLIPS = {\nsrc: "'+s+'",\npacks: [\n'+',\n'.join(json.dumps(x,separators=(',',':')) for x in r)+'\n]};\n')
    print(sum(os.path.getsize(O+x[0]+'.mp3') for x in r)/1e6,'MB',{k:s.count(k) for k in 'wst'})
