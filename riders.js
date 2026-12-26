// Electric scooters and shared bicycles share their frame geometry by type.
// Local +Z is the front of both the rider and the two-wheeler.
import * as T from 'three';
import {createPerson} from './people.js';
import {Kit,texture,rand,blob,clamp,TAU} from './kit.js';
import {gap,limit,precinct} from './map.js';


const approach=(n,t,d)=>n+clamp(t-n,-d,d);
const preload=[-11.6,-28.2,-29.5,24.9,19.8,-45.2,-55.6,58.1,-61.6,78.3,36.2,55.2,-82.9,-57.8,71.2,18.2,-50.4,61.2,-31.8,28,68.4];
// Occupancy is local to the player. Everyone is recycled outside the active
// band, even if the camera never moves. Cars in the curb lane are bypassed.
export function createRiders(group,g){
  const rng=rand(58976),riders=[],vehicles=[],walkers=[],parent=new T.Group();
  parent.name='骑行通勤';group.add(parent);
  const player=g.player;
  const sequence=[0,1,2,4,3,5,6,0,3,1,4,2,5,6,1,2,0,4,3,5,0];
  let hx=1e5,hz=1e5,first=true;
  const stop=(r)=>{r.active=false;r.obj.visible=false;r.x=1e4;r.z=1e4;r.speed=0;r.turn=null};
  function scan(){
    vehicles.length=walkers.length=0;
    if(g.car)vehicles.push(g.car);
    for(const list of [g.traffic,g.patrol])if(list)for(const c of list){
      if(c===g.car||c.obj?.visible===false||!c.obj&&c.visible!==true)continue;
      if(Math.abs(c.x-player.x)<122&&Math.abs(c.z-player.z)<122)vehicles.push(c);
    }
    const people=g.pedestrians||g.npcs;
    if(people)for(const n of people){
      if(n.hidden||n.obj?.visible===false)continue;
      if(Math.abs(n.x-player.x)>110||Math.abs(n.z-player.z)>110)continue;
      if(Math.min(Math.abs(n.x-road(n.x)),Math.abs(n.z-road(n.z)))<6.31)walkers.push(n);
    }
  }
  function place(r,jump){
    const i=r.index;
    const primary=Math.abs(player.x-road(player.x))<=Math.abs(player.z-road(player.z))?0:1;
    let primaryCount=0;
    for(const o of riders)if(o.active&&o.rot===primary&&Math.abs(o.base-cross(player,primary))<17)primaryCount++;
    for(let j=0;j<30;j++){
      let rot=i%5===3||i%5===4?1-primary:primary;
      if(!jump&&j<7&&primaryCount<(g.low?9:12))rot=primary;
      if(j>12)rot=rng()>.5?1:0;
      const dir=j>7?(rng()>.5?-1:1):i%2?-1:1;
      const step=rot?dir:-dir;
      const lat=cross(player,rot),long=along(player,rot);
      const closest=road(lat),alternate=closest+(closest>lat?-gap:gap);
      const center=i>13&&j<6||j>19?alternate:closest;
      const lane=center+dir*r.nominal;
      const distance=Math.abs(lane-lat);
      if(distance>93)continue;
      const reach=Math.sqrt(Math.max(90,(g.low?86:101)**2-distance*distance));
      let delta=-step*(.68+.29*rng())*reach;
      if(jump)delta=j===0?preload[i]:(rng()>.5?1:-1)*(.14+.81*rng())*reach;
      const u=long+delta;
      const x=rot?u:lane,z=rot?lane:u;
      if(Math.abs(road(u)-u)<11.1||blocked(x,z))continue;
      const dist2=(x-player.x)**2+(z-player.z)**2;
      if(dist2<(jump?8:46)**2||dist2>(g.low?88:102)**2)continue;
      let blockedHere=false;
      for(const c of vehicles){
        if(Math.abs(c.x-x)<3.86&&Math.abs(c.z-z)<3.86){blockedHere=true;break}
      }
      if(blockedHere)continue;
      for(const o of riders){
        if(o===r||!o.active)continue;
        if((o.x-x)**2+(o.z-z)**2<37||(rot===o.rot&&o.base===center&&o.dir===dir&&Math.abs(o.u-u)<12)){blockedHere=true;break}
      }
      if(blockedHere)continue;
      for(const n of walkers)if((n.x-x)**2+(n.z-z)**2<5)blockedHere=true;
      if(blockedHere)continue;
      r.side=r.nominal;r.active=true;r.speed=r.cruise*.87;r.nextPose=0;r.steer=0;
      setLane(r,rot,dir,center,u);
      return;
    }
  }
  function step(r,dt,t){
    const crossing=road(r.u),rem=(crossing-r.u)*r.sign;
    if(!r.turn&&crossing!==r.plan)planTurn(r,crossing,rng);
    const layingOff=r.turn||r.right&&rem>0&&rem<15;
    let cruise=layingOff?Math.min(r.cruise,3.86):r.cruise;
    let margin=60,sideTarget=r.nominal;
    if(!r.turn){
      if(rem>=10.48&&rem<21&&(Math.floor(t/10)%2!==r.rot||t%10>8.29))margin=rem-10.53;
      for(const c of vehicles){
        const ahead=(along(c,r.rot)-r.u)*r.sign;
        if(ahead>14||ahead< -8)continue;
        const lateral=(cross(c,r.rot)-r.base)*r.dir;
        const immobile=c.static||c===g.car&&(!g.driving||Math.abs(g.velocity||0)<.27);
        if(immobile&&lateral>3.25&&lateral<5.92){
          const space=clamp((13-ahead)/6)*clamp((ahead+8)/4);
          const bypass=clamp(lateral-1.36,3.159,3.355);
          sideTarget=Math.min(sideTarget,r.nominal+(bypass-r.nominal)*space);
        }
      }
      const s=r.side;
      r.side=approach(r.side,sideTarget,dt*1.63);
      const steer=Math.atan2(r.side-s,Math.max(r.speed*dt,.021));
      r.steer=approach(r.steer,clamp(steer,-.31,.31),dt*1.61);
      r.angle=(r.rot?r.dir*halfPi:r.dir>0?0:Math.PI)+r.steer;
      r.turnLean=r.steer*2.73;
    }
    const X=Math.sin(r.angle),Z=-Math.cos(r.angle);
    const limitTo=(o,length,width)=>{
      const dx=o.x-r.x,dz=o.z-r.z;
      if(Math.abs(dx)>17||Math.abs(dz)>17)return;
      const along=X*dx+Z*dz;
      if(along<.015)return;
      const sideways=Math.abs(dx*Z-dz*X);
      if(sideways<width)margin=Math.min(margin,along-length);
    };
    for(const c of vehicles){
      const lateral=(cross(c,r.rot)-r.base)*r.dir;
      const parked=c.static||c===g.car&&(!g.driving||Math.abs(g.velocity||0)<.27);
      if(!r.turn&&parked&&lateral>3.25&&lateral<5.92){
        const d=(along(c,r.rot)-r.u)*r.sign;
        if(d>.05&&lateral-r.side<1.247)margin=Math.min(margin,d-3.49);
        continue;
      }
      const parallel=Math.abs(Math.cos((c.angle||0)-r.angle));
      if(!r.turn&&parallel>.866&&Math.abs(lateral-r.side)>1.208)continue;
      if(parallel<.35&&!parked){
        const dx=c.x-r.x,dz=c.z-r.z;
        const ahead=dx*X+dz*Z,across=dz*X-dx*Z;
        const v=(c===g.car?g.velocity:c.speed)||0;
        const close=-Math.sign(across)*v*(-Math.cos(c.angle)*X-Math.sin(c.angle)*Z);
        if(ahead>1.81&&ahead<16&&close>1.05){
          const enter=(Math.abs(across)-3.293)/close,exit=(Math.abs(across)+3.293)/close;
          const pace=Math.max(r.speed,cruise*.89);
          if((ahead-2.32)/pace<exit&&(ahead+2.32)/pace>enter)
            margin=Math.min(margin,ahead-2.31);
        }
      }
      limitTo(c,1.17+2.26*parallel+.99*(1-parallel),1.281*parallel+2.625*(1-parallel));
    }
    if(!g.driving)limitTo(player,1.47,.894);
    for(const n of walkers)limitTo(n,1.31,.698);
    for(const o of riders){
      if(!o.active||o===r)continue;
      const same=Math.cos(o.angle-r.angle)>.72;
      if(same||o.index<r.index)limitTo(o,same?2.79:1.77,same?1.098:1.281);
    }
    if(t<r.stunUntil)margin=0;
    const maxStep=Math.max(0,margin);
    cruise=Math.min(cruise,Math.sqrt(maxStep*10.8));
    r.speed=approach(r.speed,cruise,dt*(cruise<r.speed?8.8:2.47));
    const move=Math.min(maxStep,r.speed*dt);
    if(dt>0)r.speed=move/dt;
    r.wait=move<.001?r.wait+dt:0;
    moveForward(r,move);
    r.lean=approach(r.lean,r.turnLean,dt*3.17);
    r.roll=(r.roll+move/(r.motor?.227:.329))%TAU;
    r.crank=(r.crank+move*1.52)%TAU;r.distance+=move;
  }
  function update(dt,t=0,night=0){
    if(g.room){parent.visible=false;return}
    parent.visible=true;
    const jump=Math.hypot(player.x-hx,player.z-hz)>62||first;
    hx=player.x;hz=player.z;first=false;
    const count=g.low?15:21;
    scan();
    while(riders.length<count)riders.push(newRider(parent,sequence[riders.length],riders.length,rng));
    const range=g.low?90:105;
    for(const r of riders){
      if(r.index>=count||t<r.hideUntil){stop(r);continue}
      const d=(r.x-player.x)**2+(r.z-player.z)**2;
      const outbound=(along(player,r.rot)-r.u)*r.sign<-74;
      if(jump||r.active&&(d>range*range||outbound||r.wait>19&&d>53**2))stop(r);
      if(!r.active)place(r,jump);
      if(!r.active)continue;
      if(dt>0&&!g.panel)step(r,Math.min(dt,.085),t);
      if(blocked(r.x,r.z)){stop(r);continue}
      sync(r,t,night,player);
    }
  }
  update(0,0,0);
  return {update,riders};
}
const halfPi=Math.PI/2,both=[-1,1],black=0x242b2c,rubber=0x212123,steel=0x8c999c,chrome=0xd8e1de;
const models=[
  {variant:2,body:0xf4b832,motor:true,delivery:true},
  {variant:14,body:0x14abaf},
  {variant:9,body:0x467685,motor:true},
  {variant:18,body:0xe6b62b},
  {variant:14,body:0xc84939,motor:true},
  {variant:18,body:0xa5c9bc,motor:true},
  {variant:9,body:0x3578b9},
];
let materialMap,lightMap;
const lampUV=[.12,.94],brakeUV=[.26,.94],plainUV=[.035,.94];
function bikeMaterial(){
  if(!materialMap){
    materialMap=texture(512,256,c=>{
      c.fillStyle='#fff';c.fillRect(0,0,512,256);
      function txt(x,y,w,h,bg,fg,text,size){
        c.fillStyle=bg;c.fillRect(x,y,w,h);
        c.fillStyle=fg;c.font='900 '+size+'px "Microsoft YaHei",sans-serif';
        c.textAlign='center';c.textBaseline='middle';c.fillText(text,x+w/2,y+h/2,w*.91);
      }
      txt(0,35,512,115,'#ffbb24','#25373e','锦 城 速 递',91);
      txt(0,151,512,34,'#263237','#fff3bd','外 卖   ·   即 时 配 送',30);
      txt(0,188,256,68,'#e7efda','#1b4e5c','锦 A·2639',47);
      txt(256,188,256,68,'#237577','#fffce3','共 享 单 车',41);
    });
    lightMap=texture(256,128,c=>{
      c.fillStyle='black';c.fillRect(0,0,256,128);
      c.fillStyle='#ffefd3';c.fillRect(22,0,22,15);c.fillStyle='#fd1e0e';c.fillRect(54,0,22,15);
    });
  }
  const m=new T.MeshLambertMaterial({vertexColors:true,map:materialMap,emissive:0xffffff,emissiveMap:lightMap,emissiveIntensity:.22});
  const crank=m.userData.crank={value:new T.Vector2()};
  m.onBeforeCompile=s=>{
    s.uniforms.crank=crank;
    s.vertexShader='uniform vec2 crank;attribute vec3 pivot;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float spin=pivot.x>0. ? crank.x : (pivot.x<0. ? crank.y : 0.);
      mat2 rot=mat2(cos(spin),sin(spin),-sin(spin),cos(spin));
      objectNormal.yz=rot*objectNormal.yz;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.yz=rot*(transformed.yz-pivot.yz)+pivot.yz;
    `);
  };
  return m;
}
const plane=new T.PlaneGeometry(1,1),pipe=new T.CylinderGeometry(1,1,1,6),wheelCache=new Map();
class Frame extends Kit{
  uv=[];pivots=[];pivot=[0,0,0];coords=plainUV;
  add(g,...args){
    super.add(g,...args);
    const [u,v,U,V]=this.coords,a=g.attributes.uv;
    for(let i=0;i<a.count;i++){
      if(U==null)this.uv.push(u,v);
      else this.uv.push(u+(U-u)*a.getX(i),v+(V-v)*a.getY(i));
      this.pivots.push(...this.pivot);
    }
    return this;
  }
  decal(coords,x,y,z,w,h,a=0){
    this.coords=coords;this.add(plane,0xffffff,x,y,z,w,h,1,a);this.coords=plainUV;
  }
  tube(c,x,y,z,X,Y,Z,r){
    const dx=X-x,dy=Y-y,dz=Z-z,d=Math.hypot(dx,dy,dz);
    this.add(pipe,c,(x+X)/2,(y+Y)/2,(z+Z)/2,r,d,r,Math.atan2(dx,dz),0,Math.acos(clamp(dy/d,-1,1)));
  }
  geom(){
    const mesh=this.mesh(),g=mesh.geometry;
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('pivot',new T.Float32BufferAttribute(this.pivots,3));
    return g;
  }
}
function tyre(k,H,z,motor,detail,paint){
  const r=motor?.048:.023;
  const key=(motor?2:0)+(detail?1:0);
  let hoop=wheelCache.get(key);
  if(!hoop){
    hoop=new T.TorusGeometry(H-r,r,detail?7:4,detail?22:12);wheelCache.set(key,hoop);
  }
  k.pivot=[1,H,z];
  k.add(hoop,rubber,0,H,z,1,1,1,halfPi);
  if(detail)k.add(hoop,steel,0,H,z,.89,.89,.82,halfPi);
  k.pole(motor?steel:paint,0,H,z,motor?.087:.052,r*2.62,motor?.087:.052,0,halfPi);
  const count=detail?(motor?5:8):3;
  for(let i=0;i<count;i++){
    k.box(motor?steel:0xb7bbaf,0,H,z,motor?.035:.012,H*1.77,motor?.035:.007,0,0,Math.PI*i/count);
  }
  if(detail)k.box(0xd68f29,.014,H+H*.59,z,.02,.032,.049);
  k.pivot=[0,0,0];
}
function basket(k,y,z,detail){
  k.box(black,0,y,z,.327,.023,.224);
  for(const s of both){
    k.box(black,s*.174,y+.19,z,.018,.022,.261);
    k.box(black,0,y+.19,z+s*.121,.362,.022,.016);
    if(detail){
      k.box(black,0,y+.092,z+s*.117,.353,.009,.012);
      k.box(black,s*.166,y+.092,z,.009,.009,.241);
      for(let i=-3;i<=3;i++)k.box(black,i*.052,y+.097,z+s*.115,.009,.188,.009);
      for(let i=-2;i<=2;i++)k.box(black,s*.168,y+.096,z+i*.046,.009,.182,.008);
    }else{
      k.box(black,s*.16,y+.097,z,.014,.183,.211);
      k.box(black,0,y+.097,z+s*.102,.327,.183,.012);
    }
  }
}
function vehicle(type,detail){
  const def=models[type],{body,motor,delivery}=def;
  const key=detail?'close':'far';
  if(def[key])return def[key];
  const k=new Frame(),H=motor?.227:.329,A=motor?.59:.538;
  tyre(k,H,A,motor,detail,body);tyre(k,H,-A,motor,detail,body);
  for(const s of both){
    k.tube(steel,s*.058,H,A,s*.063,.654,.508,.018);
    k.tube(black,s*.072,H,-A,s*.093,.505,-.357,.025);
    k.tube(black,s*.154,1.013,.482,s*.352,1.019,.428,.022);
    k.tube(rubber,s*.213,1.014,.465,s*.346,1.018,.43,.027);
  }
  k.tube(black,-.165,1.012,.482,.165,1.012,.482,.022);
  k.tube(steel,0,.65,.508,0,1.013,.482,.032);
  if(motor){
    k.box(black,0,.213,.089,.423,.08,.726);
    k.oval(body,0,.433,-.32,.202,.22,.437);
    k.oval(body,0,.549,-.336,.191,.184,.377);
    k.oval(black,0,.674,-.253,.185,.086,.341);
    k.oval(body,0,.52,.489,.216,.344,.103);
    k.box(body,0,.455,.464,.324,.417,.136,0,0,-.075);
    k.oval(body,0,.445,.621,.104,.066,.201);
    k.oval(body,0,.854,.482,.172,.162,.097);
    k.oval(chrome,0,.912,.567,.119,.092,.058);
    k.coords=lampUV;k.oval(0xf5efdd,0,.911,.583,.102,.073,.057);k.coords=plainUV;
    k.box(black,0,.519,-.688,.24,.136,.142);
    if(detail){
      for(const s of both) {
        k.oval(body,s*.142,.528,.476,.069,.302,.097);
        k.oval(0xeda11f,s*.148,.708,.54,.023,.036,.016);
        k.tube(black,s*.182,.997,.486,s*.259,1.177,.587,.011);
        k.oval(black,s*.256,1.193,.582,.072,.048,.025);
        k.oval(steel,s*.256,1.195,.56,.056,.037,.012);
        k.oval(0x263f40,s*.185,.39,-.313,.018,.035,.174);
        k.tube(body,s*.135,.244,-.013,s*.14,.247,.376,.019);
        k.box(0xdfcf97,s*.125,.504,-.669,.053,.035,.058);
        k.tube(black,s*.205,1.026,.486,s*.314,1.048,.522,.009);
        k.tube(steel,s*.203,.247,.011,s*.206,.243,.321,.009);
      }
      k.box(black,0,.791,.468,.219,.053,.206);
      k.box(0x386974,0,.983,.411,.164,.047,.048);
      k.box(0x94d2c8,0,.992,.392,.117,.023,.014);
      k.box(0x48555c,0,.645,.595,.083,.044,.013);
      k.decal([.009,.009,.488,.254],0,.389,-.754,.208,.085,Math.PI);
    }
    if(delivery){
      k.box(black,0,.722,-.675,.475,.081,.532);
      k.box(0xe9a92a,0,.936,-.74,.482,.429,.403);
      k.box(black,0,1.152,-.74,.503,.045,.42);
      k.box(black,0,.749,-.74,.493,.038,.412);
      k.decal([.004,.286,.996,.86],0,.939,-.943,.466,.244,Math.PI);
      for(const s of both){
        k.decal([.004,.286,.996,.86],s*.242,.941,-.74,.384,.232,s*halfPi);
        k.box(0xe2e6dc,s*.121,.796,-.944,.186,.025,.006);
      }
    }else{
      basket(k,.562,.661,detail);
      k.box(black,0,.686,-.591,.251,.036,.317);
    }
  }else{
    for(const s of both){
      const x=s*.046;
      k.tube(body,x,H,-A,x,.297,.018,.022);
      k.tube(body,x,H,-A,x,.678,-.104,.019);
    }
    k.tube(body,0,.294,.016,0,.723,.497,.039);
    k.tube(body,0,.52,-.077,0,.676,.506,.023);
    k.tube(body,0,.312,.013,0,.742,-.136,.036);
    k.tube(steel,0,.615,-.089,0,.823,-.146,.024);
    k.tube(body,0,H+.166,.536,0,.89,.461,.036);
    k.oval(black,0,.799,-.124,.121,.048,.169);
    k.pole(black,0,.293,.01,.113,.095,.113,0,halfPi);
    k.box(black,0,.69,-.47,.171,.032,.391);
    k.pivot=[-1,.292,.013];
    for(const s of both){
      k.tube(steel,s*.061,.292,.013,s*.104,.292+s*.147,.013,.017);
      k.box(black,s*.133,.292+s*.147,.013,.099,.029,.082);
    }
    k.pivot=[0,0,0];
    basket(k,.681,.63,detail);
    k.decal([.516,.011,.994,.254],0,.784,.756,.281,.091);
    k.coords=lampUV;k.box(0xffefdf,0,.655,.755,.077,.046,.024);k.coords=plainUV;
    if(detail)for(const s of both){
      k.tube(steel,s*.051,.33,-.526,s*.077,.686,-.624,.012);
      k.tube(body,s*.05,.699,-.399,s*.05,.673,-.593,.011);
    }
  }
  k.coords=brakeUV;
  k.box(0xd62718,0,motor?.539:.677,motor?-.765:-.674,motor?.175:.066,.049,.031);
  def[key]=k.geom();return def[key];
}

// Two-link IK in the parent's local space. Both extremities follow fixed
// chassis coordinates. The rider's own thigh and humerus lengths are retained.
const goal=new T.Vector3(),restA=new T.Vector3(),restB=new T.Vector3(),axis=new T.Vector3(),joint=new T.Vector3(),hint=new T.Vector3();
const qEnd=new T.Quaternion(),qLower=new T.Quaternion(),qInv=new T.Quaternion(),leanInv=new T.Quaternion(),angleX=new T.Vector3(1,0,0);
function chain(b,i,target,bend,end){
  restA.copy(b[i+1].position);restB.copy(b[i+2].position);
  const a=restA.length(),c=restB.length();
  axis.subVectors(target,b[i].position);
  const length=clamp(axis.length(),Math.abs(a-c)+.0001,a+c-.0001);
  axis.normalize();
  bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  const along=(length*length+a*a-c*c)/(2*length);
  joint.copy(axis).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
  axis.multiplyScalar(length).sub(joint).normalize();
  b[i].quaternion.setFromUnitVectors(restA.normalize(),joint.normalize());
  qLower.setFromUnitVectors(restB.normalize(),axis);
  b[i+1].quaternion.copy(qInv.copy(b[i].quaternion).invert()).multiply(qLower);
  b[i+2].quaternion.copy(qLower).invert().multiply(end);
}
function pose(r,t){
  const person=r.person,b=person.userData.skeleton?.bones;
  if(!b||b.length<16)return;
  const motor=r.motor,scale=person.scale.x;
  const rolling=clamp(r.speed*.92),stride=r.crank;
  const hip=motor?.824:.911,seat=motor?-.157:-.13;
  const weight=1-rolling;
  const lean=motor?.176:.318+.013*Math.cos(stride*2);
  const rise=hip+(motor?0:.008*Math.sin(stride*2)*rolling)-weight*(motor?.012:.055);
  b[0].rotation.set(0,0,0);
  b[0].position.set(0,.899,0);
  person.position.set(0,rise-.899*scale,seat);
  b[1].rotation.set(lean,0,motor?0:.018*Math.sin(stride)*rolling);
  leanInv.copy(b[1].quaternion).invert();
  b[2].rotation.set(-lean*.76+.018*Math.sin(t*2.4+r.index),.09*Math.sin(t*1.64+r.index)-.185*r.turnLean,0);
  for(let i=0;i<2;i++){
    const s=i*2-1,arm=7+i*6;
    // Arm target is the wrist, just behind the rubber grip.
    goal.set(s*.267/scale,(1.006-rise)/scale,(.413-seat)/scale);
    goal.sub(b[1].position).applyQuaternion(leanInv);
    qEnd.setFromAxisAngle(angleX,-1.37).premultiply(leanInv);
    chain(b,arm,goal,hint.set(s*.51,-.82,-.3),qEnd);
    if(b[16+i])b[16+i].rotation.z=-s*.384;
    if(b[22+i])b[22+i].rotation.z=-s*.993;
    if(b[24+i])b[24+i].rotation.x=.397;
    const planted=i===0?weight:0;
    const x=(motor?.148:.137)+.043*planted;
    const y=motor?.259:.298+s*.147*Math.cos(stride);
    const z=motor?.123:.013+s*.147*Math.sin(stride)-.081;
    goal.set(s*x/scale,((1-planted)*y+.101*scale-rise)/scale+(motor?.021:0),(z*(1-planted)+seat*planted-seat)/scale);
    qEnd.setFromAxisAngle(angleX,motor?0:.097*Math.cos(stride)*rolling);
    chain(b,4+i*6,goal,hint.set(s*(motor?.287:.143),0,1),qEnd);
  }
}
const helmets=new Map();
function helmet(id){
  if(!helmets.has(id)){
    const k=new Kit(),paint=id===2?0xf2b126:id===9?0x375165:id===14?0xf5f1e3:0xbf6746;
    const dome=new T.SphereGeometry(1,22,10,0,TAU,0,1.724);
    const shell=new T.SphereGeometry(1,20,5,2.408,4.61,1.653,.66);
    k.add(dome,paint,0,.209,-.017,.123,.122,.144);
    k.add(shell,paint,0,.209,-.017,.125,.124,.145);
    k.pole(0x202c2f,0,.195,-.017,.123,.013,.146);
    k.oval(0x202c2f,0,.194,.111,.119,.015,.074);
    for(const s of both){
      k.line(0x243335,s*.093,.155,.011,s*.064,.065,.043,.008);
      k.line(0x243335,s*.064,.065,.043,s*.012,.027,.076,.007);
      k.oval(0x243335,s*.107,.153,.028,.019,.021,.02);
      k.oval(chrome,s*.12,.153,.028,.008,.009,.009);
      k.oval(0xe7e7df,s*.111,.208,-.023,.014,.007,.052);
    }
    k.box(0xf1e3c8,0,.169,-.154,.082,.018,.011);
    const m=k.mesh(true,true);
    m.name='骑行头盔';helmets.set(id,m);
    dome.dispose();shell.dispose();
  }
  return helmets.get(id).clone();
}
function newRider(group,type,index,rng){
  const {variant,motor=false,delivery=false}=models[type];
  const obj=new T.Group(),person=createPerson(variant),mat=bikeMaterial(),lod=new T.LOD();
  if(motor&&person.userData.headBone){
    const visor=new T.LOD();
    visor.addLevel(helmet(variant),0);
    visor.addLevel(new T.Group(),19,.07);
    person.userData.headBone.add(visor);
  }
  const close=new T.Mesh(vehicle(type,true),mat),far=new T.Mesh(vehicle(type,false),mat);
  close.castShadow=close.receiveShadow=far.receiveShadow=true;
  lod.addLevel(close,0);lod.addLevel(far,20,.13);
  obj.add(person,lod,blob(.992,2.042));obj.visible=false;
  obj.name=delivery?'外卖骑手':motor?'电动车骑手':'单车骑手';group.add(obj);
  const r={obj,person,mat,variant,motor,delivery,index,x:1e4,z:1e4,angle:0,speed:0,active:false,
    cruise:(motor?5.72:3.99)+rng()*(motor?1.49:1.035),crank:rng()*TAU,roll:0,turnLean:0,lean:0,
    nominal:4.012+rng()*.434,hideUntil:0,stunUntil:0,nextPose:0,wait:0,distance:0,turn:null};
  pose(r,0);return r;
}
function sync(r,t,night,player){
  r.obj.visible=true;
  r.obj.position.set(r.x,-.111,r.z);
  r.obj.rotation.order='YXZ';r.obj.rotation.y=Math.PI-r.angle;
  r.obj.rotation.z=.104*r.lean;
  r.mat.emissiveIntensity=.141+night*1.44;
  r.mat.userData.crank.value.set(r.roll,r.crank);
  if(t>=r.nextPose||r.nextPose-t>.43){
    const d=(r.x-player.x)**2+(r.z-player.z)**2;
    r.nextPose=t+(d<361?0:d<1332?.041:.11);
    pose(r,t);
  }
}
const along=(p,horizontal)=>horizontal?p.x:p.z;
const cross=(p,horizontal)=>horizontal?p.z:p.x;
const road=x=>Math.round(x/gap)*gap;
function blocked(x,z){
  return Math.max(Math.abs(x),Math.abs(z))>limit-2||!!precinct(x,z);
}
function setLane(r,rot,dir,base,value){
  r.rot=rot;r.dir=dir;r.base=base;r.sign=rot?dir:-dir;
  r.u=value;r.angle=rot?dir*halfPi:dir>0?0:Math.PI;
  r.x=rot?value:base+dir*r.side;r.z=rot?base+dir*r.side:value;
  r.turn=null;r.plan=NaN;r.right=false;r.turnLean=0;r.lean=0;
}
function planTurn(r,crossing,rng){
  r.plan=crossing;
  const cx=r.rot?crossing:r.base,cz=r.rot?r.base:crossing;
  const fx=r.rot?r.dir:0,fz=r.rot?0:-r.dir;
  const needsTurn=blocked(cx+fx*23,cz+fz*23)||Math.abs(crossing+r.sign*gap)>limit-4;
  const open=!blocked(cx-fz*24,cz+fx*24);
  r.right=open&&(needsTurn||rng()<.113);
}
function roundCorner(r,move){
  const p=r.turn;
  p.a=Math.min(halfPi,p.a+move/p.radius);
  const c=Math.cos(p.a),s=Math.sin(p.a);
  r.x=p.x+p.radius*(p.fx*s-p.rx*c);
  r.z=p.z+p.radius*(p.fz*s-p.rz*c);
  r.angle=p.angle+p.a;
  r.turnLean=clamp(r.speed*.27);
  if(p.a>=halfPi){
    const nextDir=r.rot?-r.dir:r.dir;
    const newU=r.rot?r.z:r.x;
    setLane(r,1-r.rot,nextDir,r.plan,newU);
  }
}
function moveForward(r,move){
  if(r.turn){roundCorner(r,move);return}
  if(r.right){
    const radius=3.27,remain=(r.plan-r.u)*r.sign-r.side-radius;
    if(remain>=-.38&&remain<=move+.0001){
      const fx=r.rot?r.dir:0,fz=r.rot?0:-r.dir;
      const rx=-fz,rz=fx;
      r.turn={x:r.x+fx*remain+rx*radius,z:r.z+fz*remain+rz*radius,
        fx,fz,rx,rz,radius,a:0,angle:r.rot?r.dir*halfPi:r.dir>0?0:Math.PI};
      roundCorner(r,Math.max(0,move-remain));return;
    }
  }
  r.u+=move*r.sign;
  r.x=r.rot?r.u:r.base+r.dir*r.side;
  r.z=r.rot?r.base+r.dir*r.side:r.u;
}

