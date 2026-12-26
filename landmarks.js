// Five original, compressed architectural studies for the streets of Jincheng.
// Local +Z is the public forecourt. The layout drives both geometry and physics.
import * as T from 'three';
import { Kit, TAU, rand, texture, decalTex } from './kit.js';
import { reflectionMap } from './buildings.js';

export const landmarks = [
  ['huanqiu','天府环球中心','逛市集 · 海浪穹顶',0,-660,'waves',62,'GLOBAL CENTRE'],
  ['jiaozi','交子双塔','观赏灯光秀 · 夜景摄影',0,1012,'building',188,'JIAOZI TOWERS'],
  ['arena','锦江体育公园','穿过看台 · 点球挑战',1144,396,'gym',44,'JINJIANG SPORTS PARK'],
  ['shufang','蜀锦文创坊','逛古街 · 体验织锦',-1144,-396,'landmark',58,'SHU BROCADE QUARTER'],
  ['east','锦城东站','出行问询 · 车站体验',1584,-1100,'bus',39,'JINCHENG EAST'],
].map(([id,name,desc,x,z,icon,h,english]) => ({id,name,desc,x,z,icon,h,english,doors:[{x:0,z:31}]}));
const get = id => landmarks.find(p=>p.id===id);
const {sin,cos,abs,PI,sqrt,pow} = Math;
const sides = [-1,1];
const white = 0xf8f9f7, snow = 0xe4e9e8, metal = 0x6f8389, deep = 0x20333a, bronze = 0x9c713e, gold = 0xf6bc68;
const towerCorners = [[-14,17],[14,17],[18,13],[18,-13],[14,-17],[-14,-17],[-18,-13],[-18,13]];
const wingZ = x => 11.6-abs(x)*.076;
const arenaZ = -3;
const arenaDepth = x => sqrt(Math.max(0,1-x*x));
const main = {
  huanqiu: [[0,16,19.2,4],[53,10.1,12,3],[-53,10.1,12,3]],
  jiaozi: [[36,13.8,14.4,3],[-36,13.8,14.4,3]],
  east: [[-30,11.3,24,5],[30,11.3,24,5],[0,11.3,14.4,3]],
};
function plan(id) {
  const blocks=[],trees=[],lamps=[];
  const B = (x,z,w,d,h=2)=>blocks.push({x,z,w,d,h});
  function plant(x,z,s=1){trees.push({x,z,s});B(x,z,4.2*s,1.8*s,.74)}
  function lamp(x,z){lamps.push({x,z});B(x,z,.2,.2,5)}
  for(const s of sides) {
    for(const x of [16,35,56,71]){
      plant(s*x,id==='arena' ? x<20?32:x<50?30:23 : x===35 ? 29 : 26.7,x===35?1.18:1);
    }
    for(const x of [10,26,48,67])lamp(s*x,33.2);
    B(s*4.8,29.4,1.26,.55,2.45);
    for(let i=0;i<3;i++) B(s*(7.9+i*1.6),30.6,.23,.23,.95);
    if(id!=='huanqiu'&&id!=='east') for(const z of [-24,-9,6])plant(s*75,z,1.19);
  }
  if(id==='jiaozi') {
    for(const s of sides) {
      const x=s*36;
      B(x,-5,28,34,188);B(x,-5,36,26,188);
      for(const side of sides)for(let i=0;i<4;i++)B(x+side*(14.5+i),-5,1,33-2*i,188);
      B(s*62.5,-8,16,37,15);
      for(const z of [-27,-12,4])plant(s*11.5,z,.97);
      for(let k=0;k<3;k++)plant(s*(25+14*k),-30);
      B(s*24,17.3,9.8,3.2,.64);
    }
    for(let i=-7;i<=7;i++)B(i,.1,1,2*sqrt(7.52**2-i*i),abs(i)<5?9:.55);
  }
  if(id==='huanqiu') {
    for(let k=0;k<24;k++) {
      let x=-69+6*k,front=wingZ(x);
      B(x,(front-29)/2,6,front+29,54);
    }
    B(0,11.1,56,6,36);
    for(const s of sides)for(let i=0;i<5;i++) B(s*(11+i*4),18.2-i*.84,.69,.69,15);
  }
  if(id==='east'){
    B(0,-4.5,142,28,27);
    B(0,-27,146,6.1,5.4);
    for(const x of [-61,-44,-18,18,44,61]) B(x,17,2.8,3.4,23);
    for(const s of sides)B(s*53,12.5,12,6.2,5.5);
  }
  if(id==='arena'){
    // Each side of the seating bowl is approximated by short strips.
    // The broad breach in the south stand lets players enter the pitch.
    for(let sign of sides)for(let i=0;i<32;i++){
      let x=(i+.5)*2;
      let outside=25*arenaDepth(x/64), inside=15.3*arenaDepth(x/44.2);
      if(x>=44.2)B(sign*x,arenaZ,2,outside*2,32);
      else for(let depth of sides){
        if(depth>0&&x<6)continue;
        B(sign*x,arenaZ+depth*(outside+inside)/2,2,outside-inside,32);
      }
    }
    for(let s of sides) {
      B(s*5.9,arenaZ+20.2,.45,10.1,7);
      B(s*32.8,arenaZ,1.68,7.4,2.89);
    }
  }
  if(id==='shufang'){
    B(0,-14,19,19,58);
    for(const s of sides){
      B(s*11.5,16,10,8,10);
      B(s*39.5,16,43,7.1,7);
      B(s*64,0,8,39,9);
      B(s*38,-19,42,19,11);
      B(s*6,20,.77,.77,9);
      B(s*6,12,.77,.77,9);
      for(const x of [10,20,30,40,50])B(s*x,-7.5,.47,.47,6);
      for(const x of [22,35,52])plant(s*x,4,.92);
      for(const x of [16,26,36,46,56])B(s*x,20,.47,.47,7.4);
    }
  }
  for(const [x,z,w] of main[id]||[]) B(x,z-1.5,w,3.1,4.8);
  return {blocks,trees,lamps};
}
export function landmarkBlocks(id){return plan(id).blocks}

// Indexed surfaces support physical-scale UVs on curved façades, risers and
// timber roofs. Rods and flat panels are batched per material, not per object.
const vec = new T.Vector3(), col = new T.Color();
class Faces {
  p=[]; uv=[]; c=[]; ix=[];
  quad(a,b,c,d,color=white,rect=[0,0,1,1],dark=1,light=1){
    const n=this.p.length/3;
    this.p.push(...a,...b,...c,...d);
    this.ix.push(n,n+1,n+2,n,n+2,n+3);
    const [u,v,U,V]=rect;
    this.uv.push(u,v,U,v,U,V,u,V);
    col.set(color);
    for(let j=0;j<4;j++){
      const k=j<2?dark:light;
      this.c.push(k*col.r,k*col.g,k*col.b);
    }
    return this;
  }
  front(x,y,z,w,h,color,uv,b,t){
    return this.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],color,uv,b,t);
  }
  flat(x,y,z,w,d,color,uv){
    return this.quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],color,uv);
  }
  mesh(mat,cast=true){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    g.setIndex(this.ix);
    g.computeVertexNormals();
    const m=new T.Mesh(g,mat);
    m.castShadow=cast;
    m.receiveShadow=true;
    return m;
  }
}
const standard = opts=>new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,...opts});
function wrap(t) {
  t.anisotropy=4;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}
