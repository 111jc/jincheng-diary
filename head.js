import * as T from 'three';
import data from './assets/heads/meshes.js';
import male from './assets/heads/young_asian_male.webp';
import female from './assets/heads/young_asian_female.webp';
import seniorM from './assets/heads/old_asian_male.webp';
import seniorF from './assets/heads/old_asian_female.webp';
import pony from './assets/heads/ponytail01.webp';
import bob from './assets/heads/bob02.webp';
import long from './assets/heads/long01.webp';
import short1 from './assets/heads/short01.webp';
import short2 from './assets/heads/short02.webp';
import short3 from './assets/heads/short03.webp';
import browM from './assets/heads/eyebrow001.webp';
import browF from './assets/heads/eyebrow003.webp';
import {Kit,clamp,rand,texture,TAU} from './kit.js';

const pictures={short01:short1,short02:short2,short03:short3,ponytail01:pony,bob02:bob,long01:long,male,female,seniorM,seniorF,browM,browF};
const maps={},surfaces=new Map(),meshes=new Map(),states=new WeakMap(),templates=new Map();
const haircuts=['short02','ponytail01','short01','short01','short03','short01','short03','short02','bob02','short01','bob02','short02','ponytail01','short02','ponytail01','short02','short01','long01','short01','ponytail01','short01'];
const women=new Set([1,4,6,8,10,12,14,17,19]);
let loading;
export function loadHeads(){
 if(!loading){
   const loader=new T.TextureLoader();
   loading=Promise.all(Object.entries(pictures).map(([key,src])=>new Promise(resolve=>{
     const t=loader.load(src,resolve,undefined,()=>{console.error('人物贴图异常',key);resolve()});
     t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;maps[key]=t
   })))
 }
 return loading
}
function readMesh(key){
 if(meshes.has(key))return meshes.get(key);
 const u=Uint8Array.from(atob(data[key]),c=>c.charCodeAt(0)),dv=new DataView(u.buffer),count=dv.getUint16(0,true),tri=dv.getUint16(2,true);
 let g=new T.BufferGeometry(),pos=new Float32Array(count*3),uv=new Float32Array(count*2),rgb=new Float32Array(count*3);
 const idx=4+count*10,ao=idx+6*tri,skin=key.startsWith('face'),female=key.endsWith('_f');
 const blink=new Float32Array(pos.length),jaw=new Float32Array(pos.length);
 for(let i=0;i<count;i++){
   const o=i*10+4;
   let x=dv.getInt16(o,true)/65536,y=dv.getInt16(o+2,true)/65536,z=dv.getInt16(o+4,true)/65536;
   uv[2*i]=dv.getInt16(o+6,true)/32767+.5;uv[2*i+1]=dv.getInt16(o+8,true)/32767+.5;
   if(key.startsWith('brow')){
     y=.155+(y-.155)*(female?.61:.84)+.0042;
     z+=.00125
   }
   if(key.startsWith('short03')||key.startsWith('bob02')){
     const weight=clamp((z-.023)/.038)*clamp((.081-Math.abs(x))/.034);
     y+=weight*clamp((.238-y)/.061)*Math.max(0,.185-y)*.77;
   }
   if(skin){
     const taper=clamp((.07-y)/.043)*clamp((.027-z)/.048);
     x*=1-.36*taper;z+=taper*.013;
     const ax=Math.abs(x),ex=ax-.032,ey=y-.146;
     const lid=clamp(1.9-Math.hypot(ex/.013,ey/.011))*clamp((z-.052)*100);
     const lipY=(female?.074:.069)+.0016*Math.pow(ax/.023,2);
     let mouth=clamp((.031-ax)*100)*clamp((z-.054)*100)*clamp((lipY+.0015-y)*390)*clamp((y-.033)*36);
     jaw[3*i+1]=-.0048*mouth;
     jaw[3*i+2]=-.0013*mouth;
     const eyeWeight=clamp((.019-Math.abs(ex))/.007)*clamp((.019-Math.abs(ey))/.011)*lid;
     blink[3*i+1]=(-ey-.0018)*eyeWeight;
     blink[3*i+2]=Math.max(.0008,.077-z)*eyeWeight;
     // Soften the light over the cheeks, retain the natural folds around
     // the eyelids, corners of the mouth, ears and nostrils.
     let visibility=(.23+.77*u[ao+i]/255);
     visibility*=1-.12*Math.exp(-Math.pow(ex/.024,2)-Math.pow(ey/.012,2));
     visibility*=1-.27*clamp((y-.184)*19)-.13*clamp((.049-y)*39);
     const lips=clamp((.023-ax)/.013)*clamp((.009-Math.abs(y-lipY))/.005)*clamp((z-.065)*96);
     rgb.set([visibility*(1+.04*lips),visibility*(1-lips*(female?.28:.12)),visibility*(1-lips*(female?.2:.1))],3*i)
   }
   pos.set([x,y,z],i*3)
 }
 g.setIndex(new T.BufferAttribute(new Uint16Array(u.buffer,idx,tri*3),1));
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
 g.computeVertexNormals();
 if(skin){
   g.setAttribute('color',new T.BufferAttribute(rgb,3));g.morphTargetsRelative=true;
   g.morphAttributes.position=[new T.BufferAttribute(blink,3),new T.BufferAttribute(jaw,3)]
 }
 meshes.set(key,g);return g
}
function surface(id,fn){
 if(!surfaces.has(id))surfaces.set(id,fn());return surfaces.get(id)
}
function skinMaterial(id,female){
 const senior=id===5||id===6;
 const pic=senior?(female?'seniorF':'seniorM'):(female?'female':'male');
 const tone=[0xfff8f3,0xfff3ec,0xe5c3ae,0xf9e7dc,0xfff8f1,0xffeed9,0xffeee1,0xe5c5b0,0xfff1e4,0xf5e0d2,0xfff2e9,0xf2d9c4,0xfff3e7,0xfaf0e9,0xf7e1d5,0xfdeae0,0xeed4bd,0xfff5ee,0xeecbb7,0xffeddd,0xefdbc8][id];
 return surface('face'+id,()=>{
   let mat=new T.MeshStandardMaterial({map:maps[pic],bumpMap:maps[pic],bumpScale:.00013,roughness:.58,color:tone,metalness:0,vertexColors:true,emissive:0x221210,emissiveIntensity:.33});
   mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float side=1.0-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=diffuseColor.rgb*vec3(.14,.062,.04)*(.4+side*side);
      #include <opaque_fragment>
    `)
   };return mat
 })
}
function hairMaterial(cut,silver,brow=false){
 return surface('hair'+cut+silver+brow,()=>{
   const mat=new T.MeshPhongMaterial({map:maps[cut],alphaTest:brow?.31:.41,shininess:26,specular:new T.Color(silver?0x383839:0x231f1d),color:silver?0xd4d1c8:0x514643,side:T.DoubleSide});
   mat.onBeforeCompile=s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
       vec3 dye=diffuseColor.rgb;
       float l=dot(dye, vec3(.25,.65,.10));
       diffuseColor.rgb=`+(silver?'vec3(.165,.174,.192)+.47*sqrt(vec3(l))':'vec3(.008,.006,.005)+vec3(.31,.275,.225)*min(sqrt(vec3(l)),vec3(.18))')+`;
     `)
   };return mat
 })
}
function eyeMaterial(){
 return surface('iris',()=>{
   const r=rand(115),atlas=texture(512,512,(ctx,w,h)=>{
    const s=ctx.createRadialGradient(256,256,2,256,256,256);
    s.addColorStop(0,'#e3d9ca');s.addColorStop(.63,'#cdbeb2');s.addColorStop(1,'#9c7065');
    ctx.fillStyle=s;ctx.fillRect(0,0,w,h);
    function circle(size,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(256,256,size,0,Math.PI*2);ctx.fill()}
    circle(101,'#211a16');circle(94,'#492e1f');
    for(let i=0;i<400;i++){
      let a=r()*Math.PI*2;
      ctx.strokeStyle='rgba(164,110,52,'+(r()*.45)+')';ctx.lineWidth=1+r()*2;ctx.beginPath();ctx.moveTo(256+28*Math.sin(a),256+28*Math.cos(a));ctx.lineTo(256+(73+r()*20)*Math.sin(a),256+(73+r()*20)*Math.cos(a));ctx.stroke()
    }
    circle(48,'#0b0c0c');
    ctx.beginPath();ctx.fillStyle='#f9fbef';ctx.arc(224,219,11,0,Math.PI*2);ctx.fill()
   });
   return new T.MeshPhongMaterial({map:atlas,shininess:96,specular:0x616b75})
 })
}
let sphere;
function eyes(obj,f){
 if(!sphere){
   sphere=new T.SphereGeometry(1,24,18);
   const a=sphere.attributes.position,uv=sphere.attributes.uv;
   for(let i=0;i<a.count;i++)uv.setXY(i,.5+.5*a.getX(i),.5+.5*a.getY(i))
 }
 for(let side of [-1,1]){
   const e=new T.Mesh(sphere,eyeMaterial());e.position.set(side*(f?.03172:.0321),.14568,f?.058:.059);
   e.scale.setScalar(f?.0166:.01685);e.name='cornea'+side;obj.add(e)
 }
}
function accessories(id){
 const k=new Kit(),glasses=[3,5,10,15,16].includes(id);
 if(glasses){
  const frame=id===5?0x795335:id===15?0x716858:0x322b2b,rx=id===3?.029:.027;
  for(let s of [-1,1]){
   const p=a=>[s*(.036+rx*Math.cos(a)),.146+.0192*Math.sin(a),.086-.005*Math.cos(a)];
   for(let j=0;j<30;j++)k.line(frame,...p(j*Math.PI/15),...p((j+1)*Math.PI/15),id===3?.00167:.00123);
   k.line(frame,s*.063,.149,.081,s*.082,.147,.005,.00134)
  }
  k.line(frame,-.009,.15,.091,.009,.15,.091,.0011)
 }
 if(women.has(id)&&id!==1){
    for(let s of [-1,1])k.oval(0xe0b777,.083*s,.105,-.01,.0032,.0034,.0034)
 }
 if([2,9,14,18,20].includes(id)){
   const officer=id===20,rider=id===2,top=officer?0x182842:rider?0xf6b02b:id===9?0x2e4555:id===14?0xf4eedd:0xcb8850;
   if(officer){
     k.pole(top,0,.224,-.019,.111,.073,.131).oval(0x253853,0,.258,-.022,.124,.025,.139)
      .pole(0x101723,0,.209,-.017,.113,.012,.133).box(0xe0cd92,0,.212,.117,.173,.004,.005)
      .oval(0xd3c09d,0,.235,.115,.012,.014,.003)
   }else{
     const dome=new T.SphereGeometry(1,36,14,0,TAU,0,Math.PI*.5);
     k.add(dome,top,0,.198,-.017,.107,.089,.124);
     dome.dispose();
     k.pole(rider?0x263538:top,0,.198,-.017,.107,.009,.124)
   }
   k.oval(officer?0x13181a:top,0,.202,.081,.094,.005,.078)
 }
 return k.ix.length?k.mesh(true,true):null
}
function headShape(id,f){
 const g=readMesh(f?'face_f':'face_m').clone(),attr=g.attributes.position;
 const cheek=((id*13)%11-5)*.011,chin=((id*19)%13-6)*.006,tip=((id*31)%9-4)*.00112;
 for(let i=0;i<attr.count;i++){
   const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
   const front=clamp((z-.016)/.046);
   const smile=clamp((.037-Math.abs(y-.075))/.032)*Math.exp(-Math.pow((Math.abs(x)-.019)/.013,2))*front;
   const nose=clamp((z-.077)/.014)*Math.exp(-Math.pow(x/.017,2)-Math.pow((y-.112)/.026,2));
   attr.setXYZ(i,x*(1+cheek*clamp((.15-y)/.085)*front),y+chin*clamp(.138-y,0,.106)*front+smile*.0033,z+tip*nose)
 }
 g.computeVertexNormals();return g
}
function template(id){
 let root=new T.Group(),f=women.has(id),suffix=f?'_f':'_m',senior=id===5||id===6;
 const skin=new T.Mesh(headShape(id,f),skinMaterial(id,f));skin.name='face';skin.castShadow=true;skin.receiveShadow=true;root.add(skin);
 const brow=new T.Mesh(readMesh('brow'+suffix),hairMaterial(f?'browF':'browM',senior,true));brow.position.z=.00075;brow.name='brows';root.add(brow);
 let style=haircuts[id];
 const hair=new T.Mesh(readMesh(style+suffix),hairMaterial(style,senior));
 hair.castShadow=true;hair.receiveShadow=true;hair.name='hair';
 if([2,9,14,18,20].includes(id)){hair.scale.set(.963,.87,.953);hair.position.y=.015}
 root.add(hair);eyes(root,f);
 const acc=accessories(id);if(acc)root.add(acc);
 root.scale.set(1+(id%5-2)*.012,1+(id%4-1.5)*.008,1+(id%3-1)*.015);
 return root
}
export function createHead(id,hero=false){
 if(!loading)loadHeads();
 if(!templates.has(id))templates.set(id,template(id));
 const obj=templates.get(id).clone();
 states.set(obj,{id,face:obj.getObjectByName('face'),left:obj.getObjectByName('cornea-1'),right:obj.getObjectByName('cornea1'),brows:obj.getObjectByName('brows')});
 return obj
}
export function updateHead(group,time,speed,action){
 const q=states.get(group);if(!q||!group.visible)return;
 const t=time+q.id*1.235,blink=Math.pow(clamp(1-Math.abs((t%4.13)-3.7)/.143),1.75);
 const talk=action==='talk';
 q.face.morphTargetInfluences[0]=blink;
 q.face.morphTargetInfluences[1]=talk?.21+.72*Math.abs(Math.sin(t*9.6)*Math.cos(t*3.82)):action==='hurt'?.95:.04;
 q.brows.position.y=(talk?.0013:.00034)*Math.sin(t*5);
 q.left.scale.y=q.right.scale.y=q.left.scale.x*(1-blink*.91);
 q.left.rotation.y=q.right.rotation.y=.042*Math.sin(time*1.37)-.016*Math.cos(t*3);
 q.left.rotation.x=q.right.rotation.x=.032+.017*Math.sin(t*1.7)
}

