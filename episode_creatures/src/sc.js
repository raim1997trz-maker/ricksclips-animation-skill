
let players=null,hudTxt=null;
function chat(lines,lt){const vis=lines.filter(l=>lt>=l[0]);const el=$('chat2');if(!vis.length){el.style.display='none';return}
  el.style.display='block';el.innerHTML=vis.slice(-5).map(l=>l[1]?`<div><span class="n" style="color:${l[2]}">${l[1]}:</span> ${l[3]}</div>`:`<div style="color:${l[2]};font-style:italic">${l[3]}</div>`).join('')}
function hubBase(){env('hub');sunAt(0,0);bookL.intensity=3}
function bookIntro(lt,n,ida){const e=E(ida);if(lt>=e+1.0)return false;hubBase();drawPage(n);
  place(P,0,0,1.25,Math.PI);P.face='worry';P.armL.rotation.x=P.armR.rotation.x=-.9;breathe(P,lt);
  DOORS[n-1].inner.material.opacity=.85+.15*Math.sin(lt*8);
  if(lt<e){cam(lt,[[0,e,[0,2.3,.8],[0,2.2,.7],[0,1.08,-.02],[0,1.08,-.02]]])}
  else{const u=sstep(e,e+1.0,lt);const D=doorPt(n-1,0,2.2);const p=L3([0,2.0,.6],doorPt(n-1,1.0,2.2),u*u);p[1]+=Math.sin(u*Math.PI)*1.2;camera.position.set(...p);
    camera.lookAt(...L3([0,1.08,0],D,sstep(e,e+.4,lt)));$('flash').style.background=DCOL[n-1];$('flash').style.opacity=sstep(e+.7,e+1.0,lt)}
  players=['P'];hudTxt='CREATURE TEST PLACE';return true}
function arrive(lt,n,ida){const e=E(ida);$('flash').style.background=DCOL[n-1];$('flash').style.opacity=Math.max(0,1-sstep(e+1.0,e+1.6,lt));hudTxt='DOOR '+n;return e+1.0}
function fov(f){camera.fov=f;camera.updateProjectionMatrix()}
const SC={};
// ---------- INTRO ----------
SC.s00=(lt,T)=>{hubBase();drawPage(0);const s=k=>S('01',k),e=E('01');
  place(P,0,0,1.25,Math.PI);breathe(P,lt);
  cam(lt,[[0,T,[0,16,44],[0,9,26],[0,2,0],[0,2.2,0]]]);
  const c=sstep(s(0)-.3,s(0)+.2,lt)*(1-sstep(e+.1,e+.5,lt));$('card').style.opacity=c;$('black').style.opacity=1-sstep(0,.6,lt);$('vig').style.opacity=1;
  $('g0').innerHTML=lt>s(3)?'Creature Test Place':'???';$('g0').className=lt>s(3)?'on':'';$('g1').className='on';$('g2').className=lt>s(1)?'on':'';$('g3').className=lt>s(4)?'on':'';
  $('g3').innerHTML=lt>s(4)?'<span style="color:#ff5a5a">DO NOT PUBLISH.</span>':'Description: —';
  const k=sstep(e+.4,e+.9,lt);$('title').style.opacity=k*(1-sstep(T-.5,T,lt));$('titlet').innerHTML='8 CREATURES THAT AREN\'T<br>IN THE GAME... <b>YET</b>';$('title').firstChild.style.transform=`scale(${lerp(1.5,1,k)})`;
  return{}};
SC.s01=(lt,T)=>{hubBase();const s=k=>S('02',k),w=k=>S('03',k);
  $('load').style.opacity=1-sstep(2.6,3.2,lt);$('lbar').style.width=(sstep(.2,2.4,lt)*100)+'%';$('lst').textContent=lt<1.3?'Loading place…':'Joining server…';
  players=['P'];hudTxt='CREATURE TEST PLACE';
  const pz=lerp(9,1.25,sstep(3.4,s(2)+1.2,lt));place(P,0,0,pz,Math.PI);if(lt>3.4&&lt<s(2)+1.2)walk(P,lt,.6,6);else breathe(P,lt);P.face='worry';
  if(lt<s(1))cam(lt,[[0,s(1),[-9,6,22],[-7,5,19],[0,1.5,4],[0,1.5,2]]]);
  else if(lt<s(2)){const a=lerp(.3,1.9,sstep(s(1),s(2),lt));camera.position.set(Math.sin(a)*7,3.2,Math.cos(a)*7);camera.lookAt(Math.sin(a)*-12,2.4,Math.cos(a)*-12)}
  else if(lt<w(0)){drawPage(0);cam(lt,[[s(2),w(0),[2.2,2.3,5.5],[1.2,2.2,3.2],[0,1.1,0],[0,1.1,0]]])}
  else{drawPage(0);if(lt>w(0))P.armL.rotation.x=P.armR.rotation.x=-.9;
    if(lt<w(1))cam(lt,[[w(0),w(1),[0,2.05,.62],[0,1.98,.52],[-.4,1.08,-.02],[-.4,1.08,-.02]]]);
    else if(lt<w(2))cam(lt,[[w(1),w(2),[1.4,2.6,3.0],[1.2,2.5,2.6],[0,1.3,0],[0,1.3,0]]]);
    else if(lt<w(3)){const a=lerp(2.6,3.6,sstep(w(2),w(4),lt));camera.position.set(Math.sin(a)*5,1.4,Math.cos(a)*5);camera.lookAt(Math.sin(a)*-12,2.6,Math.cos(a)*-12)}
    else if(lt<w(4)){P.face='smirk';cam(lt,[[w(3),w(4),[.3,1.95,-.45],[.25,1.95,-.3],[0,1.9,1.25],[0,1.9,1.25]]])}
    else{P.face=lt<w(5)?'worry':'shock';cam(lt,[[w(4),T,[0,1.92,.48],[0,1.88,.42],[.42,1.08,-.02],[.42,1.08,-.02]]]);
      if(lt>w(5)){$('redv').style.opacity=.5*sstep(w(5),w(5)+.6,lt);DOORS.forEach((d,i)=>d.inner.material.opacity=Math.floor(lt*7+i)%3?.85:.2)}}}
  return{}};
