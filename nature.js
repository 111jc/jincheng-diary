import * as T from 'three';
import {gridIndex} from './districts.js';
import {rand,TAU,clamp} from './kit.js';
import ash from './node_modules/@dgreenheck/ez-tree/src/lib/assets/leaves/ash_color.png';
import oak from './node_modules/@dgreenheck/ez-tree/src/lib/assets/bark/oak_color_1k.jpg';
import skyPic from './assets/sky.webp';
import grass from './node_modules/@dgreenheck/ez-tree/src/app/public/grass.jpg';
import asphalt from './assets/road.webp';
import pavement from './assets/pavement.webp';
import paving from './assets/paving.webp';
import concrete from './assets/concrete.webp';
export const maps={};
export async function loadMaps(){
  const loader=new T.TextureLoader();
  await Promise.all(Object.entries({ash,oak,grass,asphalt,pavement,paving,concrete,skyPic}).map(async ([k,a])=>{
    let t=await loader.loadAsync(a);t.colorSpace=T.SRGBColorSpace;
    if(k!=='skyPic'&&k!=='ash') t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=k==='ash'?1:8;maps[k]=t
  }));
}
function treeMesh(seed,bush,far){
 const r=rand(seed),v=new T.Vector3(),u=new T.Vector3(),ax=new T.Vector3(),q=new T.Quaternion();
 const bark=[],bt=[],bi=[],leaf=[],lt=[],li=[],lc=[];
 function twig(a,b,ra,rb,n){
   let off=bark.length/3;
   ax.subVectors(b,a);const len=ax.length();ax.normalize();
   q.setFromUnitVectors(u.set(0,1,0),ax);
   for(let i=0;i<=n;i++){
     v.set(Math.cos(i*TAU/n),0,Math.sin(i*TAU/n)).applyQuaternion(q);
     u.copy(v).multiplyScalar(ra).add(a);bark.push(u.x,u.y,u.z);bt.push(i/n,0);
     u.copy(v).multiplyScalar(rb).add(b);bark.push(u.x,u.y,u.z);bt.push(i/n,len*.55);
     const k=off+i*2;
     if(i<n)bi.push(k,k+1,k+2,k+1,k+3,k+2)
   }
 }
 function spray(x,y,z,az,up,width){
   const start=leaf.length/3, s=Math.sin(az), c=Math.cos(az), a=Math.sin(up), b=Math.cos(up);
   const f=clamp((bush?.78:.69)+.39*r()+.13*(y-(bush?.5:5)),.5,1.5);
   for(let i=0;i<4;i++){
     let dx=(i%2-.5)*width, dy=(i>>1)*width;
     leaf.push(x+c*dx+dy*b*s,y+dy*a,z-s*dx+dy*b*c);lt.push(i%2,i>>1);
     lc.push(1.12*f,1.08*f,.89*f)
   }
   li.push(start,start+1,start+2,start+2,start+1,start+3)
 }
 let root=new T.Vector3(),mid=new T.Vector3(.03,2.25,-.06),tip=new T.Vector3(-.25,5.45,.12);
 if(!bush){
   twig(root,mid,.21,.155,10);twig(mid,tip,.16,.036,8);
   for(let i=0;i<8;i++){
     let t=i/8,az=i*2.39+r()*.42,rad=(1.35+r()*.68)*(1-t*.48),point=mid.clone().lerp(tip,t),
      half=point.clone().add(new T.Vector3(Math.sin(az)*rad*.52,.74+r()*.4,Math.cos(az)*rad*.52)),
      end=half.clone().add(new T.Vector3(Math.sin(az)*rad*.54,.6+r()*.66,Math.cos(az)*rad*.54));
     twig(point,half,.112-t*.052,.064-t*.02,6);twig(half,end,.067-t*.025,.022,5);
     for(let j=0;j<5;j++){
       const a=az+j*2.39, start=half.clone().lerp(end,j*.24),
       e=start.clone().add(new T.Vector3(Math.sin(a)*(.5+r()*.6),.15+r()*.86,Math.cos(a)*(.6+r()*.56)));
       if(!far)twig(start,e,.036,.008,4);
       for(let k=0;k<(far?5:18);k++){
         let b=k*2.39+a,rad=.15+r()*.65;
         spray(e.x+Math.sin(b)*rad,e.y-.54+r()*.91,e.z+Math.cos(b)*rad,b+r()*2-1,r()*2.35-.88,(.92+r()*.86)*(far?1.68:1))
       }
     }
   }
 }else{
   for(let k=0;k<140;k++){
     let a=k*2.39,rad=r()*.69;
     spray(Math.sin(a)*rad,r()*.45+.22,Math.cos(a)*rad,a,r()*2-.65,r()*.46+.41)
   }
 }
 function geo(pos,uv,ix,col){
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  if(col){g.setAttribute('color',new T.Float32BufferAttribute(col,3));let a=g.attributes.normal;
   for(let i=0;i<a.count;i++){v.fromArray(pos,i*3);v.y-=bush?-.3:3.4;v.normalize();a.setXYZ(i,v.x,v.y,v.z)}
  }
  return g
 }
 return [bush?null:geo(bark,bt,bi),geo(leaf,lt,li,lc)]
}
export function woodland(parent,plants){
 const nearTrees=gridIndex(plants);
 const wood=new T.MeshLambertMaterial({map:maps.oak,color:0xbeae9f}),
    leaves=new T.MeshLambertMaterial({map:maps.ash,side:T.DoubleSide,alphaTest:.47,shadowSide:T.DoubleSide,vertexColors:true,emissive:0x101b0b});
 const breeze={value:0};
 leaves.onBeforeCompile=shader=>{
    shader.uniforms.uWind=breeze;
    shader.vertexShader='uniform float uWind;varying float crownLight;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 worldP=(instanceMatrix*vec4(transformed,1.)).xyz;
      float sw=sin(dot(worldP.xz,vec2(.634,.276))+uWind*1.31)+.63*sin(worldP.z*1.42-uWind*1.94);
      transformed.xz+=vec2(.049,.028)*sw*min(1.,position.y*.179)*uv.y;
      crownLight=clamp((transformed.y-3.)/4.,0.,1.);
    `);
    shader.fragmentShader='varying float crownLight;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;').replace('#include <opaque_fragment>',`
      outgoingLight*=mix(vec3(.67,.74,.7),vec3(1.18,1.13,1.),crownLight);
      #include <opaque_fragment>
    `)
 };
 const layers=[];
 for(let k=0;k<5;k++){
   let parts=treeMesh(323+k%2,k===4,k===2||k===3);
   const objs=parts.map((g,i)=>{
     if(!g)return null;
     const m=new T.InstancedMesh(g,i?leaves:wood,512);m.frustumCulled=false;
     m.castShadow=k<2||k===4;m.receiveShadow=true;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
     parent.add(m);return m
   }).filter(Boolean);
   layers.push(objs)
 }
 const dummy=new T.Object3D();
 plants.forEach((p,i)=>{p.id=i});
 let lastX=1e4,lastZ=1e4;
 return function update(x,z,low,force=false,t=0){
   breeze.value=t;
   if(!force&&Math.hypot(x-lastX,z-lastZ)<4)return;
   lastX=x;lastZ=z;
   for(const objs of layers)for(const m of objs)m.count=0;
   for(const p of nearTrees(x,z,low?100:174)){
     const i=p.id,d=(p.x-x)**2+(p.z-z)**2;
     if(d>(p.bush?(low?1800:4600):(low?9300:29300)))continue;
     let k=p.bush?4:(i%2+(d>(low?390:1521)?2:0));
     dummy.position.set(p.x,p.y||0,p.z);dummy.rotation.y=i*2.379;dummy.scale.setScalar(p.s);dummy.updateMatrix();
     for(const m of layers[k])if(m.count<512)m.setMatrixAt(m.count++,dummy.matrix)
   }
   for(const objs of layers)for(const m of objs)m.instanceMatrix.needsUpdate=true
 }
}
export function environment(scene,renderer){
 const hemi=new T.HemisphereLight(0xe3efff,0xd6bdae,1.74),sun=new T.DirectionalLight(0xfff0cf,2.25);
 scene.add(hemi,sun,sun.target);
 sun.castShadow=true;let sh=sun.shadow;
 Object.assign(sh.camera,{left:-29,right:29,top:29,bottom:-29,near:.25,far:128});sh.camera.updateProjectionMatrix();
 sh.mapSize.set(2048,2048);sh.normalBias=.016;sh.bias=-.00019;sh.radius=2;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const sky=new T.Mesh(new T.SphereGeometry(3030,60,34),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{photo:{value:maps.skyPic},lightness:{value:1},overcast:{value:0},warm:{value:0},fogCol:{value:new T.Color()}},
   vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 tex;uniform sampler2D photo;uniform float lightness,overcast,warm;uniform vec3 fogCol;
   void main(){
     vec3 day=texture2D(photo,tex).rgb*vec3(1.12,1.38,1.52);
     day=mix(day,vec3(.56,.62,.69)*(.63+day.b*.33),overcast);
     day=mix(day,day*vec3(1.,.56,.44)+vec3(.57,.18,.03)*max(0.,1.-(tex.y-.5)*4.),warm);
     vec3 col=mix(vec3(.008,.016,.056)+day*.045,day,lightness);
     gl_FragColor=vec4(mix(fogCol,col,smoothstep(.49,.56,tex.y)),1.);
     #include <colorspace_fragment>
   }`
 }));sky.rotation.y=.34;sky.renderOrder=-1;scene.add(sky);
 const fog=new T.FogExp2(0xc3dfed,.0086);scene.fog=fog;
 const rg=new T.BufferGeometry(),pp=new Float32Array(6*920),r=rand(35);
 for(let i=0;i<pp.length;i+=6){
    pp[i]=(r()-.5)*30;pp[i+1]=r()*16;pp[i+2]=(r()-.5)*30;
    pp[i+3]=pp[i]-.055;pp[i+4]=pp[i+1]+.28;pp[i+5]=pp[i+2]
 }
 rg.setAttribute('position',new T.BufferAttribute(pp,3));const rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xd2e4f4,transparent:true,opacity:.4,depthWrite:false}));scene.add(rain);
 let light=new T.Color(),night=0;
 function update(pos,camera,s,weather,indoors,dt,low){
    let hour=s.minutes/60,day=clamp(Math.min((hour-5.25)/2.2,(20.2-hour)/2.1)),warm=clamp(1-Math.min(Math.abs(hour-6.5),Math.abs(hour-18.55))/1.72);
    night=1-day;let over=[0,.62,.94][weather];sky.visible=!indoors;
    hemi.intensity=indoors?1.98:1.17+day*(.42+over*.34);
    hemi.color.set(indoors?0xfff6ee:0x8297d4).lerp(light.set(0xe3efff),indoors?0:day);
    hemi.groundColor.set(indoors?0xe1d1c0:0x64588a).lerp(light.set(0xd6bdae),indoors?0:day);
    sun.color.set(indoors?0xfffaea:0xfff0cf).lerp(light.set(0xffad68),indoors?0:warm);
    sun.intensity=indoors?1.65:(.13+day*2.81)*(1-over*.955);
    let cx=Math.round(pos.x*4)/4,cz=Math.round(pos.z*4)/4;
    sun.target.position.set(cx,0,cz);
    if(indoors)sun.position.set(cx-48,43,cz+26);
    else sun.position.set(cx-37,49-warm*24,cz-25+(hour-8)*4.1);
    fog.color.set(0x26354e).lerp(light.set(0xc2dbeb),day).lerp(light.set(0xffcda5),warm*.68).lerp(light.set(0x99abb6),over*day);
    fog.density=indoors?.001:(low?.0055:.00283)+over*.004;
    sky.position.copy(camera.position);const u=sky.material.uniforms;
    u.lightness.value=day;u.overcast.value=over;u.warm.value=warm;u.fogCol.value.copy(fog.color);
    rain.visible=!indoors&&weather===2;
    if(rain.visible){
     rain.position.set(camera.position.x,0,camera.position.z);
     for(let i=0;i<pp.length;i+=6){
      pp[i+1]=(pp[i+1]-dt*13+16)%16;pp[i+4]=pp[i+1]+.28
     }
     rg.attributes.position.needsUpdate=true
    }
    return night
 }
 return {update,sun}
}

