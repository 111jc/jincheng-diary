import * as THREE from 'three';
import faceGrid from './assets/face-grid.js';
import armData from './body-arms.js';
// New busts attach in head space, not in world space.
import {createHead,updateHead} from './head.js';
import clothMap from './body-cloth.js';
import patterns from './body-patterns.js';
const useNewHead=true;
const tailoredPatterns=patterns.map(raw=>new Int16Array(Uint8Array.from(atob(raw),ch=>ch.charCodeAt(0)).buffer));
// The suit's jacket, cuffs, tie and buttons are separate UV islands.
// Select entire jacket panels from their shoulders to avoid a dye line
// across either lapel, while keeping the collared shirt and tie intact.
function findJacketPanels(data){
  const count=data[0],link=Uint16Array.from({length:count},(_,i)=>i);
  const root=i=>{
    while(link[i]!==i)i=link[i];
    return i;
  };
  for(let i=1+count*11;i<data.length;i+=3){
    const r=root(data[i]);
    link[root(data[i+1])]=r;
    link[root(data[i+2])]=r;
  }
  const selected=new Set();
  for(let i=0;i<count;i++)if(Math.abs(data[1+i*11])>1400&&data[2+i*11]>13250)selected.add(root(i));
  return Uint8Array.from(link,i=>selected.has(root(i))?1:0);
}
const jacketPanels=findJacketPanels(tailoredPatterns[4]);
let bodyReady;
export function loadBodies(){portraitSurface();return bodyReady}
const forearms=armData.map(raw=>new Int16Array(Uint8Array.from(atob(raw),ch=>ch.charCodeAt(0)).buffer));
const contours=Uint8Array.from(atob(faceGrid),ch=>ch.charCodeAt(0));
function cheekProfile(x,y,woman){
  const ox=Math.min(35.99,Math.abs(x)*500),oy=Math.max(0,Math.min(77.99,(y-1.495)*500));
  const ix=ox|0,iy=oy|0,b=(woman?79*37:0)+iy*37+ix;
  return .038+mix(mix(contours[b],contours[b+1],ox-ix),mix(contours[b+37],contours[b+38],ox-ix),oy-iy)/2800
}

// All graphics are generated in local metres. One indexed, vertex-coloured
// skinned surface per character, including the face, accessories and shoes.
const TAU = Math.PI * 2, {sin, cos, abs, max, min, sqrt, atan2, acos} = Math;
const saturate = t => min(1,max(0,t));
const mix = (a,b,t) => a+(b-a)*t;
const signed = (x,p) => Math.sign(x)*Math.pow(abs(x),p);
const rotations = [-1,1];
const material = new THREE.MeshLambertMaterial({vertexColors:true});
const dyes=['','#31665b','#344865','#8ea7bd','#b96542','#8c374d',
  '#c79747','#8b749f','#d7959d','#718252','#40494e'];
const dyeMaterials=[];
// A shared, deterministic linear-colour atlas. The left half is twill and
// cotton, upper right follows the swept hair locks, lower right is skin.
let portraitMaterial;
// Custom canvas and oiled leather share an unused strip of the outfit
// atlas. The grain is generated once at startup, never per character.
function packTextures(ctx) {
  let seed=128931;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  for(const leather of [false,true]){
    const image=ctx.createImageData(256,384),pixels=image.data;
    for(let y=0;y<384;y++)for(let x=0;x<256;x++){
      const n=4*(256*y+x);
      const wear=sin(x*.115+y*.018)*sin(y*.17-x*.021);
      const fold=sin(x*.076+sin(y*.13+x*.03))*cos(y*.068+x*.01);
      const grain=leather
        ? 40*noise()+6*sin((x*1.3+y*.73)+sin((y+x)*.35)*1.9)+6*wear
        : 34*noise()+13*sin(x*2.31+y*.42)*cos(y*2.06)+6*sin((x+y)*1.91)+9*wear;
      const value=211+grain+13*fold;
      pixels[n]=value;pixels[n+1]=value;pixels[n+2]=value;
      pixels[n+3]=255;
    }
    ctx.putImageData(image,1792,leather?976:560);
  }
}
function portraitSurface(){
  if(portraitMaterial)return portraitMaterial;
  const side=512, pixels=new Uint8Array(side*side*4);
  let seed=77885;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  const hairStrands=Array.from({length:256},()=>42*random());
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=(x+y*side)*4;
    let value;
    if(x<256){
      const grain=sin(x*1.998+y*.914)*sin(y*1.52)+.36*cos(x*.81+y*.683);
      value=219+20*random()+9*grain+2*sin(y*.96)+2.7*cos(x*.25-y*.064);
    }else if(y<256){
      const u=x-256+2.4*sin(y*.032+x*.042);
      const glint=Math.exp(-((y-91+8*cos(u*.041))**2)/1357);
      value=164+38*glint+hairStrands[Math.floor(u+256)%256]*1.45+17*sin(u*.37)+8*sin(y*.032+u*.154)+10*random();
    }else value=237+10*random()+2*sin(x*.26+y*.112);
    pixels[i]=pixels[i+1]=pixels[i+2]=Math.round(value);pixels[i+3]=255;
  }
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,2048,2048);
  const detail=document.createElement('canvas');detail.width=detail.height=side;
  for(let i=0;i<pixels.length;i+=4)pixels[i]=pixels[i+1]=pixels[i+2]=Math.round(255*Math.pow(pixels[i]/255,1/2.2));
  detail.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),side),0,0);
  ctx.drawImage(detail,1792,0,256,512);
  const tex=new THREE.CanvasTexture(canvas);
  tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;
  const atlas=new Image();
  bodyReady=new Promise(resolve=>{
    atlas.onload=()=>{
      ctx.drawImage(atlas,0,0);ctx.drawImage(detail,1792,0,256,512);packTextures(ctx);
      tex.needsUpdate=true;resolve();
    };
    atlas.onerror=()=>{console.warn('服装着色图加载失败');resolve()};
    atlas.src=clothMap;
  });
  tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;tex.anisotropy=2;
  return portraitMaterial=new THREE.MeshStandardMaterial({vertexColors:true,map:tex,roughness:.898,metalness:0,side:THREE.DoubleSide});
}
// Each swatch shares a material. One extra vertex channel marks only the
// garment, leaving the head, skin, footwear and backpack unchanged.
function dyedSurface(i) {
  if(!i)return portraitSurface();
  if(dyeMaterials[i])return dyeMaterials[i];
  const m=portraitSurface().clone();
  const dye=new THREE.Color(dyes[i]);
  m.onBeforeCompile=shader=>{
    shader.uniforms.clothPigment={value:dye};
    shader.vertexShader='attribute float clothing; uniform vec3 clothPigment; varying float vCloth;\n'+shader.vertexShader
      .replace('#include <color_vertex>',`#include <color_vertex>
        vCloth = step(0.00001, clothing);
        vColor.rgb = mix(vColor.rgb,clothPigment * clothing,vCloth);`);
    shader.fragmentShader='varying float vCloth;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float clothLight=dot(diffuseColor.rgb,vec3(.245,.66,.095));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(clothLight),vCloth);`);
  };
  m.customProgramCacheKey=()=> 'JinchengCloth1';
  return dyeMaterials[i]=m;
}
const cache = new Map();
const pigment = new Map();
function rgb(c) {
  if (!pigment.has(c)) pigment.set(c,new THREE.Color(c));
  return pigment.get(c);
}

// Wardrobe, trousers, shoes, hair, skin, secondary colour, stature and cut.
const looks = [
  ['#f9f3e5','#374d65','#faf6e7','#29232a','#ecac82','#196364',1,'pack'],
  ['#ffedd4','#738ba4','#fff6ea','#412f31','#f5ba9a','#a04f39',.941,'pack','pony'],
  ['#f6aa2c','#263642','#2e353c','#2d2927','#d89368','#244247',.966,'rider'],
  ['#cedfec','#292e3b','#482e28','#211d20','#edb18c','#315a77',1.01,'office'],
  ['#fff6ea','#434254','#372b32','#352b29','#efb68d','#a85f54',.94,'office','bun'],
  ['#bbd2cf','#5a6262','#715341','#afabaa','#c98c63','#6b735e',.949,'senior'],
  ['#a55150','#434456','#efdfc2','#594e48','#e0a581','#e6b664',.903,'senior','curl'],
  ['#577950','#dfc4a1','#fcf6dc','#292725','#d09261','#24433a',1.014,'polo'],
  ['#eaa762','#e9dfcb','#fffaf1','#4a3225','#e8ad85','#cb562f',.93,'dress','bob'],
  ['#2c4153','#a9a795','#f9ece0','#232328','#e8a57a','#e8834c',.984,'sport'],
  ['#95bee1','#4e5864','#fcf5e6','#312226','#f2b390','#35637b',.966,'pack','bob'],
  ['#f7f4e8','#728166','#774b35','#34231a','#cf9267','#4e6240',.995,'apron'],
  ['#779991','#374f5b','#f4e1be','#2c2126','#f1b388','#e1b170',.934,'dress','bun'],
  ['#f1dbb4','#6a5a53','#f9eee3','#48342a','#edb790','#b2533c',1.032,'pack'],
  ['#de775b','#4e4a5d','#fff2df','#392628','#e8a477','#fff5dd',.941,'sport','pony'],
  ['#f9f5ed','#4f6c82','#a66239','#282129','#e3a77d','#34787b',.953,'office'],
  ['#394459','#32384e','#302e33','#251f21','#df9d77','#c26541',1.009,'office'],
  ['#e5bdc7','#e4e5df','#995342','#382e2c','#efa87d','#a14c53',.951,'polo','bob'],
  ['#85afba','#f1e1c0','#203f54','#33231e','#e7a378','#ffca6e',1.023,'sport'],
  ['#faecd9','#446b65','#f9f9eb','#282027','#e6ac85','#2b564d',.949,'apron','pony'],
  ['#95c7ed','#1b2a41','#222930','#211d22','#dca17b','#192f4b',1.025,'police'],
];
const hip = .899, knee = .494, ankle = .104;
const names = ['pelvis','spine','head','eyes'];
const rest = [
  [-1,0,hip,0],[0,0,.953,0],[1,0,1.464,.01],[2,0,1.603,.095]
];
for (let s of rotations) {
  const i=rest.length;
  names.push(...['thigh','shin','foot','arm','elbow','palm'].map(x=>(s<0?'right_':'left_')+x));
  rest.push([0,s*.094,hip,0],[i,s*.094,knee,0],[i+1,s*.094,ankle,0],
            [1,s*.182,1.362,0],[i+3,s*.218,1.089,-.006],[i+4,s*.221,.768,.001]);
}
rest.push([9,-.22,.74,.001],[15,.22,.74,.001]);
names.push('right_fingers','left_fingers');
rest.push([2,0,1.538,.093],[2,0,1.62,.087],[3,0,1.596,.1],[1,-.113,1.177,-.318]);
names.push('jaw','brows','gaze','keyring');
rest.push([16,-.205,.694,.003],[17,.205,.694,.003]);
names.push('right_tips','left_tips');
rest.push([9,-.207,.796,.027],[15,.207,.796,.027]);
names.push('right_thumb','left_thumb');

