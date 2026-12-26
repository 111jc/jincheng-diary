// 锦城的街巷。远处保留整栋楼和窗灯，进入街区才建造店面、雨棚和阳台。
import * as THREE from 'three';
import cityLight from './assets/buildings/urban_street_01.webp';
import concreteURL from './assets/buildings/concrete_wall_007.webp';
import panelsURL from './assets/buildings/exterior_wall_cladding_03.webp';
import planksURL from './assets/buildings/dark_wooden_planks.webp';
import oakURL from './assets/buildings/wood_table_001.webp';
import {maps} from './nature.js';

// File URLs are replaced by embedded data URLs by the offline build. No game
// frame invokes a network fetch and all districts share the same uploads.
const photos={};
let loaded;
export function loadBuildingMaterials(){
  if(loaded)return loaded;
  const library={sky:cityLight,stone:concreteURL,siding:panelsURL,wood:planksURL,oak:oakURL};
  loaded=Promise.all(Object.entries(library).map(([key,src])=>new Promise((resolve,reject)=>{
    const t=new THREE.TextureLoader().load(src,tex=>{
      if(key==='sky')setPanorama(tex.image);
      resolve();
    },undefined,reject);
    t.colorSpace=THREE.SRGBColorSpace;
    t.anisotropy=4;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    photos[key]=t;
  })));
  return loaded;
}
if(typeof document!=='undefined')loadBuildingMaterials();
export function buildingTimber(){return photos.oak?.image}

const swatches = new Map();
function rgb(hex) {
  if (!swatches.has(hex)) swatches.set(hex, new THREE.Color(hex).toArray());
  return swatches.get(hex);
}
const random = seed => () => ((seed = Math.imul(seed,1664525) + 1013904223 | 0) >>> 0) / 4294967296;
const choose = (a,r) => a[Math.floor(r() * a.length)];
const white = 0xffffff, steel = 0x5c6668, ivory = 0xfff2d6;
const solid = [.001,.001,.001,.001];
const pair = [-1,1];

// Emit indexed quads directly, with baked ambient occlusion along ledges.
class Batch {
  pos=[]; nor=[]; uv=[]; col=[]; ind=[];
  // One byte selects the surface treatment without splitting draw calls.
  finish=0; fx=[];
  quad(a,b,c,d,tint=white,uv=solid,below=1,above=1) {
    const idx=this.pos.length/3;
    this.pos.push(...a,...b,...c,...d);
    this.fx.push(this.finish,this.finish,this.finish,this.finish);
    const ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2], bx=d[0]-a[0], by=d[1]-a[1], bz=d[2]-a[2];
    const x=ay*bz-az*by, y=az*bx-ax*bz, z=ax*by-ay*bx, s=127/(Math.hypot(x,y,z)||1);
    const [r,g,bl]=rgb(tint);
    for(let i=0;i<4;i++){
      this.nor.push(Math.round(x*s),Math.round(y*s),Math.round(z*s));
      const k=255*(i<2?below:above);
      this.col.push(Math.round(r*k),Math.round(g*k),Math.round(bl*k));
    }
    const [u,v,U,V]=uv;
    this.uv.push(u,v,U,v,U,V,u,V);
    this.ind.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
  }
  front(x,y,z,w,h,tint=white,uv=solid,b=1,t=1) {
    const l=x-w/2,r=x+w/2,L=y-h/2,H=y+h/2;
    this.quad([l,L,z],[r,L,z],[r,H,z],[l,H,z],tint,uv,b,t);
  }
  side(sign,x,y,z,w,h,tint=white,uv=solid,b=1,t=1) {
    const l=z+sign*w/2,r=z-sign*w/2,L=y-h/2,H=y+h/2;
    this.quad([x,L,l],[x,L,r],[x,H,r],[x,H,l],tint,uv,b,t);
  }
  box(x,y,z,w,h,d,col,mask='fbrltu',uv=solid,bottom=1,top=1) {
    const l=x-w/2,r=x+w/2,L=y-h/2,H=y+h/2,F=z+d/2,B=z-d/2;
    if(mask.includes('f')) this.front(x,y,F,w,h,col,uv,bottom,top);
    if(mask.includes('b')) this.quad([r,L,B],[l,L,B],[l,H,B],[r,H,B],col,uv,bottom,top);
    if(mask.includes('l')) this.side(-1,l,y,z,d,h,col,uv,bottom,top);
    if(mask.includes('r')) this.side(1,r,y,z,d,h,col,uv,bottom,top);
    if(mask.includes('t')) this.quad([l,H,F],[r,H,F],[r,H,B],[l,H,B],col);
    if(mask.includes('u')) this.quad([l,L,B],[r,L,B],[r,L,F],[l,L,F],col,solid,.66,.66);
  }
  mesh(material,cast=false) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new THREE.Uint8BufferAttribute(this.col,3,true));
    g.setAttribute('normal',new THREE.Int8BufferAttribute(this.nor,3,true));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.setAttribute('finishCode',new THREE.Uint8BufferAttribute(this.fx,1));
    g.setIndex(this.ind);
    g.computeBoundingSphere();
    const m=new THREE.Mesh(g,material);
    m.castShadow=cast;
    m.receiveShadow=true;
    m.matrixAutoUpdate=false;
    return m;
  }
}

