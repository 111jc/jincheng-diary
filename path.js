import {clamp,dist} from './kit.js';
import {limit,gap} from './map.js';

// Uniform grid for sidewalks, crossings, alleys and bridge decks. A single set
// of scratch buffers is shared by all residents and responding officers.
export function makePaths(solids) {
 const step=1.25,origin=Math.floor(limit/step),width=origin*2+1,size=width*width;
 const X=i=>(i%width-origin)*step,Z=i=>(Math.floor(i/width)-origin)*step;
 const coord=x=>clamp(Math.round(x/step)+origin,0,width-1);
 const at=(x,z)=>coord(x)+width*coord(z);
 const terrain=new Uint8Array(size),sizeLocal=560,localN=sizeLocal*sizeLocal;
 const cost=new Float32Array(localN),back=new Int32Array(localN),mark=new Int32Array(localN);
 const off=Float32Array.from({length:width},(_,i)=>Math.abs(X(i)-Math.round(X(i)/gap)*gap));
 for(let iz=0;iz<width;iz++)for(let ix=0;ix<width;ix++){
   const dx=off[ix],dz=off[iz],road=Math.min(dx,dz),cross=Math.max(dx,dz);
   terrain[iz*width+ix]=road<6.15?(cross>6&&cross<10?13:29):road>8.8&&road<11.8?10:13
 }
 for(const b of solids){
   const f=b.type==='river'?.35:.49;
   let minX=Math.max(0,Math.ceil((b.x-b.w/2-f)/step)+origin),maxX=Math.min(width-1,Math.floor((b.x+b.w/2+f)/step)+origin);
   let minZ=Math.max(0,Math.ceil((b.z-b.d/2-f)/step)+origin),maxZ=Math.min(width-1,Math.floor((b.z+b.d/2+f)/step)+origin);
   if(minX>maxX||minZ>maxZ)continue;
   for(let z=minZ;z<=maxZ;z++)terrain.fill(0,z*width+minX,z*width+maxX+1)
 }
 function clear(x,z){
   let i=at(x,z);if(terrain[i])return i;
   for(let r=1;r<30;r++)for(let a=-r;a<=r;a++)for(let s of [-1,1]){
     let p=at(x+a*step,z+r*s*step);if(terrain[p])return p;
     p=at(x+r*s*step,z+a*step);if(terrain[p])return p
   }
   return -1
 }
 let pass=0,heap=[],values=[];
 function push(id,f){
   let i=heap.length;
   while(i>0){
    let p=(i-1)>>1;if(values[p]<=f)break;
    heap[i]=heap[p];values[i]=values[p];i=p
   }
   heap[i]=id;values[i]=f
 }
 function pop(){
   const top=heap[0],node=heap.pop(),val=values.pop();
   if(heap.length){
    let i=0;
    while(true){
      let l=i*2+1,r=l+1;if(l>=heap.length)break;
      let j=r<heap.length&&values[r]<values[l]?r:l;
      if(val<=values[j])break;heap[i]=heap[j];values[i]=values[j];i=j
    }
    heap[i]=node;values[i]=val
   }
   return top
 }
 const dirs=[-1,1,-width,width,-width-1,-width+1,width-1,width+1];
 // Long trips use a chain of street intersections. The small A* search
 // window keeps scratch memory constant even on a multi-kilometre world.
 function route(a,b,chase=false){
   const dx=Math.abs(a.x-b.x),dz=Math.abs(a.z-b.z);
   if(Math.max(dx,dz)<440)return local(a,b,chase);
   const road=v=>clamp(Math.round((v-8)/gap)*gap+8,-limit+3,limit-3);
   const mid={x:road(a.x),z:road(a.z)};
   const span=Math.ceil(Math.max(dx,dz)/(gap*3));
   let start=a,path=[];
   for(let i=1;i<=span;i++){
     const end=i===span?b:{x:road(a.x+(b.x-a.x)*i/span),z:road(a.z+(b.z-a.z)*i/span)};
     const section=local(start,end,chase);
     if(section.length)path.push(...section);
     start=path.at(-1)||end
   }
   return path
 }
 function local(a,b,chase){
   const start=clear(a.x,a.z),goal=clear(b.x,b.z);if(start===goal||start<0||goal<0)return [];
   const gx=goal%width,gz=Math.floor(goal/width);
   const x0=clamp(Math.floor((gx+start%width-sizeLocal)/2),0,width-sizeLocal),
   z0=clamp(Math.floor((gz+Math.floor(start/width)-sizeLocal)/2),0,width-sizeLocal);
   const key=(x,z)=>x-x0+(z-z0)*sizeLocal;
   const sub=i=>key(i%width,Math.floor(i/width));
   const s=sub(start);
   ++pass;heap.length=values.length=0;mark[s]=pass;cost[s]=0;back[s]=-1;push(start,0);
   let guard=0;
   while(heap.length&&guard++<90000){
     let id=pop(),current=sub(id);if(mark[current]===-pass)continue;
     if(id===goal){
       let path=[],prev=0;
       while(id!==start&&id>=0){
         const previous=back[sub(id)],d=id-previous;
         if(d!==prev)path.push({x:X(id),z:Z(id)});
         prev=d;id=previous
       }
       return path.reverse()
     }
     mark[current]=-pass;
     for(let j=0;j<8;j++){
       const next=id+dirs[j],xx=next%width,zz=Math.floor(next/width);
       if(xx<x0||zz<z0||xx>=x0+sizeLocal||zz>=z0+sizeLocal)continue;
       const k=key(xx,zz);
       if(!terrain[next]||mark[k]===-pass||Math.abs(id%width-xx)>1)continue;
       if(j>3&&(!terrain[id+dirs[j%2]]||!terrain[id+dirs[j<6?2:3]]))continue;
       const v=cost[current]+(chase?10:terrain[next])*(j>3?1.4142:1);
       if(mark[k]===pass&&cost[k]<=v)continue;
       const dx=Math.abs(xx-gx),dz=Math.abs(zz-gz);
       back[k]=id;cost[k]=v;mark[k]=pass;push(next,v+(chase?10.55:12.65)*(Math.max(dx,dz)+.4142*Math.min(dx,dz)))
     }
   }
   return []
 }
 function visible(a,b){
   let n=Math.ceil(dist(a,b)/.8);
   for(let i=1;i<n;i++)if(!terrain[at(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n)])return false;
   return true
 }
 return {route,visible,free(x,z){const i=clear(x,z);return {x:X(i),z:Z(i)}}}
}