function geometry(id,detail) {
  const key=id*3+detail;
  if (cache.has(key)) return cache.get(key);
  const [top,pants,shoe,hair,baseSkin,accent,,cut,style] = looks[id];
  const hero=detail===2, near=detail>0, woman=!!style, senior=cut==='senior';
  // Match the colour of each complexion below the jaw. In particular the
  // older skin sets are considerably warmer than the student textures.
  const skin=useNewHead?([
    '#dfa47d','#ebb68e','#c48864','#d29870','#ecb18c','#c4784a','#bd8258',
    '#c78e66','#e4a376','#c48b67','#edaf8a','#bb7952','#e6ac85','#dfa27d',
    '#d79b78','#dba079','#c98966','#ebb68c','#c78d6b','#e9af8b','#ce9069'
  ][id]||baseSkin):baseSkin;
  const cutIndex=[4,6,8,12].includes(id)?2:[3,16].includes(id)?4:[5,7,15,20].includes(id)?3:woman?1:0;
  const longSleeve=cutIndex>=2;
  const distantTop=cutIndex===4?'#32383d':officerColor(id,top);
  function officerColor(id,base){return id===15?'#495979':id===4?'#c4c8cb':id===5?'#4d6074':base;}
  const bag=cut==='pack',rider=cut==='rider',officer=cut==='police';
  const office=cut==='office'||officer,dress=cut==='dress',sport=cut==='sport';
  const cream='#fff5dc', ink='#24252c', metal='#c7d0ce', gold='#e6ae57', gum='#c29970';
  const sameNormals=[],skirtFold=[],clothing=[];
  const pos=[],col=[],indices=[],boneIndex=[],otherBone=[],weight=[],uv=[];
  let joint=0,locks=false,lockU=0,lockV=0,canvasPack=false,knit=false;
  const leather='#995934',darkLeather='#633c2b',brass='#b99963';
  function vert(x,y,z,c,l=1) {
    const tint=rgb(c);
    if(near){
      if(locks){
        const u=lockU||.75+x*1.62;
        const v=lockV||.25+(1.617-y)*1.22;
        uv.push(u,v);
        const glint=Math.exp(-((y-1.688+.013*sin(x*36))**2)/.00051);
        l*=1.43+.39*glint;
      }else if(c===skin||joint===2||joint===3||joint===18||joint===19||joint===20){
        uv.push(.75+.69*x+.1*z,joint===2?.75+(y-1.61)*1.13:.748+(y-1)*.238);
        l*=1.075;
      }else if(canvasPack){
        const hide=c===leather||c===darkLeather;
        uv.push((1920+514*x+24*(z+.2))/2048,
          ((hide?976:560)+619*(1.5-y)+19*(z+.21))/2048);
        l*=1.45+.11*sin(y*107+x*21)+.067*sin(y*192-x*38)+.044*cos(z*81);
      }else{
        uv.push(.25+x*.578+z*.122,.107+y*.53+z*.104);
        l*=1.16;
      }
      const p=uv.length;
      uv[p-2]=.875+saturate(uv[p-2])*.125;
      uv[p-1]=saturate(uv[p-1])*.25;
    }
    pos.push(x,y,z); col.push(tint.r*l,tint.g*l,tint.b*l);
    if(knit)clothing[boneIndex.length]=l;
    boneIndex.push(joint);
  }
  // Blend adjoining cloth rings across a joint. This makes knees and
  // elbows continuous even when a leg is raised over a high step.
  function blend(start,other,lo,hi) {
    for(let v=start;v<boneIndex.length;v++) {
      const t=saturate((pos[v*3+1]-lo)/(hi-lo)); if(!t)continue;
      otherBone[v]=other;
      weight[v]=t*t*(3-2*t);
    }
  }
  function bridge(start,n) {
    for (let i=0;i<n;i++) {
      const a=start+i,b=start+(i+1)%n;
      indices.push(a,b,a+n,b,b+n,a+n);
    }
  }
  function cap(start,n,top) {
    for (let i=2;i<n;i++) indices.push(start,start+(top?i-1:i),start+(top?i:i-1));
  }
  // Horizontal loft. Rings specify height, radii, centre Z, centre X,
  // ambient-occlusion multiplier, then optionally a new fabric colour.
  const N=hero?22:near?10:6, S=hero?14:near?7:5;
  function loft(c,rings,n=N,p=1,warp=null) {
    for (let j=0;j<rings.length;j++) {
      const [h,w,d,z=0,x=0,l=1,t=c]=rings[j];
      const start=boneIndex.length;
      for(let i=0;i<n;i++) {
        const a=(i+(p===1?0:.5))*TAU/n;
        let px=x+w*signed(sin(a),p),pz=z+d*signed(cos(a),p);
        if (warp) warp(px,h,pz,t,l,j,a); else vert(px,h,pz,t,l);
      }
      if (j) bridge(start-n,n); else cap(start,n,false);
      if (j===rings.length-1) cap(start,n,true);
    }
  }
  function softer(rings,subdivisions=2) {
    if(!hero)return rings;
    const out=[];
    for(let j=0;j<rings.length-1;j++){
      const a=rings[max(0,j-1)],b=rings[j],c=rings[j+1],d=rings[min(j+2,rings.length-1)];
      out.push(b);
      for(let q=1;q<subdivisions;q++){
        const u=q/subdivisions;
        out.push([0,1,2,3,4,5].map(k=>{
          const v=k===5?1:0,aa=a[k]??v,bb=b[k]??v,cc=c[k]??v,dd=d[k]??v;
          if(!k||k===5)return mix(bb,cc,u);
          return bb+.5*u*(cc-aa+u*(2*aa-5*bb+4*cc-dd+u*(3*bb-aa-3*cc+dd)));
        }));
      }
    }
    out.push(rings[rings.length-1]);
    return out;
  }
  function oval(c,x,y,z,w,h,d,n=S,roll=0,tilt=0) {
    const m=max(4,Math.round(n*.56)),cr=cos(roll),sr=sin(roll),ct=cos(tilt),st=sin(tilt);
    for (let j=0;j<=m;j++) {
      const b=(j/m-.5)*3.06, r=cos(b),dy=sin(b)*h;
      const start=boneIndex.length;
      for (let i=0;i<n;i++) {
        const a=i*TAU/n,dx=w*r*sin(a),dz=d*r*cos(a),yy=dy*ct-dz*st;
        vert(x+dx*cr-yy*sr,y+dx*sr+yy*cr,z+dz*ct+dy*st,c,.93+.07*sin(b));
      }
      if(j) bridge(start-n,n); else cap(start,n,false);
      if(j===m) cap(start,n,true);
    }
  }
  // Rounded canvas panels, shoe soles and buckles.
  function box(c,x,y,z,w,h,d,b=.003,n=hero?12:8) {
    const a=min(h*.65,b),ax=min(w*.45,b),az=min(d*.45,b);
    loft(c,[[y-h,w-ax,d-az,z,x,.77],[y-h+a,w,d,z,x,.94],
      [y+h-a,w,d,z,x],[y+h,w-ax,d-az,z,x]],n,.34);
  }
  // A swept, tapered cord or lock of hair. The normal frame is transported
  // along its path so elbow bends and diagonal seams do not flip.
  function cord(c,r,path,n=6,depth=1) {
    if(hero && path.length>=3 && (joint===2||joint===3||r>=.012)) {
      if(locks&&woman&&path.length>=5){
        const smooth=[];
        for(let j=0;j<path.length-1;j++){
          const a=path[max(0,j-1)],b=path[j],q=path[j+1],d=path[min(path.length-1,j+2)];
          smooth.push(b);
          for(let u of [1/3,2/3])smooth.push([0,1,2,3].map(k=>{
            const aa=a[k]??r,bb=b[k]??r,cc=q[k]??r,dd=d[k]??r;
            return bb+.5*u*(cc-aa+u*(2*aa-5*bb+4*cc-dd+u*(3*bb-aa-3*cc+dd)));
          }));
        }
        smooth.push(path[path.length-1]);path=smooth;
      }else{
        const smooth=[];
        for(let j=0;j<path.length-1;j++) {
          const a=path[max(0,j-1)],b=path[j],q=path[j+1],d=path[min(path.length-1,j+2)];
          smooth.push(b,[0,1,2,3].map(k=>(9*((b[k]??r)+(q[k]??r))-(a[k]??r)-(d[k]??r))/16));
        }
        smooth.push(path[path.length-1]);path=smooth;
      }
    }
    const v=new THREE.Vector3(),u=new THREE.Vector3(),d=new THREE.Vector3();
    for (let j=0;j<path.length;j++) {
      const a=path[max(0,j-1)],b=path[min(path.length-1,j+1)];
      const [x,y,z,radius=r]=path[j];
      d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      if (!j) v.set(0,0,1);
      u.crossVectors(d,v);
      if (u.lengthSq()<.0001) u.crossVectors(d,v.set(0,1,0));
      u.normalize(); v.crossVectors(u,d);
      const start=boneIndex.length;
      for(let i=0;i<n;i++) {
        const phase=i*TAU/n,q=sin(phase)*radius,t=cos(phase)*radius*depth;
        if (hero&&locks) {
          lockU=.533+.405*i/n+.024*sin(x*31+z*12);
          lockV=.028+.446*j/(path.length-1);
        }
        vert(x+u.x*q+v.x*t,y+u.y*q+v.y*t,z+u.z*q+v.z*t,c,.88+.12*cos(phase));
      }
      if(j) bridge(start-n,n); else cap(start,n,false);
      if(j===path.length-1) cap(start,n,true);
    }
    lockU=lockV=0;
  }

  // A continuous head surface, with denser sampling on the face. Eyelids,
  // lips and brows follow the same surface so they stay flush in profile.
  function portrait(slim) {
    const gauss=(x,y,cx,cy,w,h)=>Math.exp(-(((x-cx)/w)**2+((y-cy)/h)**2));
    const lines=[
      [1.49,.009,.023,.048],[1.493,.024,.037,.051],[1.5,.038,.055,.038],
      [1.511,.054*slim,.068,.03],[1.527,.069*slim,.078,.022],
      [1.544,.079*slim,.085,.017],[1.563,.086*slim,.091,.013],
      [1.578,.089*slim,.097,.009],[1.599,.091*slim,.102,.005],
      [1.621,.092*slim,.104,.004],[1.646,.094*slim,.104,.004],
      [1.683,.087*slim,.098,.002],[1.726,.055,.065,0]
    ];
    function profile(y) {
      let j=0;
      while(j<lines.length-2&&lines[j+1][0]<y)j++;
      const a=lines[max(0,j-1)],b=lines[j],c=lines[j+1],d=lines[min(j+2,lines.length-1)];
      const u=saturate((y-b[0])/(c[0]-b[0]));
      return [1,2,3].map(k=>b[k]+.5*u*(c[k]-a[k]+u*(2*a[k]-5*b[k]+4*c[k]-d[k]+u*(3*b[k]-a[k]-3*c[k]+d[k]))));
    }
    const half=woman?.0345:.0352;
    function front(x,y,profileAtY=profile(y)) {
      const [radius,depth,center]=profileAtY;
      const ax=abs(x),mouth=gauss(x,y,0,1.541,.029,.012);
      const z=center+depth*max(0,1-(ax/radius)**2.2)**.455;
      const tip=gauss(x,y,0,1.573,.011,.009);
      const surface=z+.0037*gauss(ax,y,.049,1.577,.023,.017)
        -.0042*gauss(ax,y,half,1.604,.019,.013)
        +.003*gauss(ax,y,half,1.625,.022,.009)
        +.0123*gauss(x,y,0,1.588,.009,.027)
        +(woman?.013:.0165)*tip+.008*gauss(ax,y,.011,1.57,.006,.006)
        +.003*mouth+.002*gauss(x,y,0,1.512,.023,.009);
      const lip=gauss(x,y,0,1.54,.031,.006);
      const strength=.86*saturate((.071-ax)/.019)*saturate((y-1.495)/.018)*saturate((1.651-y)/.009)*saturate((radius-ax)/.016);
      const skinZ=cheekProfile(x,y,woman)+.0019*lip;
      return mix(surface,skinZ,strength*(1-lip*.56));
    }
    const rows=[];
    for(let j=0;j<lines.length-1;j++){
      const steps=(j>3&&j<10)?10:4;
      for(let i=0;i<steps;i++)rows.push(mix(lines[j][0],lines[j+1][0],i/steps));
    }
    rows.push(1.726);
    const width=82,back=14,n=width+back;
    for(let j=0;j<rows.length;j++){
      const y=rows[j],prof=profile(y),[radius,depth,center]=prof,start=boneIndex.length;
      for(let i=0;i<n;i++){
        if(i>width){
          const a=Math.PI*(i-width)/back;
          vert(radius*cos(a),y,center-depth*sin(a),skin,.82);continue;
        }
        const x=radius*(i*2/width-1),z=front(x,y,prof),ax=abs(x);
        const blush=gauss(ax,y,.05,1.578,.023,.016)*(woman?1:.64);
        const socket=gauss(ax,y,half,1.608,.022,.014);
        const chin=gauss(x,y,0,1.53,.024,.007);
        const nostril=gauss(ax,y,.008,1.567,.005,.0027);
        const shade=1-.25*socket-.36*nostril-.104*chin-.12*gauss(ax,y,.016,1.566,.005,.01)
          -.063*gauss(ax,y,.028,1.54,.009,.015)-.08*gauss(ax,y,.063,1.546,.021,.014)
          -.27*saturate((y-1.622)/.042)-.11*(ax/radius)**3-.17*saturate((1.511-y)/.015);
        const k=col.length;
        vert(x,y,z,skin,shade);
        col[k]*=1+.046*blush;col[k+1]*=1-.22*blush;
        col[k+2]*=1-.115*blush+.058*socket;
        const jaw=saturate((1.541-y)/.035)*saturate(1-ax/.075)*saturate((z-.058)/.027);
        if(jaw){otherBone[boneIndex.length-1]=18;weight[boneIndex.length-1]=jaw*.57;}
      }
      if(j)bridge(start-n,n);else cap(start,n,false);
      if(j===rows.length-1)cap(start,n,true);
    }
    // Draw colour strips in the tangent plane of the skin. The fabricating
    // function returns a bottom and top sample for each X position.
    function strip(cols,make){
      const first=boneIndex.length;
      for(let j=0;j<=cols;j++){
        const t=(j/cols)*2-1;
        for(const upper of [false,true]) {
          const [x,y,z,color,light=1,jaw=0]=make(t,upper);
          vert(x,y,z,color,light);
          if(jaw){otherBone[boneIndex.length-1]=18;weight[boneIndex.length-1]=jaw;}
        }
        const a=first+j*2;
        if(j)indices.push(a-2,a,a-1,a-1,a,a+1);
      }
    }
    for(const s of rotations){
      const cx=half*s,cy=1.603,w=woman?.0165:.0157;
      joint=2;
      oval(skin,s*.09,1.581,-.002,.015,.032,.018,12,-s*.13);
      oval('#cd8167',s*.097,1.578,.01,.008,.016,.005,10);
      if(woman)oval(gold,s*.097,1.554,.009,.005,.005,.005,8);
      oval('#874539',s*.0094,1.566,front(.0094,1.566)+.0009,.00334,.00142,.0018,9,-s*.18);
      // Raised, tapered brows with a natural arch and a fine lower edge.
      joint=19;
      strip(18,(t,upper)=>{
        const x=cx+.025*t,arch=1.625+s*t*.002+.003*(1-t*t);
        const h=(woman?.0041:.0057)*(1-s*t*.34)*Math.pow(max(0,1-t*t),.56);
        const y=arch+(upper?.5:-.5)*h;
        return [x,y,front(x,y)+.0013,hair,upper?1.45:1.01];
      });
      joint=3;
      function lid(t,upper){
        const curve=Math.pow(max(0,1-t*t),.78);
        return cy+s*t*.00145+curve*(upper?(woman?.0069:.0061):(woman?-.00497:-.00455));
      }
      const eyeZ=t=>front(cx+w*t,cy)+.00138+.00347*(1-t*t);
      strip(20,(t,upper)=>[cx+w*t,lid(t,upper),eyeZ(t),'#fff0df',upper?.71:.99]);
      // The iris and pupil are clipped to the almond contour of each eye.
      joint=20;
      for(const [radius,color,dz] of [[.0078,'#271c21',.00045],[.0065,'#724430',.0008],[.0043,'#16161a',.00112]]){
        strip(16,(t,upper)=>{
          const q=t*radius/w-.031*s,dh=radius*sqrt(max(0,1-t*t));
          const y=upper?min(cy+dh,lid(q,true)):max(cy-dh,lid(q,false));
          return [cx+q*w,y,eyeZ(q)+dz,color,upper?.65:1.13];
        });
      }
      oval('#fffdf2',cx-.003,cy+.003,eyeZ(-.15)+.00195,.0019,.0019,.001,8);
      oval('#d3b89f',cx+.002,cy-.0024,eyeZ(.12)+.0017,.00087,.00087,.0006,6);
      joint=3;
      strip(21,(t,upper)=>{
        const thick=(woman?.00293:.00198)*(.75+.25*t*s)*(1-.56*t*t);
        return [cx+w*t,lid(t,true)+(upper?.49:-.51)*thick,eyeZ(t)+.00176,'#3c2524'];
      });
      strip(21,(t,upper)=>[cx+w*t,lid(t,false)+(upper?.0007:-.0005),eyeZ(t)+.00143,'#a85a47',1.03]);
      joint=2;
      strip(20,(t,upper)=>{
        const x=cx+w*t,y=lid(t,true)+(1-t*t)*.0025+(upper?.0011:.0002);
        return [x,y,front(x,y)+.00105,'#bd725b',upper?1.12:1];
      });
      if(woman)for(let j=0;j<4;j++){
        const u=s*(.65+j*.085),z=eyeZ(u),x=cx+w*u,y=lid(u,true);
        cord('#38272a',.00057,[[x,y,z+.001],[x+s*.0025,y+.0027,z+.002,.00014]],4);
      }
    }
    // A thin upper lip, inner mouth and lower lip. Skin weights preserve
    // the smile at the corners while the jaw opens during a conversation.
    joint=2;
    const mouthX=woman?.0226:.0238;
    const mouthY=t=>1.54+.00268*t*t+.00042*cos(t*6);
    strip(24,(t,upper)=>{
      const x=t*mouthX,y=mouthY(t)+(upper?(woman?.00362:.003)*sqrt(1-t*t)*(1-.3*cos(7*t)):.00044);
      return [x,y,front(x,y)+.00182,woman?'#b55a55':'#a85848',upper?1.04:.85];
    });
    strip(24,(t,upper)=>{
      const x=t*mouthX,y=mouthY(t)+(upper?.00053:-.00083)*(1-t*t);
      return [x,y,front(x,y)+.00186,'#6f332e',.9,upper?0:(1-t*t)];
    });
    strip(24,(t,upper)=>{
      const x=t*mouthX,y=mouthY(t)-(upper?.00077:.0052)*(1-t*t);
      return [x,y,front(x,y)+.00209,woman?'#d77568':'#bf765c',upper?1.05:1,1-t*t];
    });
  }
  function facialFeatures() {
    joint=2;
    const slim=woman?.96:1;
    const cheek=woman?'#f09578':'#db8568';
    const eye=1.603;
    if(!near) {
      loft(skin,[[1.496,.046,.058,.028],[1.57,.093,.097,.009],[1.67,.097,.099,.004]],7);
      loft(hair,[[1.56,.081,.058,-.038],[1.637,.111,.119,0],[1.724,.097,.094,-.012],[1.77,.04,.04,-.005]],8);
      if(style==='pony'||style==='bob') oval(hair,0,1.5,-.097,.072,.14,.056,6);
      if(rider||sport) loft(rider?top:accent,[[1.65,.128,.129,.005],[1.744,.111,.108],[1.786,.058,.07]],8);
      if(officer)loft(accent,[[1.628,.11,.144,.013],[1.735,.139,.165,.022],[1.777,.116,.137,.017]],8);
      return;
    }
    if(hero)portrait(slim);else {
    // Taper the jaw to a softly squared chin and give the face a flatter
    // plane at eye level. The nape is tucked inside the hair volume.
    loft(skin,[
      [1.491,.009,.023,.048,0,.77],[1.495,.028,.039,.05,0,.84],
      [1.504,.047,.061,.033,0,.94],[1.521,.062,.072,.026],
      [1.54,.075*slim,.083,.017],[1.576,.09*slim,.097,.009],
      [1.611,.092*slim,.103,.004],[1.642,.094*slim,.104,.004],
      [1.683,.087*slim,.098,.002,0,.91],[1.726,.055,.065,0]
    ],hero?36:14,.91,(x,y,z,c,l,j,a)=>{
      const cheek=max(0,1-abs(y-1.574)*33)*max(0,1-abs(abs(x)-.055)*27)*max(0,cos(a));
      vert(x,y,z+.003*cheek,c,l+.04*cheek);
    });
    for(const s of rotations) {
      oval(skin,s*.091,1.58,-.003,.016,.032,.019,8,-s*.14);
      if (hero) oval(cheek,s*.098,1.579,.009,.008,.017,.006,6);
      if (woman) oval(gold,s*.099,1.554,.006,.006,.008,.006,6);
      const x=.036*s*slim;
      cord(hair,.0033,[[s*.016,1.629,.107,.0017],[s*.026,1.63,.107,.0037],
        [x,1.632,.103,.0042],[s*.051,1.632,.097,.003],[s*.061,1.628,.09,.0006]],6);
      joint=3;
      oval('#f4e3d5',x,eye,.1,.0169,woman?.010:.0074,.0068,hero?14:8,s*.06);
      oval('#49302b',x*.96,eye,.106,.0078,woman?.009:.008,.0036,hero?12:8);
      oval('#211e25',x*.96,eye+.001,.108,.0059,woman?.007:.006,.0026,hero?10:7);
      oval('#fff7eb',x*.96-.0027,eye+.004,.111,.0022,.0022,.0017,6);
      cord('#30242a',.0024,[[s*.018,eye,.107,.0006],[x,eye+(woman?.01:.008),.108],
        [s*.049,eye+.006,.105],[s*.055,eye+.003,.101,.0007]],5);
      if(hero) cord('#af6953',.0012,[[s*.018,eye+.007,.107,.0005],[x,eye+.012,.103],
        [s*.05,eye+.01,.098,.0003]],5);
      joint=2;
      if (hero && woman) for (let i=0;i<3;i++) {
        const xf=.044+.006*i;
        cord(cheek,.0009,[[s*xf,1.579,.098-i*.0035],[s*(xf+.002),1.582,.098-i*.0035]],4);
      }
    }
    loft(skin,[[1.562,.006,.005,.103,0,.73],[1.566,.011,.008,.106,0,.84],
      [1.57,.01,.012,.109],[1.576,.008,.011,.11],[1.586,.006,.007,.108],
      [1.603,.007,.006,.104],[1.613,.009,.004,.103]],hero?14:8);
    cord(woman?'#b45651':'#9a4b3c',.0019,[[-.019,1.542,.098,.0006],[-.010,1.539,.1015],
      [0,1.538,.1025],[.011,1.539,.1015],[.019,1.543,.098,.0006]],5);
    }
    if(senior || id===3 || id===10 || id===15) {
      for(let s of rotations) {
        const pts=[];
        for(let i=0;i<=(hero?20:12);i++) {
          const a=TAU*i/(hero?20:12);
          pts.push([s*(.04+.032*cos(a)),eye+.022*sin(a),.118-.008*cos(a)]);
        }
        cord('#3a3231',hero?.00195:.0026,pts,hero?6:4);
        cord(ink,.0025,[[s*.071,eye+.006,.108],[s*.101,1.604,.002]],4);
      }
      cord(ink,.002,[[.008,eye+.003,.126],[-.008,eye+.003,.126]],5);
    }
    locks=true;
    const sheen=id===5?'#bab6ab':woman?'#463332':id===13?'#523e31':'#382e2d';
    const mass=style==='bob'||style==='curl';
    // Scalp with a curved hairline, then overlapping swept locks. Hair
    // frames the temples but leaves the eyes and most of the ears clear.
    loft(hair,[
      [mass?1.456:1.508,mass?.113:.04,mass?.082:.041,-.055,0,.75],
      [1.536,mass?.116:.086,mass?.094:.072,-.046],
      [1.587,mass?.118:.104,.088,-.039],
      [1.652,.111,.124,-.006],[1.702,.108,.121,-.006],
      [1.745,.08,.093,-.01],[1.763,.048,.057,-.01],[1.77,.017,.019,-.01]
    ],hero?36:14,1,(x,y,z,c,l,j,a)=>{
      if(j===2) y+=.059*max(0,cos(a));
      if(j===3) y+=.012*max(0,cos(a));
      vert(x,y,z,c,l*(.97+.055*sin(6*a)));
    });
    if (!rider && !sport && !officer) {
      if(hero&&woman) {
        // Side-parted fringe, from the crown down to the temples.
        const part=style==='pony'?.018:style==='bun'?-.029:-.011;
        for(const s of rotations)for(let j=0;j<8;j++){
          const t=j/7;
          const long=part*s<0;
          const fringe=style==='pony'?.009:0;
          const reach=1.638-.036*t-.008*sin(j*8);
          const width=.017-.003*t;
          cord(j===2||j===6?sheen:hair,width,[
            [part+s*(.015+.016*t),1.748+.009*t,.032,.016],
            [part+s*(.013+.021*t),1.717+.026*t,.094-.024*t,.021],
            [part+s*(.012+.044*t),1.683+.026*t-fringe,(long?.117:.111)-.025*t,.016],
            [part+s*(.034+.048*t),1.663+.017*t-fringe,(long?.121:.097)-.029*t,.011],
            [s*(.077+.016*t),1.641+.005*sin(j*6),.076-.039*t,.011],
            [s*(.094+.014*t),reach,.045-.053*t,.002]
          ],8,.77);
          if(j<4)cord(j===2?sheen:hair,.007,[
            [s*.082,1.673,.065,.014],[s*(.093+j*.004),1.625,.055-j*.01,.011],
            [s*(.091+j*.004),1.583,.043-j*.007,.006],
            [s*(.087+j*.004),1.535+j*.009,.031-j*.006,.0006]
          ],6);
        }
      } else for(let i=0;i<(hero?15:6);i++) {
        const p=i/(hero?14:5), f=p*2-1, fringe=.011*sin(i*2.53);
        const x=f*.092, z=.124-.059*Math.pow(abs(f),2.45);
        const side=woman?(p<.39?-1:1):(p<(office?.29:.62)?-1:1);
        cord(i%4===2?sheen:hair,.023,[
          [x*.42-side*.017,1.752,.022,.019],
          [x*.81-side*.017,1.718+fringe,z*.82,hero?.015:.026],
          [x,1.677+fringe,z,hero?.014:.026],
          [x+side*.018,1.649+fringe-(abs(f)>.84?.044:0)+(woman?.016:office?.012:0),z-.006,.001]
        ],hero?8:6,.65);
      }
      if(hero) {
        for (let k=0;k<29;k++) {
          const a=1.08+k*.147;
          const x=sin(a),z=cos(a), d=.015*cos(k*13.5);
          cord(k%4===0?sheen:hair,.014,[[x*.032-.01,1.754+d*.4,z*.049-.008,.017],
            [x*.074-.008,1.733+d*.35,z*.088-.011,.017],
            [x*.1-.003,1.693+d*.25,z*.118-.009,.016],
            [x*.104,1.649+d,z*.119-.009,.013],[x*.103+.003,1.588+d,z*.126-.009,.001]],6);
          if(!mass) cord(k%5===0?sheen:hair,.013,[[x*.096,1.67,z*.112-.011],
            [x*.099,1.607+d*.5,z*.106-.022,.013],[x*.089,1.568+d*.44,z*.094-.027,.01],
            [x*.072,1.531+d,z*.086-.027,.001]],6);
        }
        if(!woman)for(let k=0;k<5;k++) cord(hair,.008,[[.025,1.75,.007+k*.006],
          [.006,1.768+.004*sin(k),.006+k*.004,.009],[-.036,1.76+.005*k,.013,.001]],6);
      }
    }
    if(style==='pony' || style==='bun') {
      if(hero&&style==='bun'){
        oval(hair,.017,1.747,-.084,.07,.066,.069,18);
        for(let j=0;j<9;j++){
          const y=1.737+.008*j;
          cord(j%4?sheen:hair,.009,[[.076-j*.002,y-.029,-.071],
            [.054,y,-.042],[.012,y+.011,-.035],[-.034,y+.003,-.051],[-.041,y-.024,-.086]],6);
        }
      }else oval(hair,0,1.69,-.11,.067,.064,.065);
      if(style==='pony') {
        oval(accent,0,1.659,-.149,.047,.023,.037,8);
        cord(hair,.045,[[0,1.67,-.138],[.014,1.604,-.162,.058],[.055,1.51,-.145,.044],
          [.102,1.452,-.134,.013]],8);
      }
    }
    locks=false;
    if (rider || sport) {
      const hat = rider?top:accent;
      loft(hat,[[1.642,.113,.13,0,0,.85],[1.677,.125,.139,.003],[1.73,.11,.117],
        [1.772,.073,.081],[1.786,.032,.04]],14);
      oval(rider?'#343943':hat,0,1.648,.116,.112,.009,.082,12,0,.09);
      oval(cream,0,1.71,.132,.026,.021,.005);
      if(rider) for(const s of rotations) cord('#414149',.006,[[s*.11,1.656,.02],[s*.081,1.53,.025],[s*.024,1.485,.038]]);
    }
    if(officer) {
      loft(accent,[[1.648,.108,.122,0],[1.682,.112,.125,.002],
        [1.715,.135,.153,.015],[1.767,.137,.157,.016],[1.78,.113,.137,.017]],16,1,
        (x,y,z,c,l,j,a)=>vert(x,y+(j>1?.021:.005)*cos(a),z,c,l));
      loft('#a6b0ba',[[1.684,.116,.131,.005],[1.696,.119,.135,.007]],14);
      oval('#111929',0,1.66,.123,.115,.011,.084,14,0,.19);
      oval('#ced2c8',0,1.747,.172,.029,.031,.008,9);
      oval('#96372f',0,1.747,.181,.013,.017,.003,8);
    }
  }
  function outfit(index) {
    const data=tailoredPatterns[index],first=boneIndex.length,slot=data[0];
    const alias=new Map();
    for(let i=0;i<slot;i++){
      const o=i*11+1;
      let x=data[o]/10000,y=data[o+1]/10000,z=data[o+2]/10000;
      const u=data[o+3]/30000,v=data[o+4]/30000;
      let b=data[o+5],aux=data[o+6],t=data[o+7]/4096,part=data[o+8];
      let ao=data[o+9]/4096;
      const src=data[o+10],n=first+i;
      if(part===0) {
        if(index<2)clothing[n]=ao*1.73;
        else if(index===2)clothing[n]=ao*1.26;
        else if(index===3&&!officer)clothing[n]=ao*9.42;
        else if(index===4&&jacketPanels[i])clothing[n]=ao*15;
      }
      if(alias.has(src))sameNormals.push([alias.get(src),n]);else alias.set(src,n);
      if(part===2&&woman){x=Math.sign(x)*.094+(x-Math.sign(x)*.094)*.944;z*=.948;}
      let dye=rgb('#ffffff');
      if(part===0&&index<2){
        dye=rgb(top);ao*=1.73;
        if(cut==='apron'){
          const tuck=saturate((1.169-y)/.135);
          x*=1-.13*tuck;z*=1-.14*tuck;
        }
        if(b===1&&(aux===7||aux===13)){
          // The cuff moves with the arm. Ease in a small amount of room
          // above the elbow to accommodate the flex of the biceps.
          const band=saturate((1.349-y)/.096)*saturate((y-1.112)/.048);
          const bias=band*saturate((t-.32)/.41);
          const center=Math.sign(x)*(woman?.19:.202);
          x+=(x-center)*.127*bias+Math.sign(x)*.005*bias;
          z+=(z+.005)*.111*bias;
          t+=(1-t)*bias;
        }
        if(bag&&z<0)ao*=1-.224*saturate((.175-abs(x))/.056);
        if(bag&&z>0)ao*=1-.085*Math.exp(-(((abs(x)-.114)/.034)**2));
      } else if(part===1&&index<2){
        dye=rgb(id===1||id===10?'#f5f9ff':id===2||id===9?'#708191':'#d3e1ea');
        ao*=id===1?1.6:1.06;
      } else if(index===3){
        dye=rgb(part===1?'#dee5e8':id===20?'#dcffff':id===7?'#b8ffac':'#c7e2ff');
        ao*=part===1?1.13:id===20?5.8:1.65;
      } else if(index===2){
        dye=rgb(part===0?(id===4?'#f2f9ff':id===8?'#ffd78a':id===12?'#6aaaa1':'#ae5754'):'#dfebef');
        ao*=part===0?1.23:1.17;
        if(part===1&&y<.825){
          // Four-way skinning across the centreline keeps the skirt one
          // continuous textile through a stride, including high knee lift.
          const h=saturate((y-.626)/.21),left=saturate(.5+x/.15);
          skirtFold.push([n,left*left*(3-2*left),h*h*(3-2*h)]);
          z*=1+.109*(1-h);x*=1+.013*(1-h);
        }
      } else if(index===4) {
        dye=rgb(id===3?'#c2def8':'#fff9ec');ao*=1.85;
      }
      if(longSleeve&&part===0&&y>1.46)y=1.46+(y-1.46)*.54;
      pos.push(x,y,z);col.push(dye.r*ao,dye.g*ao,dye.b*ao);uv.push(u,v);
      boneIndex.push(b);otherBone[n]=aux;weight[n]=t;
    }
    for(let i=1+11*slot;i<data.length;i++)indices.push(first+data[i]);
  }
  function torso() {
    const width=(woman?.92:1)*(senior?1.09:1);
    const bottom=office||cut==='polo'?.979:.884;
    joint=0;
    if(!near)loft(dress?top:pants,[[.82,.095*width,.068,0,0,.75],[.855,.147*width,.088,0,0,.87],
      [.888,.158*width,.112,-.003],[.959,.155*width,.104,0],[1.01,.14*width,.098,0]],N,.81);
    joint=1;
    const neck=woman?.047:.054;
    const throat=boneIndex.length;
    // A single continuous surface from the opening in the shirt to the
    // jaw. The fitted suit is closed, so no chest skin goes under its tie.
    const suit=cutIndex===4,blouse=cutIndex===2,open=cutIndex===3;
    loft(skin,softer([
      [suit?1.401:1.316,neck+.025,suit?.055:blouse?.089:.075,-.005,0,.7],
      [suit?1.408:1.36,neck+.025,suit?.055:blouse?.085:.076,-.005,0,.773],
      [suit?1.414:1.389,neck+.021,suit?.055:blouse?.074:open?.068:.063,-.004,0,.838],
      [1.421,neck+.013,blouse?.058:.061,-.005,0,.871],
      [1.439,neck+(open?.01:.006),blouse?.053:.059,-.006,0,.88],
      [1.46,neck+.001,neck+.003,-.007,0,.876],
      [1.482,neck,neck+.002,-.009,0,.858],[1.507,neck,neck+.001,-.01,0,.813],
      [1.529,neck-.003,.046,-.012,0,.756],[1.542,neck-.008,.041,-.011,0,.688]]),
      hero?32:near?20:7,1,(x,y,z,c,l,j,a)=>{
        const tendon=Math.exp(-(((abs(a>Math.PI?a-TAU:a)-(.46+8*(y-1.42)))/.206)**2));
        const softShadow=1-.168*Math.exp(-(((y-1.493)/.029)**2))*max(0,cos(a))
          -.083*saturate((1.437-y)/.034);
        vert(x,y,z+.00145*tendon,c,l*(1+.058*tendon)*softShadow);
      });
    blend(throat,2,1.449,1.515);
    if(near){
      outfit(cutIndex);outfit(office||longSleeve?6:5);
      if(open){
        // A cotton undershirt, visible only inside the open collar.
        const under=officer?'#dae6f0':'#e4e5e1';
        loft(under,[[1.295,.073,.095,-.004,0,.72],[1.351,.077,.088,-.004,0,.78],
          [1.387,.077,.084,-.005,0,.79],[1.393,.076,.083,-.005,0,.9],
          [1.396,.071,.079,-.005,0,.87],[1.394,.066,.071,-.007,0,.76]],
          28,1,(x,y,z,c,l,j,a)=>vert(x,y+.019*sin(a)**2,z,c,l));
      }
      if(!longSleeve) {
        // A fine ribbed binding follows the round neckline. The collar
        // traces the yoke in front and rises to just below the nape.
        const radius=woman?.054:.06;
        knit=true;
        loft(top,[[1.431,radius+.033,.097,0,0,.88],[1.439,radius+.025,.092,0,0,.91],
          [1.444,radius+.023,.088,0,0,.75],[1.451,radius+.02,.084,0,0,1],
          [1.456,radius+.009,.072,0,0,.9],[1.455,radius,.066,-.004,0,.69],
          [1.441,radius-.003,.057,-.004,0,.64]],hero?44:22,1,(x,y,z,c,l,j,a)=>{
            const v=cos(a);
            const rise=woman?.009:0;
            vert(x,y+rise-.039*max(0,v)+.008*max(0,-v),z,c,l);
          });
        knit=false;
      }
      if(id===4) {
        box('#265853',.091,1.302,.132,.039,.013,.004,.002);
        oval(gold,.065,1.302,.137,.006,.006,.002,8);
        box('#efe4d2',.1,1.304,.137,.019,.0015,.001,.0003);
        box('#efe4d2',.096,1.298,.137,.016,.001,.001,.0003);
      }
      if(officer)for(let s of rotations){
        box(accent,s*.166,1.419,-.006,.049,.009,.034);
        box(metal,s*.155,1.428,-.006,.004,.004,.03);
        box(accent,s*.085,1.309,.123,.037,.013,.005);
        box(metal,s*.085,1.312,.13,.025,.003,.002);
        box(ink,s*.157,.945,.022,.028,.052,.05);
      }
    }else{
      // One inexpensive silhouette for distant sidewalks. Keep the same
      // palette and garment length to minimise the change at the LOD seam.
      const chest=woman?.134:.121;
      loft(distantTop,[[bottom,.175*width,.127],[1.126,.155*width,.108],
        [1.308,.173*width,chest],[1.38,.189*width,.089],[1.457,.062,.055]],8,.87);
      if(officer){
        for(let s of rotations)box(accent,s*.155,1.414,0,.045,.012,.039);
        loft(ink,[[.937,.173,.115],[.98,.17,.111]],8,.73);
      }
      if(bag||rider)loft(accent,[[.94,.153,.088,-.182],[1.306,.153,.084,-.177],[1.381,.112,.072,-.155]],6,.52);
      if(cutIndex===2)loft('#35393c',[[.562,.201,.161],[.894,.179,.127],[.98,.143,.103]],8);
      if(cut==='apron')loft(accent,[[.736,.185,.15],[1.279,.171,.142]],7);
      return;
    }
    if(cut==='apron') {
      // Bib, matching waist ties and a deep lined front pocket.
      const start=boneIndex.length;
      loft(accent,[[.742,.193,.17,0,0,.74],[.755,.192,.169,0,0,.86],
        [.85,.188,.165,0,0,.91],[.949,.177,.151],[1.034,.168,.145],
        [1.062,.166,.143]],hero?28:16,.71);
      blend(start,0,1.08,.92);
      for(let n=start;n<boneIndex.length;n++){
        if(pos[3*n+1]>.883)continue;
        boneIndex[n]=0;otherBone[n]=pos[n*3]>0?10:4;
        weight[n]=saturate((.879-pos[n*3+1])/.161);
      }
      loft(accent,[[1.012,.16,.03,.135],[1.074,.158,.033,.132],
        [1.162,.135,.026,.139],[1.263,.112,.025,.138],[1.281,.11,.023,.137]],16,.54);
      box('#385243',0,.962,.162,.093,.057,.012);
      box('#7d986e',0,1.012,.175,.092,.002,.002);
      for(let s of rotations) cord(accent,.016,[[s*.101,1.239,.148],[s*.102,1.35,.123],
        [s*.095,1.414,.081],[s*.096,1.447,.033],[s*.094,1.452,-.025],[s*.082,1.402,-.08],[s*.071,1.243,-.114]],8,.57);
      box(cream,0,1.207,.168,.044,.018,.004);
      box(accent,0,1.208,.174,.028,.003,.002);
    }
    if(rider) {
      box('#303c48',0,1.16,-.266,.204,.202,.156,.023);
      box(top,0,1.18,-.272,.209,.171,.161,.017);
      box('#313d49',0,1.287,-.272,.215,.017,.169);
      box(cream,0,1.149,-.44,.111,.023,.006);
      for(let s of rotations) cord(ink,.026,[[s*.11,1.018,-.19],[s*.172,1.131,.036],
        [s*.123,1.38,.099],[s*.134,1.431,.005],[s*.132,1.351,-.156]],6);
    }
    if(!bag) return;

    // Mountain daypack. Curved straps sit over both shoulders. The viewer
    // usually walks behind the player so the back carries the fine details.
    canvasPack=true;
    const base=id===0?'#234846':id===13?'#854c36':'#753e30';
    const shadow=id===0?'#172a2c':id===13?'#4c302a':'#4c302b';
    const piping=id===0?'#325957':id===13?'#a56947':'#894f39';
    for(let s of rotations) {
      const fit=woman?.008:0;
      cord(shadow,.025,[[s*.142,.976,-.161],[s*.166,1.078,-.024],[s*.16,1.128,.036],
        [s*.149,1.193,.081],[s*.123,1.25,.124+fit],[s*.116,1.293,.126+fit],
        [s*.109,1.364,.108+fit],[s*.111,1.408,.078+fit],
        [s*.114,1.438,.035+fit],[s*.113,1.443,-.026],[s*.111,1.414,-.085],
        [s*.118,1.344,-.15]],hero?10:6,.48);
      if(hero) {
        cord(base,.019,[[s*.15,1.192,.091],[s*.123,1.251,.132+fit],[s*.116,1.295,.135+fit],
          [s*.109,1.368,.115+fit],[s*.111,1.412,.084+fit],[s*.114,1.445,.037+fit],
          [s*.113,1.451,-.027],[s*.111,1.421,-.09],[s*.118,1.334,-.151]],8,.45);
        box(shadow,s*.128,1.237,.131+fit,.025,.015,.007);
        box(brass,s*.128,1.239,.139+fit,.019,.004,.002);
      }
    }
    // The padded back and sides, under a lighter outer shell.
    loft(shadow,softer([[.936,.114,.057,-.18],[.957,.145,.077,-.186],
      [1.025,.159,.084,-.182],[1.285,.158,.083,-.178],[1.355,.143,.079,-.171],
      [1.397,.101,.058,-.171],[1.409,.055,.045,-.167]]),hero?26:10,.49);
    loft(base,softer([[.938,.138,.058,-.229,0,.68],[.977,.157,.074,-.223,0,.79],
      [1.035,.162,.076,-.222,0,.84],[1.142,.16,.073,-.221,0,.76],
      [1.193,.159,.073,-.221,0,.67],[1.23,.158,.074,-.221,0,.95],
      [1.283,.155,.075,-.22],[1.319,.146,.071,-.213,0,1.08],
      [1.362,.122,.062,-.204,0,.91],[1.384,.092,.052,-.199,0,.82],
      [1.391,.067,.033,-.19,0,.76]]),hero?32:10,.58,(x,y,z,c,l,j,a)=>{
        const seam=Math.exp(-(((y-1.24)/.126)**2))*saturate((abs(x)-.054)/.081);
        const wrinkle=seam*.003*(sin(a*12+y*29)+sin(a*11-y*62));
        vert(x+sin(a)*wrinkle,y+wrinkle*.5,z+cos(a)*wrinkle,c,l+min(0,wrinkle*48));
      });
    loft(leather,softer([[.922,.127,.073,-.2,0,.52],[.936,.155,.09,-.206,0,.68],
      [.969,.163,.091,-.21,0,.96],[.986,.165,.092,-.21],
      [.993,.165,.092,-.21,0,.75],[.998,.166,.093,-.21,0,1.08],[1.002,.164,.09,-.21,0,.64]]),
      hero?32:10,.49);
    // Gusset and deep front pocket with a softly rolled top.
    loft(shadow,[[.984,.112,.023,-.293],[1.001,.138,.03,-.294],[1.17,.139,.031,-.294],
      [1.191,.116,.023,-.292]],hero?24:10,.45);
    loft(piping,softer([[.987,.105,.022,-.294,0,.58],[1.002,.13,.033,-.296,0,.86],
      [1.032,.132,.034,-.297,0,1.04],[1.081,.134,.035,-.297],
      [1.123,.134,.033,-.296,0,.88],[1.148,.133,.031,-.296,0,.62],
      [1.158,.134,.034,-.296,0,1.02],[1.175,.128,.032,-.295],
      [1.185,.109,.023,-.294,0,.94]]),hero?32:10,.42);
    box(shadow,0,1.149,-.327,.117,.006,.004);
    box(leather,.085,1.129,-.34,.008,.022,.004);
    cord(shadow,.012,[[-.062,1.38,-.159],[-.045,1.423,-.147],[0,1.431,-.147],
      [.045,1.423,-.147],[.062,1.38,-.159]],6);
    if(!hero) {
      box(leather,0,1.277,-.298,.043,.022,.004);
      canvasPack=false;
      return;
    }
    for(let j=-11;j<=11;j++){
      const x=j*.0096;
      cord('#859386',.00078,[[x-.003,1.134,-.33],[x+.003,1.134,-.33]],4);
      cord('#c9976d',.00096,[[x-.003,.984,-.302],[x+.003,.984,-.302]],4);
      for(let i=0;i<3;i++){
        const q=x+.0032*(i-1);
        cord('#9b9c85',.00067,[[q,1.147,-.332],[q+.0006,1.151,-.332]],4);
      }
    }
    const zip=[[-.162,1.146,-.206],[-.165,1.273,-.203],[-.151,1.337,-.202],
      [-.105,1.39,-.2],[-.055,1.402,-.19],[.057,1.402,-.19],[.105,1.39,-.2],
      [.151,1.337,-.202],[.165,1.273,-.203],[.162,1.146,-.206]];
    cord(shadow,.0055,zip);
    cord('#6a8582',.0024,zip.map(([x,y,z])=>[x*1.018,y+.003,z-.003]));
    for(let s of rotations) {
      cord(piping,.004,[[s*.146,.987,-.262],[s*.143,1.174,-.274],
        [s*.135,1.29,-.265],[s*.112,1.338,-.26],[s*.08,1.363,-.259],[s*.034,1.369,-.254]]);
      cord(shadow,.005,[[s*.129,1.01,-.315],[s*.134,1.161,-.311],
        [s*.109,1.187,-.31],[0,1.19,-.31]]);
      box(darkLeather,s*.166,1.192,-.208,.011,.017,.029);
      box(brass,s*.168,1.184,-.22,.013,.009,.014);
      box(base,s*.16,1.055,-.211,.035,.073,.064,.019);
      box(shadow,s*.161,1.111,-.212,.035,.011,.062);
      box(brass,s*.109,.969,-.3,.004,.004,.002);
      // Folded leather tabs with a brass grommet and saddle stitch.
      box(darkLeather,s*.093,1.211,-.292,.016,.041,.005,.004);
      box(leather,s*.093,1.214,-.297,.014,.036,.003,.003);
      oval(brass,s*.093,1.234,-.302,.0045,.0045,.002,8);
      box(shadow,s*.093,1.201,-.303,.017,.012,.004,.003);
      box(brass,s*.093,1.201,-.307,.012,.003,.002,.001);
      for(let j=0;j<5;j++){
        const y=1.22+j*.005;
        cord('#c29468',.00065,[[s*.103,y,-.301],[s*.103,y+.003,-.301]],4);
      }
    }
    oval(brass,.085,1.146,-.338,.009,.01,.006);
    canvasPack=false;
    // Thermos with metal rim and coloured cap.
    loft('#badbd5',[[1.1,.035,.037,-.2,.163],[1.199,.035,.037,-.2,.163],
      [1.21,.022,.023,-.2,.163]],10);
    loft(metal,[[1.208,.024,.024,-.2,.163],[1.225,.025,.025,-.2,.163]],10);
    loft('#da7b39',[[1.222,.026,.026,-.2,.163],[1.242,.026,.026,-.2,.163],
      [1.247,.023,.023,-.2,.163]],10);
    // Stamped mountain crest on a small hand-stitched leather patch.
    canvasPack=true;
    box(darkLeather,0,1.279,-.293,.046,.028,.005,.004,16);
    box('#ae7950',0,1.279,-.299,.044,.026,.002,.002,16);
    oval(darkLeather,-.014,1.286,-.302,.006,.006,.001,10);
    cord(darkLeather,.00188,[[-.027,1.269,-.302],[-.015,1.279,-.302],
      [-.005,1.273,-.302],[.008,1.29,-.302],[.028,1.269,-.302]],6);
    for(let s of rotations)for(let j=-5;j<=5;j++){
      const x=j*.0071;
      cord('#e2b480',.00061,[[x-.002,1.279+s*.022,-.3015],[x+.002,1.279+s*.022,-.3015]],4);
    }
    box(shadow,0,1.041,-.331,.042,.009,.002,.001);
    box('#c9ac8d',-.014,1.041,-.334,.012,.0016,.001,.0005);
    box('#8fa599',.013,1.041,-.334,.011,.0016,.001,.0005);
    canvasPack=false;
    // Little panda keyring.
    joint=21;
    cord(gold,.003,[[-.113,1.177,-.318],[-.13,1.151,-.343],[-.132,1.137,-.35]]);
    oval(cream,-.132,1.113,-.359,.033,.029,.021,10);
    for(let s of rotations) {
      oval(ink,-.132+s*.025,1.136,-.358,.011,.011,.009,6);
      oval(ink,-.132+s*.014,1.113,-.378,.008,.01,.004,7,-s*.44);
      oval(cream,-.132+s*.012,1.114,-.382,.0025,.0025,.0015,5);
    }
    oval(ink,-.132,1.104,-.381,.004,.003,.003,5);
    canvasPack=false;
  }
  function limbs(s,i) {
    const x=s*.094;
    const width=woman?.9:1;
    const kneeSkin=cutIndex===2;
    const leg=kneeSkin?skin:cutIndex===4?'#373940':cutIndex===3?'#485365':'#3f5871';
    const calf=kneeSkin?.049:.06*width,cuff=kneeSkin?.033:.056*width;
    const thighR=kneeSkin?.059:.074*width;
    const start=boneIndex.length;
    joint=i;
    if(near&&cutIndex===2) {
      loft(skin,[[.08,.03,.038,0,x],[.149,.034,.038,-.005,x],[.26,.044,.053,-.016,x],
        [.358,.053,.064,-.013,x],[.413,.051,.057,-.006,x],
        [.476,.048,.055,.005,x],[.505,.05,.057,.008,x],[.544,.054,.061,.005,x],
        [.585,.056,.061,.003,x],[.613,.05,.056,-.003,x,.78],
        [.655,.038,.048,-.008,x,.58]],hero?18:10);
      blend(start,i+1,.588,.399);
    }
    if(!near){
      loft(leg,[[.085,cuff,cuff+.009,0,x],[.358,calf+.004,calf+.019,-.009,x],
        [.468,thighR,thighR+.008,0,x],[.52,thighR,thighR+.009,0,x],
        [.78,.085,.104,0,x],[.912,.072,.095,0,x*.905]],6);
      blend(start,i+1,.588,.399);blend(start,0,.77,.914);
      joint=i+2;
      loft(longSleeve?'#352e2c':shoe,[[.008,.058,.131,.044,x],
        [.056,.061,.131,.044,x],[.117,.048,.066,0,x]],6,.62);
    }
    // Sleeves overlap both the shoulder joint and the upper-arm skin.
    const sx=s*(woman?.184:.194), ex=s*.224;
    const ar=woman?.043:.049, wr=woman?.025:.029;
    joint=i+3;
    if(near) {
      // Forearms, wrists and fingers share one continuous MakeHuman skin.
      // The left hand is reflected with reversed winding for the right arm.
      const data=forearms[(woman?2:0)+(hero?0:1)],first=boneIndex.length;
      const finger=s<0?16:17,tip=finger+6,knuckle=woman?.748:.74,end=woman?.707:.694;
      for(let n=0;n<data[0];n++){
        const j=n*4+1,y=data[j+1]/1e4;
        const hide=longSleeve?saturate((y-.823)/.051):0;
        const narrow=.34*saturate((y-1.146)/.095);
        const x=mix(mix(data[j]/1e4,woman?.186:.195,narrow),woman?.204:.221,.82*hide);
        let z=mix(mix(data[j+2]/1e4,-.004,narrow*.67),-.004,.82*hide);
        const thumb=z>.038&&y<.824&&y>knuckle-.012&&x<(woman?.199:.211);
        if(!thumb)z*=1-.206*saturate((knuckle-y)/.081);
        let other=i+4,bias=0;
        joint=i+3;
        if(thumb){joint=i+5;other=s<0?24:25;bias=saturate((z-.038)/.014);}
        else if(y>1.015)bias=saturate((1.153-y)/.131);
        else if(y>.791){joint=i+4;other=i+5;bias=saturate((.864-y)/.061)}
        else if(y>end+.018||thumb){joint=i+5;other=finger;bias=thumb?0:saturate((knuckle+.021-y)/.04)}
        else {joint=finger;other=tip;bias=saturate((end+.018-y)/.03)}
        const ao=data[j+3]/4096*(1-.24*saturate((y-1.151)/.069));
        vert(s*x,y,z,skin,ao);
        const v=boneIndex.length-1;
        const warmth=.125*Math.exp(-(((y-1.088)/.038)**2))+.1*saturate((.817-y)/.068);
        col[v*3+1]*=1-warmth;col[v*3+2]*=1-.72*warmth;
        otherBone[v]=other;weight[v]=bias*bias*(3-2*bias);
      }
      for(let j=data[0]*4+1;j<data.length;j+=3)
        indices.push(first+data[j],first+data[j+(s<0?2:1)],first+data[j+(s<0?1:2)]);
      joint=i+3;
      if(!longSleeve){
        // The underside of a moving sleeve can expose the top boundary
        // of the cropped forearm. Continue the biceps inside the sleeve.
        const ax=s*(woman?.202:.217),f=woman?.92:1;
        loft(skin,[[1.164,.011*f,.015*f,-.003,ax,.9],
          [1.19,.019*f,.024*f,-.005,ax-s*.007,.95],
          [1.223,.028*f,.033*f,-.005,ax-s*.011,.89],
          [1.275,.035*f,.041*f,-.003,ax-s*.018,.73],
          [1.32,.03*f,.036*f,-.002,ax-s*.023,.64],
          [1.359,.026*f,.03*f,0,ax-s*.033,.52]],hero?19:9);
      }
    } else {
      loft(longSleeve?distantTop:skin,[[1.066,ar*.88,ar,0,ex],[1.265,.052,.058,0,sx]],5);
      loft(distantTop,[[1.19,.056,.06,0,ex],[1.346,.061,.059,0,sx],[1.412,.036,.044,0,sx-s*.024]],6);
    }
    joint=i+4;
    if(near) {
      if (!longSleeve&&s===1&&(hero||office||sport)) {
        const cx=woman?.209:.225;
        const wr=woman?.024:.027;
        loft(ink,[[.85,wr,.034,0,cx],[.855,wr+.001,.036,0,cx],[.876,wr+.001,.036,0,cx],[.88,wr,.034,0,cx]],14);
        box('#3d4348',cx+wr,.866,.003,.006,.02,.017,.005);
        box('#203b42',cx+wr+.005,.866,.003,.002,.017,.015,.002);
        if(hero) box('#7eceb5',cx+wr+.008,.868,0,.001,.002,.01,.001);
      }
    } else {
      if(longSleeve)loft(distantTop,[[.831,.036,.042,0,ex],[1.088,.05,.059,0,ex]],5);
      loft(skin,[[.71,.022,.028,.005,ex],[.86,wr,.035,0,ex],
        [1.046,ar,ar,0,ex],[1.114,ar*.78,ar*.8,0,ex]],5);
    }
  }

  torso();
  if(!near||!useNewHead)facialFeatures();
  limbs(-1,4);
  limbs(1,10);

  const g=new THREE.BufferGeometry();
  const count=boneIndex.length,bi=new Uint8Array(count*4),bw=new Uint8Array(count*4);
  for(let j=0;j<count;j++) {
    const b=boneIndex[j],k=3*j;
    if(b===2||b===3||b===18||b===19||b===20) {
      // Slightly broader jaw for men; preserve the line of the nape.
      pos[k]*=woman?.925:.91;
      pos[k+1]=1.534+(pos[k+1]-1.534)*.90;
      pos[k+2]*=.91;
    }
    const second=Math.round((weight[j]||0)*255);
    bi[4*j]=b; bw[4*j]=255-second;
    bi[4*j+1]=otherBone[j]||0; bw[4*j+1]=second;
  }
  for(const [n,l,p] of skirtFold) {
    const i=4*n,hip=Math.round(255*p),left=Math.round((255-hip)*l);
    bi[i]=4;bi[i+1]=10;bi[i+2]=0;
    bw[i]=255-hip-left;bw[i+1]=left;bw[i+2]=hip;
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  if(near) {
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const mask=new Float32Array(count);
    for(let n=0;n<count;n++)mask[n]=clothing[n]||0;
    g.setAttribute('clothing',new THREE.BufferAttribute(mask,1));
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(bi,4));
  g.setAttribute('skinWeight',new THREE.BufferAttribute(bw,4,true));
  g.setIndex(indices);
  g.computeVertexNormals();
  const normals=g.attributes.normal.array;
  for(const [a,b] of sameNormals)for(let k=0;k<3;k++)normals[3*a+k]+=normals[3*b+k];
  for(const [a,b] of sameNormals)for(let k=0;k<3;k++)normals[3*b+k]=normals[3*a+k];
  if(sameNormals.length)g.normalizeNormals();
  cache.set(key,g);
  return g;
}

const states=new WeakMap();
let serial=0;
export function recolorPerson(person,hueIndex=0){
  const state=states.get(person);
  if(state)state.body.material=dyedSurface(abs(hueIndex|0)%dyes.length);
  return person;
}
export function createPerson(variant=0,hero=false) {
  const id=abs(Math.trunc(variant)||0)%looks.length;
  const group=new THREE.Group();
  const localRig=rest.map(row=>row.slice());
  if(looks[id][8]){
    for(const [j,x,y] of [[7,.165,1.361],[8,.203,1.089],[9,.208,.778],[16,.208,.748],[22,.192,.707],[24,.194,.796]])
      for(const s of rotations) {
        const n=j+(s>0?(j>=16?1:6):0);
        localRig[n][1]=s*x;localRig[n][2]=y;
      }
  }
  const bones=localRig.map((r,i)=>{
    const bone=new THREE.Bone();
    bone.name=names[i];
    const p=r[0]<0?[0,0,0,0]:localRig[r[0]];
    bone.position.set(r[1]-p[1],r[2]-p[2],r[3]-p[3]);
    return bone;
  });
  bones[3].position.y=1.596-rest[2][2];
  rest.forEach(([p],i)=>(p<0?group:bones[p]).add(bones[i]));
  group.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(bones);
  let body;
  function mesh(detail) {
    const m=new THREE.SkinnedMesh(geometry(id,detail),detail?portraitSurface():material);
    if(detail)body=m;
    m.name=detail===2?'Player':detail===1?'Citizen':'Citizen_LOD';
    m.bind(skeleton,new THREE.Matrix4());
    m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.86,0),1.19);
    m.castShadow=detail!==0;
    m.receiveShadow=true;
    return m;
  }
  let head=null;
  if(useNewHead){
    head=createHead(id,hero);
    bones[2].add(head);
  }
  if(hero) group.add(mesh(2));
  else {
    const lod=new THREE.LOD();
    const low=mesh(0);
    low.visible=false;
    lod.addLevel(mesh(1),0);
    lod.addLevel(low,14,.12);
    group.add(lod);
    if(head) {
      // Evaluate the distance before traversing the skeleton. The low model
      // already includes a tiny proxy head, so only one head is visible.
      lod.update=function(camera){
        THREE.LOD.prototype.update.call(this,camera);
        head.visible=!low.visible;
      };
      group.remove(bones[0]);group.add(bones[0]);
    }
  }
  group.scale.setScalar(looks[id][6]);
  const seed=hero?0:((++serial*1.61803398875)%1)*TAU;
  states.set(group,{body,bones,head,last:null,seed,id,phase:seed/TAU,weight:0,run:0,sit:0,talk:0,hold:0});
  Object.defineProperties(group.userData,{
    hand:{value:bones[9],enumerable:false},
    headBone:{value:bones[2],enumerable:false},
    skeleton:{value:skeleton,enumerable:false}
  });
  group.userData.variant=id;
  animatePerson(group,0);
  return group;
}

