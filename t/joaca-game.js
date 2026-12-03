'use strict';
/* =========================================================
   Alfabetul trăsnit — 2D acuarelă, alfabetul complet RO / EN
   Tunelul păstrează logica probei 3D; literele sunt împărțite
   în capitole de câte 4, fiecare cu altă probă și alt peisaj.
   ========================================================= */
const TRAIN=19.6, DOOR=6.4, HOME=2.0, END=21.1;
const BOARD=8.05, GAP_A=10.7, GAP_B=13.3, BOARD_READY=12, BOARD_OFFSET=2.53;
const PER=4;
// [literă, cuvânt, desen]. Dacă cuvântul nu începe cu litera, vocea spune „ca în” / „as in”.
const ABC={
 ro:[['A','albinuță','🐝'],['Ă','pălărie','👒'],['Â','pâine','🍞'],['B','balon','🎈'],['C','casă','🏠'],['D','delfin','🐬'],['E','elefant','🐘'],['F','fluture','🦋'],
     ['G','girafă','🦒'],['H','hipopotam','🦛'],['I','iepure','🐰'],['Î','înghețată','🍦'],['J','jucărie','🧸'],['K','koala','🐨'],['L','leu','🦁'],['M','măr','🍎'],
     ['N','nor','☁️'],['O','oaie','🐑'],['P','pește','🐟'],['Q','quad','🏍️'],['R','rață','🦆'],['S','soare','☀️'],['Ș','șarpe','🐍'],['T','tren','🚂'],
     ['Ț','țestoasă','🐢'],['U','urs','🐻'],['V','vulpe','🦊'],['W','wafă','🧇'],['X','saxofon','🎷'],['Y','yo-yo','🪀'],['Z','zebră','🦓']],
 en:[['A','apple','🍎'],['B','bee','🐝'],['C','cat','🐱'],['D','dog','🐶'],['E','elephant','🐘'],['F','fish','🐟'],['G','giraffe','🦒'],['H','horse','🐴'],
     ['I','ice cream','🍦'],['J','juice','🧃'],['K','key','🔑'],['L','lion','🦁'],['M','moon','🌙'],['N','nose','👃'],['O','owl','🦉'],['P','pig','🐷'],
     ['Q','queen','👑'],['R','rabbit','🐰'],['S','sun','☀️'],['T','train','🚂'],['U','umbrella','☂️'],['V','violin','🎻'],['W','whale','🐳'],['X','fox','🦊'],
     ['Y','yo-yo','🪀'],['Z','zebra','🦓']]
};
// fiecare capitol are altă probă: gap = podul cu scândura, dark = întuneric, aprinzi farurile ca să vezi literele
const THEMES=['meadow','forest','cave','beach','snow','farm','toys','night'];
const RULES={meadow:{gap:1},forest:{},cave:{dark:1},beach:{gap:1},snow:{},farm:{gap:1},toys:{},night:{dark:1}};
const OBST=['log','stone','ramp','log'];
function chapterCount(lang){return Math.ceil(ABC[lang].length/PER);}
function chapterLetters(lang,c){return ABC[lang].slice(c*PER,c*PER+PER).map(([l,w,e],j)=>({l,w,e,i:c*PER+j,start:w[0].toLocaleUpperCase('ro')===l}));}
function levelInfo(c,n){const theme=THEMES[c%THEMES.length],r=RULES[theme],first=r.gap?16.2:8.2;const at=Array.from({length:n},(_,i)=>first+i*4.45);return{theme,gap:!!r.gap,dark:!!r.dark,at,finish:at[n-1]+4.45};}
function newRun(level='tunnel',chapter=0,lang='ro'){
 const bridge=level==='bridge';
 const s={x:bridge?2.7:1.25,v:0,live:false,done:false,light:false,hooked:bridge,entered:false,near:false,roll:0,level,board:BOARD,fixed:false,jump:0,lift:0,picked:0};
 if(bridge){s.chapter=chapter;s.lang=lang;s.letters=chapterLetters(lang,chapter);s.info=levelInfo(chapter,s.letters.length);s.fixed=!s.info.gap;}
 return s;
}
function step(s,dir,dt){
 if(!s.live||s.done)return;
 const cap=s.hooked?3.4:4.3;
 s.v+=(dir*cap-s.v)*Math.min(1,dt*(dir?9:14));
 const old=s.x;
 if(s.level==='bridge'){
  const info=s.info;
  let out=Math.max(1.4,Math.min(info.finish,s.x+s.v*dt));
  if(info.gap&&!s.fixed&&out>old&&out+BOARD_OFFSET>=s.board){
   s.board=Math.min(BOARD_READY,out+BOARD_OFFSET);
   if(s.board>=BOARD_READY-.001)s.fixed=true;
  }
  if(!s.fixed)out=Math.min(out,GAP_A-1.22);
  s.x=out;s.roll+=(out-old)*1.78;
  if(s.jump>0){s.jump=Math.max(0,s.jump-dt);s.lift=Math.sin(Math.PI*s.jump/.84)*.99;
    if(s.lift>.37)info.at.forEach((at,i)=>{if(Math.abs(s.x-at)<1.65)s.picked|=1<<i;});
  }
  if(s.fixed&&s.x>=info.finish){s.done=true;s.v=0;}
  return;
 }
 const out=Math.max(.5,Math.min(END,s.x+s.v*dt));
 s.x=out;s.roll+=(out-old)*1.78;s.entered||=s.x>DOOR;s.near=s.x>TRAIN-2.55;
 if(s.hooked&&s.x<=HOME){s.done=true;s.v=0;}
}
function interact(s){
 if(!s.live||s.done)return '';
 if(s.level==='bridge'){
  if(s.info.dark&&!s.light){s.light=true;return 'light';}
  if(s.fixed){if(s.jump<=0)s.jump=.84;return 'jump';}
  return 'hint';
 }
 if(s.near&&s.light&&!s.hooked){s.hooked=true;s.light=true;return 'hook';}
 s.light=!s.light;return s.light?'light':'dark';
}
if(typeof module!=='undefined')module.exports={newRun,step,interact,TRAIN,DOOR,HOME,END,GAP_A,GAP_B,ABC,PER,THEMES,chapterCount,chapterLetters,levelInfo};
if(typeof document!=='undefined') startGame();

function startGame(){
const el=id=>document.getElementById(id);
const canvas=el('world'), g=canvas.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const keys=new Set(), touch={left:new Set(),right:new Set()};
let W=0,H=0,DPR=1,S=60,GY=300,A=.34,cameraX=1.6,s=newRun(),last=0,nudge={dir:0,until:0},t=0,audio=null,muted=false,timer=0,popTimer=0,mode='',
    shownDone=false,lastNear=false,lastFixed=false,seen=0,lang='ro',hintEnd=0,hookTime=0,fixTime=-9,lastInput=0,particles=[],world=null,smokeAt=0;
const clip=(v,a,b)=>Math.min(b,Math.max(a,v));
const fade=(a,b,k)=>a+(b-a)*k;
const ground=x=>s.level==='bridge'?s.info.at.reduce((a,at,i)=>{const r=OBST[i%4]==='ramp';return a+Math.max(0,1-Math.abs(at-x)/(r?1.28:.75))*(r?.36:.16);},0):0;
const facing=()=>(s.level==='tunnel'&&s.hooked)?-1:1;

/* ---------- pânză offscreen: întuneric și hârtie ---------- */
const dark=document.createElement('canvas'), dg=dark.getContext('2d');
let paper=null;
function makePaper(){
 const c=document.createElement('canvas');c.width=c.height=256;const p=c.getContext('2d');
 if(!p||!p.getImageData)return null;
 p.fillStyle='#fff';p.fillRect(0,0,256,256);
 const r=rng(99);
 for(let i=0;i<46;i++){const x=r()*256,y=r()*256,rad=18+r()*60,a=.035+r()*.05;
  for(const ox of [-256,0,256])for(const oy of [-256,0,256]){const gr=p.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,rad);gr.addColorStop(0,'rgba(150,110,60,'+a+')');gr.addColorStop(1,'rgba(150,110,60,0)');p.fillStyle=gr;p.fillRect(x+ox-rad,y+oy-rad,rad*2,rad*2);}}
 const img=p.getImageData(0,0,256,256),d=img.data;
 for(let i=0;i<d.length;i+=4){const n=(r()-.5)*26;d[i]=clip(d[i]+n,0,255);d[i+1]=clip(d[i+1]+n,0,255);d[i+2]=clip(d[i+2]+n*.9,0,255);}
 p.putImageData(img,0,0);
 p.strokeStyle='rgba(140,100,60,.10)';p.lineWidth=.7;
 for(let i=0;i<70;i++){const x=r()*256,y=r()*256,a=r()*6.3,l=4+r()*14;p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+Math.cos(a+.6)*l*.5,y+Math.sin(a+.6)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);p.stroke();}
 return g.createPattern(c,'repeat');
}

function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight;DPR=Math.min(1.5,devicePixelRatio||1);
 canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
 const portrait=H>W*1.05;
 S=portrait?Math.min(W/6.2,H/8):Math.min(H/6.1,W/7.4);
 GY=portrait?H*.6:H*.74;
 dark.width=Math.max(1,Math.round(W/2));dark.height=Math.max(1,Math.round(H/2));
}
new ResizeObserver(resize).observe(canvas);resize();

/* ---------- generator de forme „acuarelă” ---------- */
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let q=Math.imul(seed^seed>>>15,1|seed);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296;};}
let R=rng(1);const rr=(a,b)=>a+(b-a)*R();const pick=a=>a[Math.floor(R()*a.length)];
function wobble(pts,amt,closed){
 const out=[],n=pts.length;
 for(let i=0;i<(closed?n:n-1);i++){
  const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%n];const L=Math.hypot(x2-x1,y2-y1);
  if(L<1e-6)continue;const m=Math.max(1,Math.ceil(L/.32));
  for(let j=0;j<m;j++){const f=j/m,d=(j===0?.3:1)*(R()-.5)*2*amt;out.push([x1+(x2-x1)*f-(y2-y1)/L*d,y1+(y2-y1)*f+(x2-x1)/L*d]);}
 }
 if(!closed)out.push(pts[n-1]);return out;
}
function toPath(pts,smooth,closed=true){
 const p=new Path2D(),n=pts.length;if(!n)return p;
 if(!smooth||n<3){p.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<n;i++)p.lineTo(pts[i][0],pts[i][1]);if(closed)p.closePath();return p;}
 const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 if(!closed){p.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<n-1;i++){const m=mid(pts[i],pts[i+1]);p.quadraticCurveTo(pts[i][0],pts[i][1],m[0],m[1]);}p.lineTo(pts[n-1][0],pts[n-1][1]);return p;}
 let m=mid(pts[n-1],pts[0]);p.moveTo(m[0],m[1]);
 for(let i=0;i<n;i++){const nx=mid(pts[i],pts[(i+1)%n]);p.quadraticCurveTo(pts[i][0],pts[i][1],nx[0],nx[1]);}
 p.closePath();return p;
}
function darker(hex,f=.6){if(typeof hex!=='string'||hex[0]!=='#')return null;const v=parseInt(hex.slice(1,7),16);return 'rgb('+[(v>>16)&255,(v>>8)&255,v&255].map(c=>Math.round(c*f)).join(',')+')';}
function layer(p,k,base=0){return{p,k,base,shapes:[]};}
function bounds(pts){let a=Infinity,b=-Infinity;for(const[x]of pts){if(x<a)a=x;if(x>b)b=x;}return[a,b];}
// pată de culoare: umplere + spălare deplasată + margine de pigment
function paint(L,pts,fill,o={}){
 const a=wobble(pts,o.wob??.03,true);
 const dx=o.dx??.035,dy=o.dy??.045;
 const b=a.map(([x,y])=>[x+dx+rr(-.03,.03),y+dy+rr(-.03,.03)]);
 const [minx,maxx]=bounds(a);const sm=o.smooth!==false;
 L.shapes.push({p:toPath(a,sm),q:toPath(b,sm),fill,wash:o.wash===undefined?'rgba(255,250,235,.20)':o.wash,edge:o.edge===undefined?darker(fill):o.edge,ea:o.ea??.5,line:o.line??1.4,alpha:o.alpha??1,minx:minx-.1,maxx:maxx+.1,glow:o.glow});
}
function stroke(L,pts,color,px,o={}){
 const a=o.wob===0?pts:wobble(pts,o.wob??.02,false);const [minx,maxx]=bounds(a);
 const p=toPath(a,o.smooth??true,false);
 L.shapes.push({p:null,q:p,fill:null,wash:null,edge:color,ea:o.alpha??1,line:px,alpha:1,minx:minx-.2,maxx:maxx+.2,unit:o.unit});
}
function custom(L,path,fill,minx,maxx,o={}){L.shapes.push({p:path,q:path,fill,wash:null,edge:o.edge??null,ea:o.ea??.6,line:o.line??1.2,alpha:o.alpha??1,minx,maxx,glow:o.glow});}
const rect=(x1,y1,x2,y2)=>[[x1,y1],[x2,y1],[x2,y2],[x1,y2]];
function blob(cx,cy,rx,ry,n=11,irr=.17){const o=[],ph=R()*6.28;for(let i=0;i<n;i++){const a=ph+i/n*6.283,k=1+(R()-.5)*2*irr;o.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k]);}return o;}
function lg(x0,y0,x1,y1,stops){const gr=g.createLinearGradient(x0,y0,x1,y1);stops.forEach(([o,c])=>gr.addColorStop(o,c));return gr;}
function rg(x,y,r,stops){const gr=g.createRadialGradient(x,y,0,x,y,r);stops.forEach(([o,c])=>gr.addColorStop(o,c));return gr;}
function glow(L,x,y,r,col,alpha=1){custom(L,(()=>{const p=new Path2D();p.arc(x,y,r,0,6.2832);return p;})(),rg(x,y,r,[[0,col],[1,'rgba(0,0,0,0)']]),x-r,x+r,{glow:true,alpha});}
function circlePath(x,y,r){const p=new Path2D();p.arc(x,y,r,0,6.2832);return p;}

