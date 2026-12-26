import * as T from 'three';
import {Kit,rand,clamp,TAU,texture,panel,label,blob,tileFloor} from './kit.js';
import {woodland,maps} from './nature.js';
import {townPlan,gap,limit,river,precinct} from './map.js';
import {setBuildingNight} from './buildings.js';
import {expansion,gridIndex} from './districts.js';
import {streamer,buildOuter} from './stream.js';

export function level(x,z){
 if(precinct(x,z))return 0;
 const off=Math.min(Math.abs(x-Math.round(x/gap)*gap),Math.abs(z-Math.round(z/gap)*gap));
 return -.112*clamp((6.25-off)*3)
}
function stream(width,depth,x,z){
 const water=new T.Mesh(new T.PlaneGeometry(width,depth),new T.ShaderMaterial({
  uniforms:{t:{value:0},light:{value:1},riverSurface:{value:1}},
  vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
    varying vec3 p;
    uniform float t,light,reflectWater;
    uniform mat4 mirrorVP;
    uniform sampler2D reflectionTex;
    float waves(vec2 u,float time){
      float s=sin(u.x*1.61+u.y*1.35+time);
      s+=sin(u.y*4.2+sin(u.x*1.7-time)+time*.79)*.55;
      s+=.23*cos(dot(u,vec2(4.3,7.5))+2.7*time+2.*s);
      s+=.16*sin(dot(u,vec2(-8.73,11.93))+time*.94+3.*s);
      s+=.1*cos(u.y*24.+u.x*3.+s*4.-time*2.);
      return s;
    }
    void main(){
     vec2 w=p.xz*vec2(1.12,1.57);
     float f=waves(w,t), f2=waves(w.yx*.83,t+.4);
     vec3 view=normalize(cameraPosition-p);
     vec3 norm=normalize(vec3(f*.057,1.,f2*.092));
     float fr=pow(1.-clamp(dot(view,norm),0.,1.),2.1);
     vec3 c=mix(vec3(.022,.154,.142),vec3(.133,.296,.3),.46+.21*f+.11*f2)*light;
     vec4 screen=mirrorVP*vec4(p,1.);
     vec2 tex=screen.xy/max(.01,screen.w)*.5+.5;
     vec2 d=vec2(f2*.009,f*.015+f2*.003);
     float edge=smoothstep(0.,.045,min(min(tex.x,tex.y),min(1.-tex.x,1.-tex.y)));
     vec3 reflection=mix(vec3(.38,.56,.6)*light,texture2D(reflectionTex,tex+d).rgb,edge*reflectWater);
     float spec=pow(max(0.,dot(norm,normalize(view+normalize(vec3(-.32,.35,-.45))))),225.);
     vec3 col=mix(c,reflection,.29+.52*fr)+spec*light*vec3(1.1,.91,.65);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
  }`
 }));water.rotation.x=-Math.PI/2;water.position.set(x,-.66,z);return water
}
const pairs=[-1,1],metal=0x3d5058;
import {scenic} from './riverfront.js';

export function createCity(world){
 const outer=expansion(),lots=townPlan().concat(outer.lots),solids=[],plants=[],props=[],r=rand(28),lamps=[],seats=[],group=new T.Group();
 world.add(group);
 function block(x,z,w,d,h=3,type='fixed'){
   solids.push({x,z,w,d,h,type})
 }
 function tree(x,z,s=1){
    plants.push({x,z,s});block(x,z,.48*s,.48*s,2,'tree')
 }
 const hedge=(x,z,s=1,y=0)=>plants.push({x,z,s,bush:true,y});
 function addProp(mesh,x,z,turn=0,range=103,y=0){
   const o=mesh.clone();o.rotation.y=turn;o.position.set(x,y,z);group.add(o);props.push({o,x,z,range});return o
 }
 const bound=limit+16;
 let road=tileFloor(maps.asphalt,bound*2,bound+111,0,(111-bound)/2,-.115,5.7);
 road.material.color.set(0x979dab);group.add(road);
 const water=stream(bound*2,42,0,river);group.add(water);
 // River channel cuts through the asphalt. Roads continue over the decks.
 const other=tileFloor(maps.asphalt,bound*2,bound-153,0,(bound+153)/2,-.115,5.7);
 other.material.color.copy(road.material.color);group.add(other);
 const slabs=new Map();
 function slab(w,d,x,z,y=0,grass=false){
   let key=[w,d,grass].join();
   if(!slabs.has(key)){
     const obj=tileFloor(grass?maps.grass:maps.pavement,w,d,0,0,0,grass?5.7:4.6);
     obj.material.color.set(grass?0xe3fdb7:0xe6ebef);slabs.set(key,obj)
   }
   const s=slabs.get(key).clone();s.position.set(x,y,z);group.add(s)
 }
 let paint=new Kit(),street=new Kit(),architecture=new Kit(),furniture=new Kit();
 const white=0xeeeada,yellow=0xf4c447;
 // Make one marking mesh per row of the street grid.
 for(let i=-4;i<=4;i++){
   const x=i*gap;
   for(let j=-4;j<4;j++){
     const mid=j*gap+44;
     for(let turn=0;turn<=1;turn++){
       function stripe(lat,delta,w,h,col=white,y=-.105){
         if(!turn)paint.box(col,x+lat,y,mid+delta,w,.005,h);
         else paint.box(col,mid+delta,y,x+lat,h,.005,w)
       }
       for(const s of pairs){
         stripe(.105*s,0,.095,69,yellow);
         stripe(5.6*s,0,.11,68);
         for(let n=-5;n<=5;n++)stripe(s*3.47,n*5,.09,2);
         for(let n=-9;n<=9;n++)stripe(n*.61,s*35.9,.36,2.66);
         stripe(s*2.94,s*(turn?33.8:-33.8),5.27,.18);
         stripe(s*1.78,s*(turn?26:-26),.15,2.9);
         for(let f of pairs){
           let cx=s*1.78+f*.265,cz=s*(turn?27.15:-27.15),ang=f*s*.54*(turn?1:-1);
           if(!turn)paint.box(white,x+cx,-.101,mid+cz,.15,.004,1.17,-ang);
           else paint.box(white,mid+cz,-.101,x+cx,1.17,.004,.15,ang)
         }
       }
     }
     if(j===1){
       const deck=tileFloor(maps.asphalt,12.04,42.2,x,132,-.114,5.7);deck.material.color.copy(road.material.color);group.add(deck);
       for(let s of pairs){
         slab(3,42,x+7.5*s,132);architecture.box(0xbbbab6,x+6.02*s,-.31,132,.1,.61,42);
         architecture.box(0xc7c2b3,x+8.95*s,.12,132,.29,.42,42);
         architecture.box(0xbdbaba,x+8.95*s,.87,132,.18,.18,42);
         for(let l=0;l<15;l++)architecture.box(0xdad6cd,x+8.95*s,.55,111+l*3,.24,1.16,.24);
         for(let l=0;l<5;l++)architecture.box(0x929a98,x+7*s,-.73,112+l*10,3.93,1.2,1.7)
       }
     }
   }
   group.add(paint.mesh(false,true));paint=new Kit();
 }
 // Pavements, curb stones, crossings, grates, roadside trees and tactile strips.
 const lamp=new Kit().pole(metal,0,.36,0,.145,.72,.145).pole(0x65717a,0,3.29,0,.071,6.58,.071)
 .line(metal,0,5.8,0,-.77,6.51,0,.048).line(metal,0,6.51,0,-1.58,6.55,0,.07)
 .box(metal,-1.53,6.54,0,1.22,.125,.39).box(0xfdf6d2,-1.57,6.44,0,.92,.09,.34).mesh();
 const seat=new Kit();
 for(let i=0;i<5;i++)seat.box(0x995931,0,.46,(i-2)*.117,1.89,.066,.108);
 for(let i=0;i<3;i++)seat.box(0x9e623a,0,.65+.125*i,-.26-.021*i,1.89,.109,.067,0,0,-.15);
 for(let i of pairs)seat.box(metal,.73*i,.24,0,.062,.48,.46).box(metal,.73*i,.61,-.32,.052,.69,.063,0,0,-.14);
 const bench=seat.mesh();
 function placeSeat(x,z,turn){
   addProp(bench,x,z,turn,65);const side=Math.abs(Math.sin(turn))>.5;
   block(x,z,side?.61:1.9,side?1.9:.61,.94,'seat');seats.push({x,z,turn})
 }
 const planter=new Kit().box(0x9b9c95,0,.23,0,1.27,.45,3.45).box(0xd9d5c8,0,.445,0,1.33,.12,3.51).box(0x3b4331,0,.513,0,1.18,.017,3.35);
 for(let i=0;i<85;i++){
   let x=(r()-.5)*1.1, z=(r()-.5)*3.22, y=.71+r()*.21;
   planter.line(0x4e7532,x,.51,z,x+.05,y,z,.014).crown([0xe96153,0xffb043,0xffedc6,0xff8c79][i%4],x+.05,y,z,.054,.052,.045)
 }
 const pot=planter.mesh();
 const curb=new Kit();
 for(let i=0;i<75;i++)curb.box(i%3?0xbdbcb5:0xb0aea7,0,-.052,i-37,.22,.135,.982);
 const curbMesh=curb.mesh(false,true);
 const tiles=new Kit();
 for(let i=0;i<6;i++)tiles.box(i%2?0xe0b253:0xe9bb61,-.143+i*.057,.011,0,.053,.013,67);
 const stripes=tiles.mesh(false,true);
 for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
    let x=i*gap+44,z=j*gap+44;
    if(j!==1)slab(76,76,x,z);else{
      for(let sign of pairs){
       slab(76,17,x,z+sign*29.5);block(x,z,70,42,1,'river');
       architecture.box(0xa7a79d,x,-.39,z+sign*21,70,.85,.36).box(metal,x+0,.94,z+sign*21,70,.087,.09);
       for(let a=0;a<=35;a++)architecture.box(0x788184,x-35+2*a,.47,z+sign*21,.082,.98,.09)
      }
    }
    for(let s of pairs)for(let turn=0;turn<2;turn++){
       if(!turn&&j===1)continue;
       const pt=(off,l)=>turn?[x+l,z+s*(38-off)]:[x+s*(38-off),z+l];
       const a=turn?(s>0?Math.PI/2:-Math.PI/2):(s>0?Math.PI:0);
       addProp(curbMesh,...pt(.096,0),a,107);addProp(stripes,...pt(2.52,0),a,88);
       for(let l of [-28,-12,6,25]){
          const [tx,tz]=pt(1.17,l);
          if(Math.abs(tx+7)<1&&Math.abs(tz+58)<5)continue;
          tree(tx,tz,.81+r()*.37);
          street.box(0x414642,tx,.017,tz,1.42,.028,1.42);
          for(let side of pairs){
            street.box(0x858883,tx+side*.7,.048,tz,.077,.068,1.45);
            street.box(0x858883,tx,.048,tz+side*.7,1.45,.068,.075)
          }
       }
       for(let k of [-20,16]){
         let [tx,tz]=pt(.66,k);
         if(Math.abs(tx+7)<1&&Math.abs(tz+58)<4)continue;
         addProp(lamp,tx,tz,a);block(tx,tz,.2,.2,6.6,'tree');lamps.push({x:tx-1.58*Math.cos(a),z:tz+1.58*Math.sin(a)})
       }
       if(j!==1&&Math.hypot(x,z)<202){
         let [bx,bz]=pt(1.12,-3);
         addProp(pot,bx,bz,a,58);block(bx,bz,turn?3.5:1.29,turn?1.29:3.5,.69);
         for(let e of [-.99,0,.99])hedge(...pt(1.12,-3+e),.55,.5);
         placeSeat(...pt(1.14,31),a-Math.PI/2)
       }
    }
    if(j!==1)for(let a=0;a<4;a++)tree(x+(r()-.5)*4,z-21+a*13,.8+r()*.7)
 }
 group.add(street.mesh(false,true));
 for(const lot of lots)block(lot.x,lot.z,lot.d,lot.w,lot.h,'building');
 const buildings=streamer(group,lots);
 const outerUpdate=buildOuter(group,outer,maps,tree,hedge,block,lamps,seats,lamp);
 // An open-sided apartment garage reachable directly from the street.
 for(let s of pairs){
   architecture.box(0xb6b1a7,-21,1.85,-58.4+s*4,14,3.7,.37);
   block(-21,-58.4+s*4,14,.37,3.7);
   architecture.box(0xdbb52f,-20,.037,-58.4+s*2.1,8,.035,.084);
   for(let j=0;j<5;j++)architecture.box(j%2?0x292d31:0xf2b634,-13.97,.26+j*.21,-58.4+s*4,.12,.22,.37)
 }
 architecture.box(0x858981,-21,3.68,-58.4,14,.49,8.3).box(0xd7d4cb,-27.9,1.82,-58.4,.29,3.64,8.2);
 block(-27.9,-58.4,.29,8.2,3.6);group.add(panel(label('P  春熙公寓车库','#245479'),4.2,.83,-13.91,3.49,-58.4,Math.PI/2,true));
 // Tea garden and pond
 slab(58,58,45,44,.023,true);
 const pond=stream(18,13,51,39);pond.position.y=.082;group.add(pond);block(51,39,18,13,.1,'river');
 for(const [x,z,w,d] of [[28,36,29,4],[34,46,4,59],[52,54,40,4],[62,34,3,39]])furniture.box(0xcdbd98,x,.045,z,w,.044,d);
 for(let i=0;i<116;i++){
   let x=17+r()*56,z=13+r()*62;
   if(Math.abs(x-34)<3.5||Math.abs(x-62)<2.5||Math.abs(z-54)<3||x<42&&Math.abs(z-36)<3||x>39&&x<63&&z>28&&z<49||x<34&&z>40&&z<58)continue;
   i%3?hedge(x,z,1+r()):tree(x,z,1+r()*.44)
 }
 const updateScenery=scenic(group,block);
 for(let j=0;j<3;j++)placeSeat(39+j*7,51.5,Math.PI);
 for(let s of pairs)for(let j=0;j<32;j++){
    const x=-340+j*22;tree(x,132+s*24,1+r()*.18)
 }
 // Broadcast tower silhouette above the trees.
 const towerX=6,towerZ=-199;
 architecture.pole(0xbac2cc,towerX,48,towerZ,2.35,96,2.35);
 for(let i=0;i<3;i++)architecture.pole(i===1?0x3d6d8c:0xebe9e7,towerX,75+i*2,towerZ,7.7+i*.67,2,7.7+i*.67);
 architecture.oval(0xe9eaeb,towerX,81,towerZ,8.3,2.68,8.3);
 for(let i=0;i<14;i++)architecture.pole(i%2?0xf5f2e6:0xb6412b,towerX,96+i*2.9,towerZ,.77-i*.05,2.9,.77-i*.05);
 block(towerX,towerZ,5,5,80);
 // Roadside street signs and lights
 const signal=new Kit().pole(metal,0,2.08,0,.073,4.16,.073).box(0x19262b,0,3.41,.045,.43,1.19,.32);
 for(let j=0;j<3;j++)signal.pole([0x32d785,0x835a35,0x542e25][j],0,3.04+j*.36,.223,.133,.07,.133,0,0,Math.PI/2);
 const sig=signal.mesh(),crossSig=signal.mesh(),signalColors=[0x32d785,0xffb428,0xff3434],dimColors=[0x114439,0x493929,0x562e2c];
 const bulbs=new T.Color();
 const lampStart=signal.pos.length/3-3*new T.CylinderGeometry(1,1,1,10).attributes.position.count;
 let phase=-1;
 function lightAt(obj,state){
   const color=obj.geometry.getAttribute('color');
   for(let i=lampStart;i<color.count;i++){
      const k=Math.floor((i-lampStart)/((color.count-lampStart)/3));
      bulbs.set(state===k?signalColors[k]:dimColors[k]).multiplyScalar(state===k?3.55:.79);
      color.setXYZ(i,bulbs.r,bulbs.g,bulbs.b)
   }
   color.needsUpdate=true
 }
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const x=gap*i,z=gap*j;
   for(let s of pairs){
     addProp(sig,x+s*6.56,z-s*6.54,s>0?0:Math.PI,96);
     addProp(crossSig,x+s*6.56,z+s*6.54,s>0?Math.PI/2:-Math.PI/2,96);
   }
   if(i===0&&Math.abs(j)<3){
     const b=panel(label(j===-1?'大学路':'春熙路','#10736b','#fffce7',j===-1?'DAXUE LU':'CHUNXI LU'),2.12,.69,0,0,0,0);
     addProp(b,x+7.59,z+9.98,0,78,2.94);
     furniture.pole(0x87908f,x+7.59,1.47,z+9.9,.063,2.94,.063);
   }
 }
 group.add(architecture.mesh(),furniture.mesh());
 const forest=woodland(group,plants);
 const beamMap=texture(96,96,g=>{
    let a=g.createRadialGradient(48,48,0,48,48,48);a.addColorStop(0,'#ffeba9ff');a.addColorStop(.24,'#ffe7a7b3');a.addColorStop(.64,'#ffe5a134');a.addColorStop(1,'#ffefbe00');g.fillStyle=a;g.fillRect(0,0,96,96)
 });
 const poolMat=new T.MeshBasicMaterial({map:beamMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const lampLookup=gridIndex(lamps),seatLookup=gridIndex(seats),shopLookup=gridIndex(outer.satellites);
 const pools=new T.InstancedMesh(new T.PlaneGeometry(9,11).rotateX(-Math.PI/2),poolMat,360);
 const flares=new T.InstancedMesh(new T.SphereGeometry(.14,6,4),new T.MeshBasicMaterial({color:0xffeaa2}),360);
 let matrix=new T.Matrix4();
 pools.frustumCulled=flares.frustumCulled=false;
 group.add(pools,flares);
 let ax=1e5,az=1e5,active=[],search,localSeats=[],branches=[];
 function update(pos,t,night,low){
   updateScenery(pos.x,pos.z,low,t,night);
   outerUpdate(pos.x,pos.z,low,t,night,ax===1e5);
   buildings.update(pos,low,night,ax===1e5);
   let p=(Math.floor(t/10)%2)*2+Number(t%10>8.8);
   if(phase!==p){phase=p;lightAt(sig,p<2?p:2);lightAt(crossSig,p>=2?p-2:2)}
   if(Math.hypot(pos.x-ax,pos.z-az)>4){
     const force=ax===1e5;
     ax=pos.x;az=pos.z;search??=gridIndex(solids);
     active=search(ax,az,123).filter(p=>Math.abs(ax-p.x)<16+p.w/2&&Math.abs(az-p.z)<16+p.d/2);
     localSeats=seatLookup(ax,az,15);branches=shopLookup(ax,az,30);
     const localLamps=lampLookup(ax,az,low?100:174);
     flares.count=pools.count=Math.min(localLamps.length,360);
     for(let i=0;i<flares.count;i++){
       const {x,z}=localLamps[i];
       pools.setMatrixAt(i,matrix.makeTranslation(x,level(x,z)+.038,z));flares.setMatrixAt(i,matrix.makeTranslation(x,6.44,z))
     }
     pools.instanceMatrix.needsUpdate=flares.instanceMatrix.needsUpdate=true;
     for(let p of props)p.o.visible=(p.x-ax)**2+(p.z-az)**2<(p.range*(low?.72:1))**2;
     forest(ax,az,low,force,t)
   }
   forest(ax,az,low,false,t);
   for(let m of [water,pond]){m.material.uniforms.t.value=t;m.material.uniforms.light.value=1-night*.85}
   pools.visible=flares.visible=night>.15;poolMat.opacity=night*.34;setBuildingNight(night)
 }
 return {lots,solids,group,seats,buildings,outer,update,shopLookup,get localSeats(){return localSeats},get branches(){return branches},get active(){return active},refresh(){ax=1e5}}
}