// ---------- 1 LOADING MAN ----------
SC.c1=(lt,T)=>{if(bookIntro(lt,1,'1a'))return{};const t0=arrive(lt,1,'1a');env('gray');sunAt(X1,-10);
  const b=k=>S('1b',k),c=k=>S('1c',k),d=k=>S('1d',k),e=k=>S('1e',k);
  const FZ=[[b(2)+1.0,c(0)+.5],[d(0)+.7,d(0)+1.3],[d(1)+.2,d(1)+.8],[d(2)-.7,d(2)-.1],[d(3)+.9,d(3)+1.5]];const DST=[null,40,26,15,7,3.2];
  let ft=lt,frz=false,stage=0;FZ.forEach(([a,z])=>{if(lt>=a&&lt<z){ft=a;frz=true}if(lt>=z)stage++});if(frz)stage=FZ.filter(([a,z])=>a<=lt&&z<=lt).length;
  // pixel
  const pz=lerp(6,0,sstep(t0,b(1)+1.5,ft));place(P,X1,0,pz,Math.PI);if(ft>t0&&ft<b(1)+1.5)walk(P,ft,.6,6);else breathe(P,ft);
  P.face=ft<b(2)?'calm':ft<d(2)?'worry':ft<e(1)?'det':'worry';
  // loading man
  drawSpinner(lt);let lmz=null,lry=0;if(stage>=1)lmz=-DST[stage];
  if(lt>=e(1)){const k=sstep(e(1),T,lt);lmz=lerp(-3.2,-30,k);lry=Math.PI;walk(LMN,lt,.5,5)}
  if(lmz!==null){place(LMN,X1,0,lmz,lry);LMN.head.rotation.z=Math.sin(ft*1.3)*.06;if(lt>=e(1))LMN.head.rotation.y=Math.PI*sstep(T-1.6,T-.8,lt)}
  // camera
  if(ft<b(1))cam(ft,[[t0,b(1),[X1+7,3.2,10],[X1+6,2.8,8],[X1,1.2,2],[X1,1.2,0]]]);
  else if(ft<c(0)+.5)cam(ft,[[b(1),c(0),[X1+1.0,2.0,3.0],[X1+.9,1.95,2.6],[X1,1.5,-30],[X1,1.5,-30]]]);
  else if(ft<c(2)){fov(30);cam(ft,[[c(0),c(2),[X1+.7,2.0,2.4],[X1+.7,2.0,2.2],[X1,1.6,-40],[X1,1.6,-40]]])}
  else if(ft<c(3)){fov(40);cam(ft,[[c(2),c(3),[X1+.8,1.6,-33],[X1+.7,1.6,-34],[X1,1.4,-40],[X1,1.5,-40]]])}
  else if(ft<d(0)){fov(45);cam(ft,[[c(3),d(0),[X1+.06,1.92,-38.5],[X1+.03,1.92,-38.9],[X1,1.9,-40],[X1,1.9,-40]]])}
  else if(ft<d(2)-.7){fov(45);cam(ft,[[d(0),d(2),[X1+.9,2.1,2.6],[X1+.9,2.1,2.5],[X1,1.5,-12],[X1,1.5,-12]]])}
  else if(ft<d(3))cam(ft,[[d(2)-.7,d(3),[X1+.18,1.9,-1.25],[X1+.15,1.9,-1.15],[X1,1.85,0],[X1,1.85,0]]]);
  else if(ft<e(0))cam(ft,[[d(3),e(0),[X1+4.6,1.7,-1.6],[X1+4.4,1.7,-1.6],[X1,1.6,-1.6],[X1,1.6,-1.6]]]);
  else if(lt<e(1))cam(lt,[[e(0),e(1),[X1+5,2.4,1.5],[X1+4.6,2.3,1.2],[X1,1.5,-1.8],[X1,1.5,-1.8]]]);
  else cam(lt,[[e(1),T,[X1+.9,2.0,2.4],[X1+.8,2.0,2.2],[X1,1.6,-14],[X1,1.6,-14]]]);
  if(lt>e(0)&&lt<e(1)){$('title').style.opacity=sstep(e(0),e(0)+.3,lt)*(1-sstep(e(1)-.3,e(1),lt));$('titlet').innerHTML='<span style="font-size:60px">4 MINUTES LATER…</span>';$('title').firstChild.style.transform='scale(1)'}
  if(frz){$('lag').style.opacity=1;$('lagi').style.transform=`rotate(${lt*420}deg)`;$('c').style.filter='grayscale(.7) brightness(.75)'}
  players=stage>=1&&lt<T-1?['P','LM']:['P'];return{}};
// ---------- 2 COPYPASTE ----------
function lilyPose(a,t,mode){const tt=Math.max(0,t);a.head.rotation.z=Math.sin(tt*1.7)*.12;a.root.position.y+=Math.abs(Math.sin(tt*3))*.04;
  if(mode==='wave')a.armR.rotation.z=2.5+Math.sin(tt*9)*.35;else breathe(a,tt)}
SC.c2=(lt,T)=>{if(bookIntro(lt,2,'2a'))return{};const t0=arrive(lt,2,'2a');env('park');sunAt(X2,0);
  const b=k=>S('2b',k),c0=S('2c',0),d=k=>S('2d',k),e=k=>S('2e',k),f0=S('2f',0),g0=S('2g',0),h0=S('2h',0);
  const pz=lt<h0?lerp(12,4.5,sstep(t0,b(2),lt)):lerp(4.5,22,sstep(h0,T,lt));place(P,X2+.2,0,pz,lt<h0?Math.PI:0);
  if(lt>t0&&lt<b(2))walk(P,lt,.6,6);else if(lt>=h0)run(P,lt,1);else breathe(P,lt);
  P.face=lt<b(2)?'happy':lt<c0?'worry':lt<d(0)?'calm':lt<g0?'det':'scream';
  place(LY,X2-1,0,0,0);LY.face=lt<f0?'happy':'soft';const wv=t=>(t>c0&&t<E('2c')+.6)||(t>d(2)&&t<E('2d'));
  lilyPose(LY,lt,wv(lt)?'wave':'idle');
  if(lt>=d(0)){const k=sstep(d(0),d(1)-.2,lt);place(LX,lerp(X2-3.5,X2+1.2,k),0,lerp(-7.5,0,k),k<1?Math.atan2(4.7,7.5):0);if(k<1)walk(LX,lt,.6,6);else lilyPose(LX,lt-.5,wv(lt-.5)?'wave':'idle');
    LX.face=lt<g0?'happy':'eyeless';if(lt>g0+.4)LX.head.rotation.y=Math.sin((lt-g0)*14)*.05;if(lt>h0)LX.head.rotation.y=lerp(0,.6,sstep(h0,T,lt))}
  if(lt<b(1))cam(lt,[[t0,b(1),[X2+8,4,15],[X2+6,3.4,13],[X2,1,2],[X2,1.2,1]]]);
  else if(lt<b(2))cam(lt,[[b(1),b(2),[X2+1.2,2.2,8.2],[X2+1.0,2.1,6.8],[X2-1,1.6,0],[X2-1,1.6,0]]]);
  else if(lt<c0)cam(lt,[[b(2),c0,[X2+.55,1.95,3.0],[X2+.5,1.95,3.15],[X2+.2,1.88,4.5],[X2+.2,1.88,4.5]]]);
  else if(lt<d(0))cam(lt,[[c0,d(0),[X2-.4,1.95,2.3],[X2-.5,1.95,2.1],[X2-1,1.85,0],[X2-1,1.85,0]]]);
  else if(lt<d(1))cam(lt,[[d(0),d(1),[X2+5,2.6,6.5],[X2+4.6,2.5,6],[X2-2,1.4,-3],[X2-.5,1.4,-1]]]);
  else if(lt<e(0))cam(lt,[[d(1),e(0),[X2+.1,1.85,4.0],[X2+.1,1.8,3.6],[X2+.1,1.6,0],[X2+.1,1.6,0]]]);
  else if(lt<f0)cam(lt,[[e(0),f0,[X2+1.3,2.1,6.8],[X2+1.1,2.05,6.3],[X2+.1,1.5,0],[X2+.1,1.5,0]]]);
  else if(lt<g0)cam(lt,[[f0,g0,[X2-.7,1.92,1.9],[X2-.75,1.92,1.8],[X2-1,1.85,0],[X2-1,1.85,0]]]);
  else if(lt<h0){fov(40);cam(lt,[[g0,h0,[X2+1.1,1.92,2.1],[X2+1.15,1.92,1.6],[X2+1.2,1.88,0],[X2+1.2,1.88,0]]])}
  else cam(lt,[[h0,T,[X2+.6,1.9,pz+4.5],[X2+.6,1.9,pz+4.5],[X2+.2,1.4,pz],[X2+.2,1.4,pz]]]);
  chat([[e(2)+.3,'PixelPlayz','#ff7a2e',"what's our secret word?"],[f0,'lily_plays','#ff9fd6','pancakes!'],[g0,'lily_plays','#ff9fd6','Hey Pixel! Come play!']],lt);
  players=lt>=d(0)?['P','LY','LY']:['P','LY'];return{}};
