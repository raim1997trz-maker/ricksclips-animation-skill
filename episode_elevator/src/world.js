// Roblox-style (original) world kit: batched plastic parts, characters, sets.
import * as THREE from './three.module.js';
import {RoundedBoxGeometry} from './jsm/geometries/RoundedBoxGeometry.js';
export function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ---------- textures ----------
export function studTex(rep){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,64,64);g.fillStyle='rgba(0,0,0,.06)';g.fillRect(0,0,64,2);g.fillRect(0,0,2,64);
  g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(32,32,13,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.09)';g.lineWidth=3;g.beginPath();g.arc(33,34,13,0,7);g.stroke();
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(rep,rep);t.anisotropy=4;return t}
export function gridTex(rep,bg='#1b1d24',line='#8a8fa0'){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,64,64);g.strokeStyle=line;g.lineWidth=2;g.strokeRect(1,1,62,62);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);return t}
export function textTex(lines,{w=512,h=128,bg='#ffd23f',fg='#b3261e',font='900 48px DejaVu Sans',border,stroke}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}if(border){g.lineWidth=10;g.strokeStyle=border;g.strokeRect(5,5,w-10,h-10)}
  g.font=font;g.textAlign='center';g.textBaseline='middle';const L=Array.isArray(lines)?lines:[lines];const fs=parseInt(font.match(/(\d+)px/)[1]);
  L.forEach((s,i)=>{const y=h/2+(i-(L.length-1)/2)*fs*1.15;if(stroke){g.lineWidth=stroke[1];g.strokeStyle=stroke[0];g.strokeText(s,w/2,y)}g.fillStyle=fg;g.fillText(s,w/2,y)});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// ---------- batching ----------
const GEO={rbox:new RoundedBoxGeometry(1,1,1,2,.12),box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(.5,.5,1,20),sph:new THREE.IcosahedronGeometry(.5,2),cone:new THREE.ConeGeometry(.5,1,12),
  wedge:(()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.lineTo(-.5,0);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,-.5,-.5);return g})()};
export class Batch{
  constructor(scene){this.scene=scene;this.lists={}}
  add(kind,mat,x,y,z,sx,sy,sz,color,ry=0,rx=0,rz=0){const k=kind+'|'+mat;(this.lists[k]||(this.lists[k]=[])).push([x,y,z,sx,sy,sz,color,ry,rx,rz])}
  build(){for(const k of Object.keys(this.lists)){const [kind,mat]=k.split('|');if(kind!=='box'||mat==='neon')continue;const sm=this.lists[k].filter(a=>Math.max(a[3],a[4],a[5])<=3.2&&Math.min(a[3],a[4],a[5])>=.05);if(!sm.length)continue;this.lists[k]=this.lists[k].filter(a=>!sm.includes(a));(this.lists['rbox|'+mat]||(this.lists['rbox|'+mat]=[])).push(...sm)}
    const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),C=new THREE.Color();const out=[];
    for(const k in this.lists){const [kind,mat]=k.split('|');const L=this.lists[k];
      let m;if(mat==='neon')m=new THREE.MeshBasicMaterial({});else if(mat==='glass')m=new THREE.MeshStandardMaterial({roughness:.08,metalness:.35});
      else if(mat==='glow')m=new THREE.MeshStandardMaterial({roughness:.4,emissive:'#ffe9a8',emissiveIntensity:.8});else m=new THREE.MeshStandardMaterial({roughness:.5});
      const im=new THREE.InstancedMesh(GEO[kind],m,L.length);im.castShadow=mat!=='neon';im.receiveShadow=true;
      L.forEach((a,i)=>{P.set(a[0],a[1],a[2]);E.set(a[8],a[7],a[9]);Q.setFromEuler(E);S.set(a[3],a[4],a[5]);M.compose(P,Q,S);im.setMatrixAt(i,M);im.setColorAt(i,C.set(a[6]))});
      this.scene.add(im);out.push(im)}
    this.lists={};return out}
}

