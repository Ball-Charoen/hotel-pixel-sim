import numpy as np, onnxruntime as ort, json, re, subprocess, wave, unicodedata
P='/tmp/claude-0/s/100477127014/scratchpad/tts/'
A=P+'sherpa-onnx-paraformer-zh-small-2024-03-09/'; M=P+'vits-melo-tts-zh_en/'
so=ort.SessionOptions(); so.intra_op_num_threads=1; so.inter_op_num_threads=1; so.log_severity_level=3
def decode(f,sr): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16).astype(np.float32)/32768
def resample(x,a,b):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(a),'-ac','1','-i','-','-ar',str(b),'-f','f32le','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True).stdout,np.float32).copy()
class ASR:
    def __init__(s):
        s.m=ort.InferenceSession(A+'model.int8.onnx',so); d=s.m.get_modelmeta().custom_metadata_map
        s.mean=np.array([float(v) for v in d['neg_mean'].split(',')],np.float32); s.std=np.array([float(v) for v in d['inv_stddev'].split(',')],np.float32)
        s.tok=[l.rsplit(' ',1)[0] if ' ' in l else l for l in open(A+'tokens.txt',encoding='utf8').read().split('\n')]
        mel=lambda f:1127*np.log(1+f/700); lo,hi=mel(20.),mel(8000.); dl=(hi-lo)/81; b=mel(np.arange(256)*16000/512)
        s.fb=np.zeros((80,257),np.float32)
        for i in range(80):
            l,c,r=lo+i*dl,lo+(i+1)*dl,lo+(i+2)*dl; s.fb[i,:256]=np.maximum(0,np.minimum((b-l)/(c-l),(r-b)/(r-c)))
        s.win=np.hamming(400).astype(np.float32)
    def __call__(s,x):  # 16k float
        x=np.concatenate([np.zeros(3200),x,np.zeros(3200)])*32768; x=x+np.random.default_rng(0).normal(0,1,len(x))
        n=1+(len(x)-400)//160; f=x[np.arange(400)[None]+160*np.arange(n)[:,None]]; f=f-f.mean(1,keepdims=True)
        f=np.concatenate([f[:,:1]*.03,f[:,1:]-.97*f[:,:-1]],1)*s.win; e=np.abs(np.fft.rfft(f,512))**2
        m=np.log(np.maximum(e@s.fb.T,1.19e-7)).astype(np.float32)
        T=int(np.ceil(n/6)); m=np.concatenate([np.repeat(m[:1],3,0),m,np.repeat(m[-1:],12,0)]); y=np.stack([m[i*6:i*6+7].reshape(-1) for i in range(T)])
        y=((y+s.mean)*s.std)[None].astype(np.float32)
        lo,_=s.m.run(None,{'speech':y,'speech_lengths':np.array([T],np.int32)})
        return ''.join(t for t in (s.tok[i] for i in lo[0].argmax(1)) if not t.startswith('<')).replace('@@','')
ID={l.split()[0]:int(l.split()[1]) for l in open(M+'tokens.txt',encoding='utf8') if len(l.split())==2}
INI=['zh','ch','sh']+list('bpmfdtnlgkhjqxrzcs')
def phones(p):
    p=p.replace('v','ü')
    if p=='r': return ['EE','er']
    if p=='er': return ['EE','er']
    if p in('ng','n','m'): return ['EE','en']
    if p[0]=='y':
        r=p[1:]; r={'i':'i','in':'in','ing':'ing','u':'v','ue':'ve','uan':'van','un':'vn','an':'En','e':'E','ong':'ong','ou':'ou','a':'a','ang':'ang','ao':'ao','o':'o'}[r]; return ['y',r]
    if p[0]=='w': return ['w',p[1:]]
    if p[0] in 'aeo': return [{'a':'AA','e':'EE','o':'OO'}[p[0]],p]
    for c in INI:
        if p.startswith(c):
            f=p[len(c):]
            if f=='i' and c in('zh','ch','sh','r'): f='ir'
            elif f=='i' and c in 'zcs': f='i0'
            elif c in 'jqx' and f[0]=='u': f='v'+f[1:]
            f=f.replace('ü','v'); return [c,f]
    raise KeyError(p)