// ---------- 3 HOLLOW NOOB ----------
SC.c3=(lt,T)=>{if(bookIntro(lt,3,'3a'))return{};const t0=arrive(lt,3,'3a');env('sky');sunAt(X3,0);
  const b=k=>S('3b',k),c=k=>S('3c',k),d=k=>S('3d',k),e=k=>S('3e',k);
  CL3.forEach((g,i)=>g.position.x+=Math.sin(lt*.1+i)*.01);
  place(HN,X3,.38,0,0);breathe(HN,lt);HN.face=lt<e(0)?'soft':'sad';
  let px=X3+.8,pz=lerp(12,3.2,sstep(t0,b(2),lt)),pry=Math.PI;
  if(lt>=d(2)){const k=sstep(d(2),E('3d'),lt);px=lerp(X3+.8,X3+3.2,k);pz=lerp(3.2,-8,k);pry=Math.atan2(2.4,-11.2)}
  place(P,px,0,pz,pry);if((lt>t0&&lt<b(2))||(lt>d(2)&&lt<E('3d')))walk(P,lt,.6,6);else breathe(P,lt);P.face=lt<b(3)?'calm':lt<d(0)?'worry':'det';
  HN.head.rotation.y=clamp(Math.atan2(px-X3,pz)*1,-1.6,1.6)*(lt>d(2)&&lt<e(0)-.3?1:0);
  if(lt>e(0))HN.armR.rotation.z=lerp(0,1.6,sstep(e(1),e(1)+.4,lt))+Math.sin(lt*6)*.1*sstep(e(1),e(1)+.4,lt);
  if(lt>d(1)-.2)HX.forEach(r=>{r.visible=true;r.position.set(r.userData.x,0,r.userData.z);r.rotation.y=r.userData.ry});
  if(lt<b(1))cam(lt,[[t0,b(1),[X3+15,5,17],[X3+12,4.2,14],[X3,1,0],[X3,1.2,0]]]);
  else if(lt<b(3))cam(lt,[[b(1),b(3),[X3+1.6,2.2,7.2],[X3+1.4,2.1,5.6],[X3,1.6,0],[X3,1.6,0]]]);
  else if(lt<c(0))cam(lt,[[b(3),c(0),[X3+.3,.8,2.8],[X3+.2,.7,2.4],[X3,2.0,0],[X3,2.1,0]]]);
  else if(lt<d(0))cam(lt,[[c(0),d(0),[X3+.15,2.25,2.0],[X3+.12,2.25,1.75],[X3,2.25,0],[X3,2.25,0]]]);
  else if(lt<d(1))cam(lt,[[d(0),d(1),[X3+1.0,1.92,2.0],[X3+.95,1.92,2.1],[X3+.8,1.88,3.2],[X3+.8,1.88,3.2]]]);
  else if(lt<d(2))cam(lt,[[d(1),d(2),[X3+3,3.2,9],[X3+2.6,3,8.5],[X3-1,1.2,-6],[X3,1.2,-6]]]);
  else if(lt<e(0))cam(lt,[[d(2),e(0),[X3+6.5,2.3,2.4],[X3+6.2,2.2,1.6],[X3+1,1.4,-1],[X3+1.5,1.4,-2]]]);
  else if(lt<e(1)+.6)cam(lt,[[e(0),e(1)+.6,[X3+.15,2.25,2.0],[X3+.12,2.25,1.8],[X3,2.25,0],[X3,2.25,0]]]);
  else cam(lt,[[e(1)+.6,T,[X3+4,3,7],[X3+5,3.8,9],[X3,1.4,0],[X3,1.4,0]]]);
  players=['P','HN'];return{}};
