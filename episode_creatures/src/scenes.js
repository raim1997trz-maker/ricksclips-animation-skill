
B.build();
// ---- avatars ----
const P=makeAvatar(scene,{name:'PixelPlayz',hair:'#5a3a1a',shirt:'#ff7a2e',design:'hoodie',pants:'#2f3a5a',backpack:'#2a6cff',shoes:'#ffffff',sp:'P'});
const LYo={name:'lily_plays',hair:'#ff7ab8',ponytail:true,lashes:true,blush:true,shirt:'#9a5aff',design:'tee',pants:'#2a2a44',shoes:'#ffffff'};
const LY=makeAvatar(scene,{...LYo,sp:'L'});const LX=makeAvatar(scene,{...LYo,sp:'X'});
const LMN=makeAvatar(scene,{name:'',skin:'#8c8f95',shirt:'#7a7d84',pants:'#6a6d73',shoes:'#5a5d63'});LMN.fixed=true;LMN.headSide.map=lmFace.t;
const HN=makeAvatar(scene,{name:'new_player_1',shirt:'#e8e8e8',pants:'#6a6d73',shoes:'#333333',sp:'H'});
const ADM=makeAvatar(scene,{name:'[ADMIN] ▇▇▇▇',tagCol:'#ff4b4b',shirt:'#16161c',design:'jacket',pants:'#16161c',shoes:'#0a0a0a',hair:'#111111'});ADM.fixed=true;ADM.headSide.map=scribC.t;
const NPCD=[['TurboTom','#2a6cff','#e0c060',-6,-2],['mia.builds','#ff8fd0','#2a1a0a',5,-6],['Guest_391','#3fae4a',null,-3,3],['noobmaster','#ffd23f','#111111',7,2],['cookiecrush','#c0392b','#a03a1a',-8,-8],
  ['NightOwl22','#2a2a44','#6a4a2a',2,-9],['obbyking','#e0a020','#111111',-10,4],['sk8rboi_09','#2a8a8a','#e0c060',10,-3],['frostbyte','#bfe4ff','#ffffff',-1,-6.5]];
const NPC=NPCD.map(([n,sh,h],i)=>makeAvatar(scene,{name:n,shirt:sh,hair:h||undefined,design:i%2?'tee':undefined,pants:['#2f3a5a','#3a3a3a','#5a3a2a'][i%3],lashes:i===1,blush:i===1,ponytail:i===1}));
function hollowify(a){const hm=new THREE.MeshBasicMaterial({color:'#e8f4ff',transparent:true,opacity:.1,depthWrite:false});const lm=new THREE.LineBasicMaterial({color:'#ffffff',transparent:true,opacity:.6});
  const ms=[];a.root.traverse(o=>{if(o.isMesh)ms.push(o)});ms.forEach(o=>{o.castShadow=false;if(Array.isArray(o.material))o.material=o.material.map(m=>m===a.headSide?m:hm);else o.material=hm;o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,25),lm))})}
hollowify(HN);
const HX=[[-9,-6,.6],[10,-4,-.7],[6,-11,-.3]].map(([x,z,ry])=>{const r=HN.root.clone(true);scene.add(r);r.children.forEach(c=>{if(c.isSprite)c.visible=false});r.userData={x:X3+x,z,ry};r.visible=false;return r});
const ACT=[P,LY,LX,LMN,HN,ADM,...NPC];
const PL={P:['PixelPlayz','#ff7a2e',''],LY:['lily_plays','#ff9fd6',''],LM:['Loading…','#8c8f95','bad'],HN:['new_player_1','#e8e8e8',''],ADM:['[ADMIN] ▇▇▇▇','#ff4b4b','']};
NPCD.forEach((d,i)=>PL['N'+i]=[d[0],d[1],'']);