function legPose(bones,i,p,w,run,dy,sit,contact,step) {
  // A planted ankle translates back in the body's frame. On the return
  // swing it travels in a raised arc. Analytic knee IK prevents rigid legs.
  const strike=mix(-.183,.162,run),toeOff=.495+.245*run;
  let z,clearance=0,target;
  if (p<contact) {
    const u=p/contact, toe=saturate((u-.66)/.34), heel=saturate((.24-u)/.24);
    z=step*(1-2*u);
    target=toeOff*toe*toe+strike*heel;
  } else {
    const u=(p-contact)/(1-contact),center=sin(u*Math.PI);
    z=-step*cos(u*Math.PI)-step*(1-contact)/contact*u*(1-u)*(1-2*u);
    target=mix(toeOff,strike,u)+(.221+.421*run)*sin(u*TAU);
    clearance=(.059+.179*run)*center*(1.28-.7*u);
  }
  // Roll over the heel on contact, and over the toe before leaving the
  // ground. The shoe's sole stays at floor level throughout the stance.
  const lift=clearance+(target<0?-.071:.197)*sin(target)+.097*(cos(target)-1);
  const h=max(.3,hip-ankle+dy-w*lift);
  z*=w;
  const l1=hip-knee,l2=knee-ankle,d=min(l1+l2,sqrt(h*h+z*z));
  const beta=acos(min(1,max(-1,(d*d-l1*l1-l2*l2)/(2*l1*l2))));
  const alpha=-atan2(z,h)-atan2(l2*sin(beta),l1+l2*cos(beta));
  bones[i].rotation.x=mix(alpha,-1.529,sit);
  bones[i].rotation.z=(i===4?-1:1)*(-.051*w+.037*sit);
  bones[i+1].rotation.x=mix(beta,1.529,sit);
  bones[i+2].rotation.x=mix(w*target-alpha-beta,0,sit);
  bones[i+2].rotation.y=(i===4?-1:1)*.06*(1-w);
}