function beam(k,color,a,b,w,d=w){
  vec.fromArray(b);vec.x-=a[0];vec.y-=a[1];vec.z-=a[2];
  const h=vec.length();
  if(h<.001)return;
  k.box(color,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,w,h,d,Math.atan2(vec.x,vec.z),0,Math.acos(vec.y/h));
}
function glaze(f,x,z,w,d,base,h,spacing=2.3,floor=3.55){
  let hw=w/2,hd=d/2;
  const ring=[[x-hw,z+hd],[x+hw,z+hd],[x+hw,z-hd],[x-hw,z-hd]];
  for(let i=0;i<4;i++){
    const [a,b]=ring[i],[c,e]=ring[(i+1)%4];
    f.quad([a,base,b],[c,base,e],[c,base+h,e],[a,base+h,b],0xffffff,[0,0,(i%2?d:w)/(spacing*8),h/(floor*8)],.55,1);
  }
}
function facade(ctx,night){
  const r=rand(738),W=64,H=64;
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    let x=i*W,y=j*H;
    const lit=r()>.66, shade=r(), dark=r();
    const g=ctx.createLinearGradient(x,y,x+8,y+H);
    if(night) {
      g.addColorStop(0,lit?(shade>.53?'#9cc6db':'#ffe6a6'):'#040a0e');
      g.addColorStop(1,lit?'#392b2a':'#010608');
    } else {
      g.addColorStop(0,shade>.4?'#92b7c7':'#7199ac');
      g.addColorStop(.78,dark>.55?'#46657a':'#345876');
      g.addColorStop(1,'#608391');
    }
    function rect(c,a,b,w,h){ctx.fillStyle=c;ctx.fillRect(x+a,y+b,w,h)}
    rect(g,0,0,W,H);
    rect(night?(lit?'#cfd6d8':'#010606'):'#1c333b77',1,4,62,2);
    rect('#152939a8',0,56,64,7);
    for(let p=0;p<3;p++) {
      let h=r()*23;
      rect('#081a2c55',3+p*20,56-h,18,h);
      rect('#9cdbff18',10+p*20,8,1,48);
    }
    if(dark>.63){
      const h=10+25*(shade);
      rect('#d6e4e43a',1,5,62,h);
      for(let n=0;n<h;n+=3)rect('#20334052',2,n+5,60,1);
    }
    rect('#0a1723de',0,0,2,64);rect('#101e31d1',0,0,64,2);
    rect(night?'#131a25':'#b2c9ce',2,0,1,64);
    rect(night?'#0c111456':'#bcdce7',0,62,64,1);
  }
}
function glassMaterial(twins,maps) {
  const map=wrap(texture(512,512,c=>facade(c,false)));
  const emissiveMap=wrap(texture(512,512,c=>facade(c,true)));
  const m=standard({map,emissiveMap,emissive:0xffffff,emissiveIntensity:0});
  const night={value:0},ticker={value:0};
  m.userData.time=ticker;
  m.userData.night=night;
  m.customProgramCacheKey=()=>twins?'twin-curtain':'landmark-glass';
  m.onBeforeCompile=shader=>{
    shader.uniforms.nightSky=night;
    shader.uniforms.landTime=ticker;
    shader.uniforms.reflectionStrip={value:reflectionMap()};
    shader.uniforms.towerClouds={value:maps.skyPic||reflectionMap()};
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D reflectionStrip,towerClouds;\nuniform float nightSky,landTime;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
      'vec3 V=normalize(vViewPosition);',
      'vec3 world=cameraPosition-inverseTransformDirection(V,viewMatrix)*length(vViewPosition);',
      'vec3 skyRay=inverseTransformDirection(reflect(-V,normal),viewMatrix);',
      'float streetX=0.5+atan(skyRay.x,skyRay.z)*0.15915;',
      'float horizon=smoothstep(2.,23.,world.y)+smoothstep(.1,.5,skyRay.y);',
      'vec3 street=texture2D(reflectionStrip,vec2(streetX,clamp(.38+skyRay.y*1.4,0.,1.))).rgb;',
      'vec3 cloud=texture2D(towerClouds,vec2(streetX,.53+max(skyRay.y,.0)*.34)).rgb;',
      'vec3 sky=mix(vec3(.21,.42,.59),cloud*vec3(.65,1.,1.44),.54);',
      'vec3 tint=mix(street,sky,clamp(horizon,.0,1.));',
      'float edge=1.-abs(dot(V,normal));',
      'outgoingLight=mix(outgoingLight,tint*(1.-.94*nightSky),(.13+.31*edge*edge+min(.16*horizon,.16))*(1.-.66*nightSky));',
      twins?[
        'if(nightSky>.01){',
        'float phase=world.y*.061+landTime*.65+sin(world.x*.075+landTime*.45)*2.3;',
        'float glint=pow(.5+.5*cos(phase*2.4),14.);',
        'float band=smoothstep(.1,1.,.5+.5*sin(phase));',
        'vec3 len=mix(vec3(.004,.079,.23),vec3(.13,.047,.35),band);',
        'vec3 led=mix(len,vec3(.08,.69,.78),glint);',
        'float stripe=smoothstep(0.,.17,abs(fract(vMapUv.y*24.)-.48));',
        'outgoingLight+=nightSky*led*stripe*smoothstep(12.,18.,world.y);',
        '}',
      ].join('\n'):'',
      '#include <opaque_fragment>',
    ].join('\n'));
  };
  return m;
}