/* ---------- elemente desenate (reutilizate) ---------- */
function leaves(L,x,y,n,spread,cols=['#5fa04f','#78b85a','#4c8a46']){for(let i=0;i<n;i++){const lx=x+rr(-spread,spread),ly=y+rr(-spread*.6,spread*.6);paint(L,blob(lx,ly,rr(.12,.2),rr(.08,.13),7,.2),pick(cols),{dx:.02,dy:.02});}}
function vine(L,x,y0,y1){stroke(L,[[x,y0],[x+rr(-.2,.2),(y0+y1)/2],[x+rr(-.15,.15),y1]],'#3f6f3c',2);for(let y=y1;y<y0;y+=rr(.3,.5))paint(L,blob(x+rr(-.18,.18),y,.16,.1,7,.2),pick(['#5fa04f','#78b85a','#4c8a46']),{dx:.02,dy:.02});}
function crystals(L,x,y,sz=1,col='#8fd3f4',glowIt=true,list){
 for(let i=0;i<3;i++){const h=sz*rr(.45,.9)*(i===1?1.3:1),w=sz*.13,ox=(i-1)*sz*.18,lean=(i-1)*.12*sz;
  paint(L,[[x+ox-w,y],[x+ox-w*.7+lean,y+h*.8],[x+ox+lean,y+h],[x+ox+w*.7+lean,y+h*.8],[x+ox+w,y]],col,{wob:.005,smooth:false,wash:'rgba(255,255,255,.45)',edge:'#3f6fa6',ea:.7});}
 if(glowIt){glow(L,x,y+sz*.45,sz*1.1,'rgba(140,210,255,.45)');if(list)list.push([x,y+sz*.4]);}
}
function rock(L,x,y,rx,ry,col,o={}){paint(L,blob(x,y,rx,ry,9,.2),col,{wash:o.wash??'rgba(170,200,240,.22)',dx:.05,dy:.06,...o});}
function tree(L,x){
 const h=rr(1.6,2.6);paint(L,rect(x-.1,-.4,x+.1,h*.6),'#8a5a35',{wob:.02});
 const cols=['#5f9e5b','#73b06a','#4f8b52','#86bf6f'];
 if(R()<.35){for(let i=0;i<3;i++){const w=1-.25*i,yy=h*.45+i*.5;paint(L,[[x-.7*w,yy],[x,yy+.95],[x+.7*w,yy]],'#3f7d57',{wob:.04});}}
 else for(let i=0;i<4;i++)paint(L,blob(x+rr(-.45,.45),h*.7+rr(-.2,.45),rr(.45,.7),rr(.4,.55)),pick(cols),{wash:'rgba(240,255,210,.22)'});
}
function stoneArch(L,cx,w,h,glowIn){
 const r=w/2,thick=.42,top=h-r;
 // golul (interiorul)
 const hole=[];hole.push([cx-r,-.2]);for(let i=0;i<=16;i++){const a=Math.PI-i/16*Math.PI;hole.push([cx+Math.cos(a)*r,top+Math.sin(a)*r]);}hole.push([cx+r,-.2]);
 paint(L,hole,glowIn?lg(0,0,0,h,[[0,'#ffcf6e'],[.6,'#e88d3a'],[1,'#7a3f22']]):lg(0,0,0,h,[[0,'#121b36'],[1,'#1d2b50']]),{wob:.01,edge:null,wash:null,alpha:glowIn?1:.55});
 if(glowIn){glow(L,cx,h*.35,w*.9,'rgba(255,200,110,.55)');}
 // pietrele
 const cols=['#cbb898','#b9a483','#d8c7a6','#a8936f'];
 for(const sgn of [-1,1])for(let y=0;y<top;y+=.48){const x1=cx+sgn*r,x2=cx+sgn*(r+thick);paint(L,rect(Math.min(x1,x2),y,Math.max(x1,x2),Math.min(top,y+.46)),pick(cols),{wob:.02,edge:'#6f5a3e',ea:.6});}
 const n=11;for(let i=0;i<n;i++){const a1=Math.PI-i/n*Math.PI,a2=Math.PI-(i+1)/n*Math.PI+.02;
  paint(L,[[cx+Math.cos(a1)*r,top+Math.sin(a1)*r],[cx+Math.cos(a1)*(r+thick),top+Math.sin(a1)*(r+thick)],[cx+Math.cos(a2)*(r+thick),top+Math.sin(a2)*(r+thick)],[cx+Math.cos(a2)*r,top+Math.sin(a2)*r]],pick(cols),{wob:.015,smooth:false,edge:'#6f5a3e',ea:.6});}
 // steagul în carouri
 const y=top+r*.55,x0=cx-r*.8,x1=cx+r*.8,cells=8;
 stroke(L,[[x0,y+.15],[cx,y],[x1,y+.15]],'#6f4a2a',2.2);
 for(let i=0;i<cells;i++){const a=x0+(x1-x0)*i/cells,b=x0+(x1-x0)*(i+1)/cells,sag=k=>.15-.15*(1-Math.pow((2*k-1),2));
  for(let j=0;j<2;j++){const ya=y+sag(i/cells)+.15-j*.32,yb=y+sag((i+1)/cells)+.15-j*.32;
   paint(L,[[a,ya-.01],[b,yb-.01],[b,yb-.33],[a,ya-.33]],(i+j)%2?'#2b3a63':'#f7f1e3',{wob:.005,smooth:false,edge:null,wash:null});}}
}

/* ---------- scena 1: garajul și tunelul ---------- */
function buildTunnel(){
 R=rng(7);const glows=[];
 const far=layer(.3,.75), mid=layer(.6,.9), main=layer(1,1), fore=layer(1.3,1.15);
 // depărtare: peștera
 paint(far,rect(-24,-2,40,11),'#22345c',{wash:null,edge:null});
 for(let x=-24;x<40;x+=rr(1.2,2.2))rock(far,x,rr(-.4,1),rr(1,2),rr(1.4,3.4),pick(['#2c4373','#30497c','#283e6b']),{wash:'rgba(120,160,220,.16)'});
 for(let x=-24;x<40;x+=rr(.8,1.7))paint(far,[[x-.45,11],[x+.45,11],[x+rr(-.1,.1),rr(5.6,7.6)]],'#1c2b50',{edge:null,wash:'rgba(90,130,200,.15)'});
 for(let x=-20;x<40;x+=rr(3,6))crystals(far,x,rr(.2,1.2),.7,'#5d8fc8',false);
 // mijloc: peretele garajului
 const wallEnd=4.25;
 paint(mid,rect(-18,-1,wallEnd,13),lg(0,0,0,9,[[0,'#dcbb8b'],[.5,'#ecd5a8'],[1,'#f4e4c3']]),{wob:.02,edge:null,wash:'rgba(255,245,220,.25)'});
 for(let x=-17.6;x<wallEnd;x+=.85)stroke(mid,[[x,-1],[x+rr(-.04,.04),13]],'rgba(150,104,58,.32)',1.4);
 paint(mid,rect(-18,-1,wallEnd,1.05),'#c99a68',{wob:.02});
 stroke(mid,[[-18,1.08],[wallEnd,1.08]],'#8d5f37',3);
 for(const x of [-10,-3.6,3.75])paint(mid,rect(x-.18,-1,x+.18,13),'#9b6a3f',{wob:.015});
 paint(mid,rect(-18,6.15,wallEnd,6.55),'#8d5f37',{wob:.015});
 for(const x of [-10,-3.6])for(const sg of [-1,1])stroke(mid,[[x+sg*.15,5.2],[x+sg*1.2,6.2]],'#8d5f37',5);
 // fereastra
 const wx=-1.5;const win=[[wx-1.1,1.8],[wx+1.1,1.8]];for(let i=0;i<=12;i++){const a=i/12*Math.PI;win.push([wx+Math.cos(a)*1.1,3.7+Math.sin(a)*1.1]);}
 paint(mid,win,'#8a5a33',{wob:.02});
 const gl=[[wx-.92,1.98],[wx+.92,1.98]];for(let i=0;i<=12;i++){const a=i/12*Math.PI;gl.push([wx+Math.cos(a)*.92,3.7+Math.sin(a)*.92]);}
 paint(mid,gl,lg(0,2,0,4.6,[[0,'#d7efc6'],[1,'#a9dcee']]),{wob:.01,edge:null});
 R=rng(17);for(let i=0;i<9;i++)paint(mid,blob(wx+rr(-.75,.75),rr(2.1,3.2),rr(.18,.34),rr(.14,.26)),pick(['#7fbf62','#9ccf73','#5ea152']),{wash:null,edge:null,alpha:.85});
 paint(mid,rect(wx-.06,1.95,wx+.06,4.6),'#7a4e2b',{wob:0,smooth:false,edge:null,wash:null});
 paint(mid,rect(wx-.92,3.15,wx+.92,3.27),'#7a4e2b',{wob:0,smooth:false,edge:null,wash:null});
 paint(mid,rect(wx-1.3,1.65,wx+1.3,1.85),'#a8743f',{wob:.01});
 // rafturi
 for(const x of [-8.4,-4.9])paint(mid,rect(x-.12,-1,x+.12,4.7),'#9b6a3f',{wob:.01});
 for(const y of [1.45,3.05])paint(mid,rect(-8.7,y,-4.6,y+.15),'#ad7942',{wob:.01});
 paint(mid,rect(-8.1,3.2,-7.5,3.95),'#8fb4d9',{wob:.015});paint(mid,blob(-7.8,3.95,.3,.07,9,.05),'#cfe0ee',{wash:null});
 paint(mid,rect(-7.3,3.2,-6.7,3.85),'#f2c14e',{wob:.015});paint(mid,blob(-7,3.85,.3,.07,9,.05),'#fbe3a1',{wash:null});
 paint(mid,rect(-6.3,3.2,-5.8,3.6),'#d16b4c',{wob:.015});leaves(mid,-6.05,3.85,7,.35);
 paint(mid,rect(-8.2,1.6,-6.7,2.25),'#d9453b',{wob:.015});stroke(mid,[[-7.75,2.25],[-7.65,2.45],[-7.25,2.45],[-7.15,2.25]],'#7f2420',3,{smooth:false});
 paint(mid,[[-6.3,1.6],[-5.3,1.6],[-5.2,2.3],[-6.4,2.3]],'#8f9db0',{wob:.015});
 for(const x of [-6.05,-5.75,-5.5])stroke(mid,[[x,2.2],[x+rr(-.1,.1),2.85]],'#6d7a8c',4);
 // panoul cu scule
 paint(mid,rect(.25,2,3.1,4.4),'#d3a66f',{wob:.015});
 const holes=new Path2D();for(let x=.45;x<3;x+=.26)for(let y=2.2;y<4.3;y+=.26){holes.moveTo(x+.03,y);holes.arc(x,y,.03,0,6.28);}custom(mid,holes,'rgba(110,70,35,.5)',.2,3.2);
 for(const [x,h] of [[.7,1.1],[1.05,.9],[1.35,.75]]){stroke(mid,[[x,3.9],[x,3.9-h]],'#9aa7b6',5,{wob:0});paint(mid,blob(x,3.95,.12,.1,8,.05),'#9aa7b6',{wash:null});}
 paint(mid,rect(1.95,2.6,2.08,3.7),'#d9453b',{wob:.01});paint(mid,rect(1.7,3.65,2.35,3.95),'#7f8b9a',{wob:.01});
 paint(mid,rect(2.6,2.55,2.72,3.2),'#f2c14e',{wob:.01});stroke(mid,[[2.66,3.2],[2.66,3.95]],'#9aa7b6',3,{wob:0});
 // roată dințată
 const gear=[];for(let i=0;i<24;i++){const a=i/24*6.283,r=i%2?.36:.46;gear.push([3.1+Math.cos(a)*r,5.15+Math.sin(a)*r]);}
 paint(mid,gear,'#e9a23b',{wob:.005,smooth:false});paint(mid,blob(3.1,5.15,.13,.13,9,.05),'#c97f22',{wash:null});
 // lampa
 stroke(mid,[[2.1,13],[2.1,6.95]],'#3d4a63',2,{wob:0});
 paint(mid,[[1.75,6.35],[2.45,6.35],[2.25,6.95],[1.95,6.95]],'#3d4a63',{wob:.01,smooth:false});
 glow(mid,2.1,6.1,1.9,'rgba(255,214,120,.55)');paint(mid,blob(2.1,6.3,.13,.1,8,.05),'#fff1a8',{wash:null,edge:null});
 // ghirlanda
 const bx0=-14,bx1=1.2;stroke(mid,[[bx0,5.75],[(bx0+bx1)/2,5.35],[bx1,5.75]],'#6f4a2a',1.6);
 for(let x=bx0+.3,i=0;x<bx1-.3;x+=.75,i++){const f=(x-bx0)/(bx1-bx0),y=5.75-.4*(1-Math.pow(2*f-1,2));paint(mid,[[x-.25,y],[x+.25,y],[x,y-.5]],['#f08a2c','#4a8fc4','#f2c14e','#2aa69c'][i%4],{wob:.01,smooth:false});}
 // iederă
 R=rng(23);for(let x=-15;x<-11;x+=.7)vine(mid,x,6.2,rr(3.4,5));
 // mijloc: peretele peșterii
 R=rng(31);
 paint(mid,[[wallEnd-.2,-1],[34,-1],[34,13],[wallEnd+.3,13],[wallEnd-.1,9],[wallEnd+.2,5],[wallEnd-.2,2]],'#2f4a7c',{edge:null,wash:null});
 for(let x=wallEnd;x<34;x+=rr(.9,1.6))rock(mid,x,rr(.3,6),rr(.8,1.6),rr(.7,1.4),pick(['#3b5c93','#34548a','#41659d','#2c4677']));
 for(let x=wallEnd;x<34;x+=rr(.8,1.4))rock(mid,x,rr(8.2,10.5),rr(.9,1.6),rr(.8,1.3),'#22365f',{wash:'rgba(120,150,210,.14)'});
 for(let x=wallEnd+1.5;x<34;x+=rr(4.5,6)){paint(mid,rect(x,-1,x+.26,4.4),'#7b5634',{wob:.02});paint(mid,rect(x+2.3,-1,x+2.56,4.4),'#7b5634',{wob:.02});paint(mid,rect(x-.2,4.2,x+2.76,4.6),'#8a6240',{wob:.02});}
 for(let x=wallEnd+.6;x<34;x+=rr(1.6,3))vine(mid,x,9.2,rr(5.6,7.6));
 for(let x=wallEnd+1;x<34;x+=rr(2.2,3.6))crystals(mid,x,rr(-.2,.3),rr(.6,.95),pick(['#8fd3f4','#a7c5ff','#c3a7f2']),true);
 // drumul: podeaua garajului
 R=rng(41);
 paint(main,rect(-14,0,DOOR+.4,-.5),'#d8b48a',{wob:.015,wash:'rgba(255,240,210,.3)'});
 paint(main,rect(-14,-.5,DOOR+.4,-14),lg(0,-.5,0,-5,[[0,'#b88a5c'],[1,'#8f6640']]),{wob:.02,edge:null});
 for(let x=-13.6;x<DOOR;x+=.9)stroke(main,[[x,-.02],[x-.12,-.48]],'rgba(130,90,50,.35)',1.2,{wob:0});
 for(let y=-.9;y>-8;y-=.55)stroke(main,[[-14,y],[DOOR+.4,y+rr(-.04,.04)]],'rgba(110,75,42,.25)',1.2);
 paint(main,[[.1,-.07],[2.9,-.07],[3.15,-.42],[-.15,-.42]],'#5f86c4',{wob:.015,smooth:false,wash:'rgba(210,230,255,.3)'});
 stroke(main,[[.05,-.13],[2.95,-.13]],'#e9eef7',1.6,{wob:.005});stroke(main,[[-.08,-.36],[3.08,-.36]],'#e9eef7',1.6,{wob:.005});
 // lăzi și roata mare pe suport
 for(const [x,w,h] of [[-2.2,1.1,.95],[-3.1,.8,.7]]){paint(main,rect(x-w/2,0,x+w/2,h),'#c48d55',{wob:.015});stroke(main,[[x-w/2+.06,.06],[x+w/2-.06,h-.06]],'#8d5f37',3,{wob:0});stroke(main,[[x-w/2+.06,h-.06],[x+w/2-.06,.06]],'#8d5f37',3,{wob:0});}
 paint(main,[[3.55,0],[3.85,0],[4.6,1.25],[5.35,0],[5.65,0],[4.75,1.55],[4.45,1.55]],'#a8743f',{wob:.01,smooth:false});
 const tire=[];for(let i=0;i<36;i++){const a=i/36*6.283,r=i%2?.86:.94;tire.push([4.6+Math.cos(a)*r,1.12+Math.sin(a)*r]);}
 paint(main,tire,'#2e3448',{wob:.005,smooth:false,edge:'#151a2a',wash:'rgba(120,130,170,.2)'});
 paint(main,blob(4.6,1.12,.5,.5,14,.02),'#f2bf3a',{wash:'rgba(255,250,220,.4)'});
 const rh=new Path2D();for(let i=0;i<6;i++){const a=i/6*6.283;rh.moveTo(4.6+Math.cos(a)*.3+.07,1.12+Math.sin(a)*.3);rh.arc(4.6+Math.cos(a)*.3,1.12+Math.sin(a)*.3,.07,0,6.28);}custom(main,rh,'#b9841f',4,5.2);
 paint(main,blob(4.6,1.12,.13,.13,9,.05),'#8f6518',{wash:null});
 // drumul: peștera
 R=rng(53);
 paint(main,rect(DOOR-.2,0,40,-.5),'#8496b6',{wob:.02,wash:'rgba(200,215,240,.25)'});
 paint(main,rect(DOOR-.2,-.5,40,-14),'#2f4677',{edge:null,wash:null});
 for(let x=DOOR;x<40;x+=rr(.6,1.1))rock(main,x,rr(-1.1,-4.5),rr(.5,1),rr(.35,.7),pick(['#3e5890','#36507f','#455f97']));
 for(let x=DOOR+.5;x<40;x+=rr(.35,.8)){paint(main,blob(x,rr(-.12,-.4),.06,.035,6,.2),'#6b7fa5',{wash:null,edge:null});}
 for(let x=DOOR+3;x<40;x+=rr(1.4,2.8)){if(Math.abs(x-TRAIN)<1.4)continue;rock(main,x,.15,rr(.3,.55),rr(.18,.38),pick(['#566f9f','#4c6594','#60799f']));}
 for(let x=DOOR+4;x<34;x+=rr(3,5)){if(Math.abs(x-TRAIN)<1.6)continue;crystals(main,x,0,rr(.5,.75),pick(['#8fd3f4','#a7c5ff','#9ff0e0']),true,glows);}
 stoneArch(main,DOOR+1.1,2.9,3.7,false);
 glow(main,DOOR-.45,2.4,.55,'rgba(255,210,120,.7)');paint(main,blob(DOOR-.45,2.4,.1,.13,8,.05),'#ffe08a',{wash:null});
 stoneArch(main,END+2.3,2.9,3.7,true);glows.push([END+2.3,1.4,2.2]);
 // prim-plan
 R=rng(61);
 paint(fore,rect(-10,-1.6,-8.9,-.7),'#5b86b8',{wob:.02});paint(fore,rect(-5.4,-2.1,-4.2,-1.05),'#c48d55',{wob:.02});
 for(let x=-12;x<5.5;x+=rr(1.4,2.4)){const y=rr(-1.3,-1.9);for(let i=0;i<5;i++){const a=rr(.5,2.6);paint(fore,[[x,y],[x+Math.cos(a)*.75,y+Math.sin(a)*.75+.1],[x+Math.cos(a)*.95,y+Math.sin(a)*.9],[x+Math.cos(a)*.5,y+Math.sin(a)*.45]],pick(['#5fa04f','#78b85a','#4c8a46']),{wob:.02});}}
 for(let x=5.5;x<40;x+=rr(1,2)){rock(fore,x,rr(-1.6,-2.4),rr(.6,1.1),rr(.4,.7),pick(['#1f3259','#263b68','#1b2b4f']),{wash:'rgba(120,160,220,.14)'});if(R()<.35)crystals(fore,x+rr(-.3,.3),rr(-1.4,-1.1),rr(.5,.8),pick(['#8fd3f4','#a7c5ff']),true);}
 return{layers:[far,mid,main],fore,glows,bg:'tunnel'};
}


