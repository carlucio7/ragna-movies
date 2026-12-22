/* Ragna Movies, estúdio de replays. GPL-3.0-or-later. Código legível em src/. */
(()=>{"use strict";
const f_grf=()=>{
async function inflar(bytes){
const s=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
return new Uint8Array(await new Response(s).arrayBuffer());
}
let KR_DE=null;
function paraKr(texto){
if(!/[^\x00-\x7f]/.test(texto)){const r=new Uint8Array(texto.length);for(let i=0;i<r.length;i++)r[i]=texto.charCodeAt(i);return r;}
if(!KR_DE){
KR_DE=new Map();
const par=new Uint8Array(126*190*3),dec=new TextDecoder("euc-kr");
let n=0;
for(let a=0x81;a<=0xfe;a++)for(let b=0x41;b<=0xfe;b++){par[n++]=a;par[n++]=b;par[n++]=10;}
const t=dec.decode(par.subarray(0,n)).split("\n");
let i=0;
for(let a=0x81;a<=0xfe;a++)for(let b=0x41;b<=0xfe;b++){const s=t[i++];if(s&&s.length===1&&s!=="\ufffd"&&!KR_DE.has(s))KR_DE.set(s,(a<<8)|b);}
}
const out=[];
for(const ch of texto){
const c=ch.codePointAt(0),k=KR_DE.get(ch);
if(c<0x80)out.push(c);else if(k)out.push(k>>8,k&255);else out.push(63);
}
return Uint8Array.from(out);
}
const deKr=(bytes)=>new TextDecoder("euc-kr").decode(bytes);
const minusc=(b)=>(b>=65&&b<=90?b + 32:b===47?92:b);
function resumo(b,ini,fim){
let h=0x811c9dc5;
for(let i=ini;i<fim;i++)h=Math.imul(h^minusc(b[i]),0x01000193);
return h>>>0;
}
class Grf{
static async abrir(fonte,conta=()=>{}){
const g=new Grf();
g.fonte=fonte;
const cab=await fonte.ler(0,46),v=new DataView(cab.buffer,cab.byteOffset,cab.byteLength);
let m="";
for(let i=0;i<15;i++)m +=String.fromCharCode(cab[i]);
if(m!=="Master of Magic"&&m!=="Event Horizon\0\0"&&!m.startsWith("Event Horizon"))throw new Error("Este arquivo não é o data.grf do Ragnarok.");
const ver=v.getUint32(42,true);
let tab,n;
conta(0.05);
if(ver===0x300){
const pos=v.getUint32(30,true)+ v.getUint32(34,true)*4294967296 + 46 + 4;
const s=await fonte.ler(pos,8),sv=new DataView(s.buffer,s.byteOffset,8);
tab=await inflar(await fonte.ler(pos + 8,sv.getUint32(0,true)));
n=v.getUint32(38,true);
}else if(ver===0x200){
const pos=v.getUint32(30,true)+ 46;
const s=await fonte.ler(pos,8),sv=new DataView(s.buffer,s.byteOffset,8);
tab=await inflar(await fonte.ler(pos + 8,sv.getUint32(0,true)));
n=v.getUint32(38,true)- v.getUint32(34,true)- 7;
}else throw new Error("O data.grf está num formato que o Ragna Movies não conhece (0x" + ver.toString(16)+ ").");
conta(0.5);
g._indexa(tab,ver,n);
conta(1);
if(!g.quantos)throw new Error("Não achei arquivos dentro deste .grf.");
return g;
}
_indexa(tab,ver,n){
const largo=ver===0x300,resto=largo?21:17,pos=new Uint32Array(Math.max(16,n + 1024));
let q=0;
for(let p=0;p<tab.length&&q<pos.length;){
pos[q++]=p;
const f=tab.indexOf(0,p);
if(f<0){q--;break;}
p=f + 1 + resto;
}
let tam=1;
while(tam<q*2)tam*=2;
const casa=new Uint32Array(tam);
for(let i=0;i<q;i++){
const a=pos[i],f=tab.indexOf(0,a);
let h=resumo(tab,a,f)&(tam - 1);
while(casa[h])h=(h + 1)&(tam - 1);
casa[h]=i + 1;
}
this.tab=tab;this.tv=new DataView(tab.buffer,tab.byteOffset,tab.byteLength);this.pos=pos;this.casa=casa;this.masc=tam - 1;this.largo=largo;this.quantos=q;
}
_acha(nome){
const k=paraKr(nome),t=this.tab;
let h=resumo(k,0,k.length)&this.masc;
for(;this.casa[h];h=(h + 1)&this.masc){
const a=this.pos[this.casa[h]- 1];
let i=0;
while(i<k.length&&minusc(t[a + i])===minusc(k[i]))i++;
if(i===k.length&&t[a + i]===0)return a + i + 1;
}
return -1;
}
tem(nome){return this._acha(nome)>=0;}
async ler(nome){
const p=this._acha(nome);
if(p<0)return null;
const v=this.tv,pac=v.getUint32(p,true),ali=v.getUint32(p + 4,true),real=v.getUint32(p + 8,true),marca=v.getUint8(p + 12);
if(!(marca&1))return null;
if(marca&6)return null;
const pos=v.getUint32(p + 13,true)+(this.largo?v.getUint32(p + 17,true)*4294967296:0)+ 46;
const b=await this.fonte.ler(pos,ali);
return pac===real?b.slice(0,real):inflar(b.subarray(0,pac));
}
}
return{inflar,paraKr,deKr,Grf};
};
const f_formatos=()=>{
const vista=(b)=>new DataView(b.buffer,b.byteOffset,b.byteLength);
const letras=(b,p,n)=>{let f=p;while(f<p + n&&b[f])f++;return b.subarray(p,f);};
const KR=new TextDecoder("euc-kr");
const nomeKr=(b,p,n)=>KR.decode(letras(b,p,n));
function lerBmp(b){
const v=vista(b);
if(b[0]!==66||b[1]!==77)throw new Error("não é .bmp");
const off=v.getUint32(10,true),w=v.getInt32(18,true),h0=v.getInt32(22,true),h=Math.abs(h0),bpp=v.getUint16(28,true),comp=v.getUint32(30,true);
if(w<=0||!h||w*h>1<<26||![4,8,24,32].includes(bpp)||(comp&&comp!==1&&comp!==3))throw new Error(".bmp de " + bpp + " bits");
const px=new Uint8Array(w*h*4),pal=14 + v.getUint32(14,true),passo=(((w*bpp + 31)/ 32)|0)*4;
let ind=null;
if(bpp===8&&comp===1){
ind=new Uint8Array(w*h);
let x=0,y=0;
for(let p=off;p + 1<b.length&&y<h;){
const n=b[p],c=b[p + 1];p +=2;
if(n){ind.fill(c,y*w + x,y*w + Math.min(w,x + n));x +=n;}
else if(c===0){x=0;y++;}else if(c===1)break;
else if(c===2){x +=b[p];y +=b[p + 1];p +=2;}
else{for(let i=0;i<c&&x<w;i++)ind[y*w + x++]=b[p + i];p +=c +(c&1);}
}
}
for(let y=0;y<h;y++){
const s=h0>0?h - 1 - y:y;
let o=y*w*4,p=off + s*passo;
for(let x=0;x<w;x++,o +=4){
if(bpp<=8){
const k=ind?ind[s*w + x]:bpp===8?b[p + x]:x&1?b[p +(x>>1)]&15:b[p +(x>>1)]>>4,q=pal + k*4;
px[o]=b[q + 2];px[o + 1]=b[q + 1];px[o + 2]=b[q];
}else{px[o]=b[p + 2];px[o + 1]=b[p + 1];px[o + 2]=b[p];p +=bpp>>3;}
px[o + 3]=px[o]>240&&px[o + 1]<16&&px[o + 2]>240?0:255;
}
}
return{w,h,px};
}
function sangra(im){
const{w,h,px}=im,n=w*h;
let falta=[],r=0,g=0,b=0,q=0;
for(let i=0;i<n;i++){const o=i*4;if(px[o + 3]){r +=px[o];g +=px[o + 1];b +=px[o + 2];q++;}else falta.push(i);}
if(!falta.length||!q)return im;
const pronto=new Uint8Array(n).fill(1);
for(const i of falta)pronto[i]=0;
for(let volta=0;volta<4&&falta.length;volta++){
const resta=[],novos=[];
for(const i of falta){
const x=i%w,y=(i / w)|0;
let a=0,c=0,d=0,k=0;
for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
const X=x + dx,Y=y + dy,j=Y*w + X;
if(X<0||Y<0||X>=w||Y>=h||!pronto[j])continue;
a +=px[j*4];c +=px[j*4 + 1];d +=px[j*4 + 2];k++;
}
if(!k){resta.push(i);continue;}
px[i*4]=a / k;px[i*4 + 1]=c / k;px[i*4 + 2]=d / k;novos.push(i);
}
for(const i of novos)pronto[i]=1;
falta=resta;
}
for(const i of falta){px[i*4]=r / q;px[i*4 + 1]=g / q;px[i*4 + 2]=b / q;}
return im;
}
function lerTga(b){
const v=vista(b),tipo=b[2],w=v.getUint16(12,true),h=v.getUint16(14,true),bpp=b[16],desc=b[17],n=bpp>>3;
if(![2,3,10,11].includes(tipo)||![8,24,32].includes(bpp)||!w||!h)throw new Error("tga tipo " + tipo);
let p=18 + b[0],raw=b.subarray(p,p + w*h*n);
if(tipo>8){
raw=new Uint8Array(w*h*n);
for(let o=0;o<raw.length&&p<b.length;){
const c=b[p++],q=(c&127)+ 1;
if(c&128){for(let i=0;i<q&&o<raw.length;i++)for(let k=0;k<n;k++)raw[o++]=b[p + k];p +=n;}
else{const t=Math.min(q*n,raw.length - o);raw.set(b.subarray(p,p + t),o);o +=q*n;p +=q*n;}
}
}
const px=new Uint8Array(w*h*4);
for(let y=0;y<h;y++){
let s=(desc&32?y:h - 1 - y)*w*n,o=y*w*4;
for(let x=0;x<w;x++,s +=n,o +=4){
if(n===1){px[o]=px[o + 1]=px[o + 2]=raw[s];px[o + 3]=255;continue;}
px[o]=raw[s + 2];px[o + 1]=raw[s + 1];px[o + 2]=raw[s];px[o + 3]=n===4?raw[s + 3]:255;
}
}
return{w,h,px,alfa:n===4};
}
function prateleiras(tam){
let area=0,maior=1;
for(const[w,h]of tam){area +=(w + 1)*(h + 1);maior=Math.max(maior,w + 1);}
const W=Math.min(4096,Math.max(maior,Math.ceil(Math.sqrt(area*1.1)))),ord=tam.map((_,i)=>i).sort((a,b)=>tam[b][1]- tam[a][1]),pos=new Array(tam.length);
let x=0,y=0,alto=0;
for(const i of ord){
const[w,h]=tam[i];
if(x + w>W){x=0;y +=alto;alto=0;}
pos[i]=[x,y];x +=w + 1;alto=Math.max(alto,h + 1);
}
return{w:W,h:Math.max(1,y + alto),pos};
}
function lerSpr(b){
const v=vista(b);
if(b[0]!==83||b[1]!==80)throw new Error("não é .spr");
const ver=v.getUint16(2,true),nI=v.getUint16(4,true),nR=ver>=0x200?v.getUint16(6,true):0;
let p=ver>=0x200?8:6;
const ind=[],rgba=[];
for(let i=0;i<nI;i++){
const w=v.getUint16(p,true),h=v.getUint16(p + 2,true);p +=4;
if(ver>=0x201){const n=v.getUint16(p,true);p +=2;ind.push([w,h,p,n]);p +=n;}else{ind.push([w,h,p,-1]);p +=w*h;}
}
for(let i=0;i<nR;i++){const w=v.getUint16(p,true),h=v.getUint16(p + 2,true);p +=4;rgba.push([w,h,p]);p +=w*h*4;}
const ret=new Uint16Array((nI + nR)*4),out={nI,ret,atlas:null,atlasR:null};
if(nI){
const a=prateleiras(ind),px=new Uint8Array(a.w*a.h);
ind.forEach(([w,h,q,n],i)=>{
const[ax,ay]=a.pos[i];
ret.set([ax,ay,w,h],i*4);
let k=0;
const tot=w*h,poe=(c)=>{px[(ay +((k / w)|0))*a.w + ax +(k%w)]=c;k++;};
if(n<0){while(k<tot)poe(b[q + k]);return;}
for(let e=q + n;q<e&&k<tot;){const c=b[q++];if(c)poe(c);else k +=q<e?b[q++]||1:1;}
});
out.atlas={w:a.w,h:a.h,px};
}
if(nR){
const a=prateleiras(rgba),px=new Uint8Array(a.w*a.h*4);
rgba.forEach(([w,h,q],i)=>{
const[ax,ay]=a.pos[i];
ret.set([ax,ay,w,h],(nI + i)*4);
for(let y=0;y<h;y++){
let s=q +(h - 1 - y)*w*4,o=((ay + y)*a.w + ax)*4;
for(let x=0;x<w;x++,s +=4,o +=4){px[o]=b[s + 3];px[o + 1]=b[s + 2];px[o + 2]=b[s + 1];px[o + 3]=b[s];}
}
});
out.atlasR={w:a.w,h:a.h,px};
}
out.pal=ver>=0x101&&b.length>=1024?b.slice(b.length - 1024):new Uint8Array(1024);
return out;
}
const CAMADA_N=12;
function lerAct(b){
const v=vista(b);
if(b[0]!==65||b[1]!==67)throw new Error("não é .act");
const ver=v.getUint16(2,true),nA=v.getUint16(4,true),acoes=new Uint32Array(nA + 1),quadros=[0],anc=[],cam=[];
let p=16;
for(let a=0;a<nA;a++){
const nQ=v.getUint32(p,true);p +=4;
for(let f=0;f<nQ;f++){
p +=32;
const nC=v.getUint32(p,true);p +=4;
for(let l=0;l<nC;l++){
const x=v.getInt32(p,true),y=v.getInt32(p + 4,true),im=v.getInt32(p + 8,true),esp=v.getInt32(p + 12,true);p +=16;
let r=255,g=255,bl=255,al=255,sx=1,sy=1,giro=0,tipo=0;
if(ver>=0x200){
r=b[p];g=b[p + 1];bl=b[p + 2];al=b[p + 3];p +=4;
sx=v.getFloat32(p,true);p +=4;
if(ver>=0x204){sy=v.getFloat32(p,true);p +=4;}else sy=sx;
giro=v.getInt32(p,true);tipo=v.getInt32(p + 4,true);p +=8;
if(ver>=0x205)p +=8;
}
cam.push(x,y,im,esp?1:0,r,g,bl,al,Math.abs(sx)||1,Math.abs(sy)||1,giro,tipo);
}
if(ver>=0x200)p +=4;
let ax=NaN,ay=NaN;
if(ver>=0x203){
const n=v.getInt32(p,true);p +=4;
if(n>0){ax=v.getInt32(p + 4,true);ay=v.getInt32(p + 8,true);p +=16*n;}
}
anc.push(ax,ay);
quadros.push(cam.length / CAMADA_N);
}
acoes[a + 1]=quadros.length - 1;
}
const ritmo=new Float32Array(nA).fill(150);
if(ver>=0x201&&p + 4<=b.length){
const n=v.getInt32(p,true);p +=4 + 40*Math.max(0,n);
if(ver>=0x202&&p + nA*4<=b.length)for(let a=0;a<nA;a++)ritmo[a]=Math.max(40,24*v.getFloat32(p + a*4,true));
}
return{nA,acoes,quadros:Uint32Array.from(quadros),anc:Float32Array.from(anc),cam:Float32Array.from(cam),ritmo};
}
const CHAVE_N=22;
function lerStr(b){
const v=vista(b);
if(b[0]!==83||b[1]!==84||b[2]!==82||b[3]!==77)throw new Error("não é .str");
const fps=v.getUint32(8,true)||60,quadros=v.getUint32(12,true),nC=v.getUint32(16,true),camadas=[];
let p=36;
for(let c=0;c<nC;c++){
const nT=v.getInt32(p,true),tex=[];p +=4;
for(let i=0;i<nT;i++){tex.push(nomeKr(b,p,128));p +=128;}
const nK=v.getInt32(p,true),ch=new Float32Array(nK*CHAVE_N);p +=4;
for(let i=0;i<nK;i++,p +=124){
const o=i*CHAVE_N,f=(q)=>v.getFloat32(p + q,true);
ch[o]=v.getInt32(p,true);ch[o + 1]=v.getUint32(p + 4,true);ch[o + 2]=f(8);ch[o + 3]=f(12);
for(let k=0;k<8;k++)ch[o + 4 + k]=f(48 + k*4);
ch[o + 12]=f(80);ch[o + 13]=v.getUint32(p + 84,true);ch[o + 14]=f(88);ch[o + 15]=f(92);
for(let k=0;k<4;k++)ch[o + 16 + k]=f(96 + k*4);
ch[o + 20]=v.getUint32(p + 116,true);
}
camadas.push({tex,chaves:ch});
}
return{fps,quadros,camadas};
}
const arDoMapa=(dif,amb)=>dif.map((d,i)=>1 -(1 - d)*(1 - amb[i]));
const TETO_DA_NOITE=[0.5,0.5,1];
const arDeNoite=(sol,k)=>arDoMapa(sol.dif.map((d,i)=>d - k*Math.max(0,d - TETO_DA_NOITE[i])),sol.amb);
function noiteNoMapa(sol){
const dia=arDoMapa(sol.dif,sol.amb),noite=arDeNoite(sol,1);
return{ms:1300*Math.max(0,...sol.dif.map((d,i)=>d - TETO_DA_NOITE[i])),some:Math.max(...dia.map((v,i)=>(v?1 - noite[i]/ v:0)))};
}
const semNoite=(sol)=>noiteNoMapa(sol).some<0.12;
function lerRsw(b){
const v=vista(b);
if(KR.decode(b.subarray(0,4))!=="GRSW")throw new Error("não é .rsw");
const ver=b[4]*256 + b[5],f=(q)=>v.getFloat32(q,true),i=(q)=>v.getInt32(q,true);
let p=6,build=0;
if(ver>=0x205){build=v.getUint32(p,true);p +=5;}else if(ver>=0x202)p +=1;
p +=40;
const gnd=nomeKr(b,p,40);p +=40;
if(ver>=0x104)p +=40;
p +=40;
let agua=null;
if(ver<0x206){
agua={nivel:0,tipo:0,onda:1,vel:2,passo:50,anim:3};
if(ver>=0x103){agua.nivel=f(p);p +=4;}
if(ver>=0x108){agua.tipo=i(p);agua.onda=f(p + 4);agua.vel=f(p + 8);agua.passo=f(p + 12);p +=16;}
if(ver>=0x109){agua.anim=i(p)||3;p +=4;}
}
const luz={lon:45,lat:45,dif:[1,1,1],amb:[0.3,0.3,0.3]};
if(ver>=0x105){luz.lon=i(p);luz.lat=i(p + 4);luz.dif=[f(p + 8),f(p + 12),f(p + 16)];luz.amb=[f(p + 20),f(p + 24),f(p + 28)];p +=32;}
if(ver>=0x107)p +=4;
if(ver>=0x106)p +=16;
if(ver>=0x207){const n=i(p);p +=4 + n*4;}
const n=i(p),modelos=[],ini=p + 4;
const tenta=(sobra)=>{
modelos.length=0;
let q=ini;
for(let k=0;k<n;k++){
if(q + 4>b.length)return false;
const t=i(q);q +=4;
if(t===1){
let nome="";
if(ver>=0x103)q +=52;
q +=sobra;
if(q + 196>b.length)return false;
nome=nomeKr(b,q,80);
if(!/\.rsm2?$/i.test(nome))return false;
q +=160;
modelos.push({nome,pos:[f(q),f(q + 4),f(q + 8)],rot:[f(q + 12),f(q + 16),f(q + 20)],esc:[f(q + 24),f(q + 28),f(q + 32)]});
q +=36;
}else if(t===2)q +=108;
else if(t===3)q +=188 +(ver>=0x200?4:0);
else if(t===4)q +=116;
else return false;
}
return true;
};
const ordem=ver>=0x206&&build>161?[1,0,2,4]:[0,1,4];
if(!ordem.some(tenta))modelos.length=0;
return{ver,gnd,agua,luz,modelos};
}
function lerGnd(b){
const v=vista(b);
if(KR.decode(b.subarray(0,4))!=="GRGN")throw new Error("não é .gnd");
const ver=b[4]*256 + b[5],w=v.getInt32(6,true),h=v.getInt32(10,true),zoom=v.getFloat32(14,true),nT=v.getInt32(18,true),tamN=v.getInt32(22,true);
let p=26;
const tex=[];
for(let i=0;i<nT;i++,p +=tamN)tex.push(nomeKr(b,p,tamN));
const nL=v.getInt32(p,true),lw=v.getInt32(p + 4,true),lh=v.getInt32(p + 8,true);p +=16;
const luzes={n:nL,w:lw,h:lh,p};p +=nL*lw*lh*4;
const nF=v.getInt32(p,true);p +=4;
const faces=p;p +=nF*40;
const cubos=p,longo=ver>=0x106,passo=longo?28:24;
p +=w*h*passo;
let agua=null;
if(ver>=0x108&&p + 32<=b.length){
const f=(q)=>v.getFloat32(q,true),um=(q)=>({nivel:f(q),tipo:v.getInt32(q + 4,true),onda:f(q + 8),vel:f(q + 12),passo:f(q + 16),anim:v.getInt32(q + 20,true)||3});
agua={...um(p),cols:Math.max(1,v.getInt32(p + 24,true)),lins:Math.max(1,v.getInt32(p + 28,true)),zonas:null};p +=32;
const n=agua.cols*agua.lins,z=[];
if(ver>=0x109){for(let i=0;i<n&&p + 24<=b.length;i++,p +=24)z.push(um(p));}
else for(let i=0;i<n&&p + 4<=b.length;i++,p +=4)z.push({...um(cubos),nivel:f(p),tipo:agua.tipo,onda:agua.onda,vel:agua.vel,passo:agua.passo,anim:agua.anim});
if(z.length===n)agua.zonas=z;
}
return{ver,w,h,zoom,tex,luzes,nF,faces,cubos,passo,longo,agua,v,b};
}
function lerRsm(b){
if(KR.decode(b.subarray(0,4))!=="GRSM")throw new Error("não é .rsm");
const ver=b[4]*256 + b[5],modos=ver>=0x202?[0]:ver>=0x105?[16,20,0]:[0,16];
let erro;
for(const m of modos){try{return lerRsmModo(b,ver,m);}catch(e){erro=e;}}
throw erro;
}
function lerRsmModo(b,ver,posTam){
const v=vista(b),i32=()=>{const x=v.getInt32(p,true);p +=4;return x;},f32=()=>{const x=v.getFloat32(p,true);p +=4;return x;};
const conta=(max=400000)=>{const n=i32();if(n<0||n>max)throw new Error("rsm: contagem " + n);return n;};
const fs=(n)=>{const o=new Float32Array(n);for(let k=0;k<n;k++)o[k]=f32();return o;};
const fixo=(n)=>{const s=nomeKr(b,p,n);p +=n;return s;};
const livre=()=>{const n=conta(4096);return fixo(n);};
let p=6;
p +=4;
const sombra=i32(),novo=ver>=0x202;
if(ver>=0x104)p +=1;
const tex=[],raiz=[];
if(novo){
p +=4;
if(ver<0x203)for(let n=conta(1000);n>0;n--)tex.push(livre());
for(let n=conta(1000);n>0;n--)raiz.push(livre());
}else{
p +=16;
for(let n=conta(1000);n>0;n--)tex.push(fixo(40));
raiz.push(fixo(40));
}
const nN=conta(5000),nos=[];
for(let k=0;k<nN;k++){
const no={nome:novo?livre():fixo(40),pai:novo?livre():fixo(40),tex:[]};
if(ver>=0x203)for(let n=conta(1000);n>0;n--){const t=livre();let q=tex.indexOf(t);if(q<0){q=tex.length;tex.push(t);}no.tex.push(q);}
else for(let n=conta(1000);n>0;n--)no.tex.push(i32());
no.m3=fs(9);no.desl=fs(3);
if(novo){no.pos=[0,0,0];no.ang=0;no.eixo=[0,1,0];no.esc=[1,1,1];}
else{no.pos=fs(3);no.ang=f32();no.eixo=fs(3);no.esc=fs(3);}
no.vert=fs(conta()*3);
const nV=conta();no.uv=new Float32Array(nV*2);
for(let n=0;n<nV;n++){if(ver>=0x102)p +=4;no.uv[n*2]=f32();no.uv[n*2 + 1]=f32();}
const nF=conta();no.faces=new Int32Array(nF*8);
for(let n=0;n<nF;n++){
const tam=novo?i32():24;
for(let q=0;q<7;q++){no.faces[n*8 + q]=v.getUint16(p,true);p +=2;}
p +=2;
const dois=i32();
no.faces[n*8 + 7]=(ver>=0x102?i32():0)*2 +(dois?1:0);
if(tam>24)p +=tam - 24;
}
if(novo){const n=conta();if(n){no.escQ=[v.getFloat32(p + 4,true),v.getFloat32(p + 8,true),v.getFloat32(p + 12,true)];}p +=n*20;}
else if(posTam){const n=conta();p +=n*posTam;}
const nR=conta();if(nR){p +=4;no.quat=fs(4);p +=(nR - 1)*20;}
if(novo){const n=conta();if(n)no.posQ=[v.getFloat32(p + 4,true),v.getFloat32(p + 8,true),v.getFloat32(p + 12,true)];p +=n*20;}
if(ver>=0x203)for(let n=conta(1000);n>0;n--){p +=4;for(let m=conta(100);m>0;m--){p +=4;const q=conta();p +=q*8;}}
if(p>b.length)throw new Error("rsm cortado");
nos.push(no);
}
return{ver,sombra,tex,raiz,nos};
}
const M={
id:()=>{const m=new Float64Array(16);m[0]=m[5]=m[10]=m[15]=1;return m;},
vezes(a,b){
const o=new Float64Array(16);
for(let c=0;c<4;c++)for(let l=0;l<4;l++)o[c*4 + l]=a[l]*b[c*4]+ a[4 + l]*b[c*4 + 1]+ a[8 + l]*b[c*4 + 2]+ a[12 + l]*b[c*4 + 3];
return o;
},
move:(x,y,z)=>{const m=M.id();m[12]=x;m[13]=y;m[14]=z;return m;},
escala:(x,y,z)=>{const m=M.id();m[0]=x;m[5]=y;m[10]=z;return m;},
m3:(a)=>{const m=M.id();for(let c=0;c<3;c++)for(let l=0;l<3;l++)m[c*4 + l]=a[c*3 + l];return m;},
quat([x,y,z,w]){
const n=Math.hypot(x,y,z,w)||1;x /=n;y /=n;z /=n;w /=n;
const m=M.id();
m[0]=1 - 2*(y*y + z*z);m[1]=2*(x*y + z*w);m[2]=2*(x*z - y*w);
m[4]=2*(x*y - z*w);m[5]=1 - 2*(x*x + z*z);m[6]=2*(y*z + x*w);
m[8]=2*(x*z + y*w);m[9]=2*(y*z - x*w);m[10]=1 - 2*(x*x + y*y);
return m;
},
eixo([x,y,z],a){const n=Math.hypot(x,y,z);if(!n||!a)return M.id();const s=Math.sin(a / 2)/ n;return M.quat([x*s,y*s,z*s,Math.cos(a / 2)]);},
inv(m){
const[a,b,c,,d,e,f,,g,h,i]=m,A=e*i - f*h,B=f*g - d*i,C=d*h - e*g,det=a*A + b*B + c*C;
if(Math.abs(det)<1e-12)return M.id();
const o=M.id(),k=1 / det;
o[0]=A*k;o[1]=(c*h - b*i)*k;o[2]=(b*f - c*e)*k;o[4]=B*k;o[5]=(a*i - c*g)*k;o[6]=(c*d - a*f)*k;
o[8]=C*k;o[9]=(b*g - a*h)*k;o[10]=(a*e - b*d)*k;
const x=m[12],y=m[13],z=m[14];
o[12]=-(o[0]*x + o[4]*y + o[8]*z);o[13]=-(o[1]*x + o[5]*y + o[9]*z);o[14]=-(o[2]*x + o[6]*y + o[10]*z);
return o;
},
};
function montarModelo(r){
const porNome=new Map();
for(const n of r.nos)if(!porNome.has(n.nome))porNome.set(n.nome,n);
const filhos=new Map();
for(const n of r.nos){const pai=porNome.get(n.pai);if(pai&&pai!==n&&!r.raiz.includes(n.nome)){n.p=pai;if(!filhos.has(pai))filhos.set(pai,[]);filhos.get(pai).push(n);}}
let min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];
const so=r.nos.length===1,feitos=[];
if(r.ver>=0x202){
const global=new Map();
const mundo=(n,prof=0)=>{
if(global.has(n))return global.get(n);
const rot=M.m3(n.m3),pr=n.p?M.inv(M.m3(n.p.m3)):M.id();
let l=M.id();
if(n.escQ)l=M.escala(...n.escQ);
l=M.vezes(n.quat?M.quat(n.quat):M.vezes(pr,rot),l);
let pos=n.desl;
if(n.posQ)pos=n.posQ;
else if(n.p){const d=[n.desl[0]- n.p.desl[0],n.desl[1]- n.p.desl[1],n.desl[2]- n.p.desl[2]];pos=[0,1,2].map((k)=>pr[k]*d[0]+ pr[4 + k]*d[1]+ pr[8 + k]*d[2]);}
l[12]=pos[0];l[13]=pos[1];l[14]=pos[2];
const m=n.p&&prof<60?M.vezes(mundo(n.p,prof + 1),l):l;
global.set(n,m);
return m;
};
for(const n of r.nos)feitos.push([n,mundo(n)]);
}else{
const desce=(n,pai,prof)=>{
let m=M.vezes(pai,M.move(...n.pos));
m=M.vezes(m,n.quat?M.quat(n.quat):M.eixo(n.eixo,n.ang));
m=M.vezes(m,M.escala(...n.esc));
let f=m;
if(!so)f=M.vezes(f,M.move(...n.desl));
f=M.vezes(f,M.m3(n.m3));
feitos.push([n,f]);
if(prof<60)for(const c of filhos.get(n)||[])desce(c,m,prof + 1);
};
const raiz=porNome.get(r.raiz[0])||r.nos[0];
if(raiz)desce(raiz,M.id(),0);
for(const[n,m]of feitos)for(let i=0;i<n.vert.length;i +=3){
const x=n.vert[i],y=n.vert[i + 1],z=n.vert[i + 2];
for(let k=0;k<3;k++){const q=m[k]*x + m[4 + k]*y + m[8 + k]*z + m[12 + k];if(q<min[k])min[k]=q;if(q>max[k])max[k]=q;}
}
if(max[0]>=min[0]){const c=M.move(-(min[0]+ max[0])/ 2,-max[1],-(min[2]+ max[2])/ 2);for(const q of feitos)q[1]=M.vezes(c,q[1]);}
}
const grupos=new Map();
for(const[n,m]of feitos){
const nv=n.vert.length / 3,P=new Float32Array(n.vert.length),nf=n.faces.length / 8;
for(let i=0;i<nv;i++){const x=n.vert[i*3],y=n.vert[i*3 + 1],z=n.vert[i*3 + 2];for(let k=0;k<3;k++)P[i*3 + k]=m[k]*x + m[4 + k]*y + m[8 + k]*z + m[12 + k];}
const N=new Float32Array(nf*3),suave=r.sombra===2?new Map():null;
for(let f=0;f<nf;f++){
const a=n.faces[f*8]*3,b=n.faces[f*8 + 1]*3,c=n.faces[f*8 + 2]*3;
if(a>=P.length||b>=P.length||c>=P.length)continue;
const ux=P[b]- P[a],uy=P[b + 1]- P[a + 1],uz=P[b + 2]- P[a + 2],vx=P[c]- P[a],vy=P[c + 1]- P[a + 1],vz=P[c + 2]- P[a + 2];
let x=uy*vz - uz*vy,y=uz*vx - ux*vz,z=ux*vy - uy*vx;const t=Math.hypot(x,y,z)||1;
x /=t;y /=t;z /=t;N[f*3]=x;N[f*3 + 1]=y;N[f*3 + 2]=z;
if(suave)for(let k=0;k<3;k++){
const ch=(n.faces[f*8 + 7]>>1)*65536 + n.faces[f*8 + k];let s=suave.get(ch);if(!s)suave.set(ch,(s=[0,0,0]));
s[0]+=x;s[1]+=y;s[2]+=z;
}
}
for(let f=0;f<nf;f++){
const q=n.faces.subarray(f*8,f*8 + 8),t=n.tex[q[6]];
if(t===undefined||r.tex[t]===undefined||q[0]>=nv||q[1]>=nv||q[2]>=nv)continue;
let g=grupos.get(t);
if(!g)grupos.set(t,(g={tex:r.tex[t],pos:[],nor:[],uv:[]}));
for(let k=0;k<3;k++){
const i=q[k]*3,u=q[3 + k]*2;
g.pos.push(P[i],P[i + 1],P[i + 2]);
let x=N[f*3],y=N[f*3 + 1],z=N[f*3 + 2];
if(suave){const s=suave.get((q[7]>>1)*65536 + q[k]),d=Math.hypot(...s)||1;x=s[0]/ d;y=s[1]/ d;z=s[2]/ d;}
g.nor.push(x,y,z);
g.uv.push(n.uv[u]||0,n.uv[u + 1]||0);
}
}
}
let n=0;
for(const g of grupos.values())n +=g.pos.length / 3;
const verts=new Uint8Array(n*MODELO_BYTES),f=new Float32Array(verts.buffer),i8=new Int8Array(verts.buffer),partes=[];
let o=0;
for(const g of grupos.values()){
const ini=o,q=g.pos.length / 3;
for(let i=0;i<q;i++,o++){
const k=o*6,e=o*MODELO_BYTES + 12;
f[k]=g.pos[i*3];f[k + 1]=g.pos[i*3 + 1];f[k + 2]=g.pos[i*3 + 2];
i8[e]=Math.round(g.nor[i*3]*127);i8[e + 1]=Math.round(g.nor[i*3 + 1]*127);i8[e + 2]=Math.round(g.nor[i*3 + 2]*127);
f[k + 4]=g.uv[i*2];f[k + 5]=g.uv[i*2 + 1];
}
partes.push({tex:g.tex,ini,n:q});
}
return{verts,partes};
}
const VERT_BYTES=28;
const MODELO_BYTES=24;
function montarMapa(gnd,rsw,modelos){
const{v,b,w,h}=gnd,L=gnd.luzes,cols=Math.min(256,Math.max(1,Math.ceil(Math.sqrt(L.n + 1)))),lins=Math.ceil((L.n + 1)/ cols);
const LW=cols*8,LH=lins*8,luz=new Uint8Array(LW*LH*4);
for(let i=0;i<=L.n;i++){
const ox=(i%cols)*8,oy=((i / cols)|0)*8,p=L.p + i*256;
for(let y=0;y<8;y++)for(let x=0;x<8;x++){
const o=((oy + y)*LW + ox + x)*4,k=y*8 + x;
if(i===L.n||L.w!==8||L.h!==8){luz[o + 3]=255;continue;}
luz[o]=b[p + 64 + k*3]&0xf0;luz[o + 1]=b[p + 65 + k*3]&0xf0;luz[o + 2]=b[p + 66 + k*3]&0xf0;luz[o + 3]=b[p + k];
}
}
const lu=(i,x)=>Math.round((((i%cols)*8 +(x?7:1))/ LW)*65535),lv=(i,y)=>Math.round(((((i / cols)|0)*8 +(y?7:1))/ LH)*65535);
const lon=(rsw.luz.lon*Math.PI)/ 180,lat=(rsw.luz.lat*Math.PI)/ 180;
const D=[-Math.cos(lon)*Math.sin(lat),-Math.cos(lat),-Math.sin(lon)*Math.sin(lat)];
const amb=rsw.luz.amb,dif=rsw.luz.dif;
const clareia=(nx,ny,nz,c)=>{const d=Math.max(0,nx*D[0]+ ny*D[1]+ nz*D[2]);return Math.min(255,Math.round(255*Math.min(1,amb[c]+ dif[c]*d)));};
const malhas=new Map();
const malha=(tex)=>{
let m=malhas.get(tex);
if(!m)malhas.set(tex,(m={tex,n:0,cap:0,buf:null,f:null,u16:null,u8:null,ind:[]}));
return m;
};
const cresce=(m,mais)=>{
if(m.n + mais<=m.cap)return;
m.cap=Math.max(m.cap*2,m.n + mais,256);
const nb=new Uint8Array(m.cap*VERT_BYTES);
if(m.buf)nb.set(m.buf.subarray(0,m.n*VERT_BYTES));
m.buf=nb;m.f=new Float32Array(nb.buffer);m.u16=new Uint16Array(nb.buffer);m.u8=nb;
};
const poe=(m,x,y,z,u,t,l0,l1,r,g,bl,a)=>{
const o=m.n++*VERT_BYTES,f=o>>2,s=o>>1;
m.f[f]=x / 5;m.f[f + 1]=-y / 5;m.f[f + 2]=-z / 5;m.f[f + 3]=u;m.f[f + 4]=t;
m.u16[s + 10]=l0;m.u16[s + 11]=l1;m.u8[o + 24]=r;m.u8[o + 25]=g;m.u8[o + 26]=bl;m.u8[o + 27]=a;
};
const cubo=(x,y)=>gnd.cubos +(y*w + x)*gnd.passo,alt=(c,k)=>v.getFloat32(c + k*4,true);
const face=(c,k)=>(gnd.longo?v.getInt32(c + 16 + k*4,true):v.getInt16(c + 16 + k*2,true));
const NX=new Float32Array((w + 1)*(h + 1)*3);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
const c=cubo(x,y);if(face(c,0)<0)continue;
const h1=alt(c,0),h2=alt(c,1),h3=alt(c,2),h4=alt(c,3),nx=h2 - h1 + h4 - h3,nz=h3 - h1 + h4 - h2,t=Math.hypot(nx,2*gnd.zoom,nz);
for(const q of[y*(w + 1)+ x,y*(w + 1)+ x + 1,(y + 1)*(w + 1)+ x,(y + 1)*(w + 1)+ x + 1]){NX[q*3]+=nx / t;NX[q*3 + 1]-=(2*gnd.zoom)/ t;NX[q*3 + 2]+=nz / t;}
}
const Z=gnd.zoom;
const corDe=(x,y)=>{
const f=x<w&&y<h?face(cubo(x,y),0):-1;
if(f<0||f>=gnd.nF)return[255,255,255];
const p=gnd.faces + f*40 + 36;
return[b[p + 2],b[p + 1],b[p]];
};
const quad=(fi,pts,nor,cores)=>{
const p=gnd.faces + fi*40,t=v.getInt16(p + 32,true),li=Math.min(v.getUint16(p + 34,true),L.n);
if(t<0||t>=gnd.tex.length||fi>=gnd.nF)return;
const m=malha(gnd.tex[t]);cresce(m,4);
const n0=m.n;
for(let k=0;k<4;k++){
const[nx,ny,nz]=nor(k),[r,g,bl]=cores[k];
poe(m,pts[k][0],pts[k][1],pts[k][2],v.getFloat32(p + k*4,true),v.getFloat32(p + 16 + k*4,true),lu(li,k&1),lv(li,k>>1),
(r*clareia(nx,ny,nz,0))/ 255,(g*clareia(nx,ny,nz,1))/ 255,(bl*clareia(nx,ny,nz,2))/ 255,255);
}
m.ind.push(n0,n0 + 1,n0 + 2,n0 + 2,n0 + 1,n0 + 3);
};
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
const c=cubo(x,y),f0=face(c,0),f1=face(c,1),f2=face(c,2);
if(f0>=0)quad(f0,[[x*Z,alt(c,0),y*Z],[(x + 1)*Z,alt(c,1),y*Z],[x*Z,alt(c,2),(y + 1)*Z],[(x + 1)*Z,alt(c,3),(y + 1)*Z]],
(k)=>{const q=((y +(k>>1))*(w + 1)+ x +(k&1))*3,t=Math.hypot(NX[q],NX[q + 1],NX[q + 2])||1;return[NX[q]/ t,NX[q + 1]/ t,NX[q + 2]/ t];},
[corDe(x,y),corDe(x + 1,y),corDe(x,y + 1),corDe(x + 1,y + 1)]);
if(f1>=0&&y + 1<h){const d=cubo(x,y + 1),s=alt(c,2)>alt(d,0)?-1:1;quad(f1,[[x*Z,alt(c,2),(y + 1)*Z],[(x + 1)*Z,alt(c,3),(y + 1)*Z],[x*Z,alt(d,0),(y + 1)*Z],[(x + 1)*Z,alt(d,1),(y + 1)*Z]],()=>[0,0,s],[corDe(x,y + 1),corDe(x + 1,y + 1),corDe(x,y + 1),corDe(x + 1,y + 1)]);}
if(f2>=0&&x + 1<w){const d=cubo(x + 1,y),s=alt(c,1)>alt(d,0)?-1:1;quad(f2,[[(x + 1)*Z,alt(c,3),(y + 1)*Z],[(x + 1)*Z,alt(c,1),y*Z],[(x + 1)*Z,alt(d,2),(y + 1)*Z],[(x + 1)*Z,alt(d,0),y*Z]],()=>[s,0,0],[corDe(x + 1,y + 1),corDe(x + 1,y),corDe(x + 1,y + 1),corDe(x + 1,y)]);}
}
const lugares=new Map();
for(const o of rsw.modelos){
const k=o.nome.toLowerCase(),R=Math.PI / 180;
if(!modelos.get(k))continue;
let m=M.vezes(M.escala(0.2,-0.2,-0.2),M.move(o.pos[0]+ w*5,o.pos[1],o.pos[2]+ h*5));
m=M.vezes(m,M.eixo([0,0,1],o.rot[2]*R));m=M.vezes(m,M.eixo([1,0,0],o.rot[0]*R));m=M.vezes(m,M.eixo([0,1,0],o.rot[1]*R));
m=M.vezes(m,M.escala(...o.esc));
if(!lugares.has(k))lugares.set(k,[]);
lugares.get(k).push(m[0],m[4],m[8],m[12],m[1],m[5],m[9],m[13],m[2],m[6],m[10],m[14]);
}
const copias=[...lugares].map(([k,l])=>{const q=modelos.get(k);return{verts:q.verts.slice(),partes:q.partes,inst:Float32Array.from(l)};});
let agua=null;
const A=gnd.agua||rsw.agua;
if(A){
const pos=[];
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
const z=A.zonas?A.zonas[Math.min(A.lins - 1,((y*A.lins)/ h)|0)*A.cols + Math.min(A.cols - 1,((x*A.cols)/ w)|0)]:A,c=cubo(x,y),nv=z.nivel;
if(!(alt(c,0)>nv - z.onda||alt(c,1)>nv - z.onda||alt(c,2)>nv - z.onda||alt(c,3)>nv - z.onda))continue;
if(face(c,0)<0)continue;
const X=(x*Z)/ 5,Y=-nv / 5,K=-(y*Z)/ 5,p=Z / 5;
pos.push(X,Y,K,X + p,Y,K,X,Y,K - p,X,Y,K - p,X + p,Y,K,X + p,Y,K - p);
}
if(pos.length)agua={tipo:A.tipo,onda:A.onda / 5,vel:A.vel,passo:A.passo,anim:A.anim,pos:Float32Array.from(pos)};
}
let tinge=null;
if(L.w===8&&L.h===8){
const px=new Uint8Array(w*h*3).fill(255),soma=new Map();let tem=false;
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
const f=face(cubo(x,y),0);if(f<0||f>=gnd.nF)continue;
const li=v.getUint16(gnd.faces + f*40 + 34,true);if(li>=L.n)continue;
let q=soma.get(li);
if(!q){q=[0,0,0];const o=L.p + li*256 + 64;for(let i=0;i<192;i++)q[i%3]+=b[o + i]/ 64;const m=Math.max(...q);q=q.map((z)=>Math.round(255 - m + z));soma.set(li,q);}
if(q[0]<254||q[1]<254||q[2]<254){tem=true;px.set(q,(y*w + x)*3);}
}
if(tem)tinge={w,h,px};
}
let sombra=null;
if(L.w===8&&L.h===8){
const W=w*6,H=h*6,pt=new Uint8Array(W*H).fill(255),px=new Uint8Array(w*h*4);let tem=false;
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
const f=face(cubo(x,y),0);if(f<0||f>=gnd.nF)continue;
const li=v.getUint16(gnd.faces + f*40 + 34,true);if(li>=L.n)continue;
for(let j=0,o=L.p + li*256;j<6;j++)for(let i=0;i<6;i++){
const q=(j + 1)*8 + i + 1,c=o + 64 + q*3;pt[(y*6 + j)*W + x*6 + i]=Math.min(255,b[o + q]+ Math.max(b[c],b[c + 1],b[c + 2]));
}
}
for(let y=0;y<h*2;y++)for(let x=0;x<w*2;x++){
let s=0,n=0;
for(let j=Math.max(0,y*3 - 3);j<Math.min(H,y*3 + 3);j++)for(let i=Math.max(0,x*3 - 3);i<Math.min(W,x*3 + 3);i++){s +=pt[j*W + i];n++;}
const m=Math.round(s / n);px[y*w*2 + x]=m;if(m<250)tem=true;
}
if(tem)sombra={w:w*2,h:h*2,px};
}
const lista=[...malhas.values()].filter((m)=>m.ind.length).map((m)=>({tex:m.tex,n:m.n,verts:m.buf.slice(0,m.n*VERT_BYTES),ind:m.n<65536?Uint16Array.from(m.ind):Uint32Array.from(m.ind)}));
return{w:w*2,h:h*2,malhas:lista,modelos:copias,tinge,sombra,luz:{w:LW,h:LH,px:luz},sol:{dir:[D[0],-D[1],-D[2]],amb,dif,ar:arDoMapa(dif,amb)},agua};
}
return{lerBmp,sangra,lerTga,lerSpr,CAMADA_N,lerAct,CHAVE_N,lerStr,arDoMapa,arDeNoite,noiteNoMapa,semNoite,lerRsw,lerGnd,lerRsm,montarModelo,VERT_BYTES,MODELO_BYTES,montarMapa};
};
const f_trabalhador=(m_grf,m_formatos)=>{
const{Grf}=m_grf;
const{lerBmp,sangra,lerTga,lerSpr,lerAct,lerStr,lerRsw,lerGnd,lerRsm,montarModelo,montarMapa}=m_formatos;
const fonteArquivo=(f)=>({tamanho:f.size,ler:async(p,n)=>new Uint8Array(await f.slice(p,p + n).arrayBuffer())});
const fonteEndereco=(u)=>({ler:async(p,n)=>new Uint8Array(await(await fetch(u,{headers:{Range:"bytes=" + p + "-" +(p + n - 1)}})).arrayBuffer())});
function iniciarTrabalhador(eu){
let grf=null;
const modelos=new Map();
async function imagem(nome){
const b=await grf.ler(nome);
if(!b)return null;
if(/\.tga$/i.test(nome))return sangra(lerTga(b));
if(/\.jpe?g$|\.png$/i.test(nome)||(b[0]===0xff&&b[1]===0xd8)){
const bm=await createImageBitmap(new Blob([b])),c=new OffscreenCanvas(bm.width,bm.height),x=c.getContext("2d",{willReadFrequently:true});
x.drawImage(bm,0,0);
return{w:bm.width,h:bm.height,px:new Uint8Array(x.getImageData(0,0,bm.width,bm.height).data.buffer)};
}
return sangra(lerBmp(b));
}
const primeiro=(lista)=>lista.find((n)=>grf.tem(n))||null;
const soltos=(o,achados=new Set())=>{
if(!o||typeof o!=="object")return achados;
if(ArrayBuffer.isView(o)){if(o.byteLength===o.buffer.byteLength)achados.add(o.buffer);}
else if(o instanceof ArrayBuffer)achados.add(o);
else for(const k in o)soltos(o[k],achados);
return achados;
};
const FAZ={
async abrir({arquivo,endereco},conta){modelos.clear();grf=await Grf.abrir(arquivo?fonteArquivo(arquivo):fonteEndereco(endereco),conta);return{quantos:grf.quantos};},
tem:({nomes})=>nomes.map((n)=>grf.tem(n)),
async sprite({pares}){
for(const q of pares){
if(!grf.tem(q.act))continue;
const spr=grf.tem(q.spr)?q.spr:q.spr2&&grf.tem(q.spr2)?q.spr2:null;
if(!spr)continue;
const[s,a]=await Promise.all([grf.ler(spr),grf.ler(q.act)]);
try{return{...lerSpr(s),act:lerAct(a),nome:q.nome||q.act};}catch{}
}
return null;
},
async paleta({nome}){const b=await grf.ler(nome);return b&&b.length>=1024?b.slice(0,1024):null;},
async imagem({nomes}){const n=primeiro(nomes);return n?imagem(n):null;},
async bytes({nome}){return grf.ler(nome);},
async efeito({nome}){
const b=await grf.ler("data\\texture\\effect\\" + nome);
if(!b)return null;
const s=lerStr(b),pasta=("data\\texture\\effect\\" + nome).replace(/[^\\]*$/,""),feitas=new Map();
for(const c of s.camadas)for(const t of c.tex)if(!feitas.has(t)){
let im=null;
try{im=await imagem(primeiro([pasta + t,"data\\texture\\effect\\" + t])||"");}catch{}
feitas.set(t,im);
}
return{...s,texturas:[...feitas].map(([nome_,im])=>({nome:nome_,im}))};
},
async mapa({nome},conta){
const gat=await grf.ler("data\\" + nome + ".gat");
if(!gat)return null;
const out={gat:gat.buffer.slice(gat.byteOffset,gat.byteOffset + gat.byteLength),malhas:null};
try{
const rsw=lerRsw(await grf.ler("data\\" + nome + ".rsw")),gnd=lerGnd(await grf.ler("data\\" +(grf.tem("data\\" + rsw.gnd)?rsw.gnd:nome + ".gnd")));
conta(0.15);
const usa=new Map();
for(const m of rsw.modelos){const k=m.nome.toLowerCase();if(!usa.has(k))usa.set(k,m.nome);}
if(modelos.size>1200)modelos.clear();
let n=0;
for(const[k,nm]of usa){
if(!modelos.has(k)){
let p=null;
try{const b=await grf.ler("data\\model\\" + nm);if(b)p=montarModelo(lerRsm(b));}catch{}
modelos.set(k,p);
}
if(++n%20===0)conta(0.15 +(0.45*n)/ usa.size);
}
Object.assign(out,montarMapa(gnd,rsw,modelos));
conta(0.7);
}catch(e){out.erro=String(e&&e.message);}
return out;
},
};
eu.onmessage=async({data:{n,faz,com}})=>{
try{
const r=await FAZ[faz](com,(f)=>eu.postMessage({n,f}));
eu.postMessage({n,r},[...soltos(r)]);
}catch(e){eu.postMessage({n,erro:String((e&&e.message)||e)});}
};
}
return{iniciarTrabalhador};
};
globalThis.CLAQUETE_TRABALHADOR="(self) => {" + "const m_grf = (" + f_grf + ")();" + "const m_formatos = (" + f_formatos + ")();" + "const m_trabalhador = (" + f_trabalhador + ")(m_grf, m_formatos);" + "m_trabalhador.iniciarTrabalhador(self); }";
const m_formatos=f_formatos();
const m_eventos=(()=>{
const SIM=true;
const CONDICOES={
congelado:{nome:"Congelado",corpo:2},petrificado:{nome:"Petrificado",corpo:1},
atordoado:{nome:"Atordoado",corpo:3},dormindo:{nome:"Dormindo",corpo:4},
veneno:{nome:"Envenenado",saude:1},maldicao:{nome:"Amaldiçoado",saude:2},
silencio:{nome:"Em silêncio",saude:4},cego:{nome:"Cego",saude:16},
escondido:{nome:"Escondido (chão)",opcao:2},furtivo:{nome:"Furtivo",opcao:4},
sombra:{nome:"Só a sombra",efst:29,so:"mob"},
flutuando:{nome:"Flutuando no ar",fx:1201},cabeca:{nome:"Só a cabeça (o corpo some)",fx:823},transparente:{nome:"Quase transparente",fx:809},
};
const ICONES={0:"! amarela (missão)",1:"? amarela (missão)",2:"! laranja (classe)",3:"? laranja (classe)",4:"! verde (evento)",5:"? verde (evento)",6:"Clique aqui",7:"! azul (missão diária)",8:"! verde-escura",9:"! roxa",10:"Poring"};
const NIVEIS={0:"Subiu o nível de base",1:"Subiu o nível de classe",2:"Refino falhou",3:"Refino deu certo",5:"Criação deu certo",6:"Criação falhou",7:"Nível de base (Superaprendiz)",9:"Nível de base (Taekwon)"};
const SUMICOS={0:"Some na hora",2:"Desconecta",3:"Teleporta"};
const TELAS={apaga:{nome:"Escurece até apagar",fx:484},virada:{nome:"Câmera do outro lado (gira 180°)",efst:34},holofote:{nome:"Holofote no centro da tela",saude:16},treme:{nome:"A tela treme",fx:563}};
const OBJETOS={292:["Árvore sagrada com anel",2],202:["Árvore de luz",1],271:["Canteiro de rosas",2],263:["Gramado",2],230:["Arbusto de espinhos",0],229:["Espinhos pequenos",0],142:["Plantas do pântano",0],
177:["Fogueira pequena",0],228:["Fogueira grande",1],127:["Chama alta",0],257:["Vulcão em erupção",2],273:["Rachaduras de lava",2],284:["Lava em chamas",2],208:["Chão em chamas",1],242:["Chamas azuis",1],243:["Chamas verdes",1],231:["Chamas brancas e vermelhas",1],
272:["Tornado azul",2],235:["Tornado",1],207:["Redemoinho",1],206:["Redemoinho amarelo",1],238:["Névoa de água",1],254:["Anel de água",1],148:["Nuvem elétrica",1],224:["Nuvem de veneno",1],280:["Fumaça verde",1],
141:["Pedra de gelo",0],278:["Cristal azul",0],279:["Cristal marrom",0],267:["Chuva de cristais",2],203:["Paredão de pedras",1],295:["Anel de gelo",1],
152:["Baú de madeira",0],153:["Placa de madeira",0],144:["Placa com seta",0],145:["Armadilha de tornozelo",0],147:["Mina",0],210:["Armadilha em flor rosa",0],214:["Armadilha de fogo",0],215:["Armadilha de gelo",0],252:["Estrepes",1],183:["Teia de aranha",1],290:["Shuriken gigante",1],
258:["Quatro escudos",1],285:["Oito totens",2],276:["Círculo mágico dourado",2],296:["Círculo mágico azul",2],260:["Selo laranja",1],157:["Engrenagem mágica",0],275:["Anel dourado",2],282:["Anel de raios",2],277:["Portal roxo",1],283:["Anel roxo",1],286:["Esfera de galáxia",1],
128:["Portal se abrindo",0],178:["Portal rosa",0],205:["Portal azul",0],180:["Sala de luz verde",1],126:["Coluna de luz rosa",0],135:["Chamas brancas",0],261:["Meteoro caindo",1],288:["Bombas",2],294:["Sombra de gente",0]};
const LUGARES={0:"Embaixo, à esquerda",1:"Embaixo, no meio",2:"Embaixo, à direita",4:"No meio da tela"};
const c=(id,nome,tipo,mais)=>({id,nome,tipo,...mais});
const ATINGE={area:"Inimigos dentro da área",todos:"Todos, menos quem usou",tudo:"Todos, até quem usou",eu:"Só quem usou",nenhum:"Ninguém"};
const TIPOS={
andar:{nome:"Andar",quem:"ator",grupo:"Movimento",cor:"mov",visto:SIM,dica:"Vai a pé até a célula clicada.",
ini:{x:0,y:0,passo:0,atravessa:false},campos:[c("x","Até","celula"),c("passo","Velocidade","passo"),c("atravessa","Por cima de tudo","sim")]},
virar:{nome:"Virar",quem:"ator",grupo:"Movimento",cor:"mov",visto:SIM,dica:"Muda para onde olha.",
ini:{dir:4,cabeca:0},campos:[c("dir","Corpo","direcao"),c("cabeca","Cabeça","escolha",{de:{0:"Reta",1:"Para a esquerda",2:"Para a direita"}})]},
sentar:{nome:"Sentar",quem:"ator",grupo:"Movimento",cor:"mov",visto:SIM,so:"pc",dica:"Senta ou levanta.",
ini:{sim:true},campos:[c("sim","O que faz","escolha",{de:{true:"Senta",false:"Levanta"},bool:true})]},
deitar:{nome:"Deitar",quem:"ator",grupo:"Movimento",cor:"mov",visto:SIM,so:"pc",dica:"Fica caído como morto, mas continua vivo, como no Fingir de Morto: fala, faz emoções e levanta quando você quiser.",
ini:{sim:true},campos:[c("sim","O que faz","escolha",{de:{true:"Deita",false:"Levanta"},bool:true})]},
deslizar:{nome:"Deslizar",quem:"ator",grupo:"Movimento",cor:"mov",visto:SIM,dica:"Muda de lugar sem andar: recuo, investida, salto ou teleporte curto.",
ini:{x:0,y:0,modo:"desliza"},campos:[c("x","Até","celula"),c("modo","Jeito","escolha",{de:{desliza:"Desliza rápido",salta:"Salta",aparece:"Aparece lá"}})]},
falar:{nome:"Falar",quem:"ator",grupo:"Expressão",cor:"fala",visto:SIM,dica:"Balão de fala em cima da cabeça.",
ini:{texto:"",semNome:false},campos:[c("texto","Fala","longo"),c("semNome","Só o texto, sem o nome","sim")]},
emote:{nome:"Emoção",quem:"ator",grupo:"Expressão",cor:"fala",visto:SIM,dica:"O balãozinho de emoção do jogo.",
ini:{n:0},campos:[c("n","Emoção","emote")]},
placa:{nome:"Placa",quem:"ator",grupo:"Expressão",cor:"fala",visto:SIM,dica:"Abre uma sala de bate-papo ou uma loja com um título.",
ini:{texto:"",tipo:"sala",dur:5000},campos:[c("texto","Título","texto"),c("tipo","Tipo","escolha",{de:{sala:"Sala de bate-papo",loja:"Loja"}}),c("dur","Dura","ms")]},
icone:{nome:"Ícone",quem:"ator",grupo:"Expressão",cor:"fala",visto:SIM,dica:"O ícone de missão em cima da cabeça.",
ini:{n:0,dur:5000},campos:[c("n","Ícone","escolha",{de:ICONES,num:true}),c("dur","Dura","ms")]},
skill:{nome:"Habilidade",quem:"ator",grupo:"Combate",cor:"luta",visto:SIM,dica:"Conjura e usa uma habilidade, em qualquer um, até em si mesmo.",
ini:{skill:0,nivel:0,alvo:"",x:0,y:0,conj:0,dano:10000,vezes:0,rep:1,gap:500,valor:5000,durChao:0,atinge:"area",faz:"",noOutro:false},
campos:[c("skill","Habilidade","skill"),c("nivel","Nível","numero",{min:1,max:20}),c("alvo","Alvo","alvoSkill"),c("faz","O que faz","escolha",{de:{"":"Como no jogo",dano:"Dá dano",cura:"Cura",nada:"Só o efeito"}}),c("conj","Conjuração","ms"),
c("dano","Dano total","numero",{min:0,max:2000000000,so:"dano"}),c("vezes","Golpes","numero",{min:1,max:40,so:"dano"}),
c("rep","Repete","numero",{min:1,max:50,so:"repete"}),c("gap","A cada","ms",{so:"repete"}),
c("valor","Cura","numero",{min:0,max:2000000000,so:"cura"}),c("durChao","Fica no chão","ms",{so:"chao"}),
c("atinge","Em quem pega","escolha",{so:"area",de:ATINGE})]},
atacar:{nome:"Atacar",quem:"ator",grupo:"Combate",cor:"luta",visto:SIM,dica:"Golpes comuns em alguém, ou em si mesmo.",
ini:{alvo:"",dano:1200,vezes:1,jeito:"normal",rep:1,ritmo:600},
campos:[c("alvo","Em quem","ator",{eu:true}),c("dano","Dano por golpe","numero",{min:0,max:2000000000}),
c("jeito","Jeito","escolha",{de:{normal:"Normal",critico:"Crítico",duplo:"Duplo",erro:"Errou",sorte:"Esquiva da sorte"}}),
c("rep","Quantos golpes","numero",{min:1,max:200}),c("ritmo","Um a cada","ms")]},
vida:{nome:"Barra de vida",quem:"ator",grupo:"Combate",cor:"luta",visto:SIM,dica:"Mostra a barra de vida, cheia ou no ponto que você quiser: verde nos personagens, vermelha nos outros.",
ini:{pct:100},campos:[c("pct","Vida","pct")]},
morrer:{nome:"Morrer",quem:"ator",grupo:"Combate",cor:"luta",visto:SIM,dica:"Cai morto e não anda mais até Reviver, mas ainda ataca e usa habilidades, deitado (o monstro some depois). Para só ficar caído, use Deitar.",ini:{},campos:[]},
reviver:{nome:"Reviver",quem:"ator",grupo:"Combate",cor:"luta",visto:SIM,dica:"Levanta depois de cair. O monstro aparece de novo onde caiu.",ini:{},campos:[]},
condicao:{nome:"Condição",quem:"ator",grupo:"Combate",cor:"luta",visto:SIM,dica:"Congelado, petrificado, atordoado, escondido...",
ini:{cond:"congelado",dur:3000},campos:[c("cond","Condição","escolha",{de:Object.fromEntries(Object.entries(CONDICOES).map(([k,v])=>[k,v.nome]))}),c("dur","Dura","ms")]},
item:{nome:"Usar item",quem:"ator",grupo:"Itens",cor:"item",visto:SIM,dica:"Poção, comida, pergaminho...",
ini:{item:501,efeito:204},campos:[c("item","Item","item",{uso:true}),c("efeito","Efeito junto","efeito",{vazio:true})]},
pegar:{nome:"Pegar item",quem:"ator",grupo:"Itens",cor:"item",visto:SIM,dica:"Pega o item do chão mais perto, mesmo de longe. Só personagens se abaixam.",ini:{},campos:[]},
visual:{nome:"Trocar visual",quem:"ator",grupo:"Aparência",cor:"look",visto:SIM,so:"pc",dica:"Muda roupa, arma, chapéu ou classe no meio da cena.",
ini:{look:{}},campos:[c("look","Passa a usar","look")]},
montaria:{nome:"Montaria",quem:"ator",grupo:"Aparência",cor:"look",visto:SIM,so:"pc",dica:"Monta ou desmonta.",
ini:{tipo:"redea",sim:true},campos:[c("tipo","Qual","escolha",{de:{redea:"Rédeas (montaria da classe)",veiculo:"Robô ou voo da classe"}}),c("sim","O que faz","escolha",{de:{true:"Monta",false:"Desce"},bool:true})]},
transformar:{nome:"Transformar",quem:"ator",grupo:"Aparência",cor:"look",visto:SIM,dica:"Vira um monstro.",
ini:{mob:1002,dur:10000},campos:[c("mob","Vira","mob"),c("dur","Dura","ms",{zero:"até o fim da cena"})]},
tamanho:{nome:"Tamanho",quem:"ator",grupo:"Aparência",cor:"look",visto:SIM,dica:"Fica gigante ou pequeno, de uma vez, até você mandar voltar ao normal.",
ini:{v:"gigante"},campos:[c("v","Fica","escolha",{de:{gigante:"Gigante",pequeno:"Pequeno",normal:"Normal"}})]},
aura:{nome:"Aura",quem:"ator",grupo:"Aparência",cor:"look",visto:SIM,dica:"Os efeitos das Pedras Gráficas e dos visuais, em qualquer um.",
ini:{n:188,sim:true},campos:[c("n","Aura","chapeu"),c("sim","O que faz","escolha",{de:{true:"Liga",false:"Desliga"},bool:true})]},
efeito:{nome:"Efeito",quem:"ator",grupo:"Aparência",cor:"fx",visto:SIM,dica:"Luzes, explosões, curas e outros efeitos do jogo.",
ini:{n:371},campos:[c("n","Efeito","efeito")]},
tiraEfeito:{nome:"Tirar efeito",quem:"ator",grupo:"Aparência",cor:"fx",visto:SIM,dica:"Apaga na hora um efeito que ainda está na pessoa.",
ini:{n:0},campos:[c("n","Efeito","efeito")]},
nivel:{nome:"Subir de nível",quem:"ator",grupo:"Aparência",cor:"fx",visto:SIM,so:"pc",dica:"O anjo do nível, refino e criação.",
ini:{n:0},campos:[c("n","Qual","escolha",{de:NIVEIS,num:true})]},
mvp:{nome:"MVP!",quem:"ator",grupo:"Aparência",cor:"fx",visto:SIM,so:"pc",dica:"A placa de MVP em cima da cabeça.",ini:{},campos:[]},
status:{nome:"Status",quem:"ator",grupo:"Aparência",cor:"fx",visto:SIM,dica:"Bênçãos, fúrias e outros efeitos que ficam no corpo.",
ini:{efst:10,dur:10000},campos:[c("efst","Status","status"),c("dur","Dura","ms",{zero:"até o fim da cena"})]},
esferas:{nome:"Esferas",quem:"ator",grupo:"Aparência",cor:"fx",visto:SIM,so:"pc",dica:"As esferas espirituais em volta do corpo.",
ini:{n:5},campos:[c("n","Quantas","numero",{min:0,max:15})]},
barra:{nome:"Barra de progresso",quem:"ator",grupo:"Aparência",cor:"fx",visto:SIM,dica:"A barrinha de tempo em cima da cabeça.",
ini:{dur:3000},campos:[c("dur","Dura","ms")]},
surgir:{nome:"Aparecer",quem:"ator",grupo:"Entrada e saída",cor:"vai",visto:SIM,dica:"Entra em cena neste lugar.",
ini:{x:0,y:0,dir:4,luz:true},campos:[c("x","Onde","celula"),c("dir","Olhando para","direcao"),c("luz","Com o brilho de chegada","sim")]},
sumir:{nome:"Sair de cena",quem:"ator",grupo:"Entrada e saída",cor:"vai",visto:SIM,dica:"Some, desconecta ou teleporta.",
ini:{modo:3},campos:[c("modo","Jeito","escolha",{de:SUMICOS,num:true})]},
anuncio:{nome:"Anúncio",quem:"cena",grupo:"Cena",cor:"cena",visto:SIM,dica:"Texto no alto da tela.",
ini:{texto:"",tom:"#ffff00"},campos:[c("texto","Texto","longo"),c("tom","Cor","cor")]},
dialogo:{nome:"Conversa com NPC",quem:"cena",grupo:"Cena",cor:"cena",visto:SIM,dica:"A janela de conversa do jogo, página por página.",
ini:{npc:"",nome:"",paginas:[""],espera:0,opcoes:"",escolhe:1},campos:[c("npc","Quem fala","ator",{vazio:"Ninguém em cena"}),c("nome","Nome na janela","texto",{dica:"o mesmo do NPC"}),c("paginas","Páginas","paginas"),c("espera","Tempo por página","ms",{zero:"conforme o texto"}),c("opcoes","Perguntas no fim (uma por linha)","longo"),c("escolhe","Qual é escolhida","numero",{min:1,max:20})]},
portal:{nome:"Portal",quem:"cena",grupo:"Cena",cor:"vai",visto:SIM,dica:"A passagem dos mapas. Depois dela, escolha quem entra e para onde vai.",
ini:{x:0,y:0,dur:0},campos:[c("x","Onde","celula"),c("dur","Fica","ms",{zero:"até o fim da cena"})]},
ilustracao:{nome:"Ilustração",quem:"cena",grupo:"Cena",cor:"cena",visto:SIM,dica:"O retrato grande que os NPCs mostram.",
ini:{arquivo:"kafra_01.bmp",lugar:2,dur:4000},campos:[c("arquivo","Imagem","ilustracao"),c("lugar","Onde","escolha",{de:LUGARES,num:true}),c("dur","Dura","ms")]},
som:{nome:"Som",quem:"cena",grupo:"Cena",cor:"som",visto:SIM,dica:"Um som do jogo.",
ini:{arquivo:"levelup.wav"},campos:[c("arquivo","Som","som")]},
musica:{nome:"Música",quem:"cena",grupo:"Cena",cor:"som",visto:SIM,dica:"Troca a música de fundo.",
ini:{nome:"01"},campos:[c("nome","Música","musica")]},
clima:{nome:"Clima",quem:"cena",grupo:"Cena",cor:"cena",visto:SIM,dica:"Noite, neve, pétalas, folhas, névoa, fumaça, luzes. Vale até a troca de cena; dois climas se juntam.",
ini:{n:162},campos:[c("n","Clima","clima")]},
tiraClima:{nome:"Parar clima",quem:"cena",grupo:"Cena",cor:"cena",visto:SIM,dica:"Tira do ar um clima sem trocar de cena.",
ini:{n:162},campos:[c("n","Clima","clima")]},
itemCai:{nome:"Item no chão",quem:"cena",grupo:"Cena",cor:"item",visto:SIM,dica:"Um item cai nesta célula.",
ini:{item:909,x:0,y:0,qtd:1,dur:0},campos:[c("item","Item","item"),c("x","Onde","celula"),c("qtd","Quantidade","numero",{min:1,max:30000}),c("dur","Fica","ms",{zero:"até alguém pegar"})]},
objeto:{nome:"Objeto no chão",quem:"cena",grupo:"Cena",cor:"fx",visto:SIM,dica:"Árvore, rosas, fogueira, tornado, baú, armadilhas, portais, círculos mágicos. Só enfeita: ninguém se machuca.",
ini:{n:292,x:0,y:0,dur:0},campos:[c("n","O quê","escolha",{de:Object.fromEntries(Object.entries(OBJETOS).map(([k,v])=>[k,v[0]])),num:true,az:true}),c("x","Onde","celula"),c("dur","Fica","ms",{zero:"até o fim da cena"})]},
tela:{nome:"Efeito na tela",quem:"cena",grupo:"Cena",cor:"cena",visto:SIM,dica:"Escurece até apagar, vira a câmera para o outro lado, acende um holofote ou treme.",
ini:{v:"apaga",dur:3000},campos:[c("v","O quê","escolha",{de:Object.fromEntries(Object.entries(TELAS).map(([k,v])=>[k,v.nome]))}),c("dur","Dura","ms",{zero:"até o fim da cena"})]},
ganhou:{nome:"Ganhou um item",quem:"cena",grupo:"Cena",cor:"item",visto:SIM,dica:"A janelinha de item obtido, no alto da tela.",
ini:{item:512,qtd:1},campos:[c("item","Item","item"),c("qtd","Quantidade","numero",{min:1,max:30000})]},
camSeguir:{nome:"Seguir alguém",quem:"camera",grupo:"Câmera",cor:"cam",visto:SIM,livre:true,dica:"A câmera acompanha este personagem.",
ini:{alvo:""},campos:[c("alvo","Quem","ator")]},
camIr:{nome:"Ir até",quem:"camera",grupo:"Câmera",cor:"cam",visto:SIM,livre:true,dica:"A câmera passeia até a célula.",
ini:{x:0,y:0,modo:"passeia",dur:3000},campos:[c("x","Até","celula"),c("modo","Jeito","escolha",{de:{passeia:"Passeia até lá",corta:"Corta direto"}}),c("dur","Leva","ms")]},
camAngulo:{nome:"Ângulo",quem:"camera",grupo:"Câmera",cor:"cam",visto:false,fora:true,dica:"Distância, giro e altura do olhar.",
ini:{dist:300,giro:0,alt:45},campos:[c("dist","Distância","faixa",{min:100,max:600,passo:10}),c("giro","Giro","faixa",{min:0,max:359,passo:1,un:"°"}),c("alt","Altura do olhar","faixa",{min:20,max:80,passo:1,un:"°"})]},
};
for(const k in TIPOS)TIPOS[k].id=k;
const FOGOS={n:297,junto:[297,299,301],assobia:5000,estoura:7300,dura:2900,cada:3000,som:"effect\\폭죽.wav"};
const NOITE={n:-160,status:160,muda:650};
const TAMANHOS={normal:{k:1,fx:0},gigante:{k:1.5,fx:423},pequeno:{k:0.5,fx:421}};
const CLIMA_VISTO=new Set([-160,162,163,333,233,515,516,592,307,857,297]);
const tiposDe=(quem,ator)=>Object.values(TIPOS).filter((t)=>t.quem===quem&&!t.fora&&
(!ator||!t.so||t.so===ator.tipo||(t.so==="mob"&&ator.tipo!=="pc")));
return{CONDICOES,ICONES,NIVEIS,SUMICOS,TELAS,OBJETOS,LUGARES,ATINGE,TIPOS,FOGOS,NOITE,TAMANHOS,CLIMA_VISTO,tiposDe};
})();
const m_vestir=(()=>{
const MAX_AURAS=20;
const LUGAR={topo:"t",meio:"m",baixo:"b",capa:"c"};
const chave=(q,view)=>(q==="capa"?"c":"h")+ view;
function vestidos(a,v,q){
const l=[];
if(a[q])l.push(v.porView.get(chave(q,a[q]))||{id:-1,nome:"Visual " + a[q],view:a[q],onde:LUGAR[q],fx:0});
for(const n of a.auras||[]){const x=v.soFx.get(n);if(x&&x.onde[0]===LUGAR[q])l.push(x);}
return l;
}
function despe(a,v,q,x){
const fora=new Set([x.fx]);
if(x.view){for(const n of v.fxView.get(chave(q,x.view))||[])fora.add(n);if(a[q]===x.view)a[q]=0;}
a.auras=(a.auras||[]).filter((n)=>!fora.has(n));
}
const esvazia=(a,v,q)=>{for(const x of vestidos(a,v,q))despe(a,v,q,x);};
function veste(a,v,q,x){
const seu=x.onde.includes(LUGAR[q]);
for(const p in LUGAR)if(p===q||(seu&&x.onde.includes(LUGAR[p])))esvazia(a,v,p);
a[q]=x.view;
if(x.fx)a.auras=[...a.auras.filter((n)=>n!==x.fx),x.fx].slice(-MAX_AURAS);
}
const fxVestidos=(a,v)=>new Set(Object.keys(LUGAR).flatMap((q)=>vestidos(a,v,q).map((x)=>x.fx)).filter(Boolean));
return{MAX_AURAS,LUGAR,vestidos,despe,esvazia,veste,fxVestidos};
})();
const m_projeto=(()=>{
const{TIPOS}=m_eventos;
const{MAX_AURAS}=m_vestir;
const VERSAO_PROJETO=1;
const REVISAO=2;
let conta=0;
const novoId=(letra)=>letra + Date.now().toString(36).slice(-5)+(conta++%1296).toString(36).padStart(2,"0");
const nomeArquivo=(s)=>(String(s||"").normalize("NFC").replace(/[\\/:*?"<>|\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().replace(/[. ]+$/,"")||"filme").slice(0,60);
const nomeReplay=(s)=>nomeArquivo(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\w .()-]/g,"").trim().replace(/\s+/g,"_")||"filme";
const copia=(x)=>JSON.parse(JSON.stringify(x));
const PECAS=["classe","sexo","cabelo","corCabelo","corRoupa","topo","meio","baixo","capa","arma","escudo"];
const NOMES_PC=[["Aria","Bruna","Dora","Flora","Helena","Júlia","Maya","Olívia","Rosa","Serena","Talia","Yara"],["Caio","Enzo","Gael","Igor","Léo","Noah","Pietro","Ravi","Theo","Vítor","Davi","Zeca"]];
function nomeLivre(proj,sexo=0){
const usados=new Set(proj?proj.elenco.map((a)=>a.nome):[]);
return NOMES_PC[sexo?1:0].find((n)=>!usados.has(n))||"Personagem " +(proj.elenco.length + 1);
}
function novoPc(proj,mais){
return{id:novoId("p"),tipo:"pc",nome:nomeLivre(proj,mais&&mais.sexo),
classe:4252,sexo:0,cabelo:1,corCabelo:0,corRoupa:0,topo:0,meio:0,baixo:0,capa:0,arma:0,escudo:0,
itens:{},auras:[],opcao:0,nivel:1,passo:150,grupo:"",cla:"",cargo:"",...mais};
}
const novoMob=(m,mais)=>({id:novoId("m"),tipo:"mob",nome:m.nome,classe:m.id,nivel:m.nivel||1,passo:m.passo||200,
chefe:m.chefe||0,hp:m.hp||1000,morre:true,barra:true,...mais});
const novoNpc=(n,mais)=>({id:novoId("n"),tipo:"npc",nome:n.nome.replace(/ \((homem|mulher)\)$/,"").replace(/ \d+$/,""),classe:n.id,passo:200,nivel:1,...mais});
const novaCena=(mapa,mais)=>({id:novoId("c"),nome:"",mapa,dur:20000,respiro:2500,marcas:{},camera:{x:0,y:0},eventos:[],...mais});
const novoEvento=(tipo,t,a,p)=>({id:novoId("e"),t:Math.max(0,Math.round(t)),a:a||null,tipo,p:{...copia(TIPOS[tipo].ini),...p}});
const novoProjeto=()=>({v:VERSAO_PROJETO,rev:REVISAO,id:novoId("f"),nome:"Meu filme",gravador:{modo:"ator",ator:""},elenco:[],cenas:[]});
const ator=(proj,id)=>proj.elenco.find((a)=>a.id===id)||null;
const citaAtor=(e,id)=>e.a===id||(e.p&&(e.p.alvo===id||e.p.npc===id));
function tiraAtor(proj,id){
proj.elenco=proj.elenco.filter((a)=>a.id!==id);
for(const c of proj.cenas){
delete c.marcas[id];
c.eventos=c.eventos.filter((e)=>e.a!==id);
for(const e of c.eventos){if(e.p.alvo===id)e.p.alvo="";if(e.p.npc===id)e.p.npc="";}
}
if(proj.gravador.ator===id)proj.gravador.ator=(proj.elenco.find((a)=>a.tipo==="pc")||{}).id||"";
}
function tiraDaCena(cena,id){
delete cena.marcas[id];
cena.eventos=cena.eventos.filter((e)=>!citaAtor(e,id));
}
function lerProjeto(txt){
let p;
try{p=typeof txt==="string"?JSON.parse(txt):txt;}catch{throw new Error("Este arquivo não é um projeto do Ragna Movies.");}
if(!p||typeof p!=="object"||!Array.isArray(p.elenco)||!Array.isArray(p.cenas))throw new Error("Este arquivo não é um projeto do Ragna Movies.");
if(p.v>VERSAO_PROJETO)throw new Error("Este projeto foi feito numa versão mais nova do Ragna Movies. Recarregue a página para atualizar.");
const n=(x,d,min=-1e12,max=1e12)=>(typeof x==="number"&&isFinite(x)?Math.max(min,Math.min(max,x)):d);
const s=(x,d="",tam=400)=>(typeof x==="string"?x.slice(0,tam):d);
const out=novoProjeto();
out.nome=s(p.nome,"Meu filme",80);
if(typeof p.id==="string"&&/^f[0-9a-z]{4,20}$/.test(p.id))out.id=p.id;
const ids=new Set();
for(const a of p.elenco){
if(!a||!["pc","mob","npc"].includes(a.tipo)||typeof a.id!=="string"||ids.has(a.id))continue;
ids.add(a.id);
const base=a.tipo==="pc"?novoPc(out):a.tipo==="mob"?novoMob({nome:"",id:1002}):novoNpc({nome:"",id:46});
const b={...base};
for(const k in base){
if(typeof base[k]==="number")b[k]=n(a[k],base[k]);
else if(typeof base[k]==="string")b[k]=s(a[k],base[k],80);
else if(typeof base[k]==="boolean")b[k]=a[k]===undefined?base[k]:!!a[k];
}
if(a.tipo==="pc"){b.auras=(Array.isArray(a.auras)?a.auras:[]).filter((x)=>Number.isInteger(x)).slice(0,MAX_AURAS);b.itens=a.itens&&typeof a.itens==="object"?copia(a.itens):{};}
out.elenco.push(b);
}
for(const c of p.cenas){
if(!c||typeof c.mapa!=="string")continue;
const d=novaCena(s(c.mapa,"prontera",12),{nome:s(c.nome,"",80),dur:n(c.dur,20000,1000,3600000),respiro:n(c.respiro,2500,500,20000)});
if(typeof c.id==="string")d.id=c.id;
for(const id in c.marcas||{}){
const m=c.marcas[id];
if(ids.has(id)&&m)d.marcas[id]={x:n(m.x,0,0,1023)|0,y:n(m.y,0,0,1023)|0,dir:n(m.dir,4,0,7)|0,sentado:!!m.sentado,fora:!!m.fora,...(m.deitado&&{deitado:true})};
}
if(c.camera)d.camera={x:n(c.camera.x,0,0,1023)|0,y:n(c.camera.y,0,0,1023)|0};
for(const e of Array.isArray(c.eventos)?c.eventos:[]){
if(!e||!TIPOS[e.tipo]||(e.a&&!ids.has(e.a)))continue;
d.eventos.push({id:typeof e.id==="string"?e.id:novoId("e"),t:Math.round(n(e.t,0,0,3600000)),a:e.a||null,tipo:e.tipo,p:{...copia(TIPOS[e.tipo].ini),...copia(e.p||{})}});
}
out.cenas.push(d);
}
const g=p.gravador||{};
out.gravador={modo:g.modo==="livre"?"livre":"ator",ator:ids.has(g.ator)?g.ator:(out.elenco.find((a)=>a.tipo==="pc")||{}).id||""};
if(!(p.rev>=2)&&out.gravador.modo==="ator")for(const c of out.cenas)if(c.marcas[out.gravador.ator])c.marcas[out.gravador.ator].fora=false;
return out;
}
class Historico{
constructor(max=200){this.max=max;this.zera(null);}
zera(p){this.feito=[];this.volta=[];this.agora=p?JSON.stringify(p):null;this.chave=null;this.quando=0;}
registra(p,chave=null){
const s=JSON.stringify(p);
if(s===this.agora)return false;
const t=Date.now();
if(!(chave&&chave===this.chave&&t - this.quando<1200)){
this.feito.push(this.agora);
if(this.feito.length>this.max)this.feito.shift();
}
this.agora=s;this.volta=[];this.chave=chave;this.quando=t;
return true;
}
_vai(de,para){
if(!de.length)return null;
para.push(this.agora);this.agora=de.pop();this.chave=null;
return JSON.parse(this.agora);
}
desfaz(){return this._vai(this.feito,this.volta);}
refaz(){return this._vai(this.volta,this.feito);}
}
return{VERSAO_PROJETO,novoId,nomeArquivo,nomeReplay,copia,PECAS,nomeLivre,novoPc,novoMob,novoNpc,novaCena,novoEvento,novoProjeto,ator,tiraAtor,tiraDaCena,lerProjeto,Historico};
})();
const m_rrf=(()=>{
const RRF_CABECA=0x68;
const RRF_TABELA=0x70;
const RRF_PRIMEIRO=0x174;
const RRF_VAGAS=26;
const RRF_ORDEM=[24,3,4,6,7,8,9,10,12,13,22,18,15,16,17,23,20,19,21,2];
const CP1252_ALTO="€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ";
const CP1252_DE=new Map();
for(let i=0;i<32;i++)CP1252_DE.set(CP1252_ALTO.charCodeAt(i),0x80 + i);
function paraCp1252(texto){
const s=String(texto==null?"":texto).normalize("NFC");
const out=[];
for(const ch of s){
const c=ch.codePointAt(0);
if(c<0x80||(c>=0xa0&&c<=0xff))out.push(c);
else if(CP1252_DE.has(c))out.push(CP1252_DE.get(c));
else out.push(63);
}
return Uint8Array.from(out);
}
function deCp1252(bytes){
let s="";
for(const b of bytes){
if(b===0)break;
s +=b>=0x80&&b<0xa0?CP1252_ALTO[b - 0x80]:String.fromCharCode(b);
}
return s;
}
function foraDoCp1252(texto){
const out=[];
for(const ch of String(texto||"").normalize("NFC")){
const c=ch.codePointAt(0);
if(!(c<0x80||(c>=0xa0&&c<=0xff)||CP1252_DE.has(c))&&!out.includes(ch))out.push(ch);
}
return out;
}
class Bytes{
constructor(tam=64){
this.b=new Uint8Array(tam);
this.v=new DataView(this.b.buffer);
this.n=0;
}
_cabe(k){
if(this.n + k<=this.b.length)return;
let t=this.b.length*2;
while(t<this.n + k)t*=2;
const nb=new Uint8Array(t);
nb.set(this.b.subarray(0,this.n));
this.b=nb;
this.v=new DataView(nb.buffer);
}
u8(x){this._cabe(1);this.b[this.n++]=x;return this;}
u16(x){this._cabe(2);this.v.setUint16(this.n,x,true);this.n +=2;return this;}
u32(x){this._cabe(4);this.v.setUint32(this.n,x>>>0,true);this.n +=4;return this;}
f32(x){this._cabe(4);this.v.setFloat32(this.n,x,true);this.n +=4;return this;}
raw(a){this._cabe(a.length);this.b.set(a,this.n);this.n +=a.length;return this;}
zeros(k){this._cabe(k);this.b.fill(0,this.n,this.n + k);this.n +=k;return this;}
fixo(texto,tam){
const t=texto instanceof Uint8Array?texto:paraCp1252(texto);
const k=Math.min(t.length,tam - 1);
this.raw(t.subarray(0,k));
return this.zeros(tam - k);
}
fim(){return this.b.slice(0,this.n);}
}
class Chave{
constructor([ano,mes,dia,hora,min,seg]){
this.k1=((ano&0xffff)|(mes<<16)|(dia<<24))>>5;
this.k2=((hora<<8)|(min<<16)|(seg<<24))>>3;
}
aplica(bytes,ini=0,fim=bytes.length){
const n=(fim - ini)>>2;
const k1=this.k1,k2=this.k2;
for(let i=0,p=ini;i<n;i++,p +=4){
const k=Math.imul((k1 + i + 1)|0,k2);
bytes[p]^=k&255;
bytes[p + 1]^=(k>>>8)&255;
bytes[p + 2]^=(k>>>16)&255;
bytes[p + 3]^=(k>>>24)&255;
}
return bytes;
}
}
function pedaco(out,id,dados){
out.u16(id&0xffff);
if(dados===undefined)return out.u32(0);
if(typeof dados==="number")return out.u32(4).u32(dados);
return out.u32(dados.length).raw(dados);
}
const q8=(baixo,alto=0)=>new Bytes(8).u32(baixo).u32(alto).fim();
function campos(out,de,ate,tamanhos,valores){
for(let id=de;id<=ate;id++){
const tam=tamanhos[id]===undefined?4:tamanhos[id];
const v=valores[id];
if(v instanceof Uint8Array)pedaco(out,id,tam===4||v.length===tam?v:new Bytes(tam + 1).fixo(v,tam).fim());
else if(tam===4)pedaco(out,id,v||0);
else if(tam===8)pedaco(out,id,typeof v==="number"?q8(v>>>0,Math.floor(v / 4294967296)>>>0):new Uint8Array(8));
else{const z=new Uint8Array(tam);if(tam===1)z[0]=v||0;pedaco(out,id,z);}
}
return out;
}
function itemVazio(){
const f=(tag,b)=>{o.u16(tag).u32(b.length).raw(b);};
const i4=new Uint8Array(4),o=new Bytes(240);
f(0x119,[]);f(0x11b,i4);f(0x11d,i4);f(0x11c,i4);f(0x11e,i4);f(0x11f,i4);f(0x120,i4);f(0x121,i4);
f(0x122,new Uint8Array(16));f(0x123,i4);f(0x124,[]);f(0x125,[0]);f(0x126,[0]);f(0x127,i4);
f(0x128,[0,0]);f(0x129,i4);f(0x12a,i4);f(0x12b,[0,0]);f(0x12c,i4);f(0x12d,new Uint8Array(25));f(0x11a,[]);
return o.fim();
}
const COMP_TAM={5102:32,5119:8,5120:8,5202:32,5303:32};
const COMP_VAL={5111:-1,5112:1,5114:999999,5116:999999,5117:100,5120:999999,5121:100,5122:100,
5212:999999,5213:-1,5214:1,5216:999999,5305:-1,5309:-1,5401:-1};
function bloco(tipo,s,fim){
const o=new Bytes(1024);
const abre=(id)=>pedaco(o,id);
switch(tipo){
case 24:{
abre(8000);
const um=new Set([8002,8003,8004,8011,8017,8019,8023]);
for(const id of[8002,8003,8004,8005,8009,8010,8011,8013,8014,8016,8017,8018,8019,8020,8023,8012]){
const v=id===8009||id===8010||id===8020?-1:0;
pedaco(o,id,um.has(id)?Uint8Array.of(v&255):v);
}
return abre(8001);
}
case 3:{
const v={
1010:s.aid,1011:s.gid,1013:1088570928,1014:s.classe,1015:0,1016:s.nivel,1018:1000000,
1019:s.nivelClasse||1,1024:100,1025:100,1026:100,1027:100,1028:100,1029:100,1030:12,1031:12,
1032:12,1033:12,1034:12,1035:12,1036:150,1052:s.passo||150,1060:s.cabelo,
1061:q8(s.arma||0,s.escudo||0),1062:s.escudo||0,1063:s.corRoupa||0,1064:s.corCabelo||0,
1065:s.baixo||0,1066:s.topo||0,1067:s.meio||0,1070:s.opcao||0,1071:s.capa||0,
1081:new Bytes(32).fixo(s.cla||"",24).fim(),1083:-1,1084:-1,1087:100,1098:1,
};
abre(1000);
campos(o,1010,1099,{1015:8,1018:8,1061:8,1081:24,1082:1,1085:1,1097:0,1098:1},v);
return abre(1001);
}
case 4:
abre(2000);
campos(o,2010,2037,{2024:48,2025:48,2026:48,2027:48,2028:48},
{2016:1,2029:s.hp||1,2030:s.hpMax||1,2031:s.sp||1,2032:s.spMax||1});
pedaco(o,2038,paraCp1252(s.servidor||""));
pedaco(o,2052,0);
return abre(2001);
case 6:abre(3500);pedaco(o,3502,51);pedaco(o,3510,0);return abre(3501);
case 7:
abre(4000);pedaco(o,4010,Uint8Array.of(0));pedaco(o,4011,0);pedaco(o,4012,0);
abre(4013);abre(4014);abre(4015);abre(4016);return abre(4001);
case 8:{
abre(4500);pedaco(o,4701,0);pedaco(o,4702,0);
for(let id=4510;id<=4522;id++)abre(id);
const um=itemVazio(),dez=new Bytes(um.length*10);
for(let i=0;i<10;i++)dez.raw(um);
for(let id=4601;id<=4606;id++)pedaco(o,id,dez.fim());
return abre(4501);
}
case 9:
abre(5000);
campos(o,5101,5134,COMP_TAM,COMP_VAL);campos(o,5201,5229,COMP_TAM,COMP_VAL);
campos(o,5301,5310,COMP_TAM,COMP_VAL);campos(o,5401,5405,{},COMP_VAL);
return abre(5001);
case 10:abre(5500);campos(o,5510,5514,{},{});abre(5515);campos(o,5516,5518,{},{});return abre(5501);
case 12:abre(6500);pedaco(o,6512,Uint8Array.of(0));return abre(6501);
case 13:abre(7000);pedaco(o,7100,new Uint8Array(252));pedaco(o,7101,new Uint8Array(14));return abre(7001);
case 22:abre(13000);pedaco(o,13003,0);pedaco(o,13004,0);pedaco(o,13005,0);return abre(13001);
case 18:
abre(19000);
for(const[efst,v]of s.efeitos||[])pedaco(o,19011,new Bytes(28).u32(efst).u32(999999).u32(v||0).u32(0).u32(0).u32(9999).u32(9999).fim());
return abre(19001);
case 15:
abre(10000);for(const b of s.presentes||[])pedaco(o,210,b);
return abre(10001);
case 16:abre(15000);for(const b of s.noChao||[])pedaco(o,207,b);return abre(15001);
case 17:abre(17000);for(const b of s.magias||[])pedaco(o,205,b);return abre(17001);
case 23:abre(14000);pedaco(o,14011,0);return abre(14001);
case 20:abre(25000);pedaco(o,25010,1);return abre(25001);
case 19:abre(20000);abre(20407);return abre(20001);
case 21:abre(26000);return abre(26001);
case 2:
abre(950);pedaco(o,961,12);pedaco(o,962,0);pedaco(o,963,s.sexo?1:0);
pedaco(o,964,new Bytes(64).fixo(s.nome||"",64).fim());pedaco(o,965,new Bytes(20).fixo(s.mapa||"",20).fim());
pedaco(o,966,s.tipoMapa||0);pedaco(o,967,s.x||0);pedaco(o,968,s.y||0);pedaco(o,969,s.dir0||0);
pedaco(o,970,fim.ms);pedaco(o,971,fim.registros);pedaco(o,972,fim.tamanho);
pedaco(o,973,new Uint8Array(30).fill(1));pedaco(o,960,Uint8Array.of(5,71,65,82));
return abre(951);
}
throw new Error("bloco " + tipo);
}
function montarRrf(data,sessao,registros){
const chave=new Chave(data);
const total=registros.reduce((a,r)=>a + 10 + r[1].length,0);
const corpos=RRF_ORDEM.map((t)=>[t,bloco(t,sessao,{ms:0,registros:0,tamanho:0}).fim()]);
const inicio=RRF_PRIMEIRO + corpos.reduce((a,c)=>a + c[1].length,0);
const tamanho=inicio + total;
const ultimo=registros.length?registros[registros.length - 1][0]:0;
corpos[corpos.length - 1][1]=bloco(2,sessao,{ms:ultimo,registros:registros.length,tamanho}).fim();
const out=new Uint8Array(tamanho),v=new DataView(out.buffer);
const topo="<< Ragnarok Replay File Version 0.05 >>\r\n \xa1\xd8 Do not modify file! " + "\0".repeat(30)+ "\r\n\0\0\0\x05GAR";
for(let i=0;i<topo.length;i++)out[i]=topo.charCodeAt(i);
v.setInt16(RRF_CABECA,data[0],true);
out[RRF_CABECA + 2]=data[1];out[RRF_CABECA + 3]=data[2];out[RRF_CABECA + 4]=0;
out[RRF_CABECA + 5]=data[3];out[RRF_CABECA + 6]=data[4];out[RRF_CABECA + 7]=data[5];
const vaga=(i,tipo,tam,pos)=>{
const p=RRF_TABELA + i*10;
v.setUint16(p,tipo,true);v.setInt32(p + 2,tam,true);v.setInt32(p + 6,pos,true);
};
let pos=RRF_PRIMEIRO;
for(const[tipo,corpo]of corpos){
vaga(tipo,tipo,corpo.length,pos);
out.set(chave.aplica(corpo),pos);
pos +=corpo.length;
}
vaga(1,1,0,pos);
vaga(RRF_VAGAS - 1,111,0,0);
for(const[t,dados]of registros){
v.setInt32(pos,0,true);v.setInt32(pos + 4,t,true);v.setUint16(pos + 8,dados.length,true);
out.set(dados,pos + 10);
chave.aplica(out,pos + 10,pos + 10 + dados.length);
pos +=10 + dados.length;
}
return out;
}
function abrirRrf(buffer){
const b=new Uint8Array(buffer),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
let topo="";
for(let i=0;i<31&&i<b.length;i++)topo +=String.fromCharCode(b[i]);
if(topo!=="<< Ragnarok Replay File Version")throw new Error("Este arquivo não é um replay do Ragnarok.");
const data=[v.getInt16(RRF_CABECA,true),b[RRF_CABECA + 2],b[RRF_CABECA + 3],b[RRF_CABECA + 5],b[RRF_CABECA + 6],b[RRF_CABECA + 7]];
const chave=new Chave(data);
const campos_={};
let fluxo=0;
for(let i=0;i<RRF_VAGAS;i++){
const p=RRF_TABELA + i*10;
const tipo=v.getUint16(p,true),tam=v.getInt32(p + 2,true),pos=v.getInt32(p + 6,true);
if(tipo===1)fluxo=pos;
if((tipo===2||tipo===3)&&tam>0&&pos + tam<=b.length){
const c=chave.aplica(b.slice(pos,pos + tam)),cv=new DataView(c.buffer);
for(let q=0;q + 6<=tam;){
const id=cv.getInt16(q,true),n=cv.getInt32(q + 2,true);
if(n<0||q + 6 + n>tam)break;
campos_[id]=c.subarray(q + 6,q + 6 + n);
q +=6 + n;
}
}
}
if(!fluxo)throw new Error("Este replay não tem a parte dos acontecimentos (arquivo cortado?).");
return{
data,
texto:(id)=>(campos_[id]?deCp1252(campos_[id]):""),
num:(id)=>(campos_[id]&&campos_[id].length>=4?new DataView(campos_[id].buffer,campos_[id].byteOffset,4).getInt32(0,true):0),
*registros(tipos){
let pos=fluxo;
const k0=Math.imul((chave.k1 + 1)|0,chave.k2)&0xffff;
while(pos + 10<=b.length){
const t=v.getInt32(pos + 4,true),n=v.getUint16(pos + 8,true),ini=pos + 10;
if(ini + n>b.length)return;
const id=n>=4?(b[ini]|(b[ini + 1]<<8))^k0:b[ini]|(b[ini + 1]<<8);
if(!tipos||tipos.has(id))yield[t,id,chave.aplica(b.slice(ini,ini + n))];
pos=ini + n;
}
},
};
}
return{paraCp1252,deCp1252,foraDoCp1252,Bytes,Chave,montarRrf,abrirRrf};
})();
const m_pacotes=(()=>{
const{Bytes,paraCp1252}=m_rrf;
const pos3=(x,y,dir)=>[(x>>2)&255,((x&3)<<6)|((y>>4)&63),((y&15)<<4)|(dir&15)];
const pos6=(x0,y0,x1,y1,sub=136)=>[(x0>>2)&255,((x0&3)<<6)|((y0>>4)&63),
((y0&15)<<4)|((x1>>6)&15),((x1&63)<<2)|((y1>>8)&3),y1&255,sub];
const novo=(id,tam=48)=>new Bytes(tam).u16(id);
function comTamanho(o){
const b=o.fim();
b[2]=b.length&255;b[3]=b.length>>8;
return b;
}
const comZero=(texto)=>{const t=paraCp1252(texto),z=new Uint8Array(t.length + 1);z.set(t);return z;};
const OBJ={pc:0,mob:5,npc:6,andante:12};
function unidade(modo,u){
const o=novo(modo==="parado"?0x09ff:modo==="surge"?0x09fe:0x09fd,128).u16(0);
const folga=u.obj===OBJ.pc?5:0;
o.u8(u.obj).u32(u.aid).u32(u.gid).u16(u.passo).u16(u.corpo||0).u16(u.saude||0).u32(u.opcao||0);
o.u16(u.classe).u16(u.cabelo||0).u32(u.arma||0).u32(u.escudo||0).u16(u.baixo||0);
if(modo==="andando")o.u32(u.inicio);
o.u16(u.topo||0).u16(u.meio||0).u16(u.corCabelo||0).u16(u.corRoupa||0).u16(u.cabeca||0).u16(u.capa||0);
o.u32(u.cla||0).u16(u.emblema||0).u16(u.honra||0).u32(u.virtude||0).u8(u.pk||0).u8(u.sexo||0);
if(modo==="andando")o.raw(pos6(u.x,u.y,u.x1,u.y1,u.sub===undefined?136:u.sub));
else o.raw(pos3(u.x,u.y,u.dir));
o.u8(u.larg===undefined?folga:u.larg).u8(u.alt===undefined?folga:u.alt);
if(modo==="parado")o.u8(u.postura||0);
o.u16(u.nivel===undefined?1:u.nivel).u16(u.fonte||0).u32(u.hpMax===undefined?-1:u.hpMax).u32(u.hp===undefined?-1:u.hp);
o.u8(u.chefe||0).u16(u.estilo||0).raw(paraCp1252(u.nome));
return comTamanho(o);
}
function presente(u){
const o=novo(0x0857,128).u16(0),folga=u.obj===OBJ.pc?5:0;
o.u8(u.obj).u32(u.aid).u16(u.passo).u16(u.corpo||0).u16(u.saude||0).u32(u.opcao||0).u16(u.classe).u16(u.cabelo||0).u32(u.arma||0).u32(u.escudo||0);
o.u16(u.baixo||0).u16(u.topo||0).u16(u.meio||0).u16(u.corCabelo||0).u16(u.corRoupa||0).u16(u.cabeca||0).u16(u.capa||0);
o.u32(u.cla||0).u16(u.emblema||0).u16(u.honra||0).u32(u.virtude||0).u8(u.pk||0).u8(u.sexo||0).raw(pos3(u.x,u.y,u.dir));
o.u8(u.larg===undefined?folga:u.larg).u8(u.alt===undefined?folga:u.alt).u8(u.postura||0).u16(u.nivel===undefined?1:u.nivel).u16(u.fonte||0).raw(paraCp1252(u.nome));
return comTamanho(o);
}
function presenteDe(b){
const nome=b.length - 1,v=new DataView(b.buffer,b.byteOffset,b.byteLength),parado=v.getUint16(0,true)===0x09ff,n=13 + 24 + 12 + 4 + 2 + 2 + 4 + 1 + 1 + 3 + 2;
const meio=b.subarray(13,n),postura=parado?b[n]:0,p=n +(parado?1:0),o=novo(0x0857,b.length);
o.u16(0).raw(b.subarray(4,9)).raw(meio).u8(postura).raw(b.subarray(p,p + 4)).raw(b.subarray(p + 4 + 11,nome + 1));
return comTamanho(o);
}
const portalDoMapa=(id,x,y)=>unidade("parado",{obj:OBJ.npc,aid:id,gid:0,passo:300,classe:45,larg:1,alt:1,nivel:0,nome:"portal",x,y,dir:0});
const some=(aid,tipo)=>novo(0x0080).u32(aid).u8(tipo).fim();
const ressuscita=(aid)=>novo(0x0148).u32(aid).u16(0).fim();
const nomes=(aid,nome,grupo,cla,cargo)=>
novo(0x0a30,112).u32(aid).fixo(nome,24).fixo(grupo||"",24).fixo(cla||"",24).fixo(cargo||"",24).u32(0).fim();
const relogio=(tique)=>novo(0x007f).u32(tique).fim();
const trocaMapa=(mapa,x,y)=>novo(0x0091).fixo(mapa + ".gat",16).u16(x).u16(y).fim();
const tipoMapa=(tipo)=>novo(0x099b).u16(tipo).u32(1536).fim();
const tipoMapa2=(tipo)=>novo(0x01d6).u16(tipo).fim();
const listaVazia=(id)=>novo(id).u16(4).fim();
const euAndo=(tique,x0,y0,x1,y1,sub)=>novo(0x0087).u32(tique).raw(pos6(x0,y0,x1,y1,sub)).fim();
const paraEm=(aid,x,y)=>novo(0x0088).u32(aid).u16(x).u16(y).fim();
const desliza=(aid,x,y)=>novo(0x08d2).u32(aid).u16(x).u16(y).fim();
const salta=(aid,x,y)=>novo(0x01ff).u32(aid).u16(x).u16(y).fim();
const vira=(aid,cabeca,dir)=>novo(0x009c).u32(aid).u16(cabeca).u8(dir).fim();
const velocidadeEu=(passo)=>novo(0x00b0).u16(0).u32(passo).fim();
const falaOutro=(aid,texto)=>comTamanho(novo(0x008d,96).u16(0).u32(aid).raw(comZero(texto)));
const falaEu=(texto)=>comTamanho(novo(0x008e,96).u16(0).raw(comZero(texto)));
const emote=(aid,n)=>novo(0x00c0).u32(aid).u8(n).fim();
function anuncio(texto,cor){
const c=parseInt(String(cor||"#ffffff").slice(1),16)||0;
return comTamanho(novo(0x01c3,96).u16(0).u32(c)
.u16(400).u16(12).u16(0).u16(0).raw(comZero(texto)));
}
const salaAbre=(dono,sala,titulo)=>
comTamanho(novo(0x00d7,96).u16(0).u32(dono).u32(sala).u16(20).u16(1).u8(1).raw(paraCp1252(titulo)));
const salaFecha=(sala)=>novo(0x00d8).u32(sala).fim();
const lojaAbre=(dono,titulo)=>novo(0x0131,96).u32(dono).fixo(titulo,80).fim();
const lojaFecha=(dono)=>novo(0x0132).u32(dono).fim();
const rotulo=(aid,texto)=>comTamanho(novo(0x08b3,96).u16(0).u32(aid).raw(comZero(texto)));
const celula=(x,y,tipo,mapa)=>novo(0x0192).u16(x).u16(y).u16(tipo).fixo(mapa + ".gat",16).fim();
const ganhaItem=(item,qtd)=>{const b=novo(0x0b41,80).u16(0x44).u16(qtd).u32(item).u8(1).zeros(22).u8(3).zeros(36).fim();return b;};
function golpe(dePc,o){
const p=novo(dePc?0x08c8:0x02e1).u32(o.de).u32(o.em).u32(o.tique).u32(o.sm).u32(o.dm).u32(o.dano);
if(dePc)p.u8(0);
return p.u16(o.vezes).u8(o.acao).u32(o.dano2||0).fim();
}
const senta=(aid,sim)=>novo(0x08c8).u32(aid).u32(0).zeros(17).u16(0).u8(sim?2:3).u32(0).fim();
const abaixaParaPegar=(aid,item)=>novo(0x008a).u32(aid).u32(item).zeros(12).u16(0).u16(0).u8(1).u16(0).fim();
const SEM_NUMERO=-30000;
const golpeSkill=(o)=>novo(0x01de).u16(o.skill).u32(o.de).u32(o.em).u32(o.tique).u32(o.sm).u32(o.dm)
.u32(o.dano).u16(o.nivel).u16(o.vezes).u8(o.acao).fim();
const usaSkill=(skill,nivel,em,de)=>novo(0x09cb).u16(skill).u32(nivel).u32(em).u32(de).u8(1).fim();
function conjura(dePc,o){
const p=novo(dePc?0x07fb:0x013e).u32(o.de).u32(o.em||0).u16(o.x||0).u16(o.y||0).u16(o.skill)
.u32(o.prop||0).u32(o.ms);
return dePc?p.u8(0).fim():p.fim();
}
const cortaConjuracao=(aid)=>novo(0x01b9).u32(aid).fim();
const skillNoChao=(skill,de,nivel,x,y,tique)=>
novo(0x0117).u16(skill).u32(de).u16(nivel).u16(x).u16(y).u32(tique).fim();
const unidadeNoChao=(o)=>novo(0x09ca).u16(23).u32(o.id).u32(o.de).u16(o.x).u16(o.y).u32(o.tipo)
.u8(o.raio).u8(o.visivel).u8(o.nivel).fim();
const tiraDoChao=(id)=>novo(0x0120).u32(id).fim();
const efeito=(aid,n)=>novo(0x01f3).u32(aid).u32(n).fim();
const efeitoNumero=(aid,n,valor)=>novo(0x0284).u32(aid).u32(n).u32(valor).fim();
const efeitoNivel=(aid,n)=>novo(0x019b).u32(aid).u32(n).fim();
const mvp=(aid)=>novo(0x010c).u32(aid).fim();
const efeitoChapeu=(aid,ligado,ids)=>{
const p=novo(0x0a3b,64).u16(0).u32(aid).u8(ligado?1:0);
for(const i of ids)p.u16(i);
return comTamanho(p);
};
const statusLiga=(efst,aid,total,v1=1,v2=0,v3=0)=>
novo(0x0983).u16(efst).u32(aid).u8(1).u32(total).u32(total).u32(v1).u32(v2).u32(v3).fim();
const statusDesliga=(efst,aid)=>novo(0x0196).u16(efst).u32(aid).u8(0).fim();
const aparencia=(aid,peca,valor,valor2=0)=>novo(0x01d7).u32(aid).u8(peca).u32(valor).u32(valor2).fim();
const estado=(aid,corpo,saude,opcao)=>novo(0x0229).u32(aid).u16(corpo).u16(saude).u32(opcao).u8(0).fim();
const viraMonstro=(aid,classe)=>novo(0x01b0).u32(aid).u8(0).u32(classe).fim();
const esferas=(aid,n)=>novo(0x01d0).u32(aid).u16(n).fim();
const iconeMissao=(aid,x,y,icone,cor)=>novo(0x0446).u32(aid).u16(x).u16(y).u16(icone).u16(cor).fim();
const barraHp=(aid,vinte)=>novo(0x0a36).u32(aid).u8(vinte).fim();
const barraPc=(aid,hp,max)=>novo(0x080e).u32(aid).u32(hp).u32(max).fim();
const hpEu=(hp)=>novo(0x00b0).u16(5).u32(hp).fim();
const usaItem=(aid,item,resta)=>novo(0x01c8).u16(2).u32(item).u32(aid).u16(resta).u8(1).fim();
const barraEu=(seg,cor=0xffff00)=>novo(0x02f0).u32(cor).u32(seg).fim();
const barraOutro=(aid,seg,cor=0xffff00)=>novo(0x09d1).u32(aid).u32(cor).u32(seg).fim();
const itemCai=(id,item,x,y,qtd,feixe,tipo=3)=>novo(0x0add).u32(id).u32(item).u16(tipo).u8(1).u16(x).u16(y)
.u8(3).u8(3).u16(qtd).u8(feixe===undefined?0:1).u16(feixe===undefined?0xffff:feixe).fim();
const itemSome=(id)=>novo(0x00a1).u32(id).fim();
const npcDiz=(npc,texto)=>comTamanho(novo(0x00b4,128).u16(0).u32(npc).raw(comZero(texto)));
const npcProximo=(npc)=>novo(0x00b5).u32(npc).fim();
const npcFechar=(npc)=>novo(0x00b6).u32(npc).fim();
const npcMenu=(npc,opcoes)=>comTamanho(novo(0x00b7,128).u16(0).u32(npc).raw(comZero(opcoes.join(":"))));
const clique=(janela,evento,p1=0,p2=0,p3=0)=>
novo(0x08ae).u16(0x0384).u16(26).u32(janela).u32(evento).u32(p1).u32(p2).u32(p3).fim();
const cliqueProximo=()=>clique(16,219,0,0,22);
const cliqueFechar=()=>clique(16,202,0,0,89);
const cliqueMenu=(i)=>clique(17,185,i);
const ilustracao=(arquivo,lugar)=>novo(0x01b3,72).fixo(arquivo,64).u8(lugar).fim();
const som=(arquivo)=>novo(0x01d3).fixo(arquivo,24).u8(0).u32(0).u32(0).fim();
const marcaMinimapa=(id,x,y,cor,tirar)=>{
const c=parseInt(String(cor||"#ff0000").slice(1),16)||0;
return novo(0x0144).u32(1).u32(tirar?2:1).u32(x).u32(y).u8(id).u32(c).fim();
};
const musica=(nome)=>novo(0x07fe).fixo(nome,24).fim();
const tiraEfeito=(aid,n)=>novo(0x0b0d).u32(aid).u32(n).fim();
const camera=(distancia,giro,altura)=>novo(0x0a78).u8(0).f32(distancia).f32(giro).f32(altura).fim();
return{pos3,pos6,OBJ,unidade,presente,presenteDe,portalDoMapa,some,ressuscita,nomes,relogio,trocaMapa,tipoMapa,tipoMapa2,listaVazia,euAndo,paraEm,desliza,salta,vira,velocidadeEu,falaOutro,falaEu,emote,anuncio,salaAbre,salaFecha,lojaAbre,lojaFecha,rotulo,celula,ganhaItem,golpe,senta,abaixaParaPegar,SEM_NUMERO,golpeSkill,usaSkill,conjura,cortaConjuracao,skillNoChao,unidadeNoChao,tiraDoChao,efeito,efeitoNumero,efeitoNivel,mvp,efeitoChapeu,statusLiga,statusDesliga,aparencia,estado,viraMonstro,esferas,iconeMissao,barraHp,barraPc,hpEu,usaItem,barraEu,barraOutro,itemCai,itemSome,npcDiz,npcProximo,npcFechar,npcMenu,clique,cliqueProximo,cliqueFechar,cliqueMenu,ilustracao,som,marcaMinimapa,musica,tiraEfeito,camera};
})();
const m_mapa=(()=>{
const DX=[0,-1,-1,-1,0,1,1,1],DY=[1,1,0,-1,-1,-1,0,1];
function direcao(ax,ay,bx,by,padrao=4){
const dx=bx - ax,dy=by - ay;
if(!dx&&!dy)return padrao;
const ang=Math.atan2(-dx,dy);
return(Math.round(ang /(Math.PI / 4))+ 8)%8;
}
const distancia=(ax,ay,bx,by)=>Math.max(Math.abs(ax - bx),Math.abs(ay - by));
function mapaLivre(nome,w,h){
return{nome,w,h,livre:null,alt:null};
}
function lerGat(nome,buffer){
const v=new DataView(buffer);
if(v.getUint32(0,false)!==0x47524154)throw new Error("não é um .gat");
const w=v.getUint32(6,true),h=v.getUint32(10,true);
if(w<1||h<1||w>2048||h>2048||buffer.byteLength<14 + w*h*20)throw new Error(".gat cortado");
const livre=new Uint8Array(w*h),alt=new Float32Array(w*h*4);
for(let i=0,p=14;i<w*h;i++,p +=20){
for(let k=0;k<4;k++)alt[i*4 + k]=v.getFloat32(p + k*4,true);
const t=v.getUint32(p + 16,true)&0xff;
livre[i]=t===1||t===5?0:1;
}
return{nome,w,h,livre,alt};
}
const dentro=(m,x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h;
const anda=(m,x,y)=>dentro(m,x,y)&&(!m.livre||m.livre[y*m.w + x]===1);
function altura(m,fx,fy){
if(!m.alt)return 0;
const x=Math.max(0,Math.min(m.w - 1,Math.floor(fx))),y=Math.max(0,Math.min(m.h - 1,Math.floor(fy)));
const u=Math.max(0,Math.min(1,fx - x)),v=Math.max(0,Math.min(1,fy - y)),p=(y*m.w + x)*4,a=m.alt;
return(a[p]*(1 - u)+ a[p + 1]*u)*(1 - v)+(a[p + 2]*(1 - u)+ a[p + 3]*u)*v;
}
function celulaLivre(m,x,y,alcance=40){
x=Math.max(0,Math.min(m.w - 1,Math.round(x)));y=Math.max(0,Math.min(m.h - 1,Math.round(y)));
if(anda(m,x,y))return[x,y];
for(let r=1;r<=Math.max(alcance,1);r++){
let melhor=null,dm=1e9;
for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
if(Math.max(Math.abs(dx),Math.abs(dy))!==r||!anda(m,x + dx,y + dy))continue;
const d=dx*dx + dy*dy;
if(d<dm){dm=d;melhor=[x + dx,y + dy];}
}
if(melhor)return melhor;
}
return[x,y];
}
function lugarLivre(m,x,y,marcas){
const cheio=(a,b)=>marcas.some((k)=>Math.max(Math.abs(k.x - a),Math.abs(k.y - b))<2);
for(let r=0;r<12;r++)for(const[dx,dy]of[[0,0],[2,0],[-2,0],[4,0],[-4,0],[0,-2],[2,-2],[-2,-2],[0,2],[2,2],[-2,2]]){
const a=(x + dx*(1 + r / 2))|0,b=(y + dy*(1 + r / 2))|0;
if(anda(m,a,b)&&!cheio(a,b))return[a,b];
}
return celulaLivre(m,x,y,60);
}
function lugarInicial(m){
const cx=m.w>>1,cy=m.h>>1;
if(!m.livre)return[cx,cy];
let melhor=null,nota=-1e9;
for(let y=4;y<m.h - 4;y +=4)for(let x=4;x<m.w - 4;x +=4){
if(!m.livre[y*m.w + x])continue;
let q=0;
for(let dy=-4;dy<=4;dy +=2)for(let dx=-4;dx<=4;dx +=2)if(anda(m,x + dx,y + dy))q++;
const n=q*6 - Math.hypot(x - cx,y - cy);
if(n>nota){nota=n;melhor=[x,y];}
}
return melhor||celulaLivre(m,cx,cy,400);
}
const VIZ=[[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1]];
function caminho(m,x0,y0,x1,y1,limite=60000){
if(x0===x1&&y0===y1)return[];
if(!m.livre){
const out=[];
let x=x0,y=y0;
while(x!==x1||y!==y1){x +=Math.sign(x1 - x);y +=Math.sign(y1 - y);out.push([x,y]);}
return out;
}
if(!anda(m,x1,y1))return null;
const w=m.w,ini=y0*w + x0,alvo=y1*w + x1;
const g=new Map([[ini,0]]),pai=new Map(),fechado=new Set();
const hf=[],hi=[];
const est=(x,y)=>10*(Math.abs(x1 - x)+ Math.abs(y1 - y));
const poe=(f,i)=>{
let k=hf.length;hf.push(f);hi.push(i);
while(k>0){
const p=(k - 1)>>1;
if(hf[p]<=hf[k])break;
[hf[p],hf[k]]=[hf[k],hf[p]];[hi[p],hi[k]]=[hi[k],hi[p]];k=p;
}
};
const tira=()=>{
const r=hi[0],lf=hf.pop(),li=hi.pop();
if(hf.length){
let k=0;hf[0]=lf;hi[0]=li;
for(;;){
let c=2*k + 1;
if(c>=hf.length)break;
if(c + 1<hf.length&&hf[c + 1]<=hf[c])c++;
if(hf[k]<=hf[c])break;
[hf[c],hf[k]]=[hf[k],hf[c]];[hi[c],hi[k]]=[hi[k],hi[c]];k=c;
}
}
return r;
};
poe(est(x0,y0),ini);
while(hf.length){
const i=tira();
if(fechado.has(i))continue;
if(i===alvo){
const out=[];
for(let k=i;k!==ini;k=pai.get(k))out.push([k%w,(k / w)|0]);
return out.reverse();
}
fechado.add(i);
if(fechado.size>limite)return null;
const x=i%w,y=(i / w)|0,gi=g.get(i);
const n=anda(m,x,y + 1),s=anda(m,x,y - 1),l=anda(m,x + 1,y),o=anda(m,x - 1,y);
const ok=[s&&l,l,n&&l,n,n&&o,o,s&&o,s];
for(let k=0;k<8;k++){
if(!ok[k])continue;
const nx=x + VIZ[k][0],ny=y + VIZ[k][1];
if(!anda(m,nx,ny))continue;
const j=ny*w + nx;
if(fechado.has(j))continue;
const ng=gi +(VIZ[k][0]&&VIZ[k][1]?14:10);
if(g.has(j)&&g.get(j)<=ng)continue;
g.set(j,ng);pai.set(j,i);poe(ng + est(nx,ny),j);
}
}
return null;
}
const olharDoMapa=(m)=>(m&&m.olhar?{dist:m.olhar[0],giro:m.olhar[1],alt:m.olhar[2]}:{dist:300,giro:m&&m.dentro?45:0,alt:45});
const tempoPasso=(a,b,passo)=>(a[0]!==b[0]&&a[1]!==b[1]?Math.round(passo*1.4):passo);
return{DX,DY,direcao,distancia,mapaLivre,lerGat,dentro,anda,altura,celulaLivre,lugarLivre,lugarInicial,caminho,olharDoMapa,tempoPasso};
})();
const m_roteiro=(()=>{
const P=m_pacotes;
const{FOGOS,NOITE,OBJETOS,TAMANHOS,TELAS,TIPOS,CONDICOES}=m_eventos;
const{PECAS,ator:acha,novoEvento}=m_projeto;
const{MAX_AURAS}=m_vestir;
const{caminho,celulaLivre,direcao,distancia,mapaLivre,olharDoMapa,tempoPasso,anda}=m_mapa;
const GOLPES=new Set([0x01de,0x08c8,0x02e1]);
const CINEGRAFISTA={nome:"Roweentin Tarantino",sexo:1,classe:4079,nivel:200,nivelClasse:70};
const RELOGIO_BASE=100000000;
const EU_AID=1900001,EU_GID=900001;
const PERNA=14,EMENDA=11;
const linhaReta=(x,y,x1,y1)=>{const out=[];while((x!==x1||y!==y1)&&out.length<400){x +=Math.sign(x1 - x);y +=Math.sign(y1 - y);out.push([x,y]);}return out;};
const OPCAO_SUMIDO=0x40,ST_REDEA=613,ST_VIRA=665,SEM_FIM=9999;
const ST_MORTO=29,FINGIR=143;
const DURA_ANUNCIO=18000;
const CURAR=28,SAINDO=304,CHEGANDO=6;
const RAIO_EM_VOLTA=5;
const CURAS=new Set([28,729,753,2043,2051,5280,8001]);
const prende=(v,a,b)=>Math.max(a,Math.min(b,v));
const PECA_PACOTE={classe:0,cabelo:1,baixo:3,topo:4,meio:5,corCabelo:6,corRoupa:7,capa:12};
function moldeSkill(ctx,id){
const s=ctx.skills&&ctx.skills.id.get(id),g={acao:6,vezes:1,sm:120,dm:432};
if(!s)return{id,nome:"Habilidade " + id,alvo:"i",nivel:1,golpe:g,bate:true,conj:0,prop:0,chao:null,dur:0,area:null,junto:false};
return{...s,golpe:s.golpe||g,bate:s.alvo==="i"||!!s.golpe||!!s.area};
}
function camposSkill(s,p={}){
const natural=s.bate?"dano":CURAS.has(s.id)?"cura":"nada",faz=p.faz||natural,outro=s.alvo==="p"&&!!p.noOutro&&!!p.alvo;
return{natural,faz,dano:faz==="dano",cura:faz==="cura",repete:faz==="dano"||p.faz==="cura"||s.alvo==="i",chao:s.alvo==="c",
area:faz!=="nada"&&(s.alvo==="c"||(s.alvo==="p"&&!outro&&(s.bate||!!p.faz))||(s.alvo==="a"&&s.bate&&!p.faz))};
}
const tempoDeLer=(txt)=>1300 + 55*String(txt||"").length;
const trilhaNova=(a)=>({ator:a,mov:[],pos:[],dir:[],vis:[],vida:[],senta:[],deita:[],anim:[],look:[],opcao:[],mob:[],fala:[],
emote:[],fx:[],num:[],conj:[],usa:[],status:[],aura:[],placa:[],icone:[],esferas:[],barra:[],hp:[],tam:[]});
function simular(proj,cena,ctx,saida){
const mapa=ctx.mapa(cena.mapa)||mapaLivre(cena.mapa,400,400);
const out={mapa,trilhas:new Map(),chao:[],itens:[],cena:[],camera:[],angulo:[],clima:[],noite:[],tela:[],fogos:[],dur:new Map(),avisos:[]};
const manda=saida||(()=>{});
const eu=proj.gravador.modo==="ator"?proj.gravador.ator:null;
const avisa=(e,texto)=>out.avisos.push({cena:cena.id,ev:e?e.id:null,texto});
const E=new Map();
const FICA=1e9;
const duraFx=(n)=>{const f=ctx.base&&ctx.base.efeito.get(n),s=f?f.dura:1.6;return s===0?FICA:(s||1.6)*1000;};
const fogos=(t,e,aid)=>{
for(const n of FOGOS.junto)manda(t,P.efeito(aid,n));
out.fogos.push({t:t + FOGOS.estoura});out.cena.push({t:t + FOGOS.assobia,fim:t + FOGOS.estoura,tipo:"som",arquivo:FOGOS.som,calado:true});
if(t + FOGOS.estoura>=cena.dur)avisa(e,"Os fogos só estouram 7 segundos depois do comando, e a cena acaba antes.");
};
const tique=(t)=>RELOGIO_BASE +(ctx.t0||0)+ t;
const fila=[];
const depois=(t,fn)=>{
let a=0,b=fila.length;
while(a<b){const m=(a + b)>>1;if(fila[m].t<=t)a=m + 1;else b=m;}
fila.splice(a,0,{t,fn});
};
let nMob=30001,nNpc=5001,nPc=1;
for(const a of proj.elenco){
const ehEu=a.id===eu;
const aid=ehEu?EU_AID:a.tipo==="pc"?EU_AID + nPc++:a.tipo==="mob"?nMob++:nNpc++;
const m=cena.marcas[a.id];
if(!m)continue;
const tr=trilhaNova(a);
out.trilhas.set(a.id,tr);
const st={a,tr,aid,gid:ehEu?EU_GID:a.tipo==="pc"?EU_GID + aid - EU_AID:0,eu:ehEu,x:m.x,y:m.y,dir:m.dir,cab:0,
sentado:!!m.sentado&&!m.deitado&&a.tipo==="pc",deitado:!!m.deitado&&a.tipo==="pc",visivel:!m.fora,vivo:true,andando:null,token:0,passo:a.passo||150,
look:a.tipo==="pc"?Object.fromEntries(PECAS.map((k)=>[k,a[k]||0])):null,opcao:a.opcao||0,corpo:0,saude:0,
auras:new Set(a.auras||[]),status:new Map(),hp:a.hp||0,hpMax:a.hp||0,mob:0,tam:(cena.eventos.find((e)=>e.a===a.id&&e.tipo==="tamanho"&&!e.t&&TAMANHOS[e.p.v])||{p:{v:"normal"}}).p.v};
st.movel=a.tipo!=="npc"||cena.eventos.some((e)=>e.a===a.id&&(e.tipo==="andar"||e.tipo==="deslizar"));
E.set(a.id,st);
const T0=-1e9;
tr.pos.push({t:T0,x:st.x,y:st.y});
tr.dir.push({t:T0,dir:st.dir,cab:0});
tr.vis.push({t:T0,v:st.visivel});
tr.vida.push({t:T0,v:true});
tr.senta.push({t:T0,v:st.sentado});
tr.deita.push({t:T0,v:st.deitado});
tr.opcao.push({t:T0,v:st.opcao});
if(st.look)tr.look.push({t:T0,v:st.look});
tr.aura.push({t:T0,v:[...st.auras]});
tr.tam.push({t:T0,v:TAMANHOS[st.tam].k});
}
const pc=(st)=>st.a.tipo==="pc";
const poeEstado=(st,t)=>manda(t,P.estado(st.aid,st.corpo,st.saude,st.opcao|(st.eu&&!st.visivel?OPCAO_SUMIDO:0)));
const retrato=(st)=>{
const a=st.a,l=st.look;
const u={obj:pc(st)?P.OBJ.pc:a.tipo==="mob"?P.OBJ.mob:st.movel?P.OBJ.andante:P.OBJ.npc,aid:st.aid,gid:st.gid,
passo:st.passo,corpo:st.corpo,saude:st.saude,opcao:st.opcao,classe:l?l.classe:st.mob||a.classe,nivel:a.nivel||1,
chefe:a.chefe||0,nome:a.nome,x:st.x,y:st.y,dir:st.dir,cabeca:st.cab,postura:st.deitado?1:st.sentado?2:0};
if(l)Object.assign(u,{cabelo:l.cabelo,arma:l.arma,escudo:l.escudo,baixo:l.baixo,topo:l.topo,meio:l.meio,
corCabelo:l.corCabelo,corRoupa:l.corRoupa,capa:l.capa,sexo:l.sexo});
return u;
};
const mostra=(t,st,modo)=>{
if(!saida)return;
const a=st.a;
if(!st.eu)manda(t,P.unidade(modo,retrato(st)));
if(pc(st)&&(a.grupo||a.cla||a.cargo))manda(t,P.nomes(st.aid,a.nome,a.grupo,a.cla,a.cargo));
if(st.auras.size)manda(t,P.efeitoChapeu(st.aid,true,[...st.auras]));
for(const[id,v]of st.status)manda(t,P.statusLiga(id,st.aid,SEM_FIM,...v));
if(TAMANHOS[st.tam].fx)manda(t,P.efeito(st.aid,TAMANHOS[st.tam].fx));
};
const acertaEu=(t,st)=>{
if(!saida)return;
const l=st.look;
manda(t,P.paraEm(st.aid,st.x,st.y));
manda(t,P.velocidadeEu(st.passo));
poeEstado(st,t);
for(const k in PECA_PACOTE)manda(t,P.aparencia(st.aid,PECA_PACOTE[k],l[k]));
manda(t,P.aparencia(st.aid,2,l.arma,l.escudo));
manda(t,P.vira(st.aid,st.cab,st.dir));
if(st.sentado)manda(t,P.senta(st.aid,true));
if(st.deitado)manda(t,P.statusLiga(ST_MORTO,st.aid,SEM_FIM));
if(st.visivel)mostra(t,st);
};
const onde=(st,t)=>{
const w=st.andando;
if(!w)return[st.x,st.y];
let i=0;
while(i + 1<w.tt.length&&w.tt[i + 1]<=t)i++;
return w.cam[i];
};
const viraPara=(st,t,x,y)=>{
const[ax,ay]=onde(st,t);
st.dir=direcao(ax,ay,x,y,st.dir);st.cab=0;
st.tr.dir.push({t,dir:st.dir,cab:0});
};
const corta=(st,t)=>{
const w=st.andando;
let i=0;
while(i<w.tt.length - 1&&w.tt[i]<t)i++;
w.tt.length=w.cam.length=i + 1;
st.token++;st.andando=null;
[st.x,st.y]=w.cam[i];
if(i>0)st.dir=direcao(...w.cam[i - 1],...w.cam[i],st.dir);
else st.tr.mov.splice(st.tr.mov.indexOf(w),1);
return Math.max(t,w.tt[i]);
};
const para=(st,t)=>{
if(!st.andando)return t;
const ta=corta(st,t);
st.tr.dir.push({t:ta,dir:st.dir,cab:0});
manda(ta,P.paraEm(st.aid,st.x,st.y));
return ta;
};
const levanta=(st,t)=>{
if(st.deitado){st.deitado=false;st.tr.deita.push({t,v:false});manda(t,P.statusDesliga(ST_MORTO,st.aid));}
if(!st.sentado)return;
st.sentado=false;st.tr.senta.push({t,v:false});
manda(t,P.senta(st.aid,false));
};
const deita=(st,t,dur)=>{
if(st.deitado)levanta(st,t);
t=para(st,t);levanta(st,t);
const vez={t,v:true};
st.deitado=true;st.tr.deita.push(vez);
manda(t,P.statusLiga(ST_MORTO,st.aid,dur||SEM_FIM));
if(dur)depois(t + dur,()=>{if(st.deitado&&st.tr.deita[st.tr.deita.length - 1]===vez)levanta(st,t + dur);});
return t;
};
const vaiAndando=(st,t,x,y,passo,e)=>{
if(st.andando)t=corta(st,t);
levanta(st,t);
let alvo=[x,y];
const reto=e.p&&e.p.atravessa?linhaReta(st.x,st.y,x,y).filter(([a,b])=>a>=0&&b>=0&&a<mapa.w&&b<mapa.h):null;
if(!reto&&!anda(mapa,x,y)){alvo=celulaLivre(mapa,x,y,8);avisa(e,st.a.nome + ": a célula " + x + ", " + y + " não é caminhável; vai para a mais perto.");}
const c=reto||caminho(mapa,st.x,st.y,alvo[0],alvo[1]);
if(!c){avisa(e,st.a.nome + " não tem caminho até " + x + ", " + y + ".");return t;}
if(!c.length)return t;
const v=prende(passo||st.a.passo||150,20,1000);
if(v!==st.passo){st.passo=v;if(st.eu)manda(t,P.velocidadeEu(v));}
const cam=[[st.x,st.y],...c],tt=[t];
for(let i=1;i<cam.length;i++)tt.push(tt[i - 1]+ tempoPasso(cam[i - 1],cam[i],v));
const w={cam,tt},meu=++st.token,n=cam.length - 1,fim=tt[n];
st.andando=w;
st.tr.mov.push(w);
const paredes=reto?cam.filter(([a,b])=>!anda(mapa,a,b)):[];
for(const[a,b]of paredes)manda(t,P.celula(a,b,0,cena.mapa));
if(paredes.length)depois(fim + 50,()=>{for(const[a,b]of paredes)manda(fim + 50,P.celula(a,b,1,cena.mapa));});
const trecho=(i)=>{
if(st.token!==meu)return;
const j=Math.min(i + PERNA,n),[ax,ay]=cam[i],[bx,by]=cam[j];
if(saida){
if(st.eu)manda(tt[i],P.euAndo(tique(tt[i]),ax,ay,bx,by));
else manda(tt[i],P.unidade("andando",{...retrato(st),x:ax,y:ay,x1:bx,y1:by,inicio:tique(tt[i])}));
}
if(j<n)depois(tt[i + EMENDA],()=>trecho(i + EMENDA));
};
trecho(0);
const final=cam[n],antes=cam[n - 1];
depois(fim,()=>{
if(st.token!==meu)return;
st.andando=null;
[st.x,st.y]=final;
st.dir=direcao(...antes,...final,st.dir);st.cab=0;
st.tr.dir.push({t:fim,dir:st.dir,cab:0});
});
return fim;
};
const some=(st,t,modo)=>{
if(st.andando)corta(st,t);
st.visivel=false;
st.tr.vis.push({t,v:false,modo});
if(!st.eu){manda(t,P.some(st.aid,modo));return;}
if(modo===3)manda(t,P.efeito(st.aid,SAINDO));
if(st.auras.size)manda(t,P.efeitoChapeu(st.aid,false,[...st.auras]));
poeEstado(st,t);
};
const morre=(st,t)=>{
if(!st.vivo||!st.visivel)return;
t=para(st,t);if(st.deitado)levanta(st,t);
st.vivo=false;st.sentado=false;
st.tr.vida.push({t,v:false});
manda(t,P.some(st.aid,1));
if(pc(st))return;
const tf=t + 6000;
depois(tf,()=>{if(!st.vivo){st.visivel=false;st.tr.vis.push({t:tf,v:false,modo:1});}});
};
const leva=(st,t,dano,o)=>{
st.tr.num.push({t,v:dano,tipo:o.tipo,vezes:o.vezes||1,deMob:!!o.deMob});
if(o.tipo==="cura"||!dano)return;
if(st.deitado)levanta(st,t);
if(st.vivo&&!st.andando)st.tr.anim.push({t,tipo:"ferido",dur:prende(o.dm||288,150,800)});
if(st.a.tipo!=="mob"||!st.hpMax)return;
st.hp=Math.max(0,st.hp - dano);
const pct=(st.hp / st.hpMax)*100;
if(st.a.barra){st.tr.hp.push({t,v:pct});manda(t,P.barraHp(st.aid,Math.ceil(pct / 5)));}
if(st.hp<=0&&st.a.morre)depois(t + 150,()=>morre(st,t + 150));
};
const pronto=(st,e,oque,morto)=>{
if(!st.visivel){avisa(e,st.a.nome + " não está em cena quando deveria " + oque + ".");return false;}
if(!st.vivo&&!morto){avisa(e,st.a.nome + " está no chão quando deveria " + oque + ".");return false;}
return true;
};
let nItem=80001,nChao=90001,nSala=1;
const FAZ={
andar(st,t,e){if(pronto(st,e,"andar"))return vaiAndando(st,t,e.p.x,e.p.y,e.p.passo,e);},
virar(st,t,e){
t=para(st,t);
st.dir=e.p.dir;st.cab=e.p.cabeca;
st.tr.dir.push({t,dir:st.dir,cab:st.cab});
manda(t,P.vira(st.aid,st.cab,st.dir));
return t + 200;
},
sentar(st,t,e){
if(!pronto(st,e,"sentar"))return;
t=para(st,t);if(st.deitado)levanta(st,t);
if(st.sentado!==!!e.p.sim){
st.sentado=!!e.p.sim;
st.tr.senta.push({t,v:st.sentado});
manda(t,P.senta(st.aid,st.sentado));
}
return t + 300;
},
deitar(st,t,e){
if(!pronto(st,e,"deitar"))return;
if(!e.p.sim)levanta(st,t);else if(!st.deitado)t=deita(st,t);
return t + 600;
},
deslizar(st,t,e){
if(!st.visivel){avisa(e,st.a.nome + " não está em cena quando deveria se mover.");return;}
if(st.andando)t=corta(st,t);
const ax=st.x,ay=st.y,{x,y,modo}=e.p,n=distancia(ax,ay,x,y);
const dur=modo==="desliza"?prende(n*22,60,600):modo==="salta"?prende(n*45,200,900):0;
st.tr.pos.push({t,x,y,de:dur?[ax,ay]:null,dur,salto:modo==="salta"});
st.x=x;st.y=y;
if(!anda(mapa,ax,ay)){
Object.assign(st.tr.pos[st.tr.pos.length - 1],{de:null,dur:0,salto:false});
manda(t,P.salta(st.aid,x,y));return t + 100;
}
if(modo==="desliza")manda(t,P.desliza(st.aid,x,y));
else if(modo==="salta")manda(t,P.salta(st.aid,x,y));
manda(t + dur,P.paraEm(st.aid,x,y));
return t + Math.max(dur,100);
},
falar(st,t,e){
const txt=String(e.p.texto||"").trim();
if(!txt){avisa(e,"Uma fala de " + st.a.nome + " está vazia.");return;}
if(!st.visivel){avisa(e,st.a.nome + " fala sem estar em cena.");return;}
st.tr.fala.push({t,texto:txt,fim:t + 5000,semNome:!!e.p.semNome});
const linha=(e.p.semNome?"":st.a.nome + " : ")+ txt.replace(/\s*\n\s*/g," ");
manda(t,e.p.semNome?P.rotulo(st.aid,linha):st.eu?P.falaEu(linha):P.falaOutro(st.aid,linha));
return t + prende(tempoDeLer(txt),1500,7000);
},
emote(st,t,e){st.tr.emote.push({t,n:e.p.n});manda(t,P.emote(st.aid,e.p.n));return t + 2000;},
placa(st,t,e){
const txt=String(e.p.texto||"").trim()||"...",sala=nSala++,fim=t + Math.max(500,e.p.dur);
st.tr.placa.push({t,texto:txt,tipo:e.p.tipo,fim});
if(e.p.tipo==="loja"){manda(t,P.lojaAbre(st.aid,txt));depois(fim,()=>manda(fim,P.lojaFecha(st.aid)));}
else{manda(t,P.salaAbre(st.aid,sala,txt));depois(fim,()=>manda(fim,P.salaFecha(sala)));}
return fim;
},
icone(st,t,e){
const[x,y]=onde(st,t),fim=t + Math.max(300,e.p.dur);
st.tr.icone.push({t,n:e.p.n,fim});
manda(t,P.iconeMissao(st.aid,x,y,e.p.n,0));
depois(fim,()=>manda(fim,P.iconeMissao(st.aid,x,y,9999,0)));
return fim;
},
atacar(st,t,e){
if(!pronto(st,e,"atacar",true))return;
const alvo=E.get(e.p.alvo);
if(!alvo){avisa(e,st.a.nome + " ataca, mas o alvo não foi escolhido ou não está na cena.");return;}
t=para(st,t);levanta(st,t);
const rep=prende(e.p.rep|0,1,200),ritmo=Math.max(100,e.p.ritmo),sm=prende(Math.round(ritmo / 2),70,900);
const j=e.p.jeito,vezes=j==="duplo"?2:1,errou=j==="erro"||j==="sorte",meu=st.token,morto=!st.vivo;
const acao=j==="critico"?10:j==="duplo"?8:j==="sorte"?11:0,dano=errou?0:Math.max(0,e.p.dano|0);
const tipo=j==="critico"?"crit":j==="sorte"?"sorte":dano?"dano":"erro";
for(let r=0;r<rep;r++){
const tr=t + r*ritmo;
depois(tr,()=>{
if(st.vivo===morto||!st.visivel||st.token!==meu||!alvo.visivel||(!alvo.vivo&&r>0))return;
viraPara(st,tr,...onde(alvo,tr));
if(!morto)st.tr.anim.push({t:tr,tipo:"ataque",dur:Math.min(ritmo,Math.max(Math.round(sm*1.6),250))});
manda(tr,P.golpe(pc(st),{de:st.aid,em:alvo.aid,tique:tique(tr),sm,dm:288,dano,vezes,acao,dano2:0}));
depois(tr + sm,()=>leva(alvo,tr + sm,dano,{tipo,vezes,dm:288,deMob:!pc(st)}));
});
}
return t + rep*ritmo;
},
skill(st,t,e){
if(!pronto(st,e,"usar uma habilidade",true))return;
const p=e.p,s=moldeSkill(ctx,p.skill),nivel=p.nivel||s.nivel||1,c=camposSkill(s,E.has(p.alvo)?p:{...p,alvo:""});
if(!p.skill){avisa(e,st.a.nome + " usa uma habilidade que não foi escolhida.");return;}
const alvo=E.get(p.alvo);
if(s.alvo==="i"&&!alvo){avisa(e,st.a.nome + " usa " + s.nome + " sem alvo.");return;}
const chao=s.alvo==="c",em=chao?null:s.alvo==="p"?(p.noOutro&&alvo)||st:s.alvo==="a"?alvo||st:alvo,{x,y}=p;
if(p.skill===FINGIR&&em.deitado){levanta(em,t);manda(t,P.usaSkill(p.skill,nivel,em.aid,st.aid));st.tr.usa.push({t,nome:s.nome,skill:p.skill});return t + 600;}
t=para(st,t);levanta(st,t);
const conj=Math.max(0,p.conj|0),finge=p.skill===FINGIR&&pc(em),meu=st.token,morto=!st.vivo,tc=t + conj,raio=!s.chao?(chao?2:RAIO_EM_VOLTA)
:Math.max(s.chao.raio,...s.chao.cel.map((q)=>Math.max(Math.abs(q[0]),Math.abs(q[1]))));
if(chao)viraPara(st,t,x,y);else if(em!==st)viraPara(st,t,...onde(em,t));
if(conj||pc(st))manda(t,P.conjura(pc(st),{de:st.aid,em:em?em.aid:0,x:em?0:x,y:em?0:y,skill:p.skill,prop:s.prop,ms:conj}));
if(conj)st.tr.conj.push({t,ms:conj,nome:s.nome,x:chao?x:null,y:chao?y:null,raio,em:em?em.a.id:null});
const g=s.golpe,vezes=prende(p.vezes||g.vezes,1,99),gap=Math.max(50,p.gap|0),dano=Math.max(0,p.dano|0),rep=prende(p.rep|0,1,50);
const acao=vezes>1?8:g.acao===8?6:g.acao;
const valor=Math.max(0,p.valor|0),verde=CURAS.has(p.skill)?p.skill:CURAR;
const cura=(quem,tr)=>{manda(tr,P.usaSkill(verde,valor,quem.aid,st.aid));leva(quem,tr,valor,{tipo:"cura"});};
const bate=(quem,tr)=>{
const ti=tr + Math.min(g.sm,500);
if(c.dano||s.alvo==="i")manda(tr,P.golpeSkill({skill:p.skill,de:st.aid,em:quem.aid,tique:tique(tr),sm:g.sm,dm:c.dano?g.dm:0,dano:c.dano?dano:P.SEM_NUMERO,nivel,vezes,acao}));
if(c.dano)depois(ti,()=>leva(quem,ti,dano,{tipo:dano?"dano":"erro",vezes,dm:g.dm,deMob:!pc(st)}));
else if(c.cura)depois(ti,()=>cura(quem,ti));
};
const pega=(o)=>p.atinge==="eu"?o===st:p.atinge==="tudo"?true:p.atinge==="todos"?o!==st
:c.cura?o===st||(o.a.tipo!=="npc"&&pc(o)===pc(st)):o.a.tipo!=="npc"&&pc(o)!==pc(st);
const bateEmVolta=(cx,cy)=>{
if(p.atinge==="nenhum"||!c.area)return;
for(let r=0;r<rep;r++){
const tr=tc + r*gap;
depois(tr,()=>{
const meio=cx===null?onde(st,tr):[cx,cy];
for(const o of E.values())if(o.visivel&&o.vivo&&pega(o)&&(p.atinge==="eu"||distancia(...onde(o,tr),...meio)<=raio))bate(o,tr);
});
}
};
depois(tc,()=>{
if(st.token!==meu||st.vivo===morto||!st.visivel){if(conj)manda(tc,P.cortaConjuracao(st.aid));return;}
st.tr.usa.push({t:tc,nome:s.nome,skill:p.skill});
if(!finge&&!morto)st.tr.anim.push(s.alvo==="i"?{t:tc,tipo:conj?"magia":"ataque",dur:conj?900:450}:{t:tc,tipo:"conj",dur:1500});
if(s.alvo==="i"){
for(let r=0;r<rep;r++){
const tr=tc + r*gap;
depois(tr,()=>{
if(st.vivo===morto||!st.visivel||!alvo.visivel||(!alvo.vivo&&r>0))return;
if(r){viraPara(st,tr,...onde(alvo,tr));if(!morto)st.tr.anim.push({t:tr,tipo:"ataque",dur:450});}
if(s.junto)manda(tr,P.usaSkill(p.skill,nivel,alvo.aid,st.aid));
bate(alvo,tr);
});
}
}else if(chao){
const d=s.chao,fica=p.durChao||s.dur||(d?2000:0),ids=[];
manda(tc,P.skillNoChao(p.skill,st.aid,nivel,x,y,tique(tc)));
if(d)for(const[dx,dy]of d.cel){
if(x + dx<0||y + dy<0||x + dx>=mapa.w||y + dy>=mapa.h)continue;
ids.push(nChao);
manda(tc,P.unidadeNoChao({id:nChao++,de:st.aid,x:x + dx,y:y + dy,tipo:d.tipo,raio:d.raio,visivel:d.visivel,nivel}));
}
out.chao.push({t:tc,fim:tc + Math.max(fica,800),x,y,raio,cel:d&&d.cel.length>1?d.cel:null,nome:s.nome,deMob:!pc(st),skill:p.skill,portal:p.skill===PORTAL,ev:e.id});
if(ids.length)depois(tc + fica,()=>{for(const i of ids)manda(tc + fica,P.tiraDoChao(i));});
bateEmVolta(x,y);
}else if(c.natural==="cura"&&!p.faz)cura(em,tc);
else{
if(c.natural!=="cura")manda(tc,P.usaSkill(p.skill,nivel,em.aid,st.aid));
else if(c.faz==="nada")manda(tc,P.golpeSkill({skill:p.skill,de:st.aid,em:em.aid,tique:tique(tc),sm:g.sm,dm:0,dano:P.SEM_NUMERO,nivel,vezes:1,acao:6}));
if(finge)deita(em,tc);
if(c.area)bateEmVolta(null);
else if(c.faz!=="nada")for(let r=0;r<rep;r++)depois(tc + r*gap,()=>{if(st.vivo!==morto&&st.visivel&&em.visivel&&(em.vivo||!r))bate(em,tc + r*gap);});
}
});
return tc +(c.repete?(rep - 1)*gap:0)+ 600;
},
vida(st,t,e){
const v=e.p.pct;st.hp=(st.hpMax*v)/ 100;st.tr.hp.push({t,v});
manda(t,st.eu?P.hpEu(Math.round(v*10)):pc(st)?P.barraPc(st.aid,Math.round(v*100),10000):P.barraHp(st.aid,Math.ceil(v / 5)));
return t + 500;
},
morrer(st,t,e){if(!pronto(st,e,"cair"))return;morre(st,t);return t + 1500;},
reviver(st,t,e){
if(st.vivo&&st.deitado){levanta(st,t);return t + 600;}
if(st.vivo){avisa(e,st.a.nome + " não está no chão quando deveria reviver.");return;}
if(!pc(st))return FAZ.surgir(st,t,{p:{x:st.x,y:st.y,dir:st.dir,luz:true}});
st.vivo=true;st.hp=st.hpMax;st.tr.vida.push({t,v:true});
manda(t,P.ressuscita(st.aid));
return t + 800;
},
condicao(st,t,e){
const c=CONDICOES[e.p.cond]||CONDICOES.congelado,nome=e.p.cond;
if(c.so==="mob"&&pc(st)){avisa(e,"“" + c.nome + "” só funciona em monstro: para um personagem, use Sair de cena ou Escondido.");return;}
if(c.corpo)t=para(st,t);
const fim=t + Math.max(200,e.p.dur);
const poe=(tt,on)=>{
if(c.corpo)st.corpo=on?c.corpo:0;
if(c.saude)st.saude=on?st.saude|c.saude:st.saude&~c.saude;
if(c.opcao)st.opcao=on?st.opcao|c.opcao:st.opcao&~c.opcao;
if(c.fx){manda(tt,on?P.efeito(st.aid,c.fx):P.tiraEfeito(st.aid,c.fx));return;}
if(c.efst){manda(tt,on?P.statusLiga(c.efst,st.aid,e.p.dur):P.statusDesliga(c.efst,st.aid));return;}
poeEstado(st,tt);
st.tr.opcao.push({t:tt,v:st.opcao});
};
st.tr.status.push({t,fim,cond:nome,nome:c.nome});
poe(t,true);
depois(fim,()=>poe(fim,false));
return fim;
},
item(st,t,e){
if(!pronto(st,e,"usar um item",true))return;
manda(t,P.usaItem(st.aid,e.p.item,99));
st.tr.usa.push({t,item:e.p.item});
if(e.p.efeito){manda(t,P.efeito(st.aid,e.p.efeito));const d=duraFx(e.p.efeito);st.tr.fx.push({t,n:e.p.efeito,fim:d===FICA?FICA:t + d});}
return t + 600;
},
pegar(st,t,e){
if(!pronto(st,e,"pegar o item"))return;
t=para(st,t);if(st.deitado)levanta(st,t);
let i=null,d=1e9;
for(const q of out.itens)if(q.t<=t&&q.fim>t){const n=distancia(st.x,st.y,q.x,q.y);if(n<d){d=n;i=q;}}
if(!i){avisa(e,st.a.nome + " tenta pegar um item, mas não há nenhum no chão.");return;}
if(d)viraPara(st,t,i.x,i.y);
if(pc(st)){st.tr.anim.push({t,tipo:"pega",dur:500});manda(t,P.abaixaParaPegar(st.aid,i.id));}
i.fim=t + 150;
manda(t + 150,P.itemSome(i.id));
return t + 500;
},
visual(st,t,e){
const novo={...st.look},l=st.look;
for(const k of PECAS)if(typeof e.p.look[k]==="number"&&k!=="sexo")novo[k]=e.p.look[k];
for(const k in PECA_PACOTE)if(novo[k]!==l[k])manda(t,P.aparencia(st.aid,PECA_PACOTE[k],novo[k]));
if(novo.arma!==l.arma||novo.escudo!==l.escudo)manda(t,P.aparencia(st.aid,2,novo.arma,novo.escudo));
st.look=novo;st.tr.look.push({t,v:novo});
if(Array.isArray(e.p.look.auras)){
const quer=new Set(e.p.look.auras.filter(Number.isInteger).slice(0,MAX_AURAS)),sai=[...st.auras].filter((n)=>!quer.has(n)),entra=[...quer].filter((n)=>!st.auras.has(n));
if(sai.length)manda(t,P.efeitoChapeu(st.aid,false,sai));
if(entra.length)manda(t,P.efeitoChapeu(st.aid,true,entra));
st.auras=quer;st.tr.aura.push({t,v:[...quer]});
}
return t + 300;
},
montaria(st,t,e){
if(e.p.tipo==="redea"){
if(e.p.sim){st.status.set(ST_REDEA,[1,25,0]);manda(t,P.statusLiga(ST_REDEA,st.aid,SEM_FIM,1,25,0));}
else{st.status.delete(ST_REDEA);manda(t,P.statusDesliga(ST_REDEA,st.aid));}
const ant=st.tr.status.filter((q)=>q.cond==="redea").pop();
if(ant&&ant.fim>t)ant.fim=t;
if(e.p.sim)st.tr.status.push({t,fim:1e9,cond:"redea",nome:"Montaria"});
return t + 300;
}
const k=ctx.base&&ctx.base.classe.get(st.look.classe),bit=k?k.opcao:0;
if(!bit){avisa(e,"A classe de " + st.a.nome + " não tem montaria própria (robô, dragão, lobo ou voo).");return;}
st.opcao=e.p.sim?st.opcao|bit:st.opcao&~bit;
st.tr.opcao.push({t,v:st.opcao});
poeEstado(st,t);
return t + 300;
},
transformar(st,t,e){
const fim=e.p.dur?t + e.p.dur:1e9,meu=(st.vira=(st.vira||0)+ 1);
for(const q of st.tr.mob)if(q.fim>t)q.fim=t;
st.tr.mob.push({t,v:e.p.mob,fim});
if(pc(st)){st.status.set(ST_VIRA,[e.p.mob,0,0]);manda(t,P.statusLiga(ST_VIRA,st.aid,SEM_FIM,e.p.mob,0,0));}
else{st.mob=e.p.mob;manda(t,P.viraMonstro(st.aid,e.p.mob));}
if(fim<1e9)depois(fim,()=>{
if(st.vira!==meu)return;
if(pc(st)){st.status.delete(ST_VIRA);manda(fim,P.statusDesliga(ST_VIRA,st.aid));}
else{st.mob=0;manda(fim,P.viraMonstro(st.aid,st.a.classe));}
});
return e.p.dur?fim:t + 500;
},
tamanho(st,t,e){
const v=TAMANHOS[e.p.v]?e.p.v:"normal",antes=TAMANHOS[st.tam].fx;
if(v===st.tam)return t + 300;
st.tam=v;
if(st.visivel&&antes)manda(t,P.tiraEfeito(st.aid,antes));
if(st.visivel&&TAMANHOS[v].fx)manda(t,P.efeito(st.aid,TAMANHOS[v].fx));
st.tr.tam.push({t,v:TAMANHOS[v].k});
return t + 300;
},
aura(st,t,e){
if(e.p.sim)st.auras.add(e.p.n);else st.auras.delete(e.p.n);
st.tr.aura.push({t,v:[...st.auras]});
manda(t,P.efeitoChapeu(st.aid,!!e.p.sim,[e.p.n]));
return t + 300;
},
efeito(st,t,e){
const dura=duraFx(e.p.n);
if(e.p.n!==FOGOS.n){st.tr.fx.push({t,n:e.p.n,fim:dura===FICA?FICA:t + dura});manda(t,P.efeito(st.aid,e.p.n));return t +(dura===FICA?1200:dura);}
st.tr.fx.push({t,n:e.p.n,fim:t + 1600});
fogos(t,e,st.aid);return t + FOGOS.estoura + FOGOS.dura;
},
tiraEfeito(st,t,e){
const q=st.tr.fx.filter((q)=>q.n===e.p.n&&q.t<=t&&q.fim>t);
if(!q.length)avisa(e,st.a.nome + " não está com este efeito neste momento.");
for(const k of q)k.fim=t;
manda(t,P.tiraEfeito(st.aid,e.p.n));return t + 600;
},
nivel(st,t,e){st.tr.fx.push({t,nome:TIPOS.nivel.campos[0].de[e.p.n]});manda(t,P.efeitoNivel(st.aid,e.p.n));return t + 1500;},
mvp(st,t){st.tr.fx.push({t,nome:"MVP!"});manda(t,P.mvp(st.aid));return t + 2500;},
status(st,t,e){
if(e.p.efst===ST_MORTO&&pc(st)){if(!pronto(st,e,"deitar"))return;t=deita(st,t,e.p.dur);return t +(e.p.dur||600);}
const s=ctx.status&&ctx.status.id.get(e.p.efst),v=s?s.v:[1,0,0],fim=e.p.dur?t + e.p.dur:1e9,id=e.p.efst;
for(const q of st.tr.status)if(q.id===id&&q.fim>t)q.fim=t;
const vez={t,fim,id,nome:s?s.nome:"Status " + id};
st.status.set(id,v);
st.tr.status.push(vez);if(st.eu&&id===NOITE.status)out.noite.push(vez);
manda(t,P.statusLiga(id,st.aid,e.p.dur||SEM_FIM,...v));
if(fim<1e9)depois(fim,()=>{if(vez.fim===fim){st.status.delete(id);manda(fim,P.statusDesliga(id,st.aid));}});
return e.p.dur?fim:t + 500;
},
esferas(st,t,e){st.tr.esferas.push({t,v:e.p.n});manda(t,P.esferas(st.aid,e.p.n));return t + 400;},
barra(st,t,e){
const seg=Math.max(1,Math.round(e.p.dur / 1000));
st.tr.barra.push({t,fim:t + seg*1000});
manda(t,st.eu?P.barraEu(seg):P.barraOutro(st.aid,seg));
return t + seg*1000;
},
surgir(st,t,e){
const caido=!st.vivo;
if(st.eu){para(st,t);levanta(st,t);}else if(st.visivel)some(st,t,0);
Object.assign(st,{x:e.p.x,y:e.p.y,dir:e.p.dir,cab:0,visivel:true,vivo:true,sentado:false,deitado:false,hp:st.hpMax});
st.tr.pos.push({t,x:st.x,y:st.y});st.tr.dir.push({t,dir:st.dir,cab:0});
st.tr.vis.push({t,v:true,luz:!!e.p.luz});st.tr.vida.push({t,v:true});st.tr.senta.push({t,v:false});st.tr.deita.push({t,v:false});
if(st.eu){
if(caido)manda(t,P.ressuscita(st.aid));
manda(t,P.paraEm(st.aid,st.x,st.y));manda(t,P.vira(st.aid,0,st.dir));poeEstado(st,t);
if(TAMANHOS[st.tam].fx)manda(t,P.tiraEfeito(st.aid,TAMANHOS[st.tam].fx));
if(e.p.luz)manda(t,P.efeito(st.aid,CHEGANDO));
}
mostra(t,st,e.p.luz?"surge":"parado");
return t + 600;
},
sumir(st,t,e){
if(!st.visivel){avisa(e,st.a.nome + " já tinha saído de cena.");return;}
some(st,t,e.p.modo);
return t + 500;
},
};
const t00=-(ctx.chega||300);
const CENA={
anuncio(t,e){
const txt=String(e.p.texto||"").trim();
if(!txt){avisa(e,"Um anúncio está vazio.");return;}
const juntos=out.cena.filter((q)=>q.tipo==="anuncio"&&q.fim>t);
if(juntos.length>2)juntos[0].fim=t;
out.cena.push({t,fim:t + DURA_ANUNCIO,tipo:"anuncio",texto:txt,cor:e.p.tom});
manda(t,P.anuncio(txt.replace(/\s*\n\s*/g," "),e.p.tom));
return t + 5000;
},
dialogo(t,e){
const st=E.get(e.p.npc),id=st?st.aid:5000,pag=(e.p.paginas||[]).map((s)=>String(s||"").trim()).filter(Boolean);
if(!pag.length){avisa(e,"Uma conversa com NPC está sem texto.");return;}
const nome=String(e.p.nome||"").trim()||(st?st.a.nome:""),ops=String(e.p.opcoes||"").split("\n").map((s)=>s.trim().replace(/:/g,",")).filter(Boolean).slice(0,20),escolhe=prende((e.p.escolhe|0)- 1,0,Math.max(0,ops.length - 1));
let q=t;
pag.forEach((txt,i)=>{
const ult=i===pag.length - 1,ms=(e.p.espera||prende(tempoDeLer(txt),1500,12000))+(ult&&ops.length?900:0);
out.cena.push({t:q,fim:q + ms,tipo:"dialogo",nome,texto:txt,ultima:ult,opcoes:ult?ops:[],escolhe});
if(nome)manda(q,P.npcDiz(id,"[" + nome + "]"));
for(const linha of txt.split("\n"))manda(q,P.npcDiz(id,linha||" "));
if(ult&&ops.length){manda(q,P.npcMenu(id,ops));manda(q + ms - 400,P.cliqueMenu(escolhe));manda(q + ms - 300,P.npcFechar(id));manda(q + ms,P.cliqueFechar());q +=ms;return;}
manda(q,ult?P.npcFechar(id):P.npcProximo(id));
manda(q + ms,ult?P.cliqueFechar():P.cliqueProximo());
q +=ms +(ult?0:60);
});
return q;
},
ilustracao(t,e){
const fim=t + Math.max(300,e.p.dur);
out.cena.push({t,fim,tipo:"ilustracao",arquivo:e.p.arquivo,lugar:e.p.lugar});
manda(t,P.ilustracao(e.p.arquivo,e.p.lugar));
depois(fim,()=>manda(fim,P.ilustracao(e.p.arquivo,255)));
return fim;
},
portal(t,e){
const id=nNpc++,fim=e.p.dur?t + e.p.dur:1e9;
if(!anda(mapa,e.p.x,e.p.y))avisa(e,"O portal está numa célula onde não se anda.");
out.chao.push({t,fim,x:e.p.x,y:e.p.y,raio:0,cel:null,nome:"Portal",deMob:false,skill:0,portal:true,ev:e.id});
manda(t,P.portalDoMapa(id,e.p.x,e.p.y));
if(e.p.dur)depois(fim,()=>manda(fim,P.some(id,0)));
return e.p.dur?fim:t + 800;
},
som(t,e){out.cena.push({t,fim:t + 1200,tipo:"som",arquivo:e.p.arquivo});manda(t,P.som(e.p.arquivo));return t + 1200;},
musica(t,e){out.cena.push({t,fim:t + 2500,tipo:"musica",nome:e.p.nome});manda(t,P.musica(e.p.nome));return t + 2000;},
clima(t,e){
const abre=e.p.n===NOITE.n&&!t;
if(abre)t=t00;
const q=out.clima.find((q)=>q.n===e.p.n&&q.fim>t)||{t:abre?Math.min(t,-NOITE.muda):t,fim:FICA,n:e.p.n};
if(!out.clima.includes(q))out.clima.push(q);
if(e.p.n===NOITE.n){if(!out.noite.includes(q))out.noite.push(q);manda(t,P.statusLiga(NOITE.status,EU_AID,SEM_FIM,1,0,0));return Math.max(0,t)+ 1000;}
if(e.p.n!==FOGOS.n){manda(t,P.efeito(EU_AID,e.p.n));return t + 1000;}
const solta=(h)=>{if(h>=q.fim)return;fogos(h,e,EU_AID);if(h + FOGOS.cada + FOGOS.estoura<cena.dur)depois(h + FOGOS.cada,()=>solta(h + FOGOS.cada));};
solta(t);
return t + 1000;
},
tiraClima(t,e){
const q=out.clima.find((q)=>q.n===e.p.n&&q.fim>t);
if(q)q.fim=t;else avisa(e,"Este clima não está no ar neste momento.");
manda(t,e.p.n===NOITE.n?P.statusDesliga(NOITE.status,EU_AID):P.tiraEfeito(EU_AID,e.p.n));return t + 600;
},
objeto(t,e){
const o=OBJETOS[e.p.n],id=nChao++,fim=e.p.dur?t + e.p.dur:1e9;
if(!o){avisa(e,"Este objeto não existe na lista.");return;}
out.chao.push({t,fim,x:e.p.x,y:e.p.y,raio:o[1],cel:null,nome:o[0],deMob:false,skill:0,objeto:true,ev:e.id});
manda(t,P.unidadeNoChao({id,de:EU_AID,x:e.p.x,y:e.p.y,tipo:e.p.n,raio:1,visivel:1,nivel:5}));
if(e.p.dur)depois(fim,()=>manda(fim,P.tiraDoChao(id)));
return e.p.dur?fim:t + 800;
},
tela(t,e){
const q=TELAS[e.p.v]||TELAS.apaga,fim=Math.min(cena.dur,e.p.dur?t + e.p.dur:cena.dur),st=E.get(eu);
const poe=(tt,on)=>{
if(q.fx)manda(tt,on?P.efeito(EU_AID,q.fx):P.tiraEfeito(EU_AID,q.fx));
else if(q.efst)manda(tt,on?P.statusLiga(q.efst,EU_AID,SEM_FIM):P.statusDesliga(q.efst,EU_AID));
else if(st){st.saude=on?st.saude|q.saude:st.saude&~q.saude;poeEstado(st,tt);}
else manda(tt,P.estado(EU_AID,0,on?q.saude:0,OPCAO_SUMIDO));
};
out.tela.push({t,fim,v:TELAS[e.p.v]?e.p.v:"apaga"});poe(t,true);depois(fim,()=>poe(fim,false));
return e.p.dur?fim:t + 800;
},
ganhou(t,e){out.cena.push({t,fim:t + 5000,tipo:"ganhou",item:e.p.item,qtd:e.p.qtd});manda(t,P.ganhaItem(e.p.item,e.p.qtd));return t + 1500;},
itemCai(t,e){
const id=nItem++,fim=e.p.dur?t + e.p.dur:1e9,i={t,fim,x:e.p.x,y:e.p.y,item:e.p.item,qtd:e.p.qtd,id};
out.itens.push(i);
manda(t,P.itemCai(id,e.p.item,e.p.x,e.p.y,e.p.qtd));
if(e.p.dur)depois(fim,()=>{if(i.fim===fim)manda(fim,P.itemSome(id));});
return e.p.dur?fim:t + 800;
},
};
const livre=proj.gravador.modo==="livre";
const cam={x:cena.camera.x,y:cena.camera.y,alvo:null,w:null,passo:150,token:0};
if(livre){
if(!anda(mapa,cam.x,cam.y))[cam.x,cam.y]=celulaLivre(mapa,cam.x,cam.y,400);
out.camera.push({t:-1e9,x:cam.x,y:cam.y});
}
const camOnde=(t)=>{
if(cam.alvo)return onde(cam.alvo,t);
const w=cam.w;
if(!w)return[cam.x,cam.y];
let i=0;
while(i + 1<w.tt.length&&w.tt[i + 1]<=t)i++;
return w.cam[i];
};
const camCorta=(t,x,y)=>{cam.token++;cam.w=null;cam.x=x;cam.y=y;out.camera.push({t,x,y});manda(t,P.paraEm(EU_AID,x,y));};
const CAMERA={
camSeguir(t,e){
const st=E.get(e.p.alvo);
if(!livre){avisa(e,"Seguir alguém só funciona com a câmera livre.");return;}
if(!st){avisa(e,"A câmera segue alguém que não está na cena.");return;}
cam.alvo=st;cam.token++;cam.w=null;
out.camera.push({t,segue:st.a.id});
return t + 1000;
},
camIr(t,e){
if(!livre){avisa(e,"Passear com a câmera só funciona com a câmera livre.");return;}
const pos=camOnde(t);
cam.alvo=null;
if(e.p.modo==="corta"){camCorta(t,e.p.x,e.p.y);return t + 300;}
camCorta(t,...pos);
const destino=anda(mapa,e.p.x,e.p.y)?[e.p.x,e.p.y]:celulaLivre(mapa,e.p.x,e.p.y),c=caminho(mapa,...pos,...destino);
if(!c){avisa(e,"Não há caminho a pé até " + e.p.x + ", " + e.p.y + ": a câmera corta direto.");camCorta(t,e.p.x,e.p.y);return t + 300;}
if(!c.length)return t + 300;
const todo=[pos,...c],n=c.length;
let custo=0;
for(let i=1;i<=n;i++)custo +=todo[i][0]!==todo[i - 1][0]&&todo[i][1]!==todo[i - 1][1]?1.4:1;
const v=prende(Math.round(Math.max(300,e.p.dur)/ custo),15,1000),tt=[t],meu=++cam.token;
for(let i=1;i<=n;i++)tt.push(tt[i - 1]+ tempoPasso(todo[i - 1],todo[i],v));
if(v!==cam.passo){cam.passo=v;manda(t,P.velocidadeEu(v));}
cam.w={cam:todo,tt};
out.camera.push({t,cam:todo,tt});
const trecho=(i)=>{
if(cam.token!==meu)return;
const j=Math.min(i + PERNA,n);
manda(tt[i],P.euAndo(tique(tt[i]),...todo[i],...todo[j]));
if(j<n)depois(tt[i + EMENDA],()=>trecho(i + EMENDA));
};
trecho(0);
return tt[n];
},
camAngulo(t,e){out.angulo.push({t,dist:e.p.dist,giro:e.p.giro,alt:e.p.alt});manda(t,P.camera(e.p.dist,e.p.giro,-e.p.alt));return t + 500;},
};
if(livre&&saida){
manda(t00,P.paraEm(EU_AID,cam.x,cam.y));
manda(t00,P.estado(EU_AID,0,0,OPCAO_SUMIDO));
}
for(const st of E.values()){
if(st.eu)acertaEu(t00,st);else if(st.visivel)mostra(t00,st,"parado");
}
for(const e of cena.eventos.map((e,i)=>[e,i]).sort((a,b)=>a[0].t - b[0].t||a[1]- b[1]).map((x)=>x[0])){
const tp=TIPOS[e.tipo];
if(!tp)continue;
if(e.t>=cena.dur)avisa(e,"“" + tp.nome + "” está depois do fim da cena e não vai aparecer.");
depois(e.t,()=>{
let fim;
if(tp.quem==="ator"){
const st=E.get(e.a);
if(!st)avisa(e,"“" + tp.nome + "” é de alguém que não está nesta cena.");
else fim=FAZ[e.tipo](st,e.t,e);
}else fim=(tp.quem==="cena"?CENA:CAMERA)[e.tipo](e.t,e);
out.dur.set(e.id,[e.t,Math.max(e.t + 120,fim||e.t + 400)]);
});
}
const eu1=[...E.values()].find((st)=>st.eu);
if(ctx.segue)depois(cena.dur,()=>{if(out.noite.some((q)=>q.fim>cena.dur))manda(cena.dur,P.statusDesliga(NOITE.status,EU_AID));});
if(eu1&&ctx.segue)depois(cena.dur,()=>{
for(const id of eu1.status.keys())manda(cena.dur,P.statusDesliga(id,eu1.aid));
if(TAMANHOS[eu1.tam].fx)manda(cena.dur,P.tiraEfeito(eu1.aid,TAMANHOS[eu1.tam].fx));
if(eu1.deitado)manda(cena.dur,P.statusDesliga(ST_MORTO,eu1.aid));
if(eu1.auras.size)manda(cena.dur,P.efeitoChapeu(eu1.aid,false,[...eu1.auras]));
if(eu1.tr.esferas.length&&eu1.tr.esferas[eu1.tr.esferas.length - 1].v)manda(cena.dur,P.esferas(eu1.aid,0));
});
const limite=cena.dur + 60000;
for(let n=0;fila.length&&fila[0].t<=limite&&n<500000;n++)fila.shift().fn();
if(livre&&saida)seguirDepois(out,cena,manda,tique);
for(const tr of out.trilhas.values())for(const k in tr)if(k!=="mov"&&k!=="ator")tr[k].sort((a,b)=>a.t - b.t);
out.chao.sort((a,b)=>a.t - b.t);
return out;
}
function seguirDepois(out,cena,manda,tique){
const c=out.camera;
c.forEach((s,i)=>{
if(!s.segue)return;
const ate=i + 1<c.length?c[i + 1].t:cena.dur + 60000,tr=out.trilhas.get(s.segue),q=posicaoEm(tr,s.t);
let passo=0;
manda(s.t,P.paraEm(EU_AID,Math.round(q.x),Math.round(q.y)));
for(const w of tr.mov){
const n=w.tt.length - 1;
if(n<1||w.tt[n]<=s.t||w.tt[0]>=ate)continue;
let k=0;
while(k<n&&w.tt[k]<s.t)k++;
if(k>=n)continue;
const diag=w.cam[0][0]!==w.cam[1][0]&&w.cam[0][1]!==w.cam[1][1],v=Math.round((w.tt[1]- w.tt[0])/(diag?1.4:1));
if(v!==passo){passo=v;manda(w.tt[k],P.velocidadeEu(v));}
for(;w.tt[k]<ate;k +=EMENDA){
const j=Math.min(k + PERNA,n);
manda(w.tt[k],P.euAndo(tique(w.tt[k]),...w.cam[k],...w.cam[j]));
if(j===n)break;
}
}
for(const p of tr.pos)if(p.t>s.t&&p.t<ate)manda(p.t +(p.dur||0),P.paraEm(EU_AID,p.x,p.y));
});
}
function ultimoAte(lista,t){
let a=0,b=lista.length;
while(a<b){const m=(a + b)>>1;if(lista[m].t<=t)a=m + 1;else b=m;}
return a?lista[a - 1]:null;
}
function vigente(lista,t){
for(let i=lista.length - 1;i>=0;i--)if(lista[i].t<=t&&lista[i].fim>t)return lista[i];
return null;
}
function posicaoEm(tr,t){
let w=null;
for(let i=tr.mov.length - 1;i>=0;i--)if(tr.mov[i].tt[0]<=t){w=tr.mov[i];break;}
const p=ultimoAte(tr.pos,t),d=ultimoAte(tr.dir,t);
const r={x:p.x,y:p.y,dir:d.dir,cab:d.cab,anda:false,desde:0,passo:150,alto:0};
if(w&&w.tt[0]>=p.t +(p.dur||0)){
const n=w.tt.length - 1;
if(t>=w.tt[n]){r.x=w.cam[n][0];r.y=w.cam[n][1];return r;}
let a=0,b=n;
while(b - a>1){const m=(a + b)>>1;if(w.tt[m]<=t)a=m;else b=m;}
const dt=w.tt[a + 1]- w.tt[a],f=(t - w.tt[a])/ dt,c0=w.cam[a],c1=w.cam[a + 1];
r.x=c0[0]+(c1[0]- c0[0])*f;r.y=c0[1]+(c1[1]- c0[1])*f;
r.dir=direcao(...c0,...c1,d.dir);r.cab=0;r.anda=true;r.desde=t - w.tt[0];
r.passo=c0[0]!==c1[0]&&c0[1]!==c1[1]?dt / 1.4:dt;
}else if(p.dur&&t<p.t + p.dur){
const f=(t - p.t)/ p.dur;
r.x=p.de[0]+(p.x - p.de[0])*f;r.y=p.de[1]+(p.y - p.de[1])*f;
r.alto=p.salto?Math.sin(f*Math.PI)*2.5:0;
}
return r;
}
function estadoEm(tr,t){
const r=posicaoEm(tr,t),vis=ultimoAte(tr.vis,t),vida=ultimoAte(tr.vida,t),an=ultimoAte(tr.anim,t),look=ultimoAte(tr.look,t);
r.visivel=vis.v;r.surgiu=t - vis.t;r.luz=!!vis.luz;
r.vivo=vida.v;r.caiu=t - vida.t;
r.sentado=ultimoAte(tr.senta,t).v;
const dt=ultimoAte(tr.deita,t);
r.deitado=dt.v;r.deitou=t - dt.t;
r.anim=an&&t<an.t + an.dur?an:null;
r.look=look?look.v:null;
r.opcao=ultimoAte(tr.opcao,t).v;r.tam=ultimoAte(tr.tam,t).v;
const mob=vigente(tr.mob,t),cj=ultimoAte(tr.conj,t);
r.mob=mob?mob.v:0;
r.conj=cj&&t<cj.t + cj.ms?cj:null;
return r;
}
const noiteEm=(sim,t,muda=NOITE.muda)=>{const m=Math.max(1,muda);return sim.noite.reduce((k,q)=>Math.max(k,t<q.t?0:Math.min(1,(t - q.t)/ m)- Math.min(1,Math.max(0,(t - q.fim)/ m))),0);};
function cameraEm(proj,sim,t){
if(proj.gravador.modo==="ator"){
const tr=sim.trilhas.get(proj.gravador.ator)||sim.trilhas.values().next().value;
if(!tr)return[sim.mapa.w / 2,sim.mapa.h / 2];
const p=posicaoEm(tr,t);
return[p.x,p.y];
}
const c=ultimoAte(sim.camera,t);
if(!c)return[sim.mapa.w / 2,sim.mapa.h / 2];
if(c.segue){const p=posicaoEm(sim.trilhas.get(c.segue),t);return[p.x,p.y];}
if(!c.tt)return[c.x,c.y];
const n=c.tt.length - 1;
if(t>=c.tt[n])return c.cam[n];
let a=0;
while(c.tt[a + 1]<=t)a++;
const f=(t - c.tt[a])/(c.tt[a + 1]- c.tt[a]);
return[c.cam[a][0]+(c.cam[a + 1][0]- c.cam[a][0])*f,c.cam[a][1]+(c.cam[a + 1][1]- c.cam[a][1])*f];
}
const PORTAL=27;
const PASSAGEM=new Set(["status","transformar","itemCai","clima","musica","som","portal","icone","placa","aura"]);
function fimDasAcoes(cena,sim){
let f=0;
for(const e of cena.eventos){const d=sim.dur.get(e.id);f=Math.max(f,Math.min(d&&!PASSAGEM.has(e.tipo)?d[1]:e.t + 500,e.t + 120000));}
return f;
}
function entraNoPortal(proj,cena,ctx,{x,y,quem,t}){
const g=proj.gravador.modo==="ator"?proj.gravador.ator:null,sim=simular(proj,cena,ctx),longe=[];
const vao=quem.map((id)=>({id,tr:sim.trilhas.get(id)})).filter((q)=>q.tr&&(q.id===g||(estadoEm(q.tr,t).visivel&&estadoEm(q.tr,t).vivo)));
for(const q of vao){const p=posicaoEm(q.tr,t);q.d=q.id===g?1e9:Math.hypot(p.x - x,p.y - y);}
vao.sort((a,b)=>a.d - b.d);
vao.forEach((q,i)=>{q.anda=novoEvento("andar",t + i*350,q.id,{x,y});});
const teste=simular(proj,{...cena,dur:3600000,eventos:[...cena.eventos,...vao.map((q)=>q.anda)]},ctx);
let ultimo=t,acaba=!g;
const eventos=[];
for(const q of vao){
const w=teste.trilhas.get(q.id).mov.filter((m)=>m.tt[0]>=q.anda.t - 1).pop(),p=posicaoEm(teste.trilhas.get(q.id),1e8);
let chega=w?w.tt[w.tt.length - 1]:q.anda.t;
if(Math.round(p.x)!==x||Math.round(p.y)!==y)longe.push(q.id);
if(q.id===g){const espera=Math.max(0,ultimo + 450 - chega);q.anda.t +=espera;chega +=espera;acaba=true;}
if(w)eventos.push(q.anda);
if(q.id!==g)eventos.push(novoEvento("sumir",chega,q.id,{modo:0}));
ultimo=Math.max(ultimo,chega);
}
return{eventos,inicio:t,fim:Math.ceil((ultimo +(g&&acaba?300:800))/ 100)*100,acaba,longe};
}
const MARCA="Filme feito no Ragna Movies (replay sintético)";
function problemas(proj){
const out=[],g=proj.gravador,a=g.modo==="ator"?acha(proj,g.ator):null;
if(!proj.cenas.length)out.push("O filme ainda não tem nenhuma cena.");
if(g.modo==="ator"&&(!a||a.tipo!=="pc"))out.push("Escolha o personagem que a câmera segue (é ele quem “grava” o replay), ou use a câmera livre.");
proj.cenas.forEach((c,i)=>{
const n="Cena " +(i + 1)+ ": ";
if(!Object.keys(c.marcas).length){if(g.modo!=="livre")out.push(n + "não tem ninguém em cena.");}
else if(a&&!c.marcas[a.id])out.push(n + a.nome + " grava o replay e precisa estar em cena.");
});
for(const x of proj.elenco)if(!String(x.nome||"").trim()){out.push("Há alguém sem nome no elenco.");break;}
return out;
}
const CHEGA_PERTO=30,FICA_LONGE=36,NPC_DO_MAPA=20001;
function moradoresDaCena(proj,cena,todos){
const meus=proj.elenco.filter((a)=>a.tipo==="npc"&&cena.marcas[a.id]).map((a)=>cena.marcas[a.id]);
return meus.length?todos.filter((m)=>!meus.some((q)=>distancia(m.x,m.y,q.x,q.y)<=1)):todos;
}
function trilhaParada(m){
if(!m.trilha){
const tr=(m.trilha=trilhaNova({tipo:"npc",classe:m.classe,nome:m.nome})),t=-1e9;
tr.pos.push({t,x:m.x,y:m.y});tr.dir.push({t,dir:m.dir,cab:0});tr.opcao.push({t,v:0});tr.tam.push({t,v:1});tr.aura.push({t,v:[]});
for(const k of["vis","vida"])tr[k].push({t,v:true});
for(const k of["senta","deita"])tr[k].push({t,v:false});
}
return m.trilha;
}
function poeMoradores(lista,onde,ini,fim,manda){
const aqui=new Set();
for(let t=ini;t<=fim;t +=500){
const[x,y]=onde(Math.max(0,t));
lista.forEach((m,i)=>{
const d=distancia(x,y,m.x,m.y);
if(d<=CHEGA_PERTO&&!aqui.has(i)){aqui.add(i);manda(t,P.unidade("parado",{obj:P.OBJ.npc,aid:NPC_DO_MAPA + i,gid:0,passo:300,classe:m.classe,nivel:0,nome:m.nome,x:m.x,y:m.y,dir:m.dir}));}
else if(d>FICA_LONGE&&aqui.delete(i))manda(t,P.some(NPC_DO_MAPA + i,0));
});
}
}
function filmar(proj,ctx){
const regs=[],avisos=[],cenas=[];
const poe=(t,b)=>regs.push([Math.max(0,Math.round(t)),b,regs.length]);
const livre=proj.gravador.modo==="livre",eu=livre?null:acha(proj,proj.gravador.ator);
const lugar=(c)=>{
if(eu)return c.marcas[eu.id];
const m=ctx.mapa(c.mapa),[x,y]=m?celulaLivre(m,c.camera.x,c.camera.y,400):[c.camera.x,c.camera.y];
return{x,y};
};
let T=0,torta=false;
proj.cenas.forEach((c,i)=>{
const m=lugar(c),t0=T +(i?Math.max(500,c.respiro):1000);
if(i)poe(T,P.trocaMapa(c.mapa,m.x,m.y));
const sim=simular(proj,c,{...ctx,t0,segue:i + 1<proj.cenas.length,chega:t0 - T -(i?300:100)},(t,b)=>{if(t<=c.dur)poe(t0 + t,b);});
for(const a of sim.avisos)avisos.push({...a,n:i + 1});
if(ctx.moradores)poeMoradores(moradoresDaCena(proj,c,ctx.moradores.de(c.mapa)),(t)=>cameraEm(proj,sim,t),(i?300:100)-(t0 - T),c.dur,(t,b)=>poe(t0 + t,b));
if(sim.angulo.length||torta){
const b=ctx.base&&ctx.base.mapa&&ctx.base.mapa.get(c.mapa),n=olharDoMapa(b);
if(torta&&!sim.angulo.some((a)=>a.t<=0))poe(t0,P.camera(n.dist,n.giro,-n.alt));
torta=torta||sim.angulo.length>0;
}
if(!i)poe(t0 - 500,P.anuncio(MARCA,"#9fd0ff"));
cenas.push({t0,dur:c.dur});
T=t0 + c.dur;
});
const horas=new Set(regs.filter(([,b])=>GOLPES.has(b[0]|(b[1]<<8))).map((r)=>r[0]));
for(let t=0;t<T;t +=2000)horas.add(t);
let ja=-1e9;
for(const t of[...horas].sort((a,b)=>a - b))if(t%2000===0||t - ja>=200){poe(t,P.relogio(RELOGIO_BASE + t));ja=t;}
poe(T,P.relogio(RELOGIO_BASE + T));
const peso=(b)=>(b[0]===0x7f&&b[1]===0?0:1);
regs.sort((a,b)=>a[0]- b[0]||peso(a[1])- peso(b[1])||a[2]- b[2]);
const abre=[P.tipoMapa(3),P.tipoMapa2(3),...[0x010f,0x0235,0x029d].map(P.listaVazia)].map((b)=>[0,b]);
const c0=proj.cenas[0],p0=lugar(c0),q=eu||CINEGRAFISTA;
const sessao={aid:EU_AID,gid:EU_GID,nome:q.nome,mapa:c0.mapa,tipoMapa:3,x:p0.x,y:p0.y,servidor:"Nidhogg",
sexo:q.sexo,classe:q.classe||0,nivel:q.nivel||1,nivelClasse:q.nivelClasse||1,passo:q.passo||150,cabelo:q.cabelo||1,
corCabelo:q.corCabelo||0,corRoupa:q.corRoupa||0,topo:q.topo||0,meio:q.meio||0,baixo:q.baixo||0,capa:q.capa||0,
arma:q.arma||0,escudo:q.escudo||0,opcao:eu?eu.opcao|(c0.marcas[eu.id]&&c0.marcas[eu.id].fora?OPCAO_SUMIDO:0):OPCAO_SUMIDO,cla:q.cla||"",
hp:1000,hpMax:1000,sp:100,spMax:100};
if(c0.eventos.some((e)=>e.tipo==="clima"&&e.p.n===NOITE.n&&e.t<=0))sessao.efeitos=[[NOITE.status,1]];
const postos=new Map(),t1=cenas.length?cenas[0].t0:0;
for(const[t,b]of regs){if(t>t1)break;const id=b[0]|(b[1]<<8);if(id===0x09ff||id===0x09fe){const aid=new DataView(b.buffer,b.byteOffset).getUint32(5,true);if(aid!==EU_AID&&!postos.has(aid))postos.set(aid,P.presenteDe(b));}}
if(postos.size)sessao.presentes=[...postos.values()];
return{registros:abre.concat(regs.map((r)=>[r[0],r[1]])),sessao,dur:T,avisos,cenas};
}
return{CINEGRAFISTA,RELOGIO_BASE,EU_AID,EU_GID,CURAS,moldeSkill,camposSkill,simular,ultimoAte,vigente,posicaoEm,estadoEm,noiteEm,cameraEm,PORTAL,PASSAGEM,fimDasAcoes,entraNoPortal,MARCA,problemas,moradoresDaCena,trilhaParada,filmar};
})();
const m_dados=(()=>{
const{NOITE}=m_eventos;
const CHEGOU={},ESPERA={},VERSAO="0e19b25857";
function recebeDados(nome,valor){
CHEGOU[nome]=LER_DADOS[nome]?LER_DADOS[nome](valor):valor;
if(ESPERA[nome])ESPERA[nome].ok(CHEGOU[nome]);
for(const f of aoChegar)f(nome);
}
const aoChegar=new Set();
function dados(nome){
if(CHEGOU[nome])return Promise.resolve(CHEGOU[nome]);
if(!ESPERA[nome]){
const e=(ESPERA[nome]={});
e.p=new Promise((ok,erro)=>{e.ok=ok;e.erro=erro;});
const s=document.createElement("script");
s.src="dados/" + nome + ".js" +(VERSAO.length===10?"?v=" + VERSAO:"");
s.onerror=()=>{delete ESPERA[nome];s.remove();e.erro(new Error("Não deu para carregar a lista “" + nome + "”."));};
document.head.append(s);
}
return ESPERA[nome].p;
}
const jaTem=(nome)=>CHEGOU[nome]||null;
const num=(s)=>(s===""||s===undefined?0:+s);
const tabela=(txt,monta)=>(txt?txt.split("\n").map((l)=>monta(l.split("|"))):[]);
const porId=(lista)=>{const m=new Map();for(const x of lista)m.set(x.id,x);return m;};
const dobra=(s)=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function busca(lista,texto,max=120){
const t=dobra(texto).trim();
if(!t)return lista.slice(0,max);
const pal=t.split(/\s+/),ini=[],meio=[];
for(const x of lista){
const alvo=x.dobra||(x.dobra=dobra(x.nome +(x.extra?" " + x.extra:""))+ " #" + x.id);
if(!pal.every((p)=>alvo.includes(p)))continue;
(alvo.startsWith(t)?ini:meio).push(x);
if(ini.length>=max)break;
}
return ini.concat(meio).slice(0,max);
}
function desenhoChao(s){
if(!s)return null;
const p=s.split(","),cel=[];
if(p[3][0]==="q"){const r=+p[3].slice(1);for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)cel.push([x,y]);}
else for(const c of p[3].split(";"))cel.push(c.split(":").map(Number));
return{tipo:+p[0],raio:+p[1],visivel:+p[2],cel};
}
function letreiro(s,nome,placas){if(!s)return null;const[n,titulo,sub]=s.split(";");return[placas[+n],titulo||nome,sub];}
const nomeDaClasse=(k,sexo)=>(sexo?k.nome:k.dela);
const LER_DADOS={
base(b){
const classes=tabela(b.classes,(p)=>({id:+p[0],nome:p[1],grupo:+p[2],sexos:p[3],sprite:p[4],corpo:p[5]||p[4],
cores:num(p[6]),opcao:num(p[7]),opcaoNome:p[8],opcaoSprite:p[9],doram:!!p[10],dela:p[11]||p[1],extra:p[11]||""}));
const mapas=tabela(b.mapas,(p)=>({id:p[0],nome:p[1]||p[0],w:+p[2],h:+p[3],musica:p[4],dentro:!!p[5],extra:[p[0],p[9],(p[8]||"").split(";")[2]].filter(Boolean).join(" "),
olhar:p[6]?p[6].split(",").map(Number):null,neblina:p[7]?[+p[7].split(",")[0],+p[7].split(",")[1],parseInt(p[7].split(",")[2],16)]:null,letreiro:letreiro(p[8],p[1],b.placas)}));
const emotes=tabela(b.emotes,(p)=>({id:+p[0],nome:p[1]})).filter((x)=>x.id!==34);
const chapeu=tabela(b.chapeu,(p)=>({id:+p[0],nome:p[1],arquivo:p[2],pos:+p[3],posx:+p[4],atras:!!p[5],numero:num(p[6]),visto:num(p[7])}));
const efeitos=[],clima=[];
for(const[grupo,lst]of b.efeitos)for(const[id,nome,dura]of lst)(grupo==="clima"?clima:efeitos).push({id,nome,grupo,dura});
clima.unshift({id:NOITE.n,nome:"Noite",grupo:"clima",dura:0});
return{grupos:b.grupos,classes,classe:porId(classes),mapas,mapa:porId(mapas),emotes,emote:porId(emotes),chapeu,
chapeuId:porId(chapeu),efeitos,clima,efeito:porId(efeitos.concat(clima)),armaSprite:b.armaSprite,armaBase:b.armaBase,
armaNome:b.armaNome,cabelos:b.cabelos,coresCabelo:b.coresCabelo};
},
status:(t)=>{const l=tabela(t,(p)=>({id:+p[0],nome:p[1],dur:num(p[2]),v:(p[3]||"1,0,0").split(",").map(Number),visto:num(p[4])}));return{lista:l,id:porId(l)};},
moradores:(v)=>{
const lidos=new Map();
return{de(mapa){
if(!lidos.has(mapa))lidos.set(mapa,Object.hasOwn(v,mapa)?v[mapa].split(";").map((s)=>{const[x,y,c,d,...n]=s.split(",");return{x:+x,y:+y,classe:+c,dir:d===""?4:+d,nome:n.join(",")};}):[]);
return lidos.get(mapa);
}};
},
sons:(t)=>t.split("\n").map((s)=>({id:s,nome:s.replace(/\.wav$/,"")})),
ilustracoes:(t)=>t.split("\n").map((s)=>({id:s,nome:s.replace(/\.bmp$/,"")})),
musicas:(t)=>t.split(" ").map((s)=>({id:s,nome:s})),
monstros:(t)=>{const l=tabela(t,(p)=>({id:+p[0],nome:p[1],sprite:p[2],nivel:num(p[3]),hp:num(p[4]),chefe:num(p[5]),passo:num(p[6]),visto:num(p[7]),pasta:"몬스터",tam:num(p[8])||1,fx:num(p[9])||0})),v=new Map();
for(const m of l)v.set(m.nome,(v.get(m.nome)||0)+ 1);
for(const m of l)m.repete=v.get(m.nome)>1;
return{lista:l,id:porId(l)};},
npcs:(t)=>{
const l=tabela(t,(p)=>({id:+p[0],nome:p[1],sprite:p[2],pasta:p[3]==="m"?"몬스터":p[3]==="h"?"homun":"npc",destaque:!!p[4],visto:num(p[5]),extra:p[2]}));
l.sort((a,b)=>b.destaque - a.destaque||b.visto - a.visto||a.id - b.id);
return{lista:l,id:porId(l)};
},
skills:(t)=>{
const l=tabela(t,(p)=>{
const g=p[5]?p[5].split(",").map(Number):null,a=p[10]?p[10].split(",").map(Number):null;
return{id:+p[0],nome:p[1],icone:p[2],alvo:p[3],nivel:+p[4],golpe:g&&{acao:g[0],vezes:g[1],sm:g[2],dm:g[3]},
conj:num(p[6]),prop:num(p[7]),chao:desenhoChao(p[8]),dur:num(p[9]),area:a&&{n:a[0],passo:a[1]},
junto:p[11]==="n",deMonstro:!!p[12],visto:num(p[13])};
});
l.sort((a,b)=>a.deMonstro - b.deMonstro||b.visto - a.visto||a.id - b.id);
return{lista:l,id:porId(l)};
},
visuais:(v)=>{
const limpo=(n)=>n.replace(/^\[(Visual|Aluguel|Evento)\]\s*/,"");
const lista=tabela(v.lista,(p)=>({id:+p[0],nome:limpo(p[1]),onde:p[2],view:num(p[3]),icone:p[4],fx:num(p[5])}));
const armas=tabela(v.armas,(p)=>({id:+p[0],nome:p[1],view:+p[2],tipo:+p[3],icone:p[4]}));
const escudos=tabela(v.escudos,(p)=>({id:+p[0],nome:p[1],view:+p[2],icone:p[3]}));
const mapa=(t)=>new Map(tabela(t,(p)=>[+p[0],p[1]]));
const ordem=(l)=>l.sort((a,b)=>(a.nome<b.nome?-1:a.nome>b.nome?1:a.id - b.id));
lista.sort((a,b)=>(a.nome<b.nome?-1:a.nome>b.nome?1:a.id - b.id));
const porView=new Map(),fxView=new Map(),soFx=new Map(),poe=(m,k,n)=>(m.has(k)?m.get(k).add(n):m.set(k,new Set([n])));
for(const x of lista){
const k=(x.onde.includes("c")?"c":"h")+ x.view;
if(x.view){porView.set(k,x);if(x.fx)poe(fxView,k,x.fx);}else if(!soFx.has(x.fx))soFx.set(x.fx,x);
}
return{lista,porView,fxView,soFx,id:porId(lista),armas:ordem(armas),
arma:porId(armas),escudos,escudo:porId(escudos),acc:mapa(v.acc),capas:mapa(v.capas),prio:v.prio};
},
itens:(t)=>{const l=tabela(t,(p)=>({id:+p[0],nome:p[1],uso:!!p[2],icone:p[3]}));return{lista:l,id:porId(l),usaveis:l.filter((x)=>x.uso)};},
};
return{recebeDados,aoChegar,dados,jaTem,dobra,busca,nomeDaClasse,LER_DADOS};
})();
const m_jogo=(()=>{
class Guarda{
constructor(max,solta){this.max=max;this.solta=solta;this.m=new Map();}
pega(k){const v=this.m.get(k);if(v!==undefined){this.m.delete(k);this.m.set(k,v);}return v;}
poe(k,v){
this.m.set(k,v);
while(this.m.size>this.max){const[q,x]=this.m.entries().next().value;this.m.delete(q);if(this.solta&&x)this.solta(x);}
return v;
}
tira(k){const v=this.m.get(k);this.m.delete(k);if(this.solta&&v)this.solta(v);}
limpa(){if(this.solta)for(const v of this.m.values())if(v)this.solta(v);this.m.clear();}
}
const BANCO="claquete",LOJA="coisas";
function banco(){
return new Promise((ok,erro)=>{
const r=indexedDB.open(BANCO,1);
r.onupgradeneeded=()=>r.result.createObjectStore(LOJA);
r.onsuccess=()=>ok(r.result);r.onerror=()=>erro(r.error);
});
}
async function lembra(chave,valor){
try{
const b=await banco();
await new Promise((ok,erro)=>{const t=b.transaction(LOJA,"readwrite"),s=t.objectStore(LOJA);if(valor===undefined)s.delete(chave);else s.put(valor,chave);t.oncomplete=ok;t.onerror=()=>erro(t.error);});
b.close();
}catch{}
}
async function recorda(chave){
try{
const b=await banco();
const v=await new Promise((ok,erro)=>{const r=b.transaction(LOJA).objectStore(LOJA).get(chave);r.onsuccess=()=>ok(r.result);r.onerror=()=>erro(r.error);});
b.close();
return v;
}catch{return undefined;}
}
class Jogo extends EventTarget{
constructor(){
super();
this.ligado=false;this.abrindo=false;this.espera=new Map();this.n=0;this.w=null;
}
_trab(){
if(this.w)return this.w;
const fonte=globalThis.CLAQUETE_TRABALHADOR;
this.w=fonte?new Worker(URL.createObjectURL(new Blob(["(" + fonte + ")(self)"],{type:"text/javascript"})))
:null;
this.w.onmessage=({data})=>{
const e=this.espera.get(data.n);
if(!e)return;
if(data.f!==undefined){if(e.conta)e.conta(data.f);return;}
this.espera.delete(data.n);
if(data.erro)e.erro(new Error(data.erro));else e.ok(data.r);
};
this.w.onerror=(ev)=>{for(const e of this.espera.values())e.erro(new Error(ev.message||"o leitor do jogo parou"));this.espera.clear();};
return this.w;
}
pede(faz,com={},conta){
return new Promise((ok,erro)=>{const n=++this.n;this.espera.set(n,{ok,erro,conta});this._trab().postMessage({n,faz,com});});
}
async abrir(origem,conta){
this.abrindo=true;this.dispatchEvent(new Event("muda"));
try{
await this.pede("abrir",origem,conta);
this.ligado=true;
}finally{this.abrindo=false;this.dispatchEvent(new Event("muda"));}
}
}
const jogo=new Jogo();
let audio=null;
async function tocaSom(arquivo){
const b=await jogo.pede("bytes",{nome:"data\\wav\\" + arquivo.replace(/\//g,"\\")});
if(!b)throw new Error("Este som não está no data.grf.");
audio=audio||new AudioContext();
if(audio.state==="suspended")await audio.resume();
const s=audio.createBufferSource();
s.buffer=await audio.decodeAudioData(b.buffer.slice(b.byteOffset,b.byteOffset + b.byteLength));
s.connect(audio.destination);s.start();
}
const imagens=new Guarda(800);
function imagemDoJogo(nomes){
if(!jogo.ligado)return Promise.resolve(null);
const k=nomes.join("|");
let p=imagens.pega(k);
if(!p){
p=jogo.pede("imagem",{nomes}).then((im)=>{
if(!im)return null;
const c=document.createElement("canvas");c.width=im.w;c.height=im.h;
c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(im.px.buffer,im.px.byteOffset,im.px.byteLength),im.w,im.h),0,0);
return c;
}).catch(()=>null);
imagens.poe(k,p);
}
return p;
}
const esqueceImagens=()=>imagens.limpa();
const INTERFACE="data\\texture\\유저인터페이스\\";
const iconeItem=(res)=>imagemDoJogo([INTERFACE + "item\\" + res + ".bmp"]);
const placaDoMapa=(arq)=>imagemDoJogo([INTERFACE + "display_mapname\\" + arq + ".png"]);
const miniMapa=(mapa)=>imagemDoJogo([INTERFACE + "map\\" + mapa + ".bmp"]);
const ilustracaoDoJogo=(arq)=>imagemDoJogo([INTERFACE + "illust\\" + arq,INTERFACE + arq]);
return{Guarda,lembra,recorda,Jogo,jogo,tocaSom,imagemDoJogo,esqueceImagens,iconeItem,placaDoMapa,miniMapa,ilustracaoDoJogo};
})();
const m_ui=(()=>{
function el(oque,props,...filhos){
const[tag,...cl]=oque.split("."),e=document.createElement(tag||"div");
if(cl.length)e.className=cl.join(" ");
if(tag==="button")e.type="button";
for(const k in props||{}){
const v=props[k];
if(v===undefined||v===null||v===false)continue;
if(k.startsWith("on"))e.addEventListener(k.slice(2),v);
else if(k==="dados")Object.assign(e.dataset,v);
else if(k==="estilo")for(const p in v)e.style.setProperty(p,v[p]);
else if(k in e&&k!=="list"&&k!=="form"&&typeof v!=="string")e[k]=v;
else if(k==="value"||k==="htmlFor"||k==="className")e[k]=v;
else e.setAttribute(k,v===true?"":v);
}
poe(e,filhos);
return e;
}
function poe(e,filhos){
for(const f of filhos.flat(3))if(f!==null&&f!==undefined&&f!==false)e.append(f instanceof Node?f:String(f));
return e;
}
const troca=(e,...filhos)=>{e.replaceChildren();return poe(e,filhos);};
const DES={
toca:"M6 4l10 6-10 6z",pausa:"M6 4h3v12H6zM11 4h3v12h-3z",inicio:"M5 4v12M16 4l-9 6 9 6z",filme:"M3 5h14v10H3zM3 8h14M3 12h14M7 5v10M13 5v10",
mais:"M10 4v12M4 10h12",menos:"M4 10h12",fecha:"M5 5l10 10M15 5L5 15",busca:"M9 4a5 5 0 1 0 .01 0M13 13l4 4",lixo:"M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11",
copia:"M7 7h9v9H7zM4 13V4h9",desfaz:"M8 5L4 9l4 4M4 9h8a4 4 0 0 1 0 8h-2",refaz:"M12 5l4 4-4 4M16 9H8a4 4 0 0 0 0 8h2",abre:"M3 6h5l2 2h7v8H3z",salva:"M4 4h10l2 2v10H4zM7 4v4h6V4M7 16v-5h6v5",
sol:"M10 6.5a3.5 3.5 0 1 0 .01 0M10 2v2M10 16v2M2 10h2M16 10h2M4.4 4.4l1.4 1.4M14.2 14.2l1.4 1.4M4.4 15.6l1.4-1.4M14.2 5.8l1.4-1.4",lua:"M15 12a6 6 0 1 1-7-8 5 5 0 0 0 7 8z",
ajuda:"M10 3a7 7 0 1 0 .01 0M8 8a2 2 0 1 1 3 1.7c-.8.5-1 .8-1 1.6M10 14v.4",mira:"M10 5a5 5 0 1 0 .01 0M10 2v4M10 14v4M2 10h4M14 10h4",olho:"M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5zM10 8a2 2 0 1 0 .01 0",
camera:"M3 6h10v8H3zM13 9l4-2v6l-4-2",grade:"M4 4h12v12H4zM8 4v12M12 4v12M4 8h12M4 12h12",nome:"M4 5h12M10 5v11",casa:"M3 10l7-6 7 6M5 9v7h10V9",volta:"M12 4l-6 6 6 6",vai:"M8 4l6 6-6 6",desce:"M5 8l5 5 5-5",
boneco:"M10 3a3 3 0 1 0 .01 0M4 17c0-4 3-6 6-6s6 2 6 6",monstro:"M4 12c0-5 3-8 6-8s6 3 6 8c0 3-3 4-6 4s-6-1-6-4zM8 10v.5M12 10v.5",cena:"M3 8l13-4 .8 2.6L4 10zM3 10h14v7H3z",dado:"M4 4h12v12H4zM7 7v.1M13 7v.1M10 10v.1M7 13v.1M13 13v.1",
aviso:"M10 3l8 14H2zM10 8v4M10 14v.4",certo:"M4 10l4 4 8-9",baixa:"M10 3v9M6 8l4 4 4-4M4 16h12",gira:"M15 6a6 6 0 1 0 1 5M16 3v4h-4",som:"M3 8h3l4-4v12l-4-4H3zM13 7a4 4 0 0 1 0 6M15 5a7 7 0 0 1 0 10",mudo:"M3 8h3l4-4v12l-4-4H3zM13 8l4 4M17 8l-4 4",
mov:"M4 16c0-5 4-2 5-6s4-2 5-6M11 4h4v4",fala:"M3 4h14v9H9l-4 4v-4H3z",luta:"M4 4l9 9M11 15l4-4M14 14l3 3M16 4l-4 4M4 16l3-3",item:"M8 3h4M9 3v4l-4 6a3 3 0 0 0 2.5 4h5A3 3 0 0 0 15 13l-4-6V3",look:"M7 4l3 2 3-2 4 3-2 3-1-1v8H6V9L5 10 3 7z",fx:"M10 2l1.8 6L18 10l-6.2 2L10 18l-1.8-6L2 10l6.2-2z",entra:"M8 3h8v14H8M2 10h9M8 7l3 3-3 3",
pessoas:"M7 4a2.5 2.5 0 1 0 .01 0M2 16c0-4 2.500-5.500 5-5.500s5 1.500 5 5.500M13 5a2.200 2.200 0 1 1 0 4M14 11c2.500 0 4 1.800 4 5",lista:"M4 5h12M4 10h12M4 15h8",raio:"M11 2L4 11h5l-1 7 7-9h-5z",tela:"M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4",tempo:"M10 3a7 7 0 1 0 .01 0M10 6v4l3 2",
};
function icone(nome,tam=18){
const s=document.createElementNS("http://www.w3.org/2000/svg","svg"),p=document.createElementNS("http://www.w3.org/2000/svg","path");
s.setAttribute("viewBox","0 0 20 20");s.setAttribute("width",tam);s.setAttribute("height",tam);s.setAttribute("aria-hidden","true");s.setAttribute("class","ic ic-" + nome);
p.setAttribute("d",DES[nome]||DES.mais);s.append(p);
return s;
}
const botao=(nome,dica,onclick,mais)=>el("button.bt-ic",{title:dica,"aria-label":dica,onclick,...mais},icone(nome));
let pilha=null;
function aviso(texto,o={}){
if(!pilha)document.body.append((pilha=el("div.avisos",{role:"status","aria-live":"polite"})));
const a=el("div.aviso" +(o.erro?".erro":""),null,el("span",null,texto));
const some=()=>{a.classList.add("sai");setTimeout(()=>a.remove(),200);};
if(o.acao)a.append(el("button.lig",{onclick:()=>{some();o.faz();}},o.acao));
a.append(botao("fecha","Fechar",some));
pilha.append(a);
while(pilha.children.length>4)pilha.firstChild.remove();
setTimeout(some,o.ms||(o.erro?9000:4500));
return some;
}
let abertas=0;
const temJanela=()=>abertas>0;
function janela(o,...corpo){
const antes=document.activeElement,d=el("dialog.janela" +(o.classe?"." + o.classe:""),{"aria-label":o.titulo});
let resolve;
const fim=new Promise((ok)=>(resolve=ok));
const fecha=(v=null)=>{
if(!d.isConnected)return;
abertas--;if(d.open)d.close();d.remove();resolve(v);
if(o.aoFechar)o.aoFechar(v);
if(antes&&antes.isConnected&&antes.focus)antes.focus({preventScroll:true});
};
const caixa=el("div.corpo",null,...corpo);
d.append(el("header",null,el("h2",null,o.titulo),o.topo||null,botao("fecha","Fechar (Esc)",()=>fecha())),caixa);
if(o.pe)d.append(el("footer",null,...o.pe));
d.addEventListener("cancel",(e)=>{e.preventDefault();fecha();});
d.addEventListener("keydown",(e)=>{e.stopPropagation();if(!d.isConnected)e.preventDefault();});
let dentro=false;
d.addEventListener("pointerdown",(e)=>{dentro=e.target!==d;});
d.addEventListener("click",(e)=>{if(e.target===d&&!dentro&&!o.semFora)fecha();});
document.body.append(d);abertas++;d.showModal();
return{caixa,fecha,fim,d};
}
function confirma(titulo,texto,sim,perigo){
const j=janela({titulo,classe:"curta",pe:[el("button.bt",{onclick:()=>j.fecha()},"Cancelar"),el("button.bt.forte" +(perigo?".perigo":""),{onclick:()=>j.fecha(true),autofocus:true},sim)]},el("p",null,texto));
return j.fim;
}
function menu(x,y,itens){
fechaMenu();
const m=el("div.menu",{role:"menu"});
for(const i of itens.filter((q,k,l)=>q!==false&&!(q===null&&(k===0||l[k - 1]===null)))){
if(i===null){m.append(el("hr"));continue;}
m.append(el("button" +(i.perigo?".perigo":""),{role:"menuitem",disabled:!!i.nao,onclick:()=>{fechaMenu();i.faz();}},i.icone?icone(i.icone,16):el("span.vao"),el("span",null,i.nome),i.atalho?el("kbd",null,i.atalho):null));
}
document.body.append(m);
const r=m.getBoundingClientRect();
m.style.left=Math.max(6,Math.min(x,innerWidth - r.width - 6))+ "px";m.style.top=Math.max(6,y + r.height>innerHeight - 6?Math.max(6,y - r.height):y)+ "px";
m.addEventListener("keydown",(e)=>{
const b=[...m.querySelectorAll("button:not(:disabled)")],i=b.indexOf(document.activeElement);
if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();e.stopPropagation();b[(i +(e.key==="ArrowDown"?1:b.length - 1))%b.length].focus();}
if(e.key==="Escape"){e.stopPropagation();fechaMenu();}
});
const b=m.querySelector("button");if(b)b.focus({preventScroll:true});
menuAberto=m;
return m;
}
let menuAberto=null;
function fechaMenu(){if(menuAberto){const m=menuAberto;menuAberto=null;m.remove();}}
if(typeof document!=="undefined"){
document.addEventListener("pointerdown",(e)=>{if(menuAberto&&!menuAberto.contains(e.target))fechaMenu();},true);
addEventListener("blur",fechaMenu);addEventListener("resize",fechaMenu);
}
function relogio(ms,casas=1){
ms=Math.max(0,Math.round(ms));
const d=10**(3 - casas),t=Math.round(ms / d),s=Math.floor(t / 10**casas),r=String(t%10**casas).padStart(casas,"0");
return Math.floor(s / 60)+ ":" + String(s%60).padStart(2,"0")+(casas?"," + r:"");
}
function lerTempo(txt){
const m=/^\s*(?:(\d+)\s*:\s*)?(\d+(?:[.,]\d+)?)\s*s?\s*$/.exec(String(txt));
return m?Math.round(((m[1]?+m[1]*60:0)+ parseFloat(m[2].replace(",",".")))*1000):null;
}
const milhar=(n)=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,".");
const lerNumero=(txt)=>{const s=String(txt).trim().replace(/\./g,"").replace(/\s/g,""),m=/^(-?\d+(?:,\d+)?)(k|kk|mi?|bi?)?$/i.exec(s);if(!m)return null;const u=(m[2]||"").toLowerCase();return parseFloat(m[1].replace(",","."))*(u==="k"?1e3:u==="kk"||u[0]==="m"?1e6:u[0]==="b"?1e9:1);};
const plural=(n,um,varios)=>n + " " +(n===1?um:varios);
function baixa(nome,dados,tipo="application/octet-stream"){
const u=URL.createObjectURL(new Blob([dados],{type:tipo})),a=el("a",{href:u,download:nome});
document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000);
}
const guardaLocal=(k,v)=>{try{if(v===undefined)localStorage.removeItem("claquete." + k);else localStorage.setItem("claquete." + k,JSON.stringify(v));return true;}catch{return false;}};
const leLocal=(k,d)=>{try{const v=localStorage.getItem("claquete." + k);return v===null?d:JSON.parse(v);}catch{return d;}};
const aoVer=new WeakMap();
let vigia=null;
function quandoAparece(e,faz){
vigia=vigia||new IntersectionObserver((r)=>{for(const q of r)if(q.isIntersecting){vigia.unobserve(q.target);const f=aoVer.get(q.target);aoVer.delete(q.target);if(f)f();}},{rootMargin:"200px",scrollMargin:"200px"});
aoVer.set(e,faz);vigia.observe(e);
}
function arrasta(ev,{comeca,move,solta,clique}){
const x0=ev.clientX,y0=ev.clientY,alvo=ev.currentTarget,id=ev.pointerId;
let foi=false;
const mv=(e)=>{
if(e.pointerId!==id)return;
if(!foi&&Math.hypot(e.clientX - x0,e.clientY - y0)<4)return;
if(!foi){foi=true;try{alvo.setPointerCapture(id);}catch{}if(comeca&&comeca(e)===false){fim();return;}}
move(e,e.clientX - x0,e.clientY - y0);
};
const fim=()=>{removeEventListener("pointermove",mv,true);removeEventListener("pointerup",up,true);removeEventListener("pointercancel",cancela,true);removeEventListener("keydown",tecla,true);};
const up=(e)=>{if(e.pointerId!==id)return;fim();if(foi){if(solta)solta(e,false);}else if(clique)clique(e);};
const cancela=(e)=>{if(e.pointerId&&e.pointerId!==id)return;fim();if(foi&&solta)solta(e,true);};
const tecla=(e)=>{if(e.key==="Escape"&&foi){e.preventDefault();e.stopPropagation();cancela({});}};
addEventListener("pointermove",mv,true);addEventListener("pointerup",up,true);addEventListener("pointercancel",cancela,true);addEventListener("keydown",tecla,true);
}
return{el,poe,troca,icone,botao,aviso,temJanela,janela,confirma,menu,fechaMenu,relogio,lerTempo,milhar,lerNumero,plural,baixa,guardaLocal,leLocal,quandoAparece,arrasta};
})();
const m_editor=(()=>{
const{novoProjeto,novoEvento,novaCena,lerProjeto,Historico,copia,novoId,ator:acha}=m_projeto;
const{simular,posicaoEm,estadoEm}=m_roteiro;
const{TIPOS}=m_eventos;
const{jaTem}=m_dados;
const{lembra,recorda,tocaSom,jogo}=m_jogo;
const{aviso,guardaLocal,leLocal}=m_ui;
const{celulaLivre,distancia,lugarInicial,lugarLivre}=m_mapa;
class Editor extends EventTarget{
constructor(){
super();
this.proj=novoProjeto();this.iCena=0;this.sel={tipo:"cena"};this.ev=null;this.t=0;this.vel=1;
this.tocando=null;this.sim=null;this.hist=new Historico();this.hist.zera(this.proj);this.palco=null;this.som=false;
this.salvoEm=0;this.pronto=false;
}
get cena(){return this.proj.cenas[this.iCena]||null;}
get ator(){return this.sel.tipo==="ator"?acha(this.proj,this.sel.id):null;}
get evento(){return this.ev&&this.cena?this.cena.eventos.find((e)=>e.id===this.ev)||null:null;}
ator_(id){return acha(this.proj,id);}
diz(oque,detalhe){this.dispatchEvent(new CustomEvent(oque,{detail:detalhe}));}
quando(oques,fn){for(const o of oques.split(" "))this.addEventListener(o,(e)=>fn(e.detail||{},o));}
muda(fn,o={}){
const r=fn(this.proj);
if(this.hist.registra(this.proj,o.chave||null))this._depois(o);
return r;
}
_depois(o){
this.simula();
this._guarda();
this.diz("proj",o);
}
desfaz(){this._volta(this.hist.desfaz());}
refaz(){this._volta(this.hist.refaz());}
_volta(p){
if(!p)return;
this.para();
const antes=this.cena&&this.cena.id,mapa=this.cena&&this.cena.mapa;
this.proj=p;
const i=p.cenas.findIndex((c)=>c.id===antes);
this.iCena=i>=0?i:Math.min(this.iCena,Math.max(0,p.cenas.length - 1));
if(this.sel.tipo==="ator"&&!acha(p,this.sel.id))this.sel={tipo:"cena"};
if(!this.evento)this.ev=null;
if(!this.cena||this.cena.mapa!==mapa)this.abreCena(this.iCena,{t:this.t});
this._depois({origem:"historia"});this.diz("sel");
}
simula(){
const b=jaTem("base");
if(!this.cena||!b){this.sim=null;if(this.palco){this.palco.sim=null;this.palco.sujo();}return;}
this.ctx={mapa:this.palco?this.palco.celulas:()=>null,base:b,skills:jaTem("skills"),status:jaTem("status")};
this.sim=simular(this.proj,this.cena,this.ctx);
if(this.t>this.cena.dur)this.t=this.cena.dur;
const p=this.palco;
if(p){p.proj=this.proj;p.cena=this.cena;p.sim=this.sim;p.sel=this.sel.tipo==="ator"?this.sel.id:null;p.t=this.t;p.sujo();}
}
_guarda(){
this.sujo=true;
clearTimeout(this._g);
this._g=setTimeout(()=>this.guardaJa(),600);
}
guardaJa(){
clearTimeout(this._g);
if(!this.sujo)return;
this.sujo=false;
const p=this.proj,txt=JSON.stringify(p);
if(!guardaLocal("atual",{quando:Date.now(),txt}))lembra("atual",{quando:Date.now(),txt});
try{sessionStorage.setItem("claquete.aba",p.id);}catch{}
if(p.elenco.length||p.cenas.length)this._recente(txt);
}
_recente(txt){
const p=this.proj,novo={id:p.id,nome:p.nome,quando:Date.now(),cenas:p.cenas.length,elenco:p.elenco.length,mapas:p.cenas.map((c)=>c.mapa).slice(0,4),txt};
return(Editor._vez=(Editor._vez||Promise.resolve()).then(async()=>{
const l=((await recorda("recentes"))||[]).filter((x)=>x.id!==novo.id);
await lembra("recentes",[novo,...l].slice(0,12));
}).catch(()=>{}));
}
static async recentes(){return(await recorda("recentes"))||[];}
static async esquece(id){await lembra("recentes",(await Editor.recentes()).filter((x)=>x.id!==id));}
async ultimo(){
const a=leLocal("atual",null),b=await recorda("atual"),q=a&&b?(a.quando>=b.quando?a:b):a||b;
let p=null;
try{p=q?lerProjeto(q.txt):null;}catch{}
try{
const meu=sessionStorage.getItem("claquete.aba"),r=meu&&p&&p.id!==meu?(await Editor.recentes()).find((x)=>x.id===meu):null;
if(r)p=lerProjeto(r.txt);
}catch{}
return p;
}
async abre(p){
this.para();this.guardaJa();
this.proj=p;this.hist.zera(p);this.ev=null;this.t=0;this.iCena=0;this.aberto=true;
const g=p.elenco.find((a)=>a.id===p.gravador.ator)||p.elenco[0];
this.sel=g?{tipo:"ator",id:g.id}:{tipo:"cena"};
this.sujo=true;this.guardaJa();
await this.abreCena(0);
this.diz("proj",{origem:"abre"});this.diz("sel");
}
async abreCena(i,o={}){
const n=this.proj.cenas.length;
this.iCena=n?Math.max(0,Math.min(n - 1,i)):0;
this.t=Math.max(0,o.t||0);
if(!o.mantem)this.ev=null;
if(this.sel.tipo==="ator"&&this.cena&&!this.cena.marcas[this.sel.id]&&!o.mantem)this.sel={tipo:"cena"};
this.simula();this.diz("cena");this.diz("sel");
if(!this.cena||!this.palco)return;
const c=this.cena;
this.palco.cam.filme=true;
try{await this.carregaMapa(c.mapa);}catch(e){aviso("Não deu para ler o mapa " + c.mapa + ": " + e.message,{erro:true});}
if(this.cena===c){if(!o.mantem)this.palco.olhaNormal();this.simula();this.diz("sim");}
}
async carregaMapa(nome){
const q=this.palco.mapas.get(nome),jaEsta=q&&!q.espera&&this.palco.naPlaca===q;
if(!jaEsta)this.diz("mapa",{nome,f:0});
try{await this.palco.mostraMapa(nome,(f)=>this.diz("mapa",{nome,f}));}finally{this.diz("mapa",{nome,f:1});}
const e=this.palco.mapas.get(nome);
if(e&&e.erro)console.warn(nome,e.erro);
if(e&&e.falta&&!jaEsta)aviso("O mapa " + nome + " não está no data.grf que você ligou: a prévia fica com um chão liso, sem paredes.",{erro:true});
}
async novaCena(mapa,o={}){
const c=novaCena(mapa),ant=this.cena;
const m=await this.palco.carrega(mapa).catch(()=>null),[x,y]=m?lugarInicial(m):[50,50];
c.camera={x,y};
const quem=o.quem||(ant?Object.keys(ant.marcas).filter((id)=>{const a=acha(this.proj,id);return a&&a.tipo==="pc";}):this.proj.elenco.map((a)=>a.id));
quem.forEach((id,i)=>{const[a,b]=m?lugarLivre(m,x,y,Object.values(c.marcas)):[x + i,y];c.marcas[id]={x:a,y:b,dir:4,sentado:false,fora:false};});
this.muda((p)=>{if(o.antes)o.antes(p);p.cenas.splice(ant?p.cenas.indexOf(ant)+ 1:0,0,c);});
await this.abreCena(this.proj.cenas.indexOf(c));
return c;
}
async verPassagem(i,t){
this.para();
await this.abreCena(i,{t:t===undefined?Math.max(0,this.proj.cenas[i].dur - 2500):t});
this.toca({filme:true});
}
duplicaCena(i){
const c=copia(this.proj.cenas[i]);c.id=novoId("c");
for(const e of c.eventos)e.id=novoId("e");
this.muda((p)=>p.cenas.splice(i + 1,0,c));this.abreCena(i + 1);
}
tiraCena(i){
this.para();
this.muda((p)=>p.cenas.splice(i,1));this.abreCena(Math.min(i,this.proj.cenas.length - 1));
aviso("Cena apagada.",{acao:"Desfazer",faz:()=>this.desfaz()});
}
async trocaMapa(mapa){
const c=this.cena,m=await this.palco.carrega(mapa).catch(()=>null);
this.muda(()=>{
c.mapa=mapa;
const[x,y]=m?lugarInicial(m):[50,50],ids=Object.keys(c.marcas),q0=ids.length?c.marcas[ids[0]]:{x,y},[bx,by]=[q0.x,q0.y];
const leva=(px,py)=>(m?celulaLivre(m,x + px - bx,y + py - by,30):[px,py]);
for(const id of ids){const k=c.marcas[id];[k.x,k.y]=leva(k.x,k.y);}
c.camera={x,y};
for(const e of c.eventos)if(typeof e.p.x==="number"&&(e.p.x||e.p.y))[e.p.x,e.p.y]=leva(e.p.x,e.p.y);
});
await this.abreCena(this.iCena,{mantem:true});
}
poeEmCena(id,onde){
const c=this.cena,a=acha(this.proj,id);
if(!c||!a)return;
const m=(this.palco&&this.palco.m)||{w:400,h:400,livre:null},cam=this.palco?this.palco.cam:c.camera;
const[x,y]=onde||lugarLivre(m,Math.round(cam.x)+(a.tipo==="pc"?0:4),Math.round(cam.y)+(a.tipo==="npc"?2:0),Object.values(c.marcas));
c.marcas[id]={x,y,dir:a.tipo==="pc"?4:3,sentado:false,fora:false};
}
entra(a,onde){
this.muda((p)=>{
p.elenco.push(a);
if(a.tipo==="pc"&&!acha(p,p.gravador.ator))p.gravador.ator=a.id;
if(a.tipo==="pc"&&a.id===p.gravador.ator)for(const c of p.cenas)if(c!==this.cena&&!c.marcas[a.id])c.marcas[a.id]={x:c.camera.x,y:c.camera.y,dir:4,sentado:false,fora:false};
this.poeEmCena(a.id,onde);
});
this.seleciona({tipo:"ator",id:a.id});
}
seleciona(sel,ev=null){
if(sel)this.sel=sel;
this.ev=ev;
if(this.palco){this.palco.sel=this.sel.tipo==="ator"?this.sel.id:null;this.palco.sujo();}
this.diz("sel");
}
abreEvento(id,o={}){
const e=this.cena.eventos.find((q)=>q.id===id);
if(!e)return;
const q=TIPOS[e.tipo].quem;
this.seleciona(q==="ator"?{tipo:"ator",id:e.a}:{tipo:q},id);
if(!o.quieto&&!this.tocando)this.vaiPara(e.t);
}
vaiPara(t){
this.t=Math.max(0,Math.min(this.cena?this.cena.dur:0,Math.round(t)));
if(this.tocando)this.tocando.ult=null;
if(this.palco){this.palco.t=this.t;this.palco.sujo();}
this.diz("t");
}
toca(o={}){
if(!this.cena||!this.sim)return;
this.para();
const ate=o.ate===undefined?this.cena.dur:o.ate;
if(this.t>=ate - 20&&!o.trecho)this.t=0;
const eu=(this.tocando={ate,trecho:!!o.trecho,filme:!!o.filme,ult:null});
this.palco.cam.filme=this.palco.cam.filme||!!o.filme;
this.diz("toca");
const passo=(agora)=>{
if(this.tocando!==eu)return;
const dt=eu.ult===null?0:Math.min(120,agora - eu.ult)*this.vel,antes=this.t;
eu.ult=agora;
this.t=Math.min(eu.ate,this.t + dt);
this.palco.t=this.t;this.palco.desenha();
this._sons(antes,this.t);
this.diz("t");
if(this.t>=eu.ate){
if(eu.filme&&this.iCena + 1<this.proj.cenas.length){
this.abreCena(this.iCena + 1).then(()=>{if(this.tocando===eu){eu.ate=this.cena.dur;eu.ult=null;requestAnimationFrame(passo);}});
return;
}
this.para();return;
}
requestAnimationFrame(passo);
};
requestAnimationFrame(passo);
}
para(){if(this.tocando){this.tocando=null;this.diz("toca");this.diz("t");}}
assenta(){if(this.tocando){const{ate,trecho}=this.tocando;this.para();if(trecho)this.vaiPara(ate);}}
_sons(a,b){
if(!this.som||!jogo.ligado)return;
for(const c of this.sim.cena)if(c.tipo==="som"&&c.t>=a&&c.t<b)tocaSom(c.arquivo).catch(()=>{});
}
fimDe(id){const d=this.sim&&this.sim.dur.get(id);return d?d[1]:null;}
onde(id,t=this.t){const tr=this.sim&&this.sim.trilhas.get(id);if(!tr)return null;const p=posicaoEm(tr,t);return[Math.round(p.x),Math.round(p.y)];}
estado(id,t=this.t){const tr=this.sim&&this.sim.trilhas.get(id);return tr?estadoEm(tr,t):null;}
adiciona(tipo,p,o={}){
if(o.t===undefined){if(this.emenda)this.emenda(TIPOS[tipo].quem,o.a||(this.sel.tipo==="ator"?this.sel.id:null));else this.assenta();}
const q=TIPOS[tipo].quem,e=novoEvento(tipo,o.t===undefined?this.t:o.t,q==="ator"?o.a||this.sel.id:null,p),c=this.cena;
this.muda(()=>{c.eventos.push(e);});
this.cabeNaCena(e.id);
this.seleciona(q==="ator"?{tipo:"ator",id:e.a}:{tipo:q},o.semAbrir?null:e.id);
return e;
}
cabeNaCena(id){
const c=this.cena,e=c.eventos.find((q)=>q.id===id),fim=this.fimDe(id);
if(!e||!fim)return;
const preciso=Math.min(Math.max(fim,e.t + 500)+ 1000,e.t + 600000);
if(preciso>c.dur){c.dur=Math.ceil(preciso / 500)*500;this.hist.agora=JSON.stringify(this.proj);this._depois({origem:"dur"});}
}
tiraEvento(id){
const c=this.cena;
this.muda(()=>{c.eventos=c.eventos.filter((e)=>e.id!==id);});
if(this.ev===id)this.seleciona(null,null);
}
duplicaEvento(id){
const e=this.cena.eventos.find((q)=>q.id===id);
if(!e)return;
const n={...copia(e),id:novoId("e"),t:Math.max(e.t + 200,Math.min(this.fimDe(id)||e.t + 1000,e.t + 20000))};
this.muda(()=>{this.cena.eventos.push(n);});
this.cabeNaCena(n.id);this.abreEvento(n.id);
}
alvoPara(id,so){
const eu=this.onde(id),a=acha(this.proj,id);
let melhor=null,nota=1e9;
for(const[q,tr]of this.sim?this.sim.trilhas:[]){
if(q===id||(so&&!so(tr.ator)))continue;
const e=estadoEm(tr,this.t),p=this.onde(q),outro=(tr.ator.tipo==="pc")!==(a.tipo==="pc")&&tr.ator.tipo!=="npc";
const n=distancia(...eu,...p)+(outro?0:1000)+(tr.ator.tipo==="npc"?500:0)+(e.visivel&&e.vivo?0:5000);
if(n<nota){nota=n;melhor=q;}
}
return melhor||"";
}
}
const ed=new Editor();
const projetosRecentes=Editor.recentes,esqueceProjeto=Editor.esquece;
return{ed,projetosRecentes,esqueceProjeto};
})();
const m_cena3d=(()=>{
const{jogo,Guarda}=m_jogo;
const{VERT_BYTES,MODELO_BYTES,arDeNoite}=m_formatos;
function perspectiva(graus,aspecto,perto,longe){
const f=1 / Math.tan((graus*Math.PI)/ 360),m=new Float32Array(16);
m[0]=f / aspecto;m[5]=f;m[10]=(longe + perto)/(perto - longe);m[11]=-1;m[14]=(2*longe*perto)/(perto - longe);
return m;
}
function olhar(de,para){
let zx=de[0]- para[0],zy=de[1]- para[1],zz=de[2]- para[2],n=1 / Math.hypot(zx,zy,zz);
zx*=n;zy*=n;zz*=n;
let xx=zz,xz=-zx;n=1 /(Math.hypot(xx,xz)||1);xx*=n;xz*=n;
const yx=zy*xz,yy=zz*xx - zx*xz,yz=-zy*xx,m=new Float32Array(16);
m[0]=xx;m[4]=0;m[8]=xz;m[1]=yx;m[5]=yy;m[9]=yz;m[2]=zx;m[6]=zy;m[10]=zz;
m[12]=-(xx*de[0]+ xz*de[2]);m[13]=-(yx*de[0]+ yy*de[1]+ yz*de[2]);m[14]=-(zx*de[0]+ zy*de[1]+ zz*de[2]);m[15]=1;
return m;
}
function vezes(a,b){
const o=new Float32Array(16);
for(let c=0;c<4;c++)for(let l=0;l<4;l++)o[c*4 + l]=a[l]*b[c*4]+ a[4 + l]*b[c*4 + 1]+ a[8 + l]*b[c*4 + 2]+ a[12 + l]*b[c*4 + 3];
return o;
}
const V="#version 300 es\nprecision highp float;\n",F="#version 300 es\nprecision highp float;\nprecision highp sampler2D;\nout vec4 sai;\n";
const NEBLINA="uniform vec3 uNebCor; uniform vec2 uNeb; in float vFundo; vec3 nevoa(vec3 c) { return uNeb.y <= 0.0 ? c : mix(c, uNebCor, clamp((vFundo - uNeb.x) / (uNeb.y - uNeb.x), 0.0, 1.0)); }\n";
const NUVENS=`uniform vec4 uTinta; uniform vec3 uNuv;
float sorte(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float mancha(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sorte(i), sorte(i + vec2(1, 0)), f.x), mix(sorte(i + vec2(0, 1)), sorte(i + vec2(1, 1)), f.x), f.y); }
vec4 nuvens() { if (uTinta.a <= 0.0) return vec4(0.0);
  vec2 p = gl_FragCoord.xy / uNuv.y * 1.9 - vec2(uNuv.x * 0.11, 0.0); float v = 0.0, k = 0.5; for (int i = 0; i < 5; i++) { v += k * mancha(p); p = p * 2.03 + 7.1; k *= 0.5; }
  return vec4(uTinta.rgb * (0.82 + 0.36 * smoothstep(0.3, 0.7, v)), uTinta.a * mix(1.0, smoothstep(0.4, 0.6, v), uNuv.z)); }
`;
const CELULAS=`
uniform float uGrade; uniform sampler2D uLivre; uniform vec2 uTam;
vec3 celulas(vec3 c, vec2 p) {
  if (uGrade <= 0.0 || p.x < 0.0 || p.y < 0.0 || p.x >= uTam.x || p.y >= uTam.y) return c;
  vec2 d = fwidth(p), f = abs(fract(p - 0.5) - 0.5) / max(d, vec2(1e-4));
  float linha = 1.0 - min(min(f.x, f.y), 1.0), l = texelFetch(uLivre, ivec2(p), 0).r;
  if (l < 0.5) c = mix(c, vec3(0.75, 0.16, 0.14), 0.42 * uGrade);
  return mix(c, l < 0.5 ? vec3(0.4, 0.05, 0.05) : vec3(1.0), linha * 0.22 * uGrade * clamp(1.5 - max(d.x, d.y) * 4.0, 0.0, 1.0));
}`;
const PROG={
chao:[V + `
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec2 aLuz; layout(location=3) in vec4 aCor;
uniform mat4 uM; out vec2 vUv; out vec2 vLuz; out vec4 vCor; out vec2 vCel; out float vFundo;
void main() { gl_Position = uM * vec4(aPos, 1.0); vFundo = gl_Position.w; vUv = aUv; vLuz = aLuz; vCor = aCor; vCel = vec2(aPos.x, -aPos.z); }`,
F + `in vec2 vUv; in vec2 vLuz; in vec4 vCor; in vec2 vCel; uniform sampler2D uTex; uniform sampler2D uLuz; uniform vec3 uAr;` + NEBLINA + CELULAS + `
void main() { vec4 t = texture(uTex, vUv); if (t.a < 0.5) discard; vec4 l = texture(uLuz, vLuz); sai = vec4(celulas(nevoa(min(t.rgb * vCor.rgb * uAr * l.a + l.rgb, 1.0)), vCel), 1.0); }`],
modelo:[V + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aUv;
layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2;
uniform mat4 uM; uniform vec3 uSol, uAmb, uDif; out vec2 vUv; out vec3 vCor; out float vFundo;
void main() {
  vec4 p = vec4(aPos, 1.0); gl_Position = uM * vec4(dot(i0, p), dot(i1, p), dot(i2, p), 1.0); vFundo = gl_Position.w;
  vec3 n = normalize(vec3(dot(i0.xyz, aNor), dot(i1.xyz, aNor), dot(i2.xyz, aNor)));   // peça espelhada recebe a mesma luz (visto na ponte de Geffen)
  vUv = aUv; vCor = min(uAmb + uDif * max(dot(n, uSol), 0.0), 1.0);
}`,F + `in vec2 vUv; in vec3 vCor; uniform sampler2D uTex; uniform float uCorte; uniform vec3 uAr;
` + NEBLINA + `void main() { vec4 t = texture(uTex, vUv); if (t.a < uCorte) discard; sai = vec4(nevoa(t.rgb * vCor * uAr), t.a); }`],
agua:[V + `layout(location=0) in vec3 aPos; uniform mat4 uM; uniform float uT, uOnda; out vec2 vUv; out float vFundo;
void main() { vec3 p = aPos; p.y += sin(uT + (p.x - p.z) * 0.45) * uOnda; gl_Position = uM * vec4(p, 1.0); vFundo = gl_Position.w; vUv = vec2(aPos.x, -aPos.z) / 10.0; }`,
F + `in vec2 vUv; uniform sampler2D uTex; uniform float uAlfa;
` + NEBLINA + NUVENS + `void main() { vec4 q = nuvens(); sai = vec4(mix(nevoa(texture(uTex, vUv).rgb), q.rgb, q.a), mix(uAlfa, 1.0, q.a)); }`],
vazio:[V + `void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 1.0, 1.0); }`,
F + `uniform vec3 uFundo;
` + NUVENS + `void main() { vec4 q = nuvens(); sai = vec4(mix(uFundo, q.rgb, q.a), 1.0); }`],
sprite:[V + `layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec4 aCor; out vec2 vUv; out vec4 vCor;
void main() { gl_Position = vec4(aPos, 1.0); vUv = aUv; vCor = aCor; }`,
F + `in vec2 vUv; in vec4 vCor; uniform sampler2D uTex; uniform sampler2D uPal; uniform bool uIndice, uSuave;
vec4 pega(ivec2 p) { if (p.x < 0 || p.y < 0) return vec4(0.0); vec4 t = texelFetch(uTex, p, 0);
  if (uIndice) { int i = int(t.r * 255.0 + 0.5); return i == 0 ? vec4(0.0) : vec4(texelFetch(uPal, ivec2(i, 0), 0).rgb, 1.0); } return vec4(t.rgb * t.a, t.a); }
void main() { vec4 c;
  if (uSuave) { vec2 p = vUv - 0.5; ivec2 i = ivec2(floor(p)); vec2 f = fract(p); c = mix(mix(pega(i), pega(i + ivec2(1, 0)), f.x), mix(pega(i + ivec2(0, 1)), pega(i + ivec2(1, 1)), f.x), f.y); }
  else c = pega(ivec2(floor(vUv)));
  if (c.a < 0.01) discard; sai = vec4(c.rgb * vCor.rgb * vCor.a, c.a * vCor.a); }`],
luz:[V + `layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec4 aCor; out vec2 vUv; out vec4 vCor;
void main() { gl_Position = vec4(aPos, 1.0); vUv = aUv; vCor = aCor; }`,
F + `in vec2 vUv; in vec4 vCor; uniform sampler2D uTex; uniform bool uSoma;
void main() { vec4 t = texture(uTex, vUv) * vCor; sai = vec4(t.rgb * t.a, uSoma ? 0.0 : t.a); }`],
};
const QUAD_BYTES=24;
class Cena3D{
constructor(canvas,muda){
const gl=(this.gl=canvas.getContext("webgl2",{antialias:true,alpha:false,powerPreference:"high-performance"}));
if(!gl)throw new Error("Este navegador está sem WebGL 2. Ligue a aceleração gráfica nas configurações dele.");
this.canvas=canvas;this.muda=muda;this.perdido=false;
canvas.addEventListener("webglcontextlost",(e)=>{e.preventDefault();this.perdido=true;});
canvas.addEventListener("webglcontextrestored",()=>{this.perdido=false;this._prepara();if(this.voltou)this.voltou();});
this._prepara();
}
_prepara(){
const gl=this.gl;
this.prog={};
for(const k in PROG)this.prog[k]=this._programa(...PROG[k]);
this.texturas=new Guarda(900,(t)=>t.tex&&gl.deleteTexture(t.tex));
this.aniso=gl.getExtension("EXT_texture_filter_anisotropic");
this.branco=this._textura(1,1,Uint8Array.of(255,255,255,255));this.neutra=this._textura(1,1,Uint8Array.of(0,0,0,255));this.cinza=this._textura(1,1,Uint8Array.of(120,122,118,255));
this.mapa=null;
this.quads={cap:0,n:0,buf:null,f:null,u8:null,vbo:gl.createBuffer(),vao:gl.createVertexArray(),idx:gl.createBuffer(),listas:[]};
gl.bindVertexArray(this.quads.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.quads.vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.quads.idx);
for(const[l,n,t,norm,o]of[[0,3,gl.FLOAT,false,0],[1,2,gl.FLOAT,false,12],[2,4,gl.UNSIGNED_BYTE,true,20]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,norm,QUAD_BYTES,o);}
gl.bindVertexArray(null);
}
_programa(vs,fs){
const gl=this.gl,p=gl.createProgram();
for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(h));
gl.attachShader(p,h);
}
gl.linkProgram(p);
const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;
for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name);}
return{p,u};
}
_textura(w,h,px,o={}){
const gl=this.gl,t=gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
if(o.um)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,h,0,gl.RED,gl.UNSIGNED_BYTE,px);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
const f=o.perto?gl.NEAREST:gl.LINEAR,r=o.repete?gl.REPEAT:gl.CLAMP_TO_EDGE;
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:f);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,r);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,r);
if(o.mip){gl.generateMipmap(gl.TEXTURE_2D);if(this.aniso)gl.texParameterf(gl.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);}
return t;
}
sobeSprite=(s)=>{
const gl=this.gl;
s.texI=s.atlas?this._textura(s.atlas.w,s.atlas.h,s.atlas.px,{um:true,perto:true}):null;
s.texR=s.atlasR?this._textura(s.atlasR.w,s.atlasR.h,s.atlasR.px,{perto:true}):null;
s.texP=this._textura(256,1,s.pal,{perto:true});
s.atlas=s.atlasR=null;
s.solta=()=>{for(const t of[s.texI,s.texR,s.texP])if(t)gl.deleteTexture(t);};
return s;
};
sobePaleta=(p)=>{const gl=this.gl,t=this._textura(256,1,p,{perto:true});return{tex:t,solta:()=>gl.deleteTexture(t)};};
sobeEfeito=(e)=>{
const gl=this.gl,tex=new Map();
for(const{nome,im}of e.texturas)if(im)tex.set(nome,this._textura(im.w,im.h,im.px));
return{fps:e.fps,quadros:e.quadros,camadas:e.camadas,tex,solta:()=>{for(const t of tex.values())gl.deleteTexture(t);}};
};
_texMapa(nome){
let t=this.texturas.pega(nome);
if(!t){
t={tex:null,alfa:false};
this.texturas.poe(nome,t);
const gl=this.gl;
jogo.pede("imagem",{nomes:[nome]}).then((im)=>{
if(!im||gl.isContextLost()||this.texturas.m.get(nome)!==t)return;
t.tex=this._textura(im.w,im.h,im.px,{mip:true,repete:true});t.alfa=!!im.alfa;this.muda();
}).catch(()=>{});
}
return t;
}
soltaMapa(){
const gl=this.gl,m=this.mapa;
if(!m)return;
for(const b of m.bufs)gl.deleteBuffer(b);
for(const v of m.vaos)gl.deleteVertexArray(v);
for(const t of m.texs)gl.deleteTexture(t);
this.mapa=null;
}
sobeMapa(d,g){
const gl=this.gl,m={w:g.w,h:g.h,chao:[],modelos:[],agua:null,bufs:[],vaos:[],texs:[],sol:null};
this.soltaMapa();
const buf=(alvo,dados)=>{const b=gl.createBuffer();m.bufs.push(b);gl.bindBuffer(alvo,b);gl.bufferData(alvo,dados,gl.STATIC_DRAW);return b;};
const vao=()=>{const v=gl.createVertexArray();m.vaos.push(v);gl.bindVertexArray(v);return v;};
const at=(l,n,t,norm,passo,o,div)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,norm,passo,o);if(div)gl.vertexAttribDivisor(l,1);};
const chao=(verts,ind,tex)=>{
const v=vao();buf(gl.ARRAY_BUFFER,verts);
at(0,3,gl.FLOAT,false,VERT_BYTES,0);at(1,2,gl.FLOAT,false,VERT_BYTES,12);at(2,2,gl.UNSIGNED_SHORT,true,VERT_BYTES,20);at(3,4,gl.UNSIGNED_BYTE,true,VERT_BYTES,24);
buf(gl.ELEMENT_ARRAY_BUFFER,ind);
m.chao.push({v,n:ind.length,t:ind.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,tex});
};
m.livre=this._textura(g.w,g.h,g.livre?g.livre.map((x)=>x*255):new Uint8Array(g.w*g.h).fill(255),{um:true,perto:true});m.texs.push(m.livre);
if(d&&d.malhas){
m.luz=this._textura(d.luz.w,d.luz.h,d.luz.px);m.texs.push(m.luz);m.sol=d.sol;m.tinge=d.tinge;m.sombra=d.sombra;
for(const q of d.malhas)chao(q.verts,q.ind,"data\\texture\\" + q.tex);
for(const q of d.modelos){
const v=vao();buf(gl.ARRAY_BUFFER,q.verts);
at(0,3,gl.FLOAT,false,MODELO_BYTES,0);at(1,3,gl.BYTE,true,MODELO_BYTES,12);at(2,2,gl.FLOAT,false,MODELO_BYTES,16);
buf(gl.ARRAY_BUFFER,q.inst);
for(let i=0;i<3;i++)at(3 + i,4,gl.FLOAT,false,48,i*16,true);
m.modelos.push({v,n:q.inst.length / 12,partes:q.partes.map((p)=>({...p,tex:"data\\texture\\" + p.tex}))});
}
if(d.agua){const v=vao();buf(gl.ARRAY_BUFFER,d.agua.pos);at(0,3,gl.FLOAT,false,12,0);m.agua={v,n:d.agua.pos.length / 3,...d.agua,pos:null};}
}else{
const b=new ArrayBuffer(VERT_BYTES*4),f=new Float32Array(b),u=new Uint8Array(b);
[[0,0],[g.w,0],[0,g.h],[g.w,g.h]].forEach(([x,y],i)=>{f[i*7]=x;f[i*7 + 2]=-y;u.set([92,99,92,255],i*VERT_BYTES + 24);});
chao(new Uint8Array(b),Uint16Array.of(0,1,2,2,1,3),null);
m.liso=true;
}
gl.bindVertexArray(null);
this.mapa=m;
}
corEm(x,y){
const q=this.mapa&&this.mapa.tinge,k=this._sombraEm(x,y);
if(!q)return[k,k,k];
const u=(x + 0.5)/ 2 - 0.5,v=(y + 0.5)/ 2 - 0.5,x0=Math.floor(u),y0=Math.floor(v),fx=u - x0,fy=v - y0,out=[0,0,0];
for(let j=0;j<2;j++)for(let i=0;i<2;i++){
const o=(Math.max(0,Math.min(q.h - 1,y0 + j))*q.w + Math.max(0,Math.min(q.w - 1,x0 + i)))*3,k=((i?fx:1 - fx)*(j?fy:1 - fy))/ 255;
for(let c=0;c<3;c++)out[c]+=q.px[o + c]*k;
}
return out.map((v)=>v*k);
}
_sombraEm(x,y){
const q=this.mapa&&this.mapa.sombra;
if(!q)return 1;
const x0=Math.floor(x),y0=Math.floor(y),fx=x - x0,fy=y - y0,em=(i,j)=>q.px[Math.max(0,Math.min(q.h - 1,j))*q.w + Math.max(0,Math.min(q.w - 1,i))];
return((em(x0,y0)*(1 - fx)+ em(x0 + 1,y0)*fx)*(1 - fy)+(em(x0,y0 + 1)*(1 - fx)+ em(x0 + 1,y0 + 1)*fx)*fy)/ 255;
}
tamanho(w,h){if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}}
fundo(M,o){
const gl=this.gl,m=this.mapa,P=this.prog,tex=(u,t)=>{gl.activeTexture(gl.TEXTURE0 + u);gl.bindTexture(gl.TEXTURE_2D,t);};
this.M=M;
gl.viewport(0,0,this.canvas.width,this.canvas.height);
gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
gl.clearColor(...o.cor,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
const nuvens=(u)=>{gl.uniform4fv(u.uTinta,o.tinta||[0,0,0,0]);gl.uniform3f(u.uNuv,(o.t%600000)/ 1000,this.canvas.height,o.buracos||0);};
if(o.tinta){gl.useProgram(P.vazio.p);nuvens(P.vazio.u);gl.uniform3fv(P.vazio.u.uFundo,o.cor);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);}
if(!m)return;
const nb=o.neblina,nevoa=(u)=>{gl.uniform2f(u.uNeb,nb?nb.de:0,nb?nb.ate:0);if(nb)gl.uniform3fv(u.uNebCor,nb.cor);};
const ar=!m.sol?[1,1,1]:o.noite?arDeNoite(m.sol,o.noite):m.sol.ar;
gl.useProgram(P.chao.p);nevoa(P.chao.u);gl.uniform3fv(P.chao.u.uAr,ar);
gl.uniformMatrix4fv(P.chao.u.uM,false,M);gl.uniform1i(P.chao.u.uTex,0);gl.uniform1i(P.chao.u.uLuz,1);gl.uniform1i(P.chao.u.uLivre,2);
gl.uniform1f(P.chao.u.uGrade,m.liso?1:o.grade||0);gl.uniform2f(P.chao.u.uTam,m.w,m.h);
tex(2,m.livre);tex(1,m.luz||this.neutra);
for(const c of m.chao){tex(0,c.tex?this._texMapa(c.tex).tex||this.cinza:this.branco);gl.bindVertexArray(c.v);gl.drawElements(gl.TRIANGLES,c.n,c.t,0);}
if(m.modelos.length&&o.modelos!==false){
gl.useProgram(P.modelo.p);nevoa(P.modelo.u);gl.uniform3fv(P.modelo.u.uAr,ar);
const u=P.modelo.u;
gl.uniformMatrix4fv(u.uM,false,M);gl.uniform1i(u.uTex,0);gl.uniform3fv(u.uSol,m.sol.dir);gl.uniform3fv(u.uAmb,m.sol.amb);gl.uniform3fv(u.uDif,m.sol.dif);gl.uniform1f(u.uCorte,0.5);
const finas=[];
for(const q of m.modelos){
gl.bindVertexArray(q.v);
for(const p of q.partes){const t=this._texMapa(p.tex);if(t.alfa){finas.push([q,p,t]);continue;}tex(0,t.tex||this.cinza);gl.drawArraysInstanced(gl.TRIANGLES,p.ini,p.n,q.n);}
}
if(finas.length){
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(u.uCorte,0.08);
for(const[q,p,t]of finas){gl.bindVertexArray(q.v);tex(0,t.tex);gl.drawArraysInstanced(gl.TRIANGLES,p.ini,p.n,q.n);}
gl.disable(gl.BLEND);
}
}
const a=m.agua;
if(a){
const q=Math.floor(o.t /(Math.max(1,a.anim)*66))%32,t=this._texMapa("data\\texture\\워터\\water" + a.tipo + String(q&~1).padStart(2,"0")+ ".jpg").tex||a.ult;
if(t){
a.ult=t;
gl.useProgram(P.agua.p);nevoa(P.agua.u);gl.uniformMatrix4fv(P.agua.u.uM,false,M);gl.uniform1i(P.agua.u.uTex,0);gl.uniform1f(P.agua.u.uT,((o.t / 1000)*a.vel*30*Math.PI)/ 180);gl.uniform1f(P.agua.u.uOnda,a.onda);nuvens(P.agua.u);
const lava=a.tipo===4||a.tipo===6;gl.uniform1f(P.agua.u.uAlfa,lava?1:0.56);
if(!lava){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
gl.depthMask(false);tex(0,t);gl.bindVertexArray(a.v);gl.drawArrays(gl.TRIANGLES,0,a.n);gl.depthMask(true);gl.disable(gl.BLEND);
}
}
gl.bindVertexArray(null);
}
comecaQuads(){this.quads.n=0;this.quads.listas.length=0;}
_lugar(prog,tex,pal,soma){
const q=this.quads;
if(q.n + 1>q.cap){
q.cap=Math.max(512,q.cap*2);
const b=new ArrayBuffer(q.cap*4*QUAD_BYTES),nu=new Uint8Array(b);
if(q.u8)nu.set(q.u8);
q.u8=nu;q.f=new Float32Array(b);q.novo=true;
}
const l=q.listas[q.listas.length - 1];
if(l&&l.tex===tex&&l.pal===pal&&l.prog===prog&&l.soma===soma)l.n++;else q.listas.push({prog,tex,pal,soma,ini:q.n,n:1});
return q.n++;
}
_canto(i,k,x,y,z,u,v,r,g,b,a){
const o=(i*4 + k)*6,c=(i*4 + k)*QUAD_BYTES + 20,q=this.quads;
q.f[o]=x;q.f[o + 1]=y;q.f[o + 2]=z;q.f[o + 3]=u;q.f[o + 4]=v;q.u8[c]=r;q.u8[c + 1]=g;q.u8[c + 2]=b;q.u8[c + 3]=a;
}
pincel(e){
const[cr,cg,cb,ca]=e.cor||[1,1,1,1],cx=e.caixa;
return(s,rgba,pal,ax,ay,w,h,x,y,sx,sy,esp,giro,r,g,b,a)=>{
const tex=rgba?s.texR:s.texI;
if(!tex)return;
const i=this._lugar(rgba?1:0,tex,rgba?null:pal?pal.tex:s.texP,!!e.soma),hw=(w*sx)/ 2,hh=(h*sy)/ 2,t=(giro*Math.PI)/ 180,c=giro?Math.cos(t):1,n=giro?Math.sin(t):0;
for(let k=0;k<4;k++){
const u=k&1,v=k>>1,px=(u?hw:-hw),py=v?hh:-hh,X=x + px*c - py*n,Y=y + px*n + py*c;
if(cx){if(X<cx[0])cx[0]=X;if(X>cx[2])cx[2]=X;if(Y<cx[1])cx[1]=Y;if(Y>cx[3])cx[3]=Y;}
this._canto(i,k,e.x + X*e.ex,e.y - Y*e.ey,e.z,ax +(u!==(esp?1:0)?w:0),ay +(v?h:0),r*cr,g*cg,b*cb,a*ca);
}
};
}
pincelLuz(e){
return(tex,soma,q,cor)=>{
const i=this._lugar(2,tex,null,soma),O=[0,1,3,2];
for(let k=0;k<4;k++){const j=O[k];this._canto(i,k,e.x + q[j*2]*e.ex,e.y - q[j*2 + 1]*e.ey,e.z,k&1,k>>1,...cor);}
};
}
terminaQuads(suave){
const gl=this.gl,q=this.quads,P=this.prog;
if(!q.n)return;
gl.bindVertexArray(q.vao);gl.bindBuffer(gl.ARRAY_BUFFER,q.vbo);
if(q.novo){
const ix=new Uint32Array(q.cap*6);
for(let i=0,k=0;i<q.cap;i++){const b=i*4;ix[k++]=b;ix[k++]=b + 1;ix[k++]=b + 2;ix[k++]=b + 2;ix[k++]=b + 1;ix[k++]=b + 3;}
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bufferData(gl.ARRAY_BUFFER,q.u8.byteLength,gl.DYNAMIC_DRAW);q.novo=false;
}
gl.bufferSubData(gl.ARRAY_BUFFER,0,q.u8.subarray(0,q.n*4*QUAD_BYTES));
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
let ant=-1;
for(const l of q.listas){
const p=l.prog===2?P.luz:P.sprite;
if(ant!==(l.prog===2?2:0)){gl.useProgram(p.p);gl.uniform1i(p.u.uTex,0);if(l.prog!==2){gl.uniform1i(p.u.uPal,1);gl.uniform1i(p.u.uSuave,suave?1:0);}ant=l.prog===2?2:0;}
if(l.prog===2)gl.uniform1i(p.u.uSoma,l.soma?1:0);else gl.uniform1i(p.u.uIndice,l.prog===0?1:0);
if(l.pal){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,l.pal);}
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,l.tex);
gl.blendFunc(gl.ONE,l.soma&&l.prog!==2?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);
gl.drawElements(gl.TRIANGLES,l.n*6,gl.UNSIGNED_INT,l.ini*24);
}
gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
}
}
return{perspectiva,olhar,vezes,Cena3D};
})();
const m_bonecos=(()=>{
const{jogo,Guarda}=m_jogo;
const{CAMADA_N,CHAVE_N}=m_formatos;
const{jaTem}=m_dados;
const PARADO=0,ANDANDO=1,SENTADO=2,PEGANDO=3,GUARDA=4,ATACANDO=5,FERIDO=6,CAIDO=8,ATAQUE2=10,ATAQUE3=11,CONJURANDO=12;
const HUMANO="data\\sprite\\인간족\\",DORAM="data\\sprite\\도람족\\",ACESS="data\\sprite\\악세사리\\",CAPA="data\\sprite\\로브\\",
ESCUDO="data\\sprite\\방패\\",PAL="data\\palette\\",PAL_DORAM=PAL + "도람족\\",SEXO=["여","남"];
const ROUPA_DORAM={summoner:"묘족",cart_summoner:"고양이카트"};
const ESCUDO_NOME={1:"_가드",2:"_버클러",3:"_쉴드",4:"_미러쉴드"};
const CAMADA_PADRAO={meio:100,topo:200,baixo:300},CAMADA_CAPA=400;
const SEM_CABECA="_c_dullahan_mask";
const par=(base,spr2)=>({spr:base + ".spr",act:base + ".act",spr2});
class Estoque{
constructor(sobe,sobePaleta,solta,muda){
this.sobe=sobe;this.sobePaleta=sobePaleta;this.muda=muda;
this.partes=new Guarda(420,solta);this.paletas=new Guarda(300,solta);this.efeitos=new Guarda(40,(e)=>e.solta&&e.solta());
this.lendo=0;
}
limpa(){this.partes.limpa();this.paletas.limpa();this.efeitos.limpa();}
_busca(guarda,k,pede,pronto){
const v=guarda.pega(k);
if(v!==undefined&&!(v&&v.espera))return v;
this.pendente=true;
if(v||!jogo.ligado)return undefined;
guarda.poe(k,{espera:true});
this.lendo++;
pede().then((r)=>guarda.poe(k,r?pronto(r):null)).catch(()=>guarda.poe(k,null)).finally(()=>{this.lendo--;this.muda();});
return undefined;
}
parte(pares){return this._busca(this.partes,pares[0].act,()=>jogo.pede("sprite",{pares}),this.sobe);}
paleta(nome){return this._busca(this.paletas,nome,()=>jogo.pede("paleta",{nome}),this.sobePaleta);}
efeito(nome,pronto){return this._busca(this.efeitos,nome,()=>jogo.pede("efeito",{nome}),pronto);}
}
const CABELO_F=[2,2,4,7,1,5,3,6,12,10,9,11,8],CABELO_M=[2,2,1,7,5,4,3,6,8,9,10,12,11];
function desenhoDoCabelo(n,homem,doram){
if(doram)return n>=1&&n<=10?n:10;
if(!(n>=0&&n<=45))return 13;
const t=homem?CABELO_M:CABELO_F;
return n<t.length?t[n]:n;
}
function partesDoVisual(est,look,opcao=0){
const base=jaTem("base"),vis=jaTem("visuais");
if(!base){est.pendente=true;return null;}
const k=base.classe.get(look.classe)||base.classes[0],sx=SEXO[look.sexo?1:0],raca=k.doram?DORAM:HUMANO;
const montado=k.opcao&&opcao&k.opcao&&k.opcaoSprite,corpoN=montado?k.opcaoSprite:k.corpo,armaN=montado?k.opcaoSprite:k.sprite;
const cam=raca + "몸통\\" + sx + "\\",corpo=est.parte([par(cam + corpoN + "_" + sx),par(cam + k.corpo + "_" + sx),par(cam + k.sprite + "_" + sx),par(HUMANO + "몸통\\" + sx + "\\초보자_" + sx)]);
if(!corpo)return null;
const r={corpo,palCorpo:look.corRoupa?est.paleta((k.doram?PAL_DORAM + "body\\" +(ROUPA_DORAM[corpoN]||corpoN):PAL + "몸\\" + corpoN)+ "_" + sx + "_" + look.corRoupa + ".pal"):null,chapeus:[],capa:null,arma:null,escudo:null,falta:[]};
const cab=desenhoDoCabelo(look.cabelo||1,!!look.sexo,k.doram);
r.cabeca=est.parte([par(raca + "머리통\\" + sx + "\\" + cab + "_" + sx),par(raca + "머리통\\" + sx + "\\1_" + sx)]);
r.palCabeca=look.corCabelo?est.paleta((k.doram?PAL_DORAM:PAL)+ "머리\\머리" + cab + "_" + sx + "_" + look.corCabelo + ".pal"):null;
if(!vis){est.pendente=true;return r;}
const jaFoi=new Set();
for(const t of["meio","topo","baixo"]){
const v=look[t];
if(!v||jaFoi.has(v))continue;
jaFoi.add(v);
const nome=vis.acc.get(v);
if(!nome)continue;
if(nome.toLowerCase()===SEM_CABECA)r.cabeca=null;
const s=est.parte([...(k.doram?[par(ACESS + sx + "_doram\\" + sx + nome)]:[]),par(ACESS + sx + "\\" + sx + nome)]);
if(s)r.chapeus.push([t,v,s]);else if(s===null)r.falta.push(t);
}
if(look.capa){
const nome=vis.capas.get(look.capa),solta=!nome&&vis.acc.get(look.capa);
if(solta){
const s=est.parte([par(ACESS + sx + "\\" + sx + solta)]);
if(s)r.chapeus.push(["baixo",look.capa,s]);else if(s===null)r.falta.push("capa");
}else if(nome){
const junto=CAPA + nome + "\\" + nome +(k.doram?"_doram":"")+ ".spr",ss=[corpoN,armaN];
const s=est.parte(ss.flatMap((j)=>[par(CAPA + nome + "\\" + sx + "\\" + j + "_" + sx,junto),par(CAPA + nome + "\\" + nome + "\\" + sx + "\\" + j + "_" + sx,junto)]));
if(s)r.capa=s;else if(s===null)r.falta.push("capa");
}
}
if(look.arma){
const it=vis.arma.get(look.arma),v=it?it.view:look.arma<100?look.arma:0,pares=[];
for(const q of[v,base.armaBase[v]]){const n=q&&base.armaSprite[q];if(n)pares.push(par(HUMANO + armaN + "\\" + armaN + "_" + sx + n));}
if(pares.length)r.arma=est.parte(pares)||null;
}
if(look.escudo){
const it=vis.escudo.get(look.escudo),v=it?it.view:look.escudo<100?look.escudo:0,n=ESCUDO_NOME[v];
if(v){
const a=ESCUDO + armaN + "\\" + armaN + "_" + sx,b=HUMANO + armaN + "\\" + armaN + "_" + sx;
r.escudo=est.parte([par(a + "_" + v + "_방패"),...(n?[par(a + n),par(a + n + "_방패"),par(b + n)]:[]),par(b + "_" + v + "_방패")])||null;
}
}
return r;
}
function capaPorCima(look,acao,dir,quadro){
const c=jaTem("capas");
if(!c)return dir>=3&&dir<=5;
const i=c.classes[(look.sexo?"M":"F")+ look.classe];
if(i===undefined)return dir!==0&&dir!==1&&dir!==7;
const q=c.tabelas[i][acao*8 + dir];
return!q||!q.includes(quadro);
}
function emOrdem(p,look,acao,dir,quadro){
const vis=jaTem("visuais"),out=[],costas=dir>=3&&dir<=5,cima=p.capa&&capaPorCima(look,acao,dir,quadro);
const hs=p.chapeus.map(([t,v,s])=>{const q=vis&&vis.prio[v];const n=q?(q[1]&&q[1][dir]!==undefined?q[1][dir]:q[0]):null;return[n===null||n===undefined?CAMADA_PADRAO[t]:n,s];}).sort((a,b)=>a[0]- b[0]);
if(p.capa&&!cima)out.push([p.capa,null,false]);
for(const[n,s]of hs)if(n<0)out.push([s,null,true]);
if(p.escudo&&costas)out.push([p.escudo,null,false]);
out.push([p.corpo,p.palCorpo,false]);
if(p.cabeca)out.push([p.cabeca,p.palCabeca,true]);
for(const[n,s]of hs)if(n>=0&&n<=CAMADA_CAPA)out.push([s,null,true]);
if(p.arma)out.push([p.arma,null,false]);
if(p.escudo&&!costas)out.push([p.escudo,null,false]);
if(cima)out.push([p.capa,null,false]);
for(const[n,s]of hs)if(n>CAMADA_CAPA)out.push([s,null,true]);
return out;
}
const nQuadros=(a,i)=>(a.nA?a.acoes[(i%a.nA)+ 1]- a.acoes[i%a.nA]:0);
const ritmoDe=(a,i)=>(a.nA?a.ritmo[i%a.nA]:100);
function quadroDa(a,i,acao,cab,quadro,nCorpo,t){
const n=nQuadros(a,i);
if(n<=1)return 0;
if((acao===PARADO||acao===SENTADO)&&n%3===0){const k=n / 3;return cab*k +(k>1?Math.floor(t / ritmoDe(a,i))%k:0);}
if(acao===PARADO||acao===SENTADO||n!==nCorpo)return Math.floor(t / ritmoDe(a,i))%n;
return quadro%n;
}
function camadas(s,pal,i,q,ox,oy,poe){
const a=s.act,f=a.acoes[i%a.nA]+ q,c=a.cam;
for(let k=a.quadros[f];k<a.quadros[f + 1];k++){
const o=k*CAMADA_N,im=c[o + 2];
if(im<0)continue;
const n=c[o + 11]===1?s.nI + im:im,r=n*4;
if(r + 3>=s.ret.length||!s.ret[r + 2]||(c[o + 11]!==1&&im>=s.nI))continue;
const w=s.ret[r + 2],h=s.ret[r + 3],x=Math.trunc(ox + c[o])-(w&1)/ 2,y=Math.trunc(oy + c[o + 1])-(h&1)/ 2;
poe(s,c[o + 11]===1,pal,s.ret[r],s.ret[r + 1],w,h,x,y,c[o + 8],c[o + 9],c[o + 3]===1,c[o + 10],c[o + 4],c[o + 5],c[o + 6],c[o + 7]);
}
}
function acaoDeAtaque(p){
if(!p.arma)return p.corpo.act.nA>88&&nQuadros(p.corpo.act,ATAQUE2*8)>1?ATAQUE2:ATACANDO;
if(p.arma.golpe!==undefined)return p.arma.golpe;
const a=p.arma.act;
let melhor=ATACANDO,q=-1;
for(const x of[ATAQUE2,ATAQUE3,ATACANDO]){
if(x*8>=a.nA)continue;
let n=0;
for(let f=a.acoes[x*8];f<a.acoes[x*8 + 1];f++)for(let k=a.quadros[f];k<a.quadros[f + 1];k++)if(a.cam[k*CAMADA_N + 2]>=0)n++;
if(n>q){q=n;melhor=x;}
}
return(p.arma.golpe=melhor);
}
const linha=(...ids)=>new Set(ids),MONGE=linha(15,4016,4077,4262,4073,4258),NINJA=linha(25,4211,4212,4304,4305),PISTOLA=linha(24,4215,4306),GUARDIA=linha(14,4015,19,4020,20,4021,4046,4047,4239,4302);
function fimDaConjuracao(classe){
const b=jaTem("base"),k=b&&b.classe.get(classe);
if(k&&k.doram)return{acao:ATAQUE2};
if(MONGE.has(classe))return{acao:CONJURANDO,de:0,ate:0,golpeia:true};
if(NINJA.has(classe))return{acao:CONJURANDO,de:2,ate:5};
if(PISTOLA.has(classe))return{acao:CONJURANDO,de:0,ate:3,golpeia:true};
if(GUARDIA.has(classe))return{acao:GUARDA,golpeia:true};
return{acao:CONJURANDO};
}
function desenhaPersonagem(est,look,opcao,e,poe){
const p=partesDoVisual(est,look,opcao);
if(!p)return false;
let acao=e.acao===ATACANDO?acaoDeAtaque(p):e.acao;
const a=p.corpo.act;
if(e.faz!==undefined){
const m=acao*8 + e.dir,ate=Math.min(nQuadros(a,m)- 1,e.ate??1e9),de=Math.min(ate,e.de||0);
if(ate<0||e.faz>=Math.max(400,(ate - de + 1)*ritmoDe(a,m)))acao=PARADO;
}
const i=acao*8 + e.dir,n=Math.max(1,nQuadros(a,i));
let q=0;
if(acao===PARADO||acao===SENTADO)q=quadroDa(a,i,acao,e.cab,0,n,e.t);
else if(acao===ANDANDO)q=Math.floor(e.desde / Math.max(20,(ritmoDe(a,i)*Math.max(40,Math.min(400,e.passo)))/ 150))%n;
else if(e.faz!==undefined)q=Math.min(n - 1,e.ate??1e9,(e.de||0)+ Math.floor(e.faz / ritmoDe(a,i)));
else if(e.prog!==undefined)q=Math.min(n - 1,Math.floor(e.prog*n));
else q=Math.floor(e.t / ritmoDe(a,i))%n;
const f=a.acoes[i%a.nA]+ q,ax=a.anc[f*2],ay=a.anc[f*2 + 1];
for(const[s,pal,preso]of emOrdem(p,look,acao,e.dir,q)){
const b=s.act;
if(!nQuadros(b,i)||(e.so&&!preso))continue;
const qq=s===p.corpo?q:quadroDa(b,i,acao,e.cab,q,n,e.t),g=b.acoes[i%b.nA]+ qq;
let ox=0,oy=0;
if(preso&&ax===ax&&b.anc[g*2]===b.anc[g*2]){ox=ax - b.anc[g*2];oy=ay - b.anc[g*2 + 1];}
camadas(s,pal,i,qq,ox,oy,poe);
}
return true;
}
function desenhaBicho(est,alvo,e,poe){
const s=est.parte([par("data\\sprite\\" + alvo.pasta + "\\" + alvo.sprite)]);
if(!s)return s===null?null:false;
const a=s.act,i=Math.min(e.acao*8 + e.dir,a.nA<=8?e.dir%Math.max(1,a.nA):1e9),n=Math.max(1,nQuadros(a,i)),r=ritmoDe(a,i);
let q;
if(e.acao===ANDANDO)q=Math.floor(e.desde / r)%n;
else if(e.prog!==undefined)q=Math.min(n - 1,Math.floor(e.prog*n));
else q=Math.floor(e.t / r)%n;
camadas(s,null,i,q,0,0,poe);
return true;
}
function desenhaSolto(est,caminho,acao,t,poe,umaVez){
const s=est.parte([par(caminho)]);
if(!s)return false;
const n=Math.max(1,nQuadros(s.act,acao)),q=Math.floor(t / ritmoDe(s.act,acao));
camadas(s,null,acao,umaVez?Math.min(n - 1,q):q%n,0,0,poe);
return true;
}
const acaoEmocao=(n)=>(n<35?{4:5,5:6,6:7,7:8,8:9,9:10,10:12,12:13,13:14,14:4}[n]??n:n - 1);
const acaoIcone=(n)=>(n<6?80 + n:87 + n);
const EMOCOES="data\\sprite\\이팩트\\emotion";
const ACIMA=110,PX_POS=9.6,ACHATA=0.76,SOMA_NAO=6;
function estadoCamada(ch,nT,f,o){
const n=ch.length / CHAVE_N;
let de=-1,para=-1,ult=0,ultBase=0;
for(let i=0;i<n;i++){
const k=i*CHAVE_N,q=ch[k];
if(q<=f){if(ch[k + 1]===0)de=i;else if(ch[k + 1]===1)para=i;}
if(q>ult)ult=q;
if(ch[k + 1]===0&&q>ultBase)ultBase=q;
}
if(de<0||(para<0&&ult<f))return false;
const a=de*CHAVE_N,b=para*CHAVE_N;
o.soma=ch[a + 20]!==SOMA_NAO;
let ani=ch[a + 12];
if(para!==de + 1||ch[b]!==ch[a]){
if(para>=0&&ultBase<=ch[a])return false;
for(let k=0;k<10;k++)o.v[k]=ch[a + 2 + k];
o.giro=ch[a + 15];
for(let k=0;k<4;k++)o.cor[k]=ch[a + 16 + k];
}else{
const d=f - ch[a],tipo=ch[b + 13];
if(tipo===1)ani +=ch[b + 12]*d;else if(tipo===2)ani=Math.min(ani + ch[b + 14]*d,nT - 1);
else if(tipo===3)ani=nT?(ani + ch[b + 14]*d)%nT:0;else if(tipo===4)ani=nT?(((ani - ch[b + 14]*d)%nT)+ nT)%nT:0;else ani=0;
for(let k=0;k<10;k++)o.v[k]=ch[a + 2 + k]+ ch[b + 2 + k]*d;
o.giro=ch[a + 15]+ ch[b + 15]*d;
for(let k=0;k<4;k++)o.cor[k]=ch[a + 16 + k]+ ch[b + 16 + k]*d;
}
o.tex=nT?Math.max(0,Math.min(nT - 1,ani|0||0)):-1;
return o.tex>=0&&o.cor[3]>0.5;
}
const EST={v:new Float32Array(10),cor:new Float32Array(4),giro:0,soma:false,tex:0};
function desenhaAura(ef,info,t,poe){
const f=Math.floor((t*ef.fps)/ 1000)%Math.max(1,ef.quadros),pe=320 - info.posx*PX_POS,sobe=ACIMA + info.pos*PX_POS,q=new Float32Array(8);
for(const c of ef.camadas){
if(!estadoCamada(c.chaves,c.tex.length,f,EST))continue;
const tx=ef.tex.get(c.tex[EST.tex]);
if(!tx)continue;
const g=(-EST.giro*2*Math.PI)/ 1024,co=Math.cos(g),se=Math.sin(g),v=EST.v;
for(let k=0;k<4;k++){const x=v[2 + k],y=v[6 + k];q[k*2]=v[0]+ x*co - y*se - pe;q[k*2 + 1]=ACHATA*(v[1]+ x*se + y*co - 240)- sobe;}
poe(tx,EST.soma,q,EST.cor);
}
}
return{PARADO,ANDANDO,SENTADO,PEGANDO,GUARDA,ATACANDO,FERIDO,CAIDO,ATAQUE2,ATAQUE3,CONJURANDO,Estoque,desenhoDoCabelo,partesDoVisual,fimDaConjuracao,desenhaPersonagem,desenhaBicho,desenhaSolto,acaoEmocao,acaoIcone,EMOCOES,desenhaAura};
})();
const m_palco=(()=>{
const{jogo,imagemDoJogo,iconeItem,ilustracaoDoJogo,placaDoMapa}=m_jogo;
const{jaTem,aoChegar}=m_dados;
const{Cena3D,perspectiva,olhar,vezes}=m_cena3d;
const{Estoque,desenhaPersonagem,desenhaBicho,desenhaSolto,desenhaAura,acaoEmocao,acaoIcone,EMOCOES,PARADO,ANDANDO,SENTADO,PEGANDO,ATACANDO,FERIDO,CAIDO,CONJURANDO,fimDaConjuracao}=m_bonecos;
const{altura,anda,lerGat,mapaLivre,olharDoMapa,DX,DY}=m_mapa;
const{estadoEm,posicaoEm,cameraEm,moradoresDaCena,trilhaParada,noiteEm,ultimoAte,vigente}=m_roteiro;
const{noiteNoMapa}=m_formatos;
const{FOGOS}=m_eventos;
const ABERTURA=15,PX_CELULA=35,RAD=Math.PI / 180;
const FONTE="'Segoe UI', system-ui, -apple-system, Roboto, sans-serif";
const LETRA_JOGO="Verdana, 'DejaVu Sans', " + FONTE;
const CORES_GRUPO=["#e0a63a","#5f9ea0","#b5651d","#7b68ae","#6b8e4e","#8a8a8a"];
const num=(n)=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,".");
const SOB_O_MAPA={592:[88,1,5,0],516:[246,249,253,1]};
const PINTURAS={1003:[0.06,0.08,1],544:[1,0.08,0.06],1065:[1,1,1]};
const TINTAS={congelado:[0.45,0.68,1,1],petrificado:[0.5,0.5,0.52,1],veneno:[0.8,0.55,0.95,1],maldicao:[0.55,0.35,0.4,1]};
function gestoDe(tr,e,t,dir){
const g={dir,cab:e.sentado||!e.anda?e.cab:0,t,desde:e.desde,passo:e.passo,acao:PARADO};
const pc=tr.ator.tipo==="pc"&&!e.mob,parado=tr.status.some((q)=>q.t<=t&&q.fim>t&&(q.cond==="congelado"||q.cond==="petrificado"));
if(!e.vivo){g.acao=pc?CAIDO:4;g.prog=pc?Math.min(0.999,e.caiu / 400):Math.min(0.999,e.caiu / 900);}
else if(e.deitado&&pc){g.acao=CAIDO;g.prog=Math.min(0.999,e.deitou / 400);}
else if(parado)g.t=0;
else if(e.anda)g.acao=ANDANDO;
else if(e.anim){const k=e.anim.tipo;g.prog=Math.min(0.999,(t - e.anim.t)/ e.anim.dur);g.acao=pc?(k==="ferido"?FERIDO:k==="pega"?PEGANDO:ATACANDO):k==="ferido"?3:k==="ataque"||k==="conj"||k==="magia"?2:0;if(!g.acao)delete g.prog;
if(pc&&(k==="conj"||k==="magia")){const f=fimDaConjuracao(e.look.classe);if(k==="conj"||!f.golpeia){Object.assign(g,f);g.faz=t - e.anim.t;delete g.prog;}}}
else if(e.conj){g.acao=pc?CONJURANDO:0;if(pc)g.prog=0;}
else if(e.sentado&&pc)g.acao=SENTADO;
return g;
}
class Palco extends EventTarget{
constructor(caixa){
super();
this.caixa=caixa;
this.c3=document.createElement("canvas");this.c2=document.createElement("canvas");
this.c3.className="tela3";this.c2.className="tela2";this.c2.tabIndex=0;
this.c2.setAttribute("role","application");this.c2.setAttribute("aria-label","Palco: prévia da cena");
caixa.append(this.c3,this.c2);
this.x=this.c2.getContext("2d");
this.cam={dist:300,giro:0,alt:45,x:100,y:100,filme:true};
this.mapas=new Map();this.naPlaca=null;this.nome=null;this.m=null;
this.op={grade:0,nomes:true,caminhos:true,suave:true,letreiro:true};
this.pede=null;this.t=0;this.sim=null;this.proj=null;this.cena=null;this.sel=null;this.caixas=new Map();this.minis=new Map();
try{
this.g3=new Cena3D(this.c3,()=>this.sujo());
this.est=this._estoque();
this.g3.voltou=()=>{this.est=this._estoque();this.naPlaca=null;this.mapas.clear();this.dispatchEvent(new Event("perdeu"));this.sujo();};
}catch(e){this.erro=e.message;this.g3=null;}
new ResizeObserver(()=>this.sujo()).observe(caixa);aoChegar.add(()=>this.sujo());
}
_estoque(){const g=this.g3;return new Estoque(g.sobeSprite,g.sobePaleta,(s)=>s.solta&&s.solta(),()=>this.sujo());}
sujo(){if(!this.pede)this.pede=requestAnimationFrame(()=>{this.pede=null;this.desenha();this._fazMinis();});}
sol(){return(this.g3&&this.g3.mapa&&this.g3.mapa.sol)||null;}
async carrega(nome,conta){
let q=this.mapas.get(nome);
if(q&&(q.real||!jogo.ligado))return q.espera||q.m;
const b=jaTem("base"),k=b&&b.mapa.get(nome),m=mapaLivre(nome,k?k.w:200,k?k.h:200);
q={m,d:null,real:false};
if(!jogo.ligado){this.mapas.set(nome,q);return m;}
q.real=true;
q.espera=jogo.pede("mapa",{nome},conta).then((d)=>{
q.espera=null;
if(d){q.m=lerGat(nome,d.gat);q.d=d;q.erro=d.erro;}else q.falta=true;
for(const[n,o]of this.mapas)if(this.mapas.size>6&&n!==nome&&n!==this.nome&&!o.espera)o.d=null;
return q.m;
}).catch((e)=>{q.espera=null;q.real=false;throw e;});
this.mapas.set(nome,q);
return q.espera;
}
celulas=(nome)=>{const q=this.mapas.get(nome);return q&&!q.espera?q.m:null;};
async mostraMapa(nome,conta){
this.nome=nome;
const m=await this.carrega(nome,conta),q=this.mapas.get(nome);
if(this.nome!==nome)return m;
this.m=m;
if(this.g3&&this.naPlaca!==q){
if(q.real&&!q.d&&!q.falta){this.mapas.delete(nome);return this.mostraMapa(nome,conta);}
this.g3.sobeMapa(q.d&&q.d.malhas?q.d:null,m);this.naPlaca=q;
}
this.sujo();
return m;
}
esqueceMapas(){this.mapas.clear();this.naPlaca=null;}
_matriz(){
const L=this.caixa.clientWidth,A=this.caixa.clientHeight,c=this.cam,d=c.dist / 5,a=c.alt*RAD,g=-c.giro*RAD,h=this.m?-altura(this.m,c.x + 0.5,c.y + 0.5)/ 5:0;
const alvo=[c.x + 0.5,h,-(c.y + 0.5)],de=[alvo[0]+ d*Math.sin(g)*Math.cos(a),h + d*Math.sin(a),alvo[2]+ d*Math.cos(g)*Math.cos(a)];
this.L=L;this.A=A;this.olho=de;this.foco=A /(2*Math.tan((ABERTURA*RAD)/ 2));
const n=Math.hypot(de[0]- alvo[0],de[1]- alvo[1],de[2]- alvo[2]);
this.rumo=[(de[0]- alvo[0])/ n,(de[1]- alvo[1])/ n,(de[2]- alvo[2])/ n];
this.M=vezes(perspectiva(ABERTURA,L / Math.max(1,A),Math.max(1,d*0.2),d + 500),olhar(de,alvo));
return this.M;
}
projeta(x,y,alto=0){
const M=this.M,X=x + 0.5,Y=(this.m?-altura(this.m,x + 0.5,y + 0.5)/ 5:0)+ alto,Z=-(y + 0.5),w=M[3]*X + M[7]*Y + M[11]*Z + M[15];
const px=M[0]*X + M[4]*Y + M[8]*Z + M[12],py=M[1]*X + M[5]*Y + M[9]*Z + M[13],r=this.rumo,k=1.6,X2=X + r[0]*k,Y2=Y + r[1]*k,Z2=Z + r[2]*k;
return[(px / w*0.5 + 0.5)*this.L,(0.5 - py / w*0.5)*this.A,this.foco / w,(M[2]*X2 + M[6]*Y2 + M[10]*Z2 + M[14])/(M[3]*X2 + M[7]*Y2 + M[11]*Z2 + M[15]),w];
}
celulaEm(px,py){
if(!this.M||!this.m)return null;
const t=Math.tan((ABERTURA*RAD)/ 2),nx=(px / this.L)*2 - 1,ny=1 -(py / this.A)*2,r=this.rumo,o=this.olho;
const dl=Math.hypot(r[0],r[2])||1,rx=r[2]/ dl,rz=-r[0]/ dl,ux=r[1]*rz,uy=r[2]*rx - r[0]*rz,uz=-r[1]*rx;
const sx=nx*t*(this.L / this.A),sy=ny*t,d=[-r[0]+ rx*sx + ux*sy,-r[1]+ uy*sy,-r[2]+ rz*sx + uz*sy];
if(d[1]>=-1e-4)return null;
const chao=(k)=>-altura(this.m,o[0]+ d[0]*k,-(o[2]+ d[2]*k))/ 5;
let a=Math.max(0,(o[1]- 60)/ -d[1]),passo=0.4;
const fim=(o[1]+ 80)/ -d[1];
for(;a<fim&&o[1]+ d[1]*a>chao(a);a +=passo);
let b=Math.max(0,a - passo);
for(let i=0;i<12;i++){const c=(a + b)/ 2;if(o[1]+ d[1]*c>chao(c))b=c;else a=c;}
const x=Math.floor(o[0]+ d[0]*a),y=Math.floor(-(o[2]+ d[2]*a));
return x>=0&&y>=0&&x<this.m.w&&y<this.m.h?[x,y]:null;
}
arrasta(dx,dy){
const p=this.projeta(this.cam.x,this.cam.y)[2]||30,g=-this.cam.giro*RAD,a=dx / p,b=dy / p / Math.sin(this.cam.alt*RAD);
this.cam.filme=false;
this.cam.x -=a*Math.cos(g)+ b*Math.sin(g);this.cam.y +=b*Math.cos(g)- a*Math.sin(g);
this._prende();this.sujo();
}
_prende(){if(this.m){this.cam.x=Math.max(0,Math.min(this.m.w - 1,this.cam.x));this.cam.y=Math.max(0,Math.min(this.m.h - 1,this.cam.y));}}
olhaNormal(){this._vira=false;const b=jaTem("base");Object.assign(this.cam,olharDoMapa(b&&b.mapa.get(this.nome)));this.sujo();}
vaiPara(x,y){this.cam.x=x;this.cam.y=y;this._prende();this.sujo();}
zoom(f){
if(this.sim&&ultimoAte(this.sim.angulo,this.t))this.cam.filme=false;
this.cam.dist=Math.max(90,Math.min(1400,this.cam.dist*f));this.sujo();this.dispatchEvent(new Event("olhar"));
}
atorEm(px,py){
let melhor=null,d=1e9;
for(const[id,c]of this.caixas)if(px>=c[0]&&px<=c[2]&&py>=c[1]&&py<=c[3]){const q=Math.hypot(px -(c[0]+ c[2])/ 2,py -(c[1]+ c[3])/ 2);if(q<d){d=q;melhor=id;}}
return melhor;
}
_neblina(){const b=jaTem("base"),k=b&&b.mapa.get(this.nome),n=k&&k.neblina;return n&&this.m&&this.m.livre?{cor:[n[2]>>16,(n[2]>>8)&255,n[2]&255].map((v)=>v / 255),de:(n[0]*1490 + 10)/ 5,ate:(n[1]*1490 + 10)/ 5}:null;}
desenha(){
const L=this.caixa.clientWidth,A=this.caixa.clientHeight;
if(!L||!A)return;
const dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(L*dpr),H=Math.round(A*dpr),x=this.x;
if(this.c2.width!==W||this.c2.height!==H){this.c2.width=W;this.c2.height=H;}
this.dpr=dpr;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,L,A);
const sim=this.sim,t=this.t;
const vira=!!sim&&sim.tela.some((q)=>q.v==="virada"&&q.t<=t&&q.fim>t);
if(vira!==!!this._vira){this._vira=vira;this.cam.giro=(this.cam.giro + 180)%360;}
if(sim&&this.cam.filme){
[this.cam.x,this.cam.y]=cameraEm(this.proj,sim,t);
const g=ultimoAte(sim.angulo,t);
if(g){this.cam.dist=g.dist;this.cam.giro=g.giro;this.cam.alt=g.alt;}
}
const M=this._matriz(),tinta=this._tinta(sim,t),sol=this.sol(),noite=sol&&sim&&sim.mapa.nome===this.nome?noiteEm(sim,t,noiteNoMapa(sol).ms):0;
if(this.g3&&!this.g3.perdido){this.g3.tamanho(W,H);this.g3.fundo(M,{cor:[0.09,0.1,0.11],noite,tinta:tinta&&tinta.cor,buracos:tinta&&tinta.buracos,neblina:this._neblina(),grade:this.op.grade,modelos:this.op.modelos,t});this.g3.comecaQuads();}
this.caixas.clear();
if(!sim||sim.mapa.nome!==this.nome){if(this.g3)this.g3.terminaQuads(this.op.suave);return;}
this._chaoSkills(x,sim,t);
if(this.op.caminhos)this._caminhos(x,sim,t);
const fila=[];
for(const[id,tr]of sim.trilhas){
const e=estadoEm(tr,t);
let alfa=1;
if(!e.visivel){if(id!==this.sel||t>0){if(e.surgiu>400||e.surgiu<0)continue;alfa=1 - e.surgiu / 400;}else alfa=0.35;}
else if(e.surgiu<300)alfa=Math.max(0.2,e.surgiu / 300);
if(!e.vivo&&tr.ator.tipo!=="pc"&&e.caiu>1500)alfa*=Math.max(0,1 -(e.caiu - 1500)/ 4500);
if(e.opcao&0x46)alfa*=0.4;
const tem=(c)=>tr.status.some((q)=>q.cond===c&&q.t<=t&&q.fim>t);
if(tem("transparente"))alfa*=0.18;
const p=this.projeta(e.x,e.y,e.alto),sobe=tem("flutuando")?p[2]*2.1:0;
fila.push({id,tr,e,p:sobe?[p[0],p[1]- sobe,...p.slice(2)]:p,chao:p,alfa,soCabeca:tem("cabeca")});
}
const mo=jaTem("moradores");
if(mo&&this.cena)for(const m of moradoresDaCena(this.proj,this.cena,mo.de(this.nome))){
const p=this.projeta(m.x,m.y);
if(p[0]<-150||p[0]>L + 150||p[1]<-100||p[1]>A + 250)continue;
const tr=trilhaParada(m);if(!this._bicho(tr.ator))continue;
fila.push({id:null,tr,e:estadoEm(tr,t),p,alfa:1});
}
fila.sort((a,b)=>b.p[4]- a.p[4]);
this._itens(x,sim,t);
if(this.sel){const f=fila.find((q)=>q.id===this.sel);if(f)this._anel(x,f.e.x,f.e.y,0.62,"#ffd24a",2);}
for(const f of fila){try{this._ator(f,t);}catch(e){console.warn(e);}}
if(this.g3)this.g3.terminaQuads(this.op.suave);
for(const f of fila)if(f.id)this._extras(x,f,t);
for(const f of fila)if(f.id)this._numeros(x,f,t);
this._cenaNaTela(x,sim,t,L,A);
if(this.depois)this.depois(x);
}
_dirTela(d){return((4 - d - Math.round(this.cam.giro / 45))%8 + 8)%8;}
_ator(f,t){
const{tr,e,p}=f,a=tr.ator,s=p[2]/ PX_CELULA,caixa=[-14,-70,14,4];
let feito=false,tam=e.tam;
if(this.g3&&jogo.ligado){
let cor=[1,1,1,f.alfa];
for(const st of tr.status)if(st.cond&&TINTAS[st.cond]&&st.t<=t&&st.fim>t)cor=[...TINTAS[st.cond].slice(0,3),f.alfa];
const luz=this.g3.corEm(e.x,e.y);cor=cor.map((v,i)=>(i<3?v*luz[i]:v));
const lugar={x:(p[0]/ this.L)*2 - 1,y:1 -(p[1]/ this.A)*2,z:p[3],ex:(s*2)/ this.L,ey:(s*2)/ this.A,cor},dir=this._dirTela(e.dir);
const pc=a.tipo==="pc"&&!e.mob,g=gestoDe(tr,e,t,dir);if(f.soCabeca)g.so="cabeca";
const sombra=this.g3.pincel({...lugar,y:1 -((f.chao||p)[1]/ this.A)*2,cor:[1,1,1,0.45*f.alfa]});
if(e.vivo&&!e.sentado&&!e.deitado)desenhaSolto(this.est,"data\\sprite\\shadow",0,0,sombra);
const base=jaTem("base"),aur=e.vivo?(ultimoAte(tr.aura,t)||{v:[]}).v:[],pinta=(atras)=>{
for(const n of aur){
const i=base&&base.chapeuId.get(n);
if(!i||!i.arquivo||i.atras!==atras)continue;
const ef=this.est.efeito(i.arquivo,this.g3.sobeEfeito);
if(ef)desenhaAura(ef,i,t,this.g3.pincelLuz(lugar));
}
};
pinta(true);
const b=pc?null:this._bicho(a,e.mob);
if(b&&b.tam)tam*=b.tam;
const dele={...lugar,ex:lugar.ex*tam,ey:lugar.ey*tam,caixa},pinta2=b&&e.vivo&&PINTURAS[b.fx];
const corpo=(pincel)=>(pc?desenhaPersonagem(this.est,e.look,e.opcao,g,pincel):b&&b.sprite?desenhaBicho(this.est,b,g,pincel):null);
if(tr.status.some((q)=>q.cond==="sombra"&&q.t<=t&&q.fim>t))feito=true;
else feito=corpo(this.g3.pincel(dele));
if(pinta2&&feito&&caixa[3]!==caixa[1]&&!tr.status.some((q)=>q.cond==="sombra"&&q.t<=t&&q.fim>t))corpo(this.g3.pincel({...dele,soma:true,cor:[...pinta2.map((v,i)=>v*cor[i]),f.alfa]}));
pinta(false);
const emo=ultimoAte(tr.emote,t),ic=vigente(tr.icone,t),alto={...lugar,y:lugar.y + lugar.ey*Math.min(130,Math.max(70,-caixa[1]+ 8)),cor:[1,1,1,1]};
if(emo&&t - emo.t<2200)desenhaSolto(this.est,EMOCOES,acaoEmocao(emo.n),t - emo.t,this.g3.pincel(alto),true);
else if(ic)desenhaSolto(this.est,EMOCOES,acaoIcone(ic.n),t - ic.t,this.g3.pincel(alto));
}
if(!feito&&f.id)this._boneco(this.x,a,p,s*tam,f.alfa,e);
f.topo=Math.min(-60,caixa[1]);
const k=s*tam;if(f.id)this.caixas.set(f.id,[p[0]+ Math.min(-14,caixa[0])*k,p[1]+ caixa[1]*k,p[0]+ Math.max(14,caixa[2])*k,p[1]+ Math.max(6,caixa[3])*k]);
}
_bicho(a,mob){
const ms=jaTem("monstros"),ns=jaTem("npcs");
if(mob)return ms&&ms.id.get(mob);
return a.tipo==="mob"?ms&&ms.id.get(a.classe):(ns&&ns.id.get(a.classe))||(ms&&ms.id.get(a.classe));
}
_boneco(x,a,p,s,alfa,e){
const b=jaTem("base"),k=a.tipo==="pc"&&b?b.classe.get(a.classe):null,cor=a.tipo==="mob"?"#b5483a":a.tipo==="npc"?"#4d7ea8":CORES_GRUPO[k?k.grupo:0],r=15*s,h=(e.vivo&&!e.deitado?(e.sentado?38:58):14)*s,d=this._dirTela(e.dir)*45*RAD;
x.save();x.globalAlpha=alfa;x.translate(p[0],p[1]);
x.fillStyle="rgba(0,0,0,.35)";x.beginPath();x.ellipse(0,0,r*1.15,r*0.6,0,0,7);x.fill();
x.fillStyle=cor;x.strokeStyle="rgba(0,0,0,.55)";x.lineWidth=1.5;
x.beginPath();x.moveTo(-r,0);x.lineTo(-r*0.62,-h + r);x.arc(0,-h + r,r*0.62,Math.PI,0);x.lineTo(r,0);x.closePath();x.fill();x.stroke();
x.fillStyle="#fff";x.font="600 " + Math.round(13*s)+ "px " + FONTE;x.textAlign="center";x.textBaseline="middle";x.fillText((a.nome||"?").trim().charAt(0).toUpperCase(),0,-h*0.4);
x.fillStyle="rgba(255,255,255,.9)";x.beginPath();x.arc(-Math.sin(d)*r*1.2,Math.cos(d)*r*0.65,3*s,0,7);x.fill();
x.restore();
}
_texto(x,s,px,py,o={}){
x.font=(o.peso||500)+ " " +(o.tam||12)+ "px " + FONTE;x.textAlign=o.al||"center";x.textBaseline=o.base||"alphabetic";x.lineJoin="round";
x.strokeStyle=o.borda||"rgba(0,0,0,.8)";x.lineWidth=o.grosso||3;x.strokeText(s,px,py);x.fillStyle=o.cor||"#fff";x.fillText(s,px,py);
}
_quebra(x,s,larg){
const out=[];
for(const par of String(s).split("\n")){
let l="";
for(const p of par.split(" ")){const q=l?l + " " + p:p;if(l&&x.measureText(q).width>larg){out.push(l);l=p;}else l=q;}
out.push(l);
}
return out;
}
_balao(x,s,cx,base,o={}){
x.font=(o.peso||500)+ " " +(o.tam||12.5)+ "px " + FONTE;
const ls=this._quebra(x,s,o.larg||220),w=Math.max(...ls.map((l)=>x.measureText(l).width))+ 16,h=ls.length*17 + 8,e=Math.max(4,Math.min(this.L - w - 4,cx - w / 2)),y=Math.max(4,base - h);
x.fillStyle=o.fundo||"rgba(8,9,11,.78)";x.beginPath();x.roundRect(e,y,w,h,5);x.fill();
if(o.borda){x.strokeStyle=o.borda;x.lineWidth=1;x.stroke();}
x.fillStyle=o.cor||"#fff";x.textAlign="left";x.textBaseline="middle";
ls.forEach((l,i)=>x.fillText(l,e + 8,y + 4 + 8.5 + i*17));
return y;
}
_grito(x,nome,cx,alto){
const s=nome + " !!";x.font="500 11px " + FONTE;const w=x.measureText(s).width + 10;
x.fillStyle="rgba(60,60,62,.72)";x.fillRect(cx - w / 2,alto - 13,w,17);x.fillStyle="#fff";x.textAlign="center";x.textBaseline="alphabetic";x.fillText(s,cx,alto - 1);
return alto - 20;
}
_titulo(x,s){
x.font="500 11px " + FONTE;if(x.measureText(s).width<=105)return s;
let q=s;while(q.length>1&&x.measureText(q + "...").width>105)q=q.slice(0,-1);
return q + "...";
}
_extras(x,f,t){
const{tr,e,p}=f,a=tr.ator,s=p[2]/ PX_CELULA,[cx,cy]=p;
if(cx<-200||cy<-200||cx>this.L + 200||cy>this.A + 300)return;
let alto=cy +(f.topo||-70)*s - 6;
const eu=this.proj.gravador.modo!=="livre"&&a.id===this.proj.gravador.ator,pe=(f.chao||p)[1]+(eu?7*s:0);
if(this.op.nomes){
this._texto(x,a.nome||"(sem nome)",cx,pe + 20,{cor:a.tipo==="mob"?"#ffc9c2":a.tipo==="npc"?"#a9d4ff":"#fff"});
if(a.tipo==="pc"&&a.cla)this._texto(x,a.cla +(a.cargo?" [" + a.cargo + "]":""),cx,pe + 35,{tam:11,cor:"#dfe6ee"});
}
const hp=ultimoAte(tr.hp,t);
if(hp&&!eu&&(e.vivo||a.tipo==="pc"))this._barrinha(x,cx,cy + 7*s,hp.v,a.tipo==="pc"?"#10ef21":"#ff00e7");
if(eu)this._barrinha(x,cx,cy + 7*s,e.vivo?(hp?hp.v:100):0,"#10ef21","#1863de");
const cj=e.conj,br=vigente(tr.barra,t);
if(cj||br){
const q=cj?(t - cj.t)/ cj.ms:(t - br.t)/(br.fim - br.t),w=60;
x.fillStyle="rgba(0,0,0,.75)";x.fillRect(cx - w / 2 - 1,alto - 6,w + 2,7);x.fillStyle="#10ef21";x.fillRect(cx - w / 2,alto - 5,w*q,5);alto -=10;
if(cj){if(cj.x!==null)this._anel(x,cj.x,cj.y,cj.raio + 0.5,"#ffe9a0",2,(t / 900)%1);alto=this._grito(x,cj.nome,cx,alto);}
}
const us=ultimoAte(tr.usa,t);
if(us&&us.nome&&!cj&&t - us.t<5000)alto=this._grito(x,us.nome,cx,alto);
if(us&&us.item&&t - us.t<1000){
const its=jaTem("itens"),it=its&&its.id.get(us.item),q=this._icone(it&&it.icone);
if(q)x.drawImage(q,cx - 12,alto - 24 -(t - us.t)*0.02);else this._texto(x,it?it.nome:"Item " + us.item,cx,alto,{cor:"#bdf0c0"});
alto -=28;
}
const st=tr.status.filter((q)=>q.t<=t&&q.fim>t&&q.nome);
if(st.length&&this.op.nomes){const s2=st.slice(-3).map((q)=>q.nome).join(" · ")+(st.length>3?" +" +(st.length - 3):"");this._texto(x,s2,cx,pe +(a.cla?49:35),{tam:10.5,cor:"#b9e3c6"});}
const ic=vigente(tr.icone,t);
if(ic&&jogo.ligado&&this.g3)alto -=40;else if(ic){this._texto(x,ic.n===6?"Clique!":ic.n%2?"?":"!",cx,alto - 4,{tam:30,peso:800,cor:["#ffd93a","#ffd93a","#ff9a3a","#ff9a3a","#7ddc5a","#7ddc5a","#fff","#5aa0ff","#4fae6a","#b06cff","#ff9ac0"][ic.n]||"#ffd93a",grosso:5});alto -=36;}
const pl=vigente(tr.placa,t);
if(pl)alto=this._balao(x,this._titulo(x,pl.texto),cx,alto,pl.tipo==="loja"?{fundo:"#f3e2b5",cor:"#3a2c10",borda:"#a2802f"}:{fundo:"#fff",cor:"#222",borda:"#7c8aa0"})- 4;
const fl=ultimoAte(tr.fala,t);
if(fl&&t<fl.fim)alto=this._balao(x,(fl.semNome?"":a.nome + " : ")+ fl.texto,cx,alto)- 4;
for(let i=tr.fx.length - 1;i>=0;i--){
const q=tr.fx[i],d=t - q.t;
if(d<0)continue;
if(t<q.fim&&d>900){const p=0.5 + 0.5*Math.sin(t / 350);x.save();x.globalAlpha=Math.min(1,(d - 900)/ 600)*(0.35 + 0.3*p);x.strokeStyle="#ffe48a";x.lineWidth=2;x.beginPath();x.ellipse(cx,cy,(20 + 2*p)*s,(9 + p)*s,0,0,7);x.stroke();x.restore();}
if(d>1600)continue;
const b=jaTem("base"),nome=q.nome||(b&&b.efeito.get(q.n)||{nome:"Efeito " + q.n}).nome,k=d / 1600,r=(14 + 46*Math.sqrt(k))*s,y=cy - 30*s;
x.save();x.globalAlpha=1 - k;x.strokeStyle="#ffe48a";x.lineWidth=3*(1 - k)+ 1;x.beginPath();x.ellipse(cx,y,r,r*0.8,0,0,7);x.stroke();
for(let j=0;j<8;j++){const g=j*0.785 + k*2;x.beginPath();x.arc(cx + Math.cos(g)*r,y + Math.sin(g)*r*0.8,2.4*(1 - k)+ 0.6,0,7);x.fillStyle="#fff3c4";x.fill();}
x.restore();
this._texto(x,nome,cx,y - r*0.8 - 6,{tam:11,cor:"#ffe48a"});
}
const es=ultimoAte(tr.esferas,t);
if(es&&es.v&&e.vivo)for(let i=0;i<es.v;i++){const g=t / 500 +(i*2*Math.PI)/ es.v,r=26*s;x.beginPath();x.arc(cx + Math.cos(g)*r,cy - 34*s + Math.sin(g)*r*0.45,4*s,0,7);x.fillStyle="#7fd2ff";x.fill();x.strokeStyle="#eafaff";x.lineWidth=1;x.stroke();}
}
_numeros(x,f,t){
const[cx,cy,pc]=f.p,s=pc / PX_CELULA,topo=cy - 55*s;
for(let i=f.tr.num.length - 1;i>=0;i--){
const n=f.tr.num[i],d=t - n.t;
if(d>1500 + n.vezes*200){if(d>20000)break;continue;}
if(d<0)continue;
const cura=n.tipo==="cura",cor=cura?"#5dea6b":n.tipo==="crit"?"#ffd83a":f.tr.ator.tipo==="pc"?"#f03a30":"#fff";
if(n.tipo==="erro"||n.tipo==="sorte"){if(d<900)this._texto(x,n.tipo==="sorte"?"Sorte!":"Errou",cx + d*0.03,topo - d*0.05,{tam:16,peso:800,cor:n.tipo==="sorte"?"#9fe08a":"#ff8a8a"});continue;}
const v=Math.min(n.vezes,12),parte=n.v / n.vezes;
for(let k=0;k<v;k++){
const q=d - k*200;
if(q<0||q>900)continue;
const z=q / 900;
x.save();x.globalAlpha=1 - z*z;this._texto(x,String(Math.round(parte)),cx +(cura?0:q*0.045),topo - Math.sin(Math.min(1,z*1.6)*1.57)*34 -(cura?q*0.03:0),{tam:Math.max(12,(n.tipo==="crit"?26:22)*(1 - z*0.35)),peso:800,cor,grosso:4});x.restore();
}
if(n.vezes>1)this._texto(x,String(Math.round(parte*Math.min(n.vezes,Math.floor(d / 200)+ 1))),cx,topo - 46*Math.min(1,s),{tam:24,peso:800,cor:"#ffd83a",grosso:5});
}
}
_anel(x,cx,cy,r,cor,grosso,giro){
x.beginPath();
for(let i=0;i<=28;i++){const g=(i / 28)*2*Math.PI,p=this.projeta(cx + Math.cos(g)*r,cy + Math.sin(g)*r);if(i)x.lineTo(p[0],p[1]);else x.moveTo(p[0],p[1]);}
x.strokeStyle="rgba(0,0,0,.45)";x.lineWidth=grosso + 2;x.stroke();x.strokeStyle=cor;x.lineWidth=grosso;
if(giro!==undefined){x.setLineDash([8,6]);x.lineDashOffset=-giro*42;}
x.stroke();x.setLineDash([]);
}
_celula(x,cx,cy,cor,borda){
x.beginPath();
for(const[a,b]of[[-0.5,-0.5],[0.5,-0.5],[0.5,0.5],[-0.5,0.5]]){const p=this.projeta(cx + a*0.98,cy + b*0.98);x.lineTo(p[0],p[1]);}
x.closePath();
if(cor){x.fillStyle=cor;x.fill();}
if(borda){x.strokeStyle=borda;x.lineWidth=1.5;x.stroke();}
}
_chaoSkills(x,sim,t){
for(const c of sim.chao){
if(t<c.t||t>=c.fim)continue;
if(c.portal){this._portal(x,c,t);continue;}
const cor=c.deMob?"255,90,70":"120,200,255",k=Math.min(1,(t - c.t)/ 200),pulso=0.16 + 0.07*Math.sin(t / 180);
if(c.cel)for(const[a,b]of c.cel)this._celula(x,c.x + a,c.y + b,"rgba(" + cor + "," + pulso*k + ")",c.cel.length<60?"rgba(" + cor + ",.5)":null);
else{
x.beginPath();
for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=this.projeta(c.x + a*(c.raio + 0.5),c.y + b*(c.raio + 0.5));x.lineTo(p[0],p[1]);}
x.closePath();x.fillStyle="rgba(" + cor + "," + pulso*k + ")";x.fill();
}
this._anel(x,c.x,c.y,c.raio + 0.5,"rgba(" + cor + ",.9)",2,(t / 1500)%1);
const p=this.projeta(c.x,c.y + c.raio + 0.5);this._texto(x,c.nome,p[0],p[1]- 6,{tam:11,cor:"rgb(" + cor + ")"});
}
}
_portal(x,c,t){
const k=Math.min(1,(t - c.t)/ 350,(c.fim - t)/ 350),p=this.projeta(c.x,c.y),grande=!!c.skill,R=grande?2.15:1.15,N=3,volta=(t - c.t)/(grande?1400:2600);
const roda=(raio,dente)=>{x.beginPath();for(let j=0;j<=44;j++){const a=(j / 44)*2*Math.PI,o=raio*(1 + dente*(Math.sin(a*7 + t / 190)+ Math.sin(a*11 - t / 260))/ 2),q=this.projeta(c.x + Math.cos(a)*o,c.y + Math.sin(a)*o,0.05);if(j)x.lineTo(q[0],q[1]);else x.moveTo(q[0],q[1]);}x.closePath();};
x.save();x.globalCompositeOperation="lighter";x.lineJoin="round";
for(let i=0;i<N;i++){
const f=(volta + i / N)%1;if(volta + i / N<1&&i&&volta<i / N)continue;
const raio=0.2 + f*(R - 0.2),v=Math.min(1,f*5)*Math.min(1,(1 - f)*3)*k,w=p[2]*(0.12 + 0.3*f);
roda(raio,0.05);x.strokeStyle="rgba(170,120,255," + 0.28*v + ")";x.lineWidth=w*2.6;x.stroke();
x.strokeStyle="rgba(225,205,255," + 0.45*v + ")";x.lineWidth=w*1.5;x.stroke();
x.strokeStyle="rgba(255,255,255," +(grande?0.95:0.75)*v + ")";x.lineWidth=w*0.7;x.stroke();
}
roda(R,0.02);x.strokeStyle="rgba(190,160,255," + 0.35*k + ")";x.lineWidth=p[2]*0.14;x.stroke();
x.restore();
if(this.op.nomes)this._texto(x,"Portal",p[0],p[1]+ p[2]*R*0.7 + 12,{tam:11,cor:"#e2d4ff"});
}
_icone(res){
if(!res||!jogo.ligado)return null;
this.icones=this.icones||new Map();
const k=this.icones.get(res);
if(k!==undefined)return k;
this.icones.set(res,null);iconeItem(res).then((c)=>{this.icones.set(res,c);if(c)this.sujo();});
return null;
}
_itens(x,sim,t){
const its=jaTem("itens");
for(const i of sim.itens){
if(t<i.t||t>=i.fim)continue;
const p=this.projeta(i.x,i.y,Math.max(0,1 -(t - i.t)/ 250)*1.5),it=its&&its.id.get(i.item),q=this._icone(it&&it.icone);
if(q)x.drawImage(q,p[0]- 12,p[1]- 16);else{x.fillStyle="#d9b45a";x.strokeStyle="#4a3710";x.lineWidth=1.5;x.beginPath();x.rect(p[0]- 6,p[1]- 9,12,11);x.fill();x.stroke();}
if(this.op.nomes)this._texto(x,(it?it.nome:"Item " + i.item)+(i.qtd>1?": " + i.qtd:""),p[0],p[1]+ 16,{tam:10.5,cor:"#f2e2b4"});
}
}
_caminhos(x,sim,t){
const tr=this.sel&&sim.trilhas.get(this.sel);
if(!tr)return;
for(const w of tr.mov){
if(w.cam.length<2)continue;
x.beginPath();w.cam.forEach(([a,b],i)=>{const p=this.projeta(a,b);if(i)x.lineTo(p[0],p[1]);else x.moveTo(p[0],p[1]);});
const foi=w.tt[w.tt.length - 1]<t;x.strokeStyle=foi?"rgba(255,210,74,.28)":"rgba(255,210,74,.75)";x.lineWidth=2;x.setLineDash([3,5]);x.stroke();x.setLineDash([]);
const u=w.cam[w.cam.length - 1],p=this.projeta(...u);x.beginPath();x.arc(p[0],p[1],3.5,0,7);x.fillStyle=foi?"rgba(255,210,74,.4)":"#ffd24a";x.fill();
}
}
get _tela(){return Math.max(0.5,Math.min(1,this.A / 1080));}
_barrinha(x,cx,y,v,cor,outra){
const w=Math.round(60*Math.max(0.6,this._tela)),h=outra?9:6;
x.fillStyle="rgba(0,0,0,.75)";x.fillRect(cx - w / 2 - 1,y,w + 2,h);x.fillStyle=cor;x.fillRect(cx - w / 2,y + 1,(w*v)/ 100,outra?3:4);
if(outra){x.fillStyle=outra;x.fillRect(cx - w / 2,y + 5,w,3);}
}
_letreiro(x,t,L,A){
const b=jaTem("base"),k=b&&b.mapa.get(this.nome),q=k&&k.letreiro;
if(!q||t<0||t>5000)return;
const e=Math.max(0.55,Math.min(1.5,(A / 1440)*1.5)),w=500*e,ex=(L - w)/ 2,y=Math.max(10,A*0.11),img=this._placa(q[0]);
x.save();x.globalAlpha=Math.min(1,t / 300,(5000 - t)/ 300);
if(img)x.drawImage(img,ex,y,w,190*e);
x.textAlign="center";x.textBaseline="alphabetic";x.fillStyle="#fff";
if(!img){x.shadowColor="#000";x.shadowBlur=6;}
if(q[2]){x.font="700 " + 13*e + "px " + LETRA_JOGO;x.fillText(q[2],L / 2,y + 85*e);}
x.font="700 " + 36.5*e + "px " + LETRA_JOGO;x.fillText(q[1],L / 2,y + 131.5*e);
x.restore();
}
_placa(arq){
if(!jogo.ligado)return null;
this.placas=this.placas||new Map();
if(!this.placas.has(arq)){this.placas.set(arq,null);placaDoMapa(arq).then((c)=>{this.placas.set(arq,c);if(c)this.sujo();});}
return this.placas.get(arq);
}
_efeitosDaTela(x,sim,t,L,A,onde){
for(const q of sim.tela){
if(t<q.t||t>=q.fim)continue;
const d=t - q.t;
if(q.v==="apaga"){x.fillStyle="rgba(24,24,24," + Math.min(0.97,d / 2200)+ ")";x.fillRect(0,0,L,A);}
else if(q.v==="holofote"){
const[px,py,c]=this.projeta(...onde),k=Math.min(0.88,d / 2600),g=x.createRadialGradient(px,py - c,c*1.5,px,py - c,c*4.2);
g.addColorStop(0,"rgba(20,20,22,0)");g.addColorStop(1,"rgba(20,20,22," + k + ")");x.fillStyle=g;x.fillRect(0,0,L,A);
}
}
}
_cenaNaTela(x,sim,t,L,A){
const onde=cameraEm(this.proj,sim,t);
for(const c of sim.clima)if(c.t<=t&&c.fim>t)this._clima(x,c.n,t - c.t,L,A,c.n===307?cameraEm(this.proj,sim,c.t):onde);
for(const[i,q]of sim.fogos.entries())if(t>=q.t&&t<q.t + FOGOS.dura)this._fogos(x,t - q.t,onde,i);
if(this.proj.gravador.modo==="livre"){const[p,q]=this.projeta(...onde);this._barrinha(x,p,q + 7,100,"#10ef21","#1863de");}
this._efeitosDaTela(x,sim,t,L,A,onde);
if(this.op.letreiro)this._letreiro(x,t,L,A);
let ya=18;
for(const c of sim.cena){
if(t<c.t||t>=c.fim)continue;
if(c.tipo==="anuncio"){
x.font="500 12px " + LETRA_JOGO;x.textAlign="center";x.textBaseline="middle";
const ls=this._quebra(x,c.texto,L*0.8),w=Math.max(...ls.map((l)=>x.measureText(l).width))+ 12,h=ls.length*15 + 5;
x.fillStyle="rgba(70,70,70,.55)";x.beginPath();x.roundRect((L - w)/ 2,ya,w,h,3);x.fill();
ls.forEach((l,i)=>{x.fillStyle="rgba(0,0,0,.8)";x.fillText(l,L / 2 + 1,ya + 11 + i*15);x.fillStyle=c.cor;x.fillText(l,L / 2,ya + 10 + i*15);});
ya +=h + 8;
}
else if(c.calado)continue;
else if(c.tipo==="som"||c.tipo==="musica"){const k=c.tipo==="som"?c.arquivo:"Música " + c.nome;this._texto(x,"♪ " + k,12,A - 14,{al:"left",cor:"#cfe0ff"});}
else if(c.tipo==="ilustracao"){
if(this.ilNome!==c.arquivo){this.ilNome=c.arquivo;this.il=null;ilustracaoDoJogo(c.arquivo).then((q)=>{if(this.ilNome===c.arquivo){this.il=q;this.sujo();}});}
const q=this.il,k=q?Math.min(1,(A*0.9)/ q.height,(L*0.55)/ q.width):1,w=q?q.width*k:150,h=q?q.height*k:210,ex=c.lugar===0?0:c.lugar===2?L - w:(L - w)/ 2,y=c.lugar===4?(A - h)/ 2:A - h;
if(q)x.drawImage(q,ex,y,w,h);else{x.fillStyle="rgba(20,22,26,.8)";x.fillRect(ex,y,w,h);this._texto(x,c.arquivo,ex + w / 2,y + h / 2,{tam:11});}
}else if(c.tipo==="ganhou"){
const it=jaTem("itens")&&jaTem("itens").id.get(c.item),s=(it?it.nome:"Item " + c.item)+ " - " + c.qtd + " obtido.";x.font="500 12px " + LETRA_JOGO;const w=x.measureText(s).width + 48,ic=it&&this._icone(it.icone);
x.fillStyle="#fff";x.strokeStyle="#9aa";x.lineWidth=1;x.beginPath();x.roundRect((L - w)/ 2,70,w,28,5);x.fill();x.stroke();if(ic)x.drawImage(ic,(L - w)/ 2 + 8,72,24,24);
x.fillStyle="#222";x.textAlign="left";x.textBaseline="middle";x.fillText(s,(L - w)/ 2 + 38,84);
}else if(c.tipo==="dialogo"){
const w=Math.min(290,L - 20);x.font="500 12.5px " + FONTE;
const ops=c.opcoes||[],ls=this._quebra(x,c.texto,w - 24),h=Math.max(96,ls.length*17 +(c.nome?20:0)+ 46),ex=Math.max(10,L*0.5 - w - 30),y=Math.max(10,A*0.3);
x.fillStyle="#fdfdfd";x.strokeStyle="#8fa6c8";x.lineWidth=1.5;x.beginPath();x.roundRect(ex,y,w,h,7);x.fill();x.stroke();
x.textAlign="left";x.textBaseline="alphabetic";x.fillStyle="#1c1f25";let yy=y + 22;
if(c.nome){x.fillText("[" + c.nome + "]",ex + 12,yy);yy +=19;}
for(const l of ls){x.fillText(l,ex + 12,yy);yy +=17;}
x.fillStyle="#dfe8f5";x.beginPath();x.roundRect(ex + w - 74,y + h - 27,62,19,4);x.fill();x.stroke();x.fillStyle="#2c456b";x.textAlign="center";x.fillText(c.ultima?"Fechar":"Próximo",ex + w - 43,y + h - 13);
if(ops.length){
const lw=240,lh=ops.length*18 + 40,cabe=ex - lw - 14>=10,lx=cabe?ex - lw - 14:ex,ly=cabe?y + 20:y + h + 8,vai=t>c.fim - 1300;
x.fillStyle="#fdfdfd";x.beginPath();x.roundRect(lx,ly,lw,lh,7);x.fill();x.stroke();x.textAlign="left";
ops.forEach((o,i)=>{if(vai&&i===c.escolhe){x.fillStyle="#cfe0f7";x.fillRect(lx + 6,ly + 8 + i*18,lw - 12,18);}x.fillStyle="#1c1f25";x.fillText(o,lx + 12,ly + 21 + i*18);});
}
}
}
}
_pingo(tipo){
this.pingos=this.pingos||{};
if(this.pingos[tipo])return this.pingos[tipo];
const c=document.createElement("canvas"),x=c.getContext("2d");c.width=c.height=48;x.translate(24,24);
if(tipo==="neve"){const g=x.createRadialGradient(0,0,0,0,0,23);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(0.35,"rgba(255,255,255,.85)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(-24,-24,48,48);}
else{
const g=x.createLinearGradient(-18,0,18,0),q=tipo==="petala"?["#f4efe6","#ffffff"]:["#f2a03a","#d2581a"];g.addColorStop(0,q[0]);g.addColorStop(1,q[1]);x.fillStyle=g;x.beginPath();
if(tipo==="petala"){x.moveTo(-18,2);x.bezierCurveTo(-14,-14,8,-16,18,-6);x.bezierCurveTo(20,6,2,15,-18,2);}
else for(let i=0;i<11;i++){const a=(i / 11)*2*Math.PI,r=i%2?9:20;x.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
x.closePath();x.fill();
}
return(this.pingos[tipo]=c);
}
_brilho(tipo,cor){
this.pingos=this.pingos||{};
const k=tipo +(cor||"");if(this.pingos[k])return this.pingos[k];
const c=document.createElement("canvas"),x=c.getContext("2d"),facho=tipo==="facho",L=(c.width=facho?96:24),A=(c.height=128);
if(facho){
const g=x.createLinearGradient(0,0,L,0);for(const[p,v]of[[0,0],[0.16,0.55],[0.3,1],[0.45,0.75],[0.6,1],[0.78,0.5],[0.9,0.25],[1,0]])g.addColorStop(p,"rgba(250,255,236," + v + ")");
x.fillStyle=g;x.fillRect(0,0,L,A);x.globalCompositeOperation="destination-in";
const q=x.createLinearGradient(0,0,0,A);for(const[p,v]of[[0,0.95],[0.5,0.95],[0.62,0.85],[0.7,0.4],[0.88,0.22],[1,0]])q.addColorStop(p,"rgba(0,0,0," + v + ")");x.fillStyle=q;x.fillRect(0,0,L,A);
}else{
const g=x.createLinearGradient(0,0,0,A);g.addColorStop(0,"rgba(" + cor + ",0)");g.addColorStop(0.5,"rgba(" + cor + ",.75)");g.addColorStop(1,"rgba(" + cor + ",1)");
for(const[w,est]of[[5,g],[1.6,"rgba(255,255,255,.8)"]]){x.strokeStyle=est;x.lineWidth=w;x.lineJoin="round";x.beginPath();for(let i=w>2?0:7;i<=14;i++)x.lineTo(12 +[0,3,-2,4,-3,1,-4,2][i%8],(i / 14)*(A - 8));x.stroke();}
const r=x.createRadialGradient(12,A - 8,0,12,A - 8,8);r.addColorStop(0,"#fff");r.addColorStop(1,"rgba(" + cor + ",0)");x.fillStyle=r;x.fillRect(4,A - 16,16,16);
}
return(this.pingos[k]=c);
}
_fogos(x,d,onde,i){
const[px,py,c]=this.projeta(...onde),ox=px - 3.3*c,oy=py - 5.8*c,cores=["255,70,60","90,230,80","90,120,255","255,80,225","255,245,90","225,225,225"];
x.save();x.globalCompositeOperation="lighter";
for(let j=0;j<4;j++){
const s=(n)=>{const v=Math.sin((i*4 + j + 1)*n)*43758.5;return v - Math.floor(v);};
const cor=cores[Math.floor(s(12.9)*6)],ang=s(78.2)*6.283,longe=2 + s(37.7)*5;
for(let r=0;r<4;r++){
const k=(d - j*170 - r*45)/ 2300;if(k<=0||k>=1)continue;
const f=1 -(1 - k)**2,R=c*(r?0.07:0.2)*(1 - k*0.4),X=ox + Math.cos(ang)*longe*f*c,Y=oy +(Math.sin(ang)*longe*f + 0.6*k*k)*c,g=x.createRadialGradient(X,Y,0,X,Y,R);
g.addColorStop(0,"#fff");g.addColorStop(0.35,"rgba(" + cor + ",.95)");g.addColorStop(1,"rgba(" + cor + ",0)");x.globalAlpha=Math.min(1,(1 - k)*1.6);x.fillStyle=g;x.fillRect(X - R,Y - R,2*R,2*R);
}
}
x.restore();
}
_tinta(sim,t){
const c=sim&&sim.mapa.nome===this.nome?sim.clima.filter((q)=>SOB_O_MAPA[q.n]&&q.t<=t&&q.fim>t).pop():null;
if(!c)return null;
const[r,g,b,buracos]=SOB_O_MAPA[c.n];
return{cor:[r / 255,g / 255,b / 255,Math.min(1,(t - c.t)/ 3000)],buracos};
}
_clima(x,n,d,L,A,eu){
const q={162:"neve",163:"petala",333:"folha"}[n],k=Math.min(1,d /(n===515?6000:1500)),NUVEM={233:["255,255,255",0.28,0.87,0.43],515:["250,162,138",0.46,0.4,0.22]};
if(NUVEM[n]){
const[cor,veu,miolo,meio]=NUVEM[n];
x.fillStyle="rgba(" + cor + "," + veu*k + ")";x.fillRect(0,0,L,A);
for(let i=0;i<12;i++){
const r=(i*0.618)%1,R=L*(0.13 + r*0.12),xx=((i*0.277 +(d / 1000)*0.012*(0.5 + r))%1.3 - 0.15)*L,y=((i*0.453)%1)*A,g=x.createRadialGradient(xx,y,0,xx,y,R);
g.addColorStop(0,"rgba(" + cor + "," + miolo*k + ")");g.addColorStop(0.5,"rgba(" + cor + "," + meio*k + ")");g.addColorStop(1,"rgba(" + cor + ",0)");x.fillStyle=g;x.save();x.translate(0,y*0.35);x.scale(1,0.65);x.beginPath();x.arc(xx,y,R,0,7);x.fill();x.restore();
}
return;
}
if(n===307){
const[px,py,c]=this.projeta(...eu),img=this._brilho("facho");
x.save();x.globalCompositeOperation="lighter";x.globalAlpha=k;x.translate(px - 0.6*c,py - 2.2*c);x.rotate(-0.49);x.drawImage(img,-0.95*c,-12*c,1.9*c,12*c);x.restore();
return;
}
if(n===857){
const CORES=["90,200,255","255,120,80","150,255,225","110,150,255"];
x.save();x.globalCompositeOperation="lighter";
for(let i=0;i<24;i++){
const c=d / 1000 + i*0.377,f=c%1,s=Math.floor(c)*0.7549 + i*0.5698;if(c - f<i*0.377 - 0.001)continue;
const[px,py,e]=this.projeta(eu[0]+((s*7.13)%1)*11 - 5.5,eu[1]+((s*3.71)%1)*11 - 5.5,Math.max(0,1 - f / 0.7)*8);
x.globalAlpha=f<0.7?0.95:Math.max(0,(1 - f)/ 0.3);x.drawImage(this._brilho("raio",CORES[i%4]),px - 0.22*e,py - 2.4*e,0.44*e,2.5*e);
}
x.restore();return;
}
if(!q)return;
const cel=this.projeta(this.cam.x,this.cam.y)[2]||30,img=this._pingo(q),quantos=q==="neve"?70:8,queda=(cel*(q==="neve"?4:2))/ A;
x.save();
for(let i=0;i<quantos;i++){
const r=(i*0.618 + n*0.1)%1,v=queda*(0.8 + r*0.4),nasce=(d / 1000)*v -((i*0.377)%1)*1.1;
if(nasce<0)continue;
const y=((nasce%1.1)- 0.05)*A,xx=(((i*0.731 + Math.sin(d / 1300 + i)*0.015 +(d / 1000)*(q==="neve"?0.006:0.02))%1)+ 1)%1*L,w=cel*(q==="neve"?0.4 + r*0.25:0.65 + r*0.2);
x.globalAlpha=q==="neve"?0.95:0.9;
if(q==="neve")x.drawImage(img,xx - w / 2,y - w / 2,w,w);
else{const g=d / 700 + i;x.setTransform(this.dpr,0,0,this.dpr,0,0);x.translate(xx,y);x.rotate(g);x.scale(1,0.45 + 0.55*Math.abs(Math.cos(g*0.8)));x.drawImage(img,-w / 2,-w / 2,w,w);}
}
x.restore();
}
miniatura(canvas,o,faz){
if(!this.g3)return;
this.minis.set(canvas,{o,faz});this.sujoMini();
}
sujoMini(){if(!this.pedeMini)this.pedeMini=requestAnimationFrame(()=>{this.pedeMini=null;this._fazMinis();});}
_fazMinis(){
if(!this.minis.size||!this.g3||this.g3.perdido||!jogo.ligado)return;
const fim=performance.now()+ 12;
for(const[c,{o,faz}]of this.minis){
if(!c.isConnected){this.minis.delete(c);continue;}
if(this.est.lendo>40)break;
if(performance.now()>fim){this.sujoMini();break;}
this.est.pendente=false;
let ok=true;
try{ok=this.retrato(c,o,faz);}catch(e){console.warn(e);}
if(ok!==false&&!this.est.pendente)this.minis.delete(c);
}
}
retrato(c,o,faz){
const g=this.g3,gl=g.gl,w=c.width,h=c.height;
if(!this.fbo||this.fw<w||this.fh<h){
if(this.fbo){gl.deleteFramebuffer(this.fbo);gl.deleteTexture(this.ftex);}
this.fw=Math.max(w,this.fw||0,160);this.fh=Math.max(h,this.fh||0,200);
this.ftex=g._textura(this.fw,this.fh,null);this.fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.ftex,0);
}
gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
const caixa=[1e9,1e9,-1e9,-1e9],k=o.escala||1,e={x:0,y:-1 +(2*(o.pe===undefined?12:o.pe))/ h,z:0,ex:(2*k)/ w,ey:(2*k)/ h,caixa};
let r;
g.comecaQuads();
if(o.cabe){
r=faz(g.pincel(e),g.pincelLuz(e));
if(caixa[2]>caixa[0]){const q=Math.min(o.maior||1.5,(w - 4)/(caixa[2]- caixa[0]),(h - 4)/(caixa[3]- caixa[1]));g.comecaQuads();const f={z:0,ex:(2*q)/ w,ey:(2*q)/ h};f.x=-((caixa[0]+ caixa[2])/ 2)*f.ex;f.y=((caixa[1]+ caixa[3])/ 2)*f.ey;r=faz(g.pincel(f),g.pincelLuz(f));}
}else if(o.mede){
const m=o.mede(g.pincel(e),g.pincelLuz(e)),tem=caixa[2]>caixa[0];
if(!tem){caixa[0]=-40;caixa[1]=-95;caixa[2]=40;caixa[3]=5;}
const q=Math.min(o.maior||1.5,(w - 4)/(caixa[2]- caixa[0]),(h - 4)/(caixa[3]- caixa[1])),f={z:0,ex:(2*q)/ w,ey:(2*q)/ h};
f.x=-((caixa[0]+ caixa[2])/ 2)*f.ex;f.y=1 -(2*Math.max(2,(h -(caixa[3]- caixa[1])*q)*0.3))/ h + caixa[1]*f.ey;
g.comecaQuads();r=faz(g.pincel(f),g.pincelLuz(f));if(m===false)r=false;
}else r=faz(g.pincel(e),g.pincelLuz(e));
g.terminaQuads(true);
const px=new Uint8ClampedArray(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(px.buffer));gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.DEPTH_TEST);
const im=new ImageData(w,h),d=im.data;
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
const s=((h - 1 - y)*w + x)*4,q=(y*w + x)*4,a=px[s + 3];
if(!a){if(px[s]||px[s + 1]||px[s + 2]){const m=Math.max(px[s],px[s + 1],px[s + 2]);d[q]=(px[s]*255)/ m;d[q + 1]=(px[s + 1]*255)/ m;d[q + 2]=(px[s + 2]*255)/ m;d[q + 3]=m;}continue;}
d[q]=(px[s]*255)/ a;d[q + 1]=(px[s + 1]*255)/ a;d[q + 2]=(px[s + 2]*255)/ a;d[q + 3]=a;
}
c.getContext("2d").putImageData(im,0,0);
return r;
}
fazAtor(a,g={dir:0,cab:0,t:0,acao:PARADO}){
return(pincel)=>{
if(a.tipo==="pc")return desenhaPersonagem(this.est,a,a.opcao||0,g,pincel);
const b=this._bicho(a);
if(!b&&!jaTem(a.tipo==="mob"?"monstros":"npcs")){this.est.pendente=true;return null;}
return b&&b.sprite?desenhaBicho(this.est,b,g,pincel):null;
};
}
fazBicho(b,g={dir:0,cab:0,t:0,acao:PARADO}){return(pincel)=>desenhaBicho(this.est,b,g,pincel);}
fazEmote(n,t=300){return(pincel)=>desenhaSolto(this.est,EMOCOES,acaoEmocao(n),t,pincel,true);}
fazAura(i,t){return(_p,luz)=>{if(!i.arquivo)return null;const ef=this.est.efeito(i.arquivo,this.g3.sobeEfeito);if(!ef)return ef===null?null:false;desenhaAura(ef,i,t,luz);return true;};}
}
return{DX,DY,anda,posicaoEm,imagemDoJogo,gestoDe,Palco};
})();
const m_cenario=(()=>{
const{ed}=m_editor;
const{el,icone,botao,menu,troca,relogio,arrasta,aviso,leLocal,guardaLocal}=m_ui;
const{caminho,anda,celulaLivre,direcao,distancia,olharDoMapa,tempoPasso}=m_mapa;
const{TIPOS}=m_eventos;
const{jaTem}=m_dados;
const{tiraDaCena}=m_projeto;
const ANDADOS=new Set(["andar","deslizar","surgir"]);
const acoesExtra={aparencia:null,duplicaAtor:null};
function montaCenario(palco,caixa){
const c2=palco.c2,faixa=el("div.pal-faixa",{role:"status"}),dica=el("div.pal-dica"),carga=el("div.pal-carga",{hidden:true},el("i"));
const quadro=el("div.quadro"),vazio=el("div.pal-vazio",{hidden:true}),semJogo=el("div.pal-semjogo",{hidden:true,role:"status"});
const op=Object.assign(palco.op,leLocal("palco",{}));
let sobre=null,cel=null,rota=null,chaveRota="",pega=null;
const pede=(o)=>new Promise((ok)=>{
if(pega)pega.ok(null);
pega={...o,ok:(v)=>{pega=null;troca(faixa);faixa.classList.remove("on");caixa.classList.remove("mira");palco.sujo();ok(v);}};
const p=pega;
troca(faixa,icone("mira"),el("span",null,o.titulo),el("button.lig",{onclick:()=>p.ok(null)},"Cancelar"));
faixa.classList.add("on");caixa.classList.add("mira");ed.diz("pega");palco.sujo();
});
ed.pedeCelula=(o)=>pede({...o,tipo:"celula"});
ed.pedeAtor=(o)=>pede({...o,tipo:"ator"});
ed.largaPega=()=>{if(pega){pega.ok(null);return true;}return false;};
const btCam=el("button.chip",{hidden:true,title:"Voltar a câmera para onde o filme mostra",onclick:()=>{palco.cam.filme=true;if(!ed.sim||!ed.sim.angulo.some((a)=>a.t<=ed.t))palco.olhaNormal();palco.sujo();atualiza();}},icone("camera",16),el("span",null,"Voltar à câmera do filme"));
const liga=(nome,ic,texto)=>{const b=botao(ic,texto,()=>{op[nome]=op[nome]?(nome==="grade"?0:false):nome==="grade"?1:true;guardaLocal("palco",{grade:op.grade,nomes:op.nomes,caminhos:op.caminhos,modelos:op.modelos,suave:op.suave});palco.sujo();pinta();});b.dataset.op=nome;return b;};
if(op.modelos===undefined)op.modelos=true;
const ferr=el("div.pal-ferr",null,btCam,el("span.grupo",null,botao("menos","Afastar (roda do mouse)",()=>palco.zoom(1.25)),botao("mais","Aproximar (roda do mouse)",()=>palco.zoom(0.8))),
el("span.grupo",null,liga("grade","grade","Células: vermelho é onde não se anda"),liga("nomes","nome","Nomes e status (no jogo, o nome só aparece com o mouse em cima)"),liga("modelos","casa","Casas, árvores e objetos do mapa")));
const pinta=()=>{for(const b of ferr.querySelectorAll("[data-op]"))b.setAttribute("aria-pressed",op[b.dataset.op]?"true":"false");};
pinta();
caixa.append(quadro,ferr,faixa,dica,carga,semJogo,vazio);
const normal=()=>{const b=jaTem("base");return olharDoMapa(b&&ed.cena&&b.mapa.get(ed.cena.mapa));};
const mudouAngulo=()=>{
const g=(ed.sim&&ed.sim.angulo.filter((a)=>a.t<=ed.t).pop())||normal(),c=palco.cam,giro=Math.abs((((c.giro - g.giro)%360)+ 540)%360 - 180);
return giro>1||Math.abs(c.alt - g.alt)>1?2:Math.abs(c.dist - g.dist)>5?1:0;
};
const atualiza=()=>{
const dif=mudouAngulo();btCam.hidden=!ed.cena||(palco.cam.filme&&!dif);
const c=ed.cena,b=jaTem("base"),k=c&&b&&b.mapa.get(c.mapa);
quadro.hidden=!c;
if(c)troca(quadro,el("i.listras"),el("span.n",null,"Cena " +(ed.iCena + 1)),el("span.m",null,c.nome||(k?k.nome:c.mapa)),el("span.t",null,relogio(ed.t)));
vazio.hidden=!!c;
const a=ed.ator,e=ed.evento,dentro=a&&c&&c.marcas[a.id],campo=e&&celulaDe(e);
let txt="";
if(c&&!pega){
if(campo)txt="Clique no chão para mudar o lugar desta ação";
else if(dentro)txt="Clique no chão: " + a.nome + " anda até lá · Arraste " + a.nome + ": muda de lugar";
else if(Object.keys(c.marcas).length)txt="Clique em alguém para dirigir · Arraste o chão para olhar em volta · Botão direito gira a câmera";
}
if(dica.textContent!==txt)dica.textContent=txt;
};
const celulaDe=(e)=>TIPOS[e.tipo].campos.some((q)=>q.tipo==="celula")||(e.tipo==="skill"&&(jaTem("skills")?.id.get(e.p.skill)||{}).alvo==="c");
palco.addEventListener("olhar",()=>atualiza());
const ponto=(e)=>{const r=c2.getBoundingClientRect();return[e.clientX - r.left,e.clientY - r.top];};
const vale=(id)=>!pega||pega.tipo!=="ator"||!pega.so||pega.so(ed.ator_(id));
const acha=(e)=>{const[x,y]=ponto(e),id=palco.atorEm(x,y);return id&&(!pega||(pega.tipo==="ator"&&vale(id)))?id:null;};
const alvoDoArrasto=(id)=>{
let m=null;
for(const e of ed.cena.eventos)if(e.a===id&&ANDADOS.has(e.tipo)&&e.t<=ed.t&&(!m||e.t>=m.t))m=e;
return m?m.p:ed.cena.marcas[id];
};
c2.addEventListener("pointerdown",(ev)=>{
c2.focus({preventScroll:true});
if(!ed.cena||!palco.m)return;
const id=acha(ev);
if(ev.button===2||ev.button===1){
const g0=palco.cam.giro,a0=palco.cam.alt;
let ux=0,uy=0;
arrasta(ev,{
move:(_e,dx,dy)=>{
if(ev.button===1){palco.arrasta(dx - ux,dy - uy);ux=dx;uy=dy;atualiza();return;}
palco.cam.filme=false;palco.cam.giro=(((g0 + dx*0.5)%360)+ 360)%360;palco.cam.alt=Math.max(20,Math.min(85,a0 + dy*0.2));palco.sujo();atualiza();
},
clique:(e)=>{if(ev.button===2)menuPalco(e,id);},
});
return;
}
if(ev.button)return;
if(pega){
if(pega.tipo==="ator"){if(id)pega.ok(id);return;}
const q=palco.celulaEm(...ponto(ev));if(q)pega.ok(q);
return;
}
if(id){
ed.assenta();
let p=null,de=null;
arrasta(ev,{
comeca:()=>{p=alvoDoArrasto(id);if(!p)return false;de=[p.x,p.y];if(ed.sel.id!==id)ed.seleciona({tipo:"ator",id});caixa.classList.add("levando");palco.cam.filme=false;},
move:(e)=>{const q=palco.celulaEm(...ponto(e));if(!q||(q[0]===p.x&&q[1]===p.y))return;[p.x,p.y]=anda(palco.m,...q)?q:celulaLivre(palco.m,...q,6);ed.simula();},
solta:(_e,desistiu)=>{caixa.classList.remove("levando");if(desistiu)[p.x,p.y]=de;ed.simula();if(!desistiu)ed.muda(()=>{});atualiza();},
clique:()=>ed.seleciona({tipo:"ator",id}),
});
return;
}
let ux=0,uy=0;
arrasta(ev,{comeca:()=>{caixa.classList.add("puxando");},move:(_e,dx,dy)=>{palco.arrasta(dx - ux,dy - uy);ux=dx;uy=dy;atualiza();},solta:()=>caixa.classList.remove("puxando"),clique:(e)=>cliqueNoChao(palco.celulaEm(...ponto(e)))});
});
c2.addEventListener("contextmenu",(e)=>e.preventDefault());
c2.addEventListener("dblclick",(e)=>{const id=acha(e),a=id&&ed.ator_(id);if(a&&a.tipo==="pc"&&acoesExtra.aparencia)acoesExtra.aparencia(a.id);});
c2.addEventListener("wheel",(e)=>{e.preventDefault();palco.zoom(Math.exp(Math.sign(e.deltaY)*Math.min(120,Math.abs(e.deltaY))*0.0012));atualiza();},{passive:false});
c2.addEventListener("pointermove",(e)=>{
if(e.buttons)return;
const id=acha(e),q=palco.celulaEm(...ponto(e));
c2.style.cursor=pega?(pega.tipo==="ator"?(id?"pointer":"default"):"crosshair"):id?"grab":"default";
if(id!==sobre||(q&&(!cel||q[0]!==cel[0]||q[1]!==cel[1]))){sobre=id;cel=q;palco.sujo();}
});
c2.addEventListener("pointerleave",()=>{sobre=cel=null;palco.sujo();});
function cliqueNoChao(q){
if(!q)return;
const e=ed.evento,a=ed.ator;
if(e&&celulaDe(e)){const bom=e.tipo==="andar"&&!anda(palco.m,...q)?celulaLivre(palco.m,...q,8):q;ed.muda(()=>{[e.p.x,e.p.y]=bom;},{origem:"palco"});ed.cabeNaCena(e.id);return;}
if(!a||!ed.cena.marcas[a.id]){ed.seleciona({tipo:"cena"});return;}
andaAte(a,q);
}
function andaAte(a,q){
ed.emenda("ator",a.id);
const s=ed.estado(a.id);
if(!s||!s.visivel||!s.vivo){aviso(a.nome +(s&&s.visivel?" está no chão neste momento.":" não está em cena neste momento.")+ " Mude o ponto do tempo ou traga de volta primeiro.");return;}
const bom=anda(palco.m,...q)?q:celulaLivre(palco.m,...q,8),de=ed.onde(a.id);
if(de[0]===bom[0]&&de[1]===bom[1])return;
if(!caminho(palco.m,...de,...bom)){aviso("Não há caminho a pé até ali.");return;}
const e=ed.adiciona("andar",{x:bom[0],y:bom[1]},{a:a.id,semAbrir:true}),fim=ed.fimDe(e.id);
if(fim)ed.toca({ate:fim,trecho:true});
}
function menuPalco(e,id){
const c=ed.cena,q=palco.celulaEm(...ponto(e)),a=ed.ator,dentro=a&&c.marcas[a.id],itens=[];
if(id){
const b=ed.ator_(id);
if(dentro)itens.push({nome:a.nome + " ataca " +(a.id===id?"a si mesmo":b.nome),icone:"luta",faz:()=>ed.adiciona("atacar",{alvo:id})});
if(dentro&&a.id!==id)itens.push({nome:a.nome + " olha para " + b.nome,icone:"olho",faz:()=>ed.adiciona("virar",{dir:direcao(...ed.onde(a.id),...ed.onde(id))},{semAbrir:true})});
itens.push(null);
if(a!==b)itens.push({nome:"Dirigir " + b.nome,icone:"boneco",faz:()=>ed.seleciona({tipo:"ator",id})});
if(b.tipo==="pc"&&acoesExtra.aparencia)itens.push({nome:"Aparência…",icone:"look",faz:()=>acoesExtra.aparencia(id)});
if(acoesExtra.duplicaAtor)itens.push({nome:"Duplicar",icone:"copia",faz:()=>acoesExtra.duplicaAtor(id)});
itens.push(null,{nome:"Tirar desta cena",icone:"lixo",perigo:true,faz:()=>{ed.muda(()=>tiraDaCena(c,id));ed.seleciona({tipo:"cena"});}});
}else if(q){
const livre=anda(palco.m,...q);
if(dentro){
itens.push({nome:a.nome + " anda até aqui",icone:"mov",nao:!livre,faz:()=>andaAte(a,q)},{nome:a.nome + " desliza até aqui",icone:"raio",faz:()=>ed.adiciona("deslizar",{x:q[0],y:q[1]})},
{nome:a.nome + " olha para cá",icone:"olho",faz:()=>ed.adiciona("virar",{dir:direcao(...ed.onde(a.id),...q)},{semAbrir:true})},
{nome:a.nome + " começa a cena aqui",icone:"boneco",faz:()=>ed.muda(()=>{const m=c.marcas[a.id];[m.x,m.y]=q;})},null);
}
itens.push({nome:"Cai um item aqui…",icone:"item",faz:()=>ed.adiciona("itemCai",{x:q[0],y:q[1]})});
if(ed.proj.gravador.modo==="livre")itens.push({nome:"A câmera vai até aqui",icone:"camera",faz:()=>ed.adiciona("camIr",{x:q[0],y:q[1]})},{nome:"A câmera começa aqui",icone:"camera",faz:()=>ed.muda(()=>{c.camera={x:q[0],y:q[1]};})});
itens.push(null,{nome:"Célula " + q[0]+ ", " + q[1]+(livre?"":" (não se anda)"),nao:true,faz(){}});
}
if(itens.length)menu(e.clientX,e.clientY,itens);
}
palco.depois=(x)=>{
if(!ed.sim||!palco.m||ed.tocando)return;
if(sobre&&(!pega||pega.tipo==="ator")){const s=ed.estado(sobre);if(s&&(sobre!==ed.sel.id||pega))palco._anel(x,s.x,s.y,0.62,pega?"#ff8a7a":"rgba(255,255,255,.9)",2);}
const e=ed.evento;
if(e&&typeof e.p.x==="number"&&celulaDe(e))palco._celula(x,e.p.x,e.p.y,"rgba(255,210,74,.25)","#ffd24a");
if(!cel||sobre||(pega&&pega.tipo==="ator"))return;
const livre=anda(palco.m,...cel),raio=pega?pega.raio||0:0;
palco._celula(x,...cel,livre?"rgba(255,255,255,.18)":"rgba(229,68,58,.3)",livre?"#fff":"#e5443a");
if(raio)palco._anel(x,cel[0],cel[1],raio + 0.5,"#ffe9a0",2);
const a=ed.ator;
if(pega||e||!a||!ed.cena.marcas[a.id])return;
const de=ed.onde(a.id),k=de + "|" + cel + "|" + a.passo;
if(k!==chaveRota){chaveRota=k;rota=distancia(...de,...cel)<120&&livre?caminho(palco.m,...de,...cel,12000):null;}
if(rota&&rota.length){
x.beginPath();let p=palco.projeta(...de);x.moveTo(p[0],p[1]);let ms=0,ant=de;
for(const q of rota){p=palco.projeta(...q);x.lineTo(p[0],p[1]);ms +=tempoPasso(ant,q,a.passo);ant=q;}
x.strokeStyle="rgba(255,255,255,.55)";x.lineWidth=2;x.setLineDash([2,5]);x.stroke();x.setLineDash([]);
palco._texto(x,(ms / 1000).toFixed(1).replace(".",",")+ " s",p[0],p[1]- 14,{tam:11});
}
};
ed.quando("t",()=>{if(!ed.tocando)atualiza();else{const t=quadro.querySelector(".t");if(t)t.textContent=relogio(ed.t);}});
ed.quando("proj sel cena toca pega sim",atualiza);
ed.quando("mapa",({f})=>{carga.hidden=f>=1;carga.firstChild.style.width=Math.round(Math.max(0.05,f)*100)+ "%";});
palco.addEventListener("perdeu",()=>{if(ed.cena)ed.abreCena(ed.iCena,{mantem:true,t:ed.t});});
return{vazio,semJogo,atualiza};
}
return{acoesExtra,montaCenario};
})();
const m_classes=(()=>{
const L={esp:"kn lk rk dk",sac:"pr hp ab cd",bru:"wz hw wl ag",fer:"bs ws nc mt",cac:"ht sn ra wh",mer:"as asc gc shc",tem:"cr pa lg ig",mon:"mo ch sr iq",sab:"sa pf so em",arr:"rg st sc abc",alq:"am cr gn bo",bar:"ba bd cg mi wm tr",dan:"dc bd cg wa wm tr"};
const BASE={esp:"sm",sac:"al",bru:"mg",fer:"mc",cac:"ac",mer:"tf",tem:"sm",mon:"al",sab:"mg",arr:"tf",alq:"mc",bar:"ac",dan:"ac"};
const LINHA={esp:[7,4008,4060,4252],sac:[8,4009,4063,4256],bru:[9,4010,4061,4255],fer:[10,4011,4064,4253],cac:[11,4012,4062,4257],mer:[12,4013,4065,4254],tem:[14,4015,4073,4258],mon:[15,4016,4077,4262],sab:[16,4017,4074,4261],arr:[17,4018,4079,4260],alq:[18,4019,4078,4259],bar:[19,4020,4075,4263],dan:[20,4021,4076,4264]};
const SOLTAS={0:"nv",1:"sm",2:"mg",3:"ac",4:"al",5:"mc",6:"tf",23:"nv sm mg ac al mc tf",4190:"nv sm mg ac al mc tf",4307:"hn nv sm mg ac al mc tf",24:"gs",4215:"rl gs",4306:"nw rl gs",25:"nj",4211:"kg ko nj",4212:"ob ko nj",4304:"ss kg ko nj",4305:"ss ob ko nj",4046:"tk",4047:"sg tk",4239:"sj sg tk",4302:"ske sj sg tk",4049:"sl tk",4240:"sp sl tk",4303:"soa sp sl tk",4218:"su",4308:"sh su"};
function prefixosDaClasse(id){
if(SOLTAS[id])return SOLTAS[id].split(" ");
for(const k in LINHA){const i=LINHA[k].indexOf(id);if(i>=0){const p=L[k].split(" "),usa=k==="bar"||k==="dan"?p.slice(0,[2,3,5,6][i]):p.slice(0,i + 1);return[...usa.reverse(),BASE[k]];}}
return[];
}
const ARMAS={esp:[2,3,4,5,1,6,7,8],sac:[8,15,10,23],bru:[10,23,1],fer:[6,7,1,2,8],cac:[11,1],mer:[16,1,2,6],tem:[4,2,5,3,1,6,8],mon:[12,8,10],sab:[15,10,23,1],arr:[1,11,2],alq:[6,2,1,8,7],bar:[13,11,1],dan:[14,11,1]};
const ARMAS_SOLTAS={0:[1,2,8],1:[2,3,4,5,1,6,8],2:[10,1,23],3:[11,1],4:[8,10],5:[6,1,2,8,7],6:[1,2,11],23:[1,2,6,8,10,23],4190:[1,2,6,8,10,23],4307:[1,2,6,8,10,23],24:[17,18,19,20,21],4215:[17,18,19,20,21],4306:[17,18,19,20,21],25:[22,1],4211:[22,1],4212:[22,1],4304:[22,1],4305:[22,1],4046:[],4047:[15],4239:[15],4302:[15],4049:[10,23,1],4240:[10,23,1],4303:[10,23,1],4218:[10,23],4308:[10,23]};
function armasDaClasse(id){if(ARMAS_SOLTAS[id])return ARMAS_SOLTAS[id];for(const k in LINHA)if(LINHA[k].includes(id))return ARMAS[k];return[];}
return{prefixosDaClasse,armasDaClasse};
})();
const m_escolher=(()=>{
const{ed}=m_editor;
const{el,icone,botao,janela,troca,aviso,plural,quandoAparece}=m_ui;
const{dados,busca,jaTem,dobra}=m_dados;
const{prefixosDaClasse}=m_classes;
const{jogo,iconeItem,imagemDoJogo,miniMapa,ilustracaoDoJogo,tocaSom}=m_jogo;
const PASSO=90;
function figura(busca,w,h,o={}){
const c=el("canvas.fig",{width:w,height:h,"aria-hidden":"true"});
quandoAparece(c,()=>busca().then((im)=>{
if(!im){c.classList.add("nada");return;}
const k=Math.min(o.maior||1,w / im.width,h / im.height),x=c.getContext("2d");
x.imageSmoothingEnabled=k<1;x.drawImage(im,(w - im.width*k)/ 2,(h - im.height*k)/ 2,im.width*k,im.height*k);
}));
return c;
}
function retrato(faz,w,h,o={}){
const dpr=Math.min(2,devicePixelRatio||1),c=el("canvas.fig",{width:Math.round(w*dpr),height:Math.round(h*dpr),"aria-hidden":"true",estilo:{width:w + "px",height:h + "px"}});
if(ed.palco)quandoAparece(c,()=>ed.palco.miniatura(c,{cabe:true,...o,maior:(o.maior||1)*dpr},faz));
return c;
}
const INTERFACE="data\\texture\\유저인터페이스\\";
const iconeSkill=(s)=>figura(()=>imagemDoJogo([INTERFACE + "item\\" +(s.icone||"nv_basic").toLowerCase()+ ".bmp"]),24,24);
function listaBusca(o){
const lista=o.lista,filtros=o.filtros||[],grade=el("div.esc" +(o.grande&&jogo.ligado?".cartoes":".linhas"),{role:"listbox","aria-label":o.titulo,estilo:{"--lado":(o.tam||92)+ "px"}});
const campo=el("input.busca",{type:"search",placeholder:o.placeholder||"Buscar por nome ou número","aria-label":"Buscar",autofocus:!o.semFoco,spellcheck:"false",autocomplete:"off"});
const conta=el("span.conta"),abas=el("div.abas",{role:"tablist"}),marca=el("div.sentinela");
let filtro=o.filtro||0,mostra=[],n=0,foco=-1,atual=o.atual;
const escolhido=(x)=>(atual instanceof Set?atual.has(x.id):x.id===atual);
const cria=(x,i)=>{
const b=el("button.op",{role:"option","aria-selected":String(escolhido(x)),tabIndex:-1,title:(o.dica&&o.dica(x))||null,onclick:()=>o.clica(x)},jogo.ligado&&o.desenha?o.desenha(x):null,
el("span.tx",null,el("b",null,o.rotulo?o.rotulo(x):x.nome),o.legenda?el("small",null,o.legenda(x)):null));
b.dataset.i=i;b.item=x;
return o.extra?el("div.opx",null,b,o.extra(x)):b;
};
const mais=()=>{
const f=document.createDocumentFragment(),ate=Math.min(mostra.length,n + PASSO);
for(;n<ate;n++)f.append(cria(mostra[n],n));
grade.insertBefore(f,marca);marca.hidden=n>=mostra.length;
};
const faz=()=>{
const f=filtros[filtro],base=f?(f.lista||(f.lista=f.so?lista.filter(f.so):lista.slice(),f.ordem&&f.lista.sort(f.ordem),f.lista)):lista;
mostra=busca(base,campo.value,5000);n=0;foco=-1;
const fora=campo.value&&!mostra.length&&f&&f.so?busca(lista,campo.value,5000):null;
if(fora&&fora.length)mostra=fora;
grade.replaceChildren(marca);
if(o.vazio&&!campo.value){const b=el("button.op.nenhum",{role:"option",tabIndex:-1,"aria-selected":String(!atual),onclick:()=>o.clica("nenhum")},el("span.tx",null,el("b",null,o.vazio)));b.item={id:0};grade.insertBefore(b,marca);}
mais();grade.scrollTop=0;
conta.textContent=fora&&fora.length?plural(mostra.length,"achado","achados")+ " em todas":mostra.length?plural(mostra.length,"opção","opções"):"Nada com esse nome.";
};
filtros.forEach((f,i)=>abas.append(el("button.aba",{role:"tab","aria-selected":String(i===filtro),onclick:(e)=>{filtro=i;for(const b of abas.children)b.setAttribute("aria-selected",String(b===e.currentTarget));faz();campo.focus({preventScroll:true});}},f.nome)));
campo.addEventListener("input",faz);
const tecla=(e)=>{
const bs=[...grade.querySelectorAll(".op")];
if(!bs.length||(e.target.matches("input, textarea, select")&&e.target!==campo))return;
const cols=Math.max(1,bs.filter((b)=>b.offsetTop===bs[0].offsetTop).length),d={ArrowDown:cols,ArrowUp:-cols,ArrowRight:1,ArrowLeft:-1}[e.key];
if(d&&!(Math.abs(d)===1&&e.target===campo&&campo.value&&foco<0)){
e.preventDefault();foco=Math.max(0,Math.min(bs.length - 1,foco<0?0:foco + d));
for(const b of bs)b.classList.remove("foco");bs[foco].classList.add("foco");bs[foco].scrollIntoView({block:"nearest"});
}else if(e.key==="Enter"&&(e.target===campo||foco>=0)){e.preventDefault();bs[Math.max(foco,0)].click();}
};
const ob=new IntersectionObserver((r)=>{if(r.some((q)=>q.isIntersecting)&&n<mostra.length)mais();},{root:grade,rootMargin:"400px"});
ob.observe(marca);
faz();
return{
raiz:el("div.lista-busca",null,el("div.esc-topo",null,el("label.campo-busca",null,icone("busca",16),campo),conta),filtros.length>1?abas:null,grade),campo,tecla,solta:()=>ob.disconnect(),
marca:(v)=>{atual=v;for(const b of grade.querySelectorAll(".op"))b.setAttribute("aria-selected",String(b.item.id?escolhido(b.item):!atual));},
rola:()=>{const at=mostra.findIndex(escolhido);if(at>0){while(n<=at)mais();const b=grade.querySelector('.op[aria-selected="true"]');if(b)b.scrollIntoView({block:"center"});}},
};
}
function escolher(o){
const l=listaBusca({...o,clica:(x)=>j.fecha(x)});
const j=janela({titulo:o.titulo,classe:"escolher",pe:!jogo.ligado&&o.desenha?[el("p.nota",null,icone("aviso",16),"Ligue o data.grf para ver as figuras do jogo aqui.")]:null},l.raiz);
j.d.addEventListener("keydown",l.tecla);j.fim.then(l.solta);
if(o.atual!==undefined)l.rola();
return j.fim;
}
const porVisto=(a,b)=>(b.visto||0)-(a.visto||0);
async function espera(...nomes){
try{return await Promise.all(nomes.map(dados));}catch(e){aviso(e.message,{erro:true});return null;}
}
async function escolheMonstro(atual,titulo="Escolha um monstro"){
const d=await espera("monstros");if(!d)return null;
return escolher({titulo,atual,lista:d[0].lista,grande:true,desenha:(m)=>retrato(ed.palco.fazBicho(m),84,72),legenda:(m)=>"Nível " + m.nivel +(m.chefe?" · chefe":"")+(m.repete?" · #" + m.id:""),dica:(m)=>m.nome + " (#" + m.id + ")",
filtros:[{nome:"Mais comuns",ordem:porVisto},{nome:"Chefes",so:(m)=>m.chefe,ordem:(a,b)=>a.nivel - b.nivel},{nome:"Por nível",ordem:(a,b)=>a.nivel - b.nivel},{nome:"A a Z",ordem:(a,b)=>a.nome.localeCompare(b.nome)}]});
}
async function escolheNpc(atual){
const d=await espera("npcs");if(!d)return null;
return escolher({titulo:"Escolha um NPC ou objeto",atual,lista:d[0].lista,grande:true,desenha:(m)=>retrato(ed.palco.fazBicho(m),84,84),dica:(m)=>m.sprite + " (#" + m.id + ")",
filtros:[{nome:"Todos"},{nome:"Mulheres",so:(n)=>/\(mulher\)/.test(n.nome)},{nome:"Homens",so:(n)=>/\(homem\)/.test(n.nome)},{nome:"Objetos e bichos",so:(n)=>!/\((mulher|homem)\)/.test(n.nome)}]});
}
async function escolheItem(atual,uso){
const d=await espera("itens");if(!d)return null;
return escolher({titulo:uso?"Que item ele usa?":"Escolha um item",atual,lista:d[0].lista,desenha:(i)=>figura(()=>iconeItem(i.icone),24,24),legenda:(i)=>"#" + i.id,
filtros:uso?[{nome:"Consumíveis",so:(i)=>i.uso},{nome:"Todos os itens"}]:[{nome:"Todos os itens"},{nome:"Consumíveis",so:(i)=>i.uso}]});
}
async function escolheSkill(ator,atual){
const d=await espera("skills");if(!d)return null;
const pf=ator&&ator.tipo==="pc"?prefixosDaClasse(ator.classe):[],pre=(s)=>(s.icone||"").split("_")[0].toLowerCase(),pos=new Map(pf.map((p,i)=>[p,i]));
const parte=(s)=>(/\((ataque|explos|bônus|dano)/.test(s.nome)?1:0),ALVO={i:"em um alvo",a:"em um aliado",p:"em si mesmo",c:"no chão"},classe={nome:"Da classe",so:(s)=>pos.has(pre(s)),ordem:(a,b)=>parte(a)- parte(b)||pos.get(pre(a))- pos.get(pre(b))||b.visto - a.visto};
const f=[{nome:"Todas"},{nome:"De monstros",so:(s)=>s.deMonstro},{nome:"No chão",so:(s)=>s.alvo==="c"},{nome:"Curas e bênçãos",so:(s)=>s.alvo==="a"}];
return escolher({titulo:"Que habilidade " +(ator?ator.nome:"")+ " usa?",atual,lista:d[0].lista,desenha:iconeSkill,legenda:(s)=>ALVO[s.alvo]||"",dica:(s)=>s.nome + " (#" + s.id + ")",filtros:pf.length?[classe,...f]:ator&&ator.tipo==="mob"?[f[1],f[0],...f.slice(2)]:f});
}
async function escolheEmote(atual){
const d=await espera("base");if(!d)return null;
return escolher({titulo:"Escolha uma emoção",atual,lista:d[0].emotes,grande:true,tam:76,placeholder:"Buscar emoção",desenha:(e)=>retrato(ed.palco.fazEmote(e.id),60,48,{maior:1.2})});
}
async function escolheEfeito(atual,vazio){
const d=await espera("base");if(!d)return null;
const gs=[...new Set(d[0].efeitos.map((e)=>e.grupo))];
return escolher({titulo:"Escolha um efeito",atual,vazio:vazio?"Sem efeito":null,lista:d[0].efeitos,legenda:(e)=>e.grupo +(e.dura===0?" · fica até a cena trocar":"")+ " · " + e.id,filtros:[{nome:"Todos"},...gs.map((g)=>({nome:g,so:(e)=>e.grupo===g}))]});
}
async function escolheAura(atual,look){
const d=await espera("base","visuais");if(!d)return null;
const v=look||{classe:4255,sexo:0,cabelo:5,corCabelo:3};
return escolher({titulo:"Escolha uma aura",atual,lista:d[0].chapeu,grande:true,tam:116,desenha:(a)=>(a.arquivo?retrato((p,l)=>{const k=ed.palco.fazAtor({tipo:"pc",...v})(p),r=ed.palco.fazAura(a,700)(p,l);return k&&r!==false;},104,104,{cabe:false,escala:0.55*Math.min(2,devicePixelRatio||1),pe:26*Math.min(2,devicePixelRatio||1)}):el("span.fig.semfig",null,"só no jogo")),
filtros:[{nome:"Com figura",so:(a)=>a.arquivo},{nome:"Todas"}]});
}
const NO_CORPO=new Set([2,25,29,31,68,70,71,73,74,75,76,77,78,79,80,81,82,83,84,103,105,107,121,122,123,161,188,200,201,207,330,339,346,360,363,364,365,366,367,379,394,416,417,429,439,441,448,451,452,453,
454,464,613,646,651,674,676,710,716,717,718,719,722,723,730,736,755,757,779,872,893,896,933,937,1014,1038,1039,1040,1043,1050,1142,1152,1167,1171,1176,1178,1190,1193,1197,1201,1204,1208,1211,1212,1214,1215,
1216,1220,1221,1231,1232,1233,1234,1237,1245,1249,1258,1319,1336,1337,1339,1383,1384,1385,1386,1387,1388,1389,1390,1391,1392,1395]);
async function escolheStatus(atual){
const d=await espera("status");if(!d)return null;
return escolher({titulo:"Escolha um status",atual,lista:d[0].lista,legenda:(s)=>"#" + s.id +(NO_CORPO.has(s.id)?" · aparece no corpo":""),filtros:[{nome:"Todos"},{nome:"Que aparecem no corpo",so:(s)=>NO_CORPO.has(s.id)}]});
}
const ouvir=(arq)=>el("button.bt-ic",{title:"Ouvir","aria-label":"Ouvir " + arq,onclick:(e)=>{e.stopPropagation();tocaSom(arq).catch((x)=>aviso(x.message,{erro:true}));}},icone("som"));
async function escolheSom(atual){
const d=await espera("sons");if(!d)return null;
return escolher({titulo:"Escolha um som",atual,lista:d[0],extra:jogo.ligado?(s)=>ouvir(s.id):null});
}
async function escolheMusica(atual){
const d=await espera("musicas","base");if(!d)return null;
const onde=new Map();
for(const m of d[1].mapas)if(m.musica){const k=m.musica;if(!onde.has(k))onde.set(k,[]);onde.get(k).push(m.nome);}
const lista=d[0].map((m)=>{const l=[...new Set(onde.get(m.id)||[])];return{id:m.id,nome:"Música " + m.id,extra:l.join(" "),onde:l.length?l.slice(0,3).join(", ")+(l.length>3?"…":""):""};});
return escolher({titulo:"Escolha uma música",atual,lista,placeholder:"Buscar pelo número ou pelo mapa em que toca",legenda:(m)=>m.onde});
}
async function escolheIlustracao(atual){
const d=await espera("ilustracoes");if(!d)return null;
return escolher({titulo:"Escolha uma ilustração",atual,lista:d[0],grande:true,tam:132,desenha:(i)=>figura(()=>ilustracaoDoJogo(i.id),120,150)});
}
const CIDADES=new Set("prontera izlude geffen payon morocc alberta aldebaran yuno lighthalzen einbroch einbech hugel rachel veins xmas comodo umbala amatsu gonryun ayothaya louyang niflheim moscovia brasilis dewata malangdo malaya manuk splendide mid_camp dicastes01 eclage verus04 jawaii lasagna harboro1 sp_cor icas_in nif_fild01".split(" "));
async function escolheMapa(atual,titulo="Onde se passa a cena?"){
const d=await espera("base");if(!d)return null;
const cidade=(m)=>CIDADES.has(m.id),campo=(m)=>/fild|_fd|field/.test(m.id),inst=(m)=>/^\d@/.test(m.id);
return escolher({titulo,atual,lista:d[0].mapas,grande:true,tam:148,placeholder:"Buscar mapa: prontera, gef_fild, calabouço…",desenha:(m)=>figura(()=>miniMapa(m.id),132,104,{maior:1}),legenda:(m)=>m.id,dica:(m)=>m.nome + " (" + m.id + ", " + m.w + " × " + m.h + ")",
filtros:[{nome:"Cidades",so:cidade},{nome:"Campos",so:campo},{nome:"Calabouços",so:(m)=>!cidade(m)&&!campo(m)&&!inst(m)&&!m.dentro},{nome:"Instâncias",so:inst},{nome:"Interiores",so:(m)=>m.dentro},{nome:"Todos"}],filtro:atual?5:0});
}
const temTexto=(a,b)=>dobra(a).includes(dobra(b));
return{figura,retrato,iconeSkill,listaBusca,escolher,escolheMonstro,escolheNpc,escolheItem,escolheSkill,escolheEmote,escolheEfeito,escolheAura,escolheStatus,escolheSom,escolheMusica,escolheIlustracao,escolheMapa,temTexto};
})();
const m_campos=(()=>{
const{ed}=m_editor;
const{el,icone,botao,troca,aviso,milhar,lerNumero}=m_ui;
const{TIPOS,CLIMA_VISTO,FOGOS,NOITE,OBJETOS,TELAS,CONDICOES,ICONES,NIVEIS,SUMICOS}=m_eventos;
const{dados,jaTem}=m_dados;
const{camposSkill,moldeSkill,CURAS}=m_roteiro;
const{foraDoCp1252}=m_rrf;
const{semNoite}=m_formatos;
const{jogo,iconeItem,ilustracaoDoJogo,tocaSom}=m_jogo;
const{retrato,figura,iconeSkill,escolheMonstro,escolheItem,escolheSkill,escolheEmote,escolheEfeito,escolheAura,escolheStatus,escolheSom,escolheMusica,escolheIlustracao}=m_escolher;
const NOTA_FOGOS="Os fogos assobiam 5 segundos depois do comando e estouram 2 segundos mais tarde: quatro faíscas pequenas, sempre um pouco acima e à esquerda do centro da tela, seja quem for que recebeu o efeito. Para um céu mais cheio, ponha vários comandos juntos. Esse tempo não acelera junto com o replay: em ×2, a cena pode acabar antes.";
const ajuste={};
const ligaAparencia=(fn)=>{ajuste.look=fn;};
const moldeDe=(id)=>moldeSkill({skills:jaTem("skills")},id);
const nomeDe=(lista,id,sem)=>{const l=jaTem(lista),x=l&&l.id.get(id);return x?x.nome:sem;};
const SETAS=[[1,"↖","noroeste"],[0,"↑","norte (para cima)"],[7,"↗","nordeste"],[2,"←","oeste"],null,[6,"→","leste"],[3,"↙","sudoeste"],[4,"↓","sul (para baixo)"],[5,"↘","sudeste"]];
function campoNumero(v,o,muda){
const e=el("input.num",{type:"text",inputMode:"decimal",value:v?milhar(v):o.auto?"":"0",placeholder:o.auto||"","aria-label":o.nome});
const le=()=>{if(!e.value.trim()&&o.auto)return 0;const n=lerNumero(e.value);return n===null?null:Math.round(Math.max(o.min??0,Math.min(o.max??2e9,n)));};
e.addEventListener("input",()=>{const n=le();e.classList.toggle("ruim",n===null);if(n!==null)muda(n);});
e.addEventListener("blur",()=>{const n=le();e.classList.remove("ruim");e.value=n?milhar(n):o.auto?"":n===null?(v?milhar(v):"0"):"0";});
e.addEventListener("focus",()=>e.select());
e.addEventListener("keydown",(k)=>{if(k.key!=="ArrowUp"&&k.key!=="ArrowDown")return;k.preventDefault();const n=le()||0,p=(o.passo||(n>=100000?10000:n>=10000?1000:n>=1000?100:n>=100?10:1))*(k.key==="ArrowUp"?1:-1),q=Math.max(o.min??0,Math.min(o.max??2e9,n + p));e.value=milhar(q);muda(q);});
return e;
}
function campoTempo(v,o,muda){
const tx=(ms)=>(ms?(ms / 1000).toFixed(2).replace(/0$/,"").replace(".",","):o.zero?"":"0,0"),e=el("input.num",{type:"text",inputMode:"decimal",value:tx(v),placeholder:o.zero||"","aria-label":o.nome});
const le=()=>{if(!e.value.trim())return o.zero?0:null;const n=parseFloat(e.value.replace(",","."));return isFinite(n)&&n>=0?Math.round(Math.min(3600,n)*1000):null;};
const passo=(d)=>{const n=Math.max(0,Math.round(((le()||0)+ d*500)/ 100)*100);e.value=tx(n);muda(n);};
e.addEventListener("input",()=>{const n=le();e.classList.toggle("ruim",n===null);if(n!==null)muda(n);});
e.addEventListener("blur",()=>{const n=le();e.classList.remove("ruim");e.value=tx(n===null?v:n);});
e.addEventListener("focus",()=>e.select());
e.addEventListener("keydown",(k)=>{if(k.key==="ArrowUp"||k.key==="ArrowDown"){k.preventDefault();passo(k.key==="ArrowUp"?1:-1);}});
return el("span.tempo" +(o.zero?".longo":""),null,botao("menos","Meio segundo a menos",()=>passo(-1),{tabIndex:-1}),e,el("i",null,"s"),botao("mais","Meio segundo a mais",()=>passo(1),{tabIndex:-1}));
}
function campoTexto(v,o,muda){
const nota=el("small.nota-campo",{hidden:true}),e=el(o.longo?"textarea":"input",{value:v||"",rows:o.longo?3:undefined,type:o.longo?undefined:"text",maxLength:o.max||240,placeholder:o.dica||"","aria-label":o.nome,spellcheck:"true"});
const ve=()=>{const f=foraDoCp1252(e.value);nota.hidden=!f.length;nota.textContent=f.length?"O jogo não tem: " + f.slice(0,6).join(" ")+ " (vira “?”)":"";};
e.addEventListener("input",()=>{ve();muda(e.value);});ve();
return el("span.com-nota",null,e,nota);
}
function campoEscolha(v,de,o,muda){
const ks=Object.keys(de);if(o.az)ks.sort((a,b)=>de[a].localeCompare(de[b],"pt"));
const conv=(k)=>(o.bool?k==="true":o.num?+k:k);
if(ks.length<=3&&ks.every((k)=>de[k].length<20)){
const g=el("span.gomos",{role:"radiogroup","aria-label":o.nome});
for(const k of ks)g.append(el("button",{role:"radio","aria-checked":String(String(v)===k),onclick:(e)=>{for(const b of g.children)b.setAttribute("aria-checked",String(b===e.currentTarget));muda(conv(k));}},de[k]));
return g;
}
const s=el("select",{"aria-label":o.nome,onchange:()=>muda(conv(s.value))},ks.map((k)=>el("option",{value:k,selected:String(v)===k},de[k])));
return s;
}
function campoDirecao(v,nome,muda){
const g=el("span.rosa",{role:"radiogroup","aria-label":nome});
for(const s of SETAS)g.append(s?el("button",{role:"radio",title:"Para o " + s[2],"aria-label":"Para o " + s[2],"aria-checked":String(s[0]===v),onclick:(e)=>{for(const b of g.children)b.setAttribute("aria-checked",String(b===e.currentTarget));muda(s[0]);}},s[1]):el("i"));
return g;
}
const botaoEscolha=(fig,texto,faz,sub)=>el("button.escolha",{onclick:faz},fig,el("span",null,texto,sub?el("small",null,sub):null),icone("desce",14));
function campoAtor(v,o,muda,e){
const c=ed.cena,quem=ed.proj.elenco.filter((a)=>c.marcas[a.id]&&(o.eu||a.id!==e.a));
const s=el("select",{"aria-label":o.nome,onchange:()=>muda(s.value)},o.vazio||!v?el("option",{value:"",selected:!v},o.vazio||"Escolha…"):null,quem.map((a)=>el("option",{value:a.id,selected:a.id===v},a.id===e.a?"Em si mesmo":a.nome)));
return el("span.junto",null,s,botao("mira","Clicar em alguém no palco",async()=>{const id=await ed.pedeAtor({titulo:"Clique em quem será o alvo",so:(a)=>quem.includes(a)});if(id){s.value=id;muda(id);}}));
}
function campoCelula(p,o,muda,raio){
const xs=el("input.num.curto",{type:"number",min:0,max:1023,value:p.x,"aria-label":"Coluna (x)"}),ys=el("input.num.curto",{type:"number",min:0,max:1023,value:p.y,"aria-label":"Linha (y)"});
const m=()=>muda(Math.max(0,xs.value|0),Math.max(0,ys.value|0));
xs.addEventListener("change",m);ys.addEventListener("change",m);
return el("span.junto",null,el("button.bt.mini",{onclick:async()=>{const q=await ed.pedeCelula({titulo:"Clique na célula",raio:raio||0});if(q)muda(...q,true);}},icone("mira",16),"No palco"),xs,ys);
}
const PASSOS={0:"A dele",300:"Bem devagar",200:"Devagar",150:"Normal",110:"Rápida",75:"Correndo",50:"Disparado"};
function formulario(caixa,e){
const tp=TIPOS[e.tipo],refaz=()=>formulario(caixa,e);
const muda=(id,v,o={})=>{ed.muda(()=>{e.p[id]=v;},{chave:e.id + id,origem:"form"});ed.cabeNaCena(e.id);if(o.refaz)refaz();};
const linhas=[],linha=(nome,controle,larga)=>linhas.push(el("label.campo" +(larga?".larga":""),null,el("span.rot",null,nome),controle));
const falta={item:"itens",skill:"skills",alvoSkill:"skills",mob:"monstros",status:"status",efeito:"base",chapeu:"base",emote:"base"};
for(const c of tp.campos)if(falta[c.tipo]&&!jaTem(falta[c.tipo])){dados(falta[c.tipo]).then(refaz).catch((x)=>aviso(x.message,{erro:true}));troca(caixa,el("p.nota",null,"Carregando a lista…"));return;}
const mol=e.tipo==="skill"&&e.p.skill?moldeDe(e.p.skill):null,serve=mol?camposSkill(mol,e.p):{};
const raioSkill=mol?(mol.chao?Math.max(mol.chao.raio,...mol.chao.cel.map((q)=>Math.max(Math.abs(q[0]),Math.abs(q[1])))):2):0;
for(const c of tp.campos){
const v=e.p[c.id],o=c;
if(e.tipo==="skill"){
if(c.id!=="skill"&&!mol)continue;
if(c.so&&!serve[c.so])continue;
if((c.id==="rep"||c.id==="gap")&&serve.area&&e.p.atinge==="nenhum")continue;
if(c.id==="gap"&&e.p.rep<2)continue;
}
switch(c.tipo){
case "celula":linha(c.nome,campoCelula(e.p,o,(x,y,r)=>{ed.muda(()=>{e.p.x=x;e.p.y=y;},{origem:"form"});ed.cabeNaCena(e.id);if(r)refaz();}));break;
case "passo":linha(c.nome,campoEscolha(v,PASSOS[v]?PASSOS:{...PASSOS,[v]:v + " ms por célula"},{nome:c.nome,num:true},(x)=>muda(c.id,x)));break;
case "escolha":linha(c.nome,campoEscolha(v,c.id==="faz"?resultados(serve,mol,v):c.id==="atinge"&&serve.cura?{...c.de,area:"Companheiros dentro da área"}:c.id==="cond"?condicoes(ed.ator_(e.a),v):c.de,c,(x)=>muda(c.id,x,{refaz:e.tipo==="skill"})));break;
case "direcao":linha(c.nome,campoDirecao(v,c.nome,(x)=>muda(c.id,x)));break;
case "longo":linha(c.nome,campoTexto(v,{longo:true,nome:c.nome,dica:e.tipo==="falar"?"O que " +((ed.ator_(e.a)||{}).nome||"")+ " diz?":""},(x)=>muda(c.id,x)),true);break;
case "texto":linha(c.nome,campoTexto(v,{nome:c.nome,max:70,dica:c.dica},(x)=>muda(c.id,x)),true);break;
case "ms":linha(c.nome,campoTempo(v,{nome:c.nome,zero:c.zero||(c.id==="durChao"?"a da habilidade":null)},(x)=>muda(c.id,x)));break;
case "numero":{
const auto=e.tipo==="skill"&&c.id==="nivel"?"máximo":e.tipo==="skill"&&c.id==="vezes"?"os dela":null;
linha(c.nome,campoNumero(v,{...c,min:auto?0:c.min,auto},(x)=>muda(c.id,x,{refaz:c.id==="rep"&&x>1!==v>1})));break;
}
case "pct":{const n=el("output",null,v + "%"),r=el("input",{type:"range",min:0,max:100,value:v,"aria-label":c.nome,oninput:()=>{n.textContent=r.value + "%";muda(c.id,+r.value);}});linha(c.nome,el("span.junto",null,r,n));break;}
case "faixa":{const n=el("output",null,v +(c.un||"")),r=el("input",{type:"range",min:c.min,max:c.max,step:c.passo,value:v,"aria-label":c.nome,oninput:()=>{n.textContent=r.value +(c.un||"");muda(c.id,+r.value);}});linha(c.nome,el("span.junto",null,r,n));break;}
case "cor":linha(c.nome,el("input",{type:"color",value:v,"aria-label":c.nome,oninput:(x)=>muda(c.id,x.target.value)}));break;
case "sim":linha(c.nome,el("input.chave",{type:"checkbox",role:"switch",checked:!!v,onchange:(x)=>muda(c.id,x.target.checked)}));break;
case "ator":linha(c.nome,campoAtor(v,c,(x)=>muda(c.id,x),e));break;
case "alvoSkill":
if(mol.alvo==="c")linha("Onde",campoCelula(e.p,o,(x,y,r)=>{ed.muda(()=>{e.p.x=x;e.p.y=y;},{origem:"form"});if(r)refaz();},raioSkill));
else if(mol.alvo==="p")linha(c.nome,campoAtor(e.p.noOutro?v:"",{nome:c.nome,vazio:"Em si mesmo"},(x)=>{ed.muda(()=>{e.p.alvo=x;e.p.noOutro=!!x;},{origem:"form"});refaz();},e));
else linha(c.nome,campoAtor(v,{nome:c.nome,eu:mol.alvo==="i"||v===e.a,vazio:mol.alvo==="a"?"Em si mesmo":null},(x)=>muda(c.id,x),e));
break;
case "skill":linha(c.nome,botaoEscolha(mol&&jogo.ligado?iconeSkill(mol):icone("raio"),mol?mol.nome:"Escolher…",async()=>{const s=await escolheSkill(ed.ator_(e.a),v);if(s){trocaSkill(e,s);refaz();}}),true);break;
case "emote":linha(c.nome,botaoEscolha(jogo.ligado?retrato(ed.palco.fazEmote(v),30,26):icone("fala"),(jaTem("base").emote.get(v)||{nome:"Emoção " + v}).nome,async()=>{const x=await escolheEmote(v);if(x)muda(c.id,x.id,{refaz:true});}),true);break;
case "item":{const it=jaTem("itens").id.get(v);linha(c.nome,botaoEscolha(jogo.ligado&&it?figura(()=>iconeItem(it.icone),24,24):icone("item"),it?it.nome:"Item " + v,async()=>{const x=await escolheItem(v,c.uso);if(x)muda(c.id,x.id,{refaz:true});}),true);break;}
case "efeito":{const f=jaTem("base").efeito.get(v);linha(c.nome,botaoEscolha(icone("fx"),v?(f?f.nome:"Efeito " + v):"Sem efeito",async()=>{const x=await escolheEfeito(v,c.vazio);if(x)muda(c.id,x==="nenhum"?0:x.id,{refaz:true});}),true);
if(f&&f.dura===0&&e.tipo==="efeito")linhas.push(el("p.nota",null,"Este efeito fica até a cena trocar. Para apagar antes, use Tirar efeito."));
if(e.tipo==="efeito")linha("Número",campoNumero(v,{min:0,max:3000,nome:"Número do efeito",passo:1},(x)=>muda(c.id,x)));if(v===FOGOS.n&&e.tipo!=="tiraEfeito")linhas.push(el("p.nota",null,NOTA_FOGOS));break;}
case "mob":{const m=jaTem("monstros").id.get(v);linha(c.nome,botaoEscolha(m&&jogo.ligado?retrato(ed.palco.fazBicho(m),40,34):icone("monstro"),m?m.nome:"Monstro " + v,async()=>{const x=await escolheMonstro(v,"Vira que monstro?");if(x)muda(c.id,x.id,{refaz:true});}),true);break;}
case "chapeu":{const a=jaTem("base").chapeuId.get(v);linha(c.nome,botaoEscolha(icone("fx"),a?a.nome:"Aura " + v,async()=>{const x=await escolheAura(v,ed.ator_(e.a));if(x)muda(c.id,x.id,{refaz:true});}),true);break;}
case "status":linha(c.nome,botaoEscolha(icone("fx"),nomeDe("status",v,"Status " + v),async()=>{const x=await escolheStatus(v);if(x)muda(c.id,x.id,{refaz:true});}),true);break;
case "som":linha(c.nome,el("span.junto",null,botaoEscolha(icone("som"),String(v).replace(/\.wav$/,""),async()=>{const x=await escolheSom(v);if(x)muda(c.id,x.id,{refaz:true});}),jogo.ligado?botao("toca","Ouvir",()=>tocaSom(v).catch((x)=>aviso(x.message,{erro:true}))):null),true);break;
case "musica":linha(c.nome,botaoEscolha(icone("som"),"Música " + v,async()=>{const x=await escolheMusica(v);if(x)muda(c.id,x.id,{refaz:true});}),true);break;
case "ilustracao":linha(c.nome,botaoEscolha(jogo.ligado?figura(()=>ilustracaoDoJogo(v),34,44):icone("boneco"),String(v).replace(/\.bmp$/,""),async()=>{const x=await escolheIlustracao(v);if(x)muda(c.id,x.id,{refaz:true});}),true);break;
case "clima":{const b=jaTem("base");const de=Object.fromEntries((b?b.clima:[]).map((q)=>[q.id,q.nome +(CLIMA_VISTO.has(q.id)?"":" (teste)")]));if(!de[v])de[v]="Clima " + v + " (o jogo não mostra)";linha(c.nome,campoEscolha(v,de,{nome:c.nome,num:true},(x)=>muda(c.id,x,{refaz:true})),true);if(e.tipo==="tiraClima")break;if(v===NOITE.n)linhas.push(el("p.nota",null,"A noite escurece o chão e as construções. As pessoas, a água e os efeitos continuam claros. No começo da cena (0 s), ela já abre de noite."));if(v===NOITE.n&&ed.palco.nome===ed.cena.mapa&&ed.palco.sol()&&semNoite(ed.palco.sol()))linhas.push(el("p.nota.teste",null,"Neste mapa a noite quase não aparece: ele já é escuro."));if(v===FOGOS.n)linhas.push(el("p.nota",null,NOTA_FOGOS + " Repetem até o fim da cena."));linhas.push(el("p.nota",null,"Um clima se junta ao que já está no ar; a ação Parar clima ou a troca de cena limpa o ar."));break;}
case "look":linha(c.nome,botaoEscolha(icone("look"),Object.keys(v||{}).length?resumoLook(v):"Escolher o que muda…",async()=>{const a=ed.ator_(e.a),novo=await ajuste.look(a,v||{});if(novo)muda(c.id,novo,{refaz:true});}),true);break;
case "paginas":{
const lst=el("div.paginas"),ps=v&&v.length?v.slice():[""];
const poe=()=>troca(lst,ps.map((t,i)=>el("div.pagina",null,el("span.n",null,i + 1),campoTexto(t,{longo:true,nome:"Página " +(i + 1),max:500,dica:"O que a janela diz"},(x)=>{ps[i]=x;muda(c.id,ps.slice());}),ps.length>1?botao("lixo","Tirar esta página",()=>{ps.splice(i,1);muda(c.id,ps.slice());poe();}):null)),
el("button.bt.mini",{onclick:()=>{ps.push("");muda(c.id,ps.slice());poe();lst.querySelectorAll("textarea")[ps.length - 1].focus();}},icone("mais",16),"Mais uma página"));
poe();linha(c.nome,lst,true);break;
}
}
}
const g=ed.proj.gravador;
if(e.tipo==="sumir"&&g.modo==="ator"&&g.ator===e.a)linhas.push(el("p.nota",null,"Como é quem grava, ele fica invisível e a câmera continua parada onde ele está. No jogo, a barrinha de vida dele continua na tela."));
troca(caixa,linhas);
}
function resultados(serve,mol,v){
const nome={dano:"Dá dano",cura:"Cura",nada:"Só o efeito"},out={"":"Como no jogo: " + nome[serve.natural].toLowerCase()};
for(const k in nome)if(k!==serve.natural||k===v||(k==="cura"&&mol.alvo==="p"))out[k]=k==="cura"&&mol.alvo==="p"?"Cura em volta":nome[k];
return out;
}
const condicoes=(a,v)=>Object.fromEntries(Object.entries(CONDICOES).filter(([k,c])=>k===v||c.so!=="mob"||!a||a.tipo!=="pc").map(([k,c])=>[k,c.nome]));
function trocaSkill(e,s){
const m=moldeDe(s.id);
ed.muda(()=>{
e.p.skill=s.id;e.p.nivel=0;e.p.vezes=0;e.p.faz="";e.p.durChao=0;e.p.conj=Math.min(m.conj||0,10000);
if(m.alvo==="i"&&!e.p.alvo)e.p.alvo=ed.alvoPara(e.a)||e.a;
if(m.alvo==="a"&&CURAS.has(s.id)===false)e.p.alvo=e.p.alvo||"";
if(m.alvo==="c"&&!e.p.x&&!e.p.y){const al=ed.alvoPara(e.a),q=ed.onde(al||e.a);if(q)[e.p.x,e.p.y]=q;}
},{origem:"form"});
ed.cabeNaCena(e.id);
}
const curto=(s,n=60)=>{s=String(s||"").replace(/\s+/g," ").trim();return s.length>n?s.slice(0,n - 1)+ "…":s;};
const PECAS_NOME={classe:"classe",cabelo:"cabelo",corCabelo:"cor do cabelo",corRoupa:"cor da roupa",topo:"chapéu",meio:"rosto",baixo:"boca",capa:"capa",arma:"arma",escudo:"escudo",auras:"efeitos"};
const resumoLook=(l)=>curto(Object.keys(l).filter((k)=>PECAS_NOME[k]).map((k)=>PECAS_NOME[k]).join(", ")||"nada",40);
const secs=(ms)=>(ms / 1000).toFixed(1).replace(".",",").replace(",0","")+ " s";
function descreve(e,proj=ed.proj){
const p=e.p,nome=(id)=>{const a=proj.elenco.find((q)=>q.id===id);return a?a.nome:"?";},b=jaTem("base"),tp=TIPOS[e.tipo];
const r=(curta,frase,falta)=>({curta,frase:frase||curta.toLowerCase(),falta:!!falta});
switch(e.tipo){
case "andar":return r("Anda","anda até " + p.x + ", " + p.y +(p.atravessa?", por cima de tudo":""));
case "virar":return r("Vira","vira para o " +(SETAS.find((s)=>s&&s[0]===p.dir)||[])[2]);
case "sentar":return r(p.sim?"Senta":"Levanta");
case "deitar":return r(p.sim?"Deita":"Levanta",p.sim?"cai no chão, fingindo de morto":"levanta do chão");
case "deslizar":return r({desliza:"Desliza",salta:"Salta",aparece:"Teleporta"}[p.modo]||"Desliza",({desliza:"desliza",salta:"salta",aparece:"aparece"}[p.modo]||"desliza")+ " até " + p.x + ", " + p.y);
case "falar":return r(p.texto?"“" + curto(p.texto,40)+ "”":"Fala vazia",p.texto?"diz “" + curto(p.texto,120)+ "”":"fala (sem texto ainda)",!String(p.texto).trim());
case "emote":{const m=b&&b.emote.get(p.n);return r(m?m.nome:"Emoção","faz a emoção " +(m?m.nome:p.n));}
case "placa":return r(p.texto?curto(p.texto,30):"Placa","abre " +(p.tipo==="loja"?"a loja":"a sala")+ " “" + curto(p.texto,60)+ "”");
case "icone":return r(ICONES[p.n]||"Ícone","mostra o ícone " +(ICONES[p.n]||p.n));
case "skill":{if(!p.skill)return r("Habilidade?","usa uma habilidade (falta escolher)",true);const m=moldeDe(p.skill);const onde=m.alvo==="c"?" em " + p.x + ", " + p.y:(m.alvo==="p"&&!p.noOutro)||!p.alvo?"":p.alvo===e.a?" em si mesmo":" em " + nome(p.alvo);return r(m.nome,"usa " + m.nome + onde +({dano:" e dá dano",cura:" e cura",nada:", só com o efeito"}[p.faz]||""),m.alvo==="i"&&!p.alvo);}
case "atacar":return r("Ataca " +(p.alvo===e.a?"a si mesmo":p.alvo?nome(p.alvo):"?"),"ataca " +(p.alvo===e.a?"a si mesmo":p.alvo?nome(p.alvo):"(falta o alvo)")+(p.rep>1?", " + p.rep + " golpes":""),!p.alvo);
case "vida":return r("Vida " + p.pct + "%","fica com " + p.pct + "% da vida");
case "condicao":{const c=CONDICOES[p.cond]||{};return r(c.nome||"Condição","fica " + String(c.nome||p.cond).toLowerCase()+ " por " + secs(p.dur));}
case "item":return r(nomeDe("itens",p.item,"Item " + p.item),"usa " + nomeDe("itens",p.item,"o item " + p.item));
case "pegar":return r("Pega o item","pega o item do chão");
case "visual":return r("Troca " + resumoLook(p.look||{}),"troca " + resumoLook(p.look||{}),!Object.keys(p.look||{}).length);
case "montaria":return r(p.sim?"Monta":"Desmonta",p.sim?"monta":"desce da montaria");
case "transformar":return r("Vira " + nomeDe("monstros",p.mob,"monstro"),"vira " + nomeDe("monstros",p.mob,"o monstro " + p.mob));
case "tamanho":return r({gigante:"Gigante",pequeno:"Pequeno"}[p.v]||"Tamanho normal",{gigante:"fica gigante",pequeno:"fica pequeno"}[p.v]||"volta ao tamanho normal");
case "aura":{const a=b&&b.chapeuId.get(p.n);return r(a?a.nome:"Aura",(p.sim?"liga a aura ":"desliga a aura ")+(a?a.nome:p.n));}
case "efeito":{const f=b&&b.efeito.get(p.n);return r(f?f.nome:"Efeito " + p.n,"ganha o efeito " +(f?f.nome:p.n));}
case "tiraEfeito":{const f=b&&b.efeito.get(p.n);return r("Tira " +(f?f.nome:"efeito " + p.n),"perde o efeito " +(f?f.nome:p.n),!p.n);}
case "nivel":return r(NIVEIS[p.n]||"Nível","brilha: " + String(NIVEIS[p.n]||p.n).toLowerCase());
case "mvp":return r("MVP!","recebe a placa de MVP");
case "status":return r(nomeDe("status",p.efst,"Status " + p.efst),"fica com " + nomeDe("status",p.efst,"o status " + p.efst)+(p.dur?" por " + secs(p.dur):""));
case "esferas":return r(p.n + " esferas","fica com " + p.n + " esferas");
case "barra":return r("Barra","mostra uma barra de " + secs(p.dur));
case "surgir":return r("Aparece","aparece em " + p.x + ", " + p.y);
case "sumir":return r(SUMICOS[p.modo]||"Sai","sai de cena (" + String(SUMICOS[p.modo]||"").toLowerCase()+ ")");
case "anuncio":return r(p.texto?curto(p.texto,40):"Anúncio vazio","anúncio na tela: “" + curto(p.texto,120)+ "”",!String(p.texto).trim());
case "dialogo":{const t=(p.paginas||[]).find((q)=>String(q).trim());return r((p.nome||nome(p.npc)||"NPC").replace("?","NPC")+ ": " + curto(t||"vazio",30),"janela de conversa" +(p.npc?" com " + nome(p.npc):"")+ ": “" + curto(t,100)+ "”",!t);}
case "portal":return r("Portal","há um portal em " + p.x + ", " + p.y);
case "ilustracao":return r(curto(p.arquivo.replace(".bmp",""),24),"ilustração " + p.arquivo);
case "som":return r(p.arquivo.replace(".wav",""),"toca o som " + p.arquivo);
case "musica":return r("Música " + p.nome,"a música passa a ser a " + p.nome);
case "tiraClima":{const f=b&&b.efeito.get(p.n);return r("Para " +(f?f.nome:"o clima"),"para o clima: " +(f?f.nome.toLowerCase():p.n));}
case "clima":{const f=b&&b.efeito.get(p.n);return r(f?f.nome:"Clima","o tempo muda: " +(f?f.nome.toLowerCase():p.n));}
case "itemCai":return r(nomeDe("itens",p.item,"Item " + p.item),"cai no chão: " + nomeDe("itens",p.item,"item " + p.item)+(p.qtd>1?" × " + p.qtd:""));
case "objeto":{const o=OBJETOS[p.n];return r(o?o[0]:"Objeto",(o?o[0].toLowerCase():"objeto")+ " em " + p.x + ", " + p.y);}
case "tela":{const q=TELAS[p.v]||TELAS.apaga;return r(q.nome.replace(/ \(.*/,""),"na tela: " + q.nome.toLowerCase()+(p.dur?" por " + secs(p.dur):""));}
case "ganhou":return r("Ganhou " + nomeDe("itens",p.item,"item " + p.item),"aparece o aviso de item: " + nomeDe("itens",p.item,"item " + p.item)+(p.qtd>1?" × " + p.qtd:""));
case "camSeguir":return r("Segue " +(p.alvo?nome(p.alvo):"?"),"a câmera segue " +(p.alvo?nome(p.alvo):"(falta escolher)"),!p.alvo);
case "camIr":return r(p.modo==="corta"?"Corta":"Passeia","a câmera " +(p.modo==="corta"?"corta para ":"passeia até ")+ p.x + ", " + p.y);
case "camAngulo":return r("Ângulo","a câmera muda: distância " + p.dist + ", giro " + p.giro + "°, altura " + p.alt + "°");
}
return r(tp.nome,tp.nome.toLowerCase());
}
return{ligaAparencia,campoNumero,campoTempo,campoTexto,campoEscolha,campoDirecao,formulario,trocaSkill,resumoLook,descreve};
})();
const m_saida=(()=>{
const{ed}=m_editor;
const{el,icone,aviso,janela,menu}=m_ui;
const{novoEvento}=m_projeto;
const{jaTem}=m_dados;
const{anda,celulaLivre}=m_mapa;
const{PORTAL,entraNoPortal,fimDasAcoes}=m_roteiro;
const{campoEscolha}=m_campos;
const{escolheMapa}=m_escolher;
const nomeDaCena=(i)=>{const c=ed.proj.cenas[i],b=jaTem("base"),m=b&&b.mapa.get(c.mapa);return c.nome||(m?m.nome:c.mapa);};
const ehPortal=(e)=>e.tipo==="portal"||(e.tipo==="skill"&&e.p.skill===PORTAL);
const lista=(nomes)=>(nomes.length<2?nomes.join(""):nomes.slice(0,-1).join(", ")+ " e " + nomes[nomes.length - 1]);
async function cenaSeguinte(){
const i=ed.iCena,tinha=!!ed.cena,m=await escolheMapa(null,"Onde se passa a " +(tinha?"próxima":"primeira")+ " cena?");
if(!m)return;
await ed.novaCena(m.id);
if(tinha)aviso("A cena " +(i + 2)+ " começa quando a cena " +(i + 1)+ " acaba.",{acao:"Ver a passagem",faz:()=>ed.verPassagem(i),ms:9000});
}
async function entrarNoPortal(o={}){
const c=ed.cena,i=ed.iCena;
if(!c||!ed.sim)return;
ed.largaPega();ed.assenta();
const g=ed.proj.gravador.modo==="ator"?ed.proj.gravador.ator:null;
const pcs=ed.proj.elenco.filter((a)=>a.tipo==="pc"&&c.marcas[a.id]).sort((a,b)=>(b.id===g)-(a.id===g));
if(!pcs.length){aviso("Não há nenhum personagem nesta cena para entrar no portal.");return;}
const ps=ed.sim.chao.filter((q)=>q.portal);
let porta=(o.ev&&ps.find((q)=>q.ev===o.ev.id))||ps[ps.length - 1],novo=null;
const m=ed.palco.m,perto=(x,y)=>(m&&!anda(m,x,y)?celulaLivre(m,x,y,8):[x,y]);
if(!porta){
const q=await ed.pedeCelula({titulo:"Clique onde fica o portal"});
if(!q||ed.cena!==c)return;
const[x,y]=perto(...q);
novo=novoEvento("portal",0,null,{x,y});porta={t:-1000,x,y};
}
const t=Math.round(Math.max(1000,ed.t,fimDasAcoes(c,ed.sim),porta.t + 700)),[px,py]=perto(porta.x,porta.y);
const vao=new Set(!o.quem||o.quem.includes(g)?pcs.map((a)=>a.id):o.quem),tem=i + 1<ed.proj.cenas.length,depois=el("div.depois");
let para=tem?"prox":"nova";
const ok=el("button.bt.forte",{onclick:()=>j.fecha(true)}),acaba=()=>(g?vao.has(g):vao.size===pcs.length);
const pinta=()=>{
const a=g&&ed.ator_(g);
ok.disabled=!vao.size;
ok.textContent=acaba()&&para==="nova"?"Escolher o mapa":"Pronto";
depois.replaceChildren(...(acaba()
?[tem?campoEscolha(para,{prox:"Cena " +(i + 2),nova:"Cena nova"},{nome:"Para onde"},(v)=>{para=v;pinta();}):null,
el("p.nota",null,para==="prox"?"A cena " +(i + 1)+ " acaba aqui e o filme segue na cena " +(i + 2)+ ", em " + nomeDaCena(i + 1)+ ".":"A cena " +(i + 1)+ " acaba aqui. Escolha o mapa, e todos chegam nele na cena " +(i + 2)+ ".")].filter(Boolean)
:[el("p.nota",null,!vao.size?"Marque quem entra.":a?"A cena continua com quem ficou. Para o mapa mudar, " + a.nome + " também precisa entrar: é quem grava o filme.":"A cena continua com quem ficou.")]));
};
const chips=pcs.map((a)=>{const b=el("button.chip.marca" +(vao.has(a.id)?".on":""),{"aria-pressed":String(vao.has(a.id)),onclick:()=>{if(vao.has(a.id))vao.delete(a.id);else vao.add(a.id);b.classList.toggle("on",vao.has(a.id));b.setAttribute("aria-pressed",String(vao.has(a.id)));pinta();}},icone("certo",14),a.nome,a.id===g?el("span.selo",{title:"Quem grava o filme"},icone("camera",14)):null);return b;});
const j=janela({titulo:"Entrar no portal",classe:"curta",pe:[el("button.bt",{onclick:()=>j.fecha()},"Cancelar"),ok]},el("h3",null,"Quem entra"),el("div.chips",null,chips),el("h3",null,"E depois"),depois);
pinta();
if(!(await j.fim)||ed.cena!==c)return;
const sai=acaba(),mapa=sai&&para==="nova"?await escolheMapa(null,"Para onde o portal leva?"):null;
if((sai&&para==="nova"&&!mapa)||ed.cena!==c)return;
const quem=pcs.filter((a)=>vao.has(a.id)),q=entraNoPortal(ed.proj,c,ed.ctx,{x:px,y:py,quem:quem.map((a)=>a.id),t}),longe=q.longe.map((id)=>ed.ator_(id).nome);
const aplica=()=>{
if(novo)c.eventos.push(novo);
const e=c.eventos.find((x)=>x.id===porta.ev);
if(e){e.p.x=px;e.p.y=py;}
if(e&&porta.fim<q.fim + 300){if(e.tipo==="portal")e.p.dur=0;else e.p.durChao=q.fim - porta.t + 1000;}
c.eventos.push(...q.eventos);
c.dur=sai?q.fim:Math.max(c.dur,q.fim + 1000);
};
const ver={acao:"Ver a passagem",faz:()=>ed.verPassagem(i,Math.max(0,q.inicio - 600)),ms:12000};
if(mapa)await ed.novaCena(mapa.id,{antes:aplica,quem:quem.map((a)=>a.id)});
else{ed.muda(aplica);if(sai)await ed.abreCena(i + 1);else{ed.seleciona({tipo:"cena"});ed.vaiPara(q.inicio);}}
if(sai)aviso(lista(quem.map((a)=>a.nome))+(quem.length>1?" entram":" entra")+ " no portal, e a cena " +(i + 2)+ " começa em " + nomeDaCena(i + 1)+ ".",ver);
if(longe.length)aviso("Sem caminho a pé até o portal: " + lista(longe)+ ". Na cena, " +(longe.length>1?"somem de onde estão.":"some de onde está."),{erro:true});
}
const menuProxima=(x,y)=>menu(x,y,[{nome:"Todos entram num portal…",icone:"entra",faz:()=>entrarNoPortal()},{nome:"Só mudar de mapa…",icone:"cena",faz:cenaSeguinte}]);
return{nomeDaCena,ehPortal,cenaSeguinte,entrarNoPortal,menuProxima};
})();
const m_tempo=(()=>{
const{ed}=m_editor;
const{el,icone,botao,menu,troca,relogio,arrasta,janela,leLocal,guardaLocal,confirma,lerTempo}=m_ui;
const{TIPOS}=m_eventos;
const{descreve}=m_campos;
const{jogo}=m_jogo;
const{jaTem}=m_dados;
const{retrato}=m_escolher;
const{cenaSeguinte,menuProxima}=m_saida;
const FAIXA=26,RESPIRO=3,ICONE={mov:"mov",fala:"fala",luta:"luta",item:"item",look:"look",fx:"fx",vai:"entra",cena:"cena",som:"som",cam:"camera"};
const PUXA={skill:"conj"};
const iconeTipo=(tp)=>ICONE[tp.cor]||"mais";
const esticavel=(e)=>"dur" in e.p&&e.tipo!=="anuncio"?"dur":PUXA[e.tipo]&&e.p.conj?PUXA[e.tipo]:null;
function montaTempo(caixa){
let px=leLocal("tempo",60)/ 1000;
let arrastando=null,rolando=false;
const nomes=el("div.tp-nomes"),regua=el("canvas.tp-regua"),trilho=el("div.tp-trilho"),agulha=el("div.tp-agulha",null,el("i")),fimCena=el("div.tp-fim",{title:"Fim da cena: arraste para mudar a duração"}),guia=el("div.tp-guia",{hidden:true});
const rola=el("div.tp-rola",null,el("div.tp-dentro",null,regua,trilho,fimCena,guia,agulha)),dentro=rola.firstChild,canto=el("div.tp-canto");
const corpo=el("div.tp-corpo",null,el("div.tp-lado",null,canto,nomes),rola);
caixa.append(corpo);
const prox=el("button.tp-prox",{onpointerdown:(e)=>e.stopPropagation(),ondblclick:(e)=>e.stopPropagation(),onclick:()=>{if(ed.iCena + 1<ed.proj.cenas.length){ed.para();ed.abreCena(ed.iCena + 1);return;}const r=prox.getBoundingClientRect();menuProxima(r.left,r.bottom + 4);}});
fimCena.append(prox);
canto.append(botao("menos","Encolher a linha do tempo",()=>zoom(1 / 1.5)),botao("tela","Caber a cena inteira",()=>cabe()),botao("mais","Esticar a linha do tempo (Ctrl + roda do mouse)",()=>zoom(1.5)));
const X=(t)=>t*px,T=(x)=>x / px;
const larg=()=>Math.max(rola.clientWidth,X(ed.cena?ed.cena.dur:0)+ Math.max(120,rola.clientWidth*0.25));
const tempoEm=(ev)=>T(ev.clientX - trilho.getBoundingClientRect().left);
const desenhaRegua=()=>{
const dpr=Math.min(2,devicePixelRatio||1),w=rola.clientWidth,h=24,x0=rola.scrollLeft;
if(!w)return;
if(regua.width!==Math.round(w*dpr)){regua.width=Math.round(w*dpr);regua.height=h*dpr;}
regua.style.width=w + "px";regua.style.transform="translateX(" + x0 + "px)";
const x=regua.getContext("2d"),st=getComputedStyle(caixa);
x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);
const passos=[100,200,500,1000,2000,5000,10000,15000,30000,60000,120000,300000],p=passos.find((q)=>q*px>=62)||600000,sub=p /(p===15000?3:p%4===0&&p>=200&&p!==2000&&p!==200?4:5);
x.font="11px Bahnschrift, 'Segoe UI', sans-serif";x.textBaseline="middle";x.fillStyle=st.getPropertyValue("--apagado");x.strokeStyle=st.getPropertyValue("--linha2");x.lineWidth=1;
const fim=ed.cena?ed.cena.dur:0;
x.beginPath();
for(let t=Math.floor(T(x0)/ sub)*sub;X(t)<x0 + w;t +=sub){
if(t<0)continue;
const q=Math.round(X(t)- x0)+ 0.5,maior=Math.round(t)%p===0;
x.globalAlpha=t>fim?0.4:1;
x.moveTo(q,maior?12:18);x.lineTo(q,h);
if(maior)x.fillText(relogio(t,p<1000?1:0),q + 4,9);
}
x.globalAlpha=1;x.stroke();
};
const linhas=()=>{
const c=ed.cena;
if(!c)return[];
const out=[{tipo:"camera",nome:"Câmera",ev:[]},{tipo:"cena",nome:"Cena",ev:[]}];
for(const a of ed.proj.elenco)if(c.marcas[a.id])out.push({tipo:"ator",id:a.id,a,nome:a.nome,ev:[]});
for(const e of c.eventos){const q=TIPOS[e.tipo].quem,l=out.find((r)=>(q==="ator"?r.id===e.a:r.tipo===q));if(l)l.ev.push(e);}
return out;
};
const fimVisual=(e)=>{const d=ed.sim&&ed.sim.dur.get(e.id);return Math.max(e.t + 300,d?d[1]:e.t + 500);};
const medidor=document.createElement("canvas").getContext("2d");
const largTexto=(s)=>{medidor.font="12px 'Segoe UI', sans-serif";return medidor.measureText(s).width;};
const encaixa=(evs)=>{
const livres=[],out=[];
for(const e of evs.slice().sort((a,b)=>a.t - b.t)){
const d=descreve(e),x0=X(e.t),w=Math.max(22,X(fimVisual(e))- x0),texto=24 + Math.min(140,largTexto(d.curta));
let k=livres.findIndex((l)=>l.bloco<=x0 + 0.5&&l.rotulo<=x0 + 2);
if(k<0){k=livres.findIndex((l)=>l.bloco<=x0 + 0.5);if(livres.length<4||k<0){k=livres.length;livres.push({});}}
livres[k]={bloco:x0 + w,rotulo:x0 + Math.max(w,Math.min(texto,74))};
out.push({e,d,x0,w,k});
}
const porFaixa=[];
for(const q of out){const ant=porFaixa[q.k];if(ant)ant.ate=q.x0;porFaixa[q.k]=q;}
return{out,n:Math.max(1,livres.length)};
};
const retratos=new Map();
const rosto=(a)=>{
const k=a.tipo==="pc"?JSON.stringify([a.classe,a.sexo,a.cabelo,a.corCabelo,a.corRoupa,a.topo,a.meio,a.baixo,a.capa,a.opcao]):a.tipo + a.classe,q=retratos.get(a.id);
if(!jogo.ligado)return icone(a.tipo==="mob"?"monstro":"boneco",18);
if(q&&q.k===k)return q.c;
const c=a.tipo==="pc"?retrato(ed.palco.fazAtor(a),26,24,{cabe:false,maior:0.75,mede:ed.palco.fazAtor({...a,topo:0,meio:0,baixo:0},{dir:0,cab:0,t:0,acao:0,so:"cabeca"})}):retrato(ed.palco.fazAtor(a),26,24);
retratos.set(a.id,{k,c});
return c;
};
let faixas=[];
const monta=()=>{
const c=ed.cena,ls=linhas(),avisos=new Set((ed.sim?ed.sim.avisos:[]).map((a)=>a.ev)),fn=document.createDocumentFragment(),ft=document.createDocumentFragment();
faixas=ls;
for(const l of ls){
const{out,n}=encaixa(l.ev),h=n*FAIXA + RESPIRO*2,meu=ed.sel.tipo===l.tipo&&(l.tipo!=="ator"||ed.sel.id===l.id),grava=l.a&&ed.proj.gravador.modo==="ator"&&ed.proj.gravador.ator===l.id;
fn.append(el("button.tp-nome" +(meu?".sel":""),{estilo:{height:h + "px"},title:l.nome,dados:{tipo:l.tipo,id:l.id||""},onclick:()=>ed.seleciona(l.tipo==="ator"?{tipo:"ator",id:l.id}:{tipo:l.tipo})},
l.a?rosto(l.a):icone(l.tipo==="camera"?"camera":"cena",18),el("span",null,l.nome),grava?el("i.grava",{title:"A câmera segue este personagem"}):null));
const tr=el("div.tp-faixa" +(meu?".sel":""),{estilo:{height:h + "px"},dados:{tipo:l.tipo,id:l.id||""}});
for(const q of out){
const{e,d}=q,tp=TIPOS[e.tipo],larga=Math.max(0,(q.ate===undefined?1e5:q.ate - 3)- q.x0 - 23),est=esticavel(e);
tr.append(el("div.ev.c-" + tp.cor +(ed.ev===e.id?".sel":"")+(d.falta||avisos.has(e.id)?".falta":"")+(c&&e.t>=c.dur?".fora":""),
{tabIndex:0,role:"button",title:relogio(e.t)+ " · " + tp.nome +(d.curta!==tp.nome?": " + d.curta:"")+(avisos.has(e.id)?"\n⚠ " + ed.sim.avisos.find((a)=>a.ev===e.id).texto:""),dados:{ev:e.id},estilo:{left:q.x0 + "px",top:RESPIRO + q.k*FAIXA + "px",width:q.w + "px"}},
el("span.bl",null,icone(ICONE[tp.cor],14)),larga>14?el("span.rtl",{estilo:{"max-width":Math.min(larga,240)+ "px"}},d.curta):null,est?el("span.puxa",{title:"Arraste para mudar a duração"}):null));
}
ft.append(tr);
}
nomes.replaceChildren(fn);trilho.replaceChildren(ft);
poeLargura();poeAgulha();if(jogo.ligado&&ed.palco)ed.palco.sujoMini();
};
const poeLargura=()=>{const c=ed.cena;dentro.style.width=larg()+ "px";fimCena.hidden=!c;if(c){const tem=ed.iCena + 1<ed.proj.cenas.length;troca(prox,icone(tem?"vai":"mais",14),tem?"Cena " +(ed.iCena + 2):"Próxima cena");prox.title=tem?"Abrir a cena " +(ed.iCena + 2):"O que vem depois desta cena";fimCena.style.left=X(c.dur)+ "px";trilho.style.setProperty("--fim",X(c.dur)+ "px");}desenhaRegua();};
const poeAgulha=()=>{
agulha.style.transform="translateX(" + X(ed.t)+ "px)";agulha.hidden=!ed.cena;
if(ed.tocando&&!arrastando){const x=X(ed.t),w=rola.clientWidth;if(x>rola.scrollLeft + w*0.9||x<rola.scrollLeft)rola.scrollLeft=Math.max(0,x - w*0.15);}
};
let pedido=0;
const logo=()=>{if(!pedido)pedido=requestAnimationFrame(()=>{pedido=0;monta();});};
const zoom=(f,ancora)=>{
const w=rola.clientWidth,ax=ancora===undefined?(X(ed.t)>=rola.scrollLeft&&X(ed.t)<=rola.scrollLeft + w?X(ed.t)- rola.scrollLeft:w / 2):ancora,t=T(rola.scrollLeft + ax);
px=Math.max(0.002,Math.min(0.6,px*f));guardaLocal("tempo",px*1000);
monta();rola.scrollLeft=Math.max(0,X(t)- ax);desenhaRegua();
};
const cabe=()=>{if(!ed.cena)return;px=Math.max(0.002,Math.min(0.4,(rola.clientWidth - 130)/ ed.cena.dur));guardaLocal("tempo",px*1000);rola.scrollLeft=0;monta();};
rola.addEventListener("wheel",(e)=>{
if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*0.18),e.clientX - rola.getBoundingClientRect().left);}
else if(!e.shiftKey&&!e.deltaX&&rola.scrollHeight<=rola.clientHeight){e.preventDefault();rola.scrollLeft +=e.deltaY;}
},{passive:false});
rola.addEventListener("scroll",()=>{nomes.style.transform="translateY(" + -rola.scrollTop + "px)";desenhaRegua();});
new ResizeObserver(()=>{poeLargura();}).observe(rola);
const levaAgulha=(ev)=>{
ed.para();
const poe=(e)=>ed.vaiPara(gruda(tempoEm(e),null,e));
poe(ev);arrastando="agulha";
const mv=(e)=>poe(e),up=()=>{arrastando=null;removeEventListener("pointermove",mv,true);removeEventListener("pointerup",up,true);removeEventListener("pointercancel",up,true);guia.hidden=true;};
addEventListener("pointermove",mv,true);addEventListener("pointerup",up,true);addEventListener("pointercancel",up,true);
};
regua.addEventListener("pointerdown",(e)=>{if(!e.button&&ed.cena)levaAgulha(e);});
agulha.addEventListener("pointerdown",(e)=>{if(!e.button){e.stopPropagation();levaAgulha(e);}});
fimCena.addEventListener("pointerdown",(ev)=>{
if(ev.button)return;
const d0=ed.cena.dur,c=ed.cena;
arrasta(ev,{comeca:()=>{arrastando="fim";},move:(e,dx)=>{c.dur=Math.max(1000,Math.min(3600000,Math.round((d0 + T(dx))/ 100)*100));ed.simula();fimCena.dataset.t=relogio(c.dur);poeLargura();},
solta:(_e,desistiu)=>{arrastando=null;delete fimCena.dataset.t;if(desistiu)c.dur=d0;ed.simula();ed.muda(()=>{});monta();ed.diz("t");}});
});
fimCena.addEventListener("dblclick",()=>mudaDuracao());
function gruda(t,eu,ev,outros){
guia.hidden=true;
t=Math.max(0,t);
if(ev&&ev.altKey)return Math.round(t);
let melhor=null,d=7 / px;
const tenta=(q,linha)=>{const n=Math.abs(q - t);if(n<d){d=n;melhor=[q,linha];}};
if(eu)tenta(ed.t,true);
if(outros!==false)for(const e of ed.cena.eventos){if(eu&&eu.has(e.id))continue;tenta(e.t,true);const f=ed.fimDe(e.id);if(f&&f<1e8)tenta(f,true);}
tenta(0,true);tenta(ed.cena.dur,true);
if(melhor){if(eu&&melhor[1]){guia.hidden=false;guia.style.left=X(melhor[0])+ "px";}return Math.round(melhor[0]);}
const p=px>0.25?50:px>0.04?100:500;
return Math.round(t / p)*p;
}
trilho.addEventListener("pointerdown",(ev)=>{
const alvo=ev.target.closest(".ev"),fx=ev.target.closest(".tp-faixa");
if(ev.button||!fx)return;
if(!alvo){
const l={tipo:fx.dataset.tipo,id:fx.dataset.id};
levaAgulha(ev);
ed.seleciona(l.tipo==="ator"?{tipo:"ator",id:l.id}:{tipo:l.tipo});
return;
}
const e=ed.cena.eventos.find((q)=>q.id===alvo.dataset.ev);
if(!e)return;
const puxa=ev.target.closest(".puxa")?esticavel(e):null,t0=e.t,v0=puxa?e.p[puxa]:0,dv=puxa?(v0||Math.max(1000,fimVisual(e)- e.t)):0;
const juntos=!puxa&&ev.shiftKey?ed.cena.eventos.filter((q)=>q!==e&&q.t>=t0):[],antes=juntos.map((q)=>q.t),eu=new Set([e.id,...juntos.map((q)=>q.id)]);
arrasta(ev,{
comeca:()=>{ed.para();arrastando=e.id;if(ed.ev!==e.id)ed.abreEvento(e.id,{quieto:true});caixa.classList.add(puxa?"esticando":"movendo");},
move:(x,dx)=>{
if(puxa){const f=gruda(e.t + dv + T(dx),eu,x);e.p[puxa]=Math.max(100,f - e.t);}
else{e.t=gruda(t0 + T(dx),eu,x);const d=e.t - t0;juntos.forEach((q,i)=>{q.t=Math.max(0,antes[i]+ d);});}
ed.simula();logo();ed.diz("arrasto",{e,t:puxa?e.p[puxa]:e.t,dur:!!puxa,x});
},
solta:(_x,desistiu)=>{
arrastando=null;guia.hidden=true;caixa.classList.remove("movendo","esticando");ed.diz("arrasto",null);
if(desistiu){e.t=t0;if(puxa)e.p[puxa]=v0;juntos.forEach((q,i)=>{q.t=antes[i];});ed.simula();logo();return;}
ed.muda(()=>{},{origem:"tempo"});
for(const q of[e,...juntos])ed.cabeNaCena(q.id);
},
clique:()=>ed.abreEvento(e.id),
});
});
trilho.addEventListener("keydown",(ev)=>{const a=ev.target.closest(".ev");if(a&&(ev.key==="Enter"||ev.key===" ")){ev.preventDefault();ev.stopPropagation();ed.abreEvento(a.dataset.ev);}});
trilho.addEventListener("contextmenu",(ev)=>{
ev.preventDefault();
const a=ev.target.closest(".ev"),c=ed.cena;
if(!a)return;
const e=c.eventos.find((q)=>q.id===a.dataset.ev);ed.abreEvento(e.id,{quieto:true});
const desloca=(ms)=>ed.muda(()=>{for(const q of c.eventos)if(q.t>=e.t)q.t=Math.max(e.t===q.t&&ms<0?Math.max(0,e.t + ms):0,q.t + ms);if(ms>0)c.dur +=ms;});
menu(ev.clientX,ev.clientY,[{nome:"Levar a agulha até aqui",icone:"mira",faz:()=>ed.vaiPara(e.t)},{nome:"Começar na agulha",icone:"tempo",faz:()=>{ed.muda(()=>{e.t=ed.t;});ed.cabeNaCena(e.id);}},null,
{nome:"Abrir 1 segundo antes dela",icone:"mais",faz:()=>desloca(1000)},null,
{nome:"Duplicar",icone:"copia",atalho:"Ctrl+D",faz:()=>ed.duplicaEvento(e.id)},{nome:"Apagar",icone:"lixo",atalho:"Del",perigo:true,faz:()=>ed.tiraEvento(e.id)}]);
});
const marcaSel=()=>{
for(const b of trilho.querySelectorAll(".ev"))b.classList.toggle("sel",b.dataset.ev===ed.ev);
for(const l of[...nomes.children,...trilho.children])l.classList.toggle("sel",l.dataset.tipo===ed.sel.tipo&&(l.dataset.tipo!=="ator"||l.dataset.id===ed.sel.id));
const s=trilho.querySelector(".ev.sel"),f=trilho.querySelector(".tp-faixa.sel");
if(s&&!arrastando){const x=s.offsetLeft;if(x<rola.scrollLeft||x>rola.scrollLeft + rola.clientWidth - 60)rola.scrollLeft=Math.max(0,x - rola.clientWidth*0.3);}
if(f&&!arrastando){const y=f.offsetTop;if(y<rola.scrollTop)rola.scrollTop=y;else if(y + f.offsetHeight>rola.scrollTop + rola.clientHeight - 24)rola.scrollTop=y + f.offsetHeight - rola.clientHeight + 28;}
};
async function mudaDuracao(){
const c=ed.cena,campo=el("input.num",{value:relogio(c.dur),autofocus:true,"aria-label":"Duração"});
const ok=()=>{const t=lerTempo(campo.value);if(!t){campo.classList.add("ruim");return;}j.fecha();ed.muda(()=>{c.dur=Math.max(1000,Math.min(3600000,t));});cabe();};
const j=janela({titulo:"Duração da cena",classe:"curta",pe:[el("button.bt",{onclick:()=>j.fecha()},"Cancelar"),el("button.bt.forte",{onclick:ok},"Mudar")]},el("label.campo",null,el("span.rot",null,"Minutos e segundos"),campo));
campo.addEventListener("keydown",(e)=>{if(e.key==="Enter")ok();});campo.select();
}
ed.quando("proj sim",()=>{if(!arrastando)logo();});
ed.quando("cena",()=>{monta();rola.scrollLeft=0;if(ed.cena&&X(ed.cena.dur)>rola.clientWidth*3)cabe();});
ed.quando("sel",()=>{if(!arrastando)marcaSel();});
ed.quando("t",poeAgulha);
jogo.addEventListener("muda",()=>{retratos.clear();logo();});
return{zoom,cabe,mudaDuracao,monta};
}
function montaCenas(caixa){
const nomeMapa=(c)=>{const b=jaTem("base"),m=b&&b.mapa.get(c.mapa);return m?m.nome:c.mapa;};
const renomeia=(i)=>{
const c=ed.proj.cenas[i],campo=el("input",{value:c.nome,placeholder:nomeMapa(c),maxLength:60,"aria-label":"Nome da cena"}),b=caixa.querySelectorAll(".aba-cena")[i];
if(!b)return;
const ok=(vale)=>{campo.onblur=null;if(vale)ed.muda(()=>{c.nome=campo.value.trim();});desenha();};
campo.onblur=()=>ok(true);
campo.addEventListener("keydown",(e)=>{e.stopPropagation();if(e.key==="Enter")ok(true);if(e.key==="Escape")ok(false);});
campo.addEventListener("pointerdown",(e)=>e.stopPropagation());
troca(b,el("b",null,i + 1),campo);campo.focus();campo.select();
};
const desenha=()=>{
const cs=ed.proj.cenas;
troca(caixa,cs.map((c,i)=>el("button.aba-cena" +(i===ed.iCena?".sel":""),{
title:nomeMapa(c)+ " · " + relogio(c.dur)+ "\nArraste para mudar a ordem, dois cliques para dar um nome",dados:{i},
onpointerdown:(ev)=>{
if(ev.button)return;
let para=i;
arrasta(ev,{move:(e)=>{const bs=[...caixa.querySelectorAll(".aba-cena")];para=bs.findIndex((b)=>{const r=b.getBoundingClientRect();return e.clientX<r.left + r.width / 2;});if(para<0)para=bs.length;bs.forEach((b,k)=>{b.classList.toggle("antes",k===para);b.classList.toggle("depois",para===bs.length&&k===bs.length - 1);b.classList.toggle("indo",k===i);});},
solta:(_e,desistiu)=>{if(!desistiu&&para!==i&&para!==i + 1){const atual=ed.cena;ed.muda((p)=>{const[x]=p.cenas.splice(i,1);p.cenas.splice(para>i?para - 1:para,0,x);});ed.iCena=ed.proj.cenas.indexOf(atual);ed.diz("cena");}desenha();},
clique:()=>{if(i!==ed.iCena){ed.para();ed.abreCena(i);}else ed.seleciona({tipo:"cena"});}});
},
ondblclick:()=>renomeia(i),
oncontextmenu:(e)=>{e.preventDefault();menu(e.clientX,e.clientY,[{nome:"Dar um nome",icone:"nome",faz:()=>renomeia(i)},{nome:"Duplicar a cena",icone:"copia",faz:()=>ed.duplicaCena(i)},null,{nome:"Apagar a cena",icone:"lixo",perigo:true,faz:()=>apaga(i)}]);}},
el("b",null,i + 1),el("span",null,c.nome||nomeMapa(c)))),el("button.aba-mais",{title:"Nova cena em outro lugar",onclick:cenaSeguinte},icone("mais",16),cs.length?"Cena":"Primeira cena"));
};
const apaga=async(i)=>{const c=ed.proj.cenas[i];if(c.eventos.length<4||(await confirma("Apagar a cena " +(i + 1)+ "?","Ela tem " + c.eventos.length + " ações. Dá para desfazer com Ctrl+Z.","Apagar",true)))ed.tiraCena(i);};
ed.quando("proj cena",desenha);
desenha();
return{nova:cenaSeguinte,apaga,renomeia};
}
return{iconeTipo,montaTempo,montaCenas};
})();
const m_aparencia=(()=>{
const{ed}=m_editor;
const{el,icone,botao,troca,janela,aviso}=m_ui;
const{dados,jaTem,nomeDaClasse}=m_dados;
const{jogo,iconeItem}=m_jogo;
const{novoPc,nomeLivre,PECAS,copia}=m_projeto;
const{listaBusca,retrato,figura}=m_escolher;
const{armasDaClasse}=m_classes;
const{campoTexto,campoNumero,campoEscolha}=m_campos;
const{LUGAR,MAX_AURAS,vestidos,veste,despe,esvazia,fxVestidos}=m_vestir;
const{PARADO,ANDANDO,SENTADO,CAIDO,ATACANDO,CONJURANDO}=m_bonecos;
const POSES={parado:["Parado",PARADO],anda:["Andando",ANDANDO],senta:["Sentado",SENTADO],deita:["Deitado",CAIDO],ataca:["Atacando",ATACANDO],conjura:["Conjurando",CONJURANDO]};
const DPR=()=>Math.min(2,devicePixelRatio||1);
const acaso=(l)=>l[Math.floor(Math.random()*l.length)];
function sorteia(a,b,v,simples){
const ks=b.classes.filter((k)=>k.grupo===0||(k.grupo===1&&Math.random()<0.3)),k=acaso(ks),sexo=k.sexos==="MF"?Math.round(Math.random()):k.sexos==="M"?1:0,n=b.cabelos[(k.doram?2:0)+(sexo?0:1)];
a.auras=a.auras||[];
for(const q in LUGAR)esvazia(a,v,q);
Object.assign(a,{classe:k.id,sexo,cabelo:1 + Math.floor(Math.random()*n),corCabelo:Math.floor(Math.random()*(b.coresCabelo + 1)),corRoupa:Math.random()<0.5?Math.floor(Math.random()*(k.cores + 1)):0,opcao:0,topo:0,meio:0,baixo:0,capa:0});
if(simples)a.corRoupa=0;else for(const[q,sorte]of[["topo",0.7],["meio",0.25],["capa",0.35]])if(Math.random()<sorte)veste(a,v,q,acaso(v.lista.filter((x)=>x.onde===LUGAR[q]&&x.view)));
return a;
}
async function editaAparencia(ator,o={}){
let b,v;
try{[b,v]=await Promise.all([dados("base"),dados("visuais"),dados("capas")]);}catch(e){aviso(e.message,{erro:true});return null;}
const visual=o.modo==="visual",a=copia(ator),dpr=DPR();
a.auras=a.auras||[];
let dir=0,pose="parado",vivo=true,lista=null,aba=o.aba||"classe";
const L=250,A=300,tela=el("canvas.ap-tela",{width:L*dpr,height:A*dpr}),t0=performance.now();
const anima=()=>{
if(!vivo)return;
const t=performance.now()- t0;
if(ed.palco.g3&&jogo.ligado&&t -(anima.ult||0)>45){
anima.ult=t;
const g={dir,cab:0,t,desde:t,passo:150,acao:POSES[pose][1]};
if(pose==="ataca")g.prog=(t%900)/ 900;
if(pose==="deita")g.prog=0.999;
if(pose==="conjura")g.prog=0;
const auras=(a.auras||[]).map((n)=>b.chapeuId.get(n)).filter((i)=>i&&i.arquivo);
try{
ed.palco.retrato(tela,{escala:1.7*dpr,pe:54*dpr},(p,luz)=>{for(const i of auras)if(i.atras)ed.palco.fazAura(i,t)(p,luz);ed.palco.fazAtor({...a,tipo:"pc"},g)(p);for(const i of auras)if(!i.atras)ed.palco.fazAura(i,t)(p,luz);});
}catch(e){console.warn(e);}
}
requestAnimationFrame(anima);
};
const k=()=>b.classe.get(a.classe)||b.classes[0];
const acerta=()=>{
const c=k(),n=b.cabelos[(c.doram?2:0)+(a.sexo?0:1)];
if(c.sexos==="M")a.sexo=1;if(c.sexos==="F")a.sexo=0;
if(a.cabelo>n)a.cabelo=1;
if(a.corRoupa>c.cores)a.corRoupa=0;
if(a.opcao&&!c.opcao)a.opcao=0;else if(a.opcao)a.opcao=c.opcao;
};
const resumo=el("p.ap-resumo"),pinta=()=>{acerta();resumo.textContent=nomeDaClasse(k(),a.sexo)+ " · " +(a.sexo?"homem":"mulher");};
const peca=(q,ic,texto,tira)=>el("span.peca",null,jogo.ligado&&ic?figura(()=>iconeItem(ic),24,24):null,el("span",null,texto),botao("fecha","Tirar " + texto,()=>{tira();pinta();abre(aba);}));
const usando=el("div.ap-usando"),mostraUsando=()=>{
const l=[];
for(const q in LUGAR)for(const x of vestidos(a,v,q))l.push(peca(q,x.icone,x.nome,()=>despe(a,v,q,x)));
if(a.arma){const x=v.arma.get(a.arma);l.push(peca("arma",x&&x.icone,x?x.nome:"Arma " + a.arma,()=>{a.arma=0;}));}
if(a.escudo){const x=v.escudo.get(a.escudo);l.push(peca("escudo",x&&x.icone,x?x.nome:"Escudo " + a.escudo,()=>{a.escudo=0;}));}
const ja=fxVestidos(a,v);
for(const n of a.auras||[])if(!ja.has(n)){const x=b.chapeuId.get(n);l.push(peca("aura",null,x?x.nome:"Aura " + n,()=>{a.auras=a.auras.filter((q)=>q!==n);}));}
troca(usando,l);
};
const base=()=>({tipo:"pc",...a,arma:0,escudo:0,auras:[]});
const corpo=(mais,w=84,h=100)=>retrato(ed.palco.fazAtor({...base(),...mais}),w,h,{maior:1});
const DE_FRENTE={dir:0,cab:0,t:0,acao:PARADO};
const cabeca=(mais,w=84,h=82)=>{const q={...base(),...mais};return retrato(ed.palco.fazAtor(q),w,h,{cabe:false,maior:1.15,mede:ed.palco.fazAtor(q,{...DE_FRENTE,so:"cabeca"})});};
const comEfeito=(info,mais,w=104,h=104,g=DE_FRENTE)=>{
if(!info||!info.arquivo)return el("span.semfig",{estilo:{width:w + "px",height:h + "px"}},"só no jogo");
const m=DPR(),k=h / 104;
return retrato((p,luz)=>{const i=(z)=>info.atras===z&&ed.palco.fazAura(info,700)(p,luz);const r0=i(true),q=ed.palco.fazAtor({...base(),...mais},g)(p),r1=i(false);return q&&r0!==null&&r1!==null?true:q;},w,h,{cabe:false,escala:0.55*m*k,pe:26*m*k});
};
const marcados=(q)=>{const l=vestidos(a,v,q);return l.length?new Set(l.map((x)=>x.id)):0;};
const escolheVisual=(q)=>(x)=>muda(()=>{if(x==="nenhum")esvazia(a,v,q);else veste(a,v,q,x);},x==="nenhum"?0:x.id);
const conteudo=el("div.ap-conteudo"),abas=el("div.abas.ap-abas",{role:"tablist"});
const usa=(x)=>{lista=x;conteudo.append(x.raiz);};
const muda=(fn,id)=>{fn();pinta();mostraUsando();if(lista&&id!==undefined)lista.marca(id);};
const sub=(op,atual,faz)=>{const g=el("div.gomos.sub",{role:"radiogroup"});for(const q of op)g.append(el("button",{role:"radio","aria-checked":String(q[0]===atual),onclick:()=>faz(q[0])},q[1]));return g;};
let parte={chapeu:"topo",arma:"arma"};
const PAG={
classe(){
const c=k();
conteudo.append(el("div.ap-linha",null,el("span.rot",null,"Sexo"),campoEscolha(a.sexo,c.sexos==="M"?{1:"Homem"}:c.sexos==="F"?{0:"Mulher"}:{0:"Mulher",1:"Homem"},{nome:"Sexo",num:true},(x)=>{a.sexo=x;pinta();abre("classe");})));
usa(listaBusca({titulo:"Classe",lista:b.classes,atual:a.classe,grande:true,tam:104,placeholder:"Buscar classe",semFoco:true,rotulo:(x)=>nomeDaClasse(x,x.sexos==="M"||(x.sexos!=="F"&&a.sexo)),filtro:b.grupos.length?c.grupo + 1:0,filtros:[{nome:"Todas"},...b.grupos.map((g,i)=>({nome:g,so:(x)=>x.grupo===i}))],
desenha:(x)=>corpo({classe:x.id,sexo:x.sexos==="M"?1:x.sexos==="F"?0:a.sexo,corRoupa:0,capa:0,opcao:0,cabelo:x.doram!==c.doram?1:a.cabelo}),clica:(x)=>{const troca=x.sexos!==c.sexos;muda(()=>{a.classe=x.id;},x.id);if(troca)abre("classe");}}));
},
cabelo(){
const c=k(),n=b.cabelos[(c.doram?2:0)+(a.sexo?0:1)],cores=el("div.ap-cores",{role:"radiogroup","aria-label":"Cor do cabelo"});
for(let i=0;i<=b.coresCabelo;i++)cores.append(el("button.op.mini",{role:"radio","aria-checked":String(i===a.corCabelo),title:i?"Cor " + i:"Cor original",onclick:()=>{a.corCabelo=i;pinta();abre("cabelo");}},jogo.ligado?cabeca({corCabelo:i,topo:0,meio:0,baixo:0},56,58):null,el("span.tx",null,i||"Original")));
conteudo.append(el("span.rot",null,"Cor"),cores);
usa(listaBusca({titulo:"Cabelo",lista:Array.from({length:n},(_,i)=>({id:i + 1,nome:"Cabelo " +(i + 1)})),atual:a.cabelo,grande:true,tam:92,placeholder:"Número do cabelo",semFoco:true,desenha:(x)=>cabeca({cabelo:x.id,topo:0,meio:0,baixo:0}),clica:(x)=>muda(()=>{a.cabelo=x.id;},x.id)}));
},
chapeu(){
const q=parte.chapeu,letra={topo:"t",meio:"m",baixo:"b"}[q],ordem={topo:"tmb",meio:"mb",baixo:"b"};
conteudo.append(sub([["topo","Topo"],["meio","Meio"],["baixo","Baixo"]],q,(x)=>{parte.chapeu=x;abre("chapeu");}));
const l=v.lista.filter((x)=>x.onde!=="c"&&ordem[q].includes(x.onde[0])&&x.onde[0]===letra);
usa(listaBusca({titulo:"Chapéu",lista:l,atual:marcados(q),grande:true,tam:104,vazio:"Nada",placeholder:"Buscar visual pelo nome",semFoco:true,dica:(x)=>x.nome + " (#" + x.id + ")",
filtros:[{nome:"Todos"},{nome:"Só neste lugar",so:(x)=>x.onde===letra},...(q==="baixo"?[]:[{nome:"Ocupam mais lugares",so:(x)=>x.onde.length>1}]),{nome:"De outros lugares",lista:v.lista.filter((x)=>x.onde!=="c"&&x.onde[0]!==letra&&x.view)}],
desenha:(x)=>(x.view?cabeca({topo:0,meio:0,baixo:0,[q]:x.view},92,92):comEfeito(b.chapeuId.get(x.fx),{topo:0,meio:0,baixo:0},92,92)),legenda:(x)=>(!x.view?"efeito":x.onde.length>1?{tm:"topo e meio",tmb:"topo, meio e baixo",mb:"meio e baixo",tb:"topo e baixo"}[x.onde]:x.onde!==letra?{t:"topo",m:"meio",b:"baixo"}[x.onde]:""),
clica:escolheVisual(q)}));
},
capa(){
const costas={dir:4,cab:0,t:0,acao:PARADO},sem={topo:0,meio:0,baixo:0};
usa(listaBusca({titulo:"Capa",lista:v.lista.filter((x)=>x.onde==="c"),atual:marcados("capa"),grande:true,tam:112,vazio:"Nada",placeholder:"Buscar capa",semFoco:true,dica:(x)=>x.nome + " (#" + x.id + ")",legenda:(x)=>(x.view?"":"efeito"),
desenha:(x)=>(x.view?retrato(ed.palco.fazAtor({...base(),...sem,capa:x.view},costas),100,100):comEfeito(b.chapeuId.get(x.fx),{...sem,capa:0},100,100,costas)),clica:escolheVisual("capa")}));
},
arma(){
const q=parte.arma;
conteudo.append(sub([["arma","Arma"],["escudo","Escudo"]],q,(x)=>{parte.arma=x;abre("arma");}));
if(q==="escudo"){usa(listaBusca({titulo:"Escudo",lista:v.escudos,atual:a.escudo,vazio:"Nada",semFoco:true,desenha:(x)=>figura(()=>iconeItem(x.icone),24,24),legenda:(x)=>"#" + x.id,clica:(x)=>muda(()=>{a.escudo=x==="nenhum"?0:x.id;},x==="nenhum"?0:x.id)}));return;}
const da=armasDaClasse(a.classe),tipos=[...da,...Object.keys(b.armaNome).map(Number).filter((t)=>t&&!da.includes(t))];
usa(listaBusca({titulo:"Arma",lista:v.armas,atual:a.arma,vazio:"Mãos vazias",semFoco:true,desenha:(x)=>figura(()=>iconeItem(x.icone),24,24),legenda:(x)=>b.armaNome[x.tipo]+ " · #" + x.id,clica:(x)=>muda(()=>{a.arma=x==="nenhum"?0:x.id;},x==="nenhum"?0:x.id),
filtros:[...(da.length?[{nome:"Da classe",so:(x)=>da.includes(x.tipo),ordem:(x,y)=>da.indexOf(x.tipo)- da.indexOf(y.tipo)}]:[]),{nome:"Todas"},...tipos.map((t)=>({nome:b.armaNome[t],so:(x)=>x.tipo===t}))]}));
},
cor(){
const c=k(),g=el("div.esc.cartoes",{estilo:{"--lado":"104px"},role:"radiogroup","aria-label":"Cor da roupa"});
for(let i=0;i<=c.cores;i++)g.append(el("button.op",{role:"radio","aria-checked":String(i===a.corRoupa),onclick:()=>{a.corRoupa=i;pinta();abre("cor");}},jogo.ligado?corpo({corRoupa:i}):null,el("span.tx",null,el("b",null,i?"Cor " + i:"Original"))));
if(!c.cores)g.append(el("p.nota",null,"Esta classe não tem outras cores de roupa."));
lista=null;conteudo.append(g);
if(c.opcao&&!visual)conteudo.append(el("label.campo",null,el("span.rot",null,"Começa " +(c.opcaoNome==="Voando"?"voando":"no " + c.opcaoNome.toLowerCase())),el("input.chave",{type:"checkbox",role:"switch",checked:!!a.opcao,onchange:(e)=>{a.opcao=e.target.checked?c.opcao:0;pinta();abre("cor");}})));
},
aura(){
usa(listaBusca({titulo:"Auras",lista:b.chapeu,atual:new Set(a.auras),grande:true,tam:116,semFoco:true,placeholder:"Buscar aura",filtros:[{nome:"Com figura",so:(x)=>x.arquivo},{nome:"Todas"}],
desenha:(x)=>comEfeito(x),
clica:(x)=>muda(()=>{a.auras=a.auras.includes(x.id)?a.auras.filter((n)=>n!==x.id):[...a.auras,x.id].slice(-MAX_AURAS);},null)}));
const marca=lista.marca;lista.marca=()=>marca(new Set(a.auras));
},
ficha(){
lista=null;
const c=(nome,e)=>el("label.campo",null,el("span.rot",null,nome),e);
conteudo.append(el("div.ap-ficha",null,c("Clã",campoTexto(a.cla,{nome:"Clã",max:23,dica:"aparece embaixo do nome"},(x)=>{a.cla=x;})),c("Cargo no clã",campoTexto(a.cargo,{nome:"Cargo",max:23},(x)=>{a.cargo=x;})),c("Grupo",campoTexto(a.grupo,{nome:"Grupo",max:23},(x)=>{a.grupo=x;})),
c("Nível",campoNumero(a.nivel,{nome:"Nível",min:1,max:275},(x)=>{a.nivel=x;})),c("Velocidade ao andar",campoEscolha(a.passo,{200:"Devagar",150:"Normal",110:"Rápida",75:"Correndo",...([200,150,110,75].includes(a.passo)?{}:{[a.passo]:a.passo + " ms por célula"})},{nome:"Velocidade",num:true},(x)=>{a.passo=x;}))));
},
};
const NOMES={classe:"Classe",cabelo:"Cabelo",chapeu:"Chapéus",capa:"Capa",arma:"Arma e escudo",cor:"Cor da roupa",aura:"Auras",...(visual?{}:{ficha:"Nome e clã"})};
const abre=(id)=>{
const rolagem=id===aba&&conteudo.querySelector(".esc")?conteudo.querySelector(".esc").scrollTop:0;
aba=id;if(lista)lista.solta();lista=null;conteudo.replaceChildren();mostraUsando();
for(const q of abas.children)q.setAttribute("aria-selected",String(q.dataset.id===id));
PAG[id]();
if(rolagem){const g=conteudo.querySelector(".esc");if(g)g.scrollTop=rolagem;}else if(lista)lista.rola();
if(id==="capa")gira(4);else if(dir===4&&id!=="capa")gira(0);
};
const gira=(d)=>{dir=d;};
for(const id in NOMES)abas.append(el("button.aba",{role:"tab",dados:{id},onclick:()=>abre(id)},NOMES[id]));
const nome=visual?null:el("input.ap-nome",{value:a.nome,maxLength:23,"aria-label":"Nome do personagem",placeholder:"Nome",spellcheck:"false",oninput:()=>{a.nome=nome.value;}});
const pronto=()=>{
if(visual){const out={};for(const q of PECAS)if(q!=="sexo"&&a[q]!==(o.antes||ator)[q])out[q]=a[q];
if([...a.auras].sort().join()!==[...((o.antes||ator).auras||[])].sort().join())out.auras=a.auras.slice();
j.fecha(out);return;}
a.nome=a.nome.trim();if(!a.nome){nome.focus();nome.classList.add("ruim");return;}
j.fecha(a);
};
const j=janela({titulo:o.titulo||"Aparência",classe:"aparencia",semFora:true,pe:[el("button.bt",{onclick:()=>j.fecha()},"Cancelar"),el("button.bt.forte",{onclick:pronto},o.sim||"Pronto")]},
el("div.ap",null,el("div.ap-lado",null,nome,el("div.ap-palco",null,jogo.ligado?tela:el("p.nota",null,"Ligue o data.grf para ver o personagem de verdade. A escolha funciona do mesmo jeito."),el("div.ap-gira",null,botao("volta","Girar para a esquerda",()=>gira((dir + 7)%8)),botao("vai","Girar para a direita",()=>gira((dir + 1)%8)))),resumo,
el("div.junto",null,el("select",{"aria-label":"Pose",onchange:(e)=>{pose=e.target.value;}},Object.keys(POSES).map((p)=>el("option",{value:p},POSES[p][0]))),visual?null:el("button.bt.mini",{onclick:()=>{sorteia(a,b,v);pinta();abre(aba);}},icone("dado",16),"Sortear")),usando),el("div.ap-dir",null,abas,conteudo)));
if(jogo.ligado)tela.addEventListener("pointerdown",(e)=>{const x0=e.clientX,d0=dir,mv=(q)=>{dir=(((d0 + Math.round((x0 - q.clientX)/ 28))%8)+ 8)%8;},up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);};addEventListener("pointermove",mv);addEventListener("pointerup",up);});
j.d.addEventListener("keydown",(e)=>{if(e.key==="Enter"&&e.target===nome){e.preventDefault();pronto();}else if(lista)lista.tecla(e);});
j.fim.then(()=>{vivo=false;if(lista)lista.solta();});
pinta();abre(aba);anima();
if(nome&&o.novo)nome.select();
return j.fim;
}
async function criaPersonagem(){
try{await Promise.all([dados("base"),dados("visuais")]);}catch(e){aviso(e.message,{erro:true});return;}
const a=sorteia(novoPc(ed.proj),jaTem("base"),jaTem("visuais"),true);a.nome=nomeLivre(ed.proj,a.sexo);
const n=await editaAparencia(a,{titulo:"Novo personagem",sim:"Pôr em cena",novo:true});
if(n)ed.entra(n);
}
async function mudaPersonagem(id,aba){
const a=ed.ator_(id),n=a&&(await editaAparencia(a,{titulo:"Aparência de " + a.nome,aba}));
if(n)ed.muda((p)=>{const i=p.elenco.findIndex((q)=>q.id===id);if(i>=0)p.elenco[i]={...p.elenco[i],...n};});
}
return{sorteia,editaAparencia,criaPersonagem,mudaPersonagem};
})();
const m_paineis=(()=>{
const{ed}=m_editor;
const{el,icone,botao,troca,menu,aviso,relogio,confirma,leLocal,guardaLocal,plural}=m_ui;
const{TIPOS,tiposDe}=m_eventos;
const{novoMob,novoNpc,tiraAtor,tiraDaCena,copia,novoId,nomeLivre}=m_projeto;
const{dados,jaTem,nomeDaClasse}=m_dados;
const{jogo,miniMapa}=m_jogo;
const{formulario,descreve,campoNumero,campoTempo,campoTexto,campoEscolha,campoDirecao,trocaSkill,resumoLook}=m_campos;
const{retrato,figura,escolheMonstro,escolheNpc,escolheItem,escolheSkill,escolheEmote,escolheEfeito,escolheAura,escolheStatus,escolheSom,escolheMusica,escolheIlustracao,escolheMapa}=m_escolher;
const{editaAparencia,criaPersonagem,mudaPersonagem}=m_aparencia;
const{iconeTipo}=m_tempo;
const{acoesExtra}=m_cenario;
const{lugarLivre}=m_mapa;
const{moldeSkill,ultimoAte}=m_roteiro;
const{cenaSeguinte,ehPortal,entrarNoPortal,nomeDaCena}=m_saida;
ed.emendar=leLocal("emendar",true);
const classeDe=(a)=>{const b=jaTem("base"),m=jaTem("monstros");if(a.tipo==="pc"){const k=b&&b.classe.get(a.classe);return k?nomeDaClasse(k,a.sexo):"";}if(a.tipo==="mob"){const q=m&&m.id.get(a.classe);return(q&&q.nome!==a.nome?q.nome + " · ":"")+ "Nível " + a.nivel;}return "NPC";};
const corDoTipo={pc:"boneco",mob:"monstro",npc:"pessoas"};
const figuraDe=(a,w,h,o)=>(jogo.ligado?retrato(ed.palco.fazAtor(a),w,h,o):el("span.fig.semjogo." + a.tipo,{estilo:{width:w + "px",height:h + "px"}},icone(corDoTipo[a.tipo],Math.min(26,h - 4))));
async function criaMonstro(){const m=await escolheMonstro(null,"Que monstro entra em cena?");if(m)ed.entra(novoMob(m));}
async function criaNpc(){const n=await escolheNpc();if(n)ed.entra(novoNpc(n));}
function duplicaAtor(id,n=1){
const a=ed.ator_(id),c=ed.cena,m=c.marcas[id]||{x:c.camera.x,y:c.camera.y,dir:4},novos=[];
ed.muda((p)=>{
for(let i=0;i<n;i++){
const q={...copia(a),id:novoId(a.id[0])};
if(a.tipo==="pc")q.nome=nomeLivre(p,a.sexo);
const[x,y]=lugarLivre(ed.palco.m||{w:400,h:400,livre:null},m.x,m.y,Object.values(c.marcas));
p.elenco.splice(p.elenco.findIndex((w)=>w.id===id)+ 1 + i,0,q);c.marcas[q.id]={...m,x,y};novos.push(q.id);
}
});
ed.seleciona({tipo:"ator",id:novos[0]});
}
async function apagaAtor(id){
const a=ed.ator_(id),n=ed.proj.cenas.reduce((s,c)=>s + c.eventos.filter((e)=>e.a===id).length,0);
if(n>3&&!(await confirma("Tirar " + a.nome + " do filme?","As " + n + " ações de " + a.nome + " em todas as cenas saem junto. Dá para desfazer com Ctrl+Z.","Tirar",true)))return;
ed.muda((p)=>tiraAtor(p,id));ed.seleciona({tipo:"cena"});
aviso(a.nome + " saiu do filme.",{acao:"Desfazer",faz:()=>ed.desfaz()});
}
acoesExtra.aparencia=(id)=>mudaPersonagem(id);
acoesExtra.duplicaAtor=(id)=>duplicaAtor(id);
async function trocaQuem(a){
const x=a.tipo==="mob"?await escolheMonstro(a.classe,"Trocar " + a.nome + " por qual monstro?"):await escolheNpc(a.classe);
if(x)ed.muda(()=>{const n=a.tipo==="mob"?novoMob(x):novoNpc(x);delete n.id;const nome=a.nome,velho=a.tipo==="mob"?(jaTem("monstros").id.get(a.classe)||{}).nome:null;Object.assign(a,n);if(a.tipo==="npc"||(velho&&nome!==velho))a.nome=nome;});
}
const nCelula=async(titulo,raio)=>ed.pedeCelula({titulo,raio});
function emenda(quem,id){
const e=ed.evento;
if(!ed.emendar||!e||ed.tocando){ed.assenta();return;}
if((TIPOS[e.tipo].quem===quem&&(quem!=="ator"||e.a===id))&&Math.abs(ed.t - e.t)<2){const f=ed.fimDe(e.id);if(f&&f<3600000){if(f>ed.cena.dur)ed.cabeNaCena(e.id);ed.vaiPara(f);}}
}
ed.emenda=emenda;
ed.comeca=(tipo)=>comeca(tipo);
async function comeca(tipo){
const tp=TIPOS[tipo],c=ed.cena,a=tp.quem==="ator"?ed.ator:null;
if(!c||(tp.quem==="ator"&&!a))return;
ed.largaPega();emenda(tp.quem,a&&a.id);
const em=a?ed.estado(a.id):null,p={},id=a&&a.id,t=ed.t;
if(a&&em&&!em.visivel&&tipo!=="surgir")aviso(a.nome + " não está em cena neste momento. Use Aparecer antes.");
const faz=(mais,o)=>{if(ed.cena===c)return ed.adiciona(tipo,{...p,...mais},{a:id,t,...o});};
switch(tipo){
case "andar":{const q=await nCelula("Clique até onde " + a.nome + " vai andando");if(q)faz({x:q[0],y:q[1]});return;}
case "deslizar":{const q=await nCelula("Clique até onde " + a.nome + " desliza");if(q)faz({x:q[0],y:q[1]});return;}
case "surgir":{const q=await nCelula("Clique onde " + a.nome + " aparece");if(q)faz({x:q[0],y:q[1]});return;}
case "virar":faz({dir:em?em.dir:4});return;
case "sentar":faz({sim:!(em&&em.sentado)});return;
case "deitar":faz({sim:!(em&&em.deitado)});return;
case "montaria":faz({sim:true});return;
case "emote":{const x=await escolheEmote();if(x)faz({n:x.id});return;}
case "item":{const x=await escolheItem(null,true);if(x)faz({item:x.id});return;}
case "transformar":{const x=await escolheMonstro(null,a.nome + " vira que monstro?");if(x)faz({mob:x.id});return;}
case "tamanho":faz({v:em&&em.tam!==1?"normal":"gigante"});return;
case "aura":{const x=await escolheAura(null,a);if(x)faz({n:x.id});return;}
case "efeito":{const x=await escolheEfeito();if(x)faz({n:x.id});return;}
case "tiraEfeito":{
const tr=ed.sim.trilhas.get(id),q=tr&&tr.fx.filter((q)=>q.n&&q.t<=t&&q.fim>t).pop(),x=q?{id:q.n}:await escolheEfeito();
if(x)faz({n:x.id});return;
}
case "tiraClima":{const q=ed.sim.clima.filter((q)=>q.t<=t&&q.fim>t).pop();if(!q){aviso("Não há clima no ar neste momento.");return;}faz({n:q.n});return;}
case "status":{const x=await escolheStatus();if(x){faz({efst:x.id,dur:x.dur||10000});}return;}
case "visual":{const look=await mudaLook(a,{},t);if(look)faz({look});return;}
case "atacar":{const alvo=ed.alvoPara(id);if(!alvo)aviso("Só há " + a.nome + " em cena: o golpe vai em si mesmo.");faz({alvo:alvo||id});return;}
case "skill":{
const s=await escolheSkill(a);if(!s)return;
const m=moldeSkill({skills:jaTem("skills")},s.id),mais={skill:s.id,conj:Math.min(m.conj||0,10000)};
if(m.alvo==="i"){mais.alvo=ed.alvoPara(id)||id;if(mais.alvo===id)aviso("Só há " + a.nome + " em cena: " + s.nome + " vai em si mesmo.");}
if(m.alvo==="c"){const raio=m.chao?Math.max(m.chao.raio,...m.chao.cel.map((q)=>Math.max(Math.abs(q[0]),Math.abs(q[1])))):2,q=await nCelula("Clique onde " + a.nome + " usa " + s.nome,raio);if(!q)return;[mais.x,mais.y]=q;}
faz(mais);return;
}
case "pegar":if(!ed.sim.itens.some((i)=>i.t<=t&&i.fim>t)){aviso("Não há item no chão neste momento. Faça cair um pela faixa da Cena.");return;}faz();return;
case "itemCai":{const x=await escolheItem();if(!x)return;const q=await nCelula("Clique onde cai: " + x.nome);if(q)faz({item:x.id,x:q[0],y:q[1]});return;}
case "portal":{const q=await nCelula("Clique onde fica o portal");if(q)faz({x:q[0],y:q[1]});return;}
case "ilustracao":{const x=await escolheIlustracao();if(x)faz({arquivo:x.id});return;}
case "som":{const x=await escolheSom();if(x)faz({arquivo:x.id});return;}
case "musica":{const x=await escolheMusica();if(x)faz({nome:x.id});return;}
case "dialogo":{const n=ed.proj.elenco.find((q)=>q.tipo==="npc"&&c.marcas[q.id]);faz({npc:n?n.id:""});return;}
case "camSeguir":{const q=Object.keys(c.marcas);if(!q.length)return;faz({alvo:q.length===1?q[0]:(await ed.pedeAtor({titulo:"Clique em quem a câmera segue"}))||q[0]});return;}
case "camIr":{const q=await nCelula("Clique até onde a câmera vai");if(q)faz({x:q[0],y:q[1]});return;}
case "camAngulo":{const k=ed.palco.cam;faz({dist:Math.round(Math.max(100,Math.min(600,k.dist))/ 10)*10,giro:Math.round(k.giro)%360,alt:Math.round(Math.max(20,Math.min(80,k.alt)))});ed.palco.cam.filme=true;ed.palco.sujo();ed.diz("sim");return;}
default:faz();
}
}
async function mudaLook(a,atual,t){
const q=Math.max(0,t - 1),tr=ed.sim&&ed.sim.trilhas.get(a.id),antes={...((ed.estado(a.id,q)||{}).look||a),auras:tr?ultimoAte(tr.aura,q).v.slice():(a.auras||[]).slice()};
const l=await editaAparencia({...a,...antes,...atual},{modo:"visual",antes,titulo:a.nome + " passa a usar"});
if(l&&!Object.keys(l).length){aviso("Nada mudou no visual.");return null;}
return l;
}
const lookDaAcao=(a,look)=>mudaLook(a,look,ed.evento?ed.evento.t:ed.t);
function montaElenco(caixa,traz){
const abas=el("div.abas.fixas",{role:"tablist"}),corpo=el("div.lado-corpo"),pe=el("div.lado-pe");
let aba=leLocal("lado","elenco"),feito="";
const cartao=(a)=>{
const c=ed.cena,dentro=c&&c.marcas[a.id],g=ed.proj.gravador,grava=g.modo==="ator"&&g.ator===a.id,sel=ed.sel.tipo==="ator"&&ed.sel.id===a.id;
return el("div.cartao" +(sel?".sel":"")+(dentro?"":".fora"),{dados:{id:a.id}},
el("button.cartao-b",{onclick:()=>ed.seleciona({tipo:"ator",id:a.id}),ondblclick:()=>{if(a.tipo==="pc")mudaPersonagem(a.id);else trocaQuem(a);},oncontextmenu:(e)=>{e.preventDefault();opcoes(a,e.clientX,e.clientY);}},
figuraDe(a,38,46),el("span.tx",null,el("b",null,a.nome),el("small",null,classeDe(a))),grava?el("span.selo",{title:"A câmera segue este personagem: é ele quem grava o replay"},icone("camera",14)):null),
c&&!dentro?el("button.bt.mini",{title:"Pôr nesta cena",onclick:()=>{ed.muda(()=>ed.poeEmCena(a.id));ed.seleciona({tipo:"ator",id:a.id});}},"Entra"):botao("lista","Opções de " + a.nome,(e)=>{const r=e.currentTarget.getBoundingClientRect();opcoes(a,r.left,r.bottom);},{className:"bt-ic disc"}));
};
const opcoes=(a,x,y)=>{
const c=ed.cena,dentro=c&&c.marcas[a.id],g=ed.proj.gravador;
menu(x,y,[a.tipo==="pc"?{nome:"Aparência…",icone:"look",faz:()=>mudaPersonagem(a.id)}:{nome:a.tipo==="mob"?"Trocar o monstro…":"Trocar o NPC…",icone:"gira",faz:()=>trocaQuem(a)},
c?{nome:"Duplicar",icone:"copia",faz:()=>duplicaAtor(a.id)}:false,a.tipo==="pc"&&!(g.modo==="ator"&&g.ator===a.id)?{nome:"A câmera segue " + a.nome,icone:"camera",faz:()=>gravaCom(a.id)}:false,null,
dentro?{nome:"Tirar desta cena",icone:"entra",faz:()=>{ed.muda(()=>tiraDaCena(c,a.id));}}:false,{nome:"Tirar do filme",icone:"lixo",perigo:true,faz:()=>apagaAtor(a.id)}]);
};
const elenco=()=>{
const p=ed.proj,c=ed.cena,em=p.elenco.filter((a)=>c&&c.marcas[a.id]),fora=p.elenco.filter((a)=>!c||!c.marcas[a.id]);
if(!p.elenco.length)return el("div.vazio-lado",null,el("p",null,"Ninguém no elenco ainda."),el("p.nota",null,"Crie um personagem, escolha um monstro ou traga alguém de um replay que você já gravou."));
return[...em.map(cartao),fora.length&&em.length?el("h4.divide",null,"Fora desta cena"):null,...fora.map(cartao)];
};
const roteiro=()=>{
const p=ed.proj,out=[];
if(!p.cenas.some((c)=>c.eventos.length))return el("div.vazio-lado",null,el("p",null,"O roteiro está em branco."),el("p.nota",null,"Cada ação que você cria vira uma linha aqui, para ler o filme de cima a baixo."));
p.cenas.forEach((c,i)=>{
const b=jaTem("base"),m=b&&b.mapa.get(c.mapa),av=new Set(i===ed.iCena&&ed.sim?ed.sim.avisos.map((q)=>q.ev):[]);
out.push(el("button.rt-cena" +(i===ed.iCena?".sel":""),{onclick:()=>{if(i!==ed.iCena)ed.abreCena(i);}},el("b",null,"Cena " +(i + 1)),el("span",null,c.nome||(m?m.nome:c.mapa)),el("i",null,relogio(c.dur,0))));
for(const e of c.eventos.slice().sort((x,y)=>x.t - y.t)){
const d=descreve(e,p),q=TIPOS[e.tipo],a=e.a&&p.elenco.find((x)=>x.id===e.a);
out.push(el("button.rt" +(ed.ev===e.id?".sel":"")+(d.falta||av.has(e.id)?".falta":""),{dados:{ev:e.id},onclick:async()=>{if(i!==ed.iCena)await ed.abreCena(i);ed.abreEvento(e.id);}},el("i",null,relogio(e.t)),el("span.cor.c-" + q.cor),el("span.f",null,a?el("b",null,a.nome + " "):null,d.frase)));
}
});
return out;
};
const marca=()=>{
for(const x of corpo.querySelectorAll(".cartao"))x.classList.toggle("sel",ed.sel.tipo==="ator"&&ed.sel.id===x.dataset.id);
let s=null;for(const x of corpo.querySelectorAll(".rt")){const q=x.dataset.ev===ed.ev;x.classList.toggle("sel",q);if(q)s=x;}
if(s)s.scrollIntoView({block:"nearest"});
};
const desenha=(forca)=>{
const c=ed.cena,k=aba==="roteiro"?null:JSON.stringify([ed.proj.elenco,ed.proj.gravador,c&&Object.keys(c.marcas),jogo.ligado,!!jaTem("base"),!!jaTem("monstros")]);
if(!forca&&k&&k===feito){marca();return;}
feito=k;
troca(abas,[["elenco","Elenco",ed.proj.elenco.length],["roteiro","Roteiro",ed.proj.cenas.reduce((s,q)=>s + q.eventos.length,0)]].map(([id,nome,n])=>el("button.aba",{role:"tab","aria-selected":String(aba===id),onclick:()=>{aba=id;guardaLocal("lado",id);desenha(true);}},nome,n?el("i",null,n):null)));
const y=corpo.scrollTop;troca(corpo,aba==="elenco"?elenco():roteiro());corpo.scrollTop=y;
pe.hidden=aba!=="elenco";marca();
};
pe.append(el("button.bt",{onclick:criaPersonagem},icone("boneco",16),"Personagem"),el("button.bt",{onclick:criaMonstro},icone("monstro",16),"Monstro"),el("button.bt",{onclick:criaNpc},icone("pessoas",16),"NPC"),el("button.bt",{onclick:traz,title:"Copia personagens de um arquivo .rrf seu"},icone("baixa",16),"De um replay"));
caixa.append(abas,corpo,pe);
let pedido=0;const logo=()=>{if(!pedido)pedido=requestAnimationFrame(()=>{pedido=0;desenha();});};
ed.quando("proj cena sim",logo);ed.quando("sel",marca);jogo.addEventListener("muda",()=>desenha(true));desenha();
return{desenha};
}
function gravaCom(id){
ed.muda((p)=>{p.gravador.modo="ator";p.gravador.ator=id;for(const c of p.cenas){if(!c.marcas[id]){const k=Object.values(c.marcas)[0]||c.camera;c.marcas[id]={x:k.x,y:k.y,dir:4,sentado:false,fora:false};}c.marcas[id].fora=false;}});
}
function montaFicha(caixa){
let mostrando="";
const campo=(nome,e,dica)=>el("label.campo",{title:dica||null},el("span.rot",null,nome),e);
const secao=(titulo,id,aberta,...f)=>{const d=el("details.sec",{open:leLocal("sec." + id,aberta),ontoggle:(e)=>guardaLocal("sec." + id,e.currentTarget.open)},el("summary",null,titulo),el("div.sec-corpo",null,...f));return d;};
const paleta=(quem,a)=>{
const g=new Map();
for(const t of tiposDe(quem,a)){if(t.livre&&ed.proj.gravador.modo!=="livre")continue;if(!g.has(t.grupo))g.set(t.grupo,[]);g.get(t.grupo).push(t);}
return[...g].map(([nome,ts])=>el("div.paleta",null,g.size>1?el("h4",null,nome):null,el("div.acoes",null,ts.map((t)=>el("button.acao.c-" + t.cor,{title:t.dica +(t.visto?"":"\nAinda não confirmado dentro do jogo."),dados:{tipo:t.id},onclick:()=>comeca(t.id)},el("span.cor"),t.nome,t.visto?null:el("sup",null,"teste"))),
nome==="Entrada e saída"&&a&&a.tipo==="pc"?el("button.acao.c-vai",{title:"Vai até um portal e some nele. Se quem grava entrar, a cena acaba e começa a próxima.",dados:{tipo:"entrar"},onclick:()=>entrarNoPortal({quem:[a.id]})},el("span.cor"),"Entrar no portal"):null)));
};
const doEvento=(e)=>{
const tp=TIPOS[e.tipo],a=e.a?ed.ator_(e.a):null,form=el("div.form"),avs=el("div.avisos-ev"),passa=el("div.passagem");
const tempo=campoTempo(e.t,{nome:"Começa em"},(t)=>{ed.muda(()=>{e.t=t;},{chave:e.id + "t",origem:"form"});ed.cabeNaCena(e.id);if(!ed.tocando)ed.vaiPara(t);});
const pronto=()=>{const t=ed.emendar?ed.fimDe(e.id):null;ed.seleciona(null,null);if(t&&t<3600000)ed.vaiPara(t);};
const liga=el("input",{type:"checkbox",checked:ed.emendar,onchange:()=>{ed.emendar=liga.checked;guardaLocal("emendar",ed.emendar);}});
troca(caixa,el("div.ficha-topo.ev-topo.c-" + tp.cor,null,botao("volta","Voltar (Esc)",()=>ed.seleciona(null,null)),el("div.tit",null,el("h2",null,tp.nome),el("small",null,a?a.nome:tp.quem==="camera"?"Câmera":"Cena")),botao("copia","Duplicar (Ctrl+D)",()=>ed.duplicaEvento(e.id)),botao("lixo","Apagar (Del)",()=>ed.tiraEvento(e.id))),
el("div.ficha-corpo",null,campo("Começa em",tempo),form,avs,passa,tp.visto?null:el("p.nota.teste",null,icone("aviso",16),tp.fora?"No teste dentro do jogo, esta ação não fez nada: ela só muda a prévia.":"Esta ação usa um recurso que ainda não foi confirmado dentro do jogo. Na prévia ela funciona; confira no replay."),
el("div.pronto",null,el("button.bt.forte",{onclick:pronto},"Pronto"),el("label.mini-liga",{title:"A próxima ação começa quando esta acaba"},liga,"emendar a próxima")),
el("div.mais-acoes",null,el("h3",null,a?"E depois, " + a.nome + "…":"Mais ações"),paleta(tp.quem,a))));
formulario(form,e);
form.addEventListener("keydown",(k)=>{if(k.key==="Enter"&&!k.shiftKey&&k.target.matches("input:not([type=checkbox]), textarea")&&!k.target.closest(".paginas")){k.preventDefault();k.target.blur();pronto();}});
caixa.avs=avs;caixa.passa=passa;avisosDo(e);
if(["falar","placa","anuncio","dialogo"].includes(e.tipo)){const q=form.querySelector("textarea")||form.querySelector("input[type=text]");if(q&&!q.value)setTimeout(()=>q.isConnected&&q.focus({preventScroll:true}));}
caixa.scrollTop=0;const cc=caixa.querySelector(".ficha-corpo");if(cc)cc.scrollTop=0;
};
const avisosDo=(e)=>{
const tem=ehPortal(e);
if(caixa.passa&&tem!==!!caixa.passa.firstChild)troca(caixa.passa,tem?el("button.bt",{onclick:()=>entrarNoPortal({ev:e})},icone("entra",16),"Quem entra e para onde vai…"):null);
if(caixa.avs)troca(caixa.avs,(ed.sim?ed.sim.avisos:[]).filter((x)=>x.ev===e.id).map((x)=>el("p.nota.ruim",null,icone("aviso",16),x.texto)));
};
const doAtor=(a)=>{
const c=ed.cena,m=c&&c.marcas[a.id],g=ed.proj.gravador,grava=g.modo==="ator"&&g.ator===a.id,ch=a.id;
const muda=(id,v)=>ed.muda(()=>{a.id===ch&&(ed.ator_(ch)[id]=v);},{chave:ch + id,origem:"form"});
const nome=el("input.nome-ator",{value:a.nome,maxLength:23,"aria-label":"Nome",spellcheck:"false",oninput:()=>muda("nome",nome.value)});
const fig=el("button.retrato",{title:a.tipo==="pc"?"Mudar a aparência":"Trocar",onclick:()=>(a.tipo==="pc"?mudaPersonagem(a.id):trocaQuem(a))},figuraDe(a,64,78));
const topo=el("div.ficha-topo.ator-topo",null,fig,el("div.tit",null,nome,el("small",null,classeDe(a)),el("div.junto",null,el("button.bt.mini",{onclick:()=>(a.tipo==="pc"?mudaPersonagem(a.id):trocaQuem(a))},icone(a.tipo==="pc"?"look":"gira",16),a.tipo==="pc"?"Aparência":"Trocar"),
a.tipo==="pc"?(grava?el("span.selo",{title:"É ele quem grava o replay: a câmera vai junto com ele"},icone("camera",14),"câmera"):el("button.bt.mini",{title:"A câmera passa a seguir este personagem",onclick:()=>gravaCom(a.id)},icone("camera",16),"Seguir")):el("button.bt.mini",{onclick:()=>duplicaAtor(a.id)},icone("copia",16),"Mais um"))));
if(!c){troca(caixa,topo,el("div.ficha-corpo",null,el("p.nota",null,"Crie uma cena para dirigir " + a.nome + ".")));return;}
if(!m){troca(caixa,topo,el("div.ficha-corpo",null,el("p.nota",null,a.nome + " não está nesta cena."),el("button.bt.forte",{onclick:()=>ed.muda(()=>ed.poeEmCena(a.id))},"Pôr em cena")));return;}
const marca=(fn)=>ed.muda(()=>{const k=ed.cena.marcas[ch];if(k)fn(k);},{origem:"form"});
const nesta=[campo("Lugar",el("span.junto",null,el("button.bt.mini",{onclick:async()=>{const q=await ed.pedeCelula({titulo:"Clique onde " + a.nome + " começa a cena"});if(q){marca((k)=>{[k.x,k.y]=q;});mostra(true);}}},icone("mira",16),"No palco"),el("span.apagado",null,m.x + ", " + m.y))),
campo("Olha para",campoDirecao(m.dir,"Olha para",(d)=>marca((k)=>{k.dir=d;}))),
a.tipo==="pc"?campo("Começa",campoEscolha(m.deitado?"deitado":m.sentado?"sentado":"pe",{pe:"Em pé",sentado:"Sentado",deitado:"Deitado"},{nome:"Começa"},(v)=>marca((k)=>{k.sentado=v==="sentado";k.deitado=v==="deitado";}))):null,
campo("Entra só depois",el("input.chave",{type:"checkbox",role:"switch",checked:m.fora,onchange:(x)=>marca((k)=>{k.fora=x.target.checked;})}),"Começa fora de cena: use a ação Aparecer para entrar"),
el("button.bt.mini.solto",{onclick:()=>ed.muda(()=>tiraDaCena(ed.cena,ch))},"Tirar desta cena")];
const ficha=[campo("Anda",campoEscolha(a.passo,{400:"Muito devagar",300:"Bem devagar",200:"Devagar",150:"Normal",110:"Rápido",75:"Correndo",...([400,300,200,150,110,75].includes(a.passo)?{}:{[a.passo]:a.passo + " ms por célula"})},{nome:"Velocidade",num:true},(v)=>muda("passo",v)))];
if(a.tipo==="mob")ficha.push(campo("Nível",campoNumero(a.nivel,{nome:"Nível",min:1,max:999},(v)=>muda("nivel",v))),campo("Vida",campoNumero(a.hp,{nome:"Vida",min:1,max:2e9},(v)=>muda("hp",v)),"Quanto dano ele aguenta antes de cair"),
campo("Cai quando zera",el("input.chave",{type:"checkbox",role:"switch",checked:a.morre,onchange:(x)=>muda("morre",x.target.checked)})),campo("Barra de vida",el("input.chave",{type:"checkbox",role:"switch",checked:a.barra,onchange:(x)=>muda("barra",x.target.checked)})),
campo("Mais iguais",el("span.junto",null,[1,3,5].map((n)=>el("button.bt.mini",{onclick:()=>duplicaAtor(ch,n)},"+" + n)))));
if(a.tipo==="pc")ficha.push(campo("Clã",campoTexto(a.cla,{nome:"Clã",max:23},(v)=>muda("cla",v))),campo("Cargo",campoTexto(a.cargo,{nome:"Cargo no clã",max:23},(v)=>muda("cargo",v))),campo("Grupo",campoTexto(a.grupo,{nome:"Grupo",max:23},(v)=>muda("grupo",v))));
troca(caixa,topo,el("div.ficha-corpo",null,el("h3",null,"O que " + a.nome + " faz agora?"),paleta("ator",a),secao("No começo da cena","marca",true,nesta),secao(a.tipo==="mob"?"Monstro":"Ficha","ficha",a.tipo==="mob",ficha)));
};
const daCena=()=>{
const c=ed.cena,p=ed.proj;
if(!c){troca(caixa,el("div.ficha-corpo",null,el("p.nota",null,"Comece criando uma cena: escolha o mapa onde ela se passa.")));return;}
const b=jaTem("base"),k=b&&b.mapa.get(c.mapa);
troca(caixa,el("div.ficha-topo.ator-topo",null,el("button.retrato.mapa",{title:"Trocar o mapa",onclick:mudaMapa},jogo.ligado?figura(()=>miniMapa(c.mapa),78,78):icone("cena",30)),el("div.tit",null,el("input.nome-ator",{value:c.nome,placeholder:"Cena " +(ed.iCena + 1),maxLength:60,"aria-label":"Nome da cena",oninput:(e)=>ed.muda(()=>{ed.cena.nome=e.target.value;},{chave:c.id + "nome",origem:"form"})}),el("small",null,(k?k.nome + " · ":"")+ c.mapa),el("button.bt.mini",{onclick:mudaMapa},icone("gira",16),"Trocar o mapa"))),
el("div.ficha-corpo",null,el("h3",null,"O que acontece na cena?"),paleta("cena"),
secao("Tempo","tempo",true,campo("Duração",campoTempo(c.dur,{nome:"Duração"},(t)=>{if(t>=1000)ed.muda(()=>{ed.cena.dur=t;},{chave:c.id + "dur",origem:"form"});})),ed.iCena?campo("Troca de mapa",campoTempo(c.respiro,{nome:"Tempo para carregar"},(t)=>ed.muda(()=>{ed.cena.respiro=Math.max(500,Math.min(20000,t));},{chave:c.id + "resp",origem:"form"})),"O tempo que o jogo tem para carregar este mapa antes de a cena começar"):null),
secao("Próxima cena","prox",true,ed.iCena + 1<p.cenas.length
?el("div.junto.quebra",null,el("button.bt.mini",{title:"Abrir a próxima cena",onclick:()=>ed.abreCena(ed.iCena + 1)},icone("cena",16),"Cena " +(ed.iCena + 2)+ ": " + nomeDaCena(ed.iCena + 1)),el("button.bt.mini",{title:"Toca o fim desta cena e o começo da outra",onclick:()=>ed.verPassagem(ed.iCena)},icone("toca",16),"Ver a passagem"))
:el("p.nota",null,"Quando esta cena acaba, o mapa muda e começa a próxima."),
el("div.junto.quebra",null,el("button.bt.mini",{onclick:()=>entrarNoPortal()},icone("entra",16),"Todos entram num portal…"),ed.iCena + 1<p.cenas.length?null:el("button.bt.mini",{onclick:cenaSeguinte},icone("mais",16),"Só mudar de mapa…"))),
secao("Quem está em cena","quem",true,el("div.chips",null,p.elenco.map((a)=>el("button.chip" +(c.marcas[a.id]?".on":""),{title:c.marcas[a.id]?"Escolher " + a.nome:"Pôr em cena",onclick:()=>{if(!ed.cena.marcas[a.id])ed.muda(()=>ed.poeEmCena(a.id));ed.seleciona({tipo:"ator",id:a.id});}},a.nome)),p.elenco.length?null:el("p.nota",null,"Ninguém ainda.")))));
};
async function mudaMapa(){const m=await escolheMapa(ed.cena.mapa,"Para onde vai esta cena?");if(m&&m.id!==ed.cena.mapa)ed.trocaMapa(m.id);}
const daCamera=()=>{
const p=ed.proj,g=p.gravador,pcs=p.elenco.filter((a)=>a.tipo==="pc"),c=ed.cena;
const livre=g.modo==="livre";
troca(caixa,el("div.ficha-topo",null,icone("camera",22),el("div.tit",null,el("h2",null,"Câmera"),el("small",null,"vale para o filme inteiro"))),
el("div.ficha-corpo",null,campo("Jeito",campoEscolha(g.modo,{ator:"Segue alguém",livre:"Livre"},{nome:"Jeito da câmera"},(v)=>{ed.muda(()=>{ed.proj.gravador.modo=v;if(v==="ator"&&!ed.ator_(ed.proj.gravador.ator))ed.proj.gravador.ator=(pcs[0]||{}).id||"";});if(v==="ator"&&ed.proj.gravador.ator)gravaCom(ed.proj.gravador.ator);ed.palco.cam.filme=true;mostra(true);})),
livre?[el("p.nota",null,"Ninguém do elenco grava: a câmera passeia sozinha pelo mapa, guiada pelas ações abaixo. No jogo, a barrinha de vida de quem grava continua no meio da tela: Alt + End, dentro do jogo, liga e desliga essa barra."),
c?campo("Começa em",el("span.junto",null,el("button.bt.mini",{onclick:async()=>{const q=await ed.pedeCelula({titulo:"Clique onde a câmera começa"});if(q){ed.muda(()=>{ed.cena.camera={x:q[0],y:q[1]};});ed.palco.cam.filme=true;mostra(true);}}},icone("mira",16),"No palco"),el("span.apagado",null,c.camera.x + ", " + c.camera.y))):null]
:[campo("Segue",el("select",{"aria-label":"Quem a câmera segue",onchange:(e)=>gravaCom(e.target.value)},pcs.length?pcs.map((a)=>el("option",{value:a.id,selected:a.id===g.ator},a.nome)):el("option",null,"Nenhum personagem"))),el("p.nota",null,"É o personagem que “grava” o replay: no jogo, a câmera fica sempre nele. ")],
c?[livre?[el("h3",null,"O que a câmera faz agora?"),paleta("camera")]:null,el("p.nota",null,"O filme não escolhe o giro nem a distância da câmera: no teste, o jogo ignorou esse pedido. Quem assiste gira com o botão direito e aproxima com a roda do mouse, e aqui no palco é igual.")]:null));
};
const mostra=(forca)=>{
const e=ed.evento,a=ed.ator,s=ed.sel,c=ed.cena,m=a&&c&&c.marcas[a.id];
const k=e?"e" + e.id:a?"a" + a.id +(c?c.id:"")+!!m:s.tipo +(c?c.id:"");
if(!forca&&k===mostrando){if(e)avisosDo(e);return;}
mostrando=k;caixa.avs=null;
if(e)doEvento(e);else if(a)doAtor(a);else if(s.tipo==="camera")daCamera();else daCena();
};
ed.quando("sel cena",()=>mostra());
ed.quando("proj",(o)=>{if(o.origem==="form"||o.origem==="dur"){mostra();return;}mostra(true);});
ed.quando("sim",()=>mostra());
jogo.addEventListener("muda",()=>{if(!jogo.abrindo)mostra(true);});
mostra(true);
return{mostra};
}
return{resumoLook,trocaSkill,plural,criaMonstro,criaNpc,duplicaAtor,apagaAtor,emenda,comeca,lookDaAcao,montaElenco,gravaCom,montaFicha};
})();
const m_lereplay=(()=>{
const{abrirRrf,deCp1252}=m_rrf;
const PARADO=0x09ff,SURGE=0x09fe,ANDANDO=0x09fd,NOMES=0x0a30,AURAS=0x0a3b;
function lerUnidade(id,b){
const v=new DataView(b.buffer,b.byteOffset,b.byteLength),k=id===ANDANDO?4:0,n=37 + k;
if(b.length<n + 24)return null;
const u={obj:b[4],aid:v.getUint32(5,true),opcao:v.getUint32(19,true),classe:v.getUint16(23,true),cabelo:v.getUint16(25,true),arma:v.getUint32(27,true),escudo:v.getUint32(31,true),baixo:v.getUint16(35,true),
topo:v.getUint16(n,true),meio:v.getUint16(n + 2,true),corCabelo:v.getUint16(n + 4,true),corRoupa:v.getUint16(n + 6,true),capa:v.getUint16(n + 10,true),passo:v.getUint16(13,true)};
let p=n + 12 + 4 + 2 + 2 + 4 + 1;
u.sexo=b[p++];p +=(id===ANDANDO?6:3)+ 2 +(id===PARADO?1:0);
u.nivel=v.getUint16(p,true);p +=2 + 2 + 4 + 4 + 1 + 2;
u.nome=p<b.length?deCp1252(b.subarray(p)):"";
return u;
}
function quemAparece(buffer,b,ms){
const r=abrirRrf(buffer),pcs=new Map(),mobs=new Map(),cla=new Map();
const bom=(u)=>b.classe.has(u.classe)&&u.cabelo>0&&u.cabelo<100;
const eu={classe:r.num(1014),cabelo:r.num(1060)||1,corRoupa:r.num(1063),corCabelo:r.num(1064),baixo:r.num(1065),topo:r.num(1066),meio:r.num(1067),capa:r.num(1071),sexo:r.num(963)&1,nome:r.texto(964),arma:0,escudo:0,nivel:1,passo:150,opcao:0,auras:[],eu:true};
if(bom(eu))pcs.set("eu",eu);
for(const[,id,p]of r.registros(new Set([PARADO,SURGE,ANDANDO,NOMES,AURAS]))){
const v=new DataView(p.buffer,p.byteOffset,p.byteLength);
if(id===NOMES){if(p.length>=78)cla.set(v.getUint32(2,true),deCp1252(p.subarray(54,78)));continue;}
if(id===AURAS){const q=pcs.get(v.getUint32(4,true));if(q&&p[8])for(let i=9;i + 2<=p.length;i +=2){const n=v.getUint16(i,true);if(!q.auras.includes(n)&&q.auras.length<8)q.auras.push(n);}continue;}
const u=lerUnidade(id,p);
if(!u)continue;
if(u.obj===0&&bom(u)){const a=pcs.get(u.aid);pcs.set(u.aid,{...u,auras:a?a.auras:[]});}
else if(u.obj===5&&ms.id.has(u.classe)){const m=mobs.get(u.classe);if(m)m.vezes++;else mobs.set(u.classe,{...ms.id.get(u.classe),nomeVisto:u.nome,vezes:1,passo:u.passo||200});}
}
for(const[aid,q]of pcs)if(cla.has(aid))q.cla=cla.get(aid);
const ja=new Set(),lista=[];
for(const q of pcs.values()){const k=[q.nome,q.classe,q.cabelo,q.topo,q.meio,q.baixo,q.capa].join();if(!ja.has(k)){ja.add(k);lista.push(q);}}
return{pcs:lista,mobs:[...mobs.values()].sort((x,y)=>y.vezes - x.vezes)};
}
return{lerUnidade,quemAparece};
})();
const m_importar=(()=>{
const{ed}=m_editor;
const{el,icone,janela,aviso,troca,plural}=m_ui;
const{dados,nomeDaClasse}=m_dados;
const{jogo}=m_jogo;
const{quemAparece}=m_lereplay;
const{novoPc,novoMob,novoId}=m_projeto;
const{retrato}=m_escolher;
function pedeArquivo(tipos,varios,fixo){
return new Promise((ok)=>{
const i=fixo||el("input",{type:"file",accept:tipos,multiple:!!varios,hidden:true}),fim=(v)=>{i.onchange=i.oncancel=null;if(!fixo)i.remove();ok(v);};
i.onchange=()=>fim(i.files[0]||null);i.oncancel=()=>fim(null);
if(!fixo)document.body.append(i);
i.click();
});
}
async function trazDeReplay(arquivo){
arquivo=arquivo||(await pedeArquivo(".rrf"));
if(!arquivo)return;
let b,ms,q;
try{
[b,ms]=await Promise.all([dados("base"),dados("monstros"),dados("visuais")]);
if(arquivo.size>400e6)throw new Error("Este replay é grande demais para abrir aqui.");
q=quemAparece(await arquivo.arrayBuffer(),b,ms);
}catch(e){aviso(e.message,{erro:true});return;}
if(!q.pcs.length&&!q.mobs.length){aviso("Não achei personagens neste replay.",{erro:true});return;}
const leva=new Set(),usa=el("input",{type:"checkbox"}),bt=el("button.bt.forte",{disabled:true,onclick:()=>j.fecha(true)},"Escolha quem trazer");
const conta=()=>{bt.disabled=!leva.size;bt.textContent=leva.size?"Trazer " + plural(leva.size,"escolhido","escolhidos"):"Escolha quem trazer";};
const cartao=(x,fig,nome,sub)=>el("button.op",{"aria-selected":"false",onclick:(e)=>{const t=!leva.has(x);if(t)leva.add(x);else leva.delete(x);e.currentTarget.setAttribute("aria-selected",String(t));conta();}},jogo.ligado?fig:null,el("span.tx",null,el("b",null,nome),el("small",null,sub)));
const g=el("div.esc" +(jogo.ligado?".cartoes":".linhas"),{estilo:{"--lado":"108px"}}),nomes=(sim)=>(x,i)=>(sim?x.nome||"Sem nome":x.eu?"Quem gravou":"Personagem " +(i + 1));
const desenha=()=>troca(g,q.pcs.slice(0,200).map((x,i)=>cartao(x,retrato(ed.palco.fazAtor({...x,tipo:"pc",arma:0,escudo:0}),92,104),nomes(usa.checked)(x,i),nomeDaClasse(b.classe.get(x.classe),x.sexo))));
const gm=el("div.esc" +(jogo.ligado?".cartoes":".linhas"),{estilo:{"--lado":"108px"}},q.mobs.slice(0,80).map((m)=>cartao(m,retrato(ed.palco.fazBicho(m),92,80),m.nome,"Nível " + m.nivel)));
usa.addEventListener("change",()=>{leva.clear();conta();desenha();});
desenha();
const j=janela({titulo:"Trazer de um replay",classe:"escolher",pe:[el("label.mini-liga",null,usa,"usar os nomes verdadeiros do replay"),el("span.estica"),el("button.bt",{onclick:()=>j.fecha()},"Cancelar"),bt]},
el("div.duas-partes",null,q.pcs.length?[el("h3",null,plural(q.pcs.length,"personagem","personagens")),g]:null,q.mobs.length?[el("h3",null,plural(q.mobs.length,"monstro","monstros")),gm]:null));
if(!(await j.fim))return;
const reais=usa.checked,novos=[];
ed.muda((p)=>{
for(const x of leva){
let a;
if(x.vezes)a=novoMob(x,{passo:x.passo});
else{
a=novoPc(p,{sexo:x.sexo});const livre=a.nome;
for(const k of["classe","sexo","cabelo","corCabelo","corRoupa","topo","meio","baixo","capa","arma","escudo"])a[k]=x[k]||0;
a.auras=x.auras.slice();a.passo=x.passo||150;a.nivel=x.nivel||1;a.opcao=x.opcao&(b.classe.get(x.classe).opcao||0);
a.nome=reais&&x.nome?x.nome.slice(0,23):livre;if(reais&&x.cla)a.cla=x.cla;
}
a.id=novoId(a.tipo==="pc"?"p":"m");p.elenco.push(a);novos.push(a.id);
if(a.tipo==="pc"&&!ed.ator_(p.gravador.ator))p.gravador.ator=a.id;
ed.poeEmCena(a.id);
}
});
ed.seleciona({tipo:"ator",id:novos[0]});
aviso(plural(novos.length,"entrou","entraram")+ " no elenco.");
}
return{pedeArquivo,trazDeReplay};
})();
const m_exemplos=(()=>{
const{novoProjeto,novoPc,novoMob,novoNpc,novaCena,novoEvento}=m_projeto;
const E=novoEvento;
const marcas=(o)=>Object.fromEntries(Object.entries(o).map(([id,[x,y,dir,mais]])=>[id,{x,y,dir,sentado:false,fora:false,...mais}]));
function comeco(nome){const p=novoProjeto();p.nome=nome;return p;}
const poe=(p,a)=>{p.elenco.push(a);if(a.tipo==="pc"&&!p.gravador.ator)p.gravador.ator=a.id;return a.id;};
function encontro(){
const p=comeco("Encontro em Prontera"),aria=poe(p,novoPc(p,{nome:"Aria",classe:4255,sexo:0,cabelo:5,corCabelo:3,topo:912})),bruna=poe(p,novoPc(p,{nome:"Bruna",classe:4256,sexo:0,cabelo:12,corCabelo:6,capa:34})),kafra=poe(p,novoNpc({id:117,nome:"Kafra"}));
const c=novaCena("prontera",{nome:"Praça de Prontera",dur:27000,marcas:marcas({[aria]:[156,185,5],[bruna]:[168,196,3],[kafra]:[151,188,5]}),camera:{x:156,y:185}});
c.eventos=[E("andar",800,bruna,{x:158,y:186}),E("emote",3800,aria,{n:0}),E("virar",4200,aria,{dir:6}),E("falar",4800,bruna,{texto:"Aria! Achei você."}),E("falar",7600,aria,{texto:"Bruna! Vamos para o gelo hoje?"}),E("emote",10600,bruna,{n:33}),
E("falar",11200,bruna,{texto:"Só se eu levar um casaco."}),E("andar",14200,aria,{x:153,y:187}),E("dialogo",15400,null,{npc:kafra,paginas:["Bem-vinda! A Corporação Kafra está sempre ao seu lado.","Um casaco? Está no seu armazém, desde o último Natal."]}),E("emote",23600,aria,{n:3}),E("sentar",24500,bruna,{sim:true})];
p.cenas.push(c);
return p;
}
function portal(){
const p=comeco("Pelo portal"),aria=poe(p,novoPc(p,{nome:"Aria",classe:4255,sexo:0,cabelo:5,corCabelo:3,topo:912})),bruna=poe(p,novoPc(p,{nome:"Bruna",classe:4256,sexo:0,cabelo:12,corCabelo:6,capa:34})),caio=poe(p,novoPc(p,{nome:"Caio",classe:4258,sexo:1,cabelo:8,corCabelo:1,capa:131}));
const a=novaCena("prontera",{nome:"Frio em Prontera",dur:12700,marcas:marcas({[aria]:[158,188,2],[bruna]:[155,190,6],[caio]:[160,191,2]}),camera:{x:158,y:188}});
a.eventos=[E("falar",700,aria,{texto:"Está frio demais aqui. Quero praia!"}),E("falar",3600,bruna,{texto:"Praia? Deixa comigo."}),E("skill",6000,bruna,{skill:27,x:156,y:194,conj:1500}),E("emote",7900,caio,{n:0}),E("falar",8300,bruna,{texto:"Todos para dentro!"}),
E("andar",10590,bruna,{x:156,y:194}),E("sumir",11250,bruna,{modo:0}),E("andar",10940,caio,{x:156,y:194}),E("sumir",11720,caio,{modo:0}),E("andar",11290,aria,{x:156,y:194})];
const b=novaCena("comodo",{nome:"Praia de Comodo",dur:14000,marcas:marcas({[aria]:[190,152,4],[bruna]:[188,153,4],[caio]:[192,153,4]}),camera:{x:190,y:152}});
b.eventos=[E("falar",1000,aria,{texto:"Agora sim!"}),E("emote",2600,bruna,{n:18}),E("andar",3400,caio,{x:193,y:146}),E("falar",4600,caio,{texto:"Quem chegar por último paga o almoço!"}),E("andar",6200,bruna,{x:191,y:147}),E("andar",6600,aria,{x:189,y:147}),E("virar",9000,aria,{dir:4}),E("sentar",9400,aria,{sim:true}),E("sentar",9900,bruna,{sim:true}),E("emote",10600,caio,{n:3})];
p.cenas.push(a,b);
return p;
}
function chefe(){
const p=comeco("O chefe do gelo"),aria=poe(p,novoPc(p,{nome:"Aria",classe:4255,sexo:0,cabelo:5,corCabelo:3,topo:912})),caio=poe(p,novoPc(p,{nome:"Caio",classe:4258,sexo:1,cabelo:8,corCabelo:1,capa:131})),dora=poe(p,novoPc(p,{nome:"Dora",classe:4256,sexo:0,cabelo:12,corCabelo:6,capa:34}));
const k=poe(p,novoMob({id:2103,nome:"Ktullanux",nivel:98,hp:2600000,passo:400,chefe:2}));
const a=novaCena("geffen",{nome:"Antes da batalha",dur:12000,marcas:marcas({[aria]:[120,102,4],[caio]:[123,103,3],[dora]:[117,103,5]}),camera:{x:120,y:102}});
a.eventos=[E("skill",1000,dora,{skill:34,alvo:aria}),E("status",1500,aria,{efst:10,dur:0}),E("skill",2600,dora,{skill:29,alvo:aria}),E("status",3000,aria,{efst:12,dur:0}),E("falar",4200,caio,{texto:"Eu seguro o bicho. Vocês batem!"}),E("falar",7400,aria,{texto:"Combinado. Para o gelo!"}),E("sumir",10600,caio,{modo:3}),E("sumir",11000,dora,{modo:3})];
const b=novaCena("bl_ice",{nome:"No gelo",dur:31000,marcas:marcas({[aria]:[92,121,6],[caio]:[93,118,6],[dora]:[88,119,6],[k]:[100,120,2]}),camera:{x:92,y:121}});
b.eventos=[E("anuncio",400,null,{texto:"Ktullanux acordou de mau humor.",tom:"#9fd0ff"}),E("andar",1600,caio,{x:97,y:119}),E("atacar",3000,k,{alvo:caio,dano:4200,rep:5,ritmo:1300}),E("atacar",3200,caio,{alvo:k,dano:38000,rep:6,ritmo:700}),
E("skill",3600,aria,{skill:2213,x:100,y:120,conj:2200,dano:620000,vezes:10}),E("skill",6500,dora,{skill:28,alvo:caio,valor:18500}),E("falar",7600,caio,{texto:"Rápido, ele bate forte!"}),E("skill",8200,dora,{skill:28,alvo:caio,valor:18500}),
E("skill",9000,aria,{skill:89,x:100,y:120,conj:2500,dano:180000,vezes:10,rep:4,gap:450}),E("skill",10800,k,{skill:341,alvo:aria,conj:800,dano:9800}),E("skill",12600,dora,{skill:28,alvo:aria,valor:15000}),E("skill",14600,aria,{skill:2213,x:100,y:120,conj:1800,dano:1200000,vezes:10}),
E("mvp",18200,aria,{}),E("itemCai",18600,null,{item:4419,x:95,y:123,qtd:1,dur:0}),E("emote",19400,caio,{n:0}),E("andar",20000,aria,{x:94,y:123}),E("pegar",22800,aria,{}),E("falar",23800,aria,{texto:"Uma carta!"}),E("emote",25500,dora,{n:30}),E("falar",26500,caio,{texto:"Eu que apanhei e a carta é sua?"}),E("emote",29200,aria,{n:18})];
p.cenas.push(a,b);
return p;
}
function desfile(){
const p=comeco("Desfile de visuais"),gael=poe(p,novoPc(p,{nome:"Gael",classe:4254,sexo:1,cabelo:14,corCabelo:7}));
const c=novaCena("hugel",{nome:"Passarela",dur:24000,marcas:marcas({[gael]:[134,157,4]}),camera:{x:134,y:157}});
c.eventos=[E("anuncio",300,null,{texto:"Desfile de Hugel",tom:"#ffb3d1"}),E("visual",3000,gael,{look:{topo:1479,capa:112}}),E("efeito",3000,gael,{n:371}),E("virar",4600,gael,{dir:2}),E("virar",5400,gael,{dir:0}),E("virar",6200,gael,{dir:6}),E("virar",7000,gael,{dir:4}),
E("visual",8600,gael,{look:{topo:820,capa:72,classe:4257}}),E("efeito",8600,gael,{n:371}),E("virar",10200,gael,{dir:0}),E("virar",11800,gael,{dir:4}),E("visual",13400,gael,{look:{topo:1285,capa:73,classe:4261,cabelo:25,corCabelo:2}}),E("efeito",13400,gael,{n:371}),E("aura",15000,gael,{n:188,sim:true}),E("falar",16500,gael,{texto:"Este aqui eu levo para casa."}),E("sentar",19500,gael,{sim:true}),E("emote",20500,gael,{n:33})];
p.cenas.push(c);
return p;
}
const EXEMPLOS=[
{id:"encontro",nome:"Encontro em Prontera",dica:"Duas amigas e uma Kafra: andar, falar, emoções e conversa com NPC.",mapa:"prontera",faz:encontro},
{id:"portal",nome:"Pelo portal",dica:"Como passar de um mapa para outro: alguém abre um portal, todos entram e a cena 2 começa.",mapa:"comodo",faz:portal},
{id:"chefe",nome:"O chefe do gelo",dica:"Duas cenas: bênçãos na cidade e luta com conjuração, dano, cura, MVP e carta.",mapa:"bl_ice",faz:chefe},
{id:"desfile",nome:"Desfile de visuais",dica:"Um personagem troca de roupa, capa, cabelo e classe, com efeitos e uma aura.",mapa:"hugel",faz:desfile},
];
return{EXEMPLOS};
})();
const m_claude=(()=>{
const{el,icone,janela,aviso,guardaLocal,leLocal}=m_ui;
const temClaude=!document.documentElement.dataset.claude;
const EXTENSAO="ragna-movies.mcpb",PEDIDO="Crie um filme no Ragna Movies: duas amigas conversam na praça de Prontera, um bando de Porings invade a praça e elas expulsam todos.";
const VALE={versao:"1.2.0",novo:"Ela não se prende mais às regras do jogo: qualquer habilidade fere ou cura quem você quiser, e até quem grava pode sumir. Aprendeu também a virar a câmera, apagar a tela, fazer gente flutuar e pôr objetos no cenário."};
const LIGA="claude mcp add --scope user ragna-movies -- node <pasta>/mcp/servidor.mjs";
const baixar=(rotulo)=>el("a.bt.forte",{href:EXTENSAO,download:EXTENSAO},icone("baixa"),rotulo);
async function copiar(texto){
try{await navigator.clipboard.writeText(texto);aviso("Copiado.");}catch{aviso("O navegador não deixou copiar. Selecione o texto e use Ctrl+C.",{erro:true});}
}
const copiavel=(texto)=>el("div.copiavel",null,el("span",null,texto),el("button.bt.mini",{onclick:()=>copiar(texto)},icone("copia",14),"Copiar"));
const alvo=(i,...f)=>el("span.tela-alvo",null,...f,i?el("i.tela-n",null,i):null),linha=(t)=>el("span.tela-linha",null,t);
const tela=(nome,...f)=>el("figure.tela",{role:"img","aria-label":nome},...f);
const TELAS={
arquivo:()=>tela("O arquivo ragna-movies.mcpb na pasta Downloads",el("div.tela-centro",null,el("span.tela-arq",null,icone("filme",22),"ragna-movies.mcpb"),el("small",null,"Pasta Downloads"))),
menu:()=>tela("No Claude, seu nome fica embaixo à esquerda e abre um menu com Configurações",
el("div.tela-lado",null,linha("Nova conversa"),linha("Conversas"),el("span.estica"),el("div.tela-menu",null,alvo(2,"Configurações"),linha("Ajuda")),alvo(1,el("b.tela-foto"),"Seu nome")),el("div.tela-meio",null,el("small",null,"Janela do Claude"))),
ajustes:()=>tela("Nas Configurações, entre em Aplicativo para desktop e, na linha Extensões, clique em Gerenciar",
el("div.tela-lado",null,linha("Conta"),linha("Conectores"),alvo(1,"Aplicativo para desktop")),el("div.tela-meio.topo",null,el("b",null,"Aplicativo para desktop"),el("div.tela-item",null,"Extensões",alvo(2,"Gerenciar")))),
solta:()=>tela("Arraste o arquivo da pasta Downloads para a tela de Extensões",
el("div.tela-centro",null,el("b",null,"Extensões"),el("small",null,"Arraste arquivos .MCPB ou .DXT aqui para instalar"),el("span.tela-arq.voa",null,icone("filme",18),"ragna-movies.mcpb"),el("span.tela-botao",null,"Configurações avançadas"))),
instala:()=>tela("A tela de instalação: o botão Instalar e, embaixo, um alerta vermelho",el("div.tela-ficha",null,
el("div.tela-item",null,el("span.tela-nome",null,icone("filme",20),el("b",null,"Ragna Movies")),alvo(0,"Instalar")),
el("div.tela-alerta",null,el("i",null,"!"),el("small",null,"A instalação concederá a esta extensão acesso a tudo no seu computador…")),el("small",null,"Conte a história em palavras…"))),
};
const passo=(titulo,desenho,...texto)=>el("li",null,el("div",null,el("b",null,titulo),...texto),TELAS[desenho]?TELAS[desenho]():null);
const duvida=(pergunta,...resposta)=>el("details",null,el("summary",null,pergunta),el("div",null,...resposta));
const acesso=()=>{const d=duvida("O alerta vermelho: o que esta extensão acessa?",
el("p",null,"O alerta está certo: uma extensão é um programa, e todo programa instalado no computador poderia mexer nele. Por isso, baixe o arquivo só deste site. Esta faz o seguinte:"),
el("ul",null,el("li",null,el("b",null,"Lê")," o data.grf do Ragnarok e, quando você pede para trazer personagens, os seus replays. Nada do jogo é alterado."),
el("li",null,el("b",null,"Grava")," os filmes em Documentos\\Ragna Movies e, quando você pede para gravar, o replay pronto na pasta Replay do jogo, sem trocar nenhum que já exista."),
el("li",null,el("b",null,"Abre")," um Chrome ou Edge escondido, sem os seus dados, para desenhar as imagens das cenas, e o seu navegador quando você pede para ver o filme no editor."),
el("li",null,el("b",null,"Não envia")," nada para a internet por conta própria. O que ela responde, como as imagens das cenas, entra na sua conversa com o Claude.")),
el("p",null,"O código vai aberto dentro do arquivo, que é um zip com outro nome. E, se preferir não instalar, o editor deste site faz tudo à mão."));d.classList.add("acesso");return d;};
function comClaude(){
const j=janela({titulo:"Criar com o Claude",classe:"tutorial",pe:[el("span.nota",null,"Este passo a passo também abre pelo endereço do site com #claude no fim."),el("button.bt",{onclick:()=>j.fecha()},"Fechar"),baixar("Baixar a extensão")]},
el("p",null,"Conte a história em palavras e o Claude monta o filme: mapa, elenco, roupas, falas, lutas e tempo de cada coisa. Depois você assiste no jogo ou ajusta aqui no editor."),
el("p.precisa",null,icone("tela"),el("span",null,el("b",null,"Precisa do aplicativo do Claude")," para Windows ou Mac, com a sua conta. No claude.ai aberto no navegador e no celular não funciona, porque a extensão usa o jogo instalado no computador. ",el("a",{href:"https://claude.com/download",target:"_blank",rel:"noopener"},"Baixar o aplicativo"),".")),
el("ol.tutorial",null,
passo("Baixe a extensão","arquivo",el("p",null,"Clique no botão amarelo embaixo. O arquivo vai para a pasta Downloads."),
el("p.nota",null,"Não anexe o arquivo numa conversa: o Claude recusa. No Windows, abrir com dois cliques também pode não funcionar. Ele entra pelas Configurações, como nos próximos passos.")),
passo("Abra as Configurações do Claude","menu",el("p",null,"No aplicativo, clique no seu nome, embaixo à esquerda, e depois em ",el("b",null,"Configurações"),".")),
passo("Entre em Extensões","ajustes",el("p",null,"Na coluna da esquerda, clique em ",el("b",null,"Aplicativo para desktop"),". Na linha ",el("b",null,"Extensões"),", clique em ",el("b",null,"Gerenciar"),"."),
el("p.nota",null,"Se a coluna já mostrar Extensões, entre direto nela. Em inglês: Settings, Desktop app, Extensions, Manage.")),
passo("Arraste o arquivo para essa tela","solta",el("p",null,"Abra a pasta Downloads ao lado do Claude, arraste o ",el("b",null,EXTENSAO)," e solte em cima da tela de Extensões."),
el("p.nota",null,"Sem arrastar: clique em Configurações avançadas, depois em Instalar extensão, e escolha o arquivo.")),
passo("Confirme a instalação","instala",el("p",null,"Clique em ",el("b",null,"Instalar")," e confirme. Aparece um alerta vermelho sobre acesso ao computador: o Claude mostra o mesmo para toda extensão instalada por arquivo. Leia ",el("a",{href:"#",onclick:(e)=>{e.preventDefault();const d=j.caixa.querySelector(".acesso");d.open=true;d.scrollIntoView({block:"center"});}},"o que esta acessa")," antes de decidir."),
el("p",null,"Se ele pedir a pasta do Ragnarok ou a dos filmes, pode deixar em branco. No fim, confira se a chave do Ragna Movies está ligada.")),
passo("Peça o filme",null,el("p",null,"Comece uma conversa nova no aplicativo e descreva o que quer. Por exemplo:"),copiavel(PEDIDO),
el("p.nota",null,"Na primeira vez, o Claude pede permissão para usar o Ragna Movies. Com Sempre permitir, ele não pergunta de novo a cada passo."))),
el("h3",null,"Se algo não funcionar"),
el("div.duvidas",null,
acesso(),
duvida("O Claude recusou o arquivo",el("p",null,"Isso acontece quando ele é anexado numa conversa. Faça os passos 2 a 4: o arquivo precisa ser solto na tela de Extensões.")),
duvida("O Windows perguntou com que programa abrir",el("p",null,"Feche essa pergunta e siga os passos 2 a 4.")),
duvida("Não acho Extensões nas Configurações",el("p",null,"Confira se você está no aplicativo instalado, e não no site, e se ele está atualizado. Em conta de empresa, o administrador pode ter bloqueado as extensões.")),
duvida("Instalei, mas o Claude diz que não conhece o Ragna Movies",el("p",null,"Veja em Extensões se a chave dele está ligada e comece uma conversa nova. Se continuar, saia do Claude por completo (botão direito no ícone perto do relógio) e abra de novo.")),
duvida("O Claude não achou o meu Ragnarok",el("p",null,"Em Extensões, abra as configurações do Ragna Movies e escolha a pasta em que está o data.grf. Costuma ser C:\\Gravity\\Ragnarok.")),
duvida("Preciso instalar de novo a cada atualização?",el("p",null,"Não. Este editor se atualiza sozinho, e os filmes do Claude já abrem nele na versão nova. Só vale trocar a extensão quando ela aprende algo, e o editor avisa quando isso acontecer. Para trocar, baixe o arquivo de novo e repita os passos 2 a 5. Os seus filmes não se perdem.")),
duvida("Uso o Claude Code no terminal",el("p",null,"Descompacte o arquivo (é um zip com outro nome) numa pasta que vá ficar no lugar e rode o comando abaixo, trocando <pasta> pelo caminho dela. Precisa do Node 18 ou mais novo."),copiavel(LIGA))),
el("p.nota",null,"A extensão roda no seu computador e só lê o jogo. Para conferir o resultado, o Claude pede imagens das cenas, e elas entram na conversa com ele. Os filmes ficam em Documentos\\Ragna Movies, no mesmo formato que este editor abre e salva."));
return j;
}
const numero=(v)=>v.split(".").reduce((n,x)=>n*1000 +(+x||0),0);
function avisaExtensao(versao){
if(!temClaude||!versao||numero(versao)>=numero(VALE.versao)||leLocal("extensao")===VALE.versao)return;
guardaLocal("extensao",VALE.versao);
aviso("Há uma extensão mais nova para o Claude. " + VALE.novo,{acao:"Como trocar",faz:comClaude,ms:20000});
}
function claudeDoEndereco(){
if(location.hash!=="#claude"||!temClaude)return false;
try{history.replaceState(null,"",location.pathname + location.search);}catch{location.hash="";}
comClaude();return true;
}
return{temClaude,comClaude,avisaExtensao,claudeDoEndereco};
})();
const m_app=(()=>{
const{ed,projetosRecentes,esqueceProjeto}=m_editor;
const{el,icone,botao,troca,menu,janela,aviso,confirma,temJanela,relogio,baixa,guardaLocal,leLocal,plural}=m_ui;
const{recebeDados,dados,jaTem}=m_dados;
const{jogo,lembra,recorda,esqueceImagens,miniMapa}=m_jogo;
const{Palco}=m_palco;
const{montaCenario}=m_cenario;
const{montaTempo,montaCenas}=m_tempo;
const{montaElenco,montaFicha,lookDaAcao,duplicaAtor}=m_paineis;
const{ligaAparencia}=m_campos;
const{novoProjeto,lerProjeto,nomeArquivo,nomeReplay}=m_projeto;
const{filmar,problemas}=m_roteiro;
const{montarRrf}=m_rrf;
const{figura,escolheMapa}=m_escolher;
const{trazDeReplay,pedeArquivo}=m_importar;
const{criaPersonagem}=m_aparencia;
const{EXEMPLOS}=m_exemplos;
const{temClaude,comClaude,claudeDoEndereco,avisaExtensao}=m_claude;
globalThis.CLAQUETE_DADOS=recebeDados;
ligaAparencia(lookDaAcao);
const podeGuardar=typeof window.showDirectoryPicker==="function";
const temaAgora=()=>document.documentElement.dataset.tema;
function poeTema(t){document.documentElement.dataset.tema=t;}
poeTema(leLocal("tema",matchMedia("(prefers-color-scheme: light)").matches?"claro":"escuro"));
const $palco=el("div.palco"),$cenas=el("div.cenas"),$tempo=el("section.tempo-caixa",{"aria-label":"Linha do tempo"}),$esq=el("aside.lado",{"aria-label":"Elenco e roteiro"}),$dir=el("aside.ficha",{"aria-label":"O que está escolhido"});
const nome=el("input.nome-filme",{"aria-label":"Nome do filme",maxLength:60,spellcheck:"false",placeholder:"Nome do filme",oninput:()=>ed.muda((p)=>{p.nome=nome.value;},{chave:"nome",origem:"form"})});
const btDesfaz=botao("desfaz","Desfazer (Ctrl+Z)",()=>ed.desfaz()),btRefaz=botao("refaz","Refazer (Ctrl+Y)",()=>ed.refaz());
const chipJogo=el("button.chip.jogo",{onclick:()=>ligaJogo()}),btTema=botao("sol","Claro ou escuro",()=>{const t=temaAgora()==="claro"?"escuro":"claro";poeTema(t);guardaLocal("tema",t);pintaTema();tempo.monta();});
const pintaTema=()=>btTema.replaceChildren(icone(temaAgora()==="claro"?"lua":"sol"));
const logo=el("span.logo",{"aria-hidden":"true"});logo.innerHTML='<svg viewBox="0 0 28 28" width="26" height="26"><g class="braco"><path class="p" d="M3 10 24.500 4.500l.9 3.600L3.900 13.600z"/><path class="l" d="m7.500 8.800 2.300 3.300M13 7.400l2.300 3.300M18.500 6l2.300 3.300"/></g><path class="p" d="M3.500 13.500h21v11h-21z"/><path class="v" d="m12 16.300 5 2.700-5 2.700z"/></svg>';
const $topo=el("header.topo",null,logo,el("h1",null,"Ragna Movies"),el("button.bt.plano",{onclick:(e)=>menuFilme(e.currentTarget),"aria-haspopup":"menu"},"Filme",icone("desce",14)),nome,btDesfaz,btRefaz,el("span.estica"),chipJogo,btTema,botao("ajuda","Ajuda e atalhos (F1)",ajuda),el("button.bt.gravar",{onclick:()=>exporta(),title:"Gera o arquivo que o jogo abre (Ctrl+E)"},el("i.bola"),"Gravar .rrf"));
const btToca=el("button.bt-toca",{title:"Ver a cena (Espaço)","aria-label":"Ver a cena",onclick:()=>tocaOuPara()},icone("toca",22)),tempoTx=el("button.relogio",{title:"Duração da cena: clique para mudar",onclick:()=>tempo.mudaDuracao()});
const btSom=botao("mudo","Sons do jogo na prévia",()=>{ed.som=!ed.som;guardaLocal("som",ed.som);pintaSom();if(ed.som&&!jogo.ligado)aviso("Os sons vêm do data.grf: ligue o jogo para ouvir.");});
const pintaSom=()=>{btSom.replaceChildren(icone(ed.som?"som":"mudo"));btSom.setAttribute("aria-pressed",String(ed.som));};
const vel=el("select.vel",{title:"Velocidade da prévia","aria-label":"Velocidade da prévia",onchange:()=>{ed.vel=+vel.value;}},[[0.25,"¼×"],[0.5,"½×"],[1,"1×"],[2,"2×"],[4,"4×"]].map(([v,t])=>el("option",{value:v,selected:v===1},t)));
const $barra=el("div.barra",null,$cenas,el("div.transporte",null,botao("inicio","Voltar ao começo (Home)",()=>ed.vaiPara(0)),btToca,el("button.bt.plano.filme",{title:"Ver o filme inteiro, cena por cena",onclick:()=>tocaFilme()},icone("filme"),el("span",null,"Filme todo")),tempoTx),el("div.barra-fim",null,vel,btSom));
const $puxa=el("div.puxa-tempo",{title:"Arraste para dar mais espaço à linha do tempo"});
const abrindo=document.getElementById("abrindo");if(abrindo)abrindo.remove();
document.body.append($topo,el("main.mesa",null,$esq,el("div.centro",null,$palco),$dir),$puxa,$barra,$tempo);
const palco=(ed.palco=new Palco($palco));
const cenario=montaCenario(palco,$palco),tempo=montaTempo($tempo);
montaCenas($cenas);montaElenco($esq,()=>trazDeReplay());montaFicha($dir);
if(palco.erro)aviso("Este navegador não tem WebGL 2, então a prévia fica sem o cenário. Todo o resto funciona.",{erro:true,ms:12000});
ed.som=leLocal("som",false);pintaSom();pintaTema();
const altura=(h)=>{const m=Math.max(120,Math.min(innerHeight*0.6,h));document.documentElement.style.setProperty("--alto-tempo",Math.round(m)+ "px");return m;};
altura(leLocal("alto",Math.round(Math.max(170,innerHeight*0.26))));
$puxa.addEventListener("pointerdown",(e)=>{const h0=$tempo.offsetHeight,y0=e.clientY,mv=(q)=>guardaLocal("alto",altura(h0 + y0 - q.clientY)),up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);};addEventListener("pointermove",mv);addEventListener("pointerup",up);e.preventDefault();});
function tocaOuPara(){if(ed.tocando)ed.para();else ed.toca();}
async function tocaFilme(){
if(ed.tocando){ed.para();return;}
if(!ed.cena)return;
bate();
if(ed.iCena)await ed.abreCena(0);else ed.vaiPara(0);
ed.seleciona(null,null);ed.toca({filme:true});
}
const bate=()=>{logo.classList.remove("bate");void logo.offsetWidth;logo.classList.add("bate");};
const pintaTempo=()=>{tempoTx.replaceChildren(el("b",null,relogio(ed.t))," / " + relogio(ed.cena?ed.cena.dur:0));};
ed.quando("t proj cena sim",pintaTempo);
ed.quando("toca",()=>{const on=!!ed.tocando;btToca.replaceChildren(icone(on?"pausa":"toca",22));btToca.title=on?"Parar (Espaço)":"Ver a cena (Espaço)";document.body.classList.toggle("tocando",on);});
const pintaTopo=()=>{if(document.activeElement!==nome)nome.value=ed.proj.nome;btDesfaz.disabled=!ed.hist.feito.length;btRefaz.disabled=!ed.hist.volta.length;document.title=(ed.proj.nome?ed.proj.nome + " · ":"")+ "Ragna Movies";};
ed.quando("proj",pintaTopo);
const etiqueta=el("div.etiqueta",{hidden:true});document.body.append(etiqueta);
ed.quando("arrasto",(d)=>{etiqueta.hidden=!d||!d.x;if(d&&d.x){etiqueta.textContent=d.dur?"dura " +(d.t / 1000).toFixed(2).replace(".",",")+ " s":relogio(d.t,2);etiqueta.style.transform="translate(" + Math.min(innerWidth - 90,d.x.clientX + 12)+ "px," +(d.x.clientY - 34)+ "px)";}});
const pintaJogo=(f)=>{
const on=jogo.ligado,abre=jogo.abrindo;
chipJogo.className="chip jogo" +(on?" on":"");
troca(chipJogo,icone(on?"certo":"abre",16),el("span",null,abre?"Lendo o jogo" +(f?" " + Math.round(f*100)+ "%":"…"):on?"Jogo ligado":religa?"Religar o data.grf":"Ligar o data.grf"));
chipJogo.title=on?"As imagens vêm do seu data.grf, lido aqui no navegador. Clique para trocar de arquivo.":"Mostra os mapas e personagens de verdade. O arquivo é só lido, aqui no seu computador: nada é enviado.";
};
let religa=null,procurando=true,semAviso=false;
const $arquivo=document.getElementById("arquivo-jogo")||document.body.appendChild(el("input",{type:"file",id:"arquivo-jogo",accept:".grf",hidden:true}));
const pintaAviso=()=>{
const v=cenario.semJogo,mostra=!!ed.cena&&!jogo.ligado&&!jogo.abrindo&&!procurando&&!semAviso;
v.hidden=!mostra;
if(!mostra)return;
const lembrado=!!religa,vem=typeof window.showOpenFilePicker==="function";
troca(v,el("h2",null,lembrado?"Falta religar o jogo":"O jogo não está ligado"),
el("p",null,lembrado?"O filme está inteiro. Só que, ao recarregar a página, o navegador pede de novo a sua permissão para ler o data.grf, e sem ele não há mapa nem personagens.":"O mapa e os personagens são desenhados com o data.grf do seu jogo (pasta C:\\Gravity\\Ragnarok). O arquivo é só lido, aqui no seu computador."),
lembrado?el("p.dica-sempre",null,"Na janela que vai aparecer, escolha ",el("b",null,"Permitir em todos os acessos"),": daí em diante o jogo religa sozinho."):vem?null:el("p",null,"Este navegador não lembra o arquivo depois de fechado; no Chrome e no Edge, basta escolher uma vez."),
el("div.junto",null,el("button.bt.forte.grande",{onclick:ligaJogo},icone("abre"),lembrado?"Religar o jogo":"Ligar o data.grf"),el("button.bt.plano",{onclick:()=>{semAviso=true;pintaAviso();}},"Continuar sem ele")));
};
const comPrazo=(p,ms=4000)=>Promise.race([p,new Promise((_ok,erro)=>setTimeout(()=>erro(new Error("sem resposta")),ms))]);
async function abreJogo(origem){
try{
await jogo.abrir(origem,(f)=>pintaJogo(f));
esqueceImagens();palco.esqueceMapas();
religa=null;pintaJogo();
if(ed.cena)await ed.abreCena(ed.iCena,{mantem:true,t:ed.t});else inicio();
return true;
}catch(e){pintaJogo();aviso("Não deu para abrir: " + e.message,{erro:true});return false;}
}
async function ligaJogo(){
if(jogo.abrindo)return;
if(religa&&!jogo.ligado){
try{if((await religa.requestPermission({mode:"read"}))==="granted"){if(await abreJogo({arquivo:await religa.getFile()}))return;}else return;}catch{}
religa=null;
}
if(window.showOpenFilePicker){
let h;
try{[h]=await window.showOpenFilePicker({id:"grf",types:[{description:"Arquivo do Ragnarok (data.grf)",accept:{"application/octet-stream":[".grf"]}}]});}catch{return;}
if(await abreJogo({arquivo:await h.getFile()})){await lembra("grf",h);aviso("Jogo ligado. O navegador lembra deste arquivo para a próxima vez.");}
}else{const f=await pedeArquivo(".grf",false,$arquivo);if(f)await abreJogo({arquivo:f});}
}
async function religaSozinho(){
try{
if($arquivo.files[0]&&(await abreJogo({arquivo:$arquivo.files[0]})))return;
const h=await recorda("grf");
if(!h||!h.queryPermission)return;
religa=h;pintaJogo();
if((await comPrazo(h.queryPermission({mode:"read"})))==="granted")await abreJogo({arquivo:await comPrazo(h.getFile())});
}catch{}finally{procurando=false;pintaAviso();}
}
jogo.addEventListener("muda",()=>{pintaJogo();pintaAviso();});
ed.quando("cena",pintaAviso);
async function inicio(){
if(ed.cena)return;
const rec=(await projetosRecentes()).filter((r)=>r.id!==ed.proj.id&&r.cenas),v=cenario.vazio;
if(ed.cena)return;
troca(v,el("div.inicio",null,
el("h2",null,"Monte um filme e assista dentro do jogo"),el("p",null,"Escolha o mapa, ponha personagens e monstros em cena e diga o que cada um faz. No fim, o Ragna Movies grava um replay que o próprio Ragnarok abre."),
el("div.inicio-bts",null,el("button.bt.forte.grande",{onclick:async()=>{const m=await escolheMapa(null,"Onde se passa a primeira cena?");if(m)await ed.novaCena(m.id);}},icone("cena"),"Escolher o primeiro mapa"),
jogo.ligado?null:el("button.bt.grande",{onclick:ligaJogo},icone("abre"),religa?"Religar o data.grf":"Ligar o data.grf"),
temClaude?el("button.bt.grande",{onclick:comClaude},icone("fala"),"Criar com o Claude"):null),
jogo.ligado?null:el("p.nota",null,"Com o data.grf do seu jogo (pasta C:\\Gravity\\Ragnarok) a prévia mostra os mapas e os personagens de verdade. O arquivo fica no seu computador e nada é enviado. Dá para montar o filme sem ele também."),
el("h3",null,"Ou comece de um exemplo"),
el("div.exemplos",null,EXEMPLOS.map((x)=>el("button.exemplo",{onclick:()=>ed.abre(lerProjeto(JSON.stringify(x.faz())))},jogo.ligado?figura(()=>miniMapa(x.mapa),64,64):icone("filme",24),el("span",null,el("b",null,x.nome),el("small",null,x.dica))))),
rec.length?[el("h3",null,"Filmes recentes"),el("div.recentes",null,rec.slice(0,6).map((r)=>cartaoRecente(r,inicio)))]:null));
}
const cartaoRecente=(r,depois,fecha)=>el("div.recente",null,el("button",{onclick:()=>{try{const p=lerProjeto(r.txt);if(fecha)fecha();ed.abre(p);}catch(e){aviso(e.message,{erro:true});}}},el("b",null,r.nome||"Sem nome"),el("small",null,new Date(r.quando).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})+ " · " + plural(r.cenas,"cena","cenas")+ " · " + r.elenco + " no elenco")),
botao("lixo","Esquecer este filme",async()=>{if(await confirma("Esquecer “" +(r.nome||"Sem nome")+ "”?","Ele sai da lista de recentes deste navegador e não dá para recuperar, a não ser que você tenha salvo o arquivo .ragnamovies.","Esquecer",true)){await esqueceProjeto(r.id);depois();}}));
let arquivoFilme=null;
async function novoFilme(){await ed.abre(novoProjeto());arquivoFilme=null;inicio();}
async function abreArquivo(f,h){
if(!f)return;
const n=f.name.toLowerCase();
if(n.endsWith(".grf")){if((await abreJogo({arquivo:f}))&&h&&h.queryPermission)await lembra("grf",h);return;}
if(n.endsWith(".rrf")){if(!ed.cena&&!ed.proj.cenas.length){aviso("Crie uma cena primeiro; depois traga os personagens do replay.");return;}trazDeReplay(f);return;}
try{const p=lerProjeto(await f.text());await ed.abre(p);arquivoFilme=null;aviso("“" + p.nome + "” aberto.");}catch(e){aviso(e.message,{erro:true});}
}
async function salvaFilme(como){
const txt=JSON.stringify(ed.proj),nomeA=nomeArquivo(ed.proj.nome)+ ".ragnamovies";
if(window.showSaveFilePicker){
try{
if(como||!arquivoFilme||arquivoFilme.id!==ed.proj.id)arquivoFilme={id:ed.proj.id,h:await window.showSaveFilePicker({id:"filme",suggestedName:nomeA,types:[{description:"Filme do Ragna Movies",accept:{"application/json":[".ragnamovies"]}}]})};
const w=await arquivoFilme.h.createWritable();await w.write(txt);await w.close();aviso("Filme salvo em " + arquivoFilme.h.name + ".");
return;
}catch(e){if(e.name==="AbortError")return;arquivoFilme=null;}
}
baixa(nomeA,txt,"application/json");aviso("Filme baixado: " + nomeA);
}
function menuFilme(b){
const r=b.getBoundingClientRect();
menu(r.left,r.bottom + 4,[{nome:"Novo filme",icone:"mais",faz:novoFilme},{nome:"Abrir um arquivo…",icone:"abre",atalho:"Ctrl+O",faz:async()=>abreArquivo(await pedeArquivo(".ragnamovies,.claquete,.json"))},{nome:"Recentes e exemplos…",icone:"tempo",faz:recentes},null,
{nome:"Salvar em um arquivo",icone:"salva",atalho:"Ctrl+S",faz:()=>salvaFilme()},{nome:"Salvar com outro nome…",icone:"copia",faz:()=>salvaFilme(true)},null,{nome:"Trazer personagens de um replay…",icone:"baixa",nao:!ed.cena,faz:()=>trazDeReplay()},...(temClaude?[{nome:"Criar com o Claude…",icone:"fala",faz:comClaude}]:[])]);
}
async function recentes(){
const rec=(await projetosRecentes()).filter((r)=>r.id!==ed.proj.id),caixa=el("div.recentes");
const j=janela({titulo:"Recentes e exemplos",classe:"media"},el("p.nota",null,"O Ragna Movies guarda sozinho os últimos filmes neste navegador. Para levar para outro computador, salve em um arquivo."),caixa,el("h3",null,"Exemplos"),
el("div.exemplos",null,EXEMPLOS.map((x)=>el("button.exemplo",{onclick:()=>{j.fecha();ed.abre(lerProjeto(JSON.stringify(x.faz())));}},jogo.ligado?figura(()=>miniMapa(x.mapa),64,64):icone("filme",24),el("span",null,el("b",null,x.nome),el("small",null,x.dica))))));
const faz=(l)=>troca(caixa,l.length?l.map((r)=>cartaoRecente(r,async()=>faz((await projetosRecentes()).filter((q)=>q.id!==ed.proj.id)),()=>j.fecha())):el("p.nota",null,"Nenhum outro filme por aqui ainda."));
faz(rec);
}
async function gera(){
const p=ed.proj;
for(const c of p.cenas)await palco.carrega(c.mapa);
const[base,skills,status,moradores]=await Promise.all(["base","skills","status","moradores"].map(dados)),r=filmar(p,{mapa:palco.celulas,base,skills,status,moradores}),d=new Date();
const data=[d.getFullYear(),d.getMonth()+ 1,d.getDate(),d.getHours()||1,d.getMinutes(),d.getSeconds()];
return{bytes:montarRrf(data,r.sessao,r.registros),nome:nomeReplay(p.nome)+ ".rrf",dur:r.dur,avisos:r.avisos};
}
async function exporta(){
ed.para();ed.largaPega();ed.guardaJa();
const ps=problemas(ed.proj);
if(ps.length){janela({titulo:"Falta pouco para gravar",classe:"curta"},el("ul.lista-problemas",null,ps.map((x)=>el("li",null,icone("aviso",16),x))));return;}
let g;
try{g=await gera();}catch(e){aviso("Não deu para gerar o replay: " + e.message,{erro:true});console.error(e);return;}
bate();
let pasta=podeGuardar?await recorda("pasta"):null;
const feito=el("div.feito",{hidden:true}),nomeA=el("input",{value:g.nome.replace(/\.rrf$/,""),"aria-label":"Nome do arquivo",maxLength:60,spellcheck:"false"}),final=()=>nomeReplay(nomeA.value)+ ".rrf";
const diz=(...x)=>{feito.hidden=false;troca(feito,icone("certo"),el("div",null,...x));bate();};
const como=(onde)=>[el("b",null,final()+ " gravado" +(onde?" em " + onde:"")+ "."),el("p",null,"No jogo, na tela de escolher o personagem ou no menu, abra ",el("b",null,"Replay")," e escolha o arquivo.")];
const naPasta=async(trocaPasta)=>{
try{
if(!pasta||trocaPasta){pasta=await window.showDirectoryPicker({id:"replay",mode:"readwrite"});await lembra("pasta",pasta);}
if((await pasta.queryPermission({mode:"readwrite"}))!=="granted"&&(await pasta.requestPermission({mode:"readwrite"}))!=="granted")return;
const n=final();
let existe=true;try{await pasta.getFileHandle(n);}catch{existe=false;}
if(existe&&!(await confirma("Trocar o arquivo?","Já existe " + n + " nesta pasta. O conteúdo dele vai ser trocado pelo filme de agora.","Trocar")))return;
const w=await(await pasta.getFileHandle(n,{create:true})).createWritable();await w.write(g.bytes);await w.close();
pinta();diz(...como("“" + pasta.name + "”"));
}catch(e){if(e.name!=="AbortError")aviso("Não deu para salvar na pasta: " + e.message,{erro:true});}
};
const bts=el("div.grava-bts"),pinta=()=>troca(bts,podeGuardar?[el("button.bt.forte.grande",{onclick:()=>naPasta(false)},icone("salva"),pasta?"Salvar em “" + pasta.name + "”":"Salvar na pasta de replays…"),pasta?el("button.lig",{onclick:()=>naPasta(true)},"outra pasta"):null]:null,
el("button.bt.grande" +(podeGuardar?"":".forte"),{onclick:()=>{baixa(final(),g.bytes);diz(...como(""),el("p",null,"Mova o arquivo para a pasta ",el("code",null,"Replay")," do jogo (normalmente C:\\Gravity\\Ragnarok\\Replay)."));}},icone("baixa"),"Baixar"));
pinta();
const j=janela({titulo:"Gravar o replay",classe:"media"},
el("div.grava-resumo",null,el("span",null,el("b",null,relogio(g.dur,0)),"de filme"),el("span",null,el("b",null,ed.proj.cenas.length),ed.proj.cenas.length===1?"cena":"cenas"),el("span",null,el("b",null,ed.proj.elenco.length),"no elenco"),el("span",null,el("b",null,Math.max(1,Math.round(g.bytes.length / 1024))),"KB")),
g.avisos.length?el("details.sec",{open:g.avisos.length<8},el("summary",null,plural(g.avisos.length,"coisa para conferir","coisas para conferir")),el("div.avisos-lista",null,g.avisos.slice(0,60).map((a)=>el("button.rt.falta",{onclick:async()=>{j.fecha();const i=ed.proj.cenas.findIndex((c)=>c.id===a.cena);if(i!==ed.iCena)await ed.abreCena(i);if(a.ev)ed.abreEvento(a.ev);}},el("i",null,"Cena " + a.n),el("span.f",null,a.texto))))):null,
jogo.ligado?null:el("p.nota.teste",null,icone("aviso",16),"Sem o data.grf ligado, os caminhos vão em linha reta e podem atravessar paredes. Para o filme final, ligue o jogo antes de gravar."),
el("label.campo.larga",null,el("span.rot",null,"Nome do arquivo"),el("span.junto",null,nomeA,el("span.apagado",null,".rrf"))),bts,feito,
el("p.nota",null,"O filme começa com uma linha dizendo que foi feito no Ragna Movies, para ninguém confundir com uma gravação real."));
}
function ajuda(){
if(temJanela())return;
const t=(k,d)=>el("tr",null,el("td",null,k.map((x)=>el("kbd",null,x))),el("td",null,d));
janela({titulo:"Como funciona",classe:"media"},el("div.ajuda",null,
el("ol",null,el("li",null,el("b",null,"Monte a cena.")," Escolha o mapa e ponha personagens, monstros e NPCs. Arraste cada um para o lugar em que começa."),el("li",null,el("b",null,"Dirija.")," Com alguém escolhido, clique no chão e ele anda até lá. Fala, habilidade, emoção e o resto ficam no painel da direita. A próxima ação começa quando a última acaba."),el("li",null,el("b",null,"Ajuste o tempo.")," Na linha do tempo, arraste as ações para mudar a hora e puxe a ponta para mudar a duração."),el("li",null,el("b",null,"Passe para outro mapa.")," Cada mapa é uma cena, e a próxima começa quando a anterior acaba. “Todos entram num portal”, no painel da cena, faz a passagem inteira; “Filme todo” mostra as cenas em sequência."),el("li",null,el("b",null,"Veja e grave.")," Espaço mostra a cena. “Gravar .rrf” gera o arquivo para abrir no reprodutor de replays do jogo.")),
el("div.atalhos",null,el("table",null,t(["Espaço"],"Ver ou parar a cena"),t(["←","→"],"Um décimo de segundo (Shift: um segundo)"),t(["Home","End"],"Começo e fim da cena"),t(["Del"],"Apagar a ação escolhida"),t(["Ctrl","D"],"Duplicar a ação ou a pessoa"),t(["Ctrl","Z"],"Desfazer"),t(["Ctrl","Y"],"Refazer")),
el("table",null,t(["Ctrl","S"],"Salvar o filme em um arquivo"),t(["Ctrl","E"],"Gravar o .rrf"),t(["Esc"],"Largar o que está escolhido"),t(["Arrastar o chão"],"Olhar em volta"),t(["Botão direito"],"Girar a câmera; clique abre as opções"),t(["Roda"],"Aproximar e afastar"),t(["Shift","arrastar"],"Na linha do tempo, leva junto tudo o que vem depois"))),
el("p.nota",null,"Tudo fica no seu navegador: o Ragna Movies não tem servidor, não envia nada e lê o data.grf só para desenhar a prévia. As imagens do jogo são da Gravity e não acompanham este site.")));
}
const digitando=(e)=>e.target.matches&&e.target.matches("input:not([type=range]):not([type=checkbox]), textarea, select");
addEventListener("keydown",(e)=>{
if(temJanela())return;
const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
if(k==="f1"){e.preventDefault();ajuda();return;}
if(c&&!e.altKey){
const f={s:()=>salvaFilme(),e:()=>exporta(),o:async()=>abreArquivo(await pedeArquivo(".ragnamovies,.claquete,.json"))}[k];
if(f){e.preventDefault();f();return;}
if(digitando(e)&&e.target.type!=="range"){if((k==="z"||k==="y")&&e.target.closest(".ficha")){e.preventDefault();e.target.blur();if(k==="y"||e.shiftKey)ed.refaz();else ed.desfaz();}return;}
if(k==="z"){e.preventDefault();if(e.shiftKey)ed.refaz();else ed.desfaz();}
if(k==="y"){e.preventDefault();ed.refaz();}
if(k==="d"){e.preventDefault();if(ed.evento)ed.duplicaEvento(ed.ev);else if(ed.ator&&ed.cena)duplica();}
return;
}
if(k==="escape"){if(ed.largaPega())return;if(digitando(e)){e.target.blur();return;}if(ed.tocando)ed.para();else if(ed.ev)ed.seleciona(null,null);else if(ed.sel.tipo!=="cena")ed.seleciona({tipo:"cena"});return;}
if(digitando(e)||!ed.cena)return;
if(k===" "&&!(e.target.matches&&e.target.matches("button, summary, [role=button]")&&!e.target.closest(".barra"))){e.preventDefault();tocaOuPara();return;}
const d=e.shiftKey?1000:100;
if(k==="arrowleft"){e.preventDefault();ed.para();ed.vaiPara(ed.t - d);}
if(k==="arrowright"){e.preventDefault();ed.para();ed.vaiPara(ed.t + d);}
if(k==="home"){e.preventDefault();ed.para();ed.vaiPara(0);}
if(k==="end"){e.preventDefault();ed.para();ed.vaiPara(ed.cena.dur);}
if(k==="delete"||k==="backspace"){if(ed.ev){e.preventDefault();ed.tiraEvento(ed.ev);}}
});
const duplica=()=>duplicaAtor(ed.sel.id);
addEventListener("click",(e)=>{const b=e.detail&&e.target.closest&&e.target.closest("button, summary, .ev, input[type=checkbox]");if(b&&!temJanela()&&document.activeElement===b)b.blur();});
addEventListener("dragover",(e)=>{if([...e.dataTransfer.types].includes("Files")){e.preventDefault();document.body.classList.add("soltando");}});
addEventListener("dragleave",(e)=>{if(!e.relatedTarget)document.body.classList.remove("soltando");});
addEventListener("drop",(e)=>{document.body.classList.remove("soltando");if(!e.dataTransfer.files.length)return;
e.preventDefault();
const f=e.dataTransfer.files[0],i=[...e.dataTransfer.items].find((q)=>q.kind==="file"),pega=i&&i.getAsFileSystemHandle?i.getAsFileSystemHandle().catch(()=>null):null;
if(/\.grf$/i.test(f.name)&&!pega){try{$arquivo.files=e.dataTransfer.files;}catch{}}
Promise.resolve(pega).then((h)=>abreArquivo(f,h));
});
addEventListener("pagehide",()=>ed.guardaJa());
addEventListener("visibilitychange",()=>{if(document.hidden)ed.guardaJa();});
addEventListener("error",(e)=>{if(e.message&&!/ResizeObserver/.test(e.message))aviso("Algo deu errado: " + e.message,{erro:true});});
addEventListener("unhandledrejection",(e)=>{console.error(e.reason);aviso("Algo deu errado: " +(e.reason&&e.reason.message?e.reason.message:e.reason),{erro:true});});
async function filmeDoEndereco(){
const m=/^#filme=([\w-]+)(?:&ext=([\d.]+))?$/.exec(location.hash);
if(!m)return null;
try{history.replaceState(null,"",location.pathname + location.search);}catch{location.hash="";}
try{
const s=atob(m[1].replace(/-/g,"+").replace(/_/g,"/")),b=Uint8Array.from(s,(c)=>c.charCodeAt(0));
const txt=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text(),p=lerProjeto(txt);
const r=(await projetosRecentes()).find((x)=>x.id===p.id);
if(r&&JSON.stringify(lerProjeto(r.txt))!==JSON.stringify(p))p.id=novoProjeto().id;
avisaExtensao(m[2]);
return p;
}catch(e){console.error(e);aviso("O filme que veio no endereço está incompleto ou quebrado. Abra de novo pelo Claude.",{erro:true});return null;}
}
addEventListener("hashchange",async()=>{if(claudeDoEndereco())return;const p=ed.pronto&&(await filmeDoEndereco());if(p){await ed.abre(p);aviso("“" + p.nome + "” aberto.");}});
ed.quando("cena",()=>{if(!ed.cena)inicio();});
async function comeca(){
pintaJogo();pintaTopo();pintaTempo();
let p=null;
try{await dados("base");}catch(e){aviso(e.message + " Recarregue a página.",{erro:true,ms:60000});return;}
const veio=await filmeDoEndereco();
p=veio||(await ed.ultimo());
if(p&&(p.cenas.length||p.elenco.length))await ed.abre(p);else{await ed.abre(novoProjeto());inicio();}
if(globalThis.CLAQUETE_GRF)await abreJogo({endereco:globalThis.CLAQUETE_GRF});else await religaSozinho();
procurando=false;pintaAviso();
if(!ed.cena)inicio();
if(veio)aviso("“" + veio.nome + "” aberto.");
claudeDoEndereco();
const calma=globalThis.requestIdleCallback||((f)=>setTimeout(f,300));
for(const n of["skills","status","monstros","npcs","moradores","visuais","itens","capas"]){await dados(n).catch(()=>{});if(["skills","status","npcs","moradores","monstros","visuais"].includes(n)){ed.simula();ed.diz("sim");}await new Promise((ok)=>calma(ok,{timeout:600}));}
ed.pronto=true;
}
comeca();
return{exporta,gera,criaPersonagem,jaTem};
})();
})();
