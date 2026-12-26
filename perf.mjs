import {browserRun,ready,frames,testURL} from './play.mjs';
await browserRun({viewport:{width:1366,height:768}},async p=>{
 await p.goto(testURL);await ready(p);await frames(p,26);
 const gpu=await p.evaluate(()=>{const gl=sim.renderer.getContext();return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)});
 console.log(gpu);
 for(const [w,h,low] of [[1366,768,false],[1920,1080,false],[1280,720,true]]){
   await p.setViewportSize({width:w,height:h});
   await p.evaluate(low=>{const {g}=sim;g.quality=low?2:1;sim.quality(low);g.weatherMode=0;g.player.z=-14;g.player.x=9.86;g.yaw=.107},low);
   for(const test of ['street','walk','rain','bridge']){
     await p.evaluate(test=>{
       if(test==='walk')sim.held.add('w');
       else sim.held.clear();
       if(test==='rain')sim.g.weatherMode=2;
       if(test==='bridge'){sim.g.weatherMode=0;sim.g.s.minutes=1110;sim.placeAt('bridge')}
     },test);
     await frames(p,15);
     let res=await p.evaluate(async()=>{
       let start=performance.now(),ms=[],t=start;
       for(let i=0;i<85;i++){const r=await new Promise(resolve=>requestAnimationFrame(resolve));if(i)ms.push(r-t);t=r}
       ms.sort((a,b)=>a-b);
       return {fps:Math.round(ms.length*1000/ms.reduce((a,v)=>a+v,0)),p95:Math.round(ms[Math.round(ms.length*.95)]),mem:sim.renderer.info.memory}
     });
     console.log(w+'x'+h,low?'economy':'full',test,res)
   }
 }
})