/* ---------- capitolele cu litere: 8 peisaje ---------- */
const SKY={
 meadow:[['#a9d8e8',0],['#e2f0e4',.65],['#f7ebcd',1]], forest:[['#b5dcc4',0],['#e5eed0',.65],['#f2e6c2',1]],
 cave:[['#17244a',0],['#24386a',.7],['#2c4374',1]], beach:[['#86cfea',0],['#d6f0f2',.65],['#fbeed0',1]],
 snow:[['#bcdcf2',0],['#e6f2fa',.65],['#ffffff',1]], farm:[['#a8d6ea',0],['#e8f1dc',.65],['#f8eac6',1]],
 toys:[['#ffd3e6',0],['#fff0d4',.6],['#dff2ff',1]], night:[['#0c1638',0],['#22306a',.7],['#3c477e',1]]
};
const GROUND={
 meadow:{road:'#e0c088',earth:['#b98a5a','#8a6440'],tuft:['#7fb05a','#94c36a','#6aa04f'],water:['#6cc0cf','#3d8ea3']},
 forest:{road:'#cfa877',earth:['#8f6a45','#6b4c30'],tuft:['#4f8f4a','#6aa55a','#3f7a3e'],water:['#5fae9f','#2f7a72']},
 cave:{road:'#8496b6',earth:['#2f4677','#22355c'],tuft:['#6d84b5','#5a73a6','#7d95c2'],water:['#3a6aa6','#22457a']},
 beach:{road:'#f3dca3',earth:['#e8c98a','#cfa866'],tuft:['#9cc46a','#b4d27a','#86b45c'],water:['#5cc3d6','#2f95b3']},
 snow:{road:'#f4f8fc',earth:['#d6e6f2','#a8c3d8'],tuft:['#ffffff','#e8f2fa','#d9e8f4'],water:['#8ccfe8','#5aa2c8']},
 farm:{road:'#d9b07a',earth:['#a8784c','#7f5a38'],tuft:['#86b85a','#9cc96a','#73a64e'],water:['#6ab8c6','#3f8b9c']},
 toys:{road:'#ffe7a8',earth:['#f6b6c8','#e58aa5'],tuft:['#8fd6a8','#ffd166','#9fc5ff'],water:['#8fd3f4','#5aa9dc']},
 night:{road:'#6f7aa0',earth:['#2c3560','#1c2445'],tuft:['#3f5a6a','#4d6b78','#345060'],water:['#33507e','#1d3358']}
};
function clouds(L,col='#fffdf6',edge='rgba(180,200,215,.6)'){for(let x=-30;x<60;x+=rr(4,7)){const y=rr(5,9);for(let i=0;i<4;i++)paint(L,blob(x+rr(-.9,.9),y+rr(-.2,.3),rr(.6,1.1),rr(.35,.55)),col,{edge,wash:'rgba(200,225,240,.5)',dy:-.08,alpha:.9});}}
function mountains(L,cols,cap){for(let x=-30;x<60;x+=rr(2.5,4)){const w=rr(2.5,4),h=rr(2.6,4.6);paint(L,[[x-w,-1],[x,h],[x+w,-1]],pick(cols),{wob:.08,wash:'rgba(255,255,255,.28)'});if(cap)paint(L,[[x-w*.3,h*.7],[x,h],[x+w*.3,h*.7],[x+w*.1,h*.62],[x-w*.1,h*.68]],cap,{wob:.02,smooth:false,edge:null});}}
function pine(L,x,h,col='#3f7d57',snow){paint(L,rect(x-.08,-.3,x+.08,h*.3),'#7a5232',{wob:.01});for(let i=0;i<3;i++){const w=(1-.25*i)*h*.3,yy=h*.25+i*h*.22;paint(L,[[x-w,yy],[x,yy+h*.38],[x+w,yy]],col,{wob:.03});if(snow)paint(L,[[x-w*.45,yy+h*.2],[x,yy+h*.38],[x+w*.45,yy+h*.2]],'#ffffff',{wob:.01,edge:'#a8c3d8'});}}
function palm(L,x){const h=rr(2.4,3.2),b=rr(.3,.6);stroke(L,[[x,-.2],[x+b*.4,h*.5],[x+b,h]],'#9b6a3f',9,{wob:.01});for(let i=0;i<6;i++){const a=.3+i*.48,l=rr(.9,1.3);paint(L,[[x+b,h],[x+b+Math.cos(a)*l*.6,h+Math.sin(a)*l*.45+.15],[x+b+Math.cos(a)*l,h+Math.sin(a)*l*.35-.25],[x+b+Math.cos(a)*l*.5,h+Math.sin(a)*l*.2]],pick(['#4f9a52','#62ad5c']),{wob:.02});}paint(L,blob(x+b,h-.1,.12,.12,7,.1),'#7a5232',{wash:null});}
function house(L,x,w,h,wall,roof,lit,glows){paint(L,rect(x-w/2,-.3,x+w/2,h),wall,{wob:.02});paint(L,[[x-w/2-.15,h],[x,h+w*.45],[x+w/2+.15,h]],roof,{wob:.02,smooth:false});
 for(const dx of [-w/4,w/4])for(const yy of [h*.35]){paint(L,rect(x+dx-.13,yy,x+dx+.13,yy+.32),lit?'#ffd77a':'#c3e6ef',{wob:.005,smooth:false,edge:'#5c4630'});if(lit){glow(L,x+dx,yy+.16,.45,'rgba(255,210,110,.5)');glows&&glows.push([x+dx,yy+.16,.5,true]);}}}
