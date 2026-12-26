import {createPerson,animatePerson} from './people.js';
import {recolorPerson} from './people.js';
import {blob} from './kit.js';
import {level} from './city.js';

const speaking={小乔:4,陈姐:6,阿杰:15,蒋师姐:10,胡主任:16,方馆长:5,小鹿:19,阿敏:17,罗哥:11,高远:9,何叔:5,夏师傅:5};
const visitors={
 jobs:[[1,-3.83,1.19],[15,4.71,3.26],[13,3,1.19]],
 campus:[[0,-3.82,1.19],[13,3.84,3.23],[1,-4.71,3.26]],
 gov:[[6,2.96,1.19],[5,-3.84,3.26],[3,4.72,3.26]],
 clinic:[[5,3.84,1.19],[12,-3.84,3.26]],
 cafe:[[10,3.68,.902,1],[13,3.68,-.407],[16,-3.68,3.56,1]],
 food:[[2,-3.68,.903,1],[14,-3.68,-.407],[3,3.68,2.24],[8,3.68,3.56,1]],
 office:[[15,-4.482,.74,1],[4,2.766,.74,1],[16,4.482,3.26,1],[3,-4.482,3.26,1]],
 library:[[1,-2.766,.74,1],[10,-4.482,.74,1],[15,4.482,3.26,1],[13,2.766,.74,1]],
 exam:[[1,-4.357,.073,1],[13,1.941,.073,1],[15,-4.357,3.66,1],[4,-1.941,1.87,1],[10,4.357,1.87,1],[0,4.357,3.66,1]],
 market:[[6,4.28,1.11,.5,'stand'],[8,-4.05,-.65,.5,'stand']],
 gym:[[14,4.5,.56,1,'run'],[18,-2.59,.56,1,'run']]
};
const pool=new Map();
function person(key,variant,detail=false){
 const id=key+'-'+variant;
 if(!pool.has(id)){
    const o=createPerson(variant,detail);if(key!=='speaker')o.add(blob(1,.73));
    pool.set(id,o)
 }
 return pool.get(id)
}
export function populate(room,t){
 let extras=[];
 for(let [id,x,z,dir=0,mode='sit'] of visitors[room.place.branch||room.place.id]||[]){
   const obj=person('extra'+extras.length,id);
   room.group.add(obj);obj.position.set(x,mode==='run'?.25:0,z);obj.rotation.y=dir*Math.PI;
   const speed=mode==='run'?3.5:0;extras.push({obj,mode,speed});
   for(let j=0;j<9;j++)animatePerson(obj,t-.45+.05*j,speed,mode)
 }
 room.extras=extras
}
export function animateRoom(room,t){
 for(const {obj,mode,speed} of room.extras)animatePerson(obj,t,speed,mode)
}
export function dialogueScene(g,scene){
 let portrait=null,proxy=null;
 function clear(){
   if(portrait){portrait.removeFromParent();portrait=null}
   if(proxy)proxy.visible=true;
   proxy=null;
   document.body.classList.remove('conversation');
   if(!g.driving)g.hero.visible=true
 }
 function frame(cam,t){
   const channel=g.focus;
   const enabled=channel&&g.panel==='dialog'&&innerWidth>=750&&innerHeight>=425;
   if(!enabled){
     if(cam.view?.enabled)cam.clearViewOffset();
     if(portrait)clear();
     return false
   }
   let n=g.talking||g.room?.staff;
   if(channel==='park')n={x:21.9,z:39.7,variant:5};
   if(channel==='bridge')n={x:7.05,z:128.71,variant:5};
   if(!n)return false;
   const id=Object.entries(speaking).find(([key])=>g.speaker?.includes(key))?.[1]??(g.room?g.room.place.variant:n.variant);
   let obj=person('speaker',id,true);
   if(portrait!==obj){
     clear();portrait=obj;scene.add(obj);
     recolorPerson(obj,n.colorway||0);
     document.body.classList.add('conversation')
   }
   proxy=g.talking?.obj||g.room?.npc;
   if(proxy)proxy.visible=false;
   g.hero.visible=false;
   let ang=g.talking?Math.atan2(g.player.x-n.x,g.player.z-n.z):0;
   let y=g.room?0:level(n.x,n.z);
   obj.position.set(n.x,y,n.z);obj.rotation.y=ang;
   animatePerson(obj,t,0,'talk');
   const scale=obj.scale.y;
   let d=1.47,camAngle=ang-.17;
   cam.position.set(n.x+Math.sin(camAngle)*d,y+1.48*scale,n.z+Math.cos(camAngle)*d);
   cam.lookAt(n.x,y+1.34*scale,n.z);
   const shift=(Math.min(440,innerWidth*.57)+innerWidth*.05)/2;
   cam.setViewOffset(innerWidth,innerHeight,shift,0,innerWidth,innerHeight);
   cam.updateMatrixWorld();
   return true
 }
 return {frame,clear}
}

