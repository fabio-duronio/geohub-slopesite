// Bishop e ricerca indipendenti, scritti a parte per l’audit del 22/12/2026. Nessun import dal motore.
// Sezione gia' con discesa verso destra. Parametri: centro+quota di tangenza (A) e ingresso/uscita/angolo casuali (B).
const GW=9.81, RAD=Math.PI/180;
function lati(p,x){ // [sinistra, destra]
  let a=null,b=null;
  for(let i=0;i+1<p.length;i++){const P=p[i],Q=p[i+1]; if(Q.x-P.x<1e-9)continue;
    if(x>P.x+1e-10&&x<=Q.x+1e-10&&a===null)a=P.y+(Q.y-P.y)*(x-P.x)/(Q.x-P.x);
    if(x>=P.x-1e-10&&x<Q.x-1e-10)b=P.y+(Q.y-P.y)*(x-P.x)/(Q.x-P.x);}
  return [a??b,b??a];
}
export function prepara(sz){
  const nodi=new Set(sz.profilo.map(p=>p.x)); for(const q of sz.carichi??[]){nodi.add(q.x1);nodi.add(q.x2);}
  for(const s of sz.strati)if(s.base)s.base.forEach(p=>nodi.add(p.x)); if(sz.falda)sz.falda.forEach(p=>nodi.add(p.x));
  return {...sz,nodi:[...nodi].sort((a,b)=>a-b),linee:[...sz.strati.filter(s=>s.base).map(s=>s.base),...(sz.falda?[sz.falda]:[])]};
}
// intersezioni cerchio/spezzata, arco inferiore; null se strapiombante
function taglia(S,c){const p=S.profilo,xs=[];
  for(let i=0;i+1<p.length;i++){const P=p[i],dx=p[i+1].x-P.x,dy=p[i+1].y-P.y,L=Math.hypot(dx,dy);const ux=dx/L,uy=dy/L;
    const pr=(c.x-P.x)*ux+(c.y-P.y)*uy, d2=(c.x-P.x)**2+(c.y-P.y)**2-pr*pr, q=c.R*c.R-d2; if(q<=0)continue;
    for(const s of[-1,1]){const t=pr+s*Math.sqrt(q); if(t<-1e-9||t>L+1e-9)continue; const y=P.y+t*uy; xs.push([P.x+t*ux,y]);}}
  xs.sort((a,b)=>a[0]-b[0]); return xs;}
export function fsCerchio(S,c,o={}){ // minimo tra i corpi delimitati; o: n, kh, kv[], spMin
  const xs=taglia(S,c),arco=x=>c.y-Math.sqrt(Math.max(0,c.R*c.R-(x-c.x)**2)); let best=null;
  for(let k=0;k+1<xs.length;k++){const[a,ya]=xs[k],[b,yb]=xs[k+1]; if(b-a<0.05)continue; if(ya>c.y+1e-9||yb>c.y+1e-9||ya<yb-1e-9)continue;
    const m=(a+b)/2; if(lati(S.profilo,m)[0]-arco(m)<=1e-6)continue;
    const r=corpo(S,c,a,b,arco,o); if(r&&(!best||r.fs<best.fs))best={...r,xe:a,xu:b};}
  return best;}
