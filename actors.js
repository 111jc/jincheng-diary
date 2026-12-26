import * as T from 'three';
import {places,streetAt,gap,limit,precinct,highlights} from './map.js';
import {level} from './city.js';
import {animatePerson,createPerson} from './people.js';
import {makeCar,setCarNight,spinCar} from './vehicles.js';
import {blob,dist,rand,clamp,texture} from './kit.js';
import {makePaths} from './path.js';
import {citizens,greet} from './social.js';
import {promenade} from './promenade.js';
import {createRiders} from './riders.js';

const glance=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
export const turnBy=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*clamp(t);
const approach=(x,y,amount)=>x<y?Math.min(x+amount,y):Math.max(x-amount,y);
export function solidAt(x,z,rad,blocks,clearance=0){
 for(let b of blocks){
   let dx=Math.abs(x-b.x)-b.w/2,dz=Math.abs(z-b.z)-b.d/2;
   if(dx>=rad||dz>=rad||clearance>(b.h||3)&&b.type!=='river')continue;
   if(dx<0||dz<0||dx*dx+dz*dz<rad*rad)return true
 }
 return false
}
function nearCar(x,z,c,r=.24){
 const dx=x-c.x,dz=z-c.z,co=Math.cos(c.angle),si=Math.sin(c.angle);
 return Math.abs(dx*co+dz*si)<.95+r&&Math.abs(dz*co-dx*si)<2.2+r
}
export function crowd(g,street){
 const paths=makePaths(g.city.solids);
 const group=new T.Group();street.add(group);
 let r=rand(499),npcs=g.npcs=[],cops=g.cops=[],traffic=[],copCars=[],car=g.car;
 const player=g.player;
 const foot=promenade(group,g,paths,traffic);
 g.foot=foot;g.traffic=traffic;g.streetPeople=foot.visible;
 const cycling=createRiders(group,g);g.riders=cycling.riders;
 function locals(){
    return g.pedestrians||npcs
 }
 const lightTex=texture(96,128,(ctx,w,h)=>{
    for(let i=0;i<h;i++){
      const pct=i/h;
      let size=11+(1-pct)*40;
      const gr=ctx.createLinearGradient(48-size,0,48+size,0);
      gr.addColorStop(0,'#dbefff00');gr.addColorStop(.5,'#fffde9ff');gr.addColorStop(1,'#dbefff00');
      ctx.globalAlpha=pct*pct*.84;ctx.fillStyle=gr;ctx.fillRect(0,i,w,1)
    }
 });
 const beamMat=new T.MeshBasicMaterial({map:lightTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const beams=new T.InstancedMesh(new T.PlaneGeometry(8.1,11).rotateX(-Math.PI/2),beamMat,82);
 beams.frustumCulled=false;beams.count=0;group.add(beams);
 const proj=new T.Object3D();
 function headlights(c,night){
   if(!c.obj?.visible||beams.count>=82||dist(c,player)>72||night<.05)return;
   const x=c.x+Math.sin(c.angle)*7.54,z=c.z-Math.cos(c.angle)*7.54;
   proj.position.set(x,Math.max(level(x,z),level(c.x,c.z))+.031,z);
   proj.rotation.y=-c.angle;proj.updateMatrix();beams.setMatrixAt(beams.count++,proj.matrix)
 }
 let time=0,latest=-100,swing=-100,pending=null,impact=0,dispatch=0,hitEnd=0,carHit=0;
 const initial=[[11.2,-17.6],[8.96,-24.2],[10.54,-34],[-9.47,-25],[-10.34,-15],[9.6,-59.3],[9.4,-48],[10,-3],[-9,-54],[10,31],[-9,42],[9,-84],[9.5,-94],[8,113],[-10,-92],[4,-79],[-12,-71],[-14,-79],[9,53],[79,-35],[79,-27],[-78,-18],[-72,-80],[9,151]];
 function resident(n,i,police=false){
   const obj=createPerson(n.variant);
   obj.add(blob(1,.74));group.add(obj);
   const v={...n,obj,x:0,z:0,i,police,goal:'',speed:0,route:[],next:0,sway:r()*6,angle:r()*6,wait:r()*6,wander:0,health:police?115:64,fight:0,flee:0,hurt:0,knocked:0,strike:0,punch:0};
   return v
 }
 function setCar(c,index){
    c.obj=makeCar(index);c.obj.add(blob(3.23,5.97));group.add(c.obj);syncCar(c)
 }
 function syncCar(c){
    c.obj.rotation.y=-c.angle;c.obj.position.set(c.x,level(c.x,c.z),c.z)
 }
 setCar(car,0);
 g.patrol=copCars;
 citizens.forEach((n,i)=>{
    let a=resident(n,i);[a.x,a.z]=initial[i];a.angle=i===0?-.31:r()*6;
    a.wait=i===0?18:r()*3;
    npcs.push(a)
 });
 const surnames='田何杜李马宋周吴杨王张邓';const names=['欣','博文','晓晴','乐','可心','志远','雨桐','曼','晨','长江','子轩','远山'];
 for(let i=0;i<56;i++){
    const ix=i%8,iz=Math.floor(i/8);
    let x=(ix-4)*88+10,z=(iz-3)*88+12;
    let variant=2+i%18;
    let a=resident({name:surnames[ix]+names[iz],role:['附近居民','店员','上班族','摄影爱好者','游客','实习生'][i%6],variant,work:'market',leisure:'park',home:'home'},i+24);
    const s=paths.free(x,z);a.x=s.x;a.z=s.z;a.base=s;
    npcs.push(a)
 }
 // Ambient walkers have persistent identities in the 3x3 block ring.
 // Recycle only the walkers well outside the camera's draw distance.
 const visitors=[],ped=rand(3683);
 const given=['子阳','婷婷','元','可宁','欣雨','星','梅','春阳','柏','清','小秋','思雨','佳','明','子君','子腾'];
 for(let i=0;i<44;i++){
   const variant=[0,1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,5,6][i%20];
   const a=resident({name:'郑叶周杨罗赵余章唐黎苏江李董彭'[i%15]+given[(i*11)%16],role:['商户','附近居民','游客','上班族','学生','常客'][i%6],variant,work:'office',leisure:'cafe',home:'home'},80+i);
   a.hidden=true;a.obj.visible=false;a.visitor=true;a.x=a.z=10000;visitors.push(a);npcs.push(a)
 }
 let walkerX=1e5,walkerZ=1e5;
 function repopulate(){
   const delta=Math.hypot(player.x-walkerX,player.z-walkerZ);
   if(delta<14)return;
   const jumped=delta>108,first=walkerX===1e5;
   walkerX=player.x;walkerZ=player.z;
   const cityCore=Math.hypot(walkerX,walkerZ)<130;
   let count=cityCore?16:g.low?25:44;
   const special=precinct(walkerX,walkerZ);
   for(const [index,n] of visitors.entries()){
      if(n===g.follower||n===g.talking||n.hurt>time||n.fight>time||n.flee>time)continue;
      if(!n.hidden&&dist(n,player)<91)continue;
      if(index>=count){n.obj.visible=false;n.hidden=true;n.x=n.z=10000;continue}
      let p;
      for(let trial=0;trial<16;trial++){
        let x=walkerX+(ped()-.5)*155,z=walkerZ+(ped()-.5)*155;
        if(special&&index<10){
          x=special.x+(ped()-.5)*76;z=special.z+17+ped()*19
        }else if(ped()>.49)x=Math.round(x/gap)*gap+(ped()>.5?1:-1)*(8.9+2.9*ped());
        else z=Math.round(z/gap)*gap+(ped()>.5?1:-1)*(8.9+2.9*ped());
        p=paths.free(x,z);
        const d=dist(p,player);
        if(d<(jumped?(first?22:6):44)||d>99||Math.abs(x)>limit-8||Math.abs(z)>limit-8||npcs.some(o=>!o.hidden&&dist(o,p)<1.8)){p=null;continue}
        break
      }
      if(!p)continue;
      n.hidden=false;n.x=p.x;n.z=p.z;n.route=[];n.health=64;n.knocked=n.hurt=n.flee=n.fight=0;
      n.wait=time+ped()*1.25;n.wander=0;
      n.base={x:Math.floor(p.x/gap)*gap+10,z:Math.floor(p.z/gap)*gap+10}
   }
 }
 // Commuter traffic runs in the right-hand lanes. Intersections alternate
 // direction, and vehicles stop for a pedestrian or another car ahead.
 for(let rot=0;rot<=1;rot++)for(let lane=-4;lane<=4;lane++)for(let dir of [-1,1])for(let k=0;k<4;k++){
    let a={rot,dir,lane,offset:-346+k*177+r()*147,angle:rot?dir*Math.PI/2:dir>0?0:Math.PI,speed:6+r()*4,x:0,z:0};
    if(lane===0&&rot===0&&k===2)a.offset=dir>0?-47:-28;
    a.cruise=a.speed;traffic.push(a)
 }
 const parked=[[4.49,-57,0,2],[-4.44,-31,Math.PI,3],[-4.45,-68,Math.PI,1],[-4.4,31,Math.PI,4],[4.45,24,0,2],[4.5,-119,0,5],[-4.5,-142,Math.PI,1]];
 for(let [x,z,angle,type] of parked){
    let a={x,z,angle,static:true};setCar(a,type);traffic.push(a)
 }
 const staticFleet=[];
 for(let i=0;i<22;i++){
   let a={x:9999,z:9999,angle:0,static:true,local:true};traffic.push(a);staticFleet.push(a)
 }
 let lastStreetX=0,lastStreetZ=0;
 function trafficStep(dt){
    const streetX=Math.round(player.x/gap),streetZ=Math.round(player.z/gap);
    if(lastStreetX!==streetX||lastStreetZ!==streetZ){
      lastStreetX=streetX;lastStreetZ=streetZ;
      for(let k=0;k<staticFleet.length;k++){
        const a=staticFleet[k];if(dist(a,player)<111)continue;
        const side=k%2?1:-1,blockX=streetX+Math.floor(ped()*3)-1,blockZ=streetZ+Math.floor(ped()*3)-1;
        const x=blockX*gap+4.5*side,z=blockZ*gap+(k%3?1:-1)*(16+Math.floor(ped()*5)*7);
        if(Math.abs(x)>limit-3||Math.abs(z)>limit-3||Math.abs(z-132)<36||Math.hypot(x,z)<160||precinct(x,z)||Math.hypot(x-car.x,z-car.z)<7)continue;
        if(traffic.some(c=>c.static&&Math.hypot(x-c.x,z-c.z)<6.5))continue;
        a.x=x;a.z=z;a.angle=side>0?0:Math.PI
      }
    }
    for(let i=0;i<traffic.length;i++){
      const a=traffic[i];if(!a.static){
        const center=a.rot?player.x:player.z,baseLane=a.rot?streetZ:streetX;
        a.lane+=Math.round((baseLane-a.lane)/9)*9;
        a.offset+=Math.round((center-a.offset)/540)*540;
        let d=a.offset,intersection=Math.round(d/gap)*gap,remaining=(d-intersection)*(a.rot?-1:1)*a.dir;
        const held=remaining>10.1&&remaining<16.3&&(Math.floor(time/10)%2!==a.rot||time%10>8.8);
        const lane=gap*a.lane+a.dir*1.91;
        let diff=a.rot?(player.x-d)*a.dir:(d-player.z)*a.dir;
        let ahead=diff>0&&diff<6.9&&Math.abs((a.rot?player.z:player.x)-lane)<(g.driving?2.2:1.42);
        const cdiff=a.rot?(car.x-d)*a.dir:(d-car.z)*a.dir;
        if(!g.driving&&cdiff>0&&cdiff<7&&Math.abs((a.rot?car.z:car.x)-lane)<2.12)ahead=true;
        if(!ahead){
          const start=i-i%4;
          for(let j=start;j<start+4;j++)if(j!==i){
            const sep=(traffic[j].offset-d)*a.dir*(a.rot?1:-1);
            if(sep>0&&sep<6.8){ahead=true;break}
          }
        }
        if(!ahead&&Math.abs((a.rot?player.x:player.z)-d)<76&&Math.abs((a.rot?player.z:player.x)-lane)<75){
          for(const n of locals()){
            let diff=a.rot?(n.x-d)*a.dir:(d-n.z)*a.dir;
            if(diff>0&&diff<5.6&&Math.abs((a.rot?n.z:n.x)-lane)<1.42){ahead=true;break}
          }
        }
        a.speed=approach(a.speed,held||ahead?0:a.cruise,(held||ahead?28:4)*dt);
        if(!ahead||Math.abs(diff)>3.1&&Math.abs(cdiff)>5.1)a.offset+=a.dir*a.speed*dt*(a.rot?1:-1);
        a.x=a.rot?a.offset:lane;a.z=a.rot?lane:a.offset
      }
      let see=Math.abs(a.x-player.x)<(g.low?95:174)&&Math.abs(a.z-player.z)<(g.low?95:174);
      // One-block through streets end at each landmark forecourt.
      if(see&&!a.rot&&highlights.some(m=>Math.abs(a.x-m.x)<6&&Math.abs(a.z-m.z)<43))see=false;
      if(Math.abs(a.x)>limit+7||Math.abs(a.z)>limit+7)see=false;
      if(see&&!a.obj)setCar(a,1+(i*7)%5);
      if(a.obj){a.obj.visible=see;if(see)syncCar(a)}
    }
 }
 function plan(n){
   const m=(g.s.minutes+Math.round(n.sway*10))%1440;
   const id=m<390?'home':m<490?'cafe':m<715?n.work:m<800?'food':m<1045?n.work:m<1290?n.leisure:'home';
   n.goal=id;
   let dest=places[id],x=dest.x,z=dest.z;
   if(n.base){
      let sign=n.wander%4;x=n.base.x+(sign===1||sign===2?66:0);z=n.base.z+(sign===2||sign===3?65:0);
      n.wander++
   }else{
     if(id==='park'){x=12+r()*22;z=20+r()*34}
     else if(id==='bridge'){x=(n.i%2?1:-1)*7.25;z+=r()*29-15}
     else{x-=dest.sign*(1.22+1.95*r());z+=(r()-.5)*15}
   }
   n.route=paths.route(n,{x,z});n.wait=time+6+r()*15;n.next=time+4
 }
 function walk(n,d,speed,dt){
    const diff=dist(n,d);
    if(diff<.04)return 0;
    const delta=Math.min(speed*dt,diff);
    n.angle=turnBy(n.angle,glance(n,d),dt*12);
    n.x+=(d.x-n.x)*delta/diff;n.z+=(d.z-n.z)*delta/diff;
    return speed
 }
 function follow(n,speed,dt){
   if(!n.route.length)return 0;
   let pace=walk(n,n.route[0],speed,dt);
   if(dist(n,n.route[0])<.13){n.route.shift();if(!n.route.length)n.wait=time+4+r()*17}
   return pace
 }
 function renderPerson(n,pace,dt){
    let visible=dist(n,player)<(g.low?43:79);n.obj.visible=visible;
    if(!visible)return;
    let y=level(n.x,n.z);
    n.obj.position.set(n.x,y,n.z);n.obj.rotation.y=n.angle;
    animatePerson(n.obj,time,pace,n.knocked>time?'sit':n.hurt>time?'hurt':n.punch>time?'punch':n===g.talking?'talk':'')
 }
 function chase(n,d,speed,dt){
   if(d<1.08){n.angle=glance(n,player);return 0}
   if(d<5.7&&paths.visible(n,player))return walk(n,player,speed,dt);
   if(time>n.next){n.route=paths.route(n,player,true);n.next=time+.36+Math.min(1,d*.016)}
   return follow(n,speed,dt)
 }
 function startWalk(n){
   if(!n||!n.obj)return;
   if(g.follower)endWalk();
   n.route=[];n.next=0;g.follower=n;
   g.api.guide('park');g.api.toast(n.name+'正在跟随你 · 一起步行到人民公园')
 }
 function endWalk(arrived=false){
   const n=g.follower;if(!n)return;
   g.follower=null;n.route=[];n.wait=time+4;
   if(g.guide==='park')g.guide='';
   if(arrived){
     const s=g.s;g.api.advance(20);s.energy=Math.min(100,s.energy+16);
     s.friends[n.name]=Math.min(100,s.friends[n.name]+12);s.social[n.name].walkDay=s.day;
     g.talking=n;g.focus='street';
     g.api.show({title:'散步到公园',person:n.name+' · '+n.role,
       body:'风把湖边的茶香吹到门口了。下次再一起出来吧！\n好感 '+s.friends[n.name]+'/100　精力 '+s.energy+'/100',
       choices:[{label:'回头见',hint:'休息 20 分钟',go:g.api.close}]})
   }else g.api.toast('和'+n.name+'道别了');
   g.save()
 }
 let friendHit=0;
 function separate(n,others,dt){
    if(g.driving||dist(player,n)>23||n.knocked>time)return;
    let ox=n.x,oz=n.z;
    const push=(p,radius)=>{
      const dx=n.x-p.x,dz=n.z-p.z;
      if(Math.abs(dx)>radius||Math.abs(dz)>radius)return;
      const d=Math.hypot(dx,dz);if(d>=radius)return;
      const step=Math.min(.13,Math.max(.01,dt*9))*(radius-d)/Math.max(d,.001);
      n.x+=d>.001?dx*step:.047;n.z+=dz*step
    };
    push(player,.79);
    for(let k=0;k<others.length;k++){
       const p=others[k];if(n===p)continue;
       push(p,.64)
    }
    if((ox!==n.x||oz!==n.z)&&solidAt(n.x,n.z,.23,g.city.active)){n.x=ox;n.z=oz}
 }
 function updateFolks(dt){
   repopulate();
   for(let n of [...npcs,...foot.extra]){
      if(n.hidden)continue;
      const d=dist(player,n);let pace=0;
      if(n.knocked>time||n.hurt>time){
         // A hurt pedestrian stays put while recovering.
      }else if(n===g.talking){n.angle=glance(n,player)}
      else if(g.follower===n){
         if(d>1.85)pace=chase(n,d,clamp(1.3+(d-1.48)*1.38,1.5,6.6),dt);
         else n.angle=turnBy(n.angle,glance(n,player),dt*5)
      }
      else if(n.fight>time&&d<14&&!g.driving){
         pace=chase(n,d,3.3,dt);
         if(d<1.68&&n.strike<time){
           n.strike=time+1.5;n.punch=time+.31;
           if(time>friendHit){damage(8);friendHit=time+.72}
         }
      }else if(n.flee>time){
         if(!n.route.length||time>n.next){
            let a=glance(player,n)+r()*.9-.45;n.route=paths.route(n,{x:n.x+Math.sin(a)*23,z:n.z+Math.cos(a)*23},true);n.next=time+3
         }
         pace=follow(n,4,dt)
      }else{
         if(n.health<=0){n.health=64;n.fight=0}
         if(!n.route.length&&time>n.wait)plan(n);
         if(!g.driving&&d<1.18&&time>n.punch)n.angle=glance(n,player);
         else if(n.route.length){
           const a=n.route[0],len=dist(a,n)||.01;
           let blocked=false;
           if(d<18&&time>n.next){
             const px=n.x+(a.x-n.x)*.65/len,pz=n.z+(a.z-n.z)*.65/len;
             blocked=nearCar(px,pz,car,.35);
             if(blocked){n.route=[];n.wait=time+2}
           }
           if(!blocked)pace=follow(n,1.04+(n.i%7)*.081,dt)
         }else if(n.goal){n.angle=turnBy(n.angle,glance(n,places[n.goal]),dt*2)}
      }
      separate(n,npcs,dt);
      renderPerson(n,pace,dt)
   }
 }
 function removePursuit(){
   for(const n of [...cops,...copCars]){
     group.remove(n.obj);
     if(n.police)n.obj.traverse(o=>o.skeleton?.dispose())
   }
   cops.length=copCars.length=0;
   g.heat=g.escape=g.contain=0;dispatch=0
 }
 function spawnPolice(){
   let a=streetAt(player.x,player.z);
   let side=copCars.length%2===0?-1:1;
   if(a.angle===0){
     a.z+=side*21;if(Math.abs(a.z)>limit-8)a.z-=side*42;
     a.angle=side<0?Math.PI:0
   }else{
     a.x+=side*21;if(Math.abs(a.x)>limit-8)a.x-=side*42;
     a.angle=side<0?Math.PI*.5:-Math.PI*.5
   }
   if(g.driving&&Math.abs(g.velocity)>3){
     const speedSign=Math.sign(g.velocity),forwardX=Math.sin(car.angle)*speedSign,forwardZ=-Math.cos(car.angle)*speedSign;
     if(Math.abs(forwardX)>Math.abs(forwardZ)){
       a.x=clamp(player.x-Math.sign(forwardX)*(15+copCars.length*8),-limit+10,limit-10);
       a.z=Math.round(player.z/gap)*gap+Math.sign(forwardX)*2.98;
       a.angle=forwardX>0?Math.PI*.5:-Math.PI*.5
     }else{
       a.z=clamp(player.z-Math.sign(forwardZ)*(15+copCars.length*8),-limit+10,limit-10);
       a.x=Math.round(player.x/gap)*gap-Math.sign(forwardZ)*2.98;
       a.angle=forwardZ>0?Math.PI:0
     }
   }
   if(copCars.length===2&&Math.abs(g.velocity)<=3){
     if(Math.abs(Math.cos(a.angle))<.5)a.x+=side*8;else a.z+=side*8
   }
   a.route=[];a.next=0;a.speed=0;
   setCar(a,6);copCars.push(a);
   const batch=copCars.length===1?2:1;
   for(let i=0;i<batch;i++){
     const n=resident({variant:20,name:'巡逻民警',role:'公安民警'},cops.length,true),p=paths.free(a.x+i*1.6,a.z+(i?1.6:-1.6));
     n.x=p.x;n.z=p.z;n.angle=glance(n,player);n.wait=0;cops.push(n)
   }
   dispatch=time+2.8
 }
 function cruiser(a,dt){
   if(!g.driving||Math.abs(g.velocity)<2.5){a.speed=0;a.route=[];return false}
   if(a.next<time||!a.route.length){
     a.next=time+.42;
     let v=streetAt(player.x,player.z);
     v.x=Math.abs(player.x-Math.round(player.x/gap)*gap)<6?player.x:v.x;
     v.z=Math.abs(player.z-Math.round(player.z/gap)*gap)<6?player.z:v.z;
     const isX=Math.abs(Math.sin(a.angle))>.5;
     const corner=isX?{x:Math.round(v.x/gap)*gap,z:a.z}:{x:a.x,z:Math.round(v.z/gap)*gap};
     const same=isX?Math.abs(a.z-v.z)<7:Math.abs(a.x-v.x)<7;
     a.route=same?[v]:[corner,isX?{x:corner.x,z:v.z}:{x:v.x,z:corner.z},v];
     while(a.route.length>1&&dist(a,a.route[0])<2.6)a.route.shift()
   }
   let dest=a.route[0],d=dist(a,player);
   a.speed=approach(a.speed,d>6.3?11+g.heat*2.4:0,dt*(d>6.3?6:21));
   if(dest&&d>4.5){
     a.angle=turnBy(a.angle,Math.atan2(dest.x-a.x,a.z-dest.z),dt*6.5);
     const x=a.x+Math.sin(a.angle)*a.speed*dt,z=a.z-Math.cos(a.angle)*a.speed*dt;
     const nearLine=Math.min(Math.abs(x-Math.round(x/gap)*gap),Math.abs(z-Math.round(z/gap)*gap));
     if(nearLine<5.2&&Math.max(Math.abs(x),Math.abs(z))<limit-1&&!precinct(x,z)){a.x=x;a.z=z;syncCar(a)}
     else{a.next=0;a.speed=1}
     if(dist(a,dest)<2)a.route.shift()
   }
   return d<39
 }
 function crime(reason,amount=1){
   if(g.room)g.leave();
   if(g.follower)endWalk();
   g.seated=null;g.heat=Math.min(3,g.heat+amount);g.escape=0;latest=time;
   if(!cops.length)dispatch=time+1.05;
   g.api.toast(reason+' · 已报警');g.sound('alert');g.save()
 }
 function arrested(ko=false){
   const fine=Math.min(g.s.money,(ko?80:0)+g.heat*160);
   g.s.money-=fine;g.api.advance(ko?240:135);
   if(ko){g.s.health=75;g.s.energy=Math.max(g.s.energy,50)}
   g.exitCar(true);g.seated=null;removePursuit();
   for(let n of npcs){n.fight=0;n.flee=0}
   g.placeAt(ko?'clinic':'gov');g.hurt=0;
   g.api.show({title:ko?'送医休养':'已接受处理',person:ko?'社区医院 · 急诊室':'锦城派出所 · 值班民警',
     body:(ko?'你受伤后被送到医院，生命恢复至 75。':'民警记录了这次事件，通缉解除。')+'\n本次花费 ¥'+fine+'，时间过去了'+(ko?' 4 小时。':' 2 小时 15 分。'),
     choices:[{label:'返回街头',hint:ko?'进医院可以继续治疗':'可以继续今天的生活',go:g.api.close}]});
   g.save()
 }
 function damage(v){
   if(time<hitEnd||g.panel)return;
   hitEnd=time+.48;g.s.health=Math.max(0,g.s.health-v);
   g.hurt=time+.42;g.sound('hurt');document.body.classList.add('hit');
   if(g.s.health<=0)arrested(true)
 }
 function policeStep(dt){
   if(!g.heat)return;
   if(time>=dispatch&&copCars.length<g.heat)spawnPolice();
   let close=false,seen=false;
   for(const a of copCars)if(cruiser(a,dt))seen=true;
   for(let n of cops){
     let d=dist(player,n),pace=0;
     if(d<34&&(d<11||paths.visible(n,player)))seen=true;
     if(n.knocked<=time&&n.hurt<=time){
       let speed=3.65+g.heat*.48+n.i*.13;
       pace=chase(n,d,speed,dt);
       if(d<(g.driving?2.65:1.69)&&(!g.driving||Math.abs(g.velocity)<2.5)){
         close=true;n.angle=glance(n,player);
         if(n.strike<time&&!g.driving&&g.heat>1){n.strike=time+1.2;n.punch=time+.31;damage(6)}
       }
     }
     separate(n,cops,dt);
     renderPerson(n,pace,dt)
   }
   if(!g.heat)return;
   g.contain=clamp(g.contain+(close?dt:-dt*2.1),0,2.3);
   if(g.contain>=2){arrested();return}
   g.escape=cops.length&&!seen&&time-latest>3?g.escape+dt:0;
   if(g.escape>=12){
     removePursuit();g.api.toast('已脱离追捕');g.save()
   }
 }
 function strike(n,amount,car=false){
   if(n.knocked>time)return;
   if(n.ambient)foot.promote(n,time);
   n.health-=amount;n.hurt=time+.42;n.route=[];n.next=0;
   if(n.health<=0){n.knocked=time+9;n.fight=0}
   else if(!n.police){
     if(n.i%3!==0&&!car)n.fight=time+6;
     else n.flee=time+7
   }
   if(!n.police){
     g.s.friends??={};g.s.friends[n.name]=Math.max(0,(g.s.friends[n.name]||0)-12);
     for(let other of locals())if(n!==other&&dist(n,other)<8){other.flee=time+6;other.route=[];other.next=0}
   }
   crime(n.police?'袭击执勤民警':car?'车辆撞伤市民':'街头冲突',n.police?2:1);
   g.sound('hit');g.lastHit={npc:n,until:time+4}
 }
 function punch(){
   if(g.driving||g.room||g.seated||time-swing<.56||time<g.hurt)return;
   swing=time;g.punch=time+.31;g.sound('punch');pending=null;
   let best=2.18;
   for(const n of [...cops,...locals()]){
     const d=dist(n,player);
      if(d<best&&n.knocked<=time&&paths.visible(n,player)){pending=n;best=d}
   }
   if(pending){g.facing=glance(player,pending);impact=time+.135}
 }
 function movePlayer(dx,dz){
    const blocks=g.room?.solids||g.city.active;
    function ok(x,z){
      if(g.room){
        if(Math.abs(x)>5.66||Math.abs(z)>4.76)return false
      }else{
        if(Math.max(Math.abs(x),Math.abs(z))>limit||nearCar(x,z,car))return false;
        for(let a of traffic)if(a.obj?.visible&&nearCar(x,z,a,.13))return false
      }
      return !solidAt(x,z,.275,blocks,g.alt)
    }
    if(ok(player.x+dx,player.z))player.x+=dx;
    if(ok(player.x,player.z+dz))player.z+=dz
 }
 function drive(dt,forward,steer,brake){
    if(brake)g.velocity=approach(g.velocity,0,dt*21);
    else if(Math.abs(forward)>.1)g.velocity=approach(g.velocity,forward>0?forward*22.2:forward*7.4,dt*(g.velocity*forward<0?16:8.6));
    else g.velocity=approach(g.velocity,0,dt*(2.1+Math.abs(g.velocity)*.1));
    const old=car.angle,turn=steer*dt*1.55*clamp(g.velocity*.27,-1,1);
    car.angle+=turn;
    function blocked(x,z){
      if(Math.max(Math.abs(x),Math.abs(z))>limit-2)return true;
      for(let i of [-1.27,0,1.27]){
        const xx=x+Math.sin(car.angle)*i,zz=z-Math.cos(car.angle)*i;
        if(solidAt(xx,zz,.937,g.city.active,0))return true;
        for(let a of traffic)if(a.obj?.visible&&Math.abs(a.x-xx)<4&&Math.abs(a.z-zz)<4&&nearCar(xx,zz,a,.84))return true
      }
      return false
    }
    if(blocked(car.x,car.z))car.angle=old;
    let traveled=g.velocity*dt,div=Math.ceil(Math.abs(traveled)/.38);
    for(let i=0;i<div;i++){
      let nx=car.x+Math.sin(car.angle)*traveled/div,nz=car.z-Math.cos(car.angle)*traveled/div;
      if(blocked(nx,nz)){
        if(Math.abs(g.velocity)>7)damage(Math.min(20,Math.floor(Math.abs(g.velocity)*.86)));
        g.velocity=0;traveled=0;break
      }
      car.x=nx;car.z=nz
    }
    for(let n of [...locals(),...cops]){
      if(n.hurt>time||n.knocked>time||Math.abs(n.x-car.x)>3||Math.abs(n.z-car.z)>3||!nearCar(n.x,n.z,car))continue;
      if(Math.abs(g.velocity)>4.2&&time>carHit){strike(n,59,true);carHit=time+.65;g.velocity*=.32}
      if(!n.police){n.flee=time+2.4;n.next=0}
    }
    for(let rider of g.riders){
      if(!rider.active||Math.abs(rider.x-car.x)>3.4||Math.abs(rider.z-car.z)>3.4||!nearCar(rider.x,rider.z,car,.46))continue;
      if(Math.abs(g.velocity)>4.2&&time>carHit&&!(rider.stunUntil>time)){
         crime('车辆碰撞 · 骑行者受伤');g.velocity=0;rider.stunUntil=time+7;carHit=time+.8;g.sound('hit')
      }else if(Math.abs(g.velocity)>1.2&&!(rider.stunUntil>time)){rider.stunUntil=time+.85;g.velocity*=.4}
    }
    syncCar(car);spinCar(car.obj,traveled,-steer*.39);
    if(g.driving){
      player.x=car.x;player.z=car.z;
      if(g.dragAge>.7||Math.abs(steer)>.04)g.yaw=turnBy(g.yaw,car.angle,dt*5.8)
    }
 }
 function toggleDrive(force=false){
   if(g.room||g.seated)return;
   if(g.driving){
      if(!force&&Math.abs(g.velocity)>2.1){g.api.toast('先刹车停稳再下车');return}
      g.velocity=0;
      for(let side of [1.68,-1.68,2.5,-2.5,3.8,-3.8]){
        const x=car.x+Math.cos(car.angle)*side,z=car.z+Math.sin(car.angle)*side;
        if(!solidAt(x,z,.34,g.city.active)&&Math.abs(x)<limit&&Math.abs(z)<limit&&!traffic.some(a=>a.obj?.visible&&nearCar(x,z,a,.24))){
           player.x=x;player.z=z;g.driving=false;g.facing=Math.PI-car.angle;g.hero.visible=true;return
        }
      }
      let p=paths.free(car.x+3.2,car.z);player.x=p.x;player.z=p.z;g.driving=false;g.hero.visible=true;
   }else{
      if(force)return;
      if(dist(car,player)>6.4){callCar();return}
      if(g.follower)endWalk();
      g.driving=true;g.hero.visible=false;g.velocity=0;g.pitch=.21;g.yaw=car.angle;
      player.x=car.x;player.z=car.z;g.alt=0;g.vy=0;g.sound('drive');
      g.api.toast('驾驶中 · W 加速，S 倒车，空格刹车')
   }
 }
 function callCar(){
   if(g.heat||g.driving||g.room||g.seated){g.api.toast('当前位置无法呼叫车辆');return}
   let a=streetAt(player.x,player.z);
   const vertical=a.angle===0;
   for(let n of [0,5,-5,10,-10,15,-15]){
      let x=a.x+(vertical?0:n),z=a.z+(vertical?n:0);
      if(Math.max(Math.abs(x),Math.abs(z))>limit-2||Math.hypot(x-player.x,z-player.z)<1.54)continue;
      if(!traffic.some(c=>Math.hypot(x-c.x,z-c.z)<4.2)){
        Object.assign(car,{x,z,angle:a.angle});syncCar(car);
        g.api.toast('车辆已停在路边 · 蓝色圆点 '+Math.round(dist(car,player))+' m');return
      }
   }
   g.api.toast('附近没有空车位')
 }
 function nearCitizen(){
   let best=2.65,target=null;
   for(const n of locals()){
      let d=dist(n,player);
      if(n===g.follower)continue;
      if(n.ambient&&target&&!target.ambient)continue;
      if(d<best&&n.knocked<=time&&n.hurt<=time&&n.fight<=time&&n.flee<=time){best=d;target=n}
   }
   if(!target)return null;
   return {label:'和'+target.name+'交谈',title:target.name+' · '+target.role,world:target,go(){
      if(target.ambient)foot.promote(target,time);
      g.focus='street';g.talking=target;g.facing=glance(player,target);target.wait=time+4;greet(g.s,target,g.api)
   }}
 }
 function step(dt,t,night){
   time=t;
   if(time>=hitEnd-.14)document.body.classList.remove('hit');
   if(g.room)return;
   if(pending&&time>=impact){
     if(dist(pending,player)<2.46)strike(pending,34);pending=null
   }
   if(!g.panel){
     foot.step(time,dt,npcs);g.pedestrians=npcs.concat(foot.visible);
     trafficStep(dt);cycling.update(dt,time,night);updateFolks(dt);policeStep(dt)
   }
   else if(g.talking&&!g.focus)renderPerson(g.talking,0,dt);
   beams.count=0;beamMat.opacity=night*.46;
   if(night>.05){
     headlights(car,night);
     for(const a of traffic)if(!a.static)headlights(a,night);
     for(const a of copCars)headlights(a,night);
     beams.instanceMatrix.needsUpdate=true
   }
   setCarNight(night)
 }
 return {step,punch,movePlayer,drive,callCar,toggleDrive,nearCitizen,crime,arrested,removePursuit,paths,damage,traffic,group,startWalk,endWalk}
}

