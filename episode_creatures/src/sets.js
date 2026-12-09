
// ================= HUB (x=0) =================
const DCOL=['#c8ccd6','#ff5a8a','#bfe4ff','#6adf6a','#4cb6ff','#c06bff','#ffd23f','#3fd07a'];
const HR=13;const DOORS=[];
{const gt=gridTex(70,'#2e3140','#4a4e66');const fl=new THREE.Mesh(new THREE.PlaneGeometry(140,140),new THREE.MeshStandardMaterial({map:gt,roughness:.35,metalness:.1}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;scene.add(fl);
 box(1.1,1.0,.9,'#22242e',0,.5,0);box(1.3,.1,1.1,'#3a2a4a',0,1.02,0);
 for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8,x=Math.sin(a)*HR,z=Math.cos(a)*HR;const g=grp(x,0,z);g.rotation.y=a+Math.PI;
   const gm=plastic(DCOL[i],{emissive:DCOL[i],emissiveIntensity:.9});
   box(.35,4.4,.35,gm,-1.45,2.2,0,g);box(.35,4.4,.35,gm,1.45,2.2,0,g);box(3.25,.35,.35,gm,0,4.4,0,g);box(3.6,.2,1.2,'#22242e',0,.1,0,g);
   const c=document.createElement('canvas');c.width=128;c.height=256;const q=c.getContext('2d');const gr=q.createRadialGradient(64,150,10,64,128,150);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,DCOL[i]);gr.addColorStop(1,'#05050a');q.fillStyle=gr;q.fillRect(0,0,128,256);
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const inner=new THREE.Mesh(new THREE.PlaneGeometry(2.6,4.1),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.85}));inner.position.set(0,2.15,.02);g.add(inner);
   const n=plane(1.1,1.1,textTex(String(i+1),{w:128,h:128,bg:'#11131a',fg:DCOL[i],font:'900 96px DejaVu Sans',border:DCOL[i]}),0,5.4,0,0,g);
   DOORS.push({g,inner,x,z,a,frame:gm})}
 const sg=plane(16,2,textTex('CREATURE TEST PLACE — DO NOT PUBLISH',{w:1600,h:200,bg:'#11131a',fg:'#ff5a5a',font:'900 92px DejaVu Sans Mono',border:'#ff5a5a'}),0,9,-22);
}
const bookL=new THREE.PointLight('#c9b6ff',3,8,1.5);bookL.position.set(0,2.6,.4);scene.add(bookL);
const pageC=dynTex(1024,640);
const pageM=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.0),new THREE.MeshStandardMaterial({map:pageC.t,roughness:.9,emissive:'#ffffff',emissiveMap:pageC.t,emissiveIntensity:.06}));pageM.rotation.x=-Math.PI/2;pageM.position.set(0,1.08,0);scene.add(pageM);
const doorPt=(i,d=0,y=2.1)=>{const D=DOORS[i];const k=(HR-d)/HR;return[D.x*k,y,D.z*k]};
let pageN=-1;
const INFO=[
 null,
 ['THE LOADING MAN',3,'Appears when you lag. Comes closer every time your game freezes.',"DON'T MOVE."],
 ['COPYPASTE',3,'Copies whoever is next to you. Half a second late.','ASK FOR THE SECRET WORD.'],
 ['THE HOLLOW NOOB',4,'Asks for help. Everyone who says yes becomes hollow.','IGNORE HIM.'],
 ['MR. PATCH',4,'Arrives after every update. Fixes bugs. ALL bugs.','PLAY FAIR.'],
 ['THE SPECTATOR',5,'At 10 spectators, it takes someone.',"DON'T BE BORING."],
 ['GLITCHMOUTH',5,'Eats sound. Footsteps, voices, clicks.','STAY QUIET.'],
 ['THE LAST ADMIN',5,'Runs commands on random players.','FIND WHO GAVE HIM ADMIN.'],
 ['SHELLY FROM SPAWN',2,'Cute. Hungry. Grows every minute.','NEVER FEED HER.'],
 ['PIXELPLAYZ',5,'STATUS: IN TESTING','RELEASE DATE: TOMORROW'],
];
function wrapT(g,txt,x,y,w,lh){const ws=txt.split(' ');let l='';for(const w0 of ws){const t=l?l+' '+w0:w0;if(g.measureText(t).width>w){g.fillText(l,x,y);y+=lh;l=w0}else l=t}if(l)g.fillText(l,x,y);return y+lh}
function fig(g,x,y,s,o={}){const sk=o.skin||'#f2c79c';g.save();if(o.alpha!=null)g.globalAlpha=o.alpha;if(o.dash){g.setLineDash([8,6]);g.strokeStyle=o.dash;g.lineWidth=4;
   [[x-s*.4,y-s*2.1,s*.8,s*.7],[x-s*.5,y-s*1.4,s*1,s*1],[x-s*.95,y-s*1.4,s*.42,s*.95],[x+s*.53,y-s*1.4,s*.42,s*.95],[x-s*.48,y-s*.4,s*.46,s*.9],[x+s*.02,y-s*.4,s*.46,s*.9]].forEach(r=>g.strokeRect(...r));g.restore();return}
  g.fillStyle=o.pants||'#2f3a5a';g.fillRect(x-s*.48,y-s*.4,s*.46,s*.9);g.fillRect(x+s*.02,y-s*.4,s*.46,s*.9);
  g.fillStyle=o.shirt||'#888';g.fillRect(x-s*.5,y-s*1.4,s*1,s*1);g.fillRect(x-s*.95,y-s*1.4,s*.42,s*.7);g.fillRect(x+s*.53,y-s*1.4,s*.42,s*.7);
  g.fillStyle=o.arm||sk;g.fillRect(x-s*.95,y-s*.7,s*.42,s*.25);g.fillRect(x+s*.53,y-s*.7,s*.42,s*.25);
  g.fillStyle=sk;g.fillRect(x-s*.4,y-s*2.1,s*.8,s*.7);if(o.hair){g.fillStyle=o.hair;g.fillRect(x-s*.44,y-s*2.2,s*.88,s*.2)}
  if(!o.noface){g.fillStyle='#111';g.fillRect(x-s*.2,y-s*1.85,s*.09,s*.15);g.fillRect(x+s*.11,y-s*1.85,s*.09,s*.15);g.fillRect(x-s*.12,y-s*1.6,s*.24,s*.04)}g.restore()}