function star5(cx,cy,r){const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;p.push([cx+Math.cos(a)*q,cy+Math.sin(a)*q]);}return p;}
function sunflower(L,x,y,h){stroke(L,[[x,y],[x+rr(-.05,.05),y+h]],'#4f8a3c',3);for(let i=0;i<10;i++){const a=i/10*6.283;paint(L,blob(x+Math.cos(a)*.16,y+h+Math.sin(a)*.16,.1,.07,6,.1),'#f2c230',{wash:null,edge:'#b8860b'});}paint(L,blob(x,y+h,.1,.1,8,.05),'#7a4e2b',{wash:null});}
function obstacle(L,theme,type,at,ground){
 if(type==='ramp'){
  const col={toys:'#7fc8f8',snow:'#cfe6f5',beach:'#ecd08f',cave:'#7b8fbf',night:'#8a6a4c'}[theme]||'#c98a4b';
  paint(L,[[at-1.28,0],[at,.4],[at+1.28,0]],col,{wob:.01,smooth:false});
  if(!['snow','beach','toys','cave'].includes(theme))for(let k=-3;k<=3;k++)stroke(L,[[at+k*.34,0],[at+k*.34,.36*(1-Math.abs(k*.34)/1.28)+.02]],'#8d5f37',1.5,{wob:0});
  if(theme==='toys')for(let k=-3;k<=3;k+=2)paint(L,blob(at+k*.3,.36*(1-Math.abs(k*.3)/1.28)*.5,.06,.06,6,.1),'#ffffff',{wash:null,edge:null});
  return;
 }
 if(type==='log'){
  if(theme==='beach'){for(const dx of [-.32,.32])paint(L,rect(at+dx-.17,0,at+dx+.17,.42),'#f0d08a',{wob:.01});paint(L,rect(at-.5,0,at+.5,.22),'#e8c47a',{wob:.01});for(const dx of [-.4,-.25,.25,.4])paint(L,rect(at+dx-.05,.42,at+dx+.05,.5),'#f0d08a',{wob:0,smooth:false});paint(L,[[at+.32,.5],[at+.32,.75],[at+.55,.68]],'#f08a2c',{wob:0,smooth:false});return;}
  if(theme==='snow'){for(const [dx,r] of [[-.3,.24],[.25,.26],[0,.2]])paint(L,blob(at+dx,r*.55,r*1.3,r,10,.08),'#ffffff',{edge:'#a8c3d8',wash:'rgba(200,225,245,.6)'});return;}
  if(theme==='farm'){paint(L,rect(at-.45,0,at+.45,.42),'#e9c35a',{wob:.03,edge:'#a8812a'});for(let k=-2;k<=2;k++)stroke(L,[[at+k*.16,.03],[at+k*.16+.03,.39]],'#c79c35',1.4,{wob:.01});return;}
  if(theme==='toys'){const cs=['#f26b6b','#5bb6f2','#ffd166','#7ed69c'];[[-.24,0],[.24,0],[0,.32]].forEach(([dx,dy],k)=>{paint(L,rect(at+dx-.16,dy,at+dx+.16,dy+.32),cs[k],{wob:.005,smooth:false,edge:'#1e2a4a',ea:.8});});return;}
  if(theme==='cave'){for(const [dx,rx] of [[-.3,.3],[.25,.34]])rock(L,at+dx,.18,rx,.24,'#56709f');return;}
  for(const [dx,dy,r] of [[-.3,.16,.17],[.3,.16,.17],[0,.42,.16]]){paint(L,blob(at+dx,dy,r,r,12,.04),'#9b6a3f',{wash:'rgba(255,230,190,.25)',edge:'#5c3a1d'});paint(L,blob(at+dx,dy,r*.55,r*.55,10,.05),'#d7a76a',{wash:null,edge:'#9b6a3f'});}
  return;
 }
 // stone
 if(theme==='beach'){paint(L,star5(at-.25,.12,.22),'#f08a5c',{wob:.005,smooth:false});paint(L,blob(at+.25,.14,.25,.16,10,.05),'#f6d8e0',{edge:'#b78390'});return;}
 if(theme==='snow'){for(const [dx,w,h] of [[-.28,.26,.3],[.22,.3,.36]])paint(L,rect(at+dx-w/2,0,at+dx+w/2,h),'#bfe3f7',{wob:.01,smooth:false,wash:'rgba(255,255,255,.55)',edge:'#6fa9cc'});return;}
 if(theme==='farm'){for(const dx of [-.28,.26]){paint(L,blob(at+dx,.2,.26,.2,12,.05),'#f08a2c',{edge:'#a5521a'});stroke(L,[[at+dx,.38],[at+dx+.05,.48]],'#4f7a2c',3,{wob:0});}return;}
 if(theme==='toys'){for(const [dx,c] of [[-.28,'#f26b6b'],[.25,'#5bb6f2']]){paint(L,blob(at+dx,.22,.22,.22,14,.01),c,{edge:'#1e2a4a',ea:.8});stroke(L,[[at+dx-.2,.22],[at+dx+.2,.22]],'#ffffff',3,{wob:0});}return;}
 if(theme==='cave'){crystals(L,at,0,.55,'#a7c5ff',true);return;}
 for(const [dx,rx,ry] of [[-.3,.28,.2],[.22,.32,.26],[.05,.2,.14]])rock(L,at+dx,ry*.7,rx,ry,pick(theme==='night'?['#5d6890','#6a7499']:['#9aa4a8','#aab3b4','#8b9599']),{wash:'rgba(255,255,255,.3)'});
}
function buildLetters(info){
 const th=info.theme;R=rng(101+THEMES.indexOf(th)*17);const glows=[];
 const far=layer(.1,.6), hills=layer(.3,.8), mid=layer(.6,.9), main=layer(1,1), fore=layer(1.3,1.15);
 const G=GROUND[th];
 // --- depărtare și dealuri
 if(th==='cave'||th==='night'){
  if(th==='cave'){paint(far,rect(-30,-2,60,11),'#22345c',{wash:null,edge:null});for(let x=-30;x<60;x+=rr(1.2,2.2))rock(far,x,rr(-.4,1),rr(1,2),rr(1.4,3.4),pick(['#2c4373','#30497c','#283e6b']),{wash:'rgba(120,160,220,.16)'});for(let x=-30;x<60;x+=rr(.8,1.7))paint(far,[[x-.45,11],[x+.45,11],[x+rr(-.1,.1),rr(5.6,7.6)]],'#1c2b50',{edge:null,wash:'rgba(90,130,200,.15)'});}
  else{mountains(far,['#2a3566','#313d70','#25305d']);}
 }else{
  clouds(far,th==='toys'?'#ffffff':'#fffdf6');
  if(th==='snow')mountains(far,['#b9d3e8','#a9c7e0','#c7dcec'],'#ffffff');
  else if(th==='beach'){}
  else if(th==='toys')for(let x=-30;x<60;x+=rr(2,3.5))paint(far,blob(x,rr(.5,2),rr(.9,1.6),rr(.9,1.6),14,.03),pick(['#ffe0ec','#e0f0ff','#fff3c4','#e6ffe8']),{wash:null});
  else mountains(far,th==='forest'?['#9cc3a8','#8db89b','#a7cbb0']:['#a9cfd2','#9bc5ca','#b4d6d3']);
 }
 if(th==='beach'){paint(hills,rect(-40,-1.2,70,1.1),lg(0,-1.2,0,1.1,[[0,'#2f95b3'],[1,'#7fd3e2']]),{wob:.03,edge:null});for(let x=-40;x<70;x+=rr(.8,1.6))stroke(hills,[[x,rr(-.8,.9)],[x+.3,rr(-.8,.9)]],'rgba(255,255,255,.7)',2,{wob:.01});
  for(let x=-30;x<70;x+=rr(9,14)){paint(hills,[[x-.5,1.1],[x+.5,1.1],[x+.35,.9],[x-.35,.9]],'#c4823f',{wob:0,smooth:false});paint(hills,[[x,1.15],[x,2],[x+.45,1.2]],'#ffffff',{wob:0,smooth:false,edge:'#8aa'});}}
 else if(th==='cave'){for(let x=-30;x<70;x+=rr(1,1.8))rock(hills,x,rr(.3,5),rr(.8,1.5),rr(.7,1.3),pick(['#3b5c93','#34548a','#41659d','#2c4677']));}
 else if(th==='night'){for(let x=-30;x<70;x+=rr(1.6,2.6))house(hills,x,rr(.9,1.4),rr(.9,1.6),pick(['#3a4577','#434e82']),pick(['#2a3258','#5a3a4a']),R()<.7,null);}
 else if(th==='farm'){for(let x=-30;x<70;x+=rr(3,5)){const c=pick(['#e6c75a','#9cc96a','#c6d96a']);paint(hills,blob(x,-.4,rr(2.6,4),rr(1.3,2),14,.08),c,{wash:'rgba(255,255,220,.25)'});}}
 else{const hc=th==='snow'?['#eef5fb','#e2edf6','#f6fafd']:th==='toys'?['#bfe8c9','#ffd6a5','#c8e1ff']:th==='forest'?['#6e9f78','#5f9270','#7aa982']:['#8fc08a','#7db37c','#99c98c'];
  for(let x=-30;x<70;x+=rr(2.2,3.6))paint(hills,blob(x,-.4,rr(2.6,4.4),rr(1.3,2.3),14,.1),pick(hc),{wash:'rgba(240,255,215,.25)',edge:th==='snow'?'#bcd2e4':undefined});
  if(th==='forest')for(let x=-30;x<70;x+=rr(.5,1))pine(hills,x,rr(1.4,2.2),pick(['#4f7f5f','#5b8a68']));
  if(th==='snow')for(let x=-30;x<70;x+=rr(1.5,3))pine(hills,x,rr(1,1.6),'#5f8f78',true);}
 // --- mijloc
 for(let x=-20;x<60;){
  if(th==='meadow'){tree(mid,x);x+=rr(1.3,2.6);}
  else if(th==='forest'){if(R()<.6)pine(mid,x,rr(2.4,3.4),pick(['#2f6b4a','#3f7d57']));else tree(mid,x);if(R()<.4){paint(mid,rect(x+.5,-.2,x+.6,.25),'#f3ead8',{wob:.005});paint(mid,blob(x+.55,.28,.2,.12,8,.05),'#d9453b',{wash:null});}x+=rr(.9,1.8);}
  else if(th==='cave'){if(R()<.5)crystals(mid,x,rr(-.2,.3),rr(.6,1),pick(['#8fd3f4','#a7c5ff','#c3a7f2']),true);else{paint(mid,rect(x,-1,x+.26,4.4),'#7b5634',{wob:.02});paint(mid,rect(x+2.3,-1,x+2.56,4.4),'#7b5634',{wob:.02});paint(mid,rect(x-.2,4.2,x+2.76,4.6),'#8a6240',{wob:.02});}x+=rr(2,3.5);}
  else if(th==='beach'){if(R()<.65)palm(mid,x);else{stroke(mid,[[x,-.2],[x+.1,1.6]],'#8a6a4c',3,{wob:0});paint(mid,[[x-.8,1.5],[x+.1,2.1],[x+1,1.5]],pick(['#f26b6b','#ffd166','#5bb6f2']),{wob:.01});}x+=rr(1.6,3);}
  else if(th==='snow'){if(R()<.2){paint(mid,blob(x,.35,.42,.38,12,.04),'#ffffff',{edge:'#a8c3d8'});paint(mid,blob(x,1,.3,.28,12,.04),'#ffffff',{edge:'#a8c3d8'});paint(mid,blob(x,1.45,.2,.2,10,.04),'#ffffff',{edge:'#a8c3d8'});paint(mid,[[x+.18,1.45],[x+.45,1.4],[x+.18,1.38]],'#f08a2c',{wob:0,smooth:false});paint(mid,blob(x-.06,1.52,.03,.03,6,.05),'#1e2a4a',{wash:null});}else pine(mid,x,rr(2.2,3.2),'#3f7d67',true);x+=rr(1.2,2.4);}
  else if(th==='farm'){const r=R();if(r<.18){paint(mid,rect(x-1.1,-.2,x+1.1,1.8),'#c8483c',{wob:.02});paint(mid,[[x-1.3,1.8],[x,2.8],[x+1.3,1.8]],'#7a3a2f',{wob:.02,smooth:false});paint(mid,rect(x-.4,-.2,x+.4,1.1),'#f3ead8',{wob:.01});stroke(mid,[[x-.4,-.2],[x+.4,1.1]],'#c8483c',4,{wob:0});stroke(mid,[[x-.4,1.1],[x+.4,-.2]],'#c8483c',4,{wob:0});x+=rr(3,4);}
   else if(r<.5){for(let k=0;k<5;k++){paint(mid,rect(x+k*.5-.05,-.2,x+k*.5+.05,.7),'#d9b07a',{wob:.01});}stroke(mid,[[x,.5],[x+2,.5]],'#b98a5a',3,{wob:0});stroke(mid,[[x,.25],[x+2,.25]],'#b98a5a',3,{wob:0});x+=rr(2.2,3);}
   else{tree(mid,x);x+=rr(1.5,2.5);}}
  else if(th==='toys'){if(R()<.55){const w=rr(.8,1.3),h=rr(1,2.2);house(mid,x,w,h,pick(['#ff9fb8','#9fd4ff','#ffd27a','#a8e6b8']),pick(['#f26b6b','#5bb6f2','#7e6bd6']),false,null);}else{stroke(mid,[[x,-.2],[x,1.5]],'#ffffff',4,{wob:0});const c=pick(['#f26b6b','#ffd166','#7ed69c','#9f8cf2']);paint(mid,blob(x,1.8,.45,.45,14,.02),c,{edge:'#1e2a4a',ea:.5});stroke(mid,[[x-.3,1.8],[x,2.1],[x+.3,1.8],[x,1.5]],'rgba(255,255,255,.8)',3,{wob:0,smooth:true});}x+=rr(1.3,2.2);}
  else{if(R()<.5)house(mid,x,rr(1,1.5),rr(1.2,1.8),pick(['#4a5590','#525d97']),'#2f375f',R()<.75,null);else{paint(mid,rect(x-.08,-.3,x+.08,1),'#3a2f3a',{wob:.01});paint(mid,blob(x,1.4,.6,.55),'#243358',{wash:'rgba(120,150,210,.15)'});}x+=rr(1.4,2.4);}
 }
 // --- drumul, malurile, apa
 const bank=(a,b)=>{
  paint(main,[[a,0],[b,0],[b,-.45],[a,-.45]],G.road,{wob:.015,wash:'rgba(255,250,235,.35)'});
  paint(main,[[a,-.45],[b,-.45],[b+(b<30?-.25:0),-1.2],[b+(b<30?.05:0),-14],[a+(a>0?-.05:0),-14],[a+(a>0?.25:0),-1.2]],lg(0,-.45,0,-5,[[0,G.earth[0]],[1,G.earth[1]]]),{wob:.03,edge:darker(G.earth[1])});
  for(let x=a+.4;x<b-.3;x+=rr(.5,1.1))paint(main,blob(x,rr(-.9,-3.5),rr(.12,.25),rr(.08,.16)),pick(th==='toys'?['#ffffff','#ffd166','#9fd4ff']:th==='snow'?['#ffffff','#c9dcea']:['#a88a6a','#c3a27c','#94765a']),{wash:null});
  for(let x=a;x<b;x+=rr(.25,.5))paint(main,[[x-.12,0],[x,rr(.18,.34)],[x+.1,0]],pick(G.tuft),{wob:.01,smooth:false,edge:null,wash:null});
  for(let x=a+.4;x<b;x+=rr(1,2))stroke(main,[[x,-.22],[x+.3,-.22]],th==='toys'?'#f26b6b':'rgba(255,250,230,.6)',2,{wob:0});
 };
 if(info.gap){
  bank(-14,GAP_A);bank(GAP_B,info.finish+16);
  paint(main,rect(GAP_A-.3,-1,GAP_B+.3,-14),lg(0,-1,0,-5,[[0,G.water[0]],[1,G.water[1]]]),{wob:.02,edge:darker(G.water[1]),wash:'rgba(230,250,255,.25)'});
  for(const x of [GAP_A+.15,GAP_B-.15])for(const z of [-1.4,-2.2])paint(main,blob(x+(x<12?.3:-.3),z,.25,.2),'#8b9aa0',{});
  for(const x of [GAP_A-.24,GAP_B+.26]){paint(main,rect(x-.15,-1.25,x+.15,.75),'#8c5a2f',{wob:.015});paint(main,rect(x-.2,.7,x+.2,.86),'#f2c14e',{wob:.01});}
 }else bank(-14,info.finish+16);
 if(th==='cave')for(let x=2;x<info.finish+10;x+=rr(1.4,2.8)){if(info.at.some(a=>Math.abs(a-x)<1.6))continue;rock(main,x,.15,rr(.3,.55),rr(.18,.38),pick(['#566f9f','#4c6594','#60799f']));}
 info.at.forEach((at,i)=>{obstacle(main,th,OBST[i%4],at);if(th==='cave'&&OBST[i%4]==='stone')glows.push([at,.4,1]);});
 // poarta de sosire
 const fx=info.finish-1;for(const d of [-1.05,1.05])paint(main,rect(fx+d-.12,0,fx+d+.12,2.4),'#8c5a2f',{wob:.015});
 paint(main,rect(fx-1.25,2.25,fx+1.25,2.45),'#f2c14e',{wob:.01});
 for(let i=0;i<8;i++)for(let j=0;j<2;j++)paint(main,rect(fx-1+i*.25,2.25-j*.25,fx-.75+i*.25,2-j*.25),(i+j)%2?'#2b3a63':'#f7f1e3',{wob:0,smooth:false,edge:null,wash:null});
 for(const d of [-1.05,1.05])paint(main,[[fx+d,2.45],[fx+d,3.1],[fx+d+.55*Math.sign(d),2.85]],d<0?'#2aa69c':'#f08a2c',{wob:.01,smooth:false});
 if(info.dark){glow(main,fx,2.6,1.2,'rgba(255,215,120,.6)');glows.push([fx,2.2,1.6]);}
 // --- prim-plan
 R=rng(131+THEMES.indexOf(th));
 const inGap=x=>info.gap&&x*1.15/1.3>GAP_A-1&&x*1.15/1.3<GAP_B+1;
 for(let x=-14;x<info.finish+14;x+=rr(.9,1.8)){const y=rr(-1.3,-2.2);
  if(inGap(x)){for(let i=0;i<5;i++)stroke(fore,[[x+i*.12,y-.5],[x+i*.12+rr(-.15,.15),y+rr(.5,1)]],'#4f7f4a',3);paint(fore,blob(x+.25,y+.8,.07,.2,6,.1),'#8a5a35',{wash:null});continue;}
  if(th==='cave'||th==='night'){rock(fore,x,y-.3,rr(.6,1.1),rr(.4,.7),pick(th==='cave'?['#1f3259','#263b68']:['#1b2445','#222c52']),{wash:'rgba(120,160,220,.14)'});
   if(th==='cave'&&R()<.35)crystals(fore,x+rr(-.3,.3),y+.1,rr(.5,.8),pick(['#8fd3f4','#a7c5ff']),true);
   if(th==='night'&&R()<.45){const fy=y+rr(.6,1.4);glow(fore,x,fy,.25,'rgba(230,255,140,.8)');}continue;}
  if(th==='beach'){if(R()<.5)paint(fore,star5(x,y+.2,rr(.18,.26)),pick(['#f08a5c','#f2c14e']),{wob:.005,smooth:false});else paint(fore,blob(x,y+.15,.22,.14,10,.05),'#f6d8e0',{edge:'#b78390'});continue;}
  if(th==='snow'){paint(fore,blob(x,y,rr(.6,1),rr(.3,.5),12,.06),'#ffffff',{edge:'#b8cfe2',wash:'rgba(210,230,250,.5)'});continue;}
  if(th==='farm'&&R()<.45){sunflower(fore,x,y-.3,rr(.9,1.5));continue;}
  if(th==='toys'){paint(fore,rect(x-.25,y-.25,x+.25,y+.25),pick(['#f26b6b','#5bb6f2','#ffd166','#7ed69c']),{wob:.005,smooth:false,edge:'#1e2a4a',ea:.7});continue;}
  for(let i=0;i<4;i++){const a=rr(1,2.1);paint(fore,[[x,y],[x+Math.cos(a)*.7,y+Math.sin(a)*.7],[x+Math.cos(a)*.7+.12,y+Math.sin(a)*.6]],pick(th==='forest'?['#3f7a3e','#4f8f4a','#5f9e4f']:['#5f9e4f','#78b85a','#4c8a46']),{wob:.01});}
  if(R()<.5)paint(fore,blob(x+.2,y+.6,.13,.13,8,.1),pick(th==='forest'?['#d9453b','#f3ead8']:['#f2c14e','#f08a8a','#ffffff','#c7a7f2']),{wash:null});
  if(R()<.3)rock(fore,x+.6,y-.2,rr(.4,.7),rr(.3,.45),pick(['#9aa4a8','#8b9599']),{wash:'rgba(255,255,255,.25)'});
 }
 return{layers:[far,hills,mid,main],fore,glows,bg:th};
}
const scenes={};
function sceneFor(level,info){const key=level==='bridge'?info.theme+':'+info.at.length:'tunnel';return scenes[key]||(scenes[key]=level==='bridge'?buildLetters(info):buildTunnel());}