export function animatePerson(group,time,speed=0,action='') {
  const state=states.get(group);
  if (!state) return;
  const {bones:b,seed}=state;
  if(state.head?.visible)updateHead(state.head,time,speed,action);
  const dt=state.last===null?.04:max(0,min(.16,time-state.last));
  state.last=time;
  if(state.action!==action){state.action=action;state.started=time;}
  const ease=1-Math.exp(-14*dt);
  const forward=min(6.5,abs(speed)),walk=saturate(forward/1.3);
  state.run=mix(state.run,saturate((forward-2.77)/2.75),ease);
  const run=state.run;
  state.sit=mix(state.sit,action==='sit'?1:0,ease);
  state.talk=mix(state.talk,action==='talk'?1:0,ease);
  state.hold=mix(state.hold,action==='carry'?1:0,ease);
  state.weight=mix(state.weight,walk,ease);
  const {sit,talk,hold}=state,w=state.weight*(1-sit);
  const stride=saturate((forward-1.25)/1.52);
  const cadence=mix(.91+.607*stride,1.832,run);
  const stepSize=mix(.288+.066*stride,.414,run);
  const contact=min(.579,max(.249,2*stepSize*cadence/max(forward,1.1)));
  state.phase=(state.phase+dt*cadence*walk)%1;
  const p=state.phase,a=p*TAU;
  const clock=time+seed, breath=sin(clock*2.41),shift=sin(clock*1.34);
  const step=cos(a+.035),older=state.id===5||state.id===6;
  const dy=w*mix(-.031-.01*stride-(.024+.007*stride)*cos(a*2),-.049-.057*cos(2*(a-.45)),run);
  b[0].position.y=hip+mix(dy,-.388,sit);
  b[0].position.x=w*sin(a+.266)*.018+(1-w)*.011*shift;
  b[0].rotation.y=-.064*w*step;
  b[1].rotation.set(.017+.036*w+.132*run*w+breath*.009+.062*sit+(older?.078:0),
    step*(.145+.075*run)*w+.025*shift*(1-w),-.025*w*sin(a)-.012*shift*(1-w));
  b[2].rotation.set(-.012-.103*run*w+breath*.01+.056*talk*sin(clock*5.8)+.04*sit,
    -.115*w*step+(1-w)*(.083*sin(clock*.83)+.056*sin(clock*.55)),
    -.021*sin(clock*1.35)+.034*talk*sin(clock*2.95));
  const blink=(time+seed)%(3.49+seed*.27);
  b[3].scale.y=1-.958*saturate(1-abs(blink-2.78)/.081);
  const phrase=saturate(.63+.86*sin(clock*2.38)+.29*sin(clock*4.81));
  const vowel=talk*phrase*saturate(.46+.41*sin(21*clock)+.232*sin(34.11*clock));
  b[18].position.y=rest[18][2]-rest[2][2]-.0107*vowel;
  b[19].position.y=rest[19][2]-rest[2][2]+talk*(.0013+.0018*sin(clock*4.1));
  b[20].position.x=.00072*(sin(clock*.8)+.32*sin(clock*2.71));
  b[21].rotation.set(.22*w*(1+sin(2*a+.23)),0,.31*w*cos(a+.42)+.037*sin(clock*2.41));
  legPose(b,4,(p+.5)%1,w,run,dy,sit,contact,stepSize);
  legPose(b,10,p,w,run,dy,sit,contact,stepSize);
  for(let i=0;i<2;i++) {
    const s=i===0?-1:1,j=7+i*6;
    const armStep=s*(step-.18*sin(a));
    const gest=talk*(s<0?1:.31)*(.62+.38*sin(clock*3.1+s));
    const carry=s===-1?hold:0;
    const shoulder=.089+w*((.305+.318*run)*armStep+.033*run)+.021*breath-.24*gest;
    const bend=-.192-w*(.207+.761*run-.097*armStep)-1.14*gest;
    b[j].rotation.set(mix(mix(shoulder,-.33,sit),-.211,carry),-s*.068,
      s*(.029+.066*w+.073*gest-.018*sit+.011*shift));
    b[j+1].rotation.set(mix(mix(bend,-.88,sit),-1.282,carry),
      s*(.108+run*w*.16+gest*.45),-s*(.051+.052*w+.073*sit));
    b[j+2].rotation.set(.082*gest,s*.05,-s*.025);
    b[16+i].rotation.z=-s*(.046+.215*w+.29*carry);
    b[22+i].rotation.z=-s*(.068+.42*w+.45*carry);
    b[24+i].rotation.x=.223+.227*w-.074*carry;
  }
  // Wind-up, contact and recovery are all timed from the action edge so a
  // held input produces one clean motion irrespective of the frame rate.
  const elapsed=max(0,time-state.started);
  if(action==='punch'&&elapsed<.31){
    const fraction=elapsed/.31;
    const guard=min(1,fraction*4.7,(1-fraction)*3.3);
    const thrust=saturate(1-abs(fraction-.477)/.416);
    const reach=thrust*thrust*(3-2*thrust);
    b[1].rotation.x+=.176*reach;
    b[1].rotation.y+=.45*reach-.166*guard;
    b[1].rotation.z-=.074*reach;
    b[2].rotation.y-=.24*reach;
    b[7].rotation.x=mix(b[7].rotation.x,.42-2.065*reach,guard);
    b[7].rotation.z=mix(b[7].rotation.z,-.34+.426*reach,guard);
    b[8].rotation.x=mix(b[8].rotation.x,-1.82+1.714*reach,guard);
    b[8].rotation.z=mix(b[8].rotation.z,.092,guard);
    b[13].rotation.x=mix(b[13].rotation.x,-.22,guard);
    b[14].rotation.x=mix(b[14].rotation.x,-1.98,guard);
    b[14].rotation.y=-.29*guard;
    b[16].rotation.z=mix(b[16].rotation.z,.982,guard);
    b[17].rotation.z=mix(b[17].rotation.z,-.94,guard);
    b[22].rotation.z=mix(b[22].rotation.z,1.417,guard);
    b[23].rotation.z=mix(b[23].rotation.z,-1.37,guard);
    b[24].rotation.x=mix(b[24].rotation.x,.917,guard);
    b[25].rotation.x=mix(b[25].rotation.x,.89,guard);
  }else if(action==='hurt'){
    const recoil=Math.sin(saturate(elapsed/.421)**.63*Math.PI);
    b[1].rotation.x-=.349*recoil;
    b[1].rotation.z-=.133*recoil;
    b[2].rotation.x-=.238*recoil;
    b[2].rotation.y+=.226*recoil;
    for(let i=0;i<2;i++){
      b[7+i*6].rotation.z+=(i===0?-1:1)*.444*recoil;
      b[8+i*6].rotation.x-=.688*recoil;
    }
  }
}