function letterAtlas(f) {
  let row=0;
  const cache=new Map();
  const tex=texture(1024,1024,()=>{});
  const ctx=tex.image.getContext('2d');
  function sign(text,x,y,z,w,h,bg='#122d3d',fg='#fffbeb',sub='',reverse=false,type='sans-serif'){
    const key=[text,bg,fg,sub,type].join('|');
    let uv=cache.get(key);
    if(!uv){
      const px=(row%2)*512,py=Math.floor(row/2)*128;
      row++;
      if(row>16)throw new Error('Landmark sign atlas full');
      ctx.save();ctx.translate(px,py);
      if(bg){
        ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
        ctx.strokeStyle='#f2e6d565';ctx.lineWidth=1;ctx.strokeRect(8,7,496,114);
      }
      ctx.textAlign='center';ctx.textBaseline='middle';
      const font=type==='serif'?'"STKaiti","KaiTi","FangSong",serif':'"Microsoft YaHei","PingFang SC",sans-serif';
      ctx.font='bold '+(sub?72:106)+'px '+font;
      ctx.fillStyle=fg;
      ctx.fillText(text,256,sub?50:66,bg?459:505);
      if(sub){
        ctx.font='bold 24px Arial,"Microsoft YaHei",sans-serif';
        ctx.fillText(sub,256,101,463);
      }
      ctx.restore();
      uv=[(px+2)/1024,1-(py+126)/1024,(px+510)/1024,1-(py+2)/1024];
      cache.set(key,uv);
    }
    f.front(x,y,z,reverse?-w:w,h,0xffffff,uv);
  }
  return {tex,sign};
}
function pathRing(f,x,y,z,a,b,width,c,count=48) {
  for(let i=0;i<count;i++){
    let A=TAU*i/count,B=A+TAU/count;
    f.quad([x+a*sin(A),y,z+b*cos(A)],[x+a*sin(B),y,z+b*cos(B)],
      [x+(a-width)*sin(B),y,z+(b-width)*cos(B)],[x+(a-width)*sin(A),y,z+(b-width)*cos(A)],c);
  }
}
// Bake contact shadows and lamp spill into a second, site-scale UV channel.
// At night this lights the ground without adding any individual point lights.
function plaza(ctx,o,maps){
  const ground=new Faces(),heritage=ctx.id==='shufang';
  const pavement=maps.pavement||decalTex('#b9bbb3','paver');
  ground.flat(0,.015,0,160,72,heritage?0xe6e7e4:0xd6e6fb,[0,0,37,16.6]);
  const ambient=texture(512,256,(c,w,h)=>{
    c.fillStyle='white';c.fillRect(0,0,w,h);
    c.setTransform(w/160,0,0,h/72,w*.5,h*.5);
    c.fillStyle='#282828';c.shadowBlur=7;c.shadowColor='#101010bf';
    for(const b of o.blocks) c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
  });
  const pool=texture(512,256,(c,w,h)=>{
    c.fillStyle='black';c.fillRect(0,0,w,h);
    function emit(x,z,r,color){
      const X=(x+80)*w/160,Y=(z+36)*h/72,R=r*w/160;
      const g=c.createRadialGradient(X,Y,0,X,Y,R);
      g.addColorStop(0,color);g.addColorStop(1,'#00000000');
      c.fillStyle=g;c.fillRect(X-R,Y-R,2*R,2*R);
    }
    for(let p of o.lamps)emit(p.x,p.z,6.5,'#ffe4a3');
    for(let s of sides){
      emit(s*4.8,29.4,3,'#a4dee8');
      if(heritage){
        for(let i=1;i<=6;i++)emit(s*(4+i*8),20.1,7,'#fe9c3d');
        emit(s*3,18,7,'#ffb452');emit(s*4,-4,8,'#ffa843');
      }
      if(ctx.id==='arena')emit(s*4,20,9,'#73bee6');
      if(ctx.id==='jiaozi')emit(s*4,4,9,'#ffba63');
      if(ctx.id==='east')for(const x of [18,44,61])emit(s*x,18,8,'#98d4e1');
    }
    for(const [x,z,w] of main[ctx.id]||[])emit(x,z,w*.56,'#ffdca0');
  });
  ambient.channel=pool.channel=1;
  ambient.anisotropy=pool.anisotropy=1;
  const mat=standard({map:pavement,aoMap:ambient,aoMapIntensity:1.5,emissive:0xffffff,emissiveIntensity:0,emissiveMap:pool});
  if(!heritage)mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',[
      '#include <map_fragment>',
      'float mineral=dot(diffuseColor.rgb,vec3(.32,.46,.22));',
      'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(mineral)*vec3(.98,1.,1.04),.78);',
    ].join('\n'));
  };
  const m=ctx.extra(ground,mat,false);
  m.geometry.setAttribute('uv1',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
  ctx.animate.push((t,n)=>mat.emissiveIntensity=n*.31);
}
function guideboards(ctx){
  const print=texture(256,256,(c,w,h)=>{
    const r=rand(982);
    c.fillStyle='#f6f1de';c.fillRect(0,0,w,h);
    for(let i=0;i<7;i++)for(let j=0;j<7;j++){
      const x=8+34.5*i,y=8+34.5*j;
      c.fillStyle=['#abbcbc','#c5c4b7','#afc799','#c3c9c6'][Math.floor(r()*4)];
      c.fillRect(x,y,30,29);
      c.fillStyle='#67798073';c.fillRect(x+3,y+5,6+r()*15,6+r()*15);
    }
    c.strokeStyle='#73b5bd';c.lineWidth=10;
    c.beginPath();c.moveTo(0,182);c.bezierCurveTo(67,147,121,232,256,177);c.stroke();
    c.strokeStyle='#f3b45b';c.lineWidth=3;
    c.beginPath();c.moveTo(41,21);c.lineTo(41,143);c.lineTo(128,143);c.lineTo(128,236);c.stroke();
    c.beginPath();c.fillStyle='#b14c2e';c.arc(128,143,10,0,TAU);c.fill();
    c.fillStyle='#fcf7f0';c.strokeStyle='#294650';c.lineWidth=2;
    c.fillRect(82,93,92,34);c.strokeRect(82,93,92,34);
    c.fillStyle='#163541';c.textAlign='center';c.textBaseline='middle';c.font='bold 16px "Microsoft YaHei"';c.fillText('您在此处',128,110);
  });
  const map=new Faces();
  for(let s of sides)map.front(s*4.8,1.33,29.602,.9,.92,0xffffff);
  ctx.near.push(ctx.extra(map,new T.MeshBasicMaterial({map:print}),false));
}
function forecourt(ctx,o,maps) {
  const {id,k,l,detail,solid,sign,extra}=ctx;
  const seed=rand(742), leaves=new Faces();
  plaza(ctx,o,maps);
  guideboards(ctx);
  for(const s of sides){
    for(const x of [3,3.45,12,31,52,68,78])solid.flat(s*x,.026,0,x===3.45?.12:.24,71.5,0x777e7e);
    for(const z of [6,21,33.8])solid.flat(0,.03,s*z,159,.17,0x666c70);
    // Brushed steel bollards and bronze address monuments.
    for(let i=0;i<3;i++){
      const x=s*(7.9+i*1.6);
      detail.pole(metal,x,.48,30.6,.115,.93,.115).pole(snow,x,.896,30.6,.119,.067,.119);
      detail.pole(0x263b42,x,.104,30.6,.165,.18,.165);
      l.pole(0xffd17c,x,.73,30.6,.118,.064,.118);
    }
    const px=s*4.8;
    k.box(0x424547,px,.105,29.4,1.32,.18,.6);
    k.box(0x142f38,px,1.315,29.4,1.14,2.28,.32);
    l.box(gold,px,2.466,29.4,1.16,.038,.34);
    k.box(bronze,px+.55*s,1.31,29.4,.047,2.29,.35);
    sign(get(id).name,px,2.1,29.575,1.0,.31,null,'#f9dcac',get(id).english);
    sign(s<0?'游客服务':'城市漫游',px,.52,29.578,.96,.24,null,'#fff6d9',s<0?'VISITOR CENTRE':'CITY WALK');
  }
  pathRing(solid,0,.043,30,2.15,2.15,.115,bronze);
  pathRing(solid,0,.043,30,1.87,1.87,.042,bronze);
  for(let j=0;j<12;j++) {
    let a=TAU*j/12;
    detail.box(0xb89a64,1.59*sin(a),.042,30+1.59*cos(a),.061,.012,.3,a);
  }
  for(const {x,z} of o.lamps){
    k.pole(0x27383c,x,2.69,z,.085,5.38,.085).pole(deep,x,.27,z,.155,.5,.155);
    l.pole(0xffdfa4,x,5.58,z,.18,.68,.18);
    k.pole(deep,x,5.96,z,.225,.09,.225);
    for(let t of sides)detail.box(deep,x+t*.182,5.59,z,.023,.68,.034);
    for(let i=0;i<5;i++)detail.box(gold,x,4.92-i*.066,z,.18,.02,.18);
  }
  function spray(x,y,z,angle,width,color) {
    const dir=width*Math.cos(angle)*.5,side=width*Math.sin(angle)*.5,h=width*.92;
    const dx=(seed()-.5)*1.2,dz=(seed()-.5)*1.2;
    leaves.quad([x-dir,y,z-side],[x+dir,y,z+side],[x+dir+dx,y+h,z+side+dz],[x-dir+dx,y+h,z-side+dz],color,[0,0,1,1],.63,1.13);
  }
  for(const {x,z,s} of o.trees){
    k.box(0x757675,x,.29,z,4.2*s,.56,1.8*s);
    k.box(0xd0cbc2,x,.547,z,4.32*s,.095,1.87*s);
    k.box(0x4d4238,x,.604,z,4.05*s,.03,1.67*s);
    for(let j=-2;j<=2;j++)detail.box(0x956442,x,.626,z+.075*j+.67*s,4.2*s,.054,.068);
    k.pole(0x604c3a,x,2.15*s,z,.164,4.2*s,.164);
    k.pole(0xe8e5d8,x,.92,z,.175,1.29,.175);
    for(let i=0;i<7;i++){
      const a=i*2.4,dx=s*sin(a)*(i===6?0:1.42),dz=s*cos(a)*(i===6?0:1.42),y=s*(4.7+seed()*1.7+(i===6?.93:0));
      beam(k,0x5f4b35,[x,y*.5,z],[x+dx,y,z+dz],.1);
      for(let j=0;j<15;j++){
        const b=j*2.45+a;
        spray(x+dx+.97*sin(b),y-.71+seed()*1.42,z+dz+cos(b),b,(1.18+seed()*.83)*s,[0x90a971,0xe5df8f,0xaac180,0xd7de93][(j+i)%4]);
      }
    }
    for(let i=0;i<23;i++)spray(x+(seed()-.5)*3.6*s,.61,z+seed()-.6,i*2.4,.57+seed()*.42,0xc5d98e);
  }
  let ash=maps.ash;
  if(!ash) ash=texture(128,128,c=>{
    c.fillStyle='#82a645';
    for(let i=0;i<125;i++){c.beginPath();c.ellipse(64+35*sin(i)*seed(),60+46*cos(i)*seed(),5,11,i,0,TAU);c.fill()}
  });
  ctx.near.push(extra(leaves,standard({map:ash,alphaTest:.4,emissive:0x151a05})));
}
function vestibules(ctx) {
  const {id,k,l,detail,glass,sign}=ctx;
  for(const [x,z,w,n] of main[id]||[]) {
    k.box(0x313c3f,x,4.44,z-.68,w+.45,.49,3);
    k.box(snow,x,4.71,z-.68,w+.7,.15,3.15);
    l.box(0xffdd9f,x,4.27,z+.815,w+.34,.089,.08);
    glaze(glass,x,z-1.5,w,3,.05,4.24,w/(2*n),4.25);
    k.box(deep,x,3.82,z+.045,w,.64,.14);
    k.box(0xd6b997,x,1.39,z+.03,w,.081,.06);
    for(let i=0;i<n;i++){
      let X=x+((i+.5)/n-.5)*w;
      for(const s of sides) {
        detail.box(0xb1b6ae,X+s*.176,1.34,z+.118,.045,.67,.1);
        detail.box(deep,X+s*w/(2*n),1.8,z+.045,.1,3.49,.145);
        l.box(i%2?0x6ae6bc:0xffce86,X+s*.09,3.32,z+.048,.138,.068,.06);
      }
      detail.box(metal,X,1.78,z+.056,.038,3.54,.067);
      sign(i===0&&id==='east'?'出 站':'入 口',X,3.82,z+.121,1.42,.425,null,'#ffedbb',i===0&&id==='east'?'EXIT':'ENTRANCE');
    }
  }
}
function silverStrip(k,color,u,v,rise,thick=.1){
  const a=[u[0],u[1]+rise,u[2]],b=[v[0],v[1]+rise,v[2]];
  beam(k,color,a,b,thick);
}