// ---------- 4 MR PATCH ----------
SC.c4=(lt,T)=>{if(bookIntro(lt,4,'4a'))return{};const t0=arrive(lt,4,'4a');env('bug');sunAt(X4,-8);
  const b=k=>S('4b',k),c=k=>S('4c',k),d=k=>S('4d',k),e=k=>S('4e',k);
  TREES4.forEach((tr,i)=>{const k=sstep(d(0)+.15+i*.12,d(0)+.5+i*.12,lt);tr.g.position.y=tr.fy*(1-k)+Math.sin(lt*2+i)*.15*(1-k);tr.g.rotation.z=(1-k)*Math.sin(lt+i)*.2});
  const sk=sstep(d(1)+.1,d(1)+.8,lt);stairs.rotation.x=lerp(.45,0,sk);stairs.position.y=lerp(-1.3,0,sk);
  BLK4.forEach((o,i)=>{const k=sstep(d(0)+.2,d(0)+.9,lt);o.m.visible=k<1;o.m.scale.multiplyScalar(1);o.m.position.set(o.p.x,o.p.y+Math.sin(lt*1.5+o.r)*.3,o.p.z);o.m.rotation.set(lt*.7+o.r,lt*.5,0);if(k>0)o.m.position.y=lerp(o.p.y,-3,k)});
  const G=NPC[2];const gk=sstep(d(3)+.1,d(3)+.6,lt);if(gk<1){place(G,X4+6,0,-5.45,0);G.face='shock';G.root.rotation.z=Math.sin(lt*31)*.04;G.root.position.x+=Math.sin(lt*47)*.03;G.root.scale.setScalar(1-gk);G.armL.rotation.z=-.4;G.armR.rotation.z=.4}
  if(gk>0&&gk<1)fxBurst({x:X4+6,y:.6,z:-5.6},lt-d(3),true,.8,'#6adf6a',1.3);
  // patch
  PATCH.root.visible=lt>=c(0)-.2;PATCH.root.scale.setScalar(2.4);let ppx=X4-3,ppz=lerp(-34,-14,sstep(c(0),c(2),lt)),pry=0;
  if(lt>=d(2)){const k=sstep(d(2),d(3),lt);ppx=lerp(X4-3,X4+3.4,k);ppz=lerp(-14,-9.2,k);pry=lerp(0,.6,k)}
  PATCH.root.position.set(ppx,0,ppz);PATCH.root.rotation.y=pry;const pw=(lt>c(0)&&lt<c(2))||(lt>d(2)&&lt<d(3));const ws=pw?Math.sin(lt*4):0;
  PATCH.legL.rotation.x=ws*.5;PATCH.legR.rotation.x=-ws*.5;PATCH.armL.rotation.x=-ws*.4;PATCH.armR.rotation.x=ws*.4;
  if(lt>d(0)&&lt<d(2))PATCH.armR.rotation.set(-2.4,0,0);if(lt>d(3)-.2&&lt<e(0))PATCH.armR.rotation.set(-1.4,0,0);
  PATCH.head.rotation.y=lt>e(1)?lerp(0,-.35,sstep(e(1),e(1)+.6,lt)):0;
  // pixel
  let px=X4+2,pz=lerp(9,4,sstep(t0,b(1),lt)),py=0,pr=Math.PI;
  if(lt>=e(0)){px=X4+4.6;pz=-4.7;pr=Math.PI}
  if(lt>=e(2)){const k=sstep(e(2),T-.6,lt);const path=[[X4+4.6,-4.7],[X4,-7.6],[X4,-12.4],[X4,-13.4]];const seg=k*3;const i=Math.min(2,Math.floor(seg)),u=seg-i;px=lerp(path[i][0],path[i+1][0],u);pz=lerp(path[i][1],path[i+1][1],u);
    pr=Math.atan2(path[i+1][0]-path[i][0],path[i+1][1]-path[i][1]);py=clamp((-8-pz)/.6,0,8)*.4*(pz<-7.7?1:0);if(pz<-12.5)py=3.4}
  place(P,px,py,pz,pr);if((lt>t0&&lt<b(1))||(lt>e(2)&&lt<T-.6))walk(P,lt,.4,4);else breathe(P,lt);
  if(lt>e(0)&&lt<e(2)){P.root.position.y-=.15*sstep(e(0),e(0)+.4,lt);P.legL.rotation.x=P.legR.rotation.x=-.5;P.armL.rotation.x=P.armR.rotation.x=.6}
  P.face=lt<c(0)?'worry':lt<d(0)?'shock':lt<e(0)?'worry':lt<e(1)?'smirk':lt<e(2)?'shock':'det';
  if(lt<b(1))cam(lt,[[t0,b(1),[X4+10,5,12],[X4+8,4.5,10],[X4,2,-8],[X4,2,-8]]]);
  else if(lt<b(2))cam(lt,[[b(1),b(2),[X4-1,2.4,4],[X4-1.5,2.4,2.5],[X4-6,4.5,-8],[X4-1,1.2,-9]]]);
  else if(lt<b(3))cam(lt,[[b(2),b(3),[X4+4.2,1.8,-2.2],[X4+4.4,1.8,-2.6],[X4+6,1.6,-6],[X4+6,1.6,-6]]]);
  else if(lt<c(0))cam(lt,[[b(3),c(0),[X4+3,3.5,8],[X4+2.6,3.4,7],[X4,3,-8],[X4,3,-8]]]);
  else if(lt<c(2))cam(lt,[[c(0),c(2),[X4+1,1,3],[X4+.8,1,2],[X4-3,4,-22],[X4-3,4.4,-16]]]);
  else if(lt<c(3))cam(lt,[[c(2),c(3),[X4+1.5,4.2,-5.5],[X4+1.5,3.4,-5.5],[X4-3,5.6,-14],[X4-3,1.6,-14]]]);
  else if(lt<d(0))cam(lt,[[c(3),d(0),[X4-1.2,.6,-7.5],[X4-1.4,.6,-8],[X4-3,4.6,-14],[X4-3,4.8,-14]]]);
  else if(lt<d(1))cam(lt,[[d(0),d(1),[X4+7,4,7],[X4+6.5,4,6.4],[X4-4,2.5,-12],[X4-4,2.4,-12]]]);
  else if(lt<d(2))cam(lt,[[d(1),d(2),[X4+4,2.6,-2.5],[X4+3.8,2.6,-3],[X4,1.2,-10],[X4,1.4,-10]]]);
  else if(lt<e(0))cam(lt,[[d(2),e(0),[X4+2.6,2.6,-.4],[X4+2.6,2.8,-1],[X4+5,2.2,-7],[X4+5,2.2,-7]]]);
  else if(lt<e(1))cam(lt,[[e(0),e(1),[X4+2.6,1.6,-2.2],[X4+2.7,1.6,-2.5],[X4+4.6,1.4,-5],[X4+4.6,1.4,-5]]]);
  else if(lt<e(2))cam(lt,[[e(1),e(2),[X4+2.0,4.5,-5.0],[X4+2.1,4.5,-5.3],[X4+3.4,4.5,-9.2],[X4+3.4,4.5,-9.2]]]);
  else cam(lt,[[e(2),T,[X4-6,3.2,-3],[X4-6.5,4,-5.5],[X4+1,2,-9],[X4,3.4,-12]]]);
  if(lt>t0&&lt<c(0))$('glitch').style.opacity=Math.floor(lt*13)%9===0?.45:0;
  if(gk>0&&gk<1)$('glitch').style.opacity=.5;
  players=gk<1?['P','N2']:['P'];return{}};
