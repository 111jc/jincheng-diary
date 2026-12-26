import {browserRun,frames,shot,ready,testURL} from './play.mjs';
const sites=['huanqiu','jiaozi','shufang','arena','east'];
await browserRun({viewport:{width:1440,height:810}},async p=>{
 const ev=(f,k)=>p.evaluate(f,k);
 const t=Date.now();await p.goto(testURL);await ready(p);
 console.log('boot',Date.now()-t,await ev(()=>({lod:sim.g.city.buildings.count,mem:sim.renderer.info.memory})));
 await ev(()=>{sim.g.quality=1;sim.quality(false)});
 async function snap(name){await frames(p,4);await shot(p,'v2-'+name)}
 await snap('start');
 await p.keyboard.press('m');await p.waitForTimeout(225);await snap('central');
 await p.locator('#scale').click();await p.waitForTimeout(220);await snap('atlas');
 await p.keyboard.press('Escape');
 for(const id of sites){
   await ev(id=>{sim.travel(id);sim.g.weatherMode=0;sim.g.s.minutes=605},id);await snap(id);
   console.log(id,await ev(()=>({player:sim.g.player,near:sim.g.near?.label,high:sim.g.city.buildings.count,mem:sim.renderer.info.memory})));
   await p.keyboard.press('e');await frames(p,3);console.log(await p.locator('#dialogTitle').innerText({timeout:3100}));await p.keyboard.press('Escape')
 }
 for(const [i,x,z,a] of [[0,-1792,-184,1.4],[1,1678,291,.04],[2,-535,-871,.3],[3,10,650,.24],[4,-8,863,3.1],[5,1754,-101,.15],[6,1051,341,.5],[7,-1239,-340,.07]]){
   await ev(([x,z,a])=>{const {g}=sim;g.player.x=x;g.player.z=z;g.yaw=a;g.pitch=.084;g.facing=Math.PI-a},[x,z,a]);await snap('district'+i)
 }
 for(let id of ['office','jobs','cafe','market','exam']){
   await ev(id=>{sim.controls.close();sim.travel(id);sim.enter(id);sim.act('e')},id);await p.waitForTimeout(285);await snap('person-'+id)
 }
})

