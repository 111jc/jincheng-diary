import * as T from 'three';
export const TAU=Math.PI*2, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), rand=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const unit=new T.BoxGeometry(1,1,1), ico=new T.IcosahedronGeometry(1), ball=new T.SphereGeometry(1,9,6), ring=new T.CylinderGeometry(1,1,1,10), cone=new T.CylinderGeometry(.06,1,1,10);
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.FrontSide});
const matrix=new T.Matrix4(), q=new T.Quaternion(), euler=new T.Euler(), p=new T.Vector3(), v=new T.Vector3(), normal=new T.Matrix3(),c=new T.Color();
// Append small primitives to one indexed, vertex-coloured buffer.
export class Kit {
  constructor(){this.pos=[];this.norm=[];this.col=[];this.ix=[]}
  add(g,color,x,y,z,w,h,d,ry=0,rz=0,rx=0){
    matrix.compose(p.set(x,y,z),q.setFromEuler(euler.set(rx,ry,rz,'YXZ')),v.set(w,h,d));
    normal.getNormalMatrix(matrix);c.set(color);
    let base=this.pos.length/3, a=g.attributes.position, b=g.attributes.normal;
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(matrix);this.pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(b,i).applyNormalMatrix(normal);this.norm.push(v.x,v.y,v.z);this.col.push(c.r,c.g,c.b);
    }
    if(g.index)for(const i of g.index.array)this.ix.push(i+base);else for(let i=0;i<a.count;i++)this.ix.push(i+base);
    return this
  }
  box(...a){return this.add(unit,...a)}
  crown(...a){return this.add(ico,...a)}
  oval(...a){return this.add(ball,...a)}
  pole(...a){return this.add(ring,...a)}
  cone(...a){return this.add(cone,...a)}
  line(color,x,y,z,a,b,c,r,thin=false){
    v.set(a-x,b-y,c-z);let len=v.length();return this.add(thin?cone:ring,color,(x+a)/2,(y+b)/2,(z+c)/2,r,len,r,Math.atan2(v.x,v.z),0,Math.acos(v.y/len))
  }
  mesh(cast=true,receive=true,material=mat){
    const g=new T.BufferGeometry();
    for (const [k,a] of [['position',this.pos],['normal',this.norm],['color',this.col]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
    g.setIndex(this.ix);
    const m=new T.Mesh(g,material);m.castShadow=cast;m.receiveShadow=receive;return m
  }
}
export function texture(w,h,draw){
  const a=document.createElement('canvas');a.width=w;a.height=h;
  draw(a.getContext('2d'),w,h);
  const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function panel(tex,w,h,x,y,z,angle=0,lit=false){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new (lit?T.MeshBasicMaterial:T.MeshLambertMaterial)({map:tex,transparent:false,side:T.DoubleSide}));
  m.rotation.y=angle;m.position.set(x,y,z);m.receiveShadow=!lit;return m
}
export function label(str,bg='#17685d',fg='#fff9e6',small='',width=512){
  return texture(width,160,(g,w,h)=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+Math.min(small?86:110,(w-24)/str.length)+'px "Microsoft Yahei",sans-serif';
    g.fillText(str,w*.5,small?62:82,w-12);
    if(small){g.font='bold 31px Arial';g.fillText(small,w*.5,131,w-30)}
  })
}
export function floor(tex,w,d,x,z,y=0){
  const m=panel(tex,w,d,x,y,z);m.rotation.x=-Math.PI/2;m.material.side=T.FrontSide;return m
}
let blobGeo,blobMat;
export function blob(w,d,x=0,z=0){
  if(!blobGeo){
    blobGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    blobMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(64,64,g=>{
      const grad=g.createRadialGradient(32,32,0,32,32,32);
      grad.addColorStop(0,'#16232dab');grad.addColorStop(.48,'#16232d70');grad.addColorStop(1,'#16232d00');
      g.fillStyle=grad;g.fillRect(0,0,64,64)
    })});
  }
  const m=new T.Mesh(blobGeo,blobMat);m.scale.set(w,1,d);m.position.set(x,.025,z);return m
}
export function decalTex(base,mode){
  const r=rand(316);
  const tex=texture(512,512,(g,w,h)=>{
    g.fillStyle=base;g.fillRect(0,0,w,h);
    if(mode==='paver'||mode==='wood'){
      const wood=mode==='wood',tw=wood?256:128,th=64;
      for(let i=0;i<8;i++)for(let j=-1;j<512/tw;j++){
        const x=j*tw+(i%2)*tw/2,y=i*th;
        g.fillStyle=wood?'#5b412f':'#868789';g.fillRect(x,y,tw,th);
        g.fillStyle=base;g.fillRect(x+1,y+1,tw-2,th-2);g.fillStyle='rgba(255,255,255,'+(r()*.13)+')';g.fillRect(x+1,y+1,tw-2,th-2);
        g.fillStyle='#ffffff58';g.fillRect(x+1,y+1,tw-2,1)
      }
    }
    let data=g.getImageData(0,0,w,h);
    for(let i=0;i<data.data.length;i+=4){let delta=(r()-.5)*(mode==='road'?23:mode==='grass'?32:10);for(let a=0;a<3;a++)data.data[i+a]+=delta}
    g.putImageData(data,0,0);
    if(mode==='grass')for(let i=0;i<2100;i++){g.fillStyle=i%2?'#31553138':'#fff49e4d';g.fillRect(r()*w,r()*h,2+r()*2,r()*5+2)}
  });tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex
}
export function tileFloor(t,w,d,x,z,y,scale=6){
  let cp=t.clone();cp.repeat.set(w/scale,d/scale);cp.needsUpdate=true;
  return floor(cp,w,d,x,z,y)
}