// ---------- 5 SPECTATOR ----------
SC.c5=(lt,T)=>{if(bookIntro(lt,5,'5a'))return{};const t0=arrive(lt,5,'5a');env('field');sunAt(X5,-5);scene.fog.far=400;
  const b=k=>S('5b',k),c=k=>S('5c',k),d=k=>S('5d',k),e=k=>S('5e',k);
  EYE.visible=lt>c(2)-.2;const part=sstep(c(2),c(3)+.4,lt)*(1-sstep(e(3)+.4,T,lt));CL5.forEach((o,i)=>{o.g.position.x=X5+o.x*(1+2.6*part);o.g.position.y+=Math.sin(lt*.3+i)*.005});
  EYE.position.set(X5,46,-95);EYE.scale.setScalar(1.6);EYE.lookAt(X5,1.8,0);let lid=1;if(lt>e(1)&&lt<e(2))lid=.55;if(lt>=e(2)&&lt<e(2)+.6)lid=1-Math.sin(sstep(e(2),e(2)+.6,lt)*Math.PI);if(lt>e(3))lid=lerp(1,.3,sstep(e(3),T,lt));eyeLid(lid);
  let n=0;if(lt>b(3))n=1;if(lt>c(0))n=2;if(lt>c(1))n=5;if(lt>c(2)+.8)n=6;if(lt>d(0))n=7;if(lt>d(1)+.5)n=8;if(lt>e(1))n=9;if(lt>e(3))n=0;
  if(lt>b(3)-.1){$('spec').style.display='block';$('specn').textContent=n;$('spec').style.color=n>=8?'#ff8a8a':'#fff'}
  place(P,X5,0,0,Math.PI);P.face=lt<b(2)?'happy':lt<d(2)?'worry':lt<e(1)?'happy':lt<e(3)?'shock':'happy';breathe(P,lt);
  if(lt>=d(2)&&lt<e(0)){P.root.rotation.y=0;P.face='smirk'}
  if(lt>=e(0)&&lt<e(1)){const u=lt-e(0);P.root.rotation.y=0;
    if(u<.8){const k=u/.8;P.root.position.y=Math.sin(k*Math.PI)*1.6;P.root.rotation.x=-k*Math.PI*2;P.legL.rotation.x=P.legR.rotation.x=-1.2*Math.sin(k*Math.PI)}
    else if(u<1.6){const k=(u-.8)/.8;P.root.position.y=Math.sin(k*Math.PI)*1.6;P.root.rotation.x=-k*Math.PI*2;P.legL.rotation.x=P.legR.rotation.x=-1.2*Math.sin(k*Math.PI)}
    else{P.armL.rotation.z=-2.4+Math.sin(u*10)*.5;P.armR.rotation.z=2.4+Math.sin(u*10+3)*.5;P.root.rotation.y=Math.sin(u*5)*.5;P.legL.rotation.x=Math.sin(u*10)*.5;P.legR.rotation.x=-Math.sin(u*10)*.5}}
  if(lt<b(1))cam(lt,[[t0,b(1),[X5+6,2,9],[X5+5,2.2,7.5],[X5,2,-10],[X5,2.4,-10]]]);
  else if(lt<b(2))cam(lt,[[b(1),b(2),[X5+2,1.5,4],[X5+2,1.4,3.6],[X5,3,-20],[X5,20,-60]]]);
  else if(lt<c(0))cam(lt,[[b(2),c(0),[X5+.4,1.8,-1.5],[X5+.35,1.75,-1.35],[X5,1.95,0],[X5,1.95,0]]]);
  else if(lt<c(2))cam(lt,[[c(0),c(2),[X5+1.5,1.2,4],[X5+1.4,1.1,3.6],[X5,16,-80],[X5,18,-80]]]);
  else if(lt<c(4)){fov(lerp(38,30,sstep(c(2),c(4),lt)));cam(lt,[[c(2),c(4),[X5,6,0],[X5,6,-2],[X5,44,-95],[X5,45,-95]]])}
  else if(lt<d(0))cam(lt,[[c(4),d(0),[X5+12,2.6,18],[X5+13,3,20],[X5,22,-60],[X5,22,-60]]]);
  else if(lt<d(1)){fov(28);cam(lt,[[d(0),d(1),[X5,10,-20],[X5,10.5,-22],[X5,46,-95],[X5,46,-95]]])}
  else if(lt<d(2))cam(lt,[[d(1),d(2),[X5+.4,1.8,-1.5],[X5+.35,1.8,-1.4],[X5,1.95,0],[X5,1.95,0]]]);
  else if(lt<e(1))cam(lt,[[d(2),e(1),[X5+3.6,1.8,6.4],[X5+3.2,1.7,6],[X5,1.6,0],[X5,1.6,0]]]);
  else if(lt<e(3)){fov(30);cam(lt,[[e(1),e(3),[X5,10,-20],[X5,10.3,-21.5],[X5,46,-95],[X5,46,-95]]])}
  else cam(lt,[[e(3),T,[X5+4,2,7],[X5+5,2.4,8.5],[X5,1.5,0],[X5,1.8,0]]]);
  if(lt>d(0)&&lt<d(2))$('redv').style.opacity=.55;
  chat([[e(0)+1.6,'PixelPlayz','#ff7a2e','why did the noob cross the road??'],[e(0)+2.3,'PixelPlayz','#ff7a2e','TO RESPAWN ON THE OTHER SIDE']],lt);if(lt>e(1))$('chat2').style.display='none';
  if($('chat2').style.display==='block')$('spec').style.top='110px';
  players=['P'];return{}};