function drawPage(n){if(pageN===n)return;pageN=n;const g=pageC.g;g.fillStyle='#e9dcbc';g.fillRect(0,0,1024,640);
  const gr=g.createLinearGradient(452,0,572,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,'rgba(60,30,10,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(452,0,120,640);
  g.strokeStyle='rgba(120,80,40,.5)';g.lineWidth=3;g.strokeRect(24,24,440,592);g.strokeRect(560,24,440,592);
  g.textAlign='left';g.fillStyle='#2a1608';
  if(n===0){g.font='900 46px DejaVu Serif';g.textAlign='center';g.fillText('BESTIARY',244,120);g.font='italic 26px DejaVu Serif';g.fillText('unreleased creatures',244,165);g.fillText('v0.0.1 — do not ship',244,200);
    g.font='900 120px DejaVu Serif';g.fillStyle='#6a3a1a';g.fillText('?',244,400);
    g.fillStyle='#8a1010';g.font='italic 700 40px DejaVu Serif';g.textAlign='left';wrapT(g,'If you can read this, they already know you\'re here.',600,200,380,56);pageC.t.needsUpdate=true;return}
  const [name,dng,rule,surv]=INFO[n];
  // illustration
  g.save();g.fillStyle='rgba(60,40,20,.08)';g.fillRect(40,40,408,560);g.restore();
  const cx=244,by=520;
  if(n===1){g.fillStyle='rgba(0,0,0,.06)';for(let i=0;i<6;i++)g.fillRect(60+i*60,200+(i%3)*40,50,50);fig(g,cx,by,150,{skin:'#8c8f95',shirt:'#7a7d84',pants:'#6a6d73',noface:true});g.strokeStyle='#fff';g.lineWidth=8;g.beginPath();g.arc(cx,by-262,30,0,Math.PI*1.4);g.stroke();g.strokeStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(cx,by-262,30,Math.PI*1.4,Math.PI*2);g.stroke()}
  if(n===2){fig(g,cx-90,by,120,{shirt:'#9a5aff',pants:'#2a2a44',hair:'#ff7ab8'});fig(g,cx+90,by,120,{shirt:'#9a5aff',pants:'#2a2a44',hair:'#ff7ab8',alpha:.55});g.fillStyle='#8a1010';g.font='900 60px DejaVu Sans';g.textAlign='center';g.fillText('=',cx,by-130);g.font='italic 24px DejaVu Serif';g.fillText('+0.5 sec',cx+90,by+60)}
  if(n===3){g.fillStyle='#bfe4ff';g.fillRect(60,60,368,300);fig(g,cx,by,150,{dash:'#3a5a8a'});g.fillStyle='#f2c79c';g.fillRect(cx-60,by-315,120,105);g.fillStyle='#111';g.fillRect(cx-30,by-280,14,22);g.fillRect(cx+16,by-280,14,22);g.font='italic 700 30px DejaVu Serif';g.textAlign='center';g.fillStyle='#2a1608';g.fillText('"can you help me?"',cx,100)}
  if(n===4){const cs=['#4a8a3a','#9a4a3a','#4cb6ff','#8a8d95','#7a4b2a'];for(let i=0;i<9;i++){g.fillStyle=cs[i%5];g.fillRect(cx-70+(i%3)*48,100+Math.floor(i/3)*48,46,46)}
    g.fillStyle='#9a4a3a';g.fillRect(cx-80,250,160,150);g.fillStyle='#4cb6ff';g.fillRect(cx-150,250,60,180);g.fillRect(cx+90,250,60,180);g.fillStyle='#8a8d95';g.fillRect(cx-75,400,70,150);g.fillStyle='#7a4b2a';g.fillRect(cx+5,400,70,150);g.fillStyle='#fff';g.fillRect(cx-40,150,20,20);g.fillRect(cx+20,150,20,20)}
  if(n===5){g.fillStyle='#bfe4ff';g.fillRect(50,60,388,520);g.fillStyle='#fff';g.beginPath();g.ellipse(cx,290,170,110,0,0,7);g.fill();g.strokeStyle='#2a1608';g.lineWidth=6;g.stroke();g.fillStyle='#c0141e';g.beginPath();g.arc(cx,290,70,0,7);g.fill();g.fillStyle='#111';g.beginPath();g.arc(cx,290,34,0,7);g.fill();
    g.fillStyle='#fff';for(const [x,y,r] of [[90,470,60],[170,500,70],[300,480,80],[400,500,50],[120,110,50],[380,100,60]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}fig(g,cx,570,40,{shirt:'#ff7a2e'})}
  if(n===6){const r=rng(66);for(let i=0;i<40;i++){g.fillStyle=['#1a1028','#3a1a5a','#5a2a8a','#0a0a12'][i%4];g.beginPath();const x=cx+(r()-.5)*240,y=120+r()*380;g.moveTo(x,y);g.lineTo(x+r()*60-30,y+r()*60);g.lineTo(x+r()*60-30,y-r()*40);g.fill()}
    g.fillStyle='#3a0010';g.fillRect(40,280,408,90);g.fillStyle='#fff';for(let i=0;i<14;i++){g.beginPath();g.moveTo(44+i*29,280);g.lineTo(58+i*29,310);g.lineTo(72+i*29,280);g.fill();g.beginPath();g.moveTo(44+i*29,370);g.lineTo(58+i*29,340);g.lineTo(72+i*29,370);g.fill()}}
  if(n===7){fig(g,cx,by,150,{shirt:'#16161c',pants:'#16161c',hair:'#111'});g.strokeStyle='#000';g.lineWidth=7;const r=rng(7);g.beginPath();for(let i=0;i<14;i++)g.lineTo(cx-55+r()*110,by-310+r()*95);g.stroke();
    g.fillStyle='#ffd23f';g.fillRect(cx-60,by-370,120,40);for(let i=0;i<5;i++){g.beginPath();g.moveTo(cx-60+i*30,by-370);g.lineTo(cx-45+i*30,by-410);g.lineTo(cx-30+i*30,by-370);g.fill()}
    g.fillStyle='#c0141e';g.font='900 30px DejaVu Sans Mono';g.textAlign='center';g.fillText('/freeze /kick /delete',cx,90)}
  if(n===8){g.fillStyle='#3fae4a';g.beginPath();g.ellipse(cx,360,150,95,0,Math.PI,0);g.fill();g.fillStyle='#2f8a3a';for(let i=-1;i<=1;i++){g.fillRect(cx+i*70-25,300,50,40)}g.fillStyle='#bfe08a';g.fillRect(cx+130,300,80,70);g.fillRect(cx-120,360,40,40);g.fillRect(cx+80,360,40,40);
    g.fillStyle='#111';g.beginPath();g.arc(cx+160,325,10,0,7);g.arc(cx+188,325,10,0,7);g.fill();g.font='italic 700 34px DejaVu Serif';g.textAlign='center';g.fillStyle='#2a1608';g.fillText('"snack?"',cx+120,250);
    g.strokeStyle='#8a1010';g.lineWidth=4;g.strokeRect(70,430,60,60);g.strokeRect(150,410,80,80);g.strokeRect(250,380,110,110);g.font='22px DejaVu Sans';g.fillStyle='#8a1010';g.fillText('day 1   day 2   day 3',230,530)}
  if(n===9){g.fillStyle='#9ab0d0';g.fillRect(90,90,310,380);fig(g,cx,430,130,{shirt:'#ff7a2e',pants:'#2f3a5a',hair:'#5a3a1a'});g.fillStyle='#ffd23f';g.fillRect(cx+30,250,26,14);g.fillStyle='#2a1608';g.font='italic 700 30px DejaVu Serif';g.textAlign='center';g.fillText('PixelPlayz',cx,520)}
  g.textAlign='left';g.fillStyle='#6a3a1a';g.font='italic 700 30px DejaVu Serif';g.fillText('No. '+n,600,90);
  g.fillStyle='#2a1608';g.font='900 52px DejaVu Serif';{const w=g.measureText(name).width;if(w>390)g.font=`900 ${Math.floor(52*390/w)}px DejaVu Serif`}g.fillText(name,600,150);
  g.font='700 24px DejaVu Sans';g.fillStyle='#6a3a1a';g.fillText('DANGER',600,205);for(let i=0;i<5;i++){g.fillStyle=i<dng?'#c0141e':'rgba(0,0,0,.15)';g.fillRect(720+i*48,186,40,24)}
  g.fillStyle='#2a1608';g.font='26px DejaVu Serif';let y=n===9?280:265;
  if(n===9){g.font='900 34px DejaVu Sans Mono';g.fillStyle='#2a1608';g.fillText(rule,600,y);g.fillStyle='#c0141e';g.fillText('RELEASE DATE:',600,y+80);g.font='900 52px DejaVu Sans Mono';g.fillText('TOMORROW',600,y+150);pageC.t.needsUpdate=true;return}
  g.font='700 22px DejaVu Sans';g.fillStyle='#6a3a1a';g.fillText('RULE',600,y);g.font='28px DejaVu Serif';g.fillStyle='#2a1608';y=wrapT(g,rule,600,y+40,380,38);
  g.font='700 22px DejaVu Sans';g.fillStyle='#6a3a1a';g.fillText('HOW TO SURVIVE',600,y+20);g.font='900 34px DejaVu Serif';g.fillStyle='#c0141e';wrapT(g,surv,600,y+66,380,44);
  pageC.t.needsUpdate=true}

// ================= C1 GRAY WORLD (x=200) =================
const X1=200;
{const fl=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#9a9da3',roughness:.9}));fl.rotation.x=-Math.PI/2;fl.position.set(X1,0,-20);fl.receiveShadow=true;scene.add(fl);
 const r=rng(11);for(let i=0;i<70;i++){const a=r()*Math.PI*2,d=7+r()*55;const x=X1+Math.sin(a)*d,z=-20+Math.cos(a)*d;if(Math.abs(x-X1)<3.5&&z<4)continue;const h=1+r()*7,w=1.5+r()*5;
   B.add('box','p',x,h/2,z,w,h,1.5+r()*5,['#a7aab0','#b2b5bb','#9ea1a7'][i%3],r()*.5);if(i%5===0){B.add('cyl','p',x+3,1.2,z,.4,2.4,.4,'#a0a3a9');B.add('box','p',x+3,3.2,z,2.2,2.2,2.2,'#adb0b6')}}
 const wm=new THREE.MeshBasicMaterial({color:'#6a6d73',wireframe:true});for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(3+r()*4,2+r()*6,3+r()*4,2,3,2),wm);const a=r()*Math.PI*2,d=12+r()*40;m.position.set(X1+Math.sin(a)*d,m.geometry.parameters.height/2,-20+Math.cos(a)*d);scene.add(m)}}
