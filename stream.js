import * as T from 'three';
import {Kit,clamp,rand,TAU,texture} from './kit.js';
import {gap,limit,rings,river,oldRings,highlights,precinct} from './map.js';
import {inCore,gridIndex} from './districts.js';
import {makeBuilding,disposeBuilding} from './buildings.js';
import {landmarkBlocks,createLandmark} from './landmarks.js';

// Distant architecture is instanced. Each facade uses its world dimensions
// for consistent floor spacing, with its own deterministic window pattern.
function distantHouses(group){
 const geom=new T.BoxGeometry(),night={value:0};
 const m=new T.MeshLambertMaterial({color:0xffffff});
 m.onBeforeCompile=s=>{
   s.uniforms.dusk=night;
   s.vertexShader='varying vec3 cityPt; varying vec3 faceVec; varying float H; varying float tileId;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     cityPt=(instanceMatrix*vec4(position,1.)).xyz;faceVec=abs(normal);
     H=instanceMatrix[1].y;tileId=instanceMatrix[3].x*.25+instanceMatrix[3].z*.103;
   `);
   s.fragmentShader='uniform float dusk;varying vec3 cityPt; varying vec3 faceVec; varying float H; varying float tileId;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float v=cityPt.y;
     float horizontal=mix(cityPt.x,cityPt.z,faceVec.x);
     float isTower=step(43.,H);
     float spacing=mix(3.4,2.57,isTower);
     vec2 unit=vec2(horizontal/spacing+tileId,v/3.37);
     vec2 idx=floor(unit);vec2 q=fract(unit);
     vec2 smoothEdge=clamp(fwidth(unit)*.48,.008,.36);
     vec2 glass=(1.-smoothstep(vec2(.306,.275)+isTower*.147-smoothEdge, vec2(.306,.275)+isTower*.147+smoothEdge,abs(q-.5)));
     float win=glass.x*glass.y*(1.-faceVec.y)*step(1.23,H-v);
     float key=fract(sin(dot(idx+tileId,vec2(19.36,33.19)))*23741.);
     vec3 wall=diffuseColor.rgb;
     vec3 pane=mix(vec3(.051,.092,.118),vec3(.40,.575,.69),clamp(v/88.+.09*key,0.,1.));
     float occlusion=mix(.43,1.,smoothstep(0.,20.,v));
     diffuseColor.rgb=mix(wall,pane,win)*occlusion;
     diffuseColor.rgb*=.83+.17*smoothstep(.0,.13,q.y);
     diffuseColor.rgb*=mix(.83,1.,step(.5,faceVec.z));
     float glow=step(.74,key)*win;
   `).replace('#include <opaque_fragment>',`
     outgoingLight+=dusk*glow*mix(vec3(.39,.42,.54),vec3(.81,.55,.27),fract(key*12.));
     #include <opaque_fragment>
   `)
 };
 const mesh=new T.InstancedMesh(geom,m,1850);group.add(mesh);mesh.frustumCulled=false;mesh.count=0;
 const b=new T.Object3D(),tint=new T.Color(),tones=[0xd5ccba,0xd1d3d1,0xc0b3a3,0xc9b19b,0x9facae,0xcabeb3,0xc2bbb0];
 return {begin(){mesh.count=0},add(lot){
    if(mesh.count>=1850)return;
    const {x,z,w,d,h,kind}=lot;
    b.position.set(x,h*.5,z);b.scale.set(d-.08,h,w-.08);b.updateMatrix();
    const i=mesh.count++;mesh.setMatrixAt(i,b.matrix);mesh.setColorAt(i,tint.set(kind==='tower'?0xa9c2cb:tones[lot.seed%tones.length]))
 },end(){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true},night}
}