def sandhi(han,t):
    t=list(t); 
    if len(han)==len(t):
        for i in range(len(t)-1):
            if han[i]=='不' and t[i+1]==4: t[i]=2
            if han[i]=='一' and t[i]==1 and len(t)>1 and han[i+1] not in '一二三四五六七八九十月号': t[i]=2 if t[i+1]==4 else 4
    for i in range(len(t)-1):
        if t[i]==3 and t[i+1]==3 and not(i+2<len(t) and t[i+2]==3 and len(t)==4 and i==1): t[i]=2
    return t
class TTS:
    def __init__(s): s.m=ort.InferenceSession(M+'model.onnx',so)
    def __call__(s,syl,tone,speed=1.,noise=.4):
        ph=[];tn=[]
        for p,t in zip(syl,tone):
            for q in phones(p): ph.append(ID[q]);tn.append(t)
        ph=[ID['_']]+ph+[ID['_']] if False else ph
        x=[0]; y=[0]
        for a,b in zip(ph,tn): x+=[a,0]; y+=[b,0]
        r=s.m.run(None,{'x':np.array([x]),'x_lengths':np.array([len(x)]),'tones':np.array([y]),'sid':np.array([1]),'noise_scale':np.array([noise],np.float32),'length_scale':np.array([1/speed],np.float32),'noise_scale_w':np.array([.6],np.float32)})[0]
        return r.reshape(-1)
RD={}
for e in json.load(open(P+'ced/package/cedict.json',encoding='utf8')):
    a,b=e['simplified'],e['pinyin'].lower().replace('u:','ü').split()
    if len(a)==len(b):
        for c,d in zip(a,b): RD.setdefault(c,set()).add(d.rstrip('12345'))
def match(txt,syl):
    syl=[p for p in syl]; 
    txt=re.sub(r'[^\u4e00-\u9fff]','',txt)
    if syl[-1]=='r' and len(txt)==len(syl)-1: syl=syl[:-1]
    return len(txt)==len(syl) and all(p in RD.get(c,()) or (p=='r' and c=='儿') for c,p in zip(txt,syl))
def trim(x,sr):
    h=int(sr*.01); n=len(x)//h; e=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)); th=max(e.max()*10**(-38/20),1e-4); k=np.where(e>th)[0]
    if len(k)<8: return np.random.default_rng(0).normal(0,1e-4,sr//4).astype(np.float32)
    return x[max(0,k[0]-3)*h:min(n,k[-1]+6)*h]

M_=ort.InferenceSession(M+"model.onnx",so)
def syn(pre,s,t,post,pad,sp,ns):
    ph=[];tn=[]
    def add(sy,to):
        for p,q in zip(sy,to):
            if p in ',.':ph.append(ID[p]);tn.append(0)
            else:
                for z in phones(p):ph.append(ID[z]);tn.append(q)
    if pad:ph.append(0);tn.append(0)
    add(*pre);add(s,t);add(*post)
    if pad:ph.append(0);tn.append(0)
    x=[0];y=[0]
    for A_,b in zip(ph,tn):x+=[A_,0];y+=[b,0]
    return M_.run(None,{'x':np.array([x]),'x_lengths':np.array([len(x)]),'tones':np.array([y]),'sid':np.array([1]),'noise_scale':np.array([ns],np.float32),'length_scale':np.array([1/sp],np.float32),'noise_scale_w':np.array([.6],np.float32)})[0].reshape(-1)
def last(x,sr=44100):
    h=441;n=len(x)//h;e=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1));q=e<e.max()*.02
    # longest silent run inside speech
    on=np.where(~q)[0];b=(0,0);i=on[0]
    for u,v in zip(on[:-1],on[1:]):
        if v-u>b[1]-b[0]:b=(u,v)
    return x[max(0,b[1]-4)*h:],(b[1]-b[0])*10