const lmFace=dynTex(512,128);
function drawSpinner(t){const g=lmFace.g;g.fillStyle='#8c8f95';g.fillRect(0,0,512,128);g.lineWidth=11;g.strokeStyle='rgba(255,255,255,.22)';g.beginPath();g.arc(256,62,32,0,7);g.stroke();g.strokeStyle='#ffffff';g.beginPath();const a=t*7;g.arc(256,62,32,a,a+1.7);g.stroke();lmFace.t.needsUpdate=true}

// ================= C2 PARK (x=400) =================
const X2=400;
{floorT(X2,0,120,120,'#5cbf4a',1);const r=rng(22);B.add('box','p',X2,.03,4,3,.06,40,'#d8d0c0');
 for(let i=0;i<26;i++){const a=r()*Math.PI*2,d=12+r()*30;K.tree(X2+Math.sin(a)*d,Math.cos(a)*d-4,.9+r()*.5,i%3===0?1:0,r)}
 K.tree(X2-3.5,-6,1.3,0,r);K.bench(X2+4,-2,-Math.PI/2);K.bench(X2-5,3,Math.PI/2);K.pond(X2+9,-10,3.5);K.flowers(X2+5,4,3,1.6,r);K.flowers(X2-6,-1,2,1.6,r);K.lamp(X2+3,6);K.lamp(X2-3,-8);K.trash(X2+3.5,1);
 K.fence(X2-20,-24,X2+20,-24)}