/* ---------- desen ---------- */
function layerT(p,k,base=0){g.setTransform(DPR*S*k,0,0,-DPR*S*k,DPR*(W*A-cameraX*p*S),DPR*(GY-base*S));}
function worldT(){layerT(1,1);}
function screenT(){g.setTransform(DPR,0,0,DPR,0,0);}
const sx=x=>W*A+(x-cameraX)*S, sy=y=>GY-y*S;
function drawLayer(L){
 const k=L.k,p=L.p,lx0=(cameraX*p*S-W*A)/(S*k)-.3,lx1=(cameraX*p*S+W*(1-A))/(S*k)+.3,u=1/(S*k);
 layerT(p,k,L.base);g.lineCap='round';g.lineJoin='round';
 for(const sh of L.shapes){
  if(sh.maxx<lx0||sh.minx>lx1)continue;
  if(sh.glow)g.globalCompositeOperation='lighter';
  if(sh.fill){g.globalAlpha=sh.alpha;g.fillStyle=sh.fill;g.fill(sh.p);}
  if(sh.wash){g.globalAlpha=sh.alpha*.6;g.fillStyle=sh.wash;g.fill(sh.q);}
  if(sh.edge){g.globalAlpha=sh.alpha*sh.ea;g.strokeStyle=sh.edge;g.lineWidth=sh.line*u;g.stroke(sh.q);}
  g.globalAlpha=1;if(sh.glow)g.globalCompositeOperation='source-over';
 }
 screenT();
}
function background(){
 const sky=SKY[world.bg];
 if(sky){
  g.fillStyle=lg(0,0,0,GY,sky.map(([c,o])=>[o,c]));g.fillRect(0,0,W,H);
  if(world.bg==='night'){g.fillStyle='#fff8d8';for(let i=0;i<70;i++){const x=(i*137.5%1)*0+((i*97.13)%W),y=(i*53.7)%(GY*.75);g.globalAlpha=.4+.4*Math.sin(t*2+i);g.beginPath();g.arc(x,y,1+(i%3)*.5,0,6.283);g.fill();}g.globalAlpha=1;
   g.fillStyle=rg(W*.8,H*.17,S*1.4,[[0,'rgba(255,245,200,.5)'],[1,'rgba(255,245,200,0)']]);g.fillRect(0,0,W,H);g.fillStyle='#fff4c8';g.beginPath();g.arc(W*.8,H*.17,S*.45,0,6.283);g.fill();g.fillStyle=sky[0][0];g.beginPath();g.arc(W*.8+S*.2,H*.17-S*.08,S*.4,0,6.283);g.fill();}
  else if(world.bg!=='cave'){const sun=rg(W*.8,H*.16,Math.max(W,H)*.25,[[0,'rgba(255,236,170,.85)'],[.25,'rgba(255,236,170,.35)'],[1,'rgba(255,236,170,0)']]);g.fillStyle=sun;g.fillRect(0,0,W,H);}
  return;
 }
 g.fillStyle=lg(0,0,0,H,[[0,'#e8d1a3'],[1,'#d1ad7e']]);g.fillRect(0,0,W,H);
}
// pensulă: contur închis, ca în schiță
const INK='#1e2a4a';
function inkFill(path,fill,lw=2.2){g.fillStyle=fill;g.fill(path);g.lineWidth=lw/S;g.strokeStyle=INK;g.stroke(path);}
function polyP(pts,smooth=false){return toPath(pts,smooth);}
function wheel(cx,cy,r,ang,back){
 g.save();g.translate(cx,cy);g.rotate(ang);
 const pts=[];for(let i=0;i<32;i++){const a=i/32*6.2832,q=i%4<2?r:r*.9;pts.push([Math.cos(a)*q,Math.sin(a)*q]);}
 inkFill(polyP(pts),back?'#1b2034':'#2b3149',back?1.4:2.2);
 if(!back){
  g.fillStyle='#3b4261';g.fill(circlePath(0,0,r*.74));
  g.strokeStyle='#22283d';g.lineWidth=2/S;for(let i=0;i<8;i++){const a=i/8*6.2832;g.beginPath();g.moveTo(Math.cos(a)*r*.56,Math.sin(a)*r*.56);g.lineTo(Math.cos(a)*r*.72,Math.sin(a)*r*.72);g.stroke();}
  inkFill(circlePath(0,0,r*.5),'#aeb8c4',1.6);
  g.fillStyle='#7c8797';g.fill(circlePath(0,0,r*.36));
  g.fillStyle='#e6ebf1';for(let i=0;i<5;i++){const a=i/5*6.2832;g.fill(circlePath(Math.cos(a)*r*.25,Math.sin(a)*r*.25,r*.055));}
  g.fillStyle='#4a5368';g.fill(circlePath(0,0,r*.12));
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3/S;g.beginPath();g.arc(0,0,r*.84,2.2,2.9);g.stroke();
 }
 g.restore();
}
function drawTruck(){
 const x=s.x,f=facing(),lift=s.level==='bridge'?s.lift:0,base=ground(x)+lift;
 const bob=reduce?0:Math.min(.035,Math.abs(s.v)*.012)*Math.sin(s.roll*3)+(s.live?0:Math.sin(t*2.2)*.008);
 const ang=-f*s.roll*1.28;
 worldT();
 // umbră
 g.fillStyle='rgba(30,30,50,'+(.28-lift*.15)+')';g.beginPath();g.ellipse(x,ground(x)+.01,1.3-lift*.35,.08,0,0,6.283);g.fill();
 g.translate(x,0);g.scale(f,1);
 const wy=ax=>ground(x+ax*f)+lift+.44;
 for(const ax of [-.68,.68])wheel(ax+.12,wy(ax)+.05,.42,ang,true);
 g.translate(0,base+bob);
 // arcuri
 g.strokeStyle='#f2b33a';g.lineWidth=5/S;g.lineJoin='round';
 for(const ax of [-.68,.68]){g.beginPath();g.moveTo(ax,.5);for(let i=1;i<=6;i++)g.lineTo(ax+(i%2?.09:-.09),.5+i*.045);g.stroke();}
 inkFill(polyP([[-1.06,.66],[1.06,.66],[1.06,.76],[-1.06,.76]]),'#2f3650',1.6);
 // caroseria
 const body=toPath(wobbleFixed([[-1.18,.74],[1.14,.74],[1.2,.9],[1.17,1.12],[.32,1.2],[.18,1.25],[-.02,1.68],[-.8,1.7],[-.86,1.24],[-1.2,1.22]]),false);
 inkFill(body,lg(0,.74,0,1.7,[[0,'#168680'],[.35,'#22a79d'],[1,'#3cc1b4']]),2.4);
 g.save();g.clip(body);g.fillStyle='rgba(255,255,240,.18)';g.fill(polyP([[-1.2,1.1],[1.2,1.15],[1.2,1.3],[-1.2,1.3]]));
 g.fillStyle='#f3b733';g.fill(polyP([[-1.25,.86],[.2,.9],[1.25,1.0],[1.25,1.08],[.2,1.0],[-1.25,.97]],true));
 g.restore();
 // aripile peste roți
 g.strokeStyle='#15716c';g.lineWidth=.1;g.lineCap='round';
 for(const ax of [-.68,.68]){g.beginPath();g.arc(ax,.5,.55,.25,2.9);g.stroke();}
 g.strokeStyle=INK;g.lineWidth=2/S;for(const ax of [-.68,.68]){g.beginPath();g.arc(ax,.5,.6,.3,2.85);g.stroke();}
 // geamuri
 inkFill(polyP([[.04,1.28],[-.12,1.6],[-.4,1.6],[-.4,1.28]]),'#c3e6ef',1.8);
 inkFill(polyP([[-.47,1.28],[-.47,1.6],[-.72,1.6],[-.76,1.28]]),'#c3e6ef',1.8);
 g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=3/S;g.beginPath();g.moveTo(-.1,1.33);g.lineTo(-.2,1.53);g.stroke();
 g.strokeStyle=INK;g.lineWidth=1.6/S;g.beginPath();g.moveTo(-.43,1.25);g.lineTo(-.43,.8);g.stroke();
 g.fillStyle=INK;g.fillRect(-.36,1.13,.12,.035);
 inkFill(polyP([[.02,1.4],[.12,1.4],[.12,1.5],[.02,1.5]]),'#2a7f79',1.4);
 // bara de protecție și faruri
 inkFill(polyP([[1.06,.72],[1.27,.72],[1.27,.88],[1.06,.88]]),'#aab3be',1.8);
 inkFill(polyP([[-1.24,.74],[-1.1,.74],[-1.1,.86],[-1.24,.86]]),'#aab3be',1.6);
 inkFill(circlePath(1.13,1.01,.075),s.light?'#fff6c0':'#d9c58e',1.8);
 if(s.light){g.globalCompositeOperation='lighter';g.fillStyle=rg(1.15,1.01,.45,[[0,'rgba(255,240,170,.9)'],[1,'rgba(255,220,120,0)']]);g.fill(circlePath(1.15,1.01,.45));g.globalCompositeOperation='source-over';}
 inkFill(polyP([[-1.22,.96],[-1.15,.96],[-1.15,1.08],[-1.22,1.08]]),'#e5533d',1.4);
 // bara de rulare și lămpile de pe acoperiș
 g.strokeStyle=INK;g.lineWidth=.085;g.beginPath();g.moveTo(-1.12,1.22);g.lineTo(-1.02,1.62);g.quadraticCurveTo(-.95,1.82,-.75,1.8);g.lineTo(-.15,1.8);g.stroke();
 g.strokeStyle='#36406a';g.lineWidth=.05;g.stroke();
 for(const lx of [-.62,-.36]){inkFill(circlePath(lx,1.87,.095),s.light?'#fff2a0':'#f3c94c',1.8);g.fillStyle='rgba(255,255,255,.7)';g.fill(circlePath(lx-.03,1.9,.03));}
 if(s.light){g.globalCompositeOperation='lighter';g.fillStyle=rg(-.49,1.87,.5,[[0,'rgba(255,235,150,.6)'],[1,'rgba(255,220,120,0)']]);g.fill(circlePath(-.49,1.87,.5));g.globalCompositeOperation='source-over';}
 g.translate(0,-(base+bob));
 for(const ax of [-.68,.68])wheel(ax,wy(ax),.44,ang,false);
 screenT();
}
function wobbleFixed(pts){return pts;}
function drawTrain(x,f){
 const y=ground(x),ang=f*(s.hooked?s.roll*2.2:0);
 worldT();g.translate(x,y);g.scale(-f,1);
 g.fillStyle='rgba(30,30,50,.22)';g.beginPath();g.ellipse(0,.01,1.1,.06,0,0,6.283);g.fill();
 inkFill(polyP([[-1.06,.28],[1.06,.28],[1.06,.4],[-1.06,.4]]),'#f2b542',1.8);
 inkFill(polyP([[-1.06,.2],[-1.22,.2],[-1.06,.46]]),'#f2b542',1.6);
 const boiler=toPath([[-1.0,.4],[.18,.4],[.18,.95],[-1.0,.95]],false);inkFill(boiler,lg(0,.4,0,.95,[[0,'#c94a2f'],[1,'#ef7a52']]),2);
 for(const bx of [-.72,-.32])inkFill(polyP([[bx-.04,.4],[bx+.04,.4],[bx+.04,.95],[bx-.04,.95]]),'#f2b542',1.2);
 inkFill(polyP([[-.82,.95],[-.6,.95],[-.58,1.2],[-.86,1.2],[-.9,1.3],[-.52,1.3],[-.56,1.2]]),'#ef7a52',1.8);
 g.save();g.fillStyle='#f2b542';g.beginPath();g.arc(-.15,.95,.14,0,Math.PI);g.fill();g.lineWidth=1.6/S;g.strokeStyle=INK;g.stroke();g.restore();
 inkFill(polyP([[.15,.4],[1.0,.4],[1.0,1.24],[.15,1.24]]),lg(0,.4,0,1.24,[[0,'#3f84c0'],[1,'#6fb2e6']]),2);
 inkFill(polyP([[.08,1.24],[1.08,1.24],[1.08,1.36],[.08,1.36]]),'#f2b542',1.8);
 inkFill(polyP([[.35,.82],[.8,.82],[.8,1.1],[.35,1.1]]),'#c3e6ef',1.6);
 // fața veselă
 g.fillStyle='#fff';g.fill(circlePath(-.88,.76,.07));g.fillStyle=INK;g.fill(circlePath(-.9,.76,.035));
 g.strokeStyle=INK;g.lineWidth=2/S;g.beginPath();g.arc(-.86,.6,.07,Math.PI*1.1,Math.PI*1.9);g.stroke();
 for(const wx of [-.72,-.25,.35,.8]){g.save();g.translate(wx,.2);g.rotate(ang);inkFill(circlePath(0,0,.2),'#2c3350',1.8);g.fillStyle='#f2b542';g.fill(circlePath(0,0,.09));g.strokeStyle='#f2b542';g.lineWidth=2/S;for(let i=0;i<4;i++){const a=i/4*Math.PI;g.beginPath();g.moveTo(Math.cos(a)*.17,Math.sin(a)*.17);g.lineTo(-Math.cos(a)*.17,-Math.sin(a)*.17);g.stroke();}g.restore();}
 screenT();
}
function rope(x1,y1,x2,y2){
 worldT();g.lineCap='round';
 const mx=(x1+x2)/2,my=Math.min(y1,y2)-.12;
 g.beginPath();g.moveTo(x1,y1);g.quadraticCurveTo(mx,my,x2,y2);g.strokeStyle=INK;g.lineWidth=5/S;g.stroke();
 g.strokeStyle='#f2c46a';g.lineWidth=2.4/S;g.stroke();screenT();
}
function drawPlank(){
 if(!s.info.gap)return;
 worldT();
 if(s.fixed){
  const k=clip((t-fixTime)/.4,0,1),drop=reduce?0:(1-k)*.25;
  for(let i=0;i<7;i++){const x=BOARD_READY-1.29+i*.43;inkFill(polyP([[x-.2,-.11+drop*(i%2?1:.6)],[x+.2,-.11+drop*(i%2?1:.6)],[x+.2,.04+drop*(i%2?1:.6)],[x-.2,.04+drop*(i%2?1:.6)]]),i%2?'#d4924f':'#c4823f',1.8);}
  g.strokeStyle='#8c5a2f';g.lineWidth=3/S;g.beginPath();g.moveTo(GAP_A-.24,.78);g.quadraticCurveTo(12,.42,GAP_B+.26,.78);g.stroke();
 }else{
  const x=s.board;
  inkFill(polyP([[x-1.5,0],[x+1.5,0],[x+1.52,.15],[x-1.5,.15]]),lg(0,0,0,.15,[[0,'#b8743a'],[1,'#e2a35c']]),2);
  g.strokeStyle='rgba(120,70,30,.6)';g.lineWidth=1.4/S;for(const yy of [.05,.1]){g.beginPath();g.moveTo(x-1.4,yy);g.bezierCurveTo(x-.5,yy+.02,x+.4,yy-.02,x+1.4,yy);g.stroke();}
  g.fillStyle='#5b6170';for(const d of [-1.3,1.3])g.fill(circlePath(x+d,.075,.025));
 }
 screenT();
}
function drawWater(){
 if(!s.info.gap)return;
 if(!(cameraX-12<GAP_B&&cameraX+12>GAP_A))return;
 worldT();g.strokeStyle='rgba(235,250,255,.75)';g.lineWidth=2/S;g.lineCap='round';
 for(let i=0;i<9;i++){const y=-1.2-(i%4)*.5-(i>4?.25:0),x0=GAP_A+((i*.71+t*.35)%(GAP_B-GAP_A-.6));g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo(x0+.15,y+.05,x0+.35,y);g.stroke();}
 screenT();
}
function sparkle(x,y,color,size){const a=reduce?.9:.65+.35*Math.sin(t*5);const r=size*(reduce?1:.85+.15*Math.sin(t*5));
 g.globalAlpha=a;g.fillStyle=color;g.beginPath();for(let i=0;i<8;i++){const ang=i/8*6.2832-Math.PI/2,q=i%2?r*.28:r;g.lineTo(x+Math.cos(ang)*q,y+Math.sin(ang)*q);}g.closePath();g.fill();
 g.strokeStyle='rgba(120,70,20,.5)';g.lineWidth=1;g.stroke();g.globalAlpha=1;}