// ---------- prop builders (all go into a batch; local frame = (ox,oz,ry)) ----------
export function Kit(B,scene){
  const K={};
  // transform helper for local coords
  function T(ox,oz,ry){const c=Math.cos(ry),s=Math.sin(ry);return(x,z)=>[ox+x*c+z*s,oz-x*s+z*c]}
  K.part=(x,y,z,sx,sy,sz,col,ry=0,mat='p')=>B.add('box',mat,x,y,z,sx,sy,sz,col,ry);
  K.tree=(x,z,s=1,kind=0,r=Math.random)=>{if(kind===0){B.add('cyl','p',x,1.2*s,z,.45*s,2.4*s,.45*s,'#7a4b2a');
      const g=['#3fae4a','#48b84f','#3a9f45'][Math.floor(r()*3)];B.add('sph','p',x,3.1*s,z,2.6*s,2.3*s,2.6*s,g);B.add('sph','p',x+.6*s,3.8*s,z-.3*s,1.8*s,1.6*s,1.8*s,g);B.add('sph','p',x-.7*s,3.5*s,z+.4*s,1.7*s,1.5*s,1.7*s,g)}
    else{B.add('cyl','p',x,.7*s,z,.35*s,1.4*s,.35*s,'#6a4026');B.add('cone','p',x,2.2*s,z,2.4*s,2.2*s,2.4*s,'#2f8a42');B.add('cone','p',x,3.4*s,z,1.8*s,1.8*s,1.8*s,'#35964a');B.add('cone','p',x,4.4*s,z,1.2*s,1.4*s,1.2*s,'#3aa050')}};
  K.bush=(x,z,s=1)=>B.add('sph','p',x,.45*s,z,1.3*s,1*s,1.3*s,'#4cbf52');
  K.flowers=(x,z,w,d,r)=>{B.add('box','p',x,.12,z,w,.24,d,'#6b4226');const cols=['#ff5a8a','#ffd23f','#ff8a3a','#c06bff','#ffffff'];for(let i=0;i<w*d*2;i++)B.add('sph','p',x-w/2+r()*w,.32,z-d/2+r()*d,.22,.22,.22,cols[i%5])};
  K.lamp=(x,z)=>{B.add('cyl','p',x,1.75,z,.16,3.5,.16,'#3a3d45');B.add('box','p',x,3.55,z,.5,.15,.5,'#3a3d45');B.add('box','glow',x,3.35,z,.4,.3,.4,'#fff6c0')};
  K.bench=(x,z,ry=0)=>{const t=T(x,z,ry);const [a,b]=t(0,0);B.add('box','p',a,.55,b,2,.12,.6,'#9a6a3a',ry);const [c,d]=t(0,-.28);B.add('box','p',c,.9,d,2,.5,.1,'#9a6a3a',ry);[-.85,.85].forEach(q=>{const [e,f]=t(q,0);B.add('box','p',e,.27,f,.12,.55,.5,'#333',ry)})};
  K.trash=(x,z)=>{B.add('cyl','p',x,.5,z,.6,1,.6,'#2f7a4a');B.add('cyl','p',x,1.03,z,.66,.08,.66,'#24603a')};
  K.hydrant=(x,z)=>{B.add('cyl','p',x,.4,z,.35,.8,.35,'#e33b2e');B.add('sph','p',x,.82,z,.36,.3,.36,'#e33b2e');B.add('cyl','p',x,.5,z,.55,.12,.12,'#c22a20',0,0,Math.PI/2)};
  K.mailbox=(x,z,ry=0)=>{B.add('box','p',x,.55,z,.1,1.1,.1,'#555');B.add('box','p',x,1.2,z,.4,.35,.6,'#2a6cff',ry);B.add('box','p',x+.22,1.3,z,.04,.25,.08,'#ff3b3b',ry)};
  K.fence=(x0,z0,x1,z1,col='#ffffff')=>{const L=Math.hypot(x1-x0,z1-z0),ry=-Math.atan2(z1-z0,x1-x0),n=Math.floor(L/.5);
    for(let i=0;i<=n;i++){const u=i/n;B.add('box','p',x0+(x1-x0)*u,.45,z0+(z1-z0)*u,.14,.9,.14,col,ry)}
    B.add('box','p',(x0+x1)/2,.65,(z0+z1)/2,L,.1,.06,col,ry);B.add('box','p',(x0+x1)/2,.3,(z0+z1)/2,L,.1,.06,col,ry)};
  K.car=(x,z,ry,col)=>{const t=T(x,z,ry);const p=(lx,y,lz,sx,sy,sz,c,k='box',m='p',rx=0,rz=0)=>{const [a,b]=t(lx,lz);B.add(k,m,a,y,b,sx,sy,sz,c,ry,rx,rz)};
    p(0,.7,0,3.4,.8,1.6,col);p(-.2,1.45,0,1.8,.7,1.45,'#9fd0ff','box','glass');p(-.2,1.83,0,1.85,.06,1.5,col);p(1.72,.75,.5,.05,.2,.3,'#fff6c0','box','glow');p(1.72,.75,-.5,.05,.2,.3,'#fff6c0','box','glow');p(-1.72,.75,.5,.05,.2,.3,'#ff3b3b','box','neon');p(-1.72,.75,-.5,.05,.2,.3,'#ff3b3b','box','neon');
    [[-1.1,.8],[1.1,.8],[-1.1,-.8],[1.1,-.8]].forEach(([a,b])=>{const [u,v]=t(a,b);B.add('cyl','p',u,.35,v,.7,.25,.7,'#1d1d1d',ry,Math.PI/2)})};
  K.house=(x,z,ry,o={})=>{const t=T(x,z,ry);const w=o.w||7,d=o.d||6,h=o.h||4.2,wall=o.wall||'#ffd9a0',roof=o.roof||'#c0463a',trim='#ffffff';
    const p=(lx,y,lz,sx,sy,sz,c,k='box',m='p',dry=0)=>{const [a,b]=t(lx,lz);B.add(k,m,a,y,b,sx,sy,sz,c,ry+dry)};
    p(0,.15,0,w+.4,.3,d+.4,'#c9c3b5');p(0,h/2+.3,0,w,h,d,wall);
    // gable roof (wedge) + overhang
    p(0,h+.3+1.3,0,w+.8,2.6,d+.8,roof,'wedge','p',Math.PI/2);
    // windows front/back with frames
    for(const fz of [d/2+.03,-d/2-.03])for(const fx of [-w/4-.3,w/4+.3]){p(fx,h*.55+.3,fz,1.3,1.1,.08,'#2c4a7a','box','glass');p(fx,h*.55+.3,fz*1.001,1.45,.12,.1,trim);p(fx,h*.55+.3+.6,fz,1.5,.12,.12,trim);p(fx,h*.55+.3,fz,.08,1.1,.1,trim)}
    p(0,1.25,d/2+.04,1.1,1.9,.1,o.door||'#6b4226');p(.38,1.2,d/2+.1,.1,.1,.1,'#ffd23f');p(0,.4,d/2+.6,1.6,.2,1,'#bbbbbb');
    p(w/3,h+1.9,-d/5,.7,1.8,.7,'#8a5a4a');
    if(o.garage){p(w/2+1.8,1.3,0,3.4,2.6,d-.6,wall);p(w/2+1.8,2.75,0,3.6,.3,d-.4,roof);p(w/2+1.8,1.1,d/2-.26,2.6,2,.1,'#e8e8e8')}
    if(o.yard!==false){const yd=o.yd||4;const c1=t(-w/2-1,d/2+yd),c2=t(w/2+1+(o.garage?3.6:0),d/2+yd),c3=t(-w/2-1,d/2+.2),c4=t(w/2+1+(o.garage?3.6:0),d/2+.2);
      K.fence(c3[0],c3[1],c1[0],c1[1]);K.fence(c4[0],c4[1],c2[0],c2[1]);const m1=t(-w/2-1,d/2+yd),m2=t(-.9,d/2+yd),m3=t(.9,d/2+yd);K.fence(m1[0],m1[1],m2[0],m2[1]);K.fence(m3[0],m3[1],c2[0],c2[1]);
      const mb=t(1.4,d/2+yd+.4);K.mailbox(mb[0],mb[1],ry);const b1=t(-w/2+.6,d/2+.9),b2=t(w/2-.6,d/2+.9);K.bush(b1[0],b1[1],.9);K.bush(b2[0],b2[1],.9);
      const pth=t(0,d/2+yd/2+.5);B.add('box','p',pth[0],.06,pth[1],1.2,.08,yd-.6,'#d8d0c0',ry)}};
  K.shop=(x,z,ry,o)=>{const t=T(x,z,ry);const w=o.w||8,d=o.d||6,h=o.h||5;const p=(lx,y,lz,sx,sy,sz,c,k='box',m='p')=>{const [a,b]=t(lx,lz);B.add(k,m,a,y,b,sx,sy,sz,c,ry)};
    p(0,h/2,0,w,h,d,o.wall);p(0,h+.2,0,w+.3,.4,d+.3,o.trim||'#ffffff');p(0,1.6,d/2+.03,w-1.6,2.4,.08,'#8ec8ff','box','glass');p(0,.3,d/2+.05,w-1.4,.6,.1,o.trim||'#ffffff');
    p(-w/2+1.3,1.4,d/2+.06,1.2,2.2,.1,'#ffffff');
    for(let i=0;i<Math.floor(w/1);i++)p(-w/2+.5+i,3.25,d/2+.6,1,.15,1.3,i%2?o.awn:'#ffffff');
    for(let i=0;i<4;i++)p(-w/3+i*w/4.5,h*.78,d/2+.04,1.1,.9,.08,'#2c4a7a','box','glass');
    const sg=new THREE.Mesh(new THREE.PlaneGeometry(w*.7,1),new THREE.MeshBasicMaterial({map:textTex(o.name,{w:640,h:128,bg:o.signBg||'#ffffff',fg:o.signFg||'#222',font:'900 70px DejaVu Sans',border:o.signFg||'#222'})}));
    const sp=t(0,d/2+.08);sg.position.set(sp[0],h-.7,sp[1]);sg.rotation.y=ry;scene.add(sg);
    if(o.prop==='pizza'){const pp=t(0,d/2+.2);B.add('cyl','p',pp[0],h+1.2,pp[1],2,.2,2,'#f2b14a',ry,Math.PI/2);B.add('cyl','p',pp[0],h+1.2,pp[1]+.05,1.6,.22,1.6,'#e0452e',ry,Math.PI/2)}
    if(o.prop==='cone'){const pp=t(0,0);B.add('cone','p',pp[0],h+1.2,pp[1],1,2,1,'#e0a050',0,Math.PI);B.add('sph','p',pp[0],h+2.4,pp[1],1.3,1.3,1.3,'#ffb3d0')}
    if(o.prop==='cup'){const pp=t(0,0);B.add('cyl','p',pp[0],h+1.1,pp[1],1.2,1.6,1.2,'#ffffff');B.add('cyl','p',pp[0],h+1.95,pp[1],1.25,.2,1.25,'#6b4226')}
    if(o.prop==='paw'){const pp=t(0,0);B.add('sph','p',pp[0],h+1,pp[1],1.4,1.4,.4,'#ffb36b')}
    if(o.tables){for(const s of [-1,1]){const q=t(s*w/3,d/2+2.2);B.add('cyl','p',q[0],.75,q[1],1.1,.08,1.1,'#ffffff');B.add('cyl','p',q[0],.38,q[1],.1,.75,.1,'#888');B.add('cyl','p',q[0],2.3,q[1],.08,3,.08,'#ddd');B.add('cone','p',q[0],3.6,q[1],2.4,.6,2.4,s>0?o.awn:'#ffffff')}}};
  K.apartment=(x,z,ry,w,d,h,col,roof)=>{const t=T(x,z,ry);const p=(lx,y,lz,sx,sy,sz,c,m='p')=>{const [a,b]=t(lx,lz);B.add('box',m,a,y,b,sx,sy,sz,c,ry)};
    p(0,h/2,0,w,h,d,col);p(0,h+.2,0,w+.4,.4,d+.4,roof);for(let fy=1.6;fy<h-.8;fy+=1.8)for(let fx=-w/2+1;fx<=w/2-1;fx+=1.6){p(fx,fy,d/2+.03,.9,.9,.08,'#2c4a7a','glass');p(fx,fy-.55,d/2+.08,1.1,.1,.2,'#ffffff')}
    p(0,1,d/2+.04,1.2,2,.1,'#6b4226');p(w/4,h+.8,0,1.2,1,1.2,'#9aa3b4')};
  K.playground=(x,z)=>{B.add('box','p',x,.06,z,11,.12,8,'#f2d39a');
    // slide tower
    B.add('box','p',x-3,1.6,z-1.5,2,.2,2,'#ff5a4a');[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>B.add('cyl','p',x-3+a*.9,1.1,z-1.5+b*.9,.14,2.2,.14,'#2a6cff'));
    B.add('box','p',x-3,2.6,z-1.5,2.1,.15,2.1,'#ffd23f');[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>B.add('cyl','p',x-3+a*.9,2.1,z-1.5+b*.9,.1,1,.1,'#2a6cff'));
    B.add('box','p',x-.9,.95,z-1.5,3.2,.12,1.1,'#3fd07a',0,0,-.55);
    for(let i=0;i<5;i++)B.add('box','p',x-4.25,.3+i*.32,z-1.5,.4,.08,1,'#ff5a4a');
    // seesaw
    B.add('box','p',x+3,.35,z+2,.3,.6,.3,'#888');B.add('box','p',x+3,.62,z+2,4,.14,.4,'#c06bff',0,0,.12);
    // trampoline
    B.add('cyl','p',x+2.6,.45,z-2,2.6,.1,2.6,'#2a6cff');B.add('cyl','p',x+2.6,.52,z-2,2.2,.04,2.2,'#111');
    // sandbox
    B.add('box','p',x-2.5,.15,z+2.4,3,.3,2.4,'#c9a060');B.add('box','p',x-2.5,.2,z+2.4,2.6,.3,2,'#f0dca0');B.add('cone','p',x-2.2,.5,z+2.2,.6,.5,.6,'#ff5a4a')};
  K.pond=(x,z,r)=>{B.add('cyl','p',x,.04,z,r*2+.6,.1,r*2+.6,'#9a9a8a');const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.1,32),new THREE.MeshStandardMaterial({color:'#4cb6ff',roughness:.05,emissive:'#1a5a90',emissiveIntensity:.3}));m.position.set(x,.08,z);scene.add(m);
    for(let i=0;i<3;i++)B.add('cyl','p',x-r/2+i*r/2,.14,z+(i%2?.6:-.5),.7,.04,.7,'#3fae4a')};
  K.billboard=(x,z,ry,text)=>{const t=T(x,z,ry);[-2.5,2.5].forEach(a=>{const [u,v]=t(a,0);B.add('box','p',u,3,v,.3,6,.3,'#777')});const s=new THREE.Mesh(new THREE.PlaneGeometry(8,3.2),new THREE.MeshBasicMaterial({map:textTex(text,{w:800,h:320,bg:'#2a6cff',fg:'#ffffff',font:'900 92px DejaVu Sans',border:'#ffd23f',stroke:['#123a9a',10]}),side:THREE.DoubleSide}));
    const [u,v]=t(0,.2);s.position.set(u,6.6,v);s.rotation.y=ry;scene.add(s)};
  K.obbyTower=(x,z)=>{const cols=['#ff3b3b','#ffd23f','#3fd07a','#2a9dff','#c06bff','#ff8a3a'];for(let i=0;i<26;i++){const a=i*.62,r=5;B.add('box',i%4===3?'neon':'p',x+Math.cos(a)*r,1+i*1.25,z+Math.sin(a)*r,2.2,.5,2.2,cols[i%6],-a)}
    B.add('cyl','p',x,16,z,1.4,32,1.4,'#ffffff');B.add('box','neon',x,33,z,4,.6,4,'#ffd23f')};
  K.tycoon=(x,z)=>{B.add('box','p',x,.2,z,16,.4,10,'#555b66');B.add('box','p',x-5,3,z-3,5,5.6,4,'#9aa3b4');B.add('box','p',x-5,6.2,z-3,5.4,.6,4.4,'#ff8a3a');
    for(let i=0;i<5;i++)B.add('box','p',x-2.4+i*2.2,1,z+1,2.2,.5,1.6,'#2b2b33');for(let i=0;i<3;i++){B.add('box','p',x-1+i*3,3.4,z+1,1.2,1.6,1.2,'#e0e0e0');B.add('cyl','p',x-1+i*3,2.4,z+1,.5,.6,.5,'#777');B.add('box','neon',x-1+i*3,1.4,z+1,.35,.35,.35,'#3fd07a')}
    B.add('box','p',x+6.2,1.2,z+1,2,2,2,'#ffd23f');B.add('cyl','p',x+5,4,z-3.5,1.3,8,1.3,'#777')};
  K.gas=(x,z)=>{B.add('box','p',x,.08,z,14,.16,10,'#8a8d95');B.add('box','p',x,4.6,z,10,.5,7,'#ffffff');B.add('box','p',x,4.2,z,10.2,.3,7.2,'#ff3b3b');[[-3,-2],[3,-2],[-3,2],[3,2]].forEach(([a,b])=>B.add('box','p',x+a,2.3,z+b,.4,4.2,.4,'#dddddd'));
    [-2,2].forEach(a=>{B.add('box','p',x+a,.9,z,.8,1.6,.6,'#ff3b3b');B.add('box','p',x+a,1.3,z+.32,.5,.4,.05,'#2c4a7a','glass')});B.add('box','p',x,1.6,z-6.5,7,3,4,'#f4f1e8');B.add('box','p',x,1.4,z-4.48,5,1.8,.08,'#8ec8ff','glass')};
  K.fireStation=(x,z,ry)=>{const t=T(x,z,ry);const p=(lx,y,lz,sx,sy,sz,c,m='p')=>{const [a,b]=t(lx,lz);B.add('box',m,a,y,b,sx,sy,sz,c,ry)};
    p(0,3,0,12,6,8,'#c0392b');p(0,6.2,0,12.4,.4,8.4,'#ffffff');[-3,3].forEach(a=>p(a,1.8,4.03,4,3.4,.1,'#e8e8e8'));for(let i=0;i<4;i++)p(-4.5+i*3,4.8,4.03,1.2,1,.08,'#2c4a7a','glass');p(4,8,0,2,4,2,'#c0392b');
    const s=new THREE.Mesh(new THREE.PlaneGeometry(6,.9),new THREE.MeshBasicMaterial({map:textTex('FIRE STATION',{w:640,h:96,bg:'#ffffff',fg:'#c0392b',font:'900 64px DejaVu Sans'})}));const [u,v]=t(0,4.06);s.position.set(u,5.6,v);s.rotation.y=ry;scene.add(s)};
  K.busStop=(x,z,ry)=>{const t=T(x,z,ry);const p=(lx,y,lz,sx,sy,sz,c,m='p')=>{const [a,b]=t(lx,lz);B.add('box',m,a,y,b,sx,sy,sz,c,ry)};
    p(0,2.4,0,3.4,.15,1.4,'#2a6cff');p(-1.6,1.2,-.6,.12,2.4,.12,'#ccc');p(1.6,1.2,-.6,.12,2.4,.12,'#ccc');p(0,1.3,-.65,3.2,1.8,.06,'#bfe4ff','glass');p(0,.5,-.3,2.6,.12,.5,'#9a6a3a')};
  K.traffic=(x,z,ry)=>{B.add('cyl','p',x,2,z,.16,4,.16,'#3a3d45');B.add('box','p',x,4.2,z,.5,1.4,.5,'#222',ry);['#ff3b3b','#ffd23f','#3fd07a'].forEach((c,i)=>B.add('sph','neon',x+Math.sin(ry)*.26,4.6-i*.42,z+Math.cos(ry)*.26,.3,.3,.1,c))};
  K.cloud=(x,y,z,s,r)=>{const g=new THREE.Group();const m=new THREE.MeshBasicMaterial({color:'#ffffff',fog:false});for(let i=0;i<5;i++){const b=new THREE.Mesh(GEO.sph,m);b.scale.set((2+r()*2)*s,(1.2+r())*s,(2+r()*1.5)*s);b.position.set((i-2)*1.6*s,r()*.6*s,r()*1.2*s);g.add(b)}g.position.set(x,y,z);scene.add(g);return g};
  return K;
}