function twins(ctx){
  const {k,l,detail,glass,solid,sign}=ctx;
  for(const s of sides){
    const x=36*s;
    let perimeter=0;
    for(let i=0;i<8;i++){
      const [a,b]=towerCorners[i],[c,d]=towerCorners[(i+1)%8];
      const len=Math.hypot(c-a,d-b),N=Math.round(len/2.0);
      const p=(u,y,out=0)=>[x+a+(c-a)*u+(b-d)*out/len,y,-5+b+(d-b)*u+(c-a)*out/len];
      const uv=[perimeter/16,0,(perimeter+len)/16,180/32];
      glass.quad(p(0,0),p(1,0),p(1,180),p(0,180),0xe3efff,uv,.76,1.1);
      glass.quad(p(0,180),p(1,180),p(1,188),p(0,188),0x789db7,[0,0,N/8,.36]);
      perimeter+=len;
      const edge=p(0,94,.12);
      k.box(snow,...edge,.45,188,.45);
      l.box(0xb9f2ff,edge[0],94,edge[2]+.23,.112,188,.078);
      for(let j=1;j<N;j++)beam(k,j%3?0x99b4c0:0xdde8e8,p(j/N,6,.095),p(j/N,188,.095),j%3?.067:.124);
      for(let y of [6,7.2,47,48.4,92,93.4,136,137.4,179,180,187.6]){
        beam(k,y===187.6?white:0x467089,p(0,y,.13),p(1,y,.13),.37,.46);
        if(y>178||y%1)beam(l,0x199aca,p(0,y+.18,.349),p(1,y+.18,.349),.12);
      }
      // Folded ice-crystal motif. The diagonal network is full geometry.
      let cols=i%2?1:4;
      for(let j=0;j<cols;j++)for(let n=0;n<11;n++){
        const y=8+n*15.5, u=j/cols,v=(j+1)/cols;
        const f=z=>p(z,y+7.75,.325);
        beam(detail,0x9ebdca,p((u+v)*.5,y,.29),f(u),.116);
        beam(detail,0xd8e7e9,f(u),p((u+v)*.5,y+15.5,.29),.108);
        beam(detail,0xbacdd7,p((u+v)*.5,y,.29),f(v),.108);
        beam(detail,0x88a5b3,f(v),p((u+v)*.5,y+15.5,.29),.114);
      }
      solid.quad(p(0,188),p(1,188),[x,188,-5],[x,188,-5],0x8299a3);
    }
    k.box(metal,x,188.41,-5,19,.84,18);
    for(const f of sides){
      k.box(0x617181,x+f*5,189.3,-5,7,1.2,15);
      l.pole(0xff4f3a,x+f*17.4,188.44,6,.2,.58,.2);
    }
    k.box(0x394e5d,x,5.53,14.4,19,1.37,1.34);
    sign(s===1?'东 塔':'西 塔',x,5.51,15.1,4.55,1.14,null,'#efe8d0',s===1?'EAST TOWER':'WEST TOWER');
    const z=-8;
    glaze(glass,62.5*s,z,16,37,.1,14,1.86,3.46);
    k.box(white,s*62.5,14.27,z,17,.62,38);
    for(let h of [4.2,7.6,11,14.7]){
      k.box(metal,s*62.5,h,z,16.9,.22,37.85);
      l.box(0xffdb90,s*62.5,h,10.99,16.9,.082,.13);
    }
    sign(s===1?'江畔书屋':'锦城咖啡',s*62.5,3.64,10.71,6.2,1.46,'#163832','#f8e5b6',s===1?'RIVERSIDE BOOKS':'CITY COFFEE');
    k.box(0x5f6e74,s*24,.36,17.3,9.8,.68,3.2).box(snow,s*24,.745,17.3,10,.13,3.32);
    for(let j=0;j<3;j++)detail.box(0xab6b3c,s*24,.826,18.3+.183*j,9.3,.065,.156);
  }
  // Sweeping skybridge, clear passage underneath.
  const pt=(x,y,z)=>[x,26+x*x*.0056+y,z-5];
  for(let i=-20;i<20;i+=2) {
    for(const s of sides){
      const z=s*4;
      glass.quad(pt(i,0,z),pt(i+2,0,z),pt(i+2,5,z),pt(i,5,z),white,[i/16,0,(i+2)/16,.17]);
      for(let h of [0,5]){
        beam(k,snow,pt(i,h,z),pt(i+2,h,z),.33);
        beam(l,0xf9b765,pt(i,h-.13,z+s*.18),pt(i+2,h-.13,z+s*.18),.122);
      }
      beam(k,0xc2d3d8,pt(i,0,z),pt(i+2,5,z),.128);
      beam(k,0x66869c,pt(i+2,0,z),pt(i,5,z),.114);
    }
    for(let h of [0,5])solid.quad(pt(i,h,4),pt(i+2,h,4),pt(i+2,h,-4),pt(i,h,-4),h?0xb0c6ce:0x37586b);
  }
  // Polished interlocking arcs at pedestrian scale.
  k.pole(0x4c646d,0,.23,.1,7.49,.44,7.49);
  k.pole(0x286575,0,.453,.1,7.36,.037,7.36);
  pathRing(ctx.glow,0,.482,.1,7.28,7.28,.14,0x87ebfc);
  for(const s of sides)for(let i=0;i<68;i++){
    const a=i*TAU/68,b=a+TAU/68;
    const p=(t,o)=>[s*4.13*cos(t)+s*.8,5.45+5*sin(t)+o*.36,2.44*cos(t)+s*.41*o];
    const color=s<0?0xa7763c:0xecd492;
    solid.quad(p(a,-1),p(b,-1),p(b,1),p(a,1),color,undefined,.3,1.35);
    beam(k,s<0?0xdda244:0xeda95f,p(a,1),p(b,1),.215);
    beam(l,0xf3c078,p(a,-1),p(b,-1),.086);
  }
  sign('交 子 双 塔',0,23.5,-.6,15,3.2,'#12344a','#edfbff','JIAOZI TOWERS');
  sign('交 子 双 塔',0,23.5,-9.4,15,3.2,'#12344a','#edfbff','JIAOZI TOWERS',true);
  for(const s of sides)for(const z of [-1,-9])k.box(metal,s*6.55,25.61,z,.14,1.43,.15);
}

function wave(ctx){
  const {k,l,detail,glass,solid,sign}=ctx;
  const top=(x,z)=>47+10.5*cos(x*.066)+6.4*pow(abs(x)/77,6)+3.2*cos((z+6)*.115);
  const roof=(x,z,off=0)=>[x,top(x,z)+off,z];
  // Folded standing-seam canopy and a projecting barrel-vaulted atrium.
  for(let i=0;i<52;i++){
    let a=(i-26)*77/26,b=(i-25)*77/26;
    const af=x=>21-4.4*abs(x)/77;
    for(let j=0;j<8;j++){
      let za=-33+(af(a)+33)*j/8,zb=-33+(af(a)+33)*(j+1)/8;
      let zc=-33+(af(b)+33)*j/8,zd=-33+(af(b)+33)*(j+1)/8;
      let p=roof(a,za),q=roof(b,zc),r=roof(b,zd),s=roof(a,zb);
      solid.quad(s,r,q,p,j===2||j===5?0x638395:i%2?0xb9c7cd:0xcfdce0);
      beam(detail,0xd8e1e2,p,s,.1);
    }
    for(const side of sides){
      let z=side>0?af:()=>-33;
      for(let m of [0,-1.4,-2.6]){
        let p=roof(a,z(a)+side*m*.62,m),q=roof(b,z(b)+side*m*.62,m);
        beam(k,0xecf1f1,p,q,m===0?1.11:.61,m===0?1.4:.69);
        silverStrip(l,0xffd9a1,p,q,-.35,.163);
      }
      solid.quad(roof(a,z(a),-3),roof(b,z(b),-3),roof(b,z(b)),roof(a,z(a)),0x586974);
    }
  }
  for(let i=0;i<48;i++){
    const a=(i-24)*3,b=a+3;
    for(let side of sides){
      const pt=(x,y)=>[x,y,side>0?wingZ(x):-29];
      const C=x=>pt(x,top(x,side>0?wingZ(x):-29)+.4);
      const high=top((a+b)/2,side>0?wingZ(a):-29);
      glass.quad(pt(a,.02),pt(b,.02),C(b),C(a),white,[a/12,0,b/12,high/31],.71,1.12);
      beam(k,i%4?0x8aa2ad:0xe6e7e2,pt(a,0),C(a),i%4?.11:.45);
      if(i%4===0)beam(l,0x8cd7ff,pt(a+.25,4.4),C(a+.25),.112);
      for(let y=5;y<high-1;y+=7.7)beam(detail,metal,pt(a,y),pt(b,y),.18);
    }
  }
  for(let s of sides){
    const x=72*s;
    for(let j=0;j<7;j++){
      const a=-29+j*(wingZ(72)+29)/7,b=-29+(j+1)*(wingZ(72)+29)/7;
      glass.quad([x,.02,a],[x,.02,b],roof(x,b),roof(x,a),white,[j*.25,0,(j+1)*.25,1.75]);
      beam(k,snow,[x,0,a],roof(x,a),.35);
    }
    for(let j=0;j<5;j++){
      let x=s*(11+j*4),z=18.2-j*.84;
      k.pole(0xd4cfc2,x,6.6,z,.32,13.2,.32);
      k.pole(0x596368,x,.56,z,.45,1.1,.45);
      k.pole(gold,x,1.14,z,.42,.1,.42);
      l.pole(0xffba63,x,9.67,z,.33,1.04,.33);
    }
  }
  const vault=(a,r=1,z=14)=>[Math.sin(a)*28*r,5+34*cos(a)*r,z];
  for(let i=0;i<32;i++){
    let a=-PI/2+i*PI/32,b=a+PI/32;
    const P=vault(a),Q=vault(b);
    glass.quad([P[0],.03,14],[Q[0],.03,14],Q,P,0x6fadb6,[i*.099,0,(i+1)*.099,1.092],.56,.92);
    beam(detail,0x99b2b8,[P[0],4.4,14.16],P,.092);
    for(let j=0;j<4;j++){
      const u=vault(a,1+j*.06,17-j*.7),v=vault(b,1+j*.06,17-j*.7);
      beam(k,j?0xdce7e7:0xecdea0,u,v,.48,.56);
      silverStrip(l,0xffc262,u,v,.21,.084);
      solid.quad(u,v,vault(b,1+j*.06,11),vault(a,1+j*.06,11),j%2?0xa7bfc9:0x59696f);
    }
  }
  k.box(0x466471,0,12.1,16.6,54,.49,7.7);
  k.box(white,0,11.91,20.5,54.4,.55,.7);
  k.box(0x244652,0,5.62,16.48,16.82,1.92,.44);
  sign('天 府 环 球 中 心',0,5.65,16.73,10.1,1.73,null,'#fae7b4','SOUTH ENTRANCE    /    南门');
  for(const s of sides)l.box(0x8bdcd5,s*6.8,5.58,16.72,2.06,.044,.04);
  sign('天 府 环 球 中 心',0,18.4,17.7,30.4,6.3,null,'#f4deaf','GLOBAL CENTRE');
  for(let s of sides)sign(s<0?'天府市集':'云端展厅',s*53,5.81,10.1,10,2.39,'#234f58','#fff6db',s<0?'LOCAL MARKET':'GALLERY');
}