function drawLetters(){
 if(!s.fixed)return;
 s.info.at.forEach((at,i)=>{const a=s.letters[i];
  if((s.picked&(1<<i))||Math.abs(at-cameraX)>14)return;
  const x=sx(at),y=sy(2.15+(reduce?0:Math.sin(t*3+i)*.07)),near=Math.abs(at-s.x)<1.65,r=Math.max(20,S*(near?.36:.3));
  g.fillStyle=rg(x-r*.3,y-r*.3,r*1.3,[[0,'#fff6cf'],[1,'#f6c450']]);g.beginPath();g.arc(x,y,r,0,6.2832);g.fill();
  g.lineWidth=3;g.strokeStyle='#a6693b';g.stroke();
  if(near&&!reduce){g.strokeStyle='rgba(255,230,140,'+(.5+.4*Math.sin(t*6))+')';g.lineWidth=4;g.beginPath();g.arc(x,y,r+7,0,6.2832);g.stroke();}
  g.font='900 '+Math.round(r*1.25)+'px ui-rounded,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1e2a4a';g.fillText(a.l,x,y+r*.06);
 });
}
function drawDarkness(){
 const d=s.level==='tunnel'?clip((cameraX-DOOR+.4)/3,0,1):s.info.dark?(s.info.theme==='night'?.85:1):0;if(d<=0)return;
 const k=.5,f=facing(),dw=dark.width,dh=dark.height;
 dg.setTransform(1,0,0,1,0,0);dg.globalCompositeOperation='source-over';dg.clearRect(0,0,dw,dh);
 dg.fillStyle='rgba(5,10,28,'+(.82*d)+')';dg.fillRect(0,0,dw,dh);
 dg.globalCompositeOperation='destination-out';
 const tx=sx(s.x)*k,ty=sy(.9)*k;
 dg.fillStyle=rgD(tx,ty,1.9*S*k,[[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']]);dg.fillRect(0,0,dw,dh);
 for(const [gx,gy,gr] of world.glows){if(Math.abs(gx-cameraX)>14)continue;const cx=sx(gx)*k,cy=sy(gy)*k;dg.fillStyle=rgD(cx,cy,(gr||1)*S*k,[[0,'rgba(0,0,0,.55)'],[1,'rgba(0,0,0,0)']]);dg.fillRect(cx-(gr||1)*S*k,cy-(gr||1)*S*k,(gr||1)*2*S*k,(gr||1)*2*S*k);}
 let cone=null;
 if(s.light){
  const hx=sx(s.x+f*1.16)*k,hy=sy(1.0)*k,L=7.5*S*k;
  cone=[[hx,hy-.06*S*k],[hx+f*L,hy-2.6*S*k],[hx+f*L,hy+1.6*S*k],[hx+f*.6*S*k,sy(-.3)*k]];
  // fascicul cu margini moi: trei treceri tot mai largi și mai slabe
  for(const [sp,al] of [[1.3,.3],[1.14,.45],[1,.75]]){
   dg.save();dg.beginPath();cone.forEach(([a,b],i)=>{const yy=hy+(b-hy)*sp;i?dg.lineTo(a,yy):dg.moveTo(a,yy);});dg.closePath();dg.clip();
   dg.fillStyle=rgD(hx,hy,L*(sp>1?1.05:1),[[0,'rgba(0,0,0,'+al+')'],[.55,'rgba(0,0,0,'+(al*.8)+')'],[1,'rgba(0,0,0,0)']]);dg.fillRect(0,0,dw,dh);dg.restore();}
  dg.fillStyle=rgD(sx(s.x-f*.49)*k,sy(1.87)*k,1.2*S*k,[[0,'rgba(0,0,0,.7)'],[1,'rgba(0,0,0,0)']]);dg.fillRect(0,0,dw,dh);
 }
 dg.globalCompositeOperation='source-over';
 g.drawImage(dark,0,0,W,H);
 if(cone){
  g.save();g.globalCompositeOperation='lighter';g.beginPath();cone.forEach(([a,b],i)=>i?g.lineTo(a/k,b/k):g.moveTo(a/k,b/k));g.closePath();
  const hx=cone[0][0]/k,hy=cone[0][1]/k;
  const gr=g.createLinearGradient(hx,hy,hx+f*7*S,hy);gr.addColorStop(0,'rgba(255,225,140,.42)');gr.addColorStop(.5,'rgba(255,210,120,.14)');gr.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=gr;g.fill();
  // praf în lumină
  g.fillStyle='rgba(255,240,200,.7)';
  for(let i=0;i<14;i++){const ph=(i*.37+t*(.05+i%3*.02))%1,dx=ph*6*S,yy=hy+(Math.sin(i*12.9+t*.7)*.9-.2)*S*(.3+ph);if(Math.abs(yy-hy)>(.4+ph*1.8)*S)continue;g.globalAlpha=(1-ph)*.8;g.beginPath();g.arc(hx+f*dx,yy,1.2+i%3*.6,0,6.2832);g.fill();}
  g.restore();
 }
}
function rgD(x,y,r,stops){const gr=dg.createRadialGradient(x,y,0,x,y,Math.max(1,r));stops.forEach(([o,c])=>gr.addColorStop(o,c));return gr;}
function drawParticles(dt){
 worldT();
 particles=particles.filter(p=>(p.life-=dt)>0);
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.grav||0)*dt;g.globalAlpha=clip(p.life/p.max,0,1)*(p.a||1);g.fillStyle=p.col;g.beginPath();g.arc(p.x,p.y,p.r*(p.grow?1+(1-p.life/p.max)*p.grow:1),0,6.2832);g.fill();}
 g.globalAlpha=1;screenT();
}
function burst(x,y,cols,n=18){for(let i=0;i<n;i++){const a=R()*6.283,v=rr(1,2.6);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,grav:-3,life:.9,max:.9,r:rr(.04,.09),col:pick(cols)});}}
function puff(x,y,col='rgba(240,240,245,.8)'){particles.push({x,y,vx:rr(-.2,.2),vy:rr(.4,.8),life:1.1,max:1.1,r:rr(.08,.13),grow:2.5,col,a:.6});}
function paperOverlay(){
 if(!paper)paper=makePaper();
 if(paper){g.save();g.globalCompositeOperation='multiply';g.fillStyle=paper;g.fillRect(0,0,W,H);g.restore();}
 const v=rg(W/2,H/2,Math.hypot(W,H)*.62,[[.55,'rgba(80,50,20,0)'],[1,'rgba(80,50,20,.28)']]);g.fillStyle=v;g.fillRect(0,0,W,H);
}
function drawScene(dt){
 screenT();background();
 for(const L of world.layers)drawLayer(L);
 if(s.level==='bridge'){
  drawWater();drawPlank();if(s.info.dark)drawLetters();
  const tx=s.x-2.66;drawTrain(tx,1);
  rope(s.x-1.18,ground(s.x)+s.lift+.8,tx+1.1,ground(tx)+.36);
  drawTruck();
 }else{
  const blend=s.hooked?clip((t-hookTime)/.6,0,1):0,tx=s.hooked?fade(TRAIN,s.x+2.61,blend):TRAIN;
  if(Math.abs(tx-cameraX)<14)drawTrain(tx,-1);
  if(s.hooked)rope(s.x+1.18,.82,tx-1.12,.36);
  drawTruck();
 }
 drawParticles(dt);
 drawLayer(world.fore);
 drawDarkness();
 // indicii fără text
 if(s.level==='tunnel'){
  if(s.near&&!s.hooked&&s.light)sparkle(sx(TRAIN),sy(1.75),'#ffe49d',Math.max(14,S*.24));
  if(s.hooked&&!s.done){const x=sx(1.7);if(x>8&&x<W-8)sparkle(x,sy(1.1),'#ffd388',Math.max(13,S*.22));}
  if(s.live&&!s.entered&&s.x<6.5){const x=sx(DOOR+1.1);if(x>0&&x<W)sparkle(x,sy(2.2),'#9cf0cb',Math.max(12,S*.2));}
 }else{
  if(!s.fixed&&Math.abs(s.board-cameraX)<9)sparkle(sx(s.board),sy(.75),'#ffe28e',Math.max(12,S*(t<hintEnd?.36:.18)));
  if(!s.fixed&&t<hintEnd){const x=sx(GAP_A+1.3);g.globalAlpha=.6+.4*Math.sin(t*6);g.fillStyle='#ffe28e';g.beginPath();g.arc(x,sy(-.2),S*.18,0,6.2832);g.fill();g.globalAlpha=1;}
  if(!s.info.dark)drawLetters();
  else if(!s.light)s.info.at.forEach((at,i)=>{if(!(s.picked&(1<<i))&&Math.abs(at-cameraX)<9){g.globalAlpha=.35+.25*Math.sin(t*3+i);g.fillStyle='#fff1b0';g.beginPath();g.arc(sx(at),sy(2.15),3,0,6.283);g.fill();g.globalAlpha=1;}});
  if(s.info.theme==='snow'&&!reduce){g.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<55;i++){const sp=18+i%5*7,x=((i*97.31+t*sp*.6+Math.sin(t+i)*12)%(W+20)+W+20)%(W+20)-10,y=(i*61.7+t*sp*1.4)%(H+10)-5;g.beginPath();g.arc(x,y,1.2+i%3*.7,0,6.283);g.fill();}}
 }
 paperOverlay();
}

/* ---------- texte RO / EN ---------- */
const TXT={
 ro:{garage:'Alfabetul trăsnit',tunnel:'Tunelul întunecat',hooked:'Trenulețul e prins! 🚂',fixed:'Podul e reparat! 🌉',trainSaved:'Trenuleț salvat!',bravo:'Bravo!',next:'Mai departe',start:'Pornește',again:'Încă o dată',map:'Harta',
     themes:{meadow:'Podul rupt',forest:'Pădurea',cave:'Peștera cu cristale',beach:'Plaja',snow:'Muntele cu zăpadă',farm:'Ferma',toys:'Orașul jucăriilor',night:'Noaptea cu stele'},
     act:{head:'Faruri',hook:'Prinde trenulețul',return:'Faruri',plank:'Arată scândura',jump:'Sari cu mașina'},left:'Înapoi',right:'Înainte',album:'Album cu litere',langLabel:'Limba: română'},
 en:{garage:'The Crazy Alphabet',tunnel:'The dark tunnel',hooked:'Train caught! 🚂',fixed:'Bridge fixed! 🌉',trainSaved:'Train saved!',bravo:'Well done!',next:'Next',start:'Start',again:'Again',map:'Map',
     themes:{meadow:'The broken bridge',forest:'The forest',cave:'Crystal cave',beach:'The beach',snow:'Snowy mountain',farm:'The farm',toys:'Toy town',night:'Starry night'},
     act:{head:'Headlights',hook:'Catch the train',return:'Headlights',plank:'Show the plank',jump:'Jump'},left:'Back',right:'Forward',album:'Letter album',langLabel:'Language: English'}
};
const THEME_ICON={meadow:'🌉',forest:'🌲',cave:'💎',beach:'🏖️',snow:'🏔️',farm:'🚜',toys:'🧸',night:'🌙'};
const tr=()=>TXT[lang];

/* ---------- sunet și voce ---------- */
function announce(msg){el('notice').textContent=msg;clearTimeout(timer);if(msg)timer=setTimeout(()=>el('notice').textContent='',3200);}
function sound(notes,type='sine'){if(muted)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});notes.forEach(([hz,off,len])=>{const o=audio.createOscillator(),a=audio.createGain(),at=audio.currentTime+off;o.type=type;o.frequency.value=hz;a.gain.setValueAtTime(.001,at);a.gain.exponentialRampToValueAtTime(.12,at+.02);a.gain.exponentialRampToValueAtTime(.001,at+len);o.connect(a);a.connect(audio.destination);o.start(at);o.stop(at+len+.01);});}catch{}}
// bâzâit de albinuță (doar sunet sintetizat, fără fișiere)
function buzz(){if(muted)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),lfo=audio.createOscillator(),lg_=audio.createGain(),a=audio.createGain(),at=audio.currentTime;
 o.type='sawtooth';o.frequency.value=210;lfo.frequency.value=28;lg_.gain.value=22;lfo.connect(lg_);lg_.connect(o.frequency);
 a.gain.setValueAtTime(.001,at);a.gain.exponentialRampToValueAtTime(.05,at+.05);a.gain.setValueAtTime(.05,at+.55);a.gain.exponentialRampToValueAtTime(.001,at+.75);
 o.connect(a);a.connect(audio.destination);o.start(at);lfo.start(at);o.stop(at+.8);lfo.stop(at+.8);}catch{}}
function phraseOf(e,lg){return lg==='ro'?(e.start?e.l+' de la '+e.w:e.l+' ca în '+e.w):(e.start?e.l+' is for '+e.w:e.l+' as in '+e.w);}
let voiceOK=false;
// pe iPhone vocea trebuie „trezită” dintr-o atingere a copilului
function unlockVoice(){if(voiceOK)return;voiceOK=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;window.speechSynthesis.speak(u);}catch{}try{audio ||= new (window.AudioContext||window.webkitAudioContext)();audio.resume?.().catch?.(()=>{});}catch{}}
document.addEventListener('pointerdown',unlockVoice,{capture:true});
function sayEntry(e,lg){
 const phrase=phraseOf(e,lg);announce(e.e+' '+phrase);
 if(muted)return;
 const bee=e.w==='albinuță'||e.w==='bee';
 if(bee)buzz();
 try{const api=window.speechSynthesis,language=lg==='ro'?'ro-RO':'en-GB';
  const all=api.getVoices(),voices=all.filter(v=>v.lang.toLowerCase().replace('_','-').startsWith(lg));
  if(all.length&&!voices.length){sound([[660,0,.12],[835,.08,.16]]);return;}
  const u=new SpeechSynthesisUtterance(phrase);u.lang=language;u.rate=.8;u.pitch=1.15;
  const v=voices.find(v=>v.localService)||voices[0];if(v)try{u.voice=v}catch{}
  api.cancel();if(bee)setTimeout(()=>api.speak(u),650);else api.speak(u);
 }catch{sound([[660,0,.12],[835,.08,.16]]);}
}
try{window.speechSynthesis?.getVoices?.();}catch{}
function showPop(e){el('pop-letter').textContent=e.l;el('pop-icon').textContent=e.e;el('pop-word').textContent=e.w;el('pop').hidden=false;clearTimeout(popTimer);popTimer=setTimeout(()=>el('pop').hidden=true,2600);}