// ---------- avatars ----------
const FACE={calm:{eyes:'dot',mouth:'smile'},happy:{eyes:'happy',mouth:'grin'},shock:{eyes:'wide',mouth:'o'},worry:{eyes:'dot',brows:'worry',mouth:'frown'},
  sad:{eyes:'half',brows:'worry',mouth:'frown'},sleep:{eyes:'closed',mouth:'flat'},det:{eyes:'dot',brows:'angry',mouth:'flat'},scream:{eyes:'wide',brows:'up',mouth:'scream'},
  smirk:{eyes:'half',brows:'flat',mouth:'smirk'},soft:{eyes:'dot',brows:'worry',mouth:'smile'},flat:{eyes:'half',mouth:'flat'},
  eyeless:{eyes:'none',mouth:'grin'},blank:{eyes:'none',mouth:'none'},stare:{eyes:'wide',mouth:'smile'}};
function faceTex(spec,skin,lashes,blush,EC='#1d1d1d'){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle=skin;g.fillRect(0,0,512,128);const cx=256;
  if(blush){g.fillStyle='rgba(255,120,140,.35)';g.beginPath();g.ellipse(cx-46,80,12,7,0,0,7);g.ellipse(cx+46,80,12,7,0,0,7);g.fill()}
  g.fillStyle='#1d1d1d';g.strokeStyle='#1d1d1d';g.lineCap='round';const e=spec.eyes||'dot';
  const eye=(x,y,rx,ry)=>{g.fillStyle=EC;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+rx*.35,y-ry*.4,Math.max(2,rx*.38),0,7);g.fill()};
  if(e==='dot'){eye(cx-26,52,9,13);eye(cx+26,52,9,13)}
  if(e==='wide'){eye(cx-26,50,12,15);eye(cx+26,50,12,15)}
  if(e==='closed'){g.lineWidth=6;g.beginPath();g.moveTo(cx-38,54);g.lineTo(cx-14,54);g.moveTo(cx+14,54);g.lineTo(cx+38,54);g.stroke()}
  if(e==='happy'){g.lineWidth=6;g.beginPath();g.arc(cx-26,58,11,Math.PI*1.1,Math.PI*1.9);g.stroke();g.beginPath();g.arc(cx+26,58,11,Math.PI*1.1,Math.PI*1.9);g.stroke()}
  if(e==='half'){eye(cx-26,56,9,8);eye(cx+26,56,9,8);g.lineWidth=5;g.strokeStyle='#1d1d1d';g.beginPath();g.moveTo(cx-38,48);g.lineTo(cx-14,48);g.moveTo(cx+14,48);g.lineTo(cx+38,48);g.stroke()}
  g.strokeStyle='#1d1d1d';g.fillStyle='#1d1d1d';
  if(lashes&&e!=='closed'&&e!=='happy'){g.lineWidth=4;g.beginPath();g.moveTo(cx-36,42);g.lineTo(cx-42,36);g.moveTo(cx+36,42);g.lineTo(cx+42,36);g.stroke()}
  g.lineWidth=6;const b=spec.brows;
  if(b==='worry'){g.beginPath();g.moveTo(cx-40,36);g.lineTo(cx-16,28);g.moveTo(cx+16,28);g.lineTo(cx+40,36);g.stroke()}
  if(b==='angry'){g.beginPath();g.moveTo(cx-40,30);g.lineTo(cx-14,38);g.moveTo(cx+14,38);g.lineTo(cx+40,30);g.stroke()}
  if(b==='up'){g.beginPath();g.moveTo(cx-38,26);g.lineTo(cx-16,24);g.moveTo(cx+16,24);g.lineTo(cx+38,26);g.stroke()}
  if(b==='flat'){g.beginPath();g.moveTo(cx-38,33);g.lineTo(cx-16,33);g.moveTo(cx+16,33);g.lineTo(cx+38,33);g.stroke()}
  const m=spec.mouth||'smile';
  if(m==='smile'){g.beginPath();g.moveTo(cx-14,86);g.quadraticCurveTo(cx,96,cx+14,86);g.stroke()}
  if(m==='grin'){g.fillStyle='#fff';g.beginPath();g.moveTo(cx-20,80);g.quadraticCurveTo(cx,104,cx+20,80);g.closePath();g.fill();g.lineWidth=5;g.stroke()}
  if(m==='flat'){g.beginPath();g.moveTo(cx-14,90);g.lineTo(cx+14,90);g.stroke()}
  if(m==='frown'){g.beginPath();g.moveTo(cx-16,96);g.quadraticCurveTo(cx,84,cx+16,96);g.stroke()}
  if(m==='smirk'){g.beginPath();g.moveTo(cx-12,92);g.quadraticCurveTo(cx+6,94,cx+18,84);g.stroke()}
  if(m==='open'){g.fillStyle='#5a1414';g.beginPath();g.ellipse(cx,90,13,10,0,0,7);g.fill()}
  if(m==='o'){g.fillStyle='#5a1414';g.beginPath();g.ellipse(cx,92,12,16,0,0,7);g.fill()}
  if(m==='scream'){g.fillStyle='#5a1414';g.beginPath();g.ellipse(cx,94,20,20,0,0,7);g.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function shirtTex(o){const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');g.fillStyle=o.shirt;g.fillRect(0,0,256,256);
  if(o.design==='hoodie'){g.fillStyle='rgba(0,0,0,.14)';g.fillRect(56,160,144,70);g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=4;g.strokeRect(56,160,144,70);
    g.strokeStyle='#ffffff';g.lineWidth=6;g.beginPath();g.moveTo(108,10);g.lineTo(100,80);g.moveTo(148,10);g.lineTo(156,80);g.stroke();
    g.fillStyle='#ffd23f';g.beginPath();g.moveTo(140,70);g.lineTo(112,122);g.lineTo(132,122);g.lineTo(118,156);g.lineTo(150,108);g.lineTo(130,108);g.lineTo(142,70);g.fill()}
  if(o.design==='jacket'){g.fillStyle='rgba(255,255,255,.85)';g.fillRect(124,0,8,256);g.fillStyle='rgba(0,0,0,.15)';g.fillRect(0,0,256,26);
    g.fillStyle='#ffe066';const st=(x,y,r)=>{g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.fill()};st(184,92,30)}
  if(o.design==='apron'){g.fillStyle='#ffffff';g.fillRect(48,90,160,166);g.fillStyle='#e33b2e';g.font='900 40px DejaVu Sans';g.textAlign='center';g.fillText('HOT',128,150);g.fillText('DOGS',128,196)}
  if(o.design==='bell'){g.fillStyle='#ffd23f';for(const x of [92,164])for(let y=40;y<230;y+=48){g.beginPath();g.arc(x,y,10,0,7);g.fill()}g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,0,256,22);g.fillStyle='#ffd23f';g.fillRect(0,236,256,20)}
  if(o.design==='chef'){g.fillStyle='rgba(0,0,0,.25)';for(const x of [100,156])for(let y=50;y<220;y+=50){g.beginPath();g.arc(x,y,9,0,7);g.fill()}g.fillStyle='#e33b2e';g.fillRect(70,0,116,18)}
  if(o.design==='tee'){g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(128,120,46,0,7);g.fill();g.fillStyle=o.shirt;g.beginPath();g.arc(128,120,28,0,7);g.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function nameTag(name,col='#ffffff'){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.font='900 52px DejaVu Sans';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=9;g.strokeStyle='rgba(0,0,0,.75)';g.strokeText(name,256,50);g.fillStyle=col;g.fillText(name,256,50);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthWrite:false,transparent:true}));s.scale.set(1.9,.36,1);return s}