// ================= C3 SPAWN ISLAND (x=600) =================
const X3=600;const CL3=[];
{box(34,2,30,'#6b4226',X3,-1.05,-2,scene,false);floorT(X3,-2,34,30,'#5cbf4a',1,.01);box(5,.3,5,'#8a8d95',X3,.15,0);box(3.6,.1,3.6,plastic('#3fd07a',{emissive:'#3fd07a',emissiveIntensity:1.1}),X3,.33,0,scene,false);
 const r=rng(33);for(let i=0;i<8;i++)K.tree(X3+(r()<.5?-1:1)*(8+r()*6),-12+r()*18,.9,0,r);
 for(let i=0;i<14;i++)CL3.push(K.cloud(X3+(r()-.5)*160,-12+r()*40,-40-r()*80,1.5+r()*2.5,r))}

// ================= C4 BUGGY MAP (x=800) =================
const X4=800;const TREES4=[],BLK4=[];
{floorT(X4,-10,90,90,'#4a8a3a',1);
 const mkTree=(x,z,fy)=>{const g=grp(x,0,z);box(.5,2.4,.5,'#7a4b2a',0,1.2,0,g);box(2.6,2.2,2.6,'#3a9f45',0,3.3,0,g);box(1.6,1.2,1.6,'#48b84f',0,4.8,0,g);TREES4.push({g,fy,x,z});return g};
 mkTree(X4-7,-6,4.5);mkTree(X4+9,-14,3);mkTree(X4-4,-18,6);mkTree(X4+12,-3,2.2);mkTree(X4-12,-12,5);
 const r=rng(44);for(let i=0;i<9;i++){const m=box(.8+r()*1.5,.8+r()*1.5,.8+r()*1.5,['#ff3b3b','#ffd23f','#2a9dff','#c06bff','#8a8d95'][i%5],X4+(r()-.5)*24,1.5+r()*5,-4-r()*20);BLK4.push({m,p:m.position.clone(),r:r()*6})}}
