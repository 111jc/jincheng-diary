// Original compact EVs. World units in metres. Local -Z points forward.
import * as T from 'three';
import {reflectionMap} from './buildings.js';

const colors=[0xf4f4ed,0x35618a,0xa6252d,0xeac53e,0x4b575f,0x9fc7b9,0xf5f6f5];
const numbers=['川A·D52618','川A·G852J','川A·72K16','川A·T5628','川A·873W1','川A·D87725'];
const cache=[],pair=[-1,1],tau=Math.PI*2;
const tyre=0x232628,black=0x141a1c,chrome=0xd6dcde,glass=0x192e3b;
const paintUV=[.025,.96],glassUV=[.075,.96],metalUV=[.125,.96],offUV=[.175,.96],ledUV=[.225,.96],redUV=[.275,.96];
const zFront=-1.39,zRear=1.37,yAxle=.331;
const night={value:0},blink={value:0};
let finish;
export function setCarNight(t) {
  night.value=T.MathUtils.clamp(t,0,1);
  if(finish)finish.emissiveIntensity=.33+night.value*1.65;
}
function carSurface(){
  if(finish)return finish;
  const make=()=>{
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=512;return canvas.getContext('2d');
  };
  const c=make(),e=make();
  function paint(ctx,color,x,y,w,h) {ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  paint(c,'white',0,0,1024,512);paint(e,'black',0,0,1024,512);
  paint(e,'#ebf9ff',205,0,50,43);
  paint(e,'#ff2033',256,0,49,43);
  numbers.forEach((id,i)=>{
    c.save();
    c.translate((i%2)*512,62+Math.floor(i/2)*147);
    const green=i===0||i===5,ink=green?'#132417':'white';
    const grad=c.createLinearGradient(0,0,0,138);
    grad.addColorStop(0,green?'#edf7de':'#357bd7');
    grad.addColorStop(1,green?'#58d86d':'#00348c');
    paint(c,grad,0,0,504,138);
    c.lineWidth=4;c.strokeStyle=ink;c.strokeRect(6,6,492,126);
    c.fillStyle=ink;c.font='bold 88px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText(id,252,72,464);
    c.restore();
  });
  paint(c,'#fbfcde',512,0,504,59);
  c.fillStyle='#176345';c.font='bold 44px "Microsoft Yahei",sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText('出 租    T A X I',764,30);
  paint(c,'#f4f6fa',407,0,102,58);
  c.fillStyle='#1a376c';c.font='bold 44px "Microsoft Yahei",sans-serif';
  c.fillText('警察',458,30,98);
  e.globalAlpha=.47;e.drawImage(c.canvas,513,0,502,58,513,0,502,58);
  e.globalAlpha=.18;e.drawImage(c.canvas,0,60,1024,452,0,60,1024,452);
  const tex=ctx=>{
    const t=new T.CanvasTexture(ctx.canvas);
    t.anisotropy=4;t.colorSpace=T.SRGBColorSpace;
    return t;
  };
  finish=new T.MeshLambertMaterial({map:tex(c),emissive:0xffffff,emissiveMap:tex(e),
    emissiveIntensity:.33+night.value*1.65,vertexColors:true,side:T.DoubleSide});
  finish.onBeforeRender=()=>{blink.value=Math.sin(performance.now()*.014)};
  finish.onBeforeCompile=s=>{
    s.uniforms.cityGlass={value:reflectionMap()};s.uniforms.darkness=night;s.uniforms.blink=blink;
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D cityGlass;\nuniform float darkness;\nuniform float blink;');
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      if (vMapUv.y>0.90 && vMapUv.x<0.15) {
        vec3 eye=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        vec2 uv=vec2(0.5+atan(ray.x,ray.z)*0.159155,clamp(0.365+ray.y*0.73,0.,1.));
        vec3 sky=texture2D(cityGlass,uv).rgb*(1.-darkness*.93);
        float edge=1.-abs(dot(eye,normal));
        float g=vMapUv.x<.05?.063:(vMapUv.x<.1?.255:.56);
        outgoingLight=mix(outgoingLight,sky,g+edge*edge*.36);
        float glint=pow(max(0.,dot(ray,normalize(vec3(-.54,.85,-.34)))),90.);
        outgoingLight+=vec3(1.,.93,.78)*glint*(1.-darkness);
      }
      if (vMapUv.y>0.90 && vMapUv.x>0.30 && vMapUv.x<0.39) {
        if(vMapUv.x<.35)outgoingLight+=vec3(2.5,.025,.021)*smoothstep(-.3,.3,blink);
        else outgoingLight+=vec3(.035,.39,3.6)*smoothstep(-.3,.3,-blink);
      }
      #include <opaque_fragment>
    `);
  };
  return finish;
}
const tint=new T.Color();
class Body {
  xyz=[]; colors=[]; uv=[]; index=[];
  surface(nx,ny,point,color,uv=paintUV){
    const start=this.xyz.length/3;
    tint.set(color);
    for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
      const u=j/nx,v=i/ny;
      const [x,y,z,m=1]=point(u,v,j,i);
      this.xyz.push(x,y,z);
      this.colors.push(tint.r*m,tint.g*m,tint.b*m);
      if(uv.length===4)this.uv.push(uv[0]+(uv[2]-uv[0])*u,uv[1]+(uv[3]-uv[1])*v);
      else this.uv.push(...uv);
      if(i<ny&&j<nx){
        const a=start+i*(nx+1)+j,b=a+nx+1;
        this.index.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  box(x,y,z,w,h,d,color,uv=offUV) {
    for(const s of pair){
      this.surface(1,1,(u,v)=>[x+w*(u-.5),y+h*(v-.5),z+s*d/2],color,uv);
      this.surface(1,1,(u,v)=>[x+s*w/2,y+h*(v-.5),z+d*(u-.5)],color,uv);
      this.surface(1,1,(u,v)=>[x+w*(u-.5),y+s*h/2,z+d*(v-.5)],color,uv);
    }
  }
  // A polyline with a continuous width and a shared surface normal.
  tape(points,offset,color,uv=offUV){
    this.surface(1,points.length-1,(u,v,j,i)=>{
      const [x,y,z]=points[i];
      return [x+offset[0]*u,y+offset[1]*u,z+offset[2]*u];
    },color,uv);
  }
  ellipsoid(x,y,z,w,h,d,color,uv=paintUV){
    this.surface(10,6,(u,v)=>[x+w*Math.sin(Math.PI*v)*Math.cos(tau*u),y+h*Math.cos(Math.PI*v),z+d*Math.sin(Math.PI*v)*Math.sin(tau*u)],color,uv);
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
}

function wheel(body,side,detail,x=0,y=0,z=0){
  const count=detail?24:12;
  const polar=(r,angle,depth)=>[x+depth*side,y+Math.cos(angle)*r,z+Math.sin(angle)*r];
  function revolve(profile,col,uv=offUV) {
    body.surface(count,profile.length-1,(u,v,j,i)=>polar(profile[i][0],u*tau,profile[i][1]),col,uv);
  }
  if(detail) {
    revolve([[.225,.081],[.242,.103],[.299,.103],[.327,.075],[.33,.048],[.33,-.078],[.301,-.105],[0,-.105]],tyre);
    revolve([[.244,.105],[.257,.105]],0x31373a);
    revolve([[.205,.091],[.215,.11],[.229,.099]],chrome,metalUV);
    revolve([[0,.073],[.16,.073],[.161,.065],[.223,.071]],0x474f51);
    revolve([[0,.109],[.038,.109],[.058,.096]],0x818b90,metalUV);
    revolve([[.034,.11],[.039,.11]],0xe1e9eb,metalUV);
    for(let j=0;j<5;j++) {
      const angle=j*tau/5;
      for(const s of pair){
        const strips=[polar(.048,angle-s*.04,.101),polar(.048,angle+s*.4,.101),
          polar(.151,angle+s*.1,.094),polar(.151,angle+s*.264,.094),
          polar(.217,angle+s*.269,.106),polar(.217,angle+s*.475,.106)];
        body.surface(1,2,(u,v,j,i)=>strips[2*i+j],0xd8e0e1,metalUV);
      }
      const center=polar(.052,angle,.103);
      body.surface(6,1,(u,v)=>[center[0],center[1]+Math.sin(u*tau)*.008*v,center[2]+Math.cos(u*tau)*.008*v],black,offUV);
    }
  } else {
    revolve([[.2,.1],[.301,.1],[.33,.054],[.33,-.08]],tyre);
    revolve([[0,.096],[.207,.1]],0x8e999d,metalUV);
    for(let j=0;j<6;j++){
      const a=j*tau/6;
      body.surface(1,1,(u,v)=>polar(.041+v*.141,a+(u-.5)*.71,.102),0x40474a,offUV);
    }
  }
}
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const clamp=x=>Math.min(1,Math.max(0,x));
const fender=z=>Math.min(Math.abs(z-zFront),Math.abs(z-zRear));
const widthAt=z=>.916-.053*Math.exp(-Math.pow((z+.02)/1.1,2))-.179*smooth(clamp((Math.abs(z)-1.77)/.44));
const shoulderAt=z=>.924+.042*Math.sin(z*.89)-.136*Math.pow(Math.max(0,-z-1.39)/.83,2)-.093*Math.pow(Math.max(0,z-1.59)/.63,2);
function metalwork(a,color,detail,taxi) {
  const zs=[-2.22,-2.178,-2.082,-1.94,-.83,-.53,0,.58,.83,1.91,2.08,2.172,2.22];
  const n=detail?14:7;
  for(const axle of [zFront,zRear]){
    zs.push(axle-.415,axle+.415);
    for(let j=0;j<=n;j++)zs.push(axle-.366*Math.cos(Math.PI*j/n));
  }
  zs.sort((x,y)=>x-y);
  const shape=zs.map(z=>{
    const k=fender(z);
    const y=k>.366001?.167+.025*smooth(clamp((Math.abs(z)-2.11)/.10)):yAxle+Math.sqrt(Math.max(0,.366*.366-k*k));
    const top=shoulderAt(z);
    const mid=lerp(top,y,.48);
    const w=widthAt(z);
    return [[0,top+.032,1],[.48*w,top+.022,1],[.79*w,top-.013,.94],[.938*w,top-.038,.99],
      [w,top-.107,.91],[w*.995,mid,.89],[w*.978,y+.045,.73],[w*.943,y,.63],[w*.86,y,.39]];
  });
  for(const s of pair){
    a.surface(8,zs.length-1,(u,v,j,i)=>{
      const [x,y,k]=shape[i][j];return [x*s,y,zs[i],k];
    },color);
    const count=detail?20:9;
    for(const axle of [zFront,zRear]){
      a.surface(count,1,(u,v)=>{
        const r=.359+v*.026,theta=Math.PI*u,z=axle+Math.cos(theta)*r;
        return [s*(widthAt(z)*.991-.006*v),yAxle+Math.sin(theta)*r,z];
      },0x374049,offUV);
      a.surface(count,1,(u,v)=>{
        const theta=Math.PI*u,z=axle+.366*Math.cos(theta);
        return [s*(widthAt(z)*.966-.3*v),yAxle+.366*Math.sin(theta),z];
      },black,offUV);
      a.surface(count,1,(u,v)=>[s*.736,yAxle+.381*v*Math.sin(Math.PI*u),axle+.381*v*Math.cos(Math.PI*u)],black,offUV);
    }
    // Door cutlines, sill trim and recessed handles.
    const xAt=(z,y)=>s*(widthAt(z)*(y<.47?.983:.997)+.006);
    a.tape([[-.973,.188],[-.45,.176],[.42,.176],[.94,.188]].map(([z,y])=>[xAt(z,y),y,z]),[0,.057,0],0x313939);
    if(detail) {
      for(const p of [[[-.99,.19],[-.989,.43],[-1.04,.72],[-1.063,.854]],[[.074,.19],[.082,.47],[.1,.73],[.107,.9]],[[.93,.19],[.973,.41],[1.103,.66],[1.251,.918]]]) {
        a.tape(p.map(([z,y])=>[xAt(z,y),y,z]),[0,0,.008],0x505655);
      }
      for(const z of [-.083,.988])a.box(s*(widthAt(z)+.01),shoulderAt(z)-.176,z,.032,.033,.188,0xb7bfc0,metalUV);
    }
    if(taxi)a.surface(10,1,(u,v)=>{const z=u*2.33-1.18;return [s*(widthAt(z)+.009),shoulderAt(z)-.17-.115*v,z]},0x13614d);
  }
  a.box(0,.199,0,1.51,.127,3.992,black);
  for(const i of [0,zs.length-1]){
    for(const s of pair){
      a.surface(9,1,(u,v,j)=>{
        const [x,y]=j===9?[0,shape[i][8][1]]:shape[i][j];
        return [s*x*v,lerp(.469,y,v),zs[i],.82+.18*v];
      },color);
    }
  }
}

function roof(a,paint,detail,taxi,wagon){
  // Longitudinal frames. z, half width and crown height.
  const rings=[
    [-1.21,.783,.927],[-1.106,.779,1.004],[-.78,.72,1.237],[-.41,.662,1.432],[-.326,.656,1.458],
    [-.12,.654,1.485],[.26,.66,1.491],[.61,.665,1.468],[.764,.667,1.442],[.94,.68,1.396],
    [1.23,.702,1.254],[1.523,.752,1.094],[1.74,.79,.986],
  ];
  if(wagon){
    for(let i=6;i<rings.length;i++){
      const [z,w,h]=rings[i];
      rings[i]=[z+(i-6)*.025,w,lerp(h,1.44,i===12?0:i===11?.42:.84)];
    }
  }
  const top=(i,t)=>{
    const [z,w,h]=rings[i],edge=Math.min(.089,(h-shoulderAt(z))*.61);
    return [w*t,h-edge*t*t,z];
  };
  const low=(i,s)=>{
    const z=rings[i][0];
    return [s*(widthAt(z)*.908),shoulderAt(z)-.023,z];
  };
  const dark=detail?0x132632:paint;
  const segments=[[0,3,glass,glassUV],[3,4,dark,paintUV],[4,8,dark,detail?glassUV:paintUV],[8,12,glass,glassUV]];
  for(const [lo,hi,col,uv] of segments){
    a.surface(detail?9:5,hi-lo,(u,v,j,i)=>top(lo+i,u*2-1),col,uv);
  }
  for(const s of pair) {
    a.surface(1,rings.length-1,(u,v,j,i)=>j?top(i,s):low(i,s),glass,glassUV);
    const rail=rings.map((p,i)=>top(i,s));
    a.tape(rail,[.032*s,-.015,0],paint,paintUV);
    a.tape(rail,[-.033*s,.002,0],paint,paintUV);
    const sill=rings.map((p,i)=>low(i,s));
    a.tape(sill,[.011*s,.019,0],chrome,metalUV);
    a.tape(sill,[.002*s,-.017,0],black);
    const p=top(6,s),q=low(6,s);
    a.tape([[p[0]+.006*s,p[1],.039],[q[0]+.006*s,q[1],.084]],[0,0,.103],black);
    const edgeTop=top(9,s),edgeLow=low(10,s);
    a.tape([[edgeTop[0]+.011*s,edgeTop[1]-.008,edgeTop[2]],
      [edgeLow[0]+.01*s,edgeLow[1]+.022,edgeLow[2]]],[0,-.021,.048],black);
    // Wing mirrors.
    if(detail){
      a.box(.855*s,.992,-.853,.161,.054,.07,black);
      a.ellipsoid(.966*s,1.026,-.858,.122,.058,.09,black);
      a.ellipsoid(.966*s,1.049,-.87,.119,.048,.081,paint);
      a.ellipsoid(.966*s,1.026,-.782,.094,.04,.004,0x718e98,metalUV);
    }else a.box(s*.922,1.023,-.861,.234,.105,.123,paint,paintUV);
  }
  if(taxi){
    a.box(0,1.558,.158,.672,.146,.21,0xf8f4db);
    for(const s of pair)a.surface(1,1,(u,v)=>[s*(u-.5)*.65,1.49+v*.14,.158+.109*s],0xffffff,[.501,.887,.99,.998]);
  }
}
function frontAndBack(a,idx,detail){
  const i=idx===6?4:idx,u=(i%2)*.5,v=1-(62+Math.floor(i/2)*147)/512;
  const tag=[u+.003,v-.266,u+.489,v-.003];
  for(const s of pair) {
    const y=s<0?.368:.474;
    a.box(0,y,s*2.23,.515,.176,.035,black);
    a.surface(1,1,(p,t)=>[(p-.5)*.475*s,y-.067+t*.134,s*2.251],0xffffff,tag);
    const cy=s>0?.652:.623;
    a.surface(8,1,(u,v)=>[Math.sin(tau*u)*v*.062,cy+Math.cos(tau*u)*v*.035,2.234*s],chrome,metalUV);
    a.surface(8,1,(u,v)=>[Math.sin(tau*u)*v*.044,cy+Math.cos(tau*u)*v*.021,2.239*s],0x34566a,paintUV);
    a.surface(1,1,(u,v)=>[(u-.5)*1.35,.17+v*.058,2.229*s],black,offUV);
  }
  // A thin front LED signature and an integrated rear light bar.
  a.surface(1,1,(u,v)=>[(u-.5)*1.414,.346+v*.09,-2.228],black,offUV);
  a.surface(1,1,(u,v)=>[(u-.5)*1.286,.752+v*.086,2.226],0x5a121a,offUV);
  a.surface(1,1,(u,v)=>[(u-.5)*1.294,.783+v*.027,2.232],0xff3836,redUV);
  if(detail){
    for(let j=0;j<3;j++)a.surface(1,1,(u,v)=>[(u-.5)*(1.08-.04*j),.25+j*.031+v*.018,-2.226],0x333c42,offUV);
    a.surface(1,1,(u,v)=>[(u-.5)*1.27,.238+v*.026,2.226],0x49535e,metalUV);
    for(const s of pair) {
      a.box(s*.56,.297,2.227,.183,.036,.025,0xa52421,redUV);
      a.box(s*.54,.437,-2.223,.185,.037,.021,0xfef4c9,ledUV);
    }
  }
  for(const s of pair) {
    const front=[[.397,.56,-2.235],[.612,.576,-2.233],[.742,.58,-2.224],[.754,.587,-2.178],[.801,.632,-2.075],[.881,.67,-1.942]];
    const rear=[[.404,.715,2.239],[.6,.714,2.239],[.742,.697,2.224],[.753,.701,2.172],[.796,.717,2.074],[.899,.743,1.895]];
    function strip(path,lower,upper,depth,c,uv){
      const pts=path.map(([x,y,z])=>[s*x,y+lower,z+depth]);
      a.tape(pts,[0,upper-lower,0],c,uv);
    }
    strip(front,-.005,.092,0,black,offUV);
    strip(front,.049,.079,-.006,0xeaffff,ledUV);
    strip(front.slice(0,3),.007,.035,-.006,0xc3d0d2,metalUV);
    strip(rear,.002,.122,0,0x7b1021,offUV);
    strip(rear,.017,.059,.005,0xe8221e,redUV);
    strip(rear,.073,.105,.006,0xf32e31,redUV);
  }
}
function patrol(a){
  const blue=0x194279;
  a.box(0,1.519,.08,1.114,.09,.226,black);
  for(const s of pair){
    a.box(s*.31,1.602,.08,.545,.121,.216,s>0?0xf12927:0x196bd7,[s>0?.325:.375,.96]);
    a.surface(12,1,(u,v)=>{
      const z=u*2.75-1.35;
      return [s*(widthAt(z)+.007),shoulderAt(z)-.18+.083*v,z];
    },blue);
    a.surface(5,1,(u,v)=>{
      const z=.04-.78*s*(u-.5);
      return [s*(widthAt(z)+.014),.362+v*.348,z];
    },0xffffff,[.399,.891,.496,.999]);
    a.surface(1,1,(u,v)=>[s*(.866+.004*v),.268+v*.118,1.012-u*2],blue);
  }
  a.box(0,1.592,.08,.082,.103,.209,chrome,metalUV);
}
function model(i){
  const a=new Body(),detail=i===0,taxi=i===3;
  metalwork(a,colors[i],detail,taxi);
  roof(a,colors[i],detail,taxi,i===4||i===6);
  frontAndBack(a,i,detail);
  if(i===6)patrol(a);
  const tyres=[];
  for(const z of [zFront,zRear])for(const s of pair){
    const x=s*.803;
    if(detail){
      const w=new Body();wheel(w,s,true);
      tyres.push({g:w.geometry(),x,z});
    }else wheel(a,s,false,x,yAxle,z);
  }
  return {main:a.geometry(),tyres};
}
function part(geometry,castShadow=false){
  const mesh=new T.Mesh(geometry,carSurface());
  mesh.castShadow=castShadow;mesh.receiveShadow=true;
  return mesh;
}
export function makeCar(index=0){
  const i=Math.abs(index|0)%colors.length;
  const {main,tyres}=cache[i]??=model(i);
  const car=new T.Group();
  car.name=i===6?'巡逻车':i===3?'出租车':'轿车';
  car.add(part(main,i===0));
  for(const {g,x,z} of tyres){
    const w=part(g);
    w.position.set(x,yAxle,z);
    w.rotation.order='YXZ';
    car.add(w);
  }
  car.userData.wheels=tyres.length;
  return car;
}
export function spinCar(car,distance,steer=0) {
  for(let i=0;i<car.userData.wheels;i++){
    const tire=car.children[1+i];
    tire.rotation.x=(tire.rotation.x-distance/yAxle)%tau;
    if(i<2)tire.rotation.y=steer;
  }
}