function arena(ctx){
  const {k,l,detail,glass,solid,glow,sign,extra}=ctx;
  const seats=new Faces();
  const r=rand(34),n=96;
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n,mid=(a+b)/2;
    const v=(t,rx,rz,h)=>[rx*sin(t),h,arenaZ+rz*cos(t)];
    const A=(...p)=>v(a,...p),B=(...p)=>v(b,...p);
    const ribbon=(f,low,high,c,uv,bm=1,tm=1)=>f.quad(A(...low),B(...low),B(...high),A(...high),c,uv,bm,tm);
    const gate=cos(mid)>.95&&abs(sin(mid))<.124;
    if(!gate){
      ribbon(glass,[64,25,.05],[64,25,7.2],0x8caeba,[i/5,0,(i+1)/5,.19]);
      if(i%2===0) {
        k.pole(snow,...A(64.3,25.25,3.54),.24,7.08,.24);
        beam(k,snow,A(64.3,25.25,3.4),B(64.3,25.25,7.7),.23);
      }
      for(let j=0;j<21;j++){
        const u=j/21,w=(j+1)/21;
        const R=44.2+17.35*u,D=15.3+7.34*u,H=u*18.3;
        const C=[0x438bc9,0x1b5483,0x2884a8,0xe6b975][Math.floor(r()*4)];
        const P=[R,D,H],Q=[R,D,H+.875],S=[44.2+17.35*w,15.3+7.34*w,H+.875];
        const quantity=Math.round(Math.hypot(R*(sin(b)-sin(a)),D*(cos(b)-cos(a)))/.52);
        if(i%6){
          ribbon(seats,P,Q,C,[0,0,quantity,1],.76,1.12);
          ribbon(seats,Q,S,C,[0,.11,quantity,.38]);
        }else{
          ribbon(solid,P,Q,0xb6c0c5,undefined,.54,1);
          ribbon(solid,Q,S,0x939ca3);
          ribbon(solid,[R,D,H+.39],[R,D,H+.49],0xffdf6f);
        }
      }
    }
    // Aluminium louvers, diamond webbing and a laminated ring canopy.
    ribbon(solid,[64,25,7],[68,27.2,9],0x8ca2af);
    ribbon(glass,[68,27.2,9],[74,30.2,25],0xa8c3d4,[i/5,0,(i+1)/5,.51],.45,.94);
    for(let j=0;j<12;j++){
      const y=j/11;
      const q=[68.25+6*y,27.55+3*y,9+y*16];
      ribbon(solid,q,[q[0]+.35,q[1]+.23,q[2]+.77],j%2?snow:0xd2dde1,undefined,.48,1.11);
      if(j===1||j===9)ribbon(glow,[q[0]+.22,q[1]+.2,q[2]-.28],[q[0]+.22,q[1]+.2,q[2]-.08],j===1?0x2ccef4:0xffa956);
    }
    if(i%2===0){
      const L=v(a-TAU/n,68.62,27.69,8.73);
      beam(k,0xc7d4d5,L,A(74.8,30.9,25.3),.17);
      beam(k,0x607686,B(68.62,27.69,8.73),A(74.8,30.9,25.3),.16);
    }
    ribbon(solid,[74.2,30.4,25],[76,31.4,26.9],0x7b919b);
    ribbon(glow,[76,31.4,26.9],[76,31.4,27.19],0x83ebff);
    ribbon(solid,[76,31.4,27.19],[74.6,30.35,29],snow);
    const top=[64,25.66,31.5],inner=[46.5,16.5,30.7];
    ribbon(solid,[74.6,30.35,29],top,i%12<3?0xee9e37:0xc7d5d6,undefined,.8,1.15);
    ribbon(solid,top,inner,i%12<5?0xe3bc67:0xa7b7bd,undefined,1.1,.91);
    ribbon(glow,inner,[46.2,16.35,30.15],0xffe6b2);
    ribbon(solid,[46.2,16.35,30.15],[61.5,22.65,27],0x6a838d);
    ribbon(glass,[61.5,22.65,18.3],[61.5,22.65,27],white,[i/9,0,(i+1)/9,.31]);
    beam(k,0xe2e3df,A(73.2,30,29.52),A(...inner),.123);
    if(i%3===0)beam(l,0xfefbe1,A(46.5,16.45,29.7),B(46.5,16.45,29.7),.41);
  }
  const seatTex=wrap(texture(64,128,c=>{
    c.fillStyle='#374756';c.fillRect(0,0,64,128);
    const g=c.createLinearGradient(0,0,0,128);
    g.addColorStop(0,'#fbfbff');g.addColorStop(.48,'#abb4c0');g.addColorStop(.51,'#555f70');
    g.addColorStop(.6,'#f1f1fc');g.addColorStop(.76,'#fbfbff');g.addColorStop(.84,'#616360');g.addColorStop(1,'#272832');
    c.fillStyle=g;c.beginPath();c.roundRect(3,4,58,115,9);c.fill();
    c.fillStyle='#ecf9fd';c.fillRect(24,15,16,4);
    c.fillStyle='#a4a9b0';c.fillRect(9,16,2,40);c.fillRect(53,16,2,40);
  }));
  extra(seats,standard({map:seatTex}),false);
  for(const s of sides) {
    k.box(0x526770,s*5.9,3.64,17.2,.46,7.28,10.25);
    k.box(0x617786,s*7.12,3.64,21.95,2.15,7.28,.35);
    l.box(0xffffd2,s*5.62,4.36,17.2,.07,.18,10.1);
    k.box(0x274252,s*5.85,5.4,22.54,1.6,1.7,.32);
    sign('A',s*5.85,5.4,22.73,3.52,1.11,null,'#ffffff');
    const X=s*32;
    k.box(snow,X,2.85,arenaZ,.14,.14,7.4);
    for(let j of [-3.62,3.62]){
      k.box(white,X,1.45,arenaZ+j,.12,2.9,.15);
      beam(k,snow,[X,2.85,arenaZ+j],[X+s*1.52,.09,arenaZ+j],.06);
    }
    for(let j=-17;j<=17;j++)beam(detail,snow,[X,2.85,arenaZ+j*.2],[X+s*1.52,.09,arenaZ+j*.2],.021);
    for(let j=1;j<16;j++)detail.box(snow,X+s*1.52*j/16,2.85-2.76*j/16,arenaZ,.021,.021,7.26);
    // Steel floodlight masts stay inside the seating envelope.
    for(const dir of sides){
      const x=s*46,z=arenaZ+dir*14.5;
      k.pole(0x71858c,x,30,z,.31,21,.31);
      k.box(0x3d535d,x,42,z,5,2.65,.53);
      for(let a=-2;a<=2;a++)for(let b=-1;b<=1;b++)l.box(0xeef4ff,x+a*.94,42+b*.81,z,.76,.68,.61);
    }
  }
  k.box(0x142f42,0,6.85,22.32,14,2.25,1.1);
  k.box(0x5b6879,0,7.2,16.65,12.1,.66,11.9);
  sign('锦 江 体 育 公 园',0,6.82,22.92,11,1.94,null,'#fffde4','JINJIANG SPORTS PARK');
  k.box(0x192e3d,0,22.55,-24,20.1,6.89,.72);
  sign('锦城  2 : 1  江畔',0,22.66,-23.58,19.2,5.9,'#142237','#ffd589','LIVE      86:34       JINCHENG');
  const pitch=new Faces();
  const pitchTex=texture(1024,384,(g,w,h)=>{
    const r=rand(22);
    for(let i=0;i<16;i++){
      g.fillStyle=i%2?'#518d41':'#629a49';g.fillRect(i*64,0,64,h);
    }
    for(let i=0;i<15000;i++){g.fillStyle=i%2?'#273a242a':'#e5ed9d21';g.fillRect(r()*w,r()*h,2,2)}
    g.strokeStyle='#fffbe1';g.lineWidth=2.35;g.strokeRect(16,10,992,364);
    g.beginPath();g.moveTo(512,10);g.lineTo(512,374);g.stroke();
    g.beginPath();g.arc(512,192,56,0,TAU);g.stroke();
    for(let i of [0,1]){
      g.strokeRect(i?852:16,75,156,234);g.strokeRect(i?954:16,121,54,142);
    }
  });
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n;
    solid.quad([44.5*sin(a),.065,arenaZ+15.5*cos(a)],[44.5*sin(b),.065,arenaZ+15.5*cos(b)],[0,.065,arenaZ],[0,.065,arenaZ],0xb25845);
  }
  pathRing(solid,0,.071,arenaZ,43.8,15.1,.082,0xffe2c1);
  pathRing(solid,0,.071,arenaZ,42.6,14.6,.087,0xffe2c1);
  pitch.flat(0,.08,arenaZ,66,20,white);
  extra(pitch,standard({map:pitchTex}),false);
}