const stairs=grp(X4,0,-8);for(let i=0;i<8;i++)box(2.4,.4,.7,'#b8b0a0',0,.2+i*.4,-i*.6-.3,stairs);
box(4.4,3.4,4,'#8a8d95',X4,1.7,-14.5);
const exitD=grp(X4,3.4,-13.2);{const em=plastic('#3fd07a',{emissive:'#3fd07a',emissiveIntensity:1});box(.25,2.6,.25,em,-.9,1.3,0,exitD);box(.25,2.6,.25,em,.9,1.3,0,exitD);box(2.05,.25,.25,em,0,2.6,0,exitD);plane(1.6,.5,textTex('EXIT',{w:256,h:80,bg:'#11131a',fg:'#3fd07a',font:'900 60px DejaVu Sans'}),0,3.1,0,0,exitD)}
const brickC=dynTex(256,128);{const g=brickC.g;g.fillStyle='#b8b0a0';g.fillRect(0,0,256,128);for(let y=0;y<8;y++)for(let x=-1;x<5;x++){g.fillStyle=['#9a4a3a','#a8503e','#8e4434'][(x+y+9)%3];g.fillRect(x*64+(y%2)*32+3,y*16+2,58,12)}brickC.t.wrapS=brickC.t.wrapT=THREE.RepeatWrapping;brickC.t.repeat.set(3,2);brickC.t.needsUpdate=true}
const wall4=new THREE.Mesh(new THREE.BoxGeometry(8,3.2,.8),new THREE.MeshStandardMaterial({map:brickC.t,roughness:.8}));wall4.position.set(X4+6,1.6,-6);wall4.castShadow=wall4.receiveShadow=true;scene.add(wall4);
// Mr Patch rig
function mkRig(o){const root=grp();const pv=(x,y,z,p=root)=>grp(x,y,z,p);
  const legL=pv(-.2,.8,0),legR=pv(.2,.8,0),torso=pv(0,1.2,0),armL=pv(-.6,1.55,0),armR=pv(.6,1.55,0),head=pv(0,1.62,0);
  box(.4,.8,.42,o.legL,0,-.4,0,legL);box(.4,.8,.42,o.legR,0,-.4,0,legR);box(.82,.82,.44,o.torso,0,0,0,torso);box(.4,.9,.42,o.arm,0,-.38,0,armL);box(.4,.9,.42,o.arm,0,-.38,0,armR);
  return{root,legL,legR,torso,armL,armR,head}}
const waterM=plastic('#2a8aff',{transparent:true,opacity:.75,emissive:'#1a5aff',emissiveIntensity:.5,roughness:.1});
const PATCH=mkRig({legL:'#8a8d95',legR:'#7a4b2a',torso:new THREE.MeshStandardMaterial({map:brickC.t,roughness:.8}),arm:waterM});
{const h=PATCH.head;const dirt=plastic('#7a4b2a'),grass=plastic('#4cbf52');const hb=new THREE.Mesh(BOXG,[dirt,dirt,grass,dirt,dirt,dirt]);hb.scale.set(.66,.62,.62);hb.position.y=.31;hb.castShadow=true;h.add(hb);
 const em=plastic('#ffffff',{emissive:'#e8fff0',emissiveIntensity:2});box(.12,.12,.04,em,-.15,.34,.32,h,false);box(.12,.12,.04,em,.15,.34,.32,h,false);
 box(.3,.3,.3,'#9a4a3a',.28,.1,.12,PATCH.torso);box(.25,.25,.25,'#4cb6ff',-.3,-.25,.14,PATCH.torso);box(.2,.2,.2,'#ffd23f',.1,-.3,.2,PATCH.torso)}
PATCH.root.visible=false;

// ================= C5 FIELD (x=1000) =================
const X5=1000;const CL5=[];
{floorT(X5,-20,200,200,'#62c450',1);const r=rng(55);for(let i=0;i<18;i++)K.flowers(X5+(r()-.5)*50,-r()*40+6,2+r()*3,1+r()*2,r);
 for(let i=0;i<10;i++)K.tree(X5+(r()<.5?-1:1)*(14+r()*20),-r()*40,1+r()*.4,0,r);
 for(let i=0;i<6;i++)B.add('sph','p',X5+(i-2.5)*40,-6,-110-r()*20,60,26,40,'#58b848');
 for(let i=0;i<8;i++)CL5.push({g:K.cloud(X5+(i-3.5)*9,30+r()*12,-78+r()*6,3.2+r()*1.4,r),x:(i-3.5)*9})}
