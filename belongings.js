import * as T from 'three';
import {Kit,clamp,dist,TAU} from './kit.js';
import {level} from './city.js';

function canopy(){
 const k=new Kit(),ribs=10;
 for(let j=0;j<ribs;j++){
   const a=TAU*j/ribs,b=TAU*(j+1)/ribs;
   const rows=6,cols=4,verts=[],inds=[];
   for(let m=0;m<=rows;m++)for(let i=0;i<=cols;i++){
     const w=m/rows,step=i/cols,angle=a+(b-a)*step,length=.59*w;
     let bow=.036*Math.sin(Math.PI*step)*w;
     verts.push(Math.sin(angle)*length,1.035-.187*w*w-.021*w+bow,Math.cos(angle)*length);
     let idx=m*(cols+1)+i;if(m&&i)inds.push(idx-cols-2,idx-cols-1,idx,idx-cols-2,idx,idx-1)
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(inds);geo.computeVertexNormals();
   k.add(geo,j%2?0xffffff:0xe1e1e1,0,0,0,1,1,1);geo.dispose();
   const sa=Math.sin(a),ca=Math.cos(a);
   k.line(0x55565a,0,.876,0,sa*.32,.959,ca*.32,.003).line(0x55565a,sa*.32,.959,ca*.32,sa*.59,.823,ca*.59,.0028)
 }
 k.pole(0x4d515c,0,.524,0,.009,1.09,.009).pole(0x262529,0,.016,0,.017,.196,.017).pole(0x252529,0,1.045,0,.017,.055,.017);
 return k.mesh(true,true,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
}
function paperBag(){
 const k=new Kit().box(0xf2eee4,0,-.292,0,.147,.344,.29)
    .box(0x664d3f,0,-.118,0,.129,.011,.273);
 for(let s of [-1,1]){
  k.line(0x655850,.041*s,-.12,-.071,0,-.014,0,.005)
    .line(0x655850,.041*s,-.12,.071,0,-.014,0,.005);
  k.box(0xc79c65,.074*s,-.251,0,.004,.021,.28)
 }
 return k.mesh(false,true)
}
function wheelie(){
 const k=new Kit();
 for(let s of [-1,1])k.box(0xe3e3e3,s*.089,-.346,0,.09,.442,.305);
 k.box(0xc9c9c9,0,-.35,0,.2,.458,.322);
 for(let s of [-1,1]){
   k.box(0x1c2c37,0,-.354,s*.136,.221,.442,.018).box(0x272323,.011,-.067,s*.075,.018,.131,.018);
   for(let i=0;i<6;i++)k.box(0xeeeeee,s*.117,-.355,-.107+i*.043,.035,.394,.017);
   k.oval(0x262a30,0,-.594,s*.113,.038,.039,.026)
 }
 k.box(0x25222b,0,-.009,0,.03,.023,.18);return k.mesh()
}
function mobilePhone(){
 return new Kit().box(0x2f3436,0,.056,.01,.079,.147,.012,0,0,-.5).box(0xb2d2e6,0,.056,-.002,.067,.131,.006,0,0,-.5).mesh()
}
export function belongings(scene){
 const items=[canopy(),paperBag(),wheelie(),mobilePhone()].map((o,i)=>{
   const batch=new T.InstancedMesh(o.geometry,o.material,340);
   batch.count=0;batch.castShadow=i===0;batch.receiveShadow=true;batch.frustumCulled=false;
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
   scene.add(batch);return batch
 });
 const shades=[0x263346,0x4f6f7c,0x594d67,0x9c393e,0xf2d4b5,0x153e38,0xc0854c,0xe0e9f1,0x637480,0x454456,0x315980].map(n=>new T.Color(n));
 const shopper=[0xebc38a,0xd19877,0xc0a180,0xddcebf,0x638272,0xb2acac].map(n=>new T.Color(n));
 const white=new T.Color(0xffffff),d=new T.Object3D(),hand=new T.Vector3();
 const start=()=>{for(const m of items)m.count=0};
 function apply(n,g,t,close){
   const seed=(n.token??(n.i+13)*17737)>>>0;
   const dx=n.x-g.player.x,dz=n.z-g.player.z;
   if(dx*dx+dz*dz>(g.low?1960:4200)||n.manual||n.knocked>t||n.hurt>t||n.fight>t||n.flee>t||n.police)return;
   const rain=g.s.weather===2,station=Math.abs(n.x-1584)<187&&Math.abs(n.z+1100)<147;
   const type=rain&&seed%10<7?0:station&&seed%3<2?2:seed%11<2?1:seed%17===0?3:-1;
   if(type<0)return;
   if(type===0&&dx*dx+dz*dz<21&&dx*Math.sin(g.yaw)-dz*Math.cos(g.yaw)<-.1)return;
   const obj=items[type];if(obj.count>=340)return;
   let walk=n.speed||.01,u=n.angle,h=n.height||1;
   const co=Math.cos(u),si=Math.sin(u);
   const y=level(n.x,n.z)+(n.garden?.07:0);
   const swing=Math.sin(n.phase||t*6+n.i)*.124*clamp(walk);
   let high=type===0||type===3;
   if(close&&n.obj&&n.obj.visible){
     const bones=n.obj.userData.skeleton.bones;
     if(high){
      bones[7].rotation.set(-.167,.04,-.071);bones[8].rotation.set(type===0?-1.44:-1.79,-.27,-.048);
      bones[9].rotation.x=.17;
     }else if(type===2){bones[7].rotation.x=.39;bones[8].rotation.x=-.201}
     else{bones[7].rotation.z=-.14;bones[7].rotation.x*=.54}
     n.obj.userData.hand.getWorldPosition(hand);
     hand.y-=.044;
   }else{
     const x=-.234*h,z=type===0||type===3?.255:type===2?-.21:swing;
     hand.set(n.x+co*x+si*z,y+h*(high?1.105:.782),n.z-si*x+co*z)
   }
   d.position.copy(hand);d.scale.setScalar(1);
   if(type===0)d.rotation.set(-.018-.038*Math.cos(t*2.3+n.i),u,.053*Math.sin(t*2.9+n.i)-.084,'YXZ');
   else if(type===2){
     const len=Math.max(.54,hand.y-y-.037);
     d.rotation.set(.33,u,.08,'YXZ');d.scale.set(1.08,len/.56,1.12)
   }else d.rotation.set(type===1?-swing:0,u,0,'YXZ');
   d.updateMatrix();obj.setMatrixAt(obj.count,d.matrix);
   const color=type===0?shades[seed%shades.length]:type===1?shopper[seed%shopper.length]:type===2?shades[(seed>>>4)%shades.length]:white;
   obj.setColorAt(obj.count++,color)
 }
 function finish(){for(const m of items){
   m.visible=!!m.count;
   if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 }}
 return {start,apply,finish}
}