const illuminated=[];
let night=0;
const glassNight={value:0};
export function setBuildingNight(t) {
  night=THREE.MathUtils.clamp(t,0,1);
  glassNight.value=night;
  for(const {m,k} of illuminated) m.emissiveIntensity=k*night;
}
function canvas(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d',{alpha:false});
}
function texture(ctx,tile=false) {
  const map=new THREE.CanvasTexture(ctx.canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=tile?2:4;
  if(tile)map.wrapS=map.wrapT=THREE.RepeatWrapping;
  return map;
}
function material(map,emissiveMap,k) {
  const m=new THREE.MeshLambertMaterial({map,vertexColors:true,emissive:white,emissiveMap,emissiveIntensity:k*night});
  illuminated.push({m,k});
  return m;
}
let reflectedStreet;
function setPanorama(image) {
  const map=reflectionMap(),c=map.image.getContext('2d');
  const w=c.canvas.width,h=c.canvas.height;
  c.fillStyle='#696d70';c.fillRect(0,0,w,h);
  // Place the street horizon at v=.365, shared by windscreens and storefronts.
  c.drawImage(image,0,.135*h,w,h);
  map.needsUpdate=true;
}
export function reflectionMap(){
  if(reflectedStreet)return reflectedStreet;
  const c=canvas(2048,1024),r=random(6118);c.save();c.scale(2,4);
  fill(c,gradient(c,'#75b5d4','#f4f2dc',0,147),0,0,1024,256);
  for(let x=0;x<1024;x+=40){
    const y=63+r()*74;
    fill(c,choose(['#86a6b8','#e5dfce','#7a878a','#aea999','#98afaf'],r),x,y,40,170-y);
    for(let Y=y+3;Y<161;Y+=7){
      for(let X=x+2;X<x+36;X+=9)fill(c,r()>.37?'#263b4680':'#80b1c0',X,Y,7,4);
    }
    fill(c,choose(['#385f57','#a66045','#b18f58','#375672'],r),x,156,40,7);
    fill(c,'#293f48',x,163,40,7);
  }
  fill(c,gradient(c,'#9b9c95','#263743',170,95),0,170,1024,86);
  fill(c,'#efe0b7',0,203,1024,1);
  for(let x=29;x<1024;x+=79){
    fill(c,'#4a443d',x,125,3,51);
    for(let j=0;j<48;j++){
      const X=x+(r()-.5)*47,Y=119+r()*27;
      circle(c,choose(['#406535','#799644','#a4ae57','#456b4a'],r),X,Y,3+r()*8);
    }
  }
  c.restore();reflectedStreet=texture(c);reflectedStreet.wrapS=THREE.RepeatWrapping;
  return reflectedStreet;
}
// Facade masks and high-frequency detail are evaluated per fragment. World
// position randomises windows across floors, units and opposing walls.
const urbanUniforms=()=>({
  streetSky:{value:reflectionMap()},streetNight:glassNight,weathered:{value:photos.stone},
  wallPanels:{value:photos.siding},planks:{value:photos.wood},veneer:{value:photos.oak},worldSky:{value:maps.skyPic||reflectionMap()}
});
const windowGLSL=`
  uniform sampler2D streetSky,weathered,wallPanels,planks,veneer,worldSky;
  uniform float streetNight;
  vec3 skyColour(vec3 ray,float lod) {
    vec2 uvP=vec2(0.5+atan(ray.x,ray.z)*.15915494,.365+asin(clamp(ray.y,-1.,1.))*.31830989);
    vec3 environment=textureLod(streetSky,uvP,lod).rgb;
    float luma=dot(environment,vec3(.265,.658,.077));
    environment=mix(environment,vec3(luma),.18);
    return environment*mix(vec3(.84,.97,1.088),vec3(.041,.062,.133),streetNight);
  }
`;
const wallsheet=`
  vec2 tile=floor(vMapUv*4.);
  vec2 loc=fract(vMapUv*4.);
  float apt=fract(sin(dot(tile+floor(vUnit),vec2(12.9898,78.233)))*4176.967);
  vec2 other=vec2(floor(apt*4.),floor(fract(apt*29.)*4.));
  vec2 sampleUV=mix(vMapUv,.25*(loc+other),step(.005,vMapUv.y));
  vec2 dx=dFdx(vMapUv),dy=dFdy(vMapUv);
  vec4 sampledDiffuseColor=textureGrad(map,sampleUV,dx,dy);
  diffuseColor*=sampledDiffuseColor;
  vec4 lightAtlas=textureGrad(emissiveMap,sampleUV,dx,dy);
  float windowMask=lightAtlas.a*step(.005,vMapUv.y);
`;
const surfaceDetail=`
  vec3 eye=normalize(vViewPosition);
  vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
  float edge=1.-abs(dot(eye,normal));
  float fresnel=edge*edge*(.57+.29*edge);
  float finish=floor(vFinish+.5);
  vec2 rockUV=vPanel/3.75;
  float grit=texture2D(weathered,rockUV).r;
  float dirt=clamp((grit-.27)*1.52,-.42,.27);
  float stain=.79+.21*smoothstep(.06,.53,vLocal.y);
  if(finish<2.5){
    vec3 panel=texture2D(wallPanels,vPanel*.29).rgb;
    float value=finish>1.5?2.34*panel.r:1.;
    outgoingLight*=clamp(value+.75*dirt,.52,1.27)*stain;
  }else if(finish==3.||finish==4.) {
    float oak=finish==3.?texture2D(planks,vPanel*.39).r:texture2D(veneer,vPanel*.63).r;
    outgoingLight*=clamp(.22+2.58*sqrt(oak),.32,1.56)*stain;
  }else if(finish==5.) {
    vec3 sky=skyColour(ray,3.15);
    outgoingLight=outgoingLight*(.85+.22*dirt)+sky*(.088+.31*fresnel);
  }else if(finish==6.) {
    float weave=sin(1497.*vPanel.y)*.043+sin(1550.*vPanel.x)*.023;
    outgoingLight*=.98+dirt*.59+weave*clamp(1.-length(vViewPosition)*.085,0.,1.);
  }else if(finish==7.) {
    outgoingLight+=diffuseColor.rgb*(.37+streetNight*2.17);
  }else if(finish>7.5&&finish<15.5) {
    // Indirect warm ceiling light, wall bounce and local contact shading.
    float wood=finish==9.?texture2D(veneer,vPanel*.55).r:
               (finish==10.?texture2D(planks,vPanel*.42).r:.103);
    float grain=clamp(.22+2.5*sqrt(wood),.38,1.52);
    vec2 distanceToLight=fract(vLocal.xz/vec2(3.12,2.42)+.5)-.5;
    float pool=exp(-dot(distanceToLight,distanceToLight)*7.);
    float tx=finish==11.?clamp(.97+dirt*.76,.61,1.3):grain;
    float ambient=.61+.39*smoothstep(.0,.6,vLocal.y);
    float lit=(.37+.45*pool)*ambient;
    vec3 hue=finish==14.?vec3(.88,.97,1.):vec3(1.,.81,.635);
    vec3 diffuse=diffuseColor.rgb*tx;
    outgoingLight=mix(outgoingLight*tx,diffuse*hue*lit,.69+.27*streetNight);
    if(finish==12.)outgoingLight+=diffuse*.48;
    if(finish==13.)outgoingLight=diffuse*vec3(2.,1.74,1.34);
    if(finish==15.)outgoingLight=mix(outgoingLight,diffuseColor.rgb,.49);
  }else if(finish==16.) {
    vec2 materialCell=vec2(vLocal.x*5.42,vLocal.z*3.31);
    float ridge=.5+.5*cos(materialCell.x*6.283185);
    float joint=smoothstep(.0,.112,fract(materialCell.y));
    float closeUp=1.-smoothstep(35.,102.,length(vViewPosition));
    outgoingLight*=.84+dirt*.46+(.68*ridge*ridge-.29+.37*joint-.225)*closeUp;
  }else if(finish==17.) {
    outgoingLight+=streetNight*diffuseColor.rgb*.77;
  }
`;
function surfaceShader(m,street=false){
  m.customProgramCacheKey=()=>street?'street-cabinet-2':'street-facade-2';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,urbanUniforms());
    const varyings='varying vec3 vLocal; varying vec2 vUnit,vPanel; varying float vFinish;';
    s.vertexShader='attribute float finishCode;'+varyings+'\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vUnit=modelMatrix[3].xz+vec2(abs(normal.x)*.3,normal.z*2.);
      vLocal=position;
      vFinish=finishCode;
      vPanel=vec2(position.x*(normal.z+normal.y)-position.z*normal.x,position.y+position.z*normal.y);
    `);
    s.fragmentShader=varyings+'\n'+s.fragmentShader.replace('#include <common>','#include <common>\n'+windowGLSL);
    if(!street){
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',wallsheet)
        .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=lightAtlas.rgb;');
    }
    const glazing=street?'':`
      if(windowMask>.01){
        vec3 upperRay=normalize(vec3(ray.x,ray.y+.19+.025*apt,ray.z));
        vec3 sky=skyColour(upperRay,.56+apt*.37);
        float openSky=smoothstep(5.4,18.,vLocal.y)*.93;
        vec2 skyPos=vec2(fract(.44-atan(ray.z,ray.x)*.159155),clamp(.506+asin(max(0.,ray.y))*.31831,.512,.99));
        vec3 clouds=textureLod(worldSky,skyPos,.806).rgb*vec3(1.,1.21,1.48);
        sky=mix(sky,clouds*(1.-streetNight*.927),openSky);
        float haze=.175+.23*apt+.22*smoothstep(.0,.47,ray.y);
        vec3 baseGlass=outgoingLight*vec3(.74,.89,.98);
        vec3 re=mix(sky*vec3(.65,.75,.92),vec3(.126,.22,.266),.19);
        vec3 tinted=mix(baseGlass,re,min(.875,haze+fresnel)*(1.-.76*streetNight));
        tinted+=.22*streetNight*totalEmissiveRadiance;
        outgoingLight=mix(outgoingLight,tinted,windowMask);
      }
    `;
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',surfaceDetail+glazing+'\n#include <opaque_fragment>');
  };
}
let paneMaterial;
function glass(){
  if(paneMaterial)return paneMaterial;
  paneMaterial=new THREE.ShaderMaterial({
    uniforms:{...urbanUniforms(),...THREE.UniformsUtils.clone(THREE.UniformsLib.fog)},
    transparent:true,depthWrite:false,fog:true,
    vertexShader:`
      #include <common>
      #include <fog_pars_vertex>
      attribute float finishCode;
      varying float spill;
      varying vec3 n,p;
      varying vec2 pane;
      void main() {
        pane=uv;
        spill=finishCode;
        n=mat3(modelMatrix)*normal;
        p=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <common>
      #include <fog_pars_fragment>
      varying float spill;
      varying vec3 n,p;
      varying vec2 pane;
      ${windowGLSL}
      void main() {
        vec3 eye=normalize(cameraPosition-p);
        vec3 surface=normalize(n);
        vec3 ray=reflect(-eye,surface);
        float edge=1.-abs(dot(eye,surface));
        vec2 dirtUV=vec2(p.x*surface.z+p.z*surface.x,p.y);
        float grime=clamp((texture2D(weathered,dirtUV*.34).r-.27)*1.45,-.16,.27);
        vec3 colour=skyColour(ray,.58+grime*.48);
        float gasket=min(min(pane.x,pane.y),1.-max(pane.x,pane.y));
        float strength=clamp(.189+.84*pow(edge,2.3)+.43*grime,.118,.953);
        colour=mix(colour*vec3(.76,.93,1.08),vec3(.139,.235,.255),.155);
        colour*=.62+.38*smoothstep(.0,.057,gasket);
        float alpha=strength*(1.-.44*streetNight)+.065;
        if(spill>.5){
          vec2 flow=vec2(pane.x,pane.y);
          colour=spill<1.5?vec3(.72,.34,.09):vec3(.54,.52,.4);
          float reach=smoothstep(.04,.92,flow.y);
          float lat=smoothstep(.01,.208,min(flow.x,1.-flow.x));
          alpha=streetNight*reach*lat*(.182+.042*sin(flow.x*37.)+.062*grime);
        }
        gl_FragColor=vec4(colour,alpha);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  return paneMaterial;
}
function fill(c,col,x,y,w,h) {c.fillStyle=col; c.fillRect(x,y,w,h)}
function circle(c,col,x,y,r) {c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function gradient(c,a,b,y=0,h=512) {
  const g=c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,a);g.addColorStop(1,b);
  return g;
}
function label(c,text,x,y,size,color,maxWidth=512,font='"Microsoft YaHei","PingFang SC",sans-serif',weight=700){
  c.font=weight+' '+size+'px '+font;
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=color;
  c.fillText(text,x,y,maxWidth);
}
function polygon(c,color,...pts) {
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fill();
}
const elevations=new Map();
function facade(style){
  if(elevations.has(style))return elevations.get(style);
  const c=canvas(768,768),e=canvas(256,256),windows=canvas(256,256);
  c.scale(1.5,1.5);windows.scale(.5,.5);
  const r=random(829+53*style),glass=style>=4,ribbon=style>=2;
  const [blue,shadow]=[
    ['#92b3be','#374750'],['#75a8b8','#2d4d61'],
    ['#7da6b3','#2f5662'],['#a7b7bd','#385366'],
    ['#a2cddc','#4c869f'],['#8db5c0','#32677c'],
    ['#7db6c2','#396782'],
  ][style];
  e.scale(.5,.5);
  fill(e,'#000',0,0,512,512);
  fill(c,glass?'#435d65':'#f9faf7',0,0,512,512);
  for(let i=0;i<16;i++){
    const x=(i%4)*128,y=Math.floor(i/4)*128;
    c.save();c.translate(x,y);
    if(!glass) {
      fill(c,'#d3d5d1',0,0,128,2);
      fill(c,'#e1e3de',0,0,1,128);
      fill(c,gradient(c,'#0002','#0000',2,30),0,2,128,30);
      for(let j=0;j<4;j++)fill(c,'#05072008',0,j*32,128,1);
      fill(c,'#fff',0,126,128,2);
    }
    const l=glass?1:ribbon?2:style===0?19:16,top=glass?8:ribbon?17:20;
    const W=128-l*2,H=glass?112:ribbon?77:73;
    if(glass) {
      fill(c,'#c0d1d4',2,0,2,128);
      fill(c,'#92b4bf',0,125,128,3);
    } else {
      fill(c,'#0002',l-3,top-3,W+6,H+11);
      fill(c,'#79858a',l-2,top-1,W+4,H+4);
    }
    fill(c,gradient(c,blue,shadow,top,H),l,top,W,H);
    const shade=(r()*.24).toFixed(2);
    fill(c,'rgba(0,22,34,'+shade+')',l,top,W,H);
    for(let j=0;j<4;j++) {
      const ht=(.15+r()*.38)*H;
      fill(c,'#173b521f',l+W*j/4,top+H-ht,W/4,ht);
    }
    fill(c,gradient(c,'#17202c88','#0e425900',top,12),l,top,W,12);
    const panes=style===1||ribbon?3:2;
    if(r()>(glass?.76:.47)) {
      const h=(r()*.5+.12)*H;
      fill(c,'#f1e9d681',l+2,top+2,W-4,h);
      for(let j=5;j<h;j+=5)fill(c,'#28393544',l+2,top+j,W-4,1);
    }
    if(!ribbon&&r()>.38){
      const colour=choose(['#bbb3a5','#c4ceca','#d9cbbe','#978988','#8a9aa4'],r);
      for(let j=0;j<17;j++){
        const px=l+(j<8?j*2.64:W-(j-7)*2.25);
        fill(c,colour,px,top,3,H);fill(c,j%2?'#53526135':'#fff5',px,top,2,H);
      }
    }
    fill(c,'#122b36',l,top,W,3);
    const lit=r()>.4;
    for(let j=0;j<panes;j++) {
      const px=l+j*W/panes;
      fill(windows,'white',x+px+4,y+top+3,W/panes-5,H-5);
      fill(c,'#475c63',px,top,3,H);
      fill(c,'#e8f2ee',px+3,top,1,H);
      if(lit && r()>.12){
        const warm=r()>.22;
        const col=glass?choose(['#e4f5ff','#aed3ea','#ffdb9e','#1b425b'],r):warm?choose(['#ffe2ab','#ffc076','#ba8962'],r):'#9cabb2';
        fill(e,gradient(e,col,'#594337',y+top,H*1.2),x+px+4,y+top+6,W/panes-6,H-9);
      }
    }
    const cross=top+H*(ribbon?.74:.28);
    fill(c,'#44555c',l,cross,W,2);
    fill(e,'#050607',x+l,y+cross,W,3);
    fill(windows,'black',x+l,y+cross,W,2.2);
    if(!glass){
      fill(c,'#525f63',l+W-3,top,3,H);
      fill(c,'#d9dedc',l-3,top+H,W+6,4);
      fill(c,'#0003',l-3,top+H+4,W+6,2);
      const hairline=gradient(c,'#361e112b','#3d291500',top+H+6,22);
      for(const j of [l-1,l+W-4])fill(c,hairline,j,top+H+6,3.25,20);
      fill(c,gradient(c,'#040b1233','#161a1d00',top+H+6,15),l-1,top+H+6,W+3,15);
      for(let j=0;j<24;j++)fill(c,'#34352d14',r()*127,top+H+6+13*r(),.44,1+r()*3);
    }
    c.restore();
  }
  // The tiny untextured patch is sampled by cornices and solid stonework.
  fill(c,'white',0,508,4,4);
  const lamps=e.getImageData(0,0,256,256).data,mask=windows.getImageData(0,0,256,256).data;
  for(let i=0;i<mask.length;i+=4)lamps[i+3]=mask[i];
  const lightMap=new THREE.DataTexture(lamps,256,256);
  lightMap.flipY=true;lightMap.generateMipmaps=true;lightMap.minFilter=THREE.LinearMipmapLinearFilter;
  lightMap.magFilter=THREE.LinearFilter;lightMap.colorSpace=THREE.SRGBColorSpace;
  lightMap.wrapS=lightMap.wrapT=THREE.RepeatWrapping;lightMap.needsUpdate=true;
  const mat=material(texture(c,true),lightMap,.81);
  surfaceShader(mat,false);
  elevations.set(style,mat);
  return mat;
}

// A single shared atlas for all street-level shop interiors and details.
let streetMaterial;
const slot=(i,rev=false)=>{
  const u=(i%4)/4,v=.75-Math.floor(i/4)/4,p=.0016;
  return [u+(rev?.25-p:p),v+p,u+(rev?p:.25-p),v+.25-p];
};
// Interior print stock. Only shelves, posters and decals use these pixels.
// Counters, furniture, individual fixtures, doors and rooms have real depth.
function cropTile(i,x,y,w,h){
  const [u,v,U,V]=slot(i);
  return [u+(U-u)*x,v+(V-v)*(1-y-h),u+(U-u)*(x+w),v+(V-v)*(1-y)];
}
function room(c,i) {
  const r=random(647132+i*6311);
  const board='#213b36',cream='#fff7d9',brick='#bc512d';
  if(i===0){
    fill(c,board,0,0,512,512);
    c.strokeStyle='#dfb976';c.lineWidth=4;c.strokeRect(12,12,488,488);
    label(c,'S L O W   T I M E',256,67,37,cream);
    label(c,'手 冲  ·  意 式 咖 啡',256,124,28,'#f6b967');
    fill(c,'#dba253',52,162,408,2);
    for(const [j,[s,p]] of [['桂花拿铁',18],['柚子美式',15],['茉莉茶饮',16],['冰美式',15],['外带咖啡',15]].entries()){
      const y=208+55*j;
      label(c,s,140,y,32,cream);label(c,'¥ '+p,402,y,33,cream);
      for(let a=241;a<351;a+=12)circle(c,'#b9c0a899',a,y+3,2);
    }
  }else if([1,4,6].includes(i)){
    fill(c,gradient(c,'#232627','#624136'),0,0,512,512);
    const palette=['#d95a43','#b94028','#5f889a','#d7a051','#216d58','#f4d36a','#ebdcbc','#798d57','#973f4d'];
    for(let j=0;j<4;j++){
      const y=j*128;
      fill(c,gradient(c,'#070f12','#876b49',y,128),0,y,512,128);
      for(let x=5;x<493;){
        const col=choose(palette,r),h=72+31*r(),n=Math.ceil(1+4*r());
        for(let k=0;k<n;k++){
          const w=i===4?13+16*r():i===1?48:32;
          const top=y+115-h;
          if(i===4){
            fill(c,r()>.32?col:choose(palette,r),x,top,w-1,h);
            fill(c,'#fdf4d782',x+3,top+10,w-6,22);fill(c,'#a53c25',x+5,top+15,w-10,8);
            fill(c,'#f2d8ac',x+1,top+h-18,w-2,4);
            for(let q=0;q<5;q++)fill(c,'#32251b66',x+4,top+36+q*5,w-8,2);
          }else if(i===1){
            polygon(c,col,x+3,top,x+w-5,top,x+w-1,top+h-3,x,top+h-2);
            fill(c,'#fff9d9a5',x,top,w-1,4);
            fill(c,'#05091651',x,top+h-8,w-1,8);
            circle(c,'#f6e4bb',x+22,top+32,19);
            circle(c,'#de893a',x+22,top+34,13);
            label(c,['谷物','小食','茶点','果干'][j],x+22,top+61,12,cream,w-8);
            fill(c,'#fff3',x+6,top+4,5,h-12);
          }else{
            fill(c,'#bac9ce',x+9,top,14,18);
            fill(c,choose(palette,r),x+7,top-4,18,8);
            polygon(c,'#e0ede7',x+9,top+11,x+22,top+11,x+30,top+21,x+30,top+h,x+2,top+h,x+2,top+21);
            fill(c,col,x+2,top+31,28,h*.46);
            label(c,'茶',x+16,top+47,17,cream);
            fill(c,'#fff5',x+6,top+16,4,h-17);
          }
          fill(c,'#0004',x+w-6,top,5,h);x+=w;
        }
      }
      fill(c,'#b8ad97',0,y+115,512,13);
      fill(c,'#fff7d0',0,y+115,512,3);
      if(i!==4)for(let x=4;x<512;x+=124) {
        fill(c,'#f7cd57',x,y+117,37,10);
        fill(c,'#53291d',x+5,y+120,22,3);
      }
    }
  }else if(i===2||i===10){
    const display=i===10;
    fill(c,display?'#112430':gradient(c,'#25677c','#164b63'),0,0,512,512);
    label(c,display?'取号等候':'综合服务',256,224,98,display?'#ffa951':'#fff6d7',449);
    label(c,display?'请 携 带 有 效 证 件':'S E R V I C E',256,323,37,'#b2ddd9',430);
    if(display)for(let k=0;k<512;k+=7)fill(c,'#0004',0,k,512,2);
  }else if(i===3){
    fill(c,gradient(c,'#e6d6b4','#faf0dd'),0,0,512,512);
    circle(c,'#c74d37',347,171,54);
    for(let j=0;j<4;j++){
      c.fillStyle=['#bdc2a9','#88a095','#486868','#203f41'][j];
      c.beginPath();c.moveTo(0,512);
      for(let x=0;x<=512;x+=4)c.lineTo(x,202+82*j+50*Math.sin(5*j+x*.016)+13*Math.cos(x*.033+7*j)+r()*11);
      c.lineTo(512,512);c.fill();
    }
    fill(c,'#a53b22',60,69,38,64);
    label(c,'蜀',79,98,30,'#f8edc7');
    for(let j=0;j<6;j++){
      const x=176+r()*120,y=93+73*r();
      polygon(c,'#3f4e48',x,y,x+10,y+3,x+20,y,x+10,y+7);
    }
  }else if(i===5||i===7){
    fill(c,i===5?'#183e53':'#e0b884',0,0,512,512);
    fill(c,brick,-70,318,814,196);
    circle(c,'#fff5d6',256,213,151);
    if(i===5){
      for(const s of pair)fill(c,'#28556b',229+90*s,126,54,175);
      fill(c,'#28556b',146,197,220,32);
    }else{
      circle(c,'#b86a37',256,213,134);
      circle(c,'#643c25',256,213,121);
      for(let j=0;j<19;j++){
        const a=102*Math.sin(j*.169);
        polygon(c,'#ffefcf',256,231-j*6,256-a,189-j*3,256,242-j*5,256+a,196-j*3);
      }
    }
    label(c,i===5?'每 天 练 一 点':'今 日 特 调',256,432,54,cream,399);
  }else if(i===8){
    fill(c,'#f1ede3',0,0,512,512);label(c,'推',256,197,288,'#233e46');
    label(c,'P U S H',256,420,70,'#233e46');
  }else if(i===9){
    fill(c,'#233c3c',0,0,512,512);
    c.lineWidth=9;c.strokeStyle='#f5eac8';c.strokeRect(18,18,476,476);
    label(c,'欢迎光临',256,209,100,'#f5eac8');
    label(c,'W E L C O M E',256,332,48,'#f5eac8');
  }else {
    fill(c,gradient(c,'#4c6872','#1e3038'),0,0,512,512);
    for(let j=0;j<16;j++)fill(c,'#f2ebcf3b',0,j*20,512,13);
    for(let j=0;j<4;j++)fill(c,'#3e494b',j*127,0,5,512);
    fill(c,'#304348',0,358,512,8);
  }
}
const ivoryCss='#fff2d6',steelCss='#5c6668';
function streetAtlas() {
  if(streetMaterial)return streetMaterial;
  const c=canvas(2048,2048),e=canvas(512,512);
  for(let i=0;i<16;i++){
    const x=(i%4)*512,y=Math.floor(i/4)*512;
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,512,512);c.clip();
    if(i<12)room(c,i);
    if(i===12){
      fill(c,'#d6d9d2',0,0,512,512);
      circle(c,steelCss,190,257,179);
      circle(c,'#3d4b4c',190,257,156);
      circle(c,'#7b8984',190,257,44);
      c.strokeStyle='#a9b7af';c.lineWidth=5;
      for(let j=1;j<13;j++){c.beginPath();c.arc(190,257,j*14,0,Math.PI*2);c.stroke()}
      for(let j=0;j<18;j++) {
        const t=Math.PI*j/9;
        c.beginPath();c.moveTo(190,257);c.lineTo(190+Math.cos(t)*168,257+Math.sin(t)*168);c.stroke();
      }
      fill(c,'#5f8986',405,120,88,28);
      fill(c,'#fff',0,500,12,12);
    }
    if(i===13){
      fill(c,gradient(c,'#5391ab','#9abbbf'),0,0,512,512);
      label(c,'锦城 · 便民服务',256,76,48,'#fff');
      for(let j=0;j<3;j++){
        fill(c,'#fff',18+j*166,157,144,302);
        fill(c,'#eb9b46',27+j*166,173,125,34);
        for(let k=0;k<13;k++)fill(c,'#7d9aa5',27+j*166,224+16*k,k%3?116:80,5);
      }
    }
    if(i===14){
      fill(c,'#273e37',0,0,512,512);c.strokeStyle='#e8bc78';c.lineWidth=7;c.strokeRect(19,19,474,474);
      label(c,'COFFEE',256,108,76,ivoryCss);
      label(c,'今日特调',256,205,46,'#e8bc78');
      for(const [j,t] of ['桂花拿铁','柚子美式','茉莉茶饮'].entries()) {
        label(c,t,166,277+j*69,35,ivoryCss);label(c,['18','15','16'][j],374,277+j*69,36,'#e8bc78');
      }
    }
    if(i===15){
      fill(c,'#f9ca62',0,0,512,512);
      circle(c,'#e95336',256,265,222);
      label(c,'新鲜到店',256,165,74,'#fff9d7',358);
      label(c,'每日特价',256,278,86,'#ffdf61',387);
      label(c,'生 鲜 · 蔬 果',256,383,39,'#fff9d7');
    }
    c.restore();
    if([8,9,13,14,15].includes(i))e.drawImage(c.canvas,x,y,512,512,x/4,y/4,128,128);
  }
  streetMaterial=material(texture(c),texture(e),1.05);
  surfaceShader(streetMaterial,true);
  return streetMaterial;
}

const identity={
  // fascia, lettering, trim, emblem, short sign, descriptor, window
  cafe:       [0x214e43,0xffefc4,0xd8a95d,'cup','咖啡','S L O W   T I M E    ·    C O F F E E    &    B A K E R Y',0],
  market:     [0x128872,0xfffae4,0xffb532,'cart','超市','H A O L I N    ·    F R E S H    M A R K E T',1],
  restaurant: [0xa23b25,0xffefcd,0xeca041,'bowl','面馆','手 工 鲜 面     ·     地 道 川 味',3],
  book:       [0x365875,0xffefd7,0xe3b473,'book','书店','R E A D    ·    B O O K S     &     M O R E',4],
  shop:       [0xbb6940,0xfff5d8,0xedb969,'flower','小铺','C H E N G D U    ·    S I N C E    2 0 0 8',6],
  flowers:    [0xa75360,0xfff2db,0xf9b69c,'flower','花店','F L O W E R S    ·    S T U D I O',7],
  office:     [0x1c6384,0xfffff1,0x86d9d4,'tower','商务','J I N C H E N G    ·    B U S I N E S S    C E N T E R',2],
  jobs:       [0x164d76,0xfffbef,0xeac17c,'tower','人才','J I N C H E N G    ·    T A L E N T    C E N T E R',2],
  gov:        [0xede5d6,0xa43127,0xddad61,'tower','政务','政 务 服 务    ·    便 民 窗 口',2],
  school:     [0x763e34,0xffe3a4,0xe9b366,'book','大学','J I N C H E N G    ·    U N I V E R S I T Y',4],
  exam:       [0x315276,0xfff9dd,0x97e1da,'book','考点','考 试 服 务    ·    入 场 通 道',11],
  library:    [0x5c4736,0xffecb7,0xc99661,'book','图书','J I N C H E N G    ·    P U B L I C    L I B R A R Y',4],
  bank:       [0x992724,0xfff8e6,0xe6be6d,'bank','银行','B A N K    O F    J I N C H E N G',2],
  station:    [0x236969,0xffffe7,0xa2e1d5,'tower','车站','J I N C H E N G    ·    S T A T I O N',2],
  home:       [0x674333,0xffe09e,0xd2a36c,'tower','公寓','C H U N X I    ·    A P A R T M E N T S',7],
  apartment:  [0x594d42,0xffedc8,0xd9bc95,'tower','住宅','J I N C H E N G    ·    H O M E',7],
  hotel:      [0x4c4342,0xffdd97,0xc19257,'tower','宾馆','J I N J I A N G    ·    H O T E L',7],
  clinic:     [0xf1efe4,0x12736d,0xcc4534,'plus','医院','C O M M U N I T Y    ·    H O S P I T A L',2],
  gym:        [0x20465b,0xfffbef,0xff9729,'tower','健身','J I N C H E N G    ·    F I T N E S S',5],
  tower:      [0x345364,0xffeedf,0x80c4ca,'tower','商务','J I N C H E N G    ·    B U S I N E S S    T O W E R',2],
};
function brand(kind,name) {
  if(name.includes('人才'))return identity.jobs;
  if(name.includes('考点'))return identity.exam;
  if(name.includes('药房'))return [0xf1efe4,0x12736d,0xcc4534,'plus','药房','社 区 药 房    ·    P H A R M A C Y',6];
  if(kind==='shop'||kind==='restaurant'){
    if(name.includes('书'))return identity.book;
    if(name.includes('花'))return identity.flowers;
    if(name.includes('茶'))return [0x336a56,0xffecbc,0xe1a961,'cup','茶楼','盖 碗 香 茗    ·    雅 座 品 茶',7];
    if(/火锅|串串|饭|小馆/.test(name))return [0x942421,0xffecb3,0xedac5d,'bowl',name.includes('火锅')?'火锅':'川菜','地 道 川 味    ·    蓉 城 美 食',3];
    if(name.includes('面'))return identity.restaurant;
  }
  return identity[kind]||identity.shop;
}
function css(col){return '#'+col.toString(16).padStart(6,'0')}
function emblem(c,icon,color) {
  c.fillStyle=c.strokeStyle=color;c.lineWidth=5;c.lineCap=c.lineJoin='round';
  const stroke=(...pts)=>{
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let j=2;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
    c.stroke();
  };
  if(icon==='cup'||icon==='bowl'){
    if(icon==='cup') {
      c.beginPath();c.arc(22,4,9,-Math.PI/2,Math.PI/2);c.stroke();
      stroke(-29,24,27,24);
    }
    for(const i of [-10,0,10])stroke(i,-12,i-3,-18,i,-23);
    c.beginPath();c.arc(-2,-5,24,0,Math.PI);c.closePath();c.fill();
    if(icon==='bowl')stroke(-14,20,10,20);
  } else if(icon==='cart') {
    stroke(-27,-21,-17,-21,-9,13,18,13,26,-10,-14,-10);
    circle(c,color,-6,23,5);circle(c,color,15,23,5);
    polygon(c,color,-1,-18,4,-29,20,-29,14,-18);
  } else if(icon==='book') {
    stroke(0,-12,-25,-22,-25,14,0,22,25,14,25,-22,0,-12,0,20);
  } else if(icon==='plus') {
    fill(c,color,-25,-8,50,16);fill(c,color,-8,-25,16,50);
  } else if(icon==='flower'){
    for(let j=0;j<6;j++)circle(c,color,19*Math.cos(j*Math.PI/3),19*Math.sin(j*Math.PI/3),8);
    circle(c,color,0,0,7);
  } else if(icon==='bank'){
    c.lineWidth=7;c.beginPath();c.arc(0,0,25,0,Math.PI*2);c.stroke();
    fill(c,color,-8,-9,16,18);
  } else {
    polygon(c,color,-27,19,-27,-8,-15,-16,-15,19);
    polygon(c,color,-9,19,-9,-18,4,-27,4,19);
    polygon(c,color,10,19,10,-16,23,-8,23,19);
    fill(c,color,-29,24,55,4);
  }
}
const fonts='"STKaiti","KaiTi","Kaiti SC","Microsoft YaHei",serif';
// Pages are shared across districts. Returning the last reference to a name
// releases its slot, so the pool scales with the visible city, not map area.
const signs=new Map(),freeSigns=[];
let signGrain;
function brushedFinish(c){
  if(!signGrain){
    const sheet=document.createElement('canvas');
    sheet.width=1024;sheet.height=128;
    const g=sheet.getContext('2d'),r=random(77516);
    for(let j=0;j<9000;j++)fill(g,j%2?'#0001':'#fff1',r()*1024,r()*128,r()*.95,.54);
    signGrain=sheet;
  }
  c.drawImage(signGrain,0,0);
}
function signage(name,[base,ink,accent,icon,short,description]){
  const id=base+'|'+name+'|'+short;
  if(signs.has(id)){const sign=signs.get(id);sign.refs++;return sign}
  if(!freeSigns.length) {
    const c=canvas(1536,1536),map=texture(c);
    const mat=material(map,map,1.03);
    for(let i=7;i>=0;i--)freeSigns.push({c,mat,i});
  }
  const cell=freeSigns.pop(),{c,mat,i}=cell,y=i*192;
  const bg=css(base),fg=css(ink),a=css(accent);
  c.save();c.translate(0,y);c.scale(1.5,1.5);
  fill(c,bg,0,0,1024,128);
  fill(c,gradient(c,'#fff2','#0002',0,128),0,0,1024,128);
  brushedFinish(c);
  for(let j=0;j<4;j++){
    const x=141+j*214,g=c.createRadialGradient(x,4,1,x,4,88);
    g.addColorStop(0,'#fff7df1c');g.addColorStop(1,'#fef8df00');fill(c,g,x-89,0,178,96);
  }
  const stylish=['cup','bowl','flower'].includes(icon);
  const len=Array.from(name).length,space=Math.min(stylish?118:106,714/len);
  const left=(896-space*len)/2;
  c.save();c.translate(left-4,63);
  c.strokeStyle=a;c.lineWidth=3;c.beginPath();c.arc(0,0,43,0,Math.PI*2);c.stroke();
  emblem(c,icon,a);c.restore();
  const relief=gradient(c,'#ffffff',fg,11,68);
  Array.from(name).forEach((s,j)=>{
    const X=left+56+space*(j+.5),Y=52,size=stylish?85:75;
    c.shadowColor='#142222bc';c.shadowOffsetY=5;c.shadowOffsetX=3;c.shadowBlur=6;
    label(c,s,X+1.6,Y+2.6,size,'#684f33',space-2,stylish?fonts:undefined);
    c.shadowColor='transparent';
    label(c,s,X,Y,size,base===0xede5d6||base===0xf1efe4?fg:relief,space-2,stylish?fonts:undefined);
  });
  c.shadowColor='transparent';
  label(c,description,510,106,19,fg,706,undefined,500);
  for(const x of [4,900])fill(c,a,x,10,3,108);
  fill(c,icon==='cup'||icon==='bowl'?a:bg,920,0,104,128);
  const ink2=icon==='cup'||icon==='bowl'?bg:fg;
  c.strokeStyle=ink2;c.lineWidth=2;c.strokeRect(941,5,62,118);
  Array.from(short).forEach((s,j)=>label(c,s,972,40+51*j,48,ink2,56,stylish?fonts:undefined));
  c.restore();
  const uv=(l,w)=>[l/1024,(1536-y-189)/1536,(l+w)/1024,(1536-y-3)/1536];
  const result={mat,main:uv(0,908),side:uv(928,88),refs:1,id,cell};
  mat.map.needsUpdate=true;
  signs.set(id,result);
  return result;
}

const brick=[0xf4d9b7,0xdec8ae,0xe4d1c1,0xe1c4a1,0xe9dfc7,0xf3e1cf,0xead3cd];
const stone=[0xe6e4da,0xf5f2e8,0xd9e3e7,0xd1dcdf,0xede7d6];
function layout({kind='shop',name='',w=18,d=18,h=14,seed=1,borough='',outside=false}){
  const r=random(seed);
  const retail=['cafe','restaurant','market','shop'].includes(kind);
  const home=kind==='apartment'||kind==='home';
  const tower=kind==='tower'||kind==='office'&&h>=32;
  const heritage=borough==='少城老街'||borough==='西岭花镇';
  const finance=borough==='交子金融城'||borough==='锦江新城'||borough==='环球商圈';
  const suburban=outside&&/林场|绿道/.test(borough)&&h<20;
  const old=heritage||kind==='restaurant'||retail&&/茶|饭|面|串串/.test(name);
  const visual=[...brand(kind,name)];
  if(heritage&&retail){
    visual[0]=choose([0x693523,0x2a4744,0x563c30,0x792e20],r);
    visual[1]=0xffe5ad;visual[2]=0xd5a75a;
  }
  const podium=Math.min(h*.55,retail?4.28:home?4.2:tower?5.3:4.95);
  const sill=podium-(retail?1.35:1.54);
  const crown=old?.66:tower?1.3:.56;
  const height=h-crown-podium;
  const floors=Math.max(1,Math.round(height/(home?3.08:3.5)));
  const columns=Math.max(3,Math.round(w/(heritage?3.08:tower?3.2:3.9)));
  const style=heritage?0:tower?choose([4,5,6],r):home||retail?choose([0,1],r):choose([2,3],r);
  const wall=heritage?choose([0xece5d2,0xf5e9d2,0xe4ded5,0xb7b6a8],r):tower?choose([0xeef9fd,0xeae9db,0xe1ecec],r):kind==='school'?0xe1b699:choose(retail||home?brick:stone,r);
  const trim=heritage?0x5f3628:old?0x4a4b49:tower?choose([0xb0c2c9,0x657986,0x8babb2,0x9b8f79],r):home?choose([0xab7962,0x94857b,0x867561],r):choose([0xa39c8f,0x8c9798,0x829499],r);
  return {kind,name,w,d,h,seed,retail,home,tower,old,visual,podium,sill,crown,height,floors,columns,style,wall,trim,F:d/2,W:w/2,
    heritage,finance,suburban,outside};
}

// Sloping grey-tile roofs and dark timber gables distinguish the west-side
// neighbourhoods from the office towers and the central shopping streets.
function sichuanRoof(a,b){
  const {W,F,h,wall,heritage}=b;
  const top=h-.086,half=W+.117,reach=F+(heritage?1.087:.59);
  const peak=h+Math.min(2.41,F*.213),tile=heritage?0x465559:0x805043;
  const edgeY=u=>top+(heritage?.408:.066)*Math.pow(Math.abs(u),5);
  for(const side of pair){
    for(let i=0;i<12;i++){
      const u=i/6-1,v=(i+1)/6-1;
      const e=[side*half*u,edgeY(u),side*reach],f=[side*half*v,edgeY(v),side*reach];
      const inner=[side*half*v,peak,0],far=[side*half*u,peak,0];
      a.finish=16;
      a.quad(e,f,inner,far,tile);
      a.finish=0;
      a.quad([e[0],e[1]-.157,e[2]],[f[0],f[1]-.157,f[2]],f,e,0x333f41);
      a.finish=4;
      for(const p of [e,f,inner,far])p[1]-=.157;
      a.quad(f,e,far,inner,0x73513a);
    }
    a.finish=2;
    const ridge=[side*W,peak-.074,0];
    a.quad([side*W,h-.315,side*F],[side*W,h-.315,-side*F],[side*W,edgeY(1),-side*F],[side*W,edgeY(1),side*F],wall);
    a.quad([side*W,edgeY(1),side*F],[side*W,edgeY(1),-side*F],ridge,ridge,wall);
    a.finish=4;
    a.box(side*(W+.017),h+.77,0,.072,1.748,.18,0x5f3f30,'frl');
    if(heritage){
      a.box(side*half,peak+.145,0,.26,.329,.293,tile);
      a.box(side*(half+.092),peak+.315,0,.145,.173,.259,0x4b5557);
    }
  }
  a.finish=0;a.box(0,peak+.07,0,half*2+.16,.237,.277,0x485459);
}

function shell(b){
  const {kind,w,d,h,seed,retail,home,tower,old,visual,podium,sill,crown,height,floors,columns,style,wall,trim,F,W}=b;
  const r=random(seed),a=new Batch();
  const paint=visual[0],edge=visual[2],raised=r()>.5;
  const fascia=b.name?paint:trim;
  const plinth=home?0x988576:0xb6b5ab;
  // Recessed entrance; the piers and opening meet the street line exactly.
  a.finish=2;
  a.box(0,podium/2,-.16,w-.1,podium,d-.32,plinth,'lrb',solid,.56,.87);
  const depth=roomDepth(b);
  // Keep storefront bays visible at the medium LOD. The detailed back wall
  // covers the distant glass proxy without an extra draw or any Z overlap.
  const doorway=retail?2.38:home?2.52:3.06;
  const open=W-.61-doorway*.5,bays=Math.max(1,Math.round(open/3.53)),unit=open/bays;
  const shade=b.heritage?0x533c2d:retail?0x374547:0x485d64;
  a.front(0,sill/2,F-depth-.14,w-.1,sill,0xaab5b6,[0,0,columns*.25,.25],.42,.71);
  for(const s of pair)a.side(-s,s*(W-.082),sill/2,F-depth/2-.07,depth+.14,sill,plinth,solid,.39,.59);
  a.box(0,sill+.026,F-depth*.5-.08,w,.05,depth+.19,plinth,'u');
  a.finish=0;
  for(const s of pair){
    for(let j=0;j<bays;j++){
      const x=s*(doorway*.5+j*unit);
      a.box(x,sill*.5,F-.136,.113,sill,.158,shade,'frl',solid,.5,.88);
    }
    a.box(s*(doorway*.5+open*.5),.147,F-.128,open,.29,.23,trim,'ft');
    a.box(s*(doorway*.5+open*.5),sill-.38,F-.128,open,.057,.184,shade,'fu');
  }
  a.box(0,(podium+sill)/2,F-.07,w-.04,podium-sill,.62,fascia,'frlu',solid,.76,1);
  a.box(0,.035,F-.164,w-.04,.07,.38,trim,'frlt');
  for(const s of pair)a.box(s*(W-.31),podium/2,F-.28,.53,podium,.65,home?trim:wall,'frl',solid,.64,1);
  const step=tower&&h>48&&raised;
  const tier=step?Math.ceil(floors*.25):0;
  function buildingTier(y,n,ex,ez,cols){
    const gap=tower?.09:.17, width=ex-gap*2,depth=ez-gap*2,H=n*height/floors;
    const sideCols=Math.max(3,Math.round(ez/(tower?3.2:3.9)));
    const south=[0,0,cols/4,n/4],east=[0,0,sideCols/4,n/4];
    const baseShade=tower?.67:.83;
    a.finish=tower?0:2;
    a.box(0,y+H/2,0,width,H,depth,wall,'fb',south,baseShade,1);
    for(const s of pair)a.side(s,s*width/2,y+H/2,0,depth,H,wall,east,baseShade,1);
    a.finish=0;
    a.box(0,y+.1,0,ex,.2,ez,tower?trim:wall,'frlbu');
    a.box(0,y+H-.08,0,ex,.16,ez,trim,'frlbut');
    for(const s of pair)for(const t of pair){
      a.box(s*(ex/2-.18),y+H/2,t*(ez/2-.18),.34,H,.34,tower?0xb9c7cc:wall,(s>0?'r':'l')+(t>0?'f':'b'),solid,.77,1);
    }
    if(tower){
      for(const s of pair) {
        const n=Math.max(2,Math.round(ex/6));
        for(let j=1;j<n;j++)a.box(ex*(j/n-.5),y+H/2,s*(ez/2-.1),.15,H,.19,trim,'frlb',solid,.69,1);
      }
    }
    if(!tower&&H>13){
      const stride=home?4:3;
      for(let j=stride;j<n;j+=stride)a.box(0,y+j*H/n,0,ex-.02,.18,ez-.02,trim,'frlbtu');
    }
  }
  buildingTier(podium,floors-tier,w,d,columns);
  const tw=step?w*.79:w,td=step?d*.85:d;
  if(step)buildingTier(h-crown-height*tier/floors,tier,tw,td,Math.max(2,columns-1));
  if(home){
    for(const s of pair) {
      a.box(s*(W-.73),podium+height/2,F-.19,.62,height,.37,trim,'frl',solid,.7,.98);
      a.box(s*W*.65,podium+height/2,-F+.15,.77,height,.29,trim,'brl',solid,.7,.98);
    }
  }
  if(!retail&&!tower&&!home&&columns>=4) {
    const count=kind==='school'?columns:2;
    for(let j=0;j<=count;j++) {
      if(count===2&&j===1)continue;
      const x=count===2?(j-1)*(W*.66):w*(j/count-.5)*.97;
      a.box(x,podium+height/2,F-.14,count===2?.56:.39,height,.34,kind==='school'?0xf2dfc2:wall,'frl',solid,.7,1);
    }
  }
  const roof=old?0x525c60:tower?0x91a7b4:trim;
  a.box(0,h-crown/2,0,tw,crown,td,roof,'frlbt',solid,.7,1);
  a.box(0,h-.06,0,tw+.04,.12,td+.04,old?0x686e6c:wall,'frlbt');
  if(b.heritage||b.suburban){
    sichuanRoof(a,b);
  }else if(!old) {
    a.box((r()-.5)*tw*.46,h+.63,td*-.21,tw*.4,1.26,td*.28,tower?trim:wall,'frlbt',solid,.73,1);
    a.box(0,h+.39,td*.19,tw*.32,.78,td*.16,0x9babae,'frlbt',solid,.67,1);
    if(tower&&raised){
      a.box(-tw*.11,h+2.59,-td*.19,.19,4.3,.19,steel,'frlb');
      a.box(-tw*.11,h+4.81,-td*.19,.31,.35,.31,0xf05d4a,'frlbt');
    }
  }
  if(tower){
    const factor=seed%4;
    const high=h-crown-tier*height/floors-podium;
    if(factor!==0)for(const s of pair) {
      const x=s*(W-(factor===1?1.7:factor===2?3.3:.51));
      const paint=factor===2?0x3b5968:factor===3?0xb5bfc3:0xb7b19f;
      a.finish=5;
      a.box(x,podium+high*.5,F-.062,factor===2?1.376:.724,high,.504,paint,'frlt',solid,.52,.97);
      a.finish=17;
      a.box(x,podium+high*.5,F+.208,.082,high,.062,factor===1?0xf7cf87:0x86d4e1,'frl');
      a.finish=0;
    }
    if(b.finance){
      const height=1.71+.36*factor;
      a.box(0,h+height*.5,0,tw*.819,height,td*.836,0x405e6a,'frlbt');
      a.finish=17;
      a.box(0,h+height,0,tw*.833,.155,td*.848,factor%2?0x76b9ce:0xe1b880,'frlb');
      a.finish=0;
      for(let side of pair)for(let j=0;j<=8;j++) {
        a.box(tw*(j/8-.5)*.811,h+height*.5,side*td*.419,.132,height,.106,trim,'frlb');
      }
    }
  }
  if(b.name){
    a.box(0,podium-.07,F+.19,w,.14,.24,edge,'frlbt');
    a.box(0,sill+.035,F+.21,w,.07,.16,edge,'frlbu');
  }
  return a.mesh(facade(style),true);
}

function lantern(a,x,y,z,r) {
  const n=12;
  const levels=[[-1,.44],[-.74,.8],[0,1],[.74,.8],[1,.44]];
  function point(j,[h,k]){
    const t=Math.PI*2*j/n;
    return [x+Math.sin(t)*r*k,y+h*r*1.22,z+Math.cos(t)*r*k];
  }
  for(let j=0;j<n;j++)for(let k=0;k<levels.length-1;k++){
    const low=levels[k],high=levels[k+1];
    a.quad(point(j,low),point(j+1,low),point(j+1,high),point(j,high),j%2?0xee4130:0xc92b23,solid,k===0?.5:1,k===3?.6:1);
  }
  for(const s of pair)a.box(x,y+s*r*1.22,z,r*.87,r*.23,r*.87,0xf2ae42);
  a.box(x,y-r*1.82,z,r*.16,r,r*.16,0xe6a02d);
}
function awning(a,x,y,z,width,base,alt,old){
  const n=old?Math.floor(width/.19):Math.ceil(width/.42),reach=1.17;
  const slope=old?.25:.46,hem=old?.1:.17;
  const l=x-width/2,right=l+width;
  const Z=z+reach,Y=y-slope;
  for(let j=0;j<n;j++){
    const lo=l+width*j/n,hi=l+width*(j+1)/n;
    const tone=j%2===0?base:alt;
    a.quad([lo,Y,Z],[hi,Y,Z],[hi,y,z],[lo,y,z],tone);
    const mid=(lo+hi)*.5,low=Y-hem-.051;
    if(old)a.front(mid,Y-hem/2,Z,hi-lo,hem,tone,solid,.72,1);
    else {
      a.quad([lo,low+.039,Z],[mid,low,Z],[mid,Y,Z],[lo,Y,Z],tone,solid,.72,1);
      a.quad([mid,low,Z],[hi,low+.039,Z],[hi,Y,Z],[mid,Y,Z],tone,solid,.72,1);
      a.quad([lo,low+.034,Z+.003],[mid,low-.006,Z+.003],[mid,low+.004,Z+.003],[lo,low+.047,Z+.003],ivory);
      a.quad([mid,low-.006,Z+.003],[hi,low+.034,Z+.003],[hi,low+.047,Z+.003],[mid,low+.004,Z+.003],ivory);
    }
    if(old)a.box((lo+hi)/2,Y-.02,Z+.035,.065,.1,.09,0x787b76,'frltu');
  }
  a.quad([l,y-.05,z],[right,y-.05,z],[right,Y-.05,Z],[l,Y-.05,Z],base,solid,.52,.66);
  a.quad([l,Y-.05,Z],[l,Y-.05,z],[l,y,z],[l,Y,Z],base,solid,.55,.97);
  a.quad([right,Y-.05,z],[right,Y-.05,Z],[right,Y,Z],[right,y,z],base,solid,.55,.97);
  a.box(x,Y-.07,Z-.054,width,.052,.061,steel,'frlbu');
  for(const s of pair)a.box(x+s*(width/2-.08),Y-.06,z+reach/2-.05,.049,.043,reach-.034,steel,'frlbu');
}

function balcony(a,x,y,z,w,trim,wall,r){
  const F=z+.63;
  a.box(x,y+.12,z+.22,w,.23,.87,wall,'frltu');
  a.box(x,y+.32,F,w,.19,.08,trim,'frlt');
  a.box(x,y+.99,F,w,.075,.08,steel,'frltu');
  const bars=Math.round(w/.31);
  for(let j=0;j<=bars;j++){
    a.box(x+w*(j/bars-.5),y+.66,F,.046,.71,.043,steel,'frl');
  }
  for(const s of pair)a.box(x+s*w/2,y+.99,z+.23,.069,.075,.8,steel,'frltu');
  for(const s of pair)a.box(x+s*w/2,y+.656,z+.13,.054,.71,.048,steel,'frl');
  if(r()>.25){
    const px=x+(r()-.5)*w*.37;
    a.finish=3;
    a.box(px,y+.497,z+.29,.986,.403,.361,0xb2764c,'frlt');
    a.box(px,y+.695,z+.29,1.071,.092,.414,0xac7046,'frltu');
    a.finish=0;
    a.box(px,y+.747,z+.29,.948,.037,.337,0x493628,'ft');
    for(let j=0;j<3;j++)foliage(a,px-.359+j*.354,y+.718,z+.31,.317+r()*.325,r,false,7);
  }else{
    a.box(x,y+1.66,z+.237,w*.91,.034,.036,steel,'frltu');
    for(const s of pair){
      a.box(x+s*w*.439,y+1.66,z+.076,.036,.048,.471,steel,'frltu');
      const px=x+s*w*.182,sw=w*.247;
      const cloth=choose([0xe1d7be,0x94a5b2,0x726964,0xc8907c],r);
      a.finish=6;
      for(let j=0;j<6;j++){
        const X=px+sw*(j/6-.5),R=X+sw/6,Z=z+.264+j%2*.025,S=z+.287-j%2*.025;
        const low=y+1.157+r()*.048;
        a.quad([X,low,Z],[R,low,S],[R,y+1.692,S],[X,y+1.692,Z],cloth,solid,.74,.96);
      }
      a.finish=0;
    }
  }
}

// Raised reveals, sills and aluminium cross-members on the lower visible floors.
// The clear opening follows the dimensions used in the procedural elevation.
function windowReveal(a,b,x,y,w,h,unit,r){
  const {style,tower,F}=b;
  const ribbon=style>=2;
  const z=F-(tower?.092:.171);
  const left=tower?1:ribbon?2:style===0?19:16,top=tower?8:ribbon?17:20;
  const W=w*(128-2*left)/128,H=h*(tower?112:ribbon?77:73)/128;
  const Y=y+h*(1-top/128)-H*.5;
  const frame=b.heritage?0x4c2d21:tower?0x6d8991:ribbon?0x63737b:0x526063;
  a.finish=b.heritage?4:5;
  for(const s of pair){
    a.box(x+s*W*.5,Y,z+.033,.067,H+.11,.12,frame,'frl');
    a.box(x,Y+s*H*.5,z+.033,W+.035,.059,.117,frame,'ftu');
  }
  const n=ribbon||style===1?3:2;
  if(unit<4) {
    for(let i=1;i<n;i++){
      const xx=x+W*(i/n-.5);
      a.box(xx,Y,z+.052,.046,H,.065,frame,'frl');
      a.front(xx+.017,Y,z+.09,.009,H,0xccdae0);
    }
    a.box(x,Y+(ribbon?-.24:.22)*H,z+.061,W,.033,.088,frame,'ftu');
  }
  if(b.heritage){
    const Z=z+.103;
    for(const s of pair){
      a.box(x+s*(W/2+.076),Y,Z,.116,H+.201,.166,frame,'frl');
      a.box(x,Y+s*(H/2+.046),Z,W+.264,.129,.203,frame,'frltu');
    }
    a.box(x,Y-H*.234,Z,W,.119,.083,frame,'frlt');
    for(let j=1;j<8;j++)a.box(x+W*(j/8-.5),Y,Z,.037,H,.067,frame,'frl');
    for(const s of pair)a.box(x,Y+s*H*.376,Z,W,.039,.069,frame,'frltu');
    a.finish=0;return;
  }
  a.finish=0;
  if(!tower&&!ribbon) {
    a.box(x,Y+H/2+.058,z+.07,W+.167,.058,.185,b.wall,'frlu');
    a.box(x,Y-H/2-.064,z+.126,W+.163,.098,.272,b.wall,'frltu');
    if(unit<4&&r()>.69){
      // Partially open top-hung window.
      const right=x-W*.5+W/n-.046,l=x-W/2+.042,yTop=Y+H/2-.022,yBase=Y+.22*H+.024;
      a.quad([l,yBase,z+.299],[right,yBase,z+.299],[right,yTop,z+.068],[l,yTop,z+.068],0x687e82);
      a.box((right+l)*.5,yBase,z+.307,right-l,.054,.07,frame,'frltu');
      for(const edge of [l,right]){
        a.quad([edge-.022,yBase,z+.312],[edge+.022,yBase,z+.312],[edge+.022,yTop,z+.074],[edge-.022,yTop,z+.074],frame);
      }
    }
  }
}
function compressor(a,x,y,F,r){
  const paint=choose([0xdcd9cf,0xd6d9cf,0xc8c4b9,0xd3c9ac],r);
  a.finish=1;
  a.box(x,y+.41,F+.047,.891,.561,.47,paint,'frltu',solid,.71,1);
  a.front(x,y+.411,F+.29,.875,.55,paint,slot(12));
  for(const s of pair) {
    a.box(x+s*.325,y+.089,F+.03,.042,.078,.56,steel,'frlu');
    a.box(x+s*.325,y+.268,F-.127,.057,.467,.045,steel,'frl');
    a.box(x+s*.366,y+.41,F+.297,.028,.513,.021,paint,'frl');
  }
  for(let j=0;j<5;j++)a.side(1,x+.449,y+.378,F+.083*j-.119,.026,.31,0x7f8680);
  // Insulated refrigerant piping and return drain.
  a.box(x+.478,y+.217,F-.018,.048,.29,.097,0xc0b9a5,'frlu');
  a.box(x+.494,y+.086,F-.094,.068,.065,.177,0xb8b7aa,'frlu');
}


// Frusta with separate top and bottom normals, built into the same street mesh.
function vessel(a,x,y,z,R,H,col,n=9,foot=.8){
  const p=(j,t)=>[x+Math.sin(j*2*Math.PI/n)*R*(t?1:foot),y+t*H,z+Math.cos(j*2*Math.PI/n)*R*(t?1:foot)];
  const cap=[x,y+H,z],base=[x,y,z];
  for(let j=0;j<n;j++){
    const b=p(j,0),c=p(j+1,0),d=p(j+1,1),e=p(j,1);
    a.quad(b,c,d,e,col,solid,.66,1);
    a.quad(e,d,cap,cap,col);
    a.quad(c,b,base,base,col,solid,.35,.35);
  }
}
function foliage(a,X,Y,Z,h,r,indoor=true,n=14){
  const old=a.finish;
  a.finish=indoor?8:1;
  for(let i=0;i<n;i++){
    const angle=i*2.399+r()*.513,dx=Math.cos(angle),dz=Math.sin(angle);
    const spread=.18+.84*i/n,H=h*(1.07-.52*spread+r()*.17),L=h*spread*.497;
    const W=h*(.044+r()*.058),tone=choose([0x6a933d,0x508d57,0x427749,0x81a447,0x537e42],r);
    const treatment=dz>.0?1:-1;
    function branch(t){
      const w=W*(.013+Math.pow(Math.sin(Math.PI*t),.92));
      const reach=L*(.097+.903*t*t);
      const x=X+dx*reach,z=Z+dz*reach;
      const y=Y+H*(t*1.21-.633*spread*t*t*t);
      return [[x-dz*w*treatment,y,z+dx*w*treatment],[x,y+.29*w,z],[x+dz*w*treatment,y,z-dx*w*treatment]];
    }
    const segments=indoor?4:2;
    let start=branch(0);
    for(let j=1;j<=segments;j++){
      const end=branch(j/segments);
      a.quad(start[0],start[1],end[1],end[0],tone,solid,.57+.094*j,.6+.1*j);
      a.quad(start[1],start[2],end[2],end[1],tone,solid,.44+.1*j,.49+.1*j);
      start=end;
    }
  }
  a.finish=old;
}
const interiorMask='frlt',roomDepth=b=>Math.min(b.d-.8,6.33);
function furnish(b,a,door,panes,pane){
  const {kind,w,W,F,sill:H,seed,name,retail,home,tower,old,visual}=b;
  const r=random(seed+93),L=W-.49,D=roomDepth(b);
  const [paint,,,icon,,,windowIndex]=visual;
  const café=icon==='cup',dining=icon==='bowl'||café||kind==='restaurant';
  const lobby=home||kind==='hotel';
  const shop=retail&&!dining;
  const publicDesk=!retail&&!lobby;
  const oak=0xb28053,walnut=0x765444,metal=0x293638,chalk=0xe7e7dc,black=0x172022;
  const umber=dining?0x965c37:0x826344;
  const wall=dining?0xe6c49f:home?0xd5c4a5:0xe8e8e1;
  const deskColour=kind==='clinic'?0x237565:publicDesk?paint:0x276252;
  function box(x,y,z,W,H,l,c,k=8,m=interiorMask,b=1,t=1){
    a.finish=k;a.box(x,y,F-z,W,H,l,c,m,solid,b,t);
  }
  function tile(x,y,z,width,height,i,k=8,uv=slot(i)){
    a.finish=k;a.front(x,y,F-z,width,height,white,uv);
  }
  function plant(x,z,h){
    a.finish=11;
    vessel(a,x,.055,F-z,h*.19,h*.354,choose([0xb56a44,0xbeb4a6,0x80796c],r));
    vessel(a,x,h*.355,F-z,h*.174,.076,0x433929,8,1);
    foliage(a,x,.059+h*.355,F-z,.85*h,r,true,15);
  }
  function screens(x,z,w=1,thin=false){
    const y=thin?1.09:1.32;
    box(x,y-.181,z,.056,.37,.068,metal);
    box(x,y,z,.582*w,.34*w,.059,metal);
    box(x,y,z-.036,.525*w,.29*w,.021,0x6f8992,14);
    box(x-.057,y-.02,z-.051,.316*w,.147*w,.011,0xdeebe8,12);
    box(x+.169,y-.032,z-.054,.106*w,.205*w,.011,0x28716d,12);
  }
  function kettle(x,y,z){
    a.finish=8;vessel(a,x,y,F-z,.057,.148,ivory,8,.79);
    vessel(a,x,y+.153,F-z,.061,.024,0x593c2f,8,1.12);
  }
  function emitLamp(x,z,drop=0){
    if(drop>0){
      box(x,H-drop*.5,z,.019,drop,.019,metal);
      a.finish=8;vessel(a,x,H-drop-.16,F-z,.078,.188,0x41443a,10,2.75);
      a.finish=13;vessel(a,x,H-drop-.173,F-z,.182,.013,0xffe1a1,10,1);
      vessel(a,x,H-drop-.213,F-z,.067,.055,0xffe8b6,8,.75);
    }else{
      box(x,H-.075,z,1.36,.058,.5,0xb1b4a9,8,'frlu');
      box(x,H-.118,z,1.302,.03,.459,0xfbf9e8,13,'frlu');
    }
  }
  function barStool(x,z){
    box(x,.268,z,.074,.42,.067,metal);
    box(x,.073,z,.313,.051,.298,metal);
    box(x,.496,z,.47,.096,.414,0x855437,9);
    box(x,.638,z+.183,.44,.195,.056,0x735238,9);
  }
  function display(x,z,width,height,i,depth=.31){
    box(x,height*.5+.05,z,width,height,depth,windowIndex===4?walnut:metal,9);
    const face=z-depth*.5;
    for(let j=0;j<4;j++){
      const zv=face-.021-j*.019;
      const h=height/4,y=.055+(j+.5)*h;
      const section=Math.floor(r()*4);
      const crop=.035+r()*.123;
      tile(x,y,zv,width-.046,h-.031,i,15,cropTile(i,crop,.25*section,.98-crop,.246));
      box(x,y-h*.49,zv,width,.035,.124,i===4?oak:0xdbd9c2,9);
    }
    for(const s of pair)box(x+s*(width/2-.015),height/2+.05,face-.018,.046,height,.15,i===4?oak:0x959d9e,9);
  }
  // Floor, reveals and ceiling close behind the transparent street glazing.
  box(0,.041,D/2,L*2,.08,D-.035,dining||lobby?0xa77a50:0xc1bcad,dining||lobby?10:11,'t');
  box(0,H-.022,D/2,L*2,.038,D,woodColour(),dining?9:8,'u');
  function woodColour(){return dining?0x825335:0xe6e8dd}
  box(0,H*.5,D,L*2,H,.112,wall,dining?11:14,'f',.53,.96);
  for(const s of pair){
    box(s*L,H*.5,D*.5,.145,H,D,wall,dining?11:14,'lr',.56,.9);
    box(s*(L-.094),.17,D*.5,.052,.224,D,walnut,9,'lr');
  }
  box(0,.15,D-.086,L*2,.21,.07,walnut,9,'f');
  for(let i=0;i<3;i++){
    const z=1.16+i*2.17;
    box(0,H-.052,z,L*2,.048,.076,dining?metal:0xa7adb0,8,'fu');
    if(!dining)for(let x=-Math.floor(L/3.06);x<=Math.floor(L/3.06);x++)emitLamp(x*3.06,z);
  }
  if(!name){
    box(0,.651,4.07,6.1,1.17,.85,0x7f897f,11);
    box(0,1.246,4.07,6.37,.067,1.04,chalk,11);
    box(0,1.8,D-.16,4.7,2.71,.138,metal);
    for(const s of pair){box(s*.94,1.49,D-.31,1.81,2.85,.072,0x50666d,14);plant(s*3.18,1.49,1.28)}
    a.finish=0;return;
  }
  if(dining){
    box(0,1.162,D-.214,2*L,2.23,.245,café?0x254740:0x8e4e35,10);
    box(0,1.911,D-.389,3.02,1.473,.13,walnut,9);
    tile(0,1.912,D-.458,2.898,1.334,café?0:3,12);
    box(0,.63,4.285,5.19,1.095,.949,oak,9);
    for(let j=-16;j<=16;j++)box(j*.157,.63,3.781,.054,1.073,.072,walnut,9);
    box(0,1.191,4.29,5.3,.096,1.17,0xe2d9c6,11);
    box(0,1.129,3.729,5.14,.019,.047,0xeab063,13);
    box(.745,1.417,4.24,.847,.352,.468,0x879193,8);
    box(.745,1.46,3.979,.747,.206,.091,0x26363a,8);
    for(let j=0;j<5;j++)kettle(.428+j*.162,1.61,4.15);
    box(-1.429,1.431,4.222,.453,.381,.142,0x334145);
    box(-1.429,1.444,4.144,.411,.309,.036,0x87ada1,12);
    for(let j=-1;j<=1;j++)emitLamp(j*1.444,3.36,.486);
    for(const s of pair){
      const xx=s*(L*.56+.756);
      box(xx,H*.496,D-.152,L-1.88,H*.949,.112,0x573c2e,10);
      for(let j=0;j<3;j++){
        const y=.953+j*.599;
        box(xx,y,D-.344,L-1.94,.082,.384,oak,9);
        for(let i=0;i<7;i++){
          const x=xx+(i-3)*.348;
          const colour=choose([0x547364,0xbba27a,0x6c593d,0x9c714b,0x7a8d5d],r);
          box(x,y+.16,D-.38,.232,.251+.14*r(),.187,colour);
          box(x,y+.178,D-.481,.119,.075,.022,0xe6d6ab);
        }
      }
      const x=s*(door*.5+pane*.457);
      box(x,.438,1.586,.069,.745,.073,metal);
      box(x,.802,1.586,.958,.081,.826,oak,9);
      for(const t of pair){barStool(x+.626*t,1.58+t*.089);kettle(x+.293*t,.849,1.65-t*.182)}
      emitLamp(x,1.253,.407);
      plant(s*(L-.489),1.137,1.736);
      box(s*(L-.108),1.703,3.16,.114,1.53,1.26,walnut,9,'lr');
      a.finish=12;
      a.side(-s,s*(L-.186),1.703,F-3.16,1.119,1.405,white,slot(café&&s<0?7:3));
    }
  }else if(shop){
    const racks=Math.max(3,Math.floor(2*L/2.09));
    for(let i=0;i<racks;i++){
      const x=(i-(racks-1)/2)*1.95;
      display(x,D-.412,1.921,2.278,icon==='book'?4:i%2?6:1);
    }
    for(const s of pair){
      for(let j=0;j<panes;j++){
        const x=s*(door*.5+pane*(j+.5));
        display(x,1.49+.37*(j%2),Math.min(2.74,pane*.794),j%2?1.437:1.86,icon==='book'?4:j%2?1:6,.37);
      }
    }
    box(0,.57,3.7,2.927,1.034,.892,paint);
    box(0,1.097,3.7,3.04,.071,.997,ivory,11);
    box(0,.70,3.234,2.927,.074,.027,ivory);
    screens(.73,3.719);
    if(kind==='market'){
      for(let j=0;j<5;j++){
        const x=-1.127+j*.163,z=F-3.654;
        a.finish=14;vessel(a,x,1.135,z,.062,.219,0xb2d3c4,7,1);
        vessel(a,x,1.203,z,.064,.107,j%2?0xb44835:0x338874,7,1);
        vessel(a,x,1.354,z,.032,.047,0xfaf1d3,6,1.81);
        vessel(a,x,1.398,z,.032,.021,0xd8492f,6,1);
      }
    }
  }else{
    const receptionWidth=Math.min(L*1.22,8.22);
    const reception=lobby?0x6c4c34:deskColour;
    box(0,H*.52,D-.135,receptionWidth+.72,H*.93,.136,reception,lobby?10:14);
    if(lobby){
      tile(0,1.877,D-.234,3.49,1.557,3);
      for(const s of pair){
        box(s*2.691,1.807,D-.243,.82,1.568,.078,oak,9);
        for(let j=-3;j<=3;j++)box(s*2.691+.108*j,1.807,D-.297,.043,1.551,.091,walnut,9);
      }
    }else{
      tile(0,1.94,D-.231,3.591,1.274,2,12);
      for(const s of pair){
        tile(s*2.872,1.917,D-.222,1.452,.693,10,12);
        box(s*1.952,H*.51,D-.264,.034,H*.78,.029,0xd2e4de,12);
      }
    }
    box(0,.612,4.807,receptionWidth,1.07,1.151,lobby?walnut:0xdddcd0,lobby?9:11);
    box(0,1.181,4.775,receptionWidth+.21,.087,1.318,chalk,11);
    box(0,.738,4.207,receptionWidth,.186,.054,reception);
    box(0,.227,4.184,receptionWidth,.122,.08,metal);
    box(0,1.085,4.124,receptionWidth,.038,.069,0xffdfa9,13);
    screens(0,4.524);
    for(const s of pair){
      const x=s*receptionWidth*.324;
      screens(x,4.74);
      box(x+.437,1.316,4.512,.175,.173,.21,0x3d6d70);
      box(x+.437,1.421,4.495,.103,.103,.085,chalk);
      plant(s*(receptionWidth*.5+.575),3.717,1.703);
      const chairX=s*(door*.5+pane*.684);
      box(chairX,.337,1.599,2.419,.468,.812,metal);
      for(let j=-1;j<=1;j++){
        const X=chairX+.791*j;
        const tone=lobby?0xa7846d:0x64838c;
        box(X,.592,1.56,.764,.163,.802,tone,14);
        box(X,.861,1.894,.765,.526,.15,tone,14);
      }
      if(panes>1)plant(s*(L-1.12),1.148,1.847);
      if(publicDesk){
        for(let j=0;j<3;j++){
          const z=1.259+j*1.091;
          a.finish=8;
          vessel(a,s*1.24,.082,F-z,.193,.045,0x838d8b,10,1.03);
          vessel(a,s*1.24,.132,F-z,.029,.797,0x9badab,8,1);
          vessel(a,s*1.24,.917,F-z,.046,.12,metal,8,1);
        }
        box(s*1.239,.977,2.35,.037,.073,2.146,0x285d86);
        box(s*1.791,1.072,3.129,.417,1.266,.314,0x355460);
        box(s*1.791,1.498,2.929,.356,.31,.122,0x75b7c6,12);
      }
      if(kind==='gym')tile(s*(L-2.483),1.849,D-.51,2.343,1.731,5,12);
    }
  }
  a.finish=0;
}

function closeUp(b,group){
  const {kind,name,w,d,h,seed,retail,home,tower,old,visual,podium,sill,crown,height,floors,columns,wall,trim,F,W}=b;
  const [paint,ink,edge,icon,,,windowIndex]=visual;
  const a=new Batch(),letters=new Batch(),glazing=new Batch(),r=random(seed+12573);
  const wood=icon==='cup'||old||home||kind==='hotel';
  const frame=wood?0x523c31:retail?0x384b4d:0x405256;
  const bright=wood?0xce9c64:0xc7d0cf;
  const door=retail?2.38:home?2.52:3.06;
  const frontage=W-.61-door/2;
  const panes=Math.max(1,Math.round(frontage/3.53));
  const pane=frontage/panes;
  const transom=sill-.38,windowH=transom-.29;
  furnish(b,a,door,panes,pane);
  a.finish=wood?4:5;
  // Deep window reveals, working-width central door, extruded handles.
  glazing.front(0,transom/2,F-.237,door,transom,white,[0,0,1,1]);
  a.box(0,sill-.17,F-.2,door,.34,.08,frame,'frlu');
  a.box(0,transom/2,F-.196,.05,transom,.07,frame,'frl');
  a.box(0,.04,F-.08,door,.08,.43,0xbcb4a7,'frlt');
  a.box(0,transom+.03,F-.106,door,.08,.29,bright,'frlu');
  for(const s of pair){
    a.finish=wood?4:5;
    a.box(s*door/2,sill/2,F-.09,.15,sill,.42,frame,'frl',solid,.68,1);
    a.box(s*(door/2-.057),sill/2,F+.13,.035,sill,.035,bright,'frl');
    a.box(s*.105,1.12,F-.11,.039,.68,.039,bright,'frltu');
    for(const y of [.82,1.42])a.box(s*.105,y,F-.17,.039,.039,.14,bright,'frltu');
    a.finish=0;
    a.front(s*.245,1.407,F-.217,.103,.131,white,slot(8));
    for(const y of [.843,.907])a.front(s*door*.25,y,F-.225,door*.46,.019,ivory);
    if(s===1&&retail){
      a.box(.736,1.638,F-.221,.428,.284,.019,frame);
      a.front(.736,1.643,F-.202,.414,.259,white,slot(9));
    }
    a.finish=wood?4:1;
    const spansX=s*(door+frontage)/2;
    a.box(spansX,.184,F-.02,frontage,.368,.18,wood?frame:trim,'frlt',solid,.55,.9);
    a.box(spansX,.389,F+.036,frontage,.066,.24,bright,'frltu');
    a.box(spansX,transom,F+.023,frontage,.075,.15,frame,'frlu');
    for(let j=0;j<panes;j++){
      const x=s*(door/2+pane*(j+.5));
      glazing.front(x,(sill+.33)/2,F-.041,pane,sill-.33,white,[0,0,1,1]);
      a.finish=wood?4:5;
      a.box(x,windowH/2+.35,F+.023,.054,windowH,.092,frame,'frl');
      if(j>0){
        const pillar=retail?.138:.36;
        a.box(x-s*pane/2,sill/2,F-.006,pillar,sill,.32,retail?frame:wall,'frl',solid,.58,.88);
        if(!retail)a.box(x-s*pane/2,.35,F+.018,pillar+.064,.7,.35,trim,'frlt');
      }
      if(j===panes-1&&name&&(!wood||icon==='cup'&&s>0)){
        const poster=icon==='cup'?14:retail?15:13;
        const width=retail?.79:1.14;
        a.finish=0;
        a.front(x+s*pane*.24,1.54,F+.092,width*.95,1.03,white,slot(poster));
        for(const k of pair)a.box(x+s*pane*.24,1.54+k*.524,F+.093,width,.035,.032,bright,'frltu');
        for(const k of pair){
          a.box(x+s*pane*.24+k*width*.388,2.048+(sill-2.048)/2,F+.091,.009,sill-2.048,.013,frame,'frl');
          a.box(x+s*pane*.24+k*width*.388,2.06,F+.109,.043,.043,.018,frame,'frltu');
        }
      }
      if(!retail&&!home) {
        a.box(x,.92,F+.09,pane-.12,.057,.048,bright,'frlt');
        a.box(x,.58,F+.09,pane-.12,.035,.048,bright,'frlt');
      }
    }
    a.finish=wood?4:1;
    const x=s*(W-.31);
    a.box(x,.26,F+.045,.54,.52,.08,trim,'frlt');
    for(let y=.57;y<sill-.15;y+=.49)a.front(x,y,F+.055,.523,.013,trim);
    if(wood)for(let j=-2;j<=2;j++)a.box(x+j*.081,sill/2,F+.053,.042,sill,.055,frame,'frl');
    if(s===1) {
      a.box(door/2+.11,1.39,F+.146,.224,.32,.072,steel,'frltu');
      a.front(door/2+.11,1.424,F+.188,.135,.13,0x457f91);
    }
  }
  // Door lintel, a strip of recessed lights and a street-facing canopy.
  a.finish=5;
  a.box(0,sill-.04,F-.01,w-.14,.073,.49,frame,'frlu');
  if(retail&&kind!=='market') {
    const striped=icon==='cup'?0xedcfa0:icon==='flower'?0xe3b8b4:paint;
    a.finish=old?1:6;
    for(const s of pair)awning(a,s*(door+frontage)/2,sill+.03,F+.08,frontage-.1,old?0x3d4245:striped,old?0x596369:ivory,old);
    a.finish=3;
    if(old){
      for(const s of pair){
        const x=s*(door/2+.57);
        a.box(x,sill-.28,F+.83,.025,.5,.025,0x3c3129);
        a.finish=7;lantern(a,x,sill-.68,F+.83,.232);a.finish=3;
      }
    }
    a.box(0,sill-.054,F+.385,door+.13,.09,.92,paint,'frltu');
    a.box(0,sill-.046,F+.846,door+.13,.065,.04,edge,'frlu');
  } else {
    const w2=kind==='market'?w-.32:Math.min(w*.76,door+7.5);
    a.box(0,sill-.104,F+.44,w2,.154,1.37,frame,'frltu');
    a.box(0,sill-.08,F+1.126,w2+.016,.128,.065,bright,'frltu');
    for(let x=.42;x<w2/2;x+=.86)for(const s of pair){
      a.box(s*x,sill-.18,F+.43,.061,.068,1.28,steel,'frlu');
      a.finish=7;
      a.box(s*x,sill-.216,F+.872,.172,.03,.105,ivory,'frlu');
      a.finish=5;
    }
  }
  a.finish=0;
  let sign;
  if(name) {
    sign=signage(name,visual);
    const signH=podium-sill-.17;
    const signW=Math.min(w-1.4,signH*(kind==='market'?8.5:retail?7.66:7.92));
    const cy=(podium+sill)/2-.029;
    a.box(0,cy,F+.29,signW+.132,signH+.057,.13,paint,'frltu');
    letters.front(0,cy,F+.361,signW,signH,white,sign.main);
    a.finish=5;
    for(const s of pair){
      a.box(s*(signW*.5+.058),cy,F+.338,.033,signH+.051,.083,edge,'frltu');
      a.box(0,cy+s*(signH*.5+.023),F+.346,signW+.159,.037,.058,edge,'frltu');
    }
    a.finish=0;
    for(const s of pair){
      const end=signW/2+.08,space=W-end-.25;
      if(space>.36){
        const n=Math.floor(space/.145);
        for(let j=0;j<n;j++){
          const x=s*(end+(j+.5)*space/n);
          a.box(x,cy,F+.263,.056,signH-.09,.061,kind==='market'&&j>n-4?edge:paint,'frl');
        }
      }
    }
    if(retail||kind==='gym'||kind==='home'||name.includes('人才')){
      const x=b.approach*(W-.87),Y=podium-.52;
      const z=F+.812;
      a.box(x,Y,F+.316,.132,1.72,.107,steel,'frltu');
      for(const k of pair)a.box(x,Y+k*.66,F+.54,.105,.095,.66,steel,'frltu');
      a.box(x,Y,z,.21,1.598,.925,frame);
      for(const s of pair){
        a.side(s,x+s*.111,Y,z,.889,1.542,edge);
        letters.side(s,x+s*.119,Y,z,.854,1.483,white,sign.side);
      }
    }
  }
  if(old) {
    if(!b.heritage)awning(a,0,h-crown*.36,F-.04,w,0x41484d,0x636963,true);
    for(const s of pair)a.box(s*(W-.63),podium+height/2,F-.05,.25,height,.29,0x7b4632,'frl');
  }
  if(b.heritage){
    a.finish=4;
    for(let j=0;j<=columns;j++){
      const x=(w-.68)*(j/columns-.5);
      a.box(x,podium+height/2,F+.021,.146,height,.184,0x623928,'frl');
      a.box(x,h-.448,F+.131,.281,.161,.587,0x63382a);
      a.box(x,h-.325,F+.167,.478,.082,.76,0x80503b);
    }
    a.box(0,h-.608,F+.041,w-.314,.173,.282,0x533026,'frlbu');
    for(const s of pair){
      const x=s*(W-1.096);
      a.box(x,h-.893,F+.527,.029,1.327,.028,0x643b2a);
      a.finish=7;
      lantern(a,x,h-1.562,F+.538,.328);
      a.finish=4;
    }
    a.finish=0;
  }
  const level=height/floors,cw=(w-(tower?.18:.34))/columns;
  for(let j=0;j<Math.min(floors,8);j++){
    const y=podium+j*level;
    if(!tower) {
      const band=old?0x6c4335:home?wall:trim;
      a.box(0,y+.084,F-.061,w-.28,.148,.38,band,'frltu');
    }
    if(j<(name?6:3))for(let k=0;k<columns;k++){
      windowReveal(a,b,cw*(k+.5-columns/2),y,cw,level,j,r);
    }
    if((home||retail)&&!b.heritage)for(let k=0;k<columns;k++) {
      const x=cw*(k+.5-columns/2);
      const hasBalcony=home?k%3!==1:kind==='cafe'?k%2===0&&j===0:old?j===0:r()>.72;
      if(hasBalcony)balcony(a,x,y,F,cw*.77,old?0x743823:trim,wall,r);
      else {
        if(r()>.33){
          compressor(a,x+cw*(k%2?.195:-.195),y,F,r);
        }
      }
    }
  }
  if((home||retail)&&!b.heritage)for(const s of pair){
    const x=s*(W-.31);
    a.finish=5;
    a.box(x,podium+height/2,F+.011,.114,height,.12,0xc2beb0,'frl');
    for(let j=0;j<Math.min(9,floors);j++)a.box(x,podium+(j+.31)*level,F+.015,.161,.09,.18,steel,'frl');
    a.finish=0;
  }
  // Side walls remain visible at crossings and in alleys.
  for(const s of pair){
    const sideX=s*(W-.043);
    a.side(s,sideX,.26,-.18,d-.42,.52,trim);
    for(let y=.53;y<podium;y+=.58)a.side(s,sideX,y,-.18,d-.42,.022,trim);
    a.side(s,sideX+s*.01,1.2,-F*.52,1.55,2.4,steel);
    a.side(s,sideX+s*.019,1.18,-F*.52,1.42,2.36,0x6d8385);
    for(let k=0;k<9;k++)a.side(s,sideX+s*.024,.37+.074*k,-F*.52,1.1,.038,0x334a50);
    if(!tower)for(let j=0;j<3;j++){
      const z=F*.59-2.73*j;
      a.side(s,sideX+s*.01,sill*.6,z,2.18,sill*.61,frame);
      a.side(s,sideX+s*.02,sill*.6,z,2.04,sill*.56,white,slot(11),1,.73);
      a.side(s,sideX+s*.026,sill*.6,z,.058,sill*.6,frame);
    }
  }
  if(name) {
    glazing.finish=wood||retail?1:2;
    const width=w*.963,z=F+3.42;
    glazing.quad([-width/2,.022,z],[width/2,.022,z],[width/2,.022,F+.093],[-width/2,.022,F+.093],white,[0,0,1,1]);
  }
  group.add(a.mesh(streetAtlas(),!!name));
  group.add(glazing.mesh(glass()));
  if(sign)group.add(letters.mesh(sign.mat));
  return sign;
}

// THREE.LOD's visit is already part of render traversal. Build each detailed
// street frontage at most once, when the player first comes within walking range.
class Frontage extends THREE.LOD {
  constructor(b){
    super();
    this.spec=b;
    this.addLevel(new THREE.Group(),0);
    this.addLevel(new THREE.Group(),(b.name?71:b.heritage?65:53)+Math.max(b.d,b.w)*.5,.1);
  }
  update(camera){
    super.update(camera);
    if(this.spec&&this.getCurrentLevel()===0){
      const near=this.levels[0].object;
      this.sign=closeUp(this.spec,near);
      this.spec=null;
      near.updateWorldMatrix(false,true);
    }
  }
}
export function makeBuilding(options={}){
  const b=layout(options);
  b.approach=options.sign===-1?-1:1;
  const g=new THREE.Group();
  g.name=options.name||options.kind||'街区';
  g.add(shell(b),new Frontage(b));
  return g;
}

// Only geometry is private to each building. Never dispose shared shaders,
// textures or sign sheets when streaming a district out of the world.
export function disposeBuilding(obj){
  if(!obj)return;
  obj.removeFromParent();
  obj.traverse(part=>{
    if(part instanceof Frontage){
      const sign=part.sign;
      if(sign&&--sign.refs===0){signs.delete(sign.id);freeSigns.push(sign.cell)}
      part.sign=part.spec=null;
    }else if(part.isMesh)part.geometry.dispose();
  });
  obj.clear();
}