const EYE=grp(X5,38,-95);{const em=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.3,fog:false,emissive:'#ffffff',emissiveIntensity:.25});const s=new THREE.Mesh(new THREE.SphereGeometry(14,48,32),em);EYE.add(s);
 const ic=document.createElement('canvas');ic.width=ic.height=256;{const q=ic.getContext('2d');const gr=q.createRadialGradient(128,128,40,128,128,128);gr.addColorStop(0,'#ffcf3a');gr.addColorStop(.45,'#d04010');gr.addColorStop(.85,'#6a0a0a');gr.addColorStop(1,'#1a0000');q.fillStyle=gr;q.fillRect(0,0,256,256);q.strokeStyle='rgba(40,0,0,.5)';q.lineWidth=3;for(let i=0;i<48;i++){const a=i/48*6.28;q.beginPath();q.moveTo(128+Math.cos(a)*50,128+Math.sin(a)*50);q.lineTo(128+Math.cos(a+.1)*124,128+Math.sin(a+.1)*124);q.stroke()}}
 const it=new THREE.CanvasTexture(ic);it.colorSpace=THREE.SRGBColorSpace;const ir=new THREE.Mesh(new THREE.CircleGeometry(6.2,48),new THREE.MeshBasicMaterial({map:it,fog:false}));ir.position.z=13.6;EYE.add(ir);
 const pu=new THREE.Mesh(new THREE.CircleGeometry(3,48),new THREE.MeshBasicMaterial({color:'#050505',fog:false}));pu.position.z=13.7;EYE.add(pu);
 const hl=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.MeshBasicMaterial({color:'#ffffff',fog:false}));hl.position.set(2,2,13.75);EYE.add(hl);
 const lm=new THREE.MeshStandardMaterial({color:'#6a5a7a',roughness:.6,fog:false,side:THREE.DoubleSide});
 EYE.lidT=new THREE.Mesh(new THREE.SphereGeometry(14.4,48,24,0,Math.PI*2,0,Math.PI/2),lm);EYE.lidB=new THREE.Mesh(new THREE.SphereGeometry(14.4,48,24,0,Math.PI*2,Math.PI/2,Math.PI/2),lm);EYE.add(EYE.lidT,EYE.lidB);EYE.visible=false}
function eyeLid(open){EYE.lidT.rotation.x=-lerp(0,1.25,open);EYE.lidB.rotation.x=lerp(0,1.25,open)}

// ================= C6 DARK WAREHOUSE (x=1200) =================
const X6=1200;
{const fl=new THREE.Mesh(new THREE.PlaneGeometry(70,70),new THREE.MeshStandardMaterial({color:'#2a2c33',roughness:.3,metalness:.2}));fl.rotation.x=-Math.PI/2;fl.position.set(X6,0,-10);fl.receiveShadow=true;scene.add(fl);
 const r=rng(66);for(const sx of [-7,-3.5,3.5,7])for(let k=0;k<5;k++){const z=-24+k*5;B.add('box','p',X6+sx,1.8,z,1.2,3.6,4,'#3a3d48');for(let sh=0;sh<3;sh++)B.add('box','p',X6+sx,.7+sh*1.2,z+(r()-.5)*1.5,1,.7,1+r()*1.4,['#6a4a2a','#5a5e6c','#7a5a3a'][(k+sh)%3])}
 for(let i=0;i<10;i++)B.add('box','p',X6+(r()-.5)*4,.4,-r()*24,.8,.8,.8,'#7a5a3a',r());
 for(const z of [-18,-6])B.add('box','glow',X6,5.6,z,1.4,.12,.4,'#b8c8ff')}
const hangL=[new THREE.PointLight('#8a9aff',0,14,1.5),new THREE.PointLight('#8a9aff',0,14,1.5)];hangL[0].position.set(X6,5.2,-18);hangL[1].position.set(X6,5.2,-6);scene.add(...hangL);
const GM=grp(X6,0,-20);const GMS=[];
{const r=rng(606);const mats=['#140c22','#2a1440','#3a1a5a','#0a0a12'].map(c=>plastic(c,{emissive:'#6a1aff',emissiveIntensity:.18,roughness:.6,flatShading:true}));
 const geos=[new THREE.TetrahedronGeometry(.5),new THREE.OctahedronGeometry(.45),BOXG];
 for(let i=0;i<90;i++){const y=.3+r()*3.6,w=(y<1.6?.5:1.0)+(y>2.4?.6:0);const m=new THREE.Mesh(geos[i%3],mats[i%4]);const s=.35+r()*.7;m.scale.setScalar(s);const p=new THREE.Vector3((r()-.5)*w*2,y,(r()-.5)*1.2);m.position.copy(p);m.castShadow=true;GM.add(m);GMS.push({m,p,ph:r()*9,sp:2+r()*6})}
 GM.jaw=grp(0,3.0,.7,GM);GM.up=grp(0,0,0,GM.jaw);GM.lo=grp(0,0,0,GM.jaw);
 const inner=plastic('#2a0008',{emissive:'#5a0010',emissiveIntensity:.6});const tooth=plastic('#f4f1e8',{emissive:'#ffffff',emissiveIntensity:.15});
 box(4.6,.3,.5,'#140c22',0,.15,0,GM.up);box(4.6,.3,.5,'#140c22',0,-.15,0,GM.lo);box(4.4,.1,.45,inner,0,0,-.05,GM.jaw);
 for(let i=0;i<16;i++){const x=-2.1+i*.28;const t1=new THREE.Mesh(new THREE.ConeGeometry(.1,.32,4),tooth);t1.rotation.x=Math.PI;t1.position.set(x,-.1,.18);GM.up.add(t1);const t2=new THREE.Mesh(new THREE.ConeGeometry(.1,.28,4),tooth);t2.position.set(x+.14,.1,.18);GM.lo.add(t2)}
 GM.mouthBack=new THREE.Mesh(new THREE.PlaneGeometry(4.4,1),new THREE.MeshBasicMaterial({color:'#0a0004'}));GM.mouthBack.position.z=-.1;GM.jaw.add(GM.mouthBack);GM.visible=false}
