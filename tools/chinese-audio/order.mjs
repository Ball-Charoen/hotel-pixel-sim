import fs from 'fs';import vm from 'vm';const G='/home/user/hotel-pixel-sim/chinese-game/';const c={};vm.createContext(c);
vm.runInContext(fs.readFileSync(G+'words.js','utf8')+fs.readFileSync(G+'logic.js','utf8')+';globalThis.W=WORDS;globalThis.L=L',c);const o=[];
for(let l=1;l<=6;l++){const n=c.L.unitCount(c.W,l);for(let k=0;k<n;k+=5){let a=[];for(let j=k;j<Math.min(n,k+5);j++)a.push(...c.L.unit(c.W,l,j));o.push([`h${l}-${String(k/5+1).padStart(2,'0')}`,a])}}
fs.writeFileSync('order.json',JSON.stringify(o));console.log(o.length,o.reduce((a,x)=>a+x[1].length,0));
