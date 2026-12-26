import * as T from 'three';
import * as humans from './people.js';
import {dist,clamp,TAU,rand,blob,Kit} from './kit.js';
import {gap,rings,limit,precinct,highlights,borough} from './map.js';
import {level} from './city.js';
import {belongings} from './belongings.js';

// The regular residents have their own destinations. This layer fills the
// shopping streets, crossing queues, river walk and transit plazas around
// them. People are keyed by their home block so a turn of the camera never
// creates a new crowd. Close pedestrians use the full civilian interaction
// logic, and switch to a shared animated mesh across the street.
const variants=[0,1,3,4,5,6,7,8,9,10,12,13,14,15,16,17,18,19];
const first='沈施冯汤吕黄曹江杜许陈林李钱周蒋张孙何唐罗高尹彭吴余简段马雷柳张廖齐白贺宋肖卢张成范龚金小王丁宋任钟伍杨梁谢方苏祝贾关田万蔡';
const given='子昂 思琪 飞扬 景华 依然 逸 安然 晨光 子萌 东阳 兰 小宝 舒桐 杰 佳怡 言 玥 小语 斌 予安 博远 童 启航 雅婷 一帆 沐阳 老师 乐仪 宇森 芊芊 锦知 小川 元 栀云 朝阳 星 旭 安宁 青松 安 雨禾 安娜 有为 之瑜 慕云 师傅 奕 珍 菱 青青 乐哥 姐 欣 知秋 维新 雅琴 家明 紫薇 新宇'.split(' ');
const roles=['应届大学生','大学生','公司职员','公司职员','退休教师','社区居民','花店店员','游客','运动爱好者','美术编辑','教师','实习生','跑步爱好者','项目助理','商务经理','街坊','舞蹈老师','咖啡师'];
const colors=[0xe2e6eb,0x205748,0x25364d,0x82acc5,0xc0654a,0x892641,0xd9a04c,0x9385ad,0xd79b9a,0x6d7d50,0x383d40];
const shade=colors.map(v=>new T.Color(v));
const sideOf=(n,a)=>((n%a)+a)%a;
const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const turn=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
function identity(i,seed){
  const id=variants[i%variants.length],k=seed>>>0;
  return {variant:id,name:first[k%first.length]+given[(k>>>7)%given.length],role:roles[i%roles.length],
  work:['market','office','campus','cafe','gov','library','food'][k%7],home:'home',leisure:['park','bridge','cafe','gym'][k%4]}
}
const maxBatch=400;
function regularMesh(prototype){
 let model;
 prototype.traverse(o=>{if(o.name==='Citizen_LOD')model=o});
 const geometry=model.geometry.clone();
 const p=geometry.attributes.position,bones=geometry.attributes.skinIndex;
 const zone=new Float32Array(p.count);
 for(let i=0;i<p.count;i++){
    const joint=bones.getX(i),y=p.getY(i),x=Math.abs(p.getX(i));
    if(y>.97&&y<1.437&&(x<.197||y>1.205)&&joint!==2)zone[i]=.92;
    if(joint===2||y>1.446)zone[i]=0
 }
 geometry.setAttribute('tailor',new T.BufferAttribute(zone,1));
 geometry.setAttribute('stride',new T.InstancedBufferAttribute(new Float32Array(maxBatch*2),2));
 geometry.setAttribute('shirt',new T.InstancedBufferAttribute(new Float32Array(maxBatch*3),3));
 const material=new T.MeshLambertMaterial({vertexColors:true});
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 stride;attribute vec3 shirt;attribute float tailor;\n'+shader.vertexShader
  .replace('#include <color_vertex>',`
    #include <color_vertex>
    vColor.rgb=mix(vColor.rgb,shirt*(.74+.28*max(0.0,normal.y)),tailor);
  `).replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float wave=sin(stride.x),k=stride.y;
    float foot=position.x<0.0?-1.:1.;
    float a=wave*foot*k;
    if(abs(position.x)<.184&&position.y<.91){
      float len=max(.0,.883-position.y),knee=max(.0,.51-position.y);
      float raise=max(0.,cos(stride.x)*foot);
      float angle=a*.37+.047;
      transformed.z+=angle*len-.49*raise*knee*k;
      transformed.y+=angle*angle*len*.43+raise*knee*.215*k;
    }else if(abs(position.x)>.156&&position.y<1.384){
      transformed.z-=(1.384-position.y)*a*.38;
      transformed.y+=.017*a*a;
    }
    transformed.y+=.021*k*(sin(2.*stride.x-1.)-.63);
    transformed.x+=.009*cos(stride.x)*k*min(1.,position.y);
  `)
 };
 const mesh=new T.InstancedMesh(geometry,material,maxBatch);mesh.count=0;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=true;
 return mesh
}
function streetRenderer(group){
 const accessories=belongings(group);
 const small=new Map(),reserve=new Map(),d=new T.Object3D(),B=blob(1,.7),fullSet=new Set();
 const shadows=new T.InstancedMesh(B.geometry,B.material,1500);shadows.count=0;shadows.frustumCulled=false;
 shadows.renderOrder=-1;group.add(shadows);
 const palette=humans.recolorPerson;
 function get(variant){
   if(!reserve.has(variant))reserve.set(variant,[]);
   let available=reserve.get(variant);
   if(available.length)return available.pop();
   const obj=humans.createPerson(variant);
   obj.userData.stature=obj.scale.y;
   if(!small.has(variant)){const batch=regularMesh(obj);small.set(variant,batch);group.add(batch)}
   return obj
 }
 function release(n){
    if(!n.obj)return;
    group.remove(n.obj);reserve.get(n.variant).push(n.obj);n.obj=null;fullSet.delete(n)
 }
 function detailed(n){
    if(!n.obj){
      n.obj=get(n.variant);
      if(palette)palette(n.obj,n.colorway);
      n.obj.scale.setScalar(n.obj.userData.stature*n.height);group.add(n.obj);
      fullSet.add(n)
    }
    return n.obj
 }
 function draw(people,g,t){
   accessories.start();
   for(const b of small.values())b.count=0;
   shadows.count=0;
   for(const n of people){
     if(n.manual){detailed(n);continue}
     const len=dist(n,g.player),near=len<(g.low?7.3:11.5)+(n.obj?1.25:0);
     if(!near&&n.obj)release(n);
     if(len>(g.low?72:111))continue;
     let y=level(n.x,n.z);
     if(n.garden)y=.056;
     if(near){
       const o=detailed(n);o.position.set(n.x,y,n.z);o.rotation.y=n.angle;o.visible=true;
       humans.animatePerson(o,t,n.speed,n.chat?'talk':n.rest?'sit':'')
     }else{
       if(!small.has(n.variant)){const temp=get(n.variant);reserve.get(n.variant).push(temp)}
       const b=small.get(n.variant),i=b.count;
       if(i>=maxBatch)continue;
       const scale=n.height*(n.sexF?.946:1);
       d.position.set(n.x,y,n.z);d.rotation.y=n.angle;d.scale.setScalar(scale);d.updateMatrix();
       b.setMatrixAt(i,d.matrix);
       b.geometry.attributes.stride.setXY(i,n.phase,clamp(n.speed*.69));
       const c=shade[n.colorway];
       b.geometry.attributes.shirt.setXYZ(i,c.r,c.g,c.b);
       b.count++
     }
     accessories.apply(n,g,t,near);
     if(shadows.count<1500){
       d.position.set(n.x,y+.029,n.z);d.rotation.y=n.angle;d.scale.set(.84,1,.69);d.updateMatrix();
       shadows.setMatrixAt(shadows.count++,d.matrix)
     }
   }
   for(const b of small.values()){
     b.visible=b.count>0;
     if(b.visible){b.instanceMatrix.needsUpdate=true;b.geometry.attributes.stride.needsUpdate=b.geometry.attributes.shirt.needsUpdate=true}
   }
   shadows.instanceMatrix.needsUpdate=true;
   if(g.s.weather===2)for(let n of g.npcs)if(n.obj?.visible&&!n.hidden&&n!==g.talking)accessories.apply(n,g,t,dist(n,g.player)<12);
   accessories.finish()
 }
 return {draw,detailed,release,get full(){return fullSet.size}}
}
const roomAt=(i,j)=>highlights.find(a=>Math.abs(a.x-(i+.5)*gap)<46&&Math.abs(a.z-(j+.5)*gap)<42);
export function promenade(group,g,paths,traffic){
 const renderer=streetRenderer(group);
 const zones=new Map(),visible=[],cells=new Map();
 const centre=g.player;
 const extra=new Set();
 const density=(x,z)=>{
    const r=borough(x,z);
    return Math.abs(x)<110&&Math.abs(z)<175?1.26:r==='环球商圈'||r==='交子金融城'||r==='东站新城'?1.11:
      r==='北湖林场'||r==='西岭花镇'||r==='南郊绿道'?.41:.79
 };
 const keyCell=(x,z)=>Math.floor(x*1.27)*65536+Math.floor(z*1.27);
 function addPerson(block,type,r,k){
   let token=(r()*4294967295)>>>0;
   let id=(r()*variants.length)|0;
   if(type==='plaza'&&k%3===1)id=k%2?3:2;
   const n={...identity(id,token),token,ambient:true,route:[],i:130+token%1048163,sexF:[1,4,6,8,10,12,14,17,19].includes(variants[id]),health:64,
      height:.952+r()*.113,phase:r()*TAU,speed:0,pace:1.11+r()*.59,colorway:Math.floor(r()*11),
      block,type,x:0,z:0,angle:r()*TAU,group:null,night:r(),turned:false,manual:false,
      hurt:0,flee:0,fight:0,knocked:0,strike:0,punch:0,sway:r()*6,wait:0,next:0,wander:0};
   block.people.push(n);return n
 }
 function newBlock(i,j){
   const x=i*gap,z=j*gap,seed=((i+376)*976793^(j+163)*735257)>>>0,r=rand(seed),b={x,z,i,j,people:[],id:i+':'+j};
   const mult=density(x+44,z+44),shop=roomAt(i,j);
   if(!shop&&j!==1){
     // Small social groups share pace and a start point, while single
     // walkers pass them on the outside of the footway.
     const count=Math.round(67*mult);
     let k=0;
     while(k<count){
       const pair=r()<.24&&k+1<count,spd=1.04+r()*.69;
       const base=(k+.05+r()*.65)*4*gap/count,direction=r()<.52?1:-1,edge=(direction===1?9.56:10.85)+(r()-.5)*1.13;
       const active=r()<.14&&mult>.7;
       for(let h=0;h<(pair?2:1);h++){
         const n=addPerson(b,'side',r,k);
         n.headway=base+(h?.18+r()*.28:0);
         n.dir=direction;
         n.lane=clamp(edge+(h?direction*.705:0),8.91,11.67);
         n.pace=spd;n.chat=active;n.speaking=h;
         n.sideBySide=pair;n.phase=r()*TAU;n.age=r()*32;
         if(pair&&h)n.night=b.people.at(-2).night;
         k++
       }
     }
   }
   if(j===1){
     for(let k=0;k<12;k++){
       const n=addPerson(b,'river',r,k);
       n.dir=r()>.5?1:-1;n.lane=(r()>.5?1:-1)*(6.65+r()*1.51);n.headway=r()*124
     }
   }
   // A stream in each direction crosses only with the corresponding
   // green signal. Waiting pedestrians use the curb instead of the road.
   if(!precinct(x,z))for(let d=0;d<4;d++){
      for(let k=0;k<Math.round(2.95*mult);k++){
        let n=addPerson(b,'cross',r,k);n.dir=(k+d)%2?1:-1;
        n.axis=d%2;n.side=d<2?-1:1;n.lane=7.42+r()*1.56;
        n.delay=r()*1.54;n.pace=1.87+r()*.44;n.approach=1.7+r()*6.3;n.phase0=r()*4
      }
   }
   if(shop&&x===shop.x){
     let total=shop.id==='east'?114:shop.id==='jiaozi'?86:72;
     for(let k=0;k<total;k++){
       const n=addPerson(b,'plaza',r,k);n.baseX=shop.x;n.baseZ=shop.z;
       n.span=42+r()*18;n.headway=k*192/total+r()*3;n.dir=r()>.5?1:-1;
       n.depth=26.5+r()*10;n.chat=r()<.205;n.age=r()*10;n.axis=k%7===0?1:0;
       n.tail=2+r()*14;n.line=(k%2?1:-1)*(2+r()*13);
     }
   }
   if(i===0&&j===0){
     for(let k=0;k<33;k++){
       let n=addPerson(b,'park',r,k);n.dir=k%2?1:-1;n.headway=k*2.846;n.lane=34.8+r()*2.36;n.garden=true;n.axis=k%3===0?1:0;
     }
   }
   return b
 }
 const goStraight=(v,len)=>{const p=sideOf(v,len*2);return p<len?p:2*len-p};
 function sidewalk(n,t,dt){
   const b=n.block;
   const slow=n.chat&&Math.sin(n.age+t*.127)>.08;
   const pace=slow?0:n.pace;
   n.headway+=n.dir*pace*dt*gap/(gap-20);
   const p=sideOf(n.headway,4*gap)/gap;
   const lane=n.lane+.135*Math.sin(t*.71+n.phase0Seed),x0=b.x+lane,z0=b.z+lane;
   const len=gap-lane*2,seg=Math.floor(p),m=(p-seg)*len;
   let x=x0,z=z0;
   if(seg===0)x+=m;
   if(seg===1){x+=len;z+=m}
   if(seg===2){x+=len-m;z+=len}
   if(seg===3)z+=len-m;
   const heading=(1-seg)*Math.PI/2+(n.dir<0?Math.PI:0);
   return {x,z,angle:slow?heading+(n.speaking?1.29:-1.29):heading,speed:pace}
 }
 function crossing(n,t){
    const sign=n.dir,axis=n.axis,span=n.lane*n.side;
    let cycle=sideOf(t+(axis?0:10),40),dir=sign*(cycle>=20?-1:1),p=cycle%20-n.delay;
    let ds=-7.55+clamp(p,0,15.1/n.pace)*n.pace;
    let speed=p>0&&p<15.1/n.pace?n.pace:0;
    if(p>9.2){const ratio=clamp((p-9.2)/3.4);ds+=Math.sin(ratio*Math.PI)*n.approach*.31;if(ratio<1)speed=.58}
    const waiting=p>10.8;
    const k=(ds+(waiting?1.41:0))*dir;
    return {x:n.block.x+(axis?span:k),z:n.block.z+(axis?k:span),angle:(axis?0:Math.PI*.5)+(dir*(waiting?-1:1)<0?Math.PI:0),speed}
 }
 function waypoint(n,t,dt){
   if(n.type==='side')return sidewalk(n,t,dt);
   if(n.type==='cross')return crossing(n,t);
   if(n.type==='river'){
     n.headway+=n.pace*dt;
     let p=sideOf(n.headway,132);return {x:n.block.x+n.lane,z:n.block.z+11+goStraight(p,66),angle:p<66?0:Math.PI,speed:n.pace}
   }
   if(n.type==='park'){
     n.headway+=n.pace*dt;
     const p=sideOf(n.headway,90);
     return {x:n.axis?32.6+(n.lane-34.8):12.5+goStraight(p,25),z:n.axis?16+goStraight(p,45):n.lane,angle:n.axis?(p<45?0:Math.PI):(p%50<25?1.57:-1.57),speed:n.pace}
   }
   const speak=n.chat&&Math.sin(n.age+t*.22)>.11;
   if(!speak)n.headway+=n.dir*n.pace*dt;
   const range=n.axis?13:n.span*2;
   const p=sideOf(n.headway,range*2),u=goStraight(p,range);
   return {x:n.axis?n.baseX+n.line:n.baseX+u-n.span,z:n.baseZ+(n.axis?23+u:n.depth),angle:(n.axis?0:Math.PI/2)+((p<range?1:-1)*n.dir<0?Math.PI:0),speed:speak?0:n.pace}
 }
 let lastX=1e5,lastZ=1e5;
 function reload(){
   lastX=centre.x;lastZ=centre.z;
   for(const [k,b] of zones){
     if(Math.abs(b.x+44-lastX)>213||Math.abs(b.z+44-lastZ)>213){
       for(let n of b.people)if(!n.manual)renderer.release(n);
       zones.delete(k)
     }
   }
   const reach=g.low?98:144;
   for(let i=Math.max(-rings,Math.floor((lastX-reach)/gap));i<=Math.min(rings-1,Math.floor((lastX+reach)/gap));i++)
    for(let j=Math.max(-rings,Math.floor((lastZ-reach)/gap));j<=Math.min(rings-1,Math.floor((lastZ+reach)/gap));j++){
      const id=i+':'+j;if(!zones.has(id))zones.set(id,newBlock(i,j))
    }
 }
 function freeFront(p){
   for(const a of g.city.active){
     if(a.type==='tree'&&a.h>3)continue;
     if(Math.abs(a.x-p.x)<a.w/2+.27&&Math.abs(a.z-p.z)<a.d/2+.27)return false
   }
   return true
 }
 function separate(n,list){
    let x=n.x,z=n.z;
    const push=(other,gap)=>{
      const dx=n.x-other.x,dz=n.z-other.z,q=dx*dx+dz*dz;
      if(q>=gap*gap)return;
      const d=Math.sqrt(q)||.0001,a=(gap-d)/d;
      n.x+=d<.001?.33:dx*a;n.z+=dz*a
    };
    push(centre,g.driving?1.69:.86);
    let c=keyCell(n.x,n.z);
    for(let k of [-65536,0,65536])for(let j of [-1,0,1]){
      let other=cells.get(c+k+j);if(other)push(other,.633)
    }
    if(Math.abs(centre.x-n.x)<13&&Math.abs(centre.z-n.z)<13&&!freeFront(n)){
       if(n.last&&freeFront(n.last)){n.x=n.last.x;n.z=n.last.z}
       else{const pos=paths.free(x,z);n.x=pos.x;n.z=pos.z}
    }
    cells.set(keyCell(n.x,n.z),n)
 }
 let living=0;
 function promote(n,t){
   if(n.manual)return;
   renderer.detailed(n);n.manual=true;n.next=0;n.route=[];n.wait=t+5;
   n.base={x:n.block.x+10,z:n.block.z+10};n.focal=t+15;extra.add(n)
 }
 function step(t,dt,natives){
    if(Math.abs(lastX-centre.x)+Math.abs(lastZ-centre.z)>15)reload();
    visible.length=0;living=0;cells.clear();
    for(const n of natives)if(!n.hidden)cells.set(keyCell(n.x,n.z),n);
    const m=g.s.minutes,day=Math.min(clamp((m-303)/138),clamp((1420-m)/189));
    const cap=(.28+.72*day)*(g.low?.69:1)*(g.density??1);
    const radius=g.low?78:117,r2=radius*radius;
    for(let b of zones.values())for(let n of b.people){
      if(n.manual)continue;
      if(n.night>cap){if(n.obj)renderer.release(n);continue}
      n.phase0Seed??=n.phase;
      const v=waypoint(n,t,dt);
      const dx=v.x-centre.x,dz=v.z-centre.z,ds=dx*dx+dz*dz;
      if(ds>r2){if(n.obj)renderer.release(n);n.last=null;continue}
      if(n.type==='side'&&n.block.j===1)continue;
      if(n.type==='plaza'&&Math.abs(dx)<13&&Math.abs(dz)<13&&!freeFront(v)){if(n.obj)renderer.release(n);continue}
      if(n.flee>t){n.headway+=n.dir*dt*2.37;v.speed=3.63}
      const slip=n.last&&ds<1260,relax=clamp(dt*6.4);
      n.x=slip?n.last.x+(v.x-n.last.x)*relax:v.x;n.z=slip?n.last.z+(v.z-n.last.z)*relax:v.z;
      n.angle=n.last?turn(n.angle,v.angle,dt*8):v.angle;
      n.speed=v.speed;n.phase+=dt*(3.91+v.speed*1.43);
      if(ds<1500)separate(n,natives);
      if(!n.last)n.last={x:n.x,z:n.z};else{n.last.x=n.x;n.last.z=n.z}
      visible.push(n);if(ds<2500)living++
    }
    for(let n of extra){
       if(g.follower!==n&&g.talking!==n&&!g.heat&&t>n.focal&&dist(n,centre)>24){
           extra.delete(n);renderer.release(n);n.manual=false;n.last=null;n.route=[]
       }else visible.push(n)
    }
    renderer.draw(visible,g,t)
 }
 return {step,visible,extra,promote,get count(){return living},get detailed(){return renderer.full}}
}

