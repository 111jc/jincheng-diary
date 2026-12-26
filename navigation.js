import * as T from 'three';
import {dist} from './kit.js';
import {level} from './city.js';
import {streetAt,gap} from './map.js';

// Highlight only explicitly requested routes on the ground. The minimap
// follows the current objective even when the player is exploring freely.
function driveRoute(p,target) {
  const a=streetAt(p.x,p.z),b=streetAt(target.x,target.z);
  const align=v=>Math.round(v/gap)*gap;
  let start={x:a.angle?p.x:align(a.x),z:a.angle?align(a.z):p.z};
  let end={x:b.angle?target.x:align(b.x),z:b.angle?align(b.z):target.z};
  const points=[start];
  if(a.angle!==b.angle){
    points.push(a.angle?{x:end.x,z:start.z}:{x:start.x,z:end.z})
  }else if(a.angle&&start.z!==end.z){
    points.push({x:align(start.x),z:start.z},{x:align(start.x),z:end.z})
  }else if(!a.angle&&start.x!==end.x){
    points.push({x:start.x,z:align(start.z)},{x:end.x,z:align(start.z)})
  }
  points.push(end);return points
}
export function navigation(g,street,paths){
 let last={x:999,z:999},lastTarget='',route=[],driving=null,remaining=0;
 const shape=new T.Shape();
 shape.moveTo(0,.32);shape.lineTo(.36,.01);shape.lineTo(.36,-.2);
 shape.lineTo(0,.085);shape.lineTo(-.36,-.2);shape.lineTo(-.36,.01);shape.closePath();
 const arrows=new T.InstancedMesh(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    color:0xffce5c,transparent:true,opacity:.82,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
 }),42);
 arrows.frustumCulled=false;arrows.count=0;arrows.visible=false;street.add(arrows);
 const tmp=new T.Object3D();
 function buildRoute(target){
   const p=g.where();
   if(dist(p,last)>(g.driving?4.6:1.9)||lastTarget!==target.id||driving!==g.driving){
     last.x=p.x;last.z=p.z;lastTarget=target.id;driving=g.driving;
     route=driving?driveRoute(p,target):paths.route(p,target);
     const path=[last,...route,target];
     let run=0,n=0,next=driving?5:2.4;
     for(let i=1;i<path.length;i++){
       let a=path[i-1],b=path[i],len=dist(a,b);
       if(len<.01)continue;
       let ang=Math.atan2(a.x-b.x,a.z-b.z);
       while(next<run+len&&n<42){
         let f=(next-run)/len;
         let x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
         tmp.position.set(x,level(x,z)+.076,z);tmp.rotation.y=ang;
         tmp.scale.setScalar(driving?1.65:.87);tmp.updateMatrix();
         arrows.setMatrixAt(n++,tmp.matrix);
         next+=driving?5.65:2.65
       }
       run+=len
     }
     arrows.count=n;arrows.instanceMatrix.needsUpdate=true;
     remaining=run
   }
   return route
 }
 return {buildRoute,update(t){
   if(g.panel==='map')return;
   const target=g.target();
   if(!g.room)buildRoute(target);
   arrows.visible=!!(g.guide||target.extra||g.driving)&&!g.room&&!g.heat&&!g.panel&&!g.photo&&remaining>3.2;
   arrows.material.opacity=.62+Math.sin(t*3.6)*.16
 }}
}