// ---------- 6 GLITCHMOUTH ----------
SC.c6=(lt,T)=>{if(bookIntro(lt,6,'6a'))return{};const t0=arrive(lt,6,'6a');env('dark');sunAt(X6,-10);
  const b=k=>S('6b',k),c=k=>S('6c',k),d=k=>S('6d',k),e=k=>S('6e',k);
  hangL.forEach((l,i)=>l.intensity=(Math.floor(lt*9+i*3)%23===0?.4:3.2));
  // pixel
  let pz=lerp(5,-8,sstep(t0,b(2),lt)),px=X6+lerp(0,2.2,sstep(b(1),b(2),lt));if(lt>=d(0))pz=lerp(-8,-10.2,sstep(d(0),d(1),lt));
  place(P,px,0,pz,Math.PI);if(lt<c(0)){if(lt>t0&&lt<b(2))walk(P,lt,.45,5);else breathe(P,lt)}else{sneak(P,lt);if(!(lt>d(0)&&lt<d(1))){P.legL.rotation.x=P.legR.rotation.x=0;P.legL.rotation.x=-.4;P.legR.rotation.x=.2}}
  P.face=lt<b(2)?'worry':lt<e(0)?'worry':lt<e(1)+1?'shock':'sad';
  // monster
  let gz=null;if(lt>=c(0))gz=lerp(-30,-16,sstep(c(0),d(1),lt));if(lt>=d(1))gz=lerp(-16,-1,sstep(d(1),d(2)+.4,lt));if(lt>=e(1))gz=lerp(-1,10,sstep(e(1)+.6,T,lt));
  const mouth=lt>c(3)-.2&&lt<d(0)?.9:lt>e(0)&&lt<e(1)?.55:.18+.08*Math.sin(lt*3);
  if(gz!==null){GM.visible=true;GM.position.set(X6-.8,0,gz);GM.rotation.y=lt>e(0)&&lt<e(1)+.6?lerp(0,-1.1,sstep(e(0),e(0)+.7,lt))*(1-sstep(e(1),e(1)+.6,lt)):0;gmAnim(lt,mouth,lt>e(0)&&lt<e(1)?.3:1)}
  if(lt<b(1))cam(lt,[[t0,b(1),[X6+.4,2.2,9],[X6+.3,2.1,7.5],[X6,1.5,-15],[X6,1.5,-15]]]);
  else if(lt<b(2))cam(lt,[[b(1),b(2),[X6+2.0,1.9,pz-1.8],[X6+2.1,1.9,pz-1.7],[px,1.9,pz],[px,1.9,pz]]]);
  else if(lt<c(0))cam(lt,[[b(2),c(0),[X6+.2,1.4,-1],[X6+.2,1.5,-2],[X6,1.6,-24],[X6,1.6,-24]]]);
  else if(lt<c(2)){fov(40);cam(lt,[[c(0),c(2),[X6-.1,1.2,-5.6],[X6-.1,1.2,-6.0],[X6-.8,2,-26],[X6-.8,2,-22]]])}
  else if(lt<c(3))cam(lt,[[c(2),c(3),[X6+1.4,2.5,gz+3.2],[X6+1.2,2.6,gz+2.8],[X6-.8,2,gz],[X6-.8,2.2,gz]]]);
  else if(lt<d(0)){fov(62);cam(lt,[[c(3),d(0),[X6-.8,3.0,gz+3.2],[X6-.8,3.0,gz+2.4],[X6-.8,3.0,gz],[X6-.8,3.0,gz]]])}
  else if(lt<d(1))cam(lt,[[d(0),d(1),[X6+2.0,1.0,-6],[X6+1.9,1.0,-6.6],[px,1.2,pz],[px,1.2,pz]]]);
  else if(lt<d(2)+.4){const k=gz;cam(lt,[[d(1),d(2)+.4,[X6+1.7,1.0,-14],[X6+1.7,1.0,-14.2],[X6+1.0,1.5,-6],[X6+1.0,1.5,-6]]])}
  else if(lt<d(3))cam(lt,[[d(2)+.4,d(3),[X6+1.5,1.55,pz-1.7],[X6+1.5,1.55,pz-1.6],[px,1.45,pz],[px,1.45,pz]]]);
  else if(lt<e(0))cam(lt,[[d(3),e(0),[X6+3.6,1.6,-13],[X6+3.4,1.6,-12.6],[X6-.5,1.8,-1],[X6-.5,1.8,-1]]]);
  else if(lt<e(1)){fov(42);cam(lt,[[e(0),e(1),[X6+2.2,2.4,-7.5],[X6+2,2.4,-7],[X6-.8,2.6,gz],[X6-.8,2.6,gz]]])}
  else cam(lt,[[e(1),T,[X6+2.0,1.55,pz-1.7],[X6+1.95,1.55,pz-1.8],[px,1.45,pz],[px,1.45,pz]]]);
  if(lt>b(2)&&lt<c(0)){$('title').style.opacity=sstep(b(2),b(2)+.3,lt)*(1-sstep(c(0)-.3,c(0),lt));$('titlet').innerHTML='<span style="font-size:64px;color:#c9b6ff">STAY QUIET.</span>';$('title').firstChild.style.transform='scale(1)'}
  // menu + cursor
  if(lt>d(3)-.2&&lt<T-.5){$('menu').style.display='flex';const cu=$('cursor');cu.style.display='block';
    const a=sstep(d(3),d(3)+1.8,lt),r=sstep(e(1),e(1)+3.2,lt);const x=lerp(lerp(700,60,a),700,r),y=lerp(lerp(420,52,a),420,r);
    cu.style.left=(x+Math.sin(lt*31)*2*(lt>e(0)&&lt<e(1)?1:0))+'px';cu.style.top=y+'px';$('menu').style.background=a>.95&&r<.05?'rgba(90,90,120,.9)':'rgba(20,22,30,.7)'}
  if(lt>c(3)&&lt<d(0)||lt>e(0)&&lt<e(1)+.5)$('redv').style.opacity=.6;
  players=['P'];return{}};