export function streamer(group,lots){
 const buildingGrid=gridIndex(lots),far=distantHouses(group);
 const active=new Map(),next=[];
 let x=1e5,z=1e5,prevLow;
 function update(player,low,night,force=false){
    far.night.value=night;
    if(!force&&Math.abs(x-player.x)+Math.abs(z-player.z)<9&&low===prevLow)return;
    const radius=low?102:158;
    x=player.x;z=player.z;prevLow=low;
    for(let [b,obj] of active){
       if((b.x-x)**2+(b.z-z)**2>(radius+35)**2){disposeBuilding(obj);active.delete(b)}
    }
    const visible=buildingGrid(x,z,low?478:821);
    next.length=0;
    for(let b of visible){
       if(active.has(b)||(b.x-x)**2+(b.z-z)**2>radius*radius)continue;
       next.push(b)
    }
    for(let b of next){
       const obj=makeBuilding(b);obj.position.set(b.x,0,b.z);obj.rotation.y=-b.sign*Math.PI/2;
       group.add(obj);active.set(b,obj)
    }
    far.begin();for(let b of visible)if(!active.has(b))far.add(b);far.end()
 }
 return {update,get count(){return active.size},buildingGrid}
}
class Surface{
 p=[];st=[];idx=[];
 rect(x,y,z,w,d,scale=4.7){
    let n=this.p.length/3;
    this.p.push(x-w/2,y,z-d/2,x+w/2,y,z-d/2,x+w/2,y,z+d/2,x-w/2,y,z+d/2);
    this.st.push(0,d/scale,w/scale,d/scale,w/scale,0,0,0);
    this.idx.push(n,n+2,n+1,n,n+3,n+2)
 }
 make(group,tex,color){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.st,2));g.setIndex(this.idx);g.computeVertexNormals();
   const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:tex,color}));mesh.receiveShadow=true;group.add(mesh)
 }
}
function instanced(group,source,items,distance){
 const grid=gridIndex(items);const max=700;
 const mesh=new T.InstancedMesh(source.geometry,source.material,max);mesh.frustumCulled=false;
 mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;
 group.add(mesh);mesh.count=0;const m=new T.Object3D();
 return (x,z,low)=>{
   mesh.count=0;
   for(let item of grid(x,z,distance*(low?.64:1))){
     m.position.set(item.x,item.y||0,item.z);m.rotation.y=item.a||0;m.updateMatrix();
     mesh.setMatrixAt(mesh.count++,m.matrix);if(mesh.count>=max)break
   }
   mesh.instanceMatrix.needsUpdate=true
 }
}