export function makeAvatar(scene,o){
  const skin=o.skin||'#f2c79c',lash=!!o.lashes;const tex={};
  for(const k in FACE){tex[k]=faceTex(FACE[k],skin,lash,o.blush,o.eyeCol);tex[k+'_t']=faceTex({...FACE[k],mouth:k==='scream'?'scream':'open'},skin,lash,o.blush,o.eyeCol)}
  const M=c=>new THREE.MeshStandardMaterial({color:c,roughness:.45});
  const skinM=M(skin),shirtM=M(o.shirt),pantsM=M(o.pants),shoeM=M(o.shoes||'#f4f4f4');
  const shirtFront=new THREE.MeshStandardMaterial({map:shirtTex(o),roughness:.45});
  const headSide=new THREE.MeshStandardMaterial({map:tex.calm,roughness:.4});
  const root=new THREE.Group();scene.add(root);
  const piv=(x,y,z,p=root)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
  const bx=(w,h,d,m,x,y,z,p)=>{const b=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(w,h,d)*.16),m);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;p.add(b);return b};
  const legL=piv(-.2,.8,0),legR=piv(.2,.8,0);
  for(const L of [legL,legR]){bx(.39,.66,.4,pantsM,0,-.33,0,L);bx(.41,.16,.46,shoeM,0,-.72,.03,L)}
  const torso=piv(0,1.2,0);bx(.8,.8,.4,[shirtM,shirtM,shirtM,shirtM,shirtFront,shirtM],0,0,0,torso);
  if(o.belt)bx(.82,.08,.42,M(o.belt),0,-.38,0,torso);
  if(o.backpack){bx(.6,.6,.22,M(o.backpack),0,.02,-.31,torso);bx(.5,.24,.1,M('#ffffff'),0,-.1,-.43,torso)}
  const armL=piv(-.6,1.55,0),armR=piv(.6,1.55,0);
  for(const A of [armL,armR]){bx(.39,.56,.4,shirtM,0,-.23,0,A);bx(.37,.26,.37,skinM,0,-.66,0,A)}
  const head=piv(0,1.62,0);const hm=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.5,32,1,false,Math.PI),[headSide,skinM,skinM]);hm.position.y=.26;hm.castShadow=true;head.add(hm);
  const neck=bx(.22,.06,.22,skinM,0,.0,0,head);
  let cap=null;
  if(o.cap){cap=piv(0,0,0,head);const c=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.16,32),M(o.cap));c.position.y=.55;c.castShadow=true;cap.add(c);bx(.38,.05,.3,M(o.cap),0,.49,.29,cap);
    const em=new THREE.Mesh(new THREE.CircleGeometry(.06,16),new THREE.MeshBasicMaterial({color:'#ffd23f'}));em.position.set(0,.56,.302);cap.add(em);bx(.6,.12,.16,M(o.hairUnder||'#5a3a1a'),0,.42,-.2,head)}
  if(o.pillbox){const c=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.2,24),M(o.pillbox));c.position.set(.05,.6,0);c.rotation.z=-.15;c.castShadow=true;head.add(c);const b=new THREE.Mesh(new THREE.CylinderGeometry(.225,.225,.05,24),M('#ffd23f'));b.position.set(.05,.53,0);b.rotation.z=-.15;head.add(b)}
  if(o.chef){const c=new THREE.Mesh(new THREE.CylinderGeometry(.34,.28,.55,24),M('#ffffff'));c.position.y=.78;c.castShadow=true;head.add(c);const p=new THREE.Mesh(new THREE.IcosahedronGeometry(.4,2),M('#ffffff'));p.scale.set(1,.6,1);p.position.y=1.1;head.add(p)}
  const hp=[];if(o.hair){const H=M(o.hair);const h=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.22,32),H);h.position.y=.54;head.add(h);
    hp.push(h,bx(.62,.5,.2,H,0,.33,-.23,head),bx(.13,.42,.48,H,-.28,.36,-.02,head),bx(.13,.42,.48,H,.28,.36,-.02,head),bx(.5,.1,.12,H,-.08,.46,.26,head));
    if(o.ponytail){const p=bx(.2,.5,.2,H,0,.3,-.38,head);p.rotation.x=-.3}}
  if(o.phones){const P=M(o.phones);bx(.08,.22,.22,P,-.32,.28,0,head);bx(.08,.22,.22,P,.32,.28,0,head);bx(.7,.06,.08,P,0,.66,0,head)}
  if(o.clip){const s=new THREE.Mesh(new THREE.OctahedronGeometry(.07),new THREE.MeshBasicMaterial({color:'#ffe066'}));s.position.set(.22,.56,.18);head.add(s)}
  const tag=o.name?nameTag(o.name,o.tagCol):null;if(tag){tag.position.set(0,2.55,0);root.add(tag)}
  root.visible=false;
  return{root,legL,legR,torso,armL,armR,head,headSide,tex,cap,tag,hp,sp:o.sp,face:'calm'};
}