function station(ctx){
  const {k,l,detail,solid,glass,sign}=ctx;
  glaze(glass,0,-4.5,142,28,.05,26,2.02,4.5);
  const copper=0x387e7b, patina=0x1a565a;
  // Deep eaves carried by bronze branching piers.
  for(const x of [-61,-44,-18,18,44,61]){
    k.box(0x566872,x,.68,17,3.02,1.32,3.68);
    k.box(patina,x,6.6,17,2.8,11.5,3.33);
    for(const s of sides){
      k.box(copper,x+s*.93,6.1,18.68,.37,10.9,.28);
      for(let level=0;level<2;level++){
        const P=t=>[x+s*(.48+pow(t,1.7)*(level?8.2:5.2)),8+t*17,level?18.1:16.1];
        for(let j=0;j<7;j++){
          let a=P(j/7),b=P((j+1)/7);
          beam(k,level?copper:patina,a,b,1.71,1.56);
          beam(detail,0xa7c6ac,[a[0],a[1],a[2]+.82],[b[0],b[1],b[2]+.82],.105);
        }
      }
      for(let j=0;j<5;j++)k.box(0xb5a472,x+s*.96,3+j*.21,18.91,.44,.049,.063);
      beam(k,copper,[x,8,17],[x,25,s*6+17],1.57);
    }
    l.box(gold,x,5.6,18.73,.141,8.8,.055);
  }
  for(let i=-14;i<=14;i++){
    k.box(0x87989a,i*5,12.5,9.71,.23,25,.32);
    k.box(0x9ba5a8,i*5,25.06,.15,.28,1.06,45);
  }
  for(let y of [5.4,10.1,14.7,19.3,24.1])k.box(0xb4c2c0,0,y,9.77,142,.22,.39);
  for(let i=0;i<36;i++){
    const x=(i-18)*4.39,a=x+4.39;
    const crown=u=>25.5+2.45*pow(abs(u)/79,3)+.78*cos(u*.116);
    const p=(u,z,h=0)=>[u,crown(u)+h,z];
    solid.quad(p(x,23),p(a,23),p(a,-23),p(x,-23),0x777f80);
    solid.quad(p(x,23,1.7),p(a,23,1.7),p(a,-23,1.7),p(x,-23,1.7),i%4===0?0x99afb5:0xd6d9d8);
    for(let s of sides){
      const z=23*s;
      solid.quad(p(x,z),p(a,z),p(a,z,1.7),p(x,z,1.7),0xd2d9de,undefined,.63,1.07);
      beam(k,white,p(x,z,1.8),p(a,z,1.8),.31);
      beam(l,0xffe5aa,p(x,z+.13*s,.19),p(a,z+.13*s,.19),.125);
    }
    beam(detail,0xe3e6e4,p(x,23,1.83),p(x,-23,1.83),.128);
    beam(l,0xf6eacc,p(x,21,-.1),p(x,10,-.1),.093);
  }
  for(let s of sides){
    const z=s*18;
    for(let x=-19;x<=19;x+=2.4)k.box(metal,x,30.8,z,.13,6.9,.24);
    for(let h of [29.9,33.1])k.box(0x506674,0,h,z,37,.19,.19);
    sign('锦 城 东 站',0,32.28,z+.22*s,38,8.5,null,'#e52d23','',s<0);
    const X=30*s;
    k.box(0x233d50,X,6.07,11.7,24,2.3,.54);
    sign(s<0?'进站口 A   ↑':'进站口 B   ↑',X,6.07,12.01,13,1.98,null,'#fffbee',s<0?'DEPARTURES   A':'DEPARTURES   B');
    k.box(0x193d45,s*53,2.7,12.5,12,5.34,6.2);
    glaze(glass,s*53,12.62,11.89,6.21,.4,3.68,2.01,3.68);
    k.box(snow,s*53,5.52,12.5,12.2,.28,6.8);
    sign(s<0?'售 票 处':'行李寄存',s*53,4.66,15.79,7.1,1.38,null,'#fffde7',s<0?'TICKETS':'LUGGAGE');
  }
  k.box(0x111612,0,8.46,11.09,21.4,5.41,.72);
  sign('候车大厅  ↑    HALL',0,10.23,11.51,15.6,1.31,null,'#e4eee9');
  sign('D206    天府新城    3站台',0,8.52,11.51,18.88,1.25,null,'#ffb740');
  sign('G718    交子公园    5站台',0,6.97,11.51,18.88,1.25,null,'#66efbb');
  // Service platform with a stationary, original intercity train.
  k.box(0x666b6a,0,.17,-27,146,.29,6.1);
  for(let j=-72;j<=72;j+=1.18)detail.box(0x595248,j,.37,-27,.22,.1,2.7);
  for(let s of sides)k.box(0x757c7d,0,.45,-27+s*.93,145,.14,.1);
  k.box(0x39434a,0,.83,-27,127,.71,3.2);
  k.box(0xf2f3ed,0,2.5,-27,122,2.81,3.83);
  k.box(0x346e9a,0,1.53,-27,122,.27,3.88);
  k.box(0x192c3f,0,2.93,-27,122,1.01,3.89);
  for(let i=-30;i<=30;i++){
    if(i%8===0) k.box(0x242c34,i*2,2.51,-27,.3,2.86,3.95);
    else k.box(0x4e7182,i*2,2.9,-27,1.43,.7,3.94);
  }
  for(let s of sides)for(let i=0;i<14;i++){
    let x=s*(61+i*.816);
    const N=(X,t,angle)=>[X,1.75+(1-t*t)*.78+(1.42-.98*t*t)*cos(angle),-27+1.94*sqrt(1-t*t)*sin(angle)];
    for(let j=0;j<16;j++){
      let a=j*TAU/16,b=a+TAU/16;
      const A=t=>N(x+s*t*.816,(i+t)/14,a),B=t=>N(x+s*t*.816,(i+t)/14,b);
      solid.quad(A(0),A(1),B(1),B(0),i>=3&&i<8&&cos(a)>.42?0x2c455b:0xe7ebe4);
    }
  }
}