/* ---------- progres salvat pe telefon ---------- */
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v;}catch{return d;}},set(k,v){try{localStorage.setItem(k,String(v));}catch{}}};
let found={ro:Number(store.get('garaj-abc-ro',0))||0,en:Number(store.get('garaj-abc-en',0))||0};
let tunnelDone=store.get('garaj-pod-unlocked','0')==='1';
let progress={ro:Number(store.get('garaj-cap-ro',0))||0,en:Number(store.get('garaj-cap-en',0))||0}; // capitole terminate, pe limbă
const has=(lg,i)=>Boolean(found[lg]&(2**i));
const countFound=lg=>ABC[lg].reduce((n,_,i)=>n+(has(lg,i)?1:0),0);
function addFound(lg,i){if(!has(lg,i)){found[lg]+=2**i;store.set('garaj-abc-'+lg,found[lg]);}}

/* ---------- album ---------- */
function updateAlbum(){
 el('count').textContent=countFound(lang);
 if(el('album-panel').hidden)return;
 const list=el('cards');list.replaceChildren();
 ABC[lang].forEach(([l,w,ic],i)=>{const got=has(lang,i);const b=document.createElement('button');b.type='button';b.disabled=!got;
  const label=document.createElement('b'),ico=document.createElement('i'),word=document.createElement('span');ico.className='ico';
  label.textContent=l;ico.textContent=got?ic:'·';word.textContent=got?w:'';
  b.setAttribute('aria-label',got?l+' '+w:l);
  b.append(label,ico,word);b.onclick=()=>sayEntry({l,w,e:ic,start:w[0].toLocaleUpperCase('ro')===l},lang);list.append(b);
 });
}

/* ---------- harta capitolelor ---------- */
const unlocked=c=>tunnelDone&&c<=progress[lang];
function updateMap(){
 const list=el('chapters');list.replaceChildren();
 const mk=(icon,letters,ok,done,go,label)=>{const b=document.createElement('button');b.type='button';b.className='chap parch'+(done?' done':'');b.disabled=!ok;b.setAttribute('aria-label',label);
  const i=document.createElement('span');i.className='ci';i.textContent=ok?icon:'🔒';const l=document.createElement('span');l.className='cl';l.textContent=letters;b.append(i,l);
  if(done){const st=document.createElement('span');st.className='cs';st.textContent='★';b.append(st);}b.onclick=go;list.append(b);};
 mk('🚂','',true,tunnelDone,()=>{el('map').hidden=true;start('tunnel');},tr().tunnel);
 for(let c=0;c<chapterCount(lang);c++){const th=THEMES[c%THEMES.length];mk(THEME_ICON[th],chapterLetters(lang,c).map(e=>e.l).join(' '),unlocked(c),c<progress[lang],()=>{el('map').hidden=true;start('bridge',c);},tr().themes[th]);}
}
function openMap(){clearInput();updateMap();el('map').hidden=false;el('finish').hidden=true;el('start').hidden=true;}

/* ---------- comenzi ---------- */
const ICON={
 head:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M30 12C17 12 9 21 9 32s8 20 21 20h5V12z" fill="#fff6c0" stroke="#1e2a4a" stroke-width="4.5" stroke-linejoin="round"/><path d="M17 26h10M17 38h10" stroke="#e0b545" stroke-width="3" stroke-linecap="round"/><path class="ray" d="M42 18l13-6M43 32h15M42 46l13 6" stroke-width="5.5" stroke-linecap="round"/></svg>',
 hook:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M24 6v22a9 9 0 1 1-9-9" fill="none" stroke="#1e2a4a" stroke-width="6" stroke-linecap="round"/><path d="M24 6v22a9 9 0 1 1-9-9" fill="none" stroke="#f2c46a" stroke-width="2.4" stroke-linecap="round"/><rect x="34" y="30" width="16" height="14" rx="2" fill="#ef7a52" stroke="#1e2a4a" stroke-width="3"/><rect x="48" y="24" width="11" height="20" rx="2" fill="#5b9fd6" stroke="#1e2a4a" stroke-width="3"/><rect x="36" y="22" width="5" height="8" fill="#ef7a52" stroke="#1e2a4a" stroke-width="2.5"/><circle cx="39" cy="48" r="4.5" fill="#2c3350" stroke="#1e2a4a" stroke-width="2"/><circle cx="53" cy="48" r="4.5" fill="#2c3350" stroke="#1e2a4a" stroke-width="2"/></svg>',
 plank:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 50h56" stroke="#5aa9b8" stroke-width="7" stroke-linecap="round"/><g transform="rotate(-14 32 30)"><rect x="6" y="22" width="52" height="14" rx="3" fill="#e2a35c" stroke="#1e2a4a" stroke-width="4"/><path d="M14 28h14m6 3h14" stroke="#9b6a3f" stroke-width="2.5" stroke-linecap="round"/><circle cx="12" cy="29" r="2" fill="#1e2a4a"/><circle cx="52" cy="29" r="2" fill="#1e2a4a"/></g></svg>',
 jump:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 30C14 10 40 6 50 18" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/><path d="M44 10l8 9-11 3" fill="none" stroke="#1e2a4a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 44h34l4-6-4-4H32l-4-7H18l-2 7h-4z" fill="#2aa69c" stroke="#1e2a4a" stroke-width="3.5" stroke-linejoin="round"/><circle cx="20" cy="49" r="7" fill="#2b3149" stroke="#1e2a4a" stroke-width="3"/><circle cx="41" cy="49" r="7" fill="#2b3149" stroke="#1e2a4a" stroke-width="3"/><circle cx="20" cy="49" r="2.5" fill="#aeb8c4"/><circle cx="41" cy="49" r="2.5" fill="#aeb8c4"/></svg>'
};
ICON.return=ICON.head;
function chapterTitle(){return s.level==='bridge'?tr().themes[s.info.theme]:(s.live?tr().tunnel:tr().garage);}
function start(level='tunnel',chapter=0){
 s=newRun(level,chapter,lang);s.live=true;world=sceneFor(level,s.info);cameraX=s.x+.3;A=level==='bridge'?.45:.34;nudge.until=0;shownDone=false;lastNear=false;lastFixed=s.fixed;seen=0;hintEnd=0;hookTime=0;fixTime=-9;particles=[];lastInput=performance.now();
 clearInput();document.activeElement?.blur?.();
 el('chapter').textContent=chapterTitle();
 el('album').hidden=false;el('start').hidden=true;el('finish').hidden=true;el('map').hidden=true;el('controls').hidden=false;el('pop').hidden=true;announce('');mode='';sync();
 sound([[440,0,.12],[554,.09,.12],[659,.18,.17]]);
}
function nextTarget(){if(!tunnelDone)return['tunnel',0];const n=chapterCount(lang);return['bridge',Math.min(progress[lang],n-1)];}
function act(){lastInput=performance.now();const k=interact(s);
 if(k==='hook'){hookTime=t;announce(tr().hooked);sound([[523,0,.14],[659,.1,.14],[784,.2,.22]]);}
 if(k==='light')sound([[480,0,.15],[720,.07,.13]]);if(k==='dark')sound([[480,0,.11]]);
 if(k==='hint'){hintEnd=t+4;sound([[670,0,.11],[785,.10,.15]]);}
 if(k==='jump'){sound([[478,0,.07],[562,.05,.14]]);for(let i=0;i<5;i++)puff(s.x+rr(-.8,.8),.1,'rgba(225,200,160,.8)');}
 sync();}
function clearInput(){keys.clear();touch.left.clear();touch.right.clear();nudge.until=0;el('left').classList.remove('pressed');el('right').classList.remove('pressed');}
el('play').onclick=()=>{const [l,c]=nextTarget();start(l,c);};
el('again').onclick=()=>start(s.level,s.chapter||0);
el('next').onclick=()=>{if(s.level==='tunnel')start('bridge',0);else if(s.chapter+1<chapterCount(lang))start('bridge',s.chapter+1);else openMap();};
el('mapbtn').onclick=openMap;el('mapbtn2').onclick=openMap;el('close-map').onclick=()=>{el('map').hidden=true;if(!s.live||s.done)(s.done?el('finish'):el('start')).hidden=false;};
el('action').onclick=act;
{const ql=new URLSearchParams(location.search).get('lang');lang=ql==='en'||ql==='ro'?ql:(store.get('garaj-limba','ro')==='en'?'en':'ro');if(ql)store.set('garaj-limba',lang);}
function syncLang(){
 el('lang').textContent=lang.toUpperCase();el('lang').setAttribute('aria-label',tr().langLabel);document.documentElement.lang=lang;
 el('chapter').textContent=chapterTitle();el('play-label').textContent=tr().start;el('left').setAttribute('aria-label',tr().left);el('right').setAttribute('aria-label',tr().right);el('album').setAttribute('aria-label',tr().album);
 el('mapbtn').setAttribute('aria-label',tr().map);el('back').textContent=lang==='en'?'← Games':'← Jocuri';el('back').href=lang==='en'?'/en/games/alfabetul-trasnit/':'/jocuri/alfabetul-trasnit/';el('duo').setAttribute('aria-label',lang==='en'?'Two phones':'Două telefoane');el('again').setAttribute('aria-label',tr().again);mode='';sync();
}
el('lang').onclick=()=>{lang=lang==='ro'?'en':'ro';store.set('garaj-limba',lang);syncLang();updateAlbum();if(!el('map').hidden)updateMap();};
el('album').onclick=()=>{clearInput();el('album-panel').hidden=false;updateAlbum();};
el('close-album').onclick=()=>{el('album-panel').hidden=true;};
for(const id of ['album-panel','map'])el(id).addEventListener('click',e=>{if(e.target===el(id)){if(id==='map')el('close-map').onclick();else el(id).hidden=true;}});
el('sound').onclick=()=>{muted=!muted;el('sound').textContent=muted?'🔇':'🔊';el('sound').setAttribute('aria-pressed',String(!muted));if(muted){try{speechSynthesis.cancel()}catch{}}else sound([[620,0,.18]]);};
for(const [name,dir] of [['left',-1],['right',1]]){const btn=el(name);
 btn.addEventListener('pointerdown',e=>{e.preventDefault();lastInput=performance.now();touch[name].add(e.pointerId);try{btn.setPointerCapture(e.pointerId)}catch{}nudge={dir,until:performance.now()+160};btn.classList.add('pressed');});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(ev,e=>{touch[name].delete(e.pointerId);if(!touch[name].size)btn.classList.remove('pressed');if(ev==='pointercancel')nudge.until=0;});
 btn.addEventListener('contextmenu',e=>e.preventDefault());
 btn.onclick=e=>{if(e.detail===0){nudge={dir,until:performance.now()+175};}};
}
el('action').addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{if(WATCH||!s.live||s.done||!el('album-panel').hidden)return;const k=e.code;
 if(['ArrowLeft','ArrowRight','KeyA','KeyD','KeyF','Space'].includes(k)){
  if(k==='Space'&&document.activeElement?.tagName==='BUTTON')return;
  e.preventDefault();lastInput=performance.now();if(k==='KeyF'||k==='Space'){if(!e.repeat)act();}else keys.add(k);
 }});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
function sync(){
 const isBridge=s.level==='bridge';
 const now=isBridge?((s.info.dark&&!s.light)?'head':s.fixed?'jump':'plank'):(s.near&&s.light&&!s.hooked)?'hook':(s.hooked?'return':'head');
 if(mode!==now){mode=now;el('action').innerHTML=ICON[now];el('action').setAttribute('aria-label',tr().act[now]);}
 el('action').setAttribute('aria-pressed',String(s.light));
 el('action').classList.toggle('signal',now==='hook'||(now==='plank'&&s.x>GAP_A-1.3)||(now==='jump'&&s.info&&s.info.at.some((a,i)=>!(s.picked&(1<<i))&&Math.abs(a-s.x)<1.55))||(isBridge&&now==='head')||(!isBridge&&s.entered&&!s.light&&!s.hooked));
 const idle=s.live&&!s.done&&performance.now()-lastInput>5000;
 const want=!idle?0:(!isBridge&&s.hooked)?-1:1;
 el('right').classList.toggle('hint',want===1);el('left').classList.toggle('hint',want===-1);
}

/* ---------- două telefoane: copilul joacă, tata vede tot în direct ----------
 * La fel ca celelalte jocuri „împreună”: tata creează aventura în pagina „Împreună”
 * (/impreuna/?joc=alfabet), copilul intră cu linkul primit, iar pagina aceasta primește
 * ?cod=… plus cheia camerei din memoria telefonului (cdt_room_<COD>), puse de pagina „Împreună”.
 * Serverul (funcția cdt-room) spune cine e tata (host) și cine e copilul (guest) și dă canalul camerei.
 * Pe canal copilul trimite doar poziția mașinuței, farurile, scândura și literele prinse,
 * numai cât timp tata e conectat și numai când se schimbă ceva. Nu se scrie nimic despre copil. */