function gmAnim(t,open=.2,jit=1){GMS.forEach(s=>{s.m.position.set(s.p.x+Math.sin(t*s.sp+s.ph)*.06*jit,s.p.y+Math.cos(t*s.sp*1.3+s.ph)*.05*jit,s.p.z+Math.sin(t*s.sp*.7)*.05*jit);s.m.rotation.set(t*s.sp*.2+s.ph,t*.5+s.ph,0)});
  GM.up.position.y=open*.9;GM.lo.position.y=-open*.9;GM.mouthBack.scale.y=Math.max(.01,open*1.8);GM.jaw.scale.x=1+open*.35}

// ================= C7 TOWN (x=1400) =================
const X7=1400;
{checkerFloor(X7,0,70,60,'#d8d0c0','#bfb6a4',1.5);
 B.add('cyl','p',X7,.4,-4,6,.8,6,'#9aa3b4');B.add('cyl','p',X7,.82,-4,5.2,.1,5.2,'#4cb6ff','glass');B.add('cyl','p',X7,1.6,-4,.6,2.2,.6,'#9aa3b4');B.add('cyl','p',X7,2.8,-4,2,.3,2,'#9aa3b4');
 K.shop(X7-12,-14,0,{name:'PIZZA',wall:'#ffd9a0',awn:'#e33b2e',prop:'pizza'});K.shop(X7,-16,0,{name:'ICE CREAM',wall:'#ffd0e8',awn:'#ff7ab8',prop:'cone'});K.shop(X7+12,-14,0,{name:'PET SHOP',wall:'#c8f0d0',awn:'#3fae4a',prop:'paw'});
 for(const x of [-8,8])for(const z of [-8,2])K.lamp(X7+x,z);const r=rng(77);for(let i=0;i<8;i++)K.tree(X7+(i<4?-1:1)*(18+r()*6),-10+r()*24,1,0,r);
 box(5,.3,5,'#8a8d95',X7,.15,8);box(3.6,.1,3.6,plastic('#3fd07a',{emissive:'#3fd07a',emissiveIntensity:1}),X7,.33,8,scene,false);
 box(14,3,.5,'#b8b0a0',X7,1.5,17)}
const adminPad=box(2.4,.12,2.4,plastic('#ffd23f',{emissive:'#ffd23f',emissiveIntensity:1.4}),X7,.08,14.2,scene,false);
const adminSign=plane(2.6,.7,textTex('ADMIN GIVER',{w:512,h:128,bg:'#11131a',fg:'#ffd23f',font:'900 64px DejaVu Sans',border:'#ffd23f'}),X7,3.3,16.7,Math.PI);
box(.12,.12,2.6,'#222',X7+1.6,.08,15.6,scene,false);box(2.0,.12,.12,'#222',X7+2.6,.08,16.7,scene,false);box(.5,.5,.2,'#ddd',X7+3.6,.5,16.72,scene,false);
const plug=box(.3,.26,.36,'#222',X7+3.6,.5,16.5,scene,false);
const ICE=box(1.5,2.9,1.5,plastic('#bfeaff',{transparent:true,opacity:.45,roughness:.05,emissive:'#4ab0ff',emissiveIntensity:.25}),0,0,0,scene,false);ICE.visible=false;
const crown=grp();{const gm=plastic('#ffd23f',{metalness:.6,roughness:.25,emissive:'#8a6a00',emissiveIntensity:.3});const c=new THREE.Mesh(new THREE.CylinderGeometry(.3,.28,.16,6,1,true),gm);c.material.side=THREE.DoubleSide;crown.add(c);
 for(let i=0;i<6;i++){const s=new THREE.Mesh(new THREE.ConeGeometry(.07,.2,4),gm);const a=i*Math.PI/3;s.position.set(Math.sin(a)*.27,.17,Math.cos(a)*.27);crown.add(s)}
 const j=new THREE.Mesh(new THREE.OctahedronGeometry(.06),plastic('#ff2a4a',{emissive:'#ff2a4a',emissiveIntensity:.8}));j.position.set(0,.02,.29);crown.add(j)}