function brocade(ctx){
  const {k,l,detail,solid,sign,extra}=ctx;
  const roof=new Faces(),lattice=new Faces();
  const red=0x96352a,verm=0xb83b23,cedar=0x562722,stone=0xb3aea1,teal=0x175352;
  const tile=wrap(texture(512,256,c=>{
    const r=rand(318);
    for(let i=0;i<12;i++){
      const x=i*512/12;
      for(let j=0;j<6;j++){
        const y=j*256/6;
        const g=c.createLinearGradient(x,0,x+512/12,0);
        g.addColorStop(0,'#77838a');g.addColorStop(.12,'#969c9a');g.addColorStop(.28,'#39454a');
        g.addColorStop(.69,r()>.5?'#525d61':'#495863');g.addColorStop(1,'#273036');
        c.fillStyle=g;c.fillRect(x,y,44,44);
        c.fillStyle='#121a2155';c.fillRect(x,y+1,43,2);
        c.fillStyle='#e5e5cf68';c.fillRect(x,y,43,1);
      }
    }
  }));
  const fret=wrap(texture(256,256,c=>{
    c.fillStyle='#2b1f20';c.fillRect(0,0,256,256);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=64*i,y=64*j;
      c.fillStyle=(i+j)%3?'#cb9560':'#e3bd83';c.fillRect(x+5,y+5,54,54);
      c.strokeStyle='#64381e';c.lineWidth=6;c.beginPath();
      for(let t=0;t<=4;t++)c.lineTo(x+32+32*sin(t*PI/2),y+32+32*cos(t*PI/2));c.stroke();
      c.fillStyle='#71421e';c.fillRect(x+27,y+27,10,10);
    }
  }));
  function wing(x,y,z,w,d,rise,ridge=0,curl=1,n=12){
    // Hip roof swept from a curved eave to a straight ridge. The corner
    // flourish rises out of both adjoining roof panels, avoiding flat cards.
    for(let face=0;face<4;face++){
      const front=face%2===0,s=face<2?1:-1,steps=front?n:8;
      const P=(u,v)=> {
        let X=front?s*u:s,Z=front?s:-s*u;
        const weight=1-v;
        return [x+X*(w*.5*weight+ridge*v), y+rise*pow(v,1.48)+curl*pow(abs(u),4)*weight*weight, z+Z*d*.5*weight];
      };
      for(let i=0;i<steps;i++){
        const a=i*2/steps-1,b=(i+1)*2/steps-1;
        const span=(front?w:d)/3.12;
        for(let j=0;j<5;j++){
          const t=j/5,T=(j+1)/5;
          roof.quad(P(a,t),P(b,t),P(b,T),P(a,T),0xb8c6cf,[span*i/steps,t*d/4,span*(i+1)/steps,T*d/4],.83,1.05);
          if(!i) {
            beam(k,0x43505a,P(a,t),P(a,T),.28);
            silverStrip(l,0xffba60,P(a,t),P(a,T),.16,.062);
          }
        }
        const A=P(a,0),B=P(b,0);
        silverStrip(k,0x52646b,A,B,-.04,.25);
        silverStrip(l,0xffc16a,A,B,-.164,.062);
        silverStrip(detail,red,A,B,-.35,.24);
        solid.quad(A,B,[x+(B[0]-x)*.63,y-.31,z+(B[2]-z)*.63],
          [x+(A[0]-x)*.63,y-.31,z+(A[2]-z)*.63],0x753d2a);
      }
      const A=P(-1,0),B=[x+(A[0]-x)*1.045,A[1]+.52,z+(A[2]-z)*1.06];
      beam(k,0x45545b,A,B,.31);l.pole(gold,...B,.108,.25,.108);
      const ax=x+(A[0]-x)*.96,az=z+(A[2]-z)*.96;
      detail.line(bronze,ax,A[1],az,ax,A[1]-.88,az,.028);
      l.cone(gold,ax,A[1]-.77,az,.14,.3,.14);
    }
    if(ridge)k.box(0x56646b,x,y+rise,z,ridge*2+.69,.39,.41);
  }
  function lantern(x,y,z,scale=1){
    k.pole(bronze,x,y+.46*scale,z,.033,.48*scale,.033);
    l.oval(0xff4b16,x,y,z,.374*scale,.506*scale,.374*scale);
    for(let side of sides)k.pole(gold,x,y+side*.427*scale,z,.16*scale,.096*scale,.16*scale);
    l.pole(0xf1ac38,x,y-.68*scale,z,.045*scale,.43*scale,.045*scale);
  }
  function post(x,z,h,w=.22){
    k.pole(red,x,h/2,z,w,h,w).pole(stone,x,.22,z,w*1.36,.42,w*1.36);
    k.pole(0x534340,x,.45,z,w*1.19,.1,w*1.19);
    k.box(teal,x,h-.24,z,w*5,.36,w*4);
    detail.box(verm,x,h-.52,z,w*3.1,.19,w*3.1);
    k.box(gold,x,h-.41,z,w*4,.057,w*4);
  }
  function salon(x,z,w,d,h){
    k.box(0xc7b697,x,h*.5,z,w,h,d);
    k.box(cedar,x,.49,z,w+.12,.94,d+.09);
    for(let s of sides)lattice.front(x,h*.57,z+s*(d/2+.06),s*(w-.44),h*.72,white,[0,0,w/1.8,h/2.6]);
    k.box(teal,x,h-.32,z,w+.57,.69,d+.5);
    k.box(verm,x,h-.68,z,w+.45,.166,d+.55);
    k.box(gold,x,h-.54,z,w+.52,.072,d+.56);
  }
  // Courtyard and main gate.
  for(let s of sides){
    salon(s*11.5,16,10,8,7.42);
    salon(s*39.5,16,43,7.1,5.42);
    salon(s*64,0,8,39,6.4);
    salon(s*38,-19,42,19,8.57);
    wing(s*39.5,5.63,16,46,10.3,3.3,16.5,.94,20);
    wing(s*64,6.53,0,12.4,42,3.9,0,1.1,10);
    wing(s*38,8.79,-19,46.7,22.8,5,10,1.34,22);
    for(let x of [6,16]) {
      post(s*x,20,7.52,.32);
      post(s*x,12,7.52,.32);
    }
    for(let x of [10,20,30,40,50])post(s*x,-7.5,8.35);
    for(let j=1;j<=5;j++){
      let x=16+j*8;
      post(s*x,20,5.42);
      lantern(s*(x-3.72),4.12,20.56,.9);
      k.box(cedar,s*(x-3.72),3.1,19.7,3.73,1.07,.24);
      const name=(s<0?['竹编社','川茶铺','锦里花笺','绸庄','手作坊']:['墨香阁','糖画铺','古蜀绣坊','青瓷堂','织锦馆'])[j-1];
      sign(name,s*(x-3.72),3.1,19.85,3.48,.95,null,'#ffd994','',false,'serif');
    }
    for(let j=0;j<3;j++)lantern(s*(4.62+j*3.3),5.39,21.15,1.17);
  }
  wing(0,7.51,16,37,12.9,2.88,11.3,1.66,22);
  k.box(red,0,9.92,16,23,3.38,7.2);
  wing(0,11.18,16,28.7,11.1,4.15,7.99,1.33,22);
  k.box(teal,0,6.69,16,13.23,1.41,8.15);
  k.box(0x281d18,0,6.28,22.63,10.26,2.1,.37);
  sign('蜀锦文创坊',0,6.28,22.85,10.12,2.06,'#302a20','#ffd68a','',false,'serif');
  sign('锦  城',0,10.44,19.78,5.91,1.53,'#27413d','#ffe196','',false,'serif');
  // Seven-storey timber pavilion above the main court.
  for(let i=0;i<7;i++){
    const w=19-1.27*i,h=6.19,y=h*i,z=-14;
    k.box(cedar,0,y+h*.5,z,w,h,w);
    k.box(0x9f3424,0,y+.69,z,w+.28,1.38,w+.28);
    k.box(teal,0,y+h-.55,z,w+.48,1.14,w+.48);
    for(let s of sides){
      lattice.front(0,y+h*.51,z+s*(w/2+.06),s*(w-.44),h*.55,white,[0,0,w/2.1,1]);
      lattice.quad([s*(w/2+.06),y+1,z+w/2],[s*(w/2+.06),y+1,z-w/2],[s*(w/2+.06),y+5,z-w/2],[s*(w/2+.06),y+5,z+w/2],white,[0,0,w/2.1,1]);
      for(let j=-2;j<=2;j++){
        k.box(verm,w*j*.244,y+h/2,z+s*(w*.5+.14),.28,h,.29);
        k.box(verm,s*(w*.5+.14),y+h/2,z+w*j*.244,.29,h,.28);
      }
      lantern(s*(w/2-.3),y+4.46,z+w/2+.76,.99);
    }
    wing(0,y+h,z,w+5.1,w+5.1,i===6?6.43:3.28,0,1.56,10);
  }
  k.pole(bronze,0,53.46,-14,.148,8.24,.148);
  for(let i=0;i<7;i++)l.pole(gold,0,50.52+i*.72,-14,.93-.103*i,.26,.93-.103*i);
  k.cone(gold,0,56.16,-14,.456,3.54,.456);
  sign('蜀锦阁',0,3.77,-4.18,6.41,1.82,'#152d2a','#f8ca68','',false,'serif');
  extra(roof,standard({map:tile}));
  const m=standard({map:fret,emissiveMap:fret,emissive:0xffb551,emissiveIntensity:0});
  ctx.animate.push((t,n)=>m.emissiveIntensity=.99*n);
  extra(lattice,m,false);
}