function corpo(S,c,a,b,arco,o){const n=o.n??60,bd=[a,b];
  for(const x of S.nodi)if(x>a+1e-6&&x<b-1e-6)bd.push(x);
  for(const l of S.linee)for(let i=0;i+1<l.length;i++){const P=l[i],dx=l[i+1].x-P.x,dy=l[i+1].y-P.y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,pr=(c.x-P.x)*ux+(c.y-P.y)*uy,q=c.R*c.R-((c.x-P.x)**2+(c.y-P.y)**2-pr*pr);
    if(q>0)for(const s of[-1,1]){const t=pr+s*Math.sqrt(q),x=P.x+t*ux;if(t>0&&t<L&&P.y+t*uy<c.y&&x>a+1e-6&&x<b-1e-6)bd.push(x);}}
  bd.sort((x,y)=>x-y); const dl=(b-a)/n,cs=[]; let sp=0;
  for(let i=0;i+1<bd.length;i++){const w=bd[i+1]-bd[i]; if(w<1e-7)continue; const k=Math.max(1,Math.round(w/dl)); for(let j=0;j<k;j++){const xl=bd[i]+w*j/k,xr=bd[i]+w*(j+1)/k;
    const tl=lati(S.profilo,xl)[1],tr=lati(S.profilo,xr)[0],bl=arco(xl),br=arco(xr),B=xr-xl,xm=(xl+xr)/2,top=(tl+tr)/2,yb=(bl+br)/2; sp=Math.max(sp,tl-bl,tr-br);
    const yw=S.falda?lati(S.falda,xm)[0]:-1e9; let W=0,M=0,t=top,mat=null;
    for(const s of S.strati){const q=s.base?lati(s.base,xm)[0]:-1e9,f=Math.max(yb,q); if(t>f){const w0=Math.max(f,Math.min(t,yw)); const g1=(t-w0)*s.gamma,g2=(w0-f)*s.gammaSat; W+=g1+g2; M+=g1*(t+w0)/2+g2*(w0+f)/2; t=f;} if(q<=arco(xm)+1e-7){mat=s;break;}}
    if(!mat)return null; const l=Math.hypot(B,bl-br); let Q=0; for(const q of S.carichi??[])if(xm>q.x1&&xm<q.x2)Q+=q.q*B;
    cs.push({xm,B,l,yb,top,yG:W>0?M/W:yb,W:W*B,Q,sa:(bl-br)/l,ca:B/l,tan:mat.cu!=null?0:Math.tan(mat.phi*RAD),cl:(mat.cu!=null?mat.cu:mat.c)*l,ul:mat.cu!=null?0:GW*Math.max(0,yw-yb)*l});}}
  if(sp<(o.spMin??1)-1e-9)return null; let fs=Infinity,mm0=0; const kh=o.kh??0;
  for(const kv of o.kv??[0])for(const lq of S.carichi?.length?[0,1]:[1]){let Mm=0; for(const s of cs){const q=lq*s.Q;Mm+=(s.W+q)*(1+kv)*(c.x-s.xm)+kh*(s.W*(c.y-s.yG)+q*(c.y-s.top));} if(!(Mm>1e-9))return null;
    let F=1.5,mm; for(let it=0;it<150;it++){let R=0;mm=9;for(const s of cs){const m=s.ca+s.sa*s.tan/F; if(m<mm&&s.tan>0)mm=m; const N=((s.W+lq*s.Q)*(1+kv)-s.cl*s.sa/F-s.ul*s.ca)/m; R+=(s.cl+(m>0&&N>0?N*s.tan:0))*Math.hypot(c.x-s.xm,c.y-s.yb);} const G=R/Mm; if(!(G>0))return null; const e=Math.abs(G-F); F=G; if(e<1e-7*F)break;}
    if(mm<0.2)return null; if(F<fs){fs=F;}}
  return{fs,sp};}
let seme=1; const rnd=()=>{seme=(seme*48271)%2147483647;return seme/2147483647;};
export function cerca(S0,o={}){const S=prepara(S0),p=S.profilo,x0=p[0].x,x1=p.at(-1).x,ys=p.map(q=>q.y),yt=Math.max(...ys),yb=Math.min(...ys),H=yt-yb,L=x1-x0; seme=12345;
  const yfondo=o.yfondo??(yb-Math.min(L/3,3*H)); let nv=0; const ris=[]; const ev=c=>{nv++;const r=fsCerchio(S,c,o);return r?{c,...r}:null;}; const add=c=>{const r=ev(c);if(r)ris.push(r);};
  const N=o.N??26; for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)for(let k=0;k<=N;k++){const xc=x0+(L*1.15)*i/N,yc=yb+0.3*H+(H*6)*(j/N)**1.7,yf=yfondo+(yt-yfondo)*k/N; if(yc>yf+0.5)add({x:xc,y:yc,R:yc-yf});}
  // casuale: ingresso, uscita, angolo di ingresso
  const M=o.M??20000,q=x=>lati(p,x)[0]; for(let i=0;i<M;i++){let a=x0+L*rnd(),b=x0+L*rnd();if(a>b)[a,b]=[b,a];const ya=q(a);let yu=q(b);const lb=lati(p,b);if(rnd()<.3&&Math.abs(lb[0]-lb[1])>.01)yu=lb[1]+(lb[0]-lb[1])*rnd();if(b-a<.2||ya<yu)continue;const D=Math.hypot(b-a,ya-yu),be=Math.atan2(ya-yu,b-a),th=(Math.PI/2-be)*rnd();if(th<.01)continue;const R=D/2/Math.sin(th);add({x:a+R*Math.sin(be+th),y:ya+R*Math.cos(be+th),R});}
  ris.sort((a,b)=>a.fs-b.fs); const av=[];for(const r of ris){if(av.every(v=>Math.hypot(v.xe-r.xe,v.xu-r.xu)>L/60||Math.abs((v.c.y-v.c.R)-(r.c.y-r.c.R))>H/20))av.push(r);if(av.length>=(o.avvii??25))break;}
  let best=null; for(let r of av){let h=[L/60,H/15,H/30]; // affinamento casuale + a coordinate su (xc, yc, y tangente)
    for(let g=0;g<45;g++){let ok=false;for(let t=0;t<14;t++){const d=[0,1,2].map(()=>(rnd()*2-1)*(rnd()<.25?0:1));const y=r.c.y+d[1]*h[1],yf=r.c.y-r.c.R+d[2]*h[2]; if(y-yf<.3)continue;const e=ev({x:r.c.x+d[0]*h[0],y,R:y-yf});if(e&&e.fs<r.fs){r=e;ok=true;}}
      const f=ok?1.1:.7;h=h.map(v=>v*f);}
    if(!best||r.fs<best.fs)best=r;}
  return{best,nv};}
