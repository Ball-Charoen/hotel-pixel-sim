import sys;sys.path.insert(0,'/tmp/claude-0/s/100477127014/scratchpad/tts')
from lib import *;import re
k=int(sys.argv[1]);a=ASR();pl=json.load(open(P+'plan.json'));O='/home/user/hotel-pixel-sim/chinese-game/audio/'
t=open(O+'index.js').read();pk=json.loads(t[t.index('packs: ')+7:t.rindex('}')]);srcs=re.search(r'src: "(\w+)"',t)[1]
out=open(P+f'fin{k}.jsonl','w')
for name,ids,ln in pk[k::4]:
    b=open(O+name+'.mp3','rb').read();p=0
    for i,n in zip(ids,ln):
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','mp3','-i','-','-ar','16000','-f','f32le','-'],input=b[p*96:(p+n)*96],capture_output=True,check=True).stdout,np.float32);p+=n
        h=a(x);out.write(json.dumps({'i':i,'han':pl[i]['han'],'pin':pl[i]['pin'],'src':srcs[i],'ok':bool(match(h,pl[i]['s'])),'h':h,'peak':round(float(np.abs(x).max()),2),'edge':round(float(max(np.abs(x[:400]).max(),np.abs(x[-400:]).max())),3)},ensure_ascii=False)+'\n')