function roadMarkings(){
 const k=new Kit(),white=0xe9e8df;
 for(let s of [-1,1]){
   k.box(0xe3b032,s*.105,-.103,0,.094,.004,68).box(white,5.53*s,-.104,0,.119,.004,67.5);
   for(let j=-5;j<=5;j++)k.box(white,s*3.47,-.104,j*5,.085,.004,2);
   for(let j=-9;j<=9;j++)k.box(white,.608*j,-.103,35.9*s,.366,.004,2.67);
   k.box(white,s*2.94,-.103,-s*33.78,5.27,.004,.178).box(white,s*1.78,-.103,-s*26,.148,.004,2.9);
   for(let side of [-1,1])k.box(white,s*1.78+side*.265,-.101,-s*27.15,.15,.004,1.17,side*s*.54)
 }
 return k.mesh(false,true)
}
function cornerLights(){
 const k=new Kit();
 k.pole(0x56616b,0,2.08,0,.071,4.16,.071).box(0x20282c,0,3.41,.045,.43,1.19,.32);
 for(let i=0;i<3;i++)k.pole([0x31d283,0x634532,0x4a2e27][i],0,3.04+i*.36,.223,.133,.07,.133,0,0,Math.PI/2);
 return k.mesh(false,true)
}
function citySeat(){
 const k=new Kit();
 for(let i=0;i<5;i++)k.box(0x966247,0,.443,(i-2)*.106,1.86,.048,.095);
 for(let i=0;i<4;i++)k.box(0x88573e,0,.6+i*.102,-.265-.017*i,1.86,.087,.04,0,0,-.14);
 for(let i of [-1,1])k.box(0x424847,.69*i,.21,0,.054,.42,.48).box(0x424847,.69*i,.65,-.31,.04,.62,.05,0,0,-.14);
 return k.mesh()
}
// The outer districts use the same block geometry, store fronts and road
// width as Chunxi Road. Repeated details share geometry instead of one
// scene node per curb, crossing stripe or tree.
export function buildOuter(group,plan,maps,tree,hedge,block,lamps,seats,lamp){
 const paving=new Surface(),grass=new Surface(),deck=new Surface(),curbs=[],bulbs=[],marks=[],signals=[],chairs=[],little=[],lights=[];
 const linear=new Kit(),pole=new Kit(),cross=new Kit();
 for(const s of [-1,1]){
   linear.box(0xc7c2b5,s*37.9,-.061,0,.21,.142,76);
   linear.box(0xceb46e,s*35.39,.009,0,.273,.014,71);
   linear.box(0xc7c2b5,0,-.061,s*37.9,76,.142,.21);
   linear.box(0xceb46e,0,.009,s*35.39,71,.014,.273);
   pole.box(0x747d79,0,.03,s*.66,1.44,.06,.08);pole.box(0x747d79,s*.66,.03,0,.08,.06,1.44);
   cross.box(0xbfb9af,s*8.94,.12,0,.27,.3,42).box(0x768785,s*8.94,.96,0,.09,.11,42);
   cross.box(0x777d78,s*6.13,-.19,0,.13,.4,42);
   for(let j=-7;j<=7;j++)cross.box(0x94a098,s*8.94,.47,j*3,.087,.92,.087);
 }
 pole.box(0x49463b,0,.017,0,1.34,.024,1.34);
 const bridges=[];
 for(let b of plan.areas){
   const {x,z,i,j}=b,r=rand(b.seed^858);
   if(b.feature)continue;
   if(b.water){
     for(let s of [-1,1])paving.rect(x,0,z+s*29.5,76,17);
     block(x,z,70,42,1,'river');
     for(let s of [-1,1])for(let n=0;n<5;n++)tree(x-30+15*n,z+s*24,.95+.35*r())
   }else{
      paving.rect(x,0,z,76,76);curbs.push({x,z});
      if(b.park){
         const w=27;
         for(let a of [-1,1])for(let c of [-1,1]){
           const tx=x+15.4*a,tz=z+15.4*c;
           grass.rect(tx,.026,tz,w,w,6);
           for(let n=0;n<(b.rural?11:6);n++){
             tree(tx+(r()-.5)*24,tz+(r()-.5)*24,.76+r()*.85)
           }
           for(let n=0;n<7;n++)hedge(tx+(r()-.5)*26,tz+(r()-.5)*26,.76+r()*1.33);
           const px=x+6*a,pz=z+7*c,turn=c===1?Math.PI:0;
           chairs.push({x:px,z:pz,a:turn});seats.push({x:px,z:pz,turn});block(px,pz,1.86,.58,.93,'seat')
         }
      }else if(!b.city)for(let s of [-1,1])tree(x,z+s*17,.95+r()*.45)
   }
   for(let s of [-1,1])for(let t=0;t<2;t++){
     if(b.water&&!t)continue;
     const xy=(along,across)=>t?[x+along,z+s*across]:[x+s*across,z+along];
     const angle=t?(s>0?Math.PI*.5:-Math.PI*.5):(s>0?Math.PI:0);
     for(let n of [-26,-6,15,30]){
       const [tx,tz]=xy(n+(r()-.5)*3,36.6);
       tree(tx,tz,(b.avenue?1.03:.78)+r()*.36);
       little.push({x:tx,z:tz})
     }
     for(let n of [-16,22]){
       const [lx,lz]=xy(n,37.26);bulbs.push({x:lx,z:lz,a:angle});
       block(lx,lz,.19,.19,6.53,'tree');lamps.push({x:lx-1.58*Math.cos(angle),z:lz+1.58*Math.sin(angle)})
     }
   }
 }
 for(const a of highlights){
   paving.rect(a.x,0,a.z,164,76);
   for(const b of landmarkBlocks(a.id))block(a.x+b.x,a.z+b.z,b.w,b.d,b.h||3,'feature')
 }
 for(let i=-rings;i<=rings;i++){
   for(let j=-rings;j<rings;j++){
      if(Math.abs(i)<=oldRings&&j>=-oldRings&&j<oldRings)continue;
      const x=i*gap,z=j*gap+gap/2;
      if(!precinct(x,z))marks.push({x,z});
      if(!precinct(z,x))marks.push({x:z,z:x,a:Math.PI/2});
      if(Math.abs(i)>4&&j===1){
        deck.rect(x,-.114,z,12.04,42.2,5.7);
        bridges.push({x,z});for(let s of [-1,1])paving.rect(x+7.5*s,0,z,3,42)
      }
      if(Math.abs(i)<4&&Math.abs(j)<4)continue;
      for(let s of [-1,1]){
        const px=x+s*6.58,pz=j*gap-s*6.58;
        if(!precinct(px,pz))signals.push({x:px,z:pz,a:s>0?0:Math.PI});
        if(!precinct(px,pz+s*13.16))signals.push({x:px,z:pz+s*13.16,a:s>0?Math.PI/2:-Math.PI/2})
      }
   }
 }
 paving.make(group,maps.pavement,0xe6ebef);grass.make(group,maps.grass,0xe3fdb7);deck.make(group,maps.asphalt,0x979dab);
 for(const [mesh,where,r] of [[linear.mesh(false,true),curbs,216],[lamp,bulbs,156],[roadMarkings(),marks,257],[cornerLights(),signals,105],[citySeat(),chairs,94],[pole.mesh(false,true),little,77],[cross.mesh(false,true),bridges,229]]){
    lights.push(instanced(group,mesh,where,r))
 }
 const features=highlights.map(a=>({a,view:null}));
 let lastX=1e4,lastZ=1e4;
 return function refresh(x,z,low,t,night,force){
   if(force||Math.abs(lastX-x)+Math.abs(lastZ-z)>9){
     lastX=x;lastZ=z;for(const show of lights)show(x,z,low)
   }
   for(const f of features){
     const {a}=f,dist=Math.hypot(a.x-x,a.z-z);
     const visible=dist<(low?485:852);
     if(visible&&!f.view){
        const obj=createLandmark(a.id,maps);
        obj.group.position.set(a.x,0,a.z);group.add(obj.group);f.view=obj
     }
     if(!f.view)continue;
     f.view.group.visible=visible;
     if(visible)f.view.update(t,night,low,dist);
     if(dist>1300){f.view.group.removeFromParent();f.view.dispose?.();f.view=null}
   }
 }
}

