import fs from 'fs';import vm from 'vm';
const G='/home/user/hotel-pixel-sim/chinese-game/';const c={};vm.createContext(c);
vm.runInContext(fs.readFileSync(G+'words.js','utf8')+fs.readFileSync(G+'logic.js','utf8')+';globalThis.W=WORDS;globalThis.L=L',c);const {W,L}=c;
const R='/home/user/hugolpz/audio-cmn/64k/';
const hsk=new Set(fs.readdirSync(R+'hsk').map(f=>f.slice(4,-4)));const syl=new Set(fs.readdirSync(R+'syllabs').map(f=>f.slice(4,-4)));
const ced=JSON.parse(fs.readFileSync('ced/package/'+process.argv[2],'utf8'));
const read={};for(const e of ced){const s=e.simplified??e.s,p=e.pinyin??e.p;if(!s||!p)continue;const d=(e.english??e.definitions??e.d??[]).toString();if(/^[A-Z]/.test(p)&&s.length===1)continue;if(/^(old |archaic |erhua )?variant of|^see |^used in |^\(archaic|^\(literary|^\(bound form\)$/i.test(d))continue;(read[s]??=new Set).add(p.toLowerCase().replace(/ /g,''))}
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g,'').normalize('NFC');
const risk=L.riskyAudio(W);const out=[];const n={};
W.forEach((w,i)=>{const s=w[3].split(' ').map(x=>plain(x)),t=L.tones(w);const one=s.length===1;
 const rs=read[w[1]];const amb=risk[i]||(rs&&new Set(rs).size>1);
 const key=s[0].replace('ü','v')+t[0];
 let src;if(hsk.has(w[1])&&!amb)src='word';else if(one&&t[0]!==5&&syl.has(key))src='syl';else src='tts';
 n[src]=(n[src]||0)+1;out.push({i,han:w[1],pin:w[2],s,t,src,key,amb:!!amb,lv:w[0],have:hsk.has(w[1])})});
fs.writeFileSync('plan.json',JSON.stringify(out));console.log(n);
const a=out.filter(x=>x.amb&&x.have);console.log(a.length,'ambiguous:',a.filter(x=>x.han.length>1).map(x=>x.han+' '+x.pin+' ['+[...(read[x.han]||[])]+']').join(', '));
console.log('one tts',out.filter(x=>x.src==='tts'&&x.s.length===1).map(x=>x.han+x.pin+(x.have?'*':'')).join(' '));console.log(out.filter(x=>/[^a-zü]/.test(x.s.join(''))).map(x=>x.han+':'+x.s));
console.log(out.filter(x=>x.src==='tts').reduce((a,x)=>(a[x.lv]=(a[x.lv]||0)+1,a),{}));