scene.add(crown);
const scribC=dynTex(512,128);{const g=scribC.g;g.fillStyle='#f2c79c';g.fillRect(0,0,512,128);g.strokeStyle='#0a0a0a';g.lineWidth=9;const r=rng(17);g.beginPath();g.moveTo(190,30);for(let i=0;i<40;i++)g.lineTo(180+r()*150,18+r()*96);g.stroke();scribC.t.needsUpdate=true}

// ================= C8 SPAWN SUBURB (x=1600) =================
const X8=1600;
{floorT(X8,-15,90,90,'#5cbf4a',1);B.add('box','p',X8,.04,-15,5,.08,70,'#55575e');for(let z=10;z>-48;z-=4)B.add('box','p',X8,.09,z,.25,.02,1.8,'#ffffff');
 B.add('box','p',X8-3.6,.1,-15,2,.2,70,'#cfcac0');B.add('box','p',X8+3.6,.1,-15,2,.2,70,'#cfcac0');
 const cols=[['#ffd9a0','#c0463a'],['#bfe4ff','#2a5a9a'],['#ffd0e8','#8a3a6a'],['#d8f0c0','#3a7a3a']];
 for(let i=0;i<4;i++){K.house(X8-11,6-i*14,Math.PI/2,{wall:cols[i][0],roof:cols[i][1],yard:false});K.house(X8+11,0-i*14,-Math.PI/2,{wall:cols[(i+2)%4][0],roof:cols[(i+2)%4][1],yard:false})}
 box(5,.3,5,'#8a8d95',X8,.15,10);box(3.6,.1,3.6,plastic('#3fd07a',{emissive:'#3fd07a',emissiveIntensity:1}),X8,.33,10,scene,false);
 const r=rng(88);for(let i=0;i<8;i++)K.tree(X8+(r()<.5?-1:1)*(20+r()*8),-r()*50,1,0,r)}
const exit8=grp(X8,0,-44);{const em=plastic('#c06bff',{emissive:'#c06bff',emissiveIntensity:1.2});box(.4,5,.4,em,-2.2,2.5,0,exit8);box(.4,5,.4,em,2.2,2.5,0,exit8);box(4.8,.4,.4,em,0,5,0,exit8);plane(3,.8,textTex('EXIT',{w:256,h:80,bg:'#11131a',fg:'#c06bff',font:'900 60px DejaVu Sans'}),0,5.8,0,0,exit8)}
const SH=grp(X8,0,0);
{const sh=plastic('#3fae4a',{roughness:.35}),sh2=plastic('#2f8a3a'),skin=plastic('#bfe08a');
 const body=grp(0,0,0,SH);SH.body=body;
 const shell=new THREE.Mesh(new THREE.SphereGeometry(.6,24,12,0,Math.PI*2,0,Math.PI/2),sh);shell.scale.set(1,.9,1.15);shell.position.y=.22;shell.castShadow=true;body.add(shell);
 for(const [x,z] of [[0,0],[.28,.25],[-.28,.25],[.28,-.25],[-.28,-.25]]){const p=box(.22,.06,.22,sh2,x,.22+.5*Math.cos(Math.hypot(x,z)*1.4)*.9+.02,z,body);p.rotation.set(z*.9,0,-x*.9)}
 box(1.2,.14,1.35,'#e8d8a0',0,.2,0,body);
 SH.legs=[];for(const [x,z] of [[.42,.42],[-.42,.42],[.42,-.42],[-.42,-.42]]){const l=grp(x,.2,z,body);box(.22,.24,.22,skin,0,-.1,0,l);SH.legs.push(l)}
 SH.head=grp(0,.4,.72,body);box(.46,.4,.42,skin,0,.05,.1,SH.head);
 const fc=(talk)=>{const c=document.createElement('canvas');c.width=256;c.height=224;const g=c.getContext('2d');g.fillStyle='#bfe08a';g.fillRect(0,0,256,224);
   for(const x of [72,184]){g.fillStyle='#111';g.beginPath();g.ellipse(x,90,30,38,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+10,76,11,0,7);g.fill();g.beginPath();g.arc(x-8,104,5,0,7);g.fill()}
   g.fillStyle='rgba(255,120,140,.5)';g.beginPath();g.ellipse(40,150,20,11,0,0,7);g.ellipse(216,150,20,11,0,0,7);g.fill();
   g.strokeStyle='#111';g.lineWidth=7;if(talk){g.fillStyle='#5a1414';g.beginPath();g.ellipse(128,165,20,18,0,0,7);g.fill()}else{g.beginPath();g.arc(112,155,16,.2,Math.PI-.2);g.stroke();g.beginPath();g.arc(144,155,16,.2,Math.PI-.2);g.stroke()}
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
 SH.f0=fc(false);SH.f1=fc(true);SH.face=new THREE.Mesh(new THREE.PlaneGeometry(.44,.38),new THREE.MeshStandardMaterial({map:SH.f0,roughness:.5}));SH.face.position.set(0,.05,.315);SH.head.add(SH.face);
 const tl=box(.12,.1,.2,skin,0,.18,-.75,body);SH.visible=false}