export function createLandmark(id,maps={}){
  if(!get(id))throw new Error('Unknown landmark '+id);
  const group=new T.Group(),k=new Kit(),l=new Kit(),detail=new Kit();
  const solid=new Faces(),glass=new Faces(),glow=new Faces(),labels=new Faces();
  const atlas=letterAtlas(labels),animate=[];
  const extra=(f,m,cast=true)=>{const obj=f.mesh(m,cast);group.add(obj);return obj};
  const ctx={id,k,l,detail,solid,glass,glow,extra,sign:atlas.sign,animate,near:[]};
  forecourt(ctx,plan(id),maps);
  vestibules(ctx);
  ({huanqiu:wave,jiaozi:twins,arena,shufang:brocade,east:station})[id](ctx);
  const geometryMaterial=standard({side:T.FrontSide});
  const lamps=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const signage=new T.MeshBasicMaterial({vertexColors:true,map:atlas.tex,alphaTest:.38,side:T.FrontSide});
  const small=detail.mesh(false,true,geometryMaterial);
  group.add(k.mesh(true,true,geometryMaterial),small,l.mesh(false,false,lamps));
  if(solid.p.length)extra(solid,standard());
  if(glow.p.length)extra(glow,lamps,false);
  if(glass.p.length){
    const glazing=glassMaterial(id==='jiaozi',maps);
    extra(glass,glazing);
    animate.push((t,n)=>{
      glazing.emissiveIntensity=.76*n;
      glazing.userData.night.value=n;
      glazing.userData.time.value=t;
    });
  }
  extra(labels,signage,false);
  group.name=get(id).name;
  function update(t=0,night=0,low=false,distance=0){
    lamps.color.setScalar(.68+night*.71);
    signage.color.setScalar(.92+night*.21);
    small.visible=!low&&distance<258;
    for(const layer of ctx.near)layer.visible=distance<(low?135:204);
    for(const f of animate)f(t,night);
  }
  update();
  function dispose(){
    const keep=new Set(Object.values(maps));
    const materials=new Set(), textures=new Set();
    group.traverse(m=>{if(m.isMesh){m.geometry.dispose();materials.add(m.material)}});
    for(const m of materials){
      for(const tex of [m.map,m.emissiveMap,m.aoMap])if(tex&&!keep.has(tex))textures.add(tex);
      m.dispose();
    }
    for(const tex of textures)tex.dispose();
    group.clear();group.removeFromParent();
  }
  return {group,update,dispose};
}


// The front kiosks share a persistent city passport. Activities use the same
// modal API as the core job and exam flows, including explicit time changes.
const trips = {
  huanqiu:['市集领班 · 方棠','拱廊底下摆着一排摊位，烤饼的香气飘到了门口。今天缺个帮手，要试试吗？','快闪市集帮工','云朵冰粉',12,32,96,30],
  jiaozi:['摄影师 · 方言','两座塔之间有条空中连廊。入夜以后，灯带会沿着玻璃往上游，站在路口看得最清楚。','协助拍摄夜景','桂花拿铁',18,36,128,35],
  arena:['门将 · 阿豪','从南门穿过看台就能走进球场。我们在办点球挑战赛，三脚进两球就有奖金！','接受点球挑战','鲜榨橙汁',10,30,160,25],
  shufang:['织造师 · 余婆婆','穿过牌楼就是蜀锦阁。我们在试织一条新花边，织完一段就能看出规律。','织一段花边','竹叶清茶',8,24,116,40],
  east:['值班员 · 小莫','旅客们正忙着找站台。候车大厅上方有列车信息屏，记好上面的车次就能来帮忙。','车站引导兼职','车站盒饭',20,55,108,30],
};
const activity = {
  huanqiu:[
    ['两碗冰粉每碗 12 元，再加一份 6 元的糍粑。用了 5 元券，该收多少？','25 元','23 元','30 元','两碗加一份是 30 元，用券后收 25 元。'],
    ['六盒糕点要装成三份一样的礼物，每袋装几盒？','2 盒','3 盒','4 盒','每袋两盒，刚好三份。'],
  ],
  jiaozi:[
    ['要把双塔、连廊和整片灯光都拍进画面，站哪里更合适？','退到南边较远的开阔处','站在连廊正下方','贴着玻璃外墙','离得远一些，就能把两座塔和塔顶都拍进来。'],
    ['照片里的竖线全向中间倾斜。怎样减少这种效果？','退后，镜头尽量保持水平','再往上仰一点','再向塔底走几步','减小仰角，楼的竖线会更接近平行。'],
  ],
  arena:[
    ['阿豪已经朝你左边扑出去，右下角完全空了。','推右下角','射向左侧','追着门将踢','右下角的空位可以直接推射。'],
    ['这回他往球门右侧迈了一大步，重心还没回来。','瞄准左侧','再踢右下角','朝他的脚边射门','抓住他向右移动的瞬间，反方向最好打。'],
    ['阿豪判断你会再打边路，提前扑向了左边。球门正中空了！','轻推中路','跟着踢向左下角','打向左门柱外侧','中间没人，稳稳推过去就行。'],
  ],
  shufang:[
    ['样本上绣着「红、青、金、红、青、金、红」。下一针用什么颜色？','青线','金线','红线','红青金循环，红线过后接青线。'],
    ['另一段是「花、叶、叶、花、叶、叶、花、叶」，接下来织什么？','叶','花','留白','一朵花配两片叶，这里还缺第二片叶。'],
  ],
  east:[
    ['乘客要坐 D206 去天府新城。车站正面的信息屏写着几号站台？','3 站台','5 站台','8 站台','信息屏第一行是 D206，去 3 站台。'],
    ['要去交子公园的旅客拿着 G718 的车票，应该往哪里走？','5 站台','3 站台','2 站台','信息屏第二行的 G718 在 5 站台。'],
  ],
};
export function tour(s,id,api) {
  const site=get(id);
  if(!site)return;
  const [person,intro,job,food,price,energy,pay,duration]=trips[id];
  const stamps=s.landmarkStamps??={},done=s.landmarkJobs??={};
  const count=()=>landmarks.filter(p=>stamps[p.id]).length;
  const B=(label,hint,go,disabled=false)=>({label,hint,go,disabled});
  const page=(title,body,...buttons)=>{
    let clicked=false;
    api.show({title,person,body,choices:buttons.filter(Boolean).map(({go,...b})=>({...b,go(){
      if(clicked||b.disabled)return;
      clicked=true;go();
    }}))});
  };
  const finish=message=>{api.close();if(message)api.toast(message)};
  const leave=B('自由参观','',()=>finish());
  const back=B('返回服务台','',menu);
  function menu(){
    const day=s.minutes>=330&&s.minutes<1215, requiresNight=day&&id==='jiaozi';
    page(site.name,intro,
      B(stamps[id]?'查看城市集章册':'盖一枚纪念章','已收集 '+count()+' / 5',stamp),
      requiresNight&&B('等到灯光秀开始','时间推进至 20:15',()=>{api.advance(1215-s.minutes);finish('双塔亮灯了，抬头看看夜空吧')}),
      B(job,done[id]===s.day?'今天已完成':requiresNight?'亮灯后开放':duration+' 分钟 · 奖励 ¥'+pay,begin,done[id]===s.day||requiresNight),
      B(food+' · ¥'+price,'精力 +'+energy,()=>{
        if(s.money<price)return page('余额不足','还差 ¥'+(price-s.money)+'，可以先试试这里的小任务。',back,leave);
        s.money-=price;
        const add=Math.min(100-s.energy,energy);s.energy+=add;api.advance(10);
        finish(food+' · 精力 +'+add);
      },s.energy===100),leave);
  }
  function stamp(){
    const fresh=!stamps[id];
    stamps[id]=s.day;
    const complete=fresh&&count()===landmarks.length;
    if(complete)s.money+=360;
    const next=landmarks.find(p=>!stamps[p.id]);
    page('城市集章册 · '+count()+'/5',(complete?'集齐五枚印章！城市漫游奖励 ¥360 已到账。\n':'')+
      landmarks.map(p=>(stamps[p.id]?'✓ ':'○ ')+p.name+(stamps[p.id]?'　 第 '+stamps[p.id]+' 天':'')).join('\n'),
      next&&B('前往'+next.name,'设置路线指引',()=>api.guide(next.id)),back,leave);
  }
  function begin(){
    if(s.energy<8)return page('歇一下再来','这项活动需要 8 点精力。先吃点东西吧。',back,leave);
    const qs=activity[id],arena=id==='arena',rounds=arena?3:1;
    let n=0,score=0,previous='';
    function question(){
      const index=arena?n:s.day%2,q=qs[index],offset=(s.day+2*n+landmarks.indexOf(site))%3;
      page(job+(arena?' · '+(n+1)+'/3':''),previous+q[0],
        ...[0,1,2].map(j=>{
          const k=(offset+j)%3;
          return B(q[k+1],'',()=>{
            const ok=k===0;
            score+=Number(ok);n++;
            previous=(ok?'进球！':'没中！')+' 已进 '+score+' 球。\n';
            if(n<rounds)return question();
            const success=score>=(arena?2:1);
            api.advance(success?duration:5);s.energy-=success?8:2;
            if(success) {
              done[id]=s.day;
              s.money+=pay;
            }
            page(success?'获得奖励 +¥'+pay:'再试一次',(arena?'三轮打进 '+score+' 球。\n':'')+q[4]+
              (success?'\n合作愉快，明天还能再来。':'\n休整了 5 分钟，消耗 2 点精力。'),
              !success&&B('重新挑战','',begin),back,leave);
          });
        }),back);
    }
    question();
  }
  menu();
}