// ---------- 7 LAST ADMIN ----------
SC.c7=(lt,T)=>{if(bookIntro(lt,7,'7a'))return{};const t0=arrive(lt,7,'7a');env('town');sunAt(X7,0);
  const b=k=>S('7b',k),c=k=>S('7c',k),d=k=>S('7d',k),e=k=>S('7e',k);
  const alive=NPC.map(()=>true);const fx=[];
  NPCD.forEach((dd,i)=>{const a=NPC[i];if(i===1&&lt>c(3)+.15)return;const dk=i===2?sstep(c(4)+.1,c(4)+.6,lt):0;if(dk>=1)return;
    const ph=i*1.7,w=i%3===0;let x=X7+dd[3],z=dd[4];if(w&&!(i===0&&lt>c(2))){x+=Math.sin(lt*.4+ph)*1.2;z+=Math.cos(lt*.4+ph)*1.2}
    place(a,x,0,z,w?lt*.4+ph+Math.PI/2:Math.atan2(X7+2-x,-1-z)+Math.sin(lt*.5+ph)*.3);if(w&&!(i===0&&lt>c(2)))walk(a,lt+ph,.5,6);else breathe(a,lt+ph);
    a.face=lt>c(2)?'shock':['calm','happy','smirk'][i%3];if(i===2&&dk>0){a.root.scale.setScalar(1-dk);fx.push([x,z])}
    if(i===0&&lt>c(2)){ICE.visible=true;ICE.position.set(x,1.45,z);ICE.rotation.y=.2}});
  if(lt>c(3)&&lt<c(3)+.9)fxBurst({x:X7+5,y:.4,z:-6},lt-c(3),true,.8,'#ffd23f',1.2);
  if(lt>c(4)&&lt<c(4)+.9)fxBurst({x:X7-3,y:.4,z:3},lt-c(4),true,.9,'#ff3b3b',1.4);
  // admin
  place(ADM,X7+2,0,-1,.25);breathe(ADM,lt);if(lt>c(1)&&lt<c(5)){ADM.armR.rotation.x=-1.2;ADM.armL.rotation.x=-1.2}
  if(lt>e(1))ADM.head.rotation.x=.35*sstep(e(1),e(1)+.6,lt);
  ADM.head.getWorldPosition(V3);crown.visible=true;const ck=sstep(e(0)+.1,e(0)+.8,lt);
  crown.position.set(V3.x+ck*.5,lerp(V3.y+.62,.1,ck*ck),V3.z+ck*.4);crown.rotation.set(ck*1.4,ck*2,ck*.6);if(ck>=1)crown.position.y=.12;
  // pixel
  let px=X7,pz=8,py=.38,pr=Math.PI;if(lt>=d(1)){const k=sstep(d(1),d(2)-.2,lt);px=lerp(X7,X7+3.3,k);pz=lerp(8,15.6,k);py=k>0?0:.38;pr=Math.atan2(3.3,7.6)}if(lt>=d(2))pr=0;
  place(P,px,py,pz,pr);if(lt>d(1)&&lt<d(2)-.2)run(P,lt,1);else breathe(P,lt);P.face=lt<c(2)?'worry':lt<d(0)?'shock':'det';
  const pk=sstep(d(3)+.3,d(3)+.8,lt);if(lt>d(3)){P.torso.rotation.x=.4*(1-pk*.6);P.armR.rotation.x=-1.5;P.armL.rotation.x=-1.5}plug.position.z=lerp(16.5,15.9,pk);adminPad.material.emissiveIntensity=lerp(1.4,0,pk);adminPad.material.color.set(pk>.5?'#6a6a5a':'#ffd23f');
  if(lt<b(1))cam(lt,[[t0,b(1),[X7+14,8,19],[X7+12,7,16],[X7,1,-2],[X7,1,-2]]]);
  else if(lt<b(2))cam(lt,[[b(1),b(2),[X7-4,2.4,10],[X7-3.6,2.3,9],[X7,1.3,-2],[X7,1.3,-2]]]);
  else if(lt<b(3))cam(lt,[[b(2),b(3),[X7+2.9,2.7,1.0],[X7+2.8,2.6,.8],[X7+2,2.3,-1],[X7+2,2.3,-1]]]);
  else if(lt<c(0))cam(lt,[[b(3),c(0),[X7+2.4,1.95,.35],[X7+2.38,1.95,.25],[X7+2,1.9,-1],[X7+2,1.9,-1]]]);
  else if(lt<c(2))cam(lt,[[c(0),c(2),[X7+4.2,2,3.2],[X7+4,2,2.8],[X7+2,1.6,-1],[X7+2,1.6,-1]]]);
  else if(lt<c(3))cam(lt,[[c(2),c(3),[X7-3.6,2,1.2],[X7-3.8,2,1],[X7-6,1.3,-2],[X7-6,1.3,-2]]]);
  else if(lt<c(4))cam(lt,[[c(3),c(4),[X7+3,2,-2.5],[X7+3.1,2,-2.7],[X7+5,1.2,-6],[X7+5,1.2,-6]]]);
  else if(lt<c(5))cam(lt,[[c(4),c(5),[X7-1,2,6.2],[X7-1.2,2,6],[X7-3,1,3],[X7-3,1,3]]]);
  else if(lt<d(0))cam(lt,[[c(5),d(0),[X7+10,5,12],[X7+9,4.6,11],[X7,1,-2],[X7,1,-2]]]);
  else if(lt<d(1))cam(lt,[[d(0),d(1),[X7+.45,2.3,6.3],[X7+.4,2.3,6.4],[X7,2.25,8],[X7,2.25,8]]]);
  else if(lt<d(2))cam(lt,[[d(1),d(2),[X7-3.5,3.6,8.5],[X7-3.2,3.4,9.5],[X7+1,.6,14.5],[X7+1.5,.6,15]]]);
  else if(lt<d(3))cam(lt,[[d(2),d(3),[X7+.4,3,13.4],[X7+.3,3.1,13.7],[X7,3.3,16.7],[X7,3.3,16.7]]]);
  else if(lt<e(0))cam(lt,[[d(3),e(0),[X7+5.4,1.7,13.4],[X7+5.2,1.6,13.8],[X7+3.5,.8,16],[X7+3.5,.8,16]]]);
  else if(lt<e(1))cam(lt,[[e(0),e(1),[X7+3.8,2.3,1.8],[X7+3.7,2.1,1.6],[X7+2.2,1.3,-1],[X7+2.3,.6,-.6]]]);
  else cam(lt,[[e(1),T,[X7+2.9,2.1,1.3],[X7+2.6,2.0,.8],[X7+2,1.8,-1],[X7+2,1.8,-1]]]);
  const AN='[ADMIN] ▇▇▇▇',AC='#ff4b4b';
  chat([[c(1)+.3,'','#9aa3b4','▇▇▇▇ is typing…'],[c(2)-.1,AN,AC,'/freeze TurboTom'],[c(3)-.1,AN,AC,'/kick mia.builds'],[c(3)+.4,'','#ffd23f','mia.builds was kicked from the server'],[c(4)-.1,AN,AC,'/delete Guest_391'],[c(4)+.5,'','#ff5a5a','Guest_391 no longer exists'],[E('7e')+.3,'▇▇▇▇','#cfd6e6','thank you.']],lt);
  if(lt>c(5)+1&&lt<E('7e')+.3)$('chat2').style.display='none';
  const pl=['P','ADM','LY'];NPCD.forEach((dd,i)=>{if(i===1&&lt>c(3)+.15)return;if(i===2&&lt>c(4)+.4)return;pl.push('N'+i)});
  place(LY,X7+4,0,4,-2.4);breathe(LY,lt);LY.face=lt>c(2)?'shock':'calm';
  players=pl.slice(0,8).concat(pl.length>8?[]:[]);$('pcount');players._n=pl.length;return{}};
// ---------- 8 SHELLY ----------
SC.c8=(lt,T)=>{if(bookIntro(lt,8,'8a'))return{};const t0=arrive(lt,8,'8a');env('spawn');
  const b=k=>S('8b',k),c0=S('8c',0),d=k=>S('8d',k),e=k=>S('8e',k),f=k=>S('8f',k),g0=S('8g',0);
  const pz=lerp(10,-38,sstep(b(0),f(1),lt));sunAt(X8,pz-4);const pw=lt>b(0)&&lt<f(1);
  place(P,X8,lt<b(0)?.38:0,pz,Math.PI);if(pw)walk(P,lt,.5,6);else breathe(P,lt);
  P.face=lt<d(0)?'happy':lt<f(0)?'worry':lt<g0?'det':'smirk';
  let sc=.45;sc=lerp(sc,.85,sstep(d(2),d(2)+.8,lt));sc=lerp(sc,1.9,sstep(d(3),d(3)+.8,lt));sc=lerp(sc,7.5,sstep(E('8e')+.2,f(0)+1.0,lt));
  SH.visible=true;SH.scale.setScalar(sc);const sx=X8+lerp(1.0,0,sstep(1.5,3,sc));const sz=pz+1.0+sc*.85;SH.position.set(sx,Math.abs(sz-10)<2.6?.34:0,sz);SH.rotation.y=Math.PI;
  const wt=lt*7;SH.legs.forEach((l,i)=>l.rotation.x=pw?Math.sin(wt+i*Math.PI/2*(i%2?1:3))*.6:0);SH.body.position.y=pw?Math.abs(Math.sin(wt))*.03:0;
  const tk=speaking('S',lt0())&&Math.sin(lt*19)>-.2;SH.face.material.map=tk?SH.f1:SH.f0;SH.head.rotation.x=(lt>c0-.3&&lt<E('8c')+.5)||(lt>e(0)-.3&&lt<E('8e')+.5)?-.5:-.15+Math.sin(lt*2)*.05;
  if(lt>g0)SH.head.rotation.x=-.2+Math.sin(lt*14)*.08;
  $('inv').style.display=lt>b(0)?'block':'none';$('invn').textContent=lt>g0+.2?'×2':'×3';$('invn').style.color=lt>g0+.2?'#ff5a5a':'#ffd23f';
  const sh=k=>[sx,.55*sc,sz-.6*sc];
  if(lt<b(1))cam(lt,[[t0,b(1),[X8+7,3.5,17],[X8+6,3.2,15],[X8,1,8],[X8,1,8]]]);
  else if(lt<b(2))cam(lt,[[b(1),b(2),[sx+1.0,.55,sz-1.6],[sx+.9,.5,sz-1.4],[sx,.42,sz-.4],[sx,.42,sz-.4]]]);
  else if(lt<c0)cam(lt,[[b(2),c0,[X8+5,1.8,pz+1],[X8+5,1.8,pz+1],[X8+.5,.8,pz+1],[X8+.5,.8,pz+1]]]);
  else if(lt<d(0))cam(lt,[[c0,d(0),[sx+.5,.45,sz-1.3],[sx+.45,.45,sz-1.2],[sx,.5,sz-.4],[sx,.5,sz-.4]]]);
  else if(lt<d(1))cam(lt,[[d(0),d(1),[X8+.3,1.9,pz-1.6],[X8+.3,1.9,pz-1.5],[X8,1.88,pz],[X8,1.88,pz]]]);
  else if(lt<d(3))cam(lt,[[d(1),d(3),[X8+6,2.2,pz+1.5],[X8+6,2.2,pz+1.5],[X8+.5,.9,pz+1.5],[X8+.5,.9,pz+1.5]]]);
  else if(lt<e(0))cam(lt,[[d(3),e(0),[X8+4.5,1.6,pz+.8],[X8+4.5,1.6,pz+.8],[X8+.5,1.2,pz+1.6],[X8+.5,1.2,pz+1.6]]]);
  else if(lt<f(0))cam(lt,[[e(0),f(0),[sx+1.6,1.4,sz-3.2],[sx+1.5,1.4,sz-3.0],[sx,1.2,sz-1.1],[sx,1.2,sz-1.1]]]);
  else if(lt<f(1)){fov(60);cam(lt,[[f(0),f(1),[X8-3,1,-43],[X8-3,1.1,-43],[X8,4,pz+5],[X8,5,pz+5]]])}
  else if(lt<f(2))cam(lt,[[f(1),f(2),[X8+1.4,.9,pz-2.2],[X8+1.4,.9,pz-2.3],[sx,5.5,sz-4],[sx,5.8,sz-4]]]);
  else if(lt<g0)cam(lt,[[f(2),g0,[X8+.3,1.9,pz-1.6],[X8+.3,1.9,pz-1.5],[X8,1.88,pz],[X8,1.88,pz]]]);
  else cam(lt,[[g0,T,[X8+.9,2.0,pz-2.6],[X8+1.2,2.6,pz-4],[X8,1.9,pz],[X8,3,pz+3]]]);
  players=['P'];hudTxt='DOOR 8';return{}};
