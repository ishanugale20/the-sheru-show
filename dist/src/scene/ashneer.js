const T=THREE;
export function createAshneer(parent){
const G=new T.Group(), V=(x,y,z)=>new T.Vector3(x,y,z);
parent.add(G);
const M=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.75,side:T.DoubleSide},o));
function add(g,m,x=0,y=0,z=0,p=G){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o}
const ball=(r,m,x,y,z,sx=1,sy=1,sz=1,p)=>{const o=add(new T.SphereGeometry(r,32,24),m,x,y,z,p);o.scale.set(sx,sy,sz);return o};
function limb(a,b,r1,r2,m,p){const d=b.clone().sub(a),o=add(new T.CylinderGeometry(r2,r1,d.length(),24),m,0,0,0,p);
o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
ball(r1,m,a.x,a.y,a.z,1,1,1,p);ball(r2,m,b.x,b.y,b.z,1,1,1,p)}
function cloth(rx,ry){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
g.fillStyle='#1b2154';g.fillRect(0,0,128,128);g.strokeStyle='#e8e8f0';g.lineWidth=3;
g.beginPath();g.moveTo(0,0);g.lineTo(128,128);g.moveTo(128,0);g.lineTo(0,128);g.stroke();
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return M(0xffffff,{map:t})}
const suit=cloth(13,10),sleeve=cloth(4,4),skin=M(0xb98163,{roughness:.6}),hair=M(0x55555c,{roughness:.55}),
black=M(0x08080a,{roughness:.25}),white=M(0xf2f0ea),navy=M(0x131838),gold=M(0xd4a640,{metalness:.7,roughness:.3});

// torso
const P=[[.78,-.35],[.74,.1],[.66,.55],[.73,1.1],[.82,1.55],[.78,1.82],[.55,2.02],[.24,2.14]];
const rad=y=>{for(let i=1;i<P.length;i++)if(y<=P[i][1]){const a=P[i-1],b=P[i];return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])}return .24};
const torso=add(new T.LatheGeometry(P.map(p=>new T.Vector2(p[0],p[1])),48),suit);torso.scale.z=.58;
const front=(x,y,l)=>.58*Math.sqrt(Math.max(rad(y)**2-x*x,0))+l;
function strip(y0,y1,a,b,l,m){const g=new T.PlaneGeometry(1,1,8,40),p=g.attributes.position;
for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,y=y0+(p.getY(i)+.5)*(y1-y0),x=a(y)+(b(y)-a(y))*u;p.setXYZ(i,x,y,front(x,y,l))}
g.computeVertexNormals();add(g,m)}
const v=y=>.3*Math.pow(Math.max(y-.65,0)/1.45,.9);
strip(.65,2.1,y=>-v(y),v,.025,white);
const lw=y=>.17*Math.min(1,(y-.55)*2,(2.14-y)*4+.3);
for(const s of[-1,1])strip(.6,2.12,y=>s*v(y),y=>s*(v(y)+lw(y)),.045,cloth(2,7));
for(const y of[.55,.3])ball(.04,black,.06,y,front(.06,y,.04));
// pocket square, brooch
add(new T.BoxGeometry(.2,.07,.03),white,.5,1.37,front(.5,1.37,.04));
const bz=front(.38,1.5,.08);ball(.06,gold,.38,1.52,bz,1,1,.5);
for(const s of[-1,1])ball(.07,gold,.38+s*.06,1.6,bz,.45,1.2,.25).rotation.z=-s*.6;
add(new T.BoxGeometry(.025,.24,.02),gold,.39,1.36,bz);

// arms, hands in pockets
for(const s of[-1,1]){const sh=V(s*.7,1.78,0),el=V(s*1.02,.72,-.08),wr=V(s*.72,.1,.34);
limb(sh,el,.23,.17,sleeve);limb(el,el.clone().lerp(wr,.3),.18,.17,sleeve);
limb(el.clone().lerp(wr,.3),wr,.13,.09,skin);
ball(.12,skin,s*.66,-.01,.39,.8,1.2,.6);
add(new T.BoxGeometry(.3,.05,.06),navy,s*.6,-.1,.47).rotation.z=s*.35;
if(s<0){const b=add(new T.TorusGeometry(.1,.014,8,32),gold,wr.x,wr.y+.05,wr.z-.02);b.rotation.x=1.2}}
// legs
ball(.72,navy,0,-.35,0,1,.55,.58);
const legs=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.33,-.4,0);G.add(g);
limb(V(0,0,0),V(s*.05,-1.3,0),.33,.23,navy,g);limb(V(s*.05,-1.3,0),V(s*.09,-2.5,0),.23,.17,navy,g);
ball(.22,black,s*.09,-2.62,.1,1,.6,1.7,g);return g});

// neck, shirt collar, head
limb(V(0,2.02,0),V(0,2.38,.02),.22,.2,skin);
add(new T.TorusGeometry(.23,.03,10,40),white,0,2.14,.02).rotation.x=1.75;
const H=new T.Group();H.position.set(0,2.72,.03);G.add(H);
ball(.42,skin,0,0,0,.93,1.12,.95,H);ball(.3,skin,0,-.19,.07,1.08,.85,1,H);
for(const s of[-1,1]){ball(.09,skin,s*.4,-.02,-.02,.55,1.2,.8,H);
ball(.045,white,s*.15,.04,.37,1.2,.65,.5,H);ball(.022,black,s*.15,.04,.395,1,1,.5,H);
add(new T.BoxGeometry(.17,.032,.04),hair,s*.155,.15,.385,H).rotation.z=-s*.08;
const f=new T.Shape(),rr=(q,w,h)=>{q.moveTo(-w,-h);q.lineTo(w,-h);q.lineTo(w,h);q.lineTo(-w,h);q.lineTo(-w,-h)};
rr(f,.14,.092);const hole=new T.Path();rr(hole,.11,.062);f.holes.push(hole);
add(new T.ExtrudeGeometry(f,{depth:.035,bevelEnabled:false}),black,s*.165,.045,.425,H);
add(new T.BoxGeometry(.03,.035,.47),black,s*.4,.09,.2,H).rotation.y=s*.19}
add(new T.BoxGeometry(.06,.025,.03),black,0,.09,.445,H);
const limb2=add(new T.CylinderGeometry(.025,.065,.21,16),skin,0,-.04,.42,H);limb2.rotation.x=-.3;
ball(.06,skin,0,-.13,.44,1.25,.8,.9,H);
ball(.09,M(0x8c4f48),0,-.25,.35,1.25,.24,.45,H);
// swept hair
const cap=add(new T.SphereGeometry(.44,40,24,0,Math.PI*2,0,1.3),hair,0,.05,-.02,H);cap.scale.set(.97,1.13,1);cap.rotation.x=-.35;
ball(.27,hair,.03,.4,.1,1.3,.55,1.1,H).rotation.z=-.15;
ball(.39,hair,0,.02,-.1,1,1,.85,H);


return {root:G,head:H,legs};
}
