import {browserRun,ready,frames,testURL,shot} from './play.mjs';
const low=process.argv.includes('--low');
await browserRun({viewport:{width:1366,height:768}},async p=>{
  const start=Date.now();await p.goto(testURL);await ready(p);
  console.log('load ms', Date.now()-start);
  await p.evaluate(low=>{sim.g.quality=low?2:1;sim.quality(low)},low);
  const snap=async name=>{
     await frames(p,6);await shot(p,'people-'+name+(low?'-low':''));
     const info=await p.evaluate(async()=>{
       const {g,cam,renderer}=sim;
       const ms=[],vs=[];let t=performance.now();
       for(let i=0;i<35;i++){const next=await new Promise(r=>requestAnimationFrame(r));if(i)ms.push(next-t);t=next}
       let vec=cam.position.clone();let on=0,near=0;
       for(let n of g.pedestrians){
         if(n.hidden)continue;vec.set(n.x,1,n.z).project(cam);
         if(Math.abs(vec.x)<1&&Math.abs(vec.y)<1&&Math.abs(vec.z)<1){
           const d=Math.hypot(g.player.x-n.x,g.player.z-n.z);if(d<82)on++;if(d<32)near++
         }
       }
       return [g.foot.count,g.foot.visible.length,g.foot.detailed,on,near,Math.round(1000*ms.length/ms.reduce((a,b)=>a+b,0)),renderer.info.memory.textures]
     });console.log(name,info)
  };
  await snap('intro');await p.keyboard.down('w');await snap('walk');await p.keyboard.up('w');
  await p.evaluate(()=>{let {g}=sim;g.player.x=6.5;g.player.z=-71.9;g.yaw=-.27;g.facing=Math.PI+.27;g.time=17.5});await snap('crossing');
  await p.evaluate(()=>{let {g}=sim;g.player.x=4;g.player.z=4.3;g.yaw=-.58;g.facing=Math.PI+.58;g.time=8.55});await snap('junction');
  for(const id of ['east','shufang','jiaozi']){
    await p.evaluate(id=>{const {g}=sim;sim.travel(id);g.player.z+=12;g.pitch=.013;g.yaw=.28;g.facing=Math.PI-.28},id);await snap(id)
  }
  await p.evaluate(()=>{const {g}=sim;g.player.x=162.1;g.player.z=-992;g.yaw=.116;g.pitch=.124;g.facing=Math.PI-.116});await snap('eastside');
  await p.evaluate(()=>{const {g}=sim;g.player.x=9.86;g.player.z=-14;g.yaw=.11;g.pitch=.11;g.facing=Math.PI-.11;g.s.minutes=735;g.weatherMode=2});await snap('rain');
  await p.evaluate(()=>{sim.g.s.minutes=1330});await snap('night');
})