function lt0(){return window.__t}
// ---------- OUTRO ----------
SC.s9=(lt,T)=>{hubBase();const a=k=>S('9a',k),b=k=>S('9b',k),c=k=>S('9c',k),d=k=>S('9d',k);
  drawPage(lt<b(0)-.3?8:9);place(P,0,0,1.25,Math.PI);P.armL.rotation.x=P.armR.rotation.x=-.9;breathe(P,lt);P.face=lt<b(1)?'worry':lt<d(0)?'shock':lt<d(2)?'det':'worry';
  DOORS.forEach(D=>D.inner.material.opacity=.25);
  const on=d(2)-.2;
  if(lt>on){const mk=i=>sstep(on+i*.18,on+i*.18+.2,lt)>0;DOORS.forEach((D,i)=>{if(mk(i))D.inner.material.opacity=.95});
    const pl=(a,i,y=0)=>{if(!mk(i))return;const p=doorPt(i,.6,0);place(a,p[0],y,p[2],DOORS[i].a+Math.PI)};
    pl(LMN,0);drawSpinner(lt);pl(LX,1);LX.face='stare';pl(HN,2);
    if(mk(3)){const p=doorPt(3,.6,0);PATCH.root.visible=true;PATCH.root.scale.setScalar(1.45);PATCH.root.position.set(p[0],0,p[2]);PATCH.root.rotation.y=DOORS[3].a+Math.PI;PATCH.legL.rotation.x=PATCH.legR.rotation.x=0}
    if(mk(4)){const p=doorPt(4,.6,2.3);EYE.visible=true;EYE.scale.setScalar(.1);EYE.position.set(...p);EYE.lookAt(0,1.8,1.25);eyeLid(1)}
    if(mk(5)){const p=doorPt(5,.6,0);GM.visible=true;GM.scale.setScalar(.85);GM.position.set(p[0],0,p[2]);GM.rotation.y=DOORS[5].a+Math.PI;gmAnim(lt,.3)}
    pl(ADM,6);
    if(mk(7)){const p=doorPt(7,.2,0);SH.visible=true;SH.scale.setScalar(1.6);SH.position.set(p[0],0,p[2]);SH.rotation.y=DOORS[7].a+Math.PI;SH.face.material.map=SH.f0;SH.head.rotation.x=-.2}}
  if(lt<a(1))cam(lt,[[0,a(1),[7,4.2,9],[6,3.8,8],[0,1.2,0],[0,1.2,0]]]);
  else if(lt<b(0))cam(lt,[[a(1),b(0),[0,2.05,.62],[0,1.98,.52],[0,1.08,-.02],[0,1.08,-.02]]]);
  else if(lt<c(0))cam(lt,[[b(0),c(0),[0,2.0,.58],[0,1.95,.5],[0,1.08,-.02],[0,1.08,-.02]]]);
  else if(lt<c(1))cam(lt,[[c(0),c(1),[-.4,1.75,.32],[-.4,1.7,.28],[-.4,1.08,-.02],[-.4,1.08,-.02]]]);
  else if(lt<d(0))cam(lt,[[c(1),d(0),[.4,1.75,.32],[.4,1.7,.28],[.4,1.08,-.02],[.4,1.08,-.02]]]);
  else if(lt<d(2))cam(lt,[[d(0),d(2),[.2,1.95,-.35],[.18,1.95,-.25],[0,1.9,1.25],[0,1.9,1.25]]]);
  else if(lt<d(3)){const u=sstep(d(2),d(3),lt),an=lerp(.4,2.2,u);camera.position.set(Math.sin(an)*8,6.5,Math.cos(an)*8);camera.lookAt(0,1.4,0)}
  else cam(lt,[[d(3),T,[0,2.6,6.5],[0,2.4,5],[0,1.7,0],[0,1.8,-4]]]);
  if(lt>c(0)&&lt<d(0))$('redv').style.opacity=.35;
  const k=sstep(E('9d')+.3,E('9d')+.8,lt);$('title').style.opacity=k;$('titlet').innerHTML='WHICH ONE<br><b>NEXT?</b> <span style="font-size:60px">1–8</span>';$('title').firstChild.style.transform=`scale(${lerp(1.5,1,k)})`;
  $('black').style.opacity=Math.max(k*.4,sstep(T-1.0,T,lt));
  players=lt>d(2)?['P','LM','LY','HN','ADM']:['P'];hudTxt='CREATURE TEST PLACE';return{}};