const SB='https://dequuavsxwgziqysjwuy.supabase.co',SBKEY='sb_publishable_tPpewkQvzdwXEG0GKfDHGw_P4fhRvps';
const API=SB+'/functions/v1/cdt-room';
const TOGETHER='/impreuna/?joc=alfabet';
const DUO={
 ro:{pillDadOk:'🟢 Copilul e conectat',pillDadWait:'⏳ Așteptăm copilul',pillKidOk:'👀 Tata se uită',pillKidWait:'⏳ Tata nu e conectat',netFail:'⚠️ Se reconectează…',
     waitGame:'👀 Așteptăm să pornească jocul pe telefonul copilului',cheer:'Tata: Bravo!',hint:'Tata te ajută!',watchDone:'👀 Copilul a terminat!',
     gateKey:'<h2>Intrați din pagina „Împreună”</h2><p class="duo-note">Aventura aceasta e privată. Deschide linkul primit de la tata.</p>',
     gateWait:'<h2>⏳ Așteptăm…</h2><p class="duo-note">Tata pornește aventura din pagina „Împreună”.</p>',
     gateEnd:'<h2>Aventura s-a încheiat</h2><p class="duo-note">Pentru o aventură nouă, tata o pornește din pagina „Împreună”.</p>',
     goTogether:'Deschide „Împreună”',kidAlone:'Tata a închis jocul pe două telefoane. Poți juca mai departe singur.',leaveAsk:'Închei jocul pe două telefoane?'},
 en:{pillDadOk:'🟢 Your child is connected',pillDadWait:'⏳ Waiting for your child',pillKidOk:'👀 Dad is watching',pillKidWait:'⏳ Dad is not connected',netFail:'⚠️ Reconnecting…',
     waitGame:'👀 Waiting for the game to start on your child’s phone',cheer:'Dad: Well done!',hint:'Dad is helping!',watchDone:'👀 Your child finished!',
     gateKey:'<h2>Open it from the “Together” page</h2><p class="duo-note">This adventure is private. Open the link Dad sent you.</p>',
     gateWait:'<h2>⏳ Waiting…</h2><p class="duo-note">Dad starts the adventure from the “Together” page.</p>',
     gateEnd:'<h2>The adventure has ended</h2><p class="duo-note">For a new one, Dad starts it from the “Together” page.</p>',
     goTogether:'Open “Together”',kidAlone:'Dad closed the two-phone game. You can keep playing on your own.',leaveAsk:'End the two-phone game?'}
};
const D=()=>DUO[lang];
const qs=new URLSearchParams(location.search);
const CODE=String(qs.get('cod')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const ROOM=CODE.length===8;
let NET=null,ROLE='solo',TOKEN=null,STATUS='',otherSeen=0,srvOther=false,srvAt=0,lastSnapAt=0,lastSnapKey='',WATCH=false,tgt=null,hiTimer=0,pingTimer=0,netOk=true,roomEnded=false;
const otherOnline=()=>Date.now()-otherSeen<9000||(srvOther&&Date.now()-srvAt<12000);
const lsGet=k=>{try{return localStorage.getItem(k);}catch{return null;}};
async function call(body){
 if(window.CDT_FAKE_ROOM)return window.CDT_FAKE_ROOM(body); // doar pentru teste
 const r=await fetch(API,{method:'POST',headers:{apikey:SBKEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const j=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(j.error||'error');e.status=r.status;throw e;}
 return j;
}
function loadSb(){return new Promise((ok,no)=>{if(window.supabase)return ok();const sc=document.createElement('script');sc.src='/joc/supabase.js';sc.onload=ok;sc.onerror=no;document.head.append(sc);});}
async function openNet(topic,cb){
 if(window.CDT_FAKE_NET)return window.CDT_FAKE_NET(topic,cb); // doar pentru teste
 await loadSb();
 const sb=window.supabase.createClient(SB,SBKEY,{auth:{persistSession:false}});
 const ch=sb.channel(topic,{config:{broadcast:{self:false},private:false}});
 for(const ev of ['hi','snap','cheer','hint','bye'])ch.on('broadcast',{event:ev},m=>cb(ev,m.payload||{}));
 ch.subscribe(st=>cb('status',{st}));
 return{send:(ev,p)=>{try{ch.send({type:'broadcast',event:ev,payload:p});}catch{}},close:()=>{try{sb.removeChannel(ch);}catch{}}};
}
function drawPill(){
 const p=el('net');if(ROLE==='solo'){p.hidden=true;return;}
 p.hidden=false;const ok=otherOnline();
 p.textContent=!netOk?D().netFail:ROLE==='dad'?(ok?D().pillDadOk:D().pillDadWait):(ok?D().pillKidOk:D().pillKidWait);
 p.classList.toggle('ok',ok&&netOk);
}
function duoPanel(html,closable=true){el('duo-body').innerHTML=html;el('duo-close').hidden=!closable;el('duo-panel').hidden=false;}
function gate(html,link){
 clearInput();['start','finish','map','album-panel'].forEach(id=>el(id).hidden=true);el('controls').hidden=true;
 duoPanel(html+(link?`<div class="duo-choice"><a class="cta" href="${link}">${D().goTogether}</a></div>`:''),false);
}
function onView(v){
 if(!v)return;netOk=true;
 if(v.role)ROLE=v.role==='host'?'dad':'kid';
 if('hostOnline' in v){srvOther=ROLE==='dad'?!!v.guestOnline:!!v.hostOnline;srvAt=Date.now();}
 const was=STATUS;STATUS=v.status||STATUS;
 if(STATUS==='closed')return ended();
 if(STATUS==='waiting')gate(D().gateWait,'/impreuna/?cod='+CODE);
 else if(was==='waiting'||was===''){el('duo-panel').hidden=true;if(ROLE==='dad')startWatch();else if(was==='waiting'){el('start').hidden=false;el('controls').hidden=false;}}
 drawPill();
}
function ended(){
 if(roomEnded)return;roomEnded=true;
 clearInterval(pingTimer);clearInterval(hiTimer);try{NET&&NET.close();}catch{}NET=null;
 if(ROLE==='kid'&&STATUS!=='waiting'){ // copilul nu rămâne blocat: joacă mai departe singur
  ROLE='solo';drawPill();el('duo-panel').hidden=true;announce(D().kidAlone);return;
 }
 ROLE='solo';WATCH=false;drawPill();el('dadbar').hidden=true;gate(D().gateEnd,'/impreuna/');
}
async function ping(){
 if(roomEnded)return;
 try{onView(await call({op:'ping',code:CODE,token:TOKEN}));}
 catch(e){if(e.status===404||e.status===403)return ended();netOk=false;drawPill();}
}
function onNet(ev,p){
 if(ev==='status'){if(p.st==='SUBSCRIBED'){NET&&NET.send('hi',{r:ROLE});}drawPill();return;}
 const from=p.r;
 if(ev==='hi'||ev==='bye'){
  if((ROLE==='dad'&&from==='kid')||(ROLE==='kid'&&from==='dad')){
   const was=Date.now()-otherSeen<9000;otherSeen=ev==='bye'?0:Date.now();if(ev==='bye')srvOther=false;
   if(ev==='hi'&&!was){NET.send('hi',{r:ROLE});if(ROLE==='kid'){lastSnapKey='';sendSnap(true);}}
  }
  drawPill();return;
 }
 if(ROLE==='dad'&&ev==='snap'){otherSeen=Date.now();if(!WATCH)startWatch();applySnap(p);return;}
 if(ROLE==='kid'&&ev==='cheer'){otherSeen=Date.now();popRaw('❤️','💖',D().cheer);sound([[523,0,.12],[659,.1,.12],[784,.2,.12],[1047,.3,.25]],'triangle');if(s.live)for(let i=0;i<3;i++)burst(s.x+rr(-.6,.6),1.6,['#ff7aa8','#ff4f7a','#ffd1e0'],10);return;}
 if(ROLE==='kid'&&ev==='hint'){otherSeen=Date.now();lastInput=performance.now()-6000;hintEnd=t+4;popRaw('💡','👉',D().hint);sound([[670,0,.11],[785,.1,.15]]);return;}
}
function popRaw(a,b,c){el('pop-letter').textContent=a;el('pop-icon').textContent=b;el('pop-word').textContent=c;el('pop').hidden=false;clearTimeout(popTimer);popTimer=setTimeout(()=>el('pop').hidden=true,2200);}
// copilul: trimite starea mașinuței (doar când tata e conectat și doar când s-a schimbat ceva)
function snapOf(){return{lv:s.level,ch:s.chapter||0,lg:s.lang||lang,x:+s.x.toFixed(3),v:+s.v.toFixed(2),L:s.light?1:0,h:s.hooked?1:0,e:s.entered?1:0,n:s.near?1:0,b:+s.board.toFixed(3),f:s.fixed?1:0,lf:+s.lift.toFixed(3),p:s.picked,live:s.live?1:0,d:s.done?1:0};}
function sendSnap(force){
 if(ROLE!=='kid'||!NET||!otherOnline())return;
 const now=performance.now();if(!force&&now-lastSnapAt<140)return;
 const p=snapOf(),key=JSON.stringify(p);
 if(!force&&key===lastSnapKey&&now-lastSnapAt<2000)return;
 lastSnapKey=key;lastSnapAt=now;p.r='kid';NET.send('snap',p);
}
// tata: vede ce face copilul
function startWatch(){
 if(WATCH)return;WATCH=true;
 ['start','finish','map','duo-panel','album-panel'].forEach(id=>el(id).hidden=true);
 el('controls').hidden=true;el('dadbar').hidden=false;el('finish').classList.add('watch');
 if(!tgt)announce(D().waitGame);
}
function applySnap(p){
 const lv=p.lv==='bridge'?'bridge':'tunnel',lg=p.lg==='en'?'en':'ro',ch=Math.max(0,Math.min(chapterCount(lg)-1,p.ch|0));
 if(!tgt||s.level!==lv||(lv==='bridge'&&(s.chapter!==ch||s.lang!==lg))){
  s=newRun(lv,ch,lg);world=sceneFor(lv,s.info);s.x=p.x;cameraX=p.x+.3;A=lv==='bridge'?.45:.34;seen=p.p|0;lastFixed=!!p.f;shownDone=!!p.d;particles=[];
  if(!p.d)el('finish').hidden=true;
  if(lv==='tunnel'&&p.h)hookTime=t-1;el('chapter').textContent=lv==='bridge'?tr().themes[s.info.theme]:tr().tunnel;
 }
 tgt=p;
 if(p.live&&!s.live)announce('');
 if(!p.live&&!p.d)announce(D().waitGame);
 s.live=!!p.live;s.v=p.v;s.light=!!p.L;
 if(lv==='tunnel'){if(p.h&&!s.hooked)hookTime=t;s.hooked=!!p.h;}
 s.entered=!!p.e;s.near=!!p.n;s.board=p.b;s.fixed=!!p.f;s.picked=p.p|0;
 if(!p.d&&s.done){s.done=false;shownDone=false;el('finish').hidden=true;}
 s.done=!!p.d;
}
function watchStep(dt){
 if(!tgt)return;
 const dx=tgt.x-s.x;
 if(Math.abs(dx)>4){s.x=tgt.x;}else{const nx=s.x+dx*Math.min(1,dt*9);s.roll+=(nx-s.x)*1.78;s.x=nx;}
 s.lift+=(tgt.lf-s.lift)*Math.min(1,dt*16);
 canvas.dataset.x=s.x.toFixed(2);
}
el('duo').onclick=()=>{location.href=TOGETHER;};
el('duo-close').onclick=()=>{el('duo-panel').hidden=true;};
el('cheer').onclick=()=>{if(!NET)return;NET.send('cheer',{r:'dad'});sound([[523,0,.1],[784,.1,.16]]);popRaw('❤️','➜','');};
el('help').onclick=()=>{if(!NET)return;NET.send('hint',{r:'dad'});sound([[670,0,.1]]);popRaw('💡','➜','');};
el('leave').onclick=async()=>{ // tata închide aventura; telefonul copilului trece singur pe joc singur
 if(!confirm(D().leaveAsk))return;
 try{NET&&NET.send('bye',{r:ROLE});}catch{}
 try{await call({op:'close',code:CODE,token:TOKEN});}catch{}
 location.href='/impreuna/';
};
window.addEventListener('pagehide',()=>{try{NET&&NET.send('bye',{r:ROLE});}catch{}});
// pornire: pe două telefoane doar cu ?cod=… și cu cheia pusă de pagina „Împreună”
(async()=>{
 if(!ROOM)return;
 el('duo').hidden=true;
 TOKEN=lsGet('cdt_room_'+CODE);
 if(!TOKEN){ROLE='solo';gate(D().gateKey,'/impreuna/?cod='+CODE);return;}
 el('start').hidden=true;
 for(let i=0;;i++){
  try{const v=await call({op:'get',code:CODE,token:TOKEN});if(v.role)ROLE=v.role==='host'?'dad':'kid';
   if(v.status==='closed'){STATUS='closed';return ended();}
   try{NET=await openNet(v.topic,onNet);}catch{netOk=false;}
   onView(v);break;}
  catch(e){if(e.status===404||e.status===403){ROLE='kid';STATUS='waiting';return ended();}netOk=false;ROLE=ROLE==='solo'?'kid':ROLE;drawPill();await new Promise(r=>setTimeout(r,Math.min(8000,1000*(i+1))));}
 }
 if(STATUS!=='waiting'&&ROLE==='kid')el('start').hidden=false;
 hiTimer=setInterval(()=>{NET&&NET.send('hi',{r:ROLE});drawPill();},3000);NET&&NET.send('hi',{r:ROLE});
 pingTimer=setInterval(ping,5000);
 window.addEventListener('online',ping);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)ping();});
})();
setInterval(drawPill,2000);

/* ---------- bucla ---------- */
world=sceneFor('tunnel');
syncLang();updateAlbum();el('album').hidden=!countFound('ro')&&!countFound('en');
function frame(now){
 const dt=Math.min(.045,(now-(last||now))/1000);last=now;t=now/1000;
 const left=touch.left.size||keys.has('ArrowLeft')||keys.has('KeyA');
 const right=touch.right.size||keys.has('ArrowRight')||keys.has('KeyD');
 let dir=Number(!!right)-Number(!!left);if(!dir&&now<nudge.until)dir=nudge.dir;
 if(dir)lastInput=now;
 const before=s.x;
 if(WATCH)watchStep(dt);else if(el('album-panel').hidden&&el('map').hidden)step(s,dir,dt);
 if(s.fixed&&!lastFixed){fixTime=t;announce(tr().fixed);sound([[392,0,.12],[523,.1,.16],[659,.2,.2]]);for(let i=0;i<14;i++)puff(rr(GAP_A,GAP_B),.05,'rgba(225,200,160,.85)');}lastFixed=s.fixed;
 if(s.level==='bridge'&&(s.picked&~seen)!==0){const fresh=s.picked&~seen;seen=s.picked;
  s.letters.forEach((e,j)=>{if(fresh&(1<<j)){if(!WATCH){addFound(s.lang,e.i);sayEntry(e,s.lang);}showPop(e);burst(s.info.at[j],2.15,['#ffd45c','#f08a2c','#fff6c0','#2aa69c']);sound([[660,0,.1],[880,.08,.12],[1175,.16,.18]]);}});updateAlbum();}
 if(s.live&&Math.abs(s.x-before)>1e-4&&t>smokeAt){smokeAt=t+.18;const f=facing();puff(s.x-f*1.25,.85,'rgba(200,200,210,.55)');
  if(s.hooked){const tx=s.level==='bridge'?s.x-2.66:s.x+2.61,tf=s.level==='bridge'?1:-1;puff(tx+tf*.72,1.35);}}
 const f=facing(),targetA=s.level==='bridge'?.45:(f>0?.34:.5);A+=(targetA-A)*Math.min(1,dt*2.5);
 const camT=s.level==='tunnel'&&s.hooked?s.x+.9:s.x+.2;cameraX+=(camT-cameraX)*Math.min(1,dt*(s.hooked?3:5));
 if(s.near&&!lastNear&&!s.hooked)sound([[590,0,.11],[790,.09,.13]]);lastNear=s.near;
 if(s.done&&!shownDone){shownDone=true;clearInput();el('controls').hidden=true;el('finish').hidden=false;const bridge=s.level==='bridge';
  if(WATCH){}else if(bridge){if(s.chapter+1>progress[s.lang]){progress[s.lang]=s.chapter+1;store.set('garaj-cap-'+s.lang,progress[s.lang]);}}
  else if(!WATCH){tunnelDone=true;store.set('garaj-pod-unlocked','1');}
  el('result-title').textContent=WATCH?D().watchDone:bridge?tr().bravo:tr().trainSaved;
  el('result-note').textContent=bridge?s.letters.map(e=>e.e+' '+e.l).join('   '):'🚂 ➜ 🌉';
  const last=bridge&&s.chapter+1>=chapterCount(lang);
  el('next').textContent=last?tr().map:tr().next;
  announce('');sound([[523,0,.22],[659,.12,.21],[784,.24,.22],[1047,.36,.36]]);}
 if(s.live&&!s.done&&!WATCH)sync();
 sendSnap(false);
 if(W&&H)drawScene(dt);
 requestAnimationFrame(frame);
}
sync();requestAnimationFrame(frame);
}
