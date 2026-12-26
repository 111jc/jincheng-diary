import {clamp,dist} from './kit.js';
// Only environmental and interface effects. The mix starts on a user gesture.
export function soundSystem(g){
 let ctx,out,noise,engine,gain,siren,sirenLevel,foot=0,bird=0;
 function unlock(){
  if(!g.audio)return;
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  try{
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   out=ctx.createGain();out.gain.value=.42;out.connect(ctx.destination);
   noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noise.getChannelData(0);
   for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   engine=ctx.createOscillator();engine.type='triangle';gain=ctx.createGain();gain.gain.value=0;
   engine.connect(gain).connect(out);engine.start();
   siren=ctx.createOscillator();sirenLevel=ctx.createGain();sirenLevel.gain.value=0;
   siren.connect(sirenLevel).connect(out);siren.start()
  }catch{}
 }
 function pulse(f0,f1,len,vol,noisy=false){
   if(!out||!g.audio)return;
   let s,gain=ctx.createGain(),t=ctx.currentTime,filter=ctx.createBiquadFilter();
   if(noisy){s=ctx.createBufferSource();s.buffer=noise;s.loop=true;filter.type='lowpass';filter.Q.value=.8}
   else{s=ctx.createOscillator()}
   const freq=noisy?filter.frequency:s.frequency;
   freq.setValueAtTime(f0,t);freq.exponentialRampToValueAtTime(f1,t+len);
   gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(vol,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
   if(noisy)s.connect(filter).connect(gain);else s.connect(gain);
   gain.connect(out);s.start(t);s.stop(t+len+.02);
   s.onended=()=>{s.disconnect();filter.disconnect();gain.disconnect()}
 }
 function play(key){
   switch(key){
    case 'punch': pulse(4600,310,.19,.24,true);break;
    case 'hit':case 'hurt': pulse(165,43,.19,.48);pulse(1980,138,.16,.44,true);break;
    case 'alert':pulse(717,1225,.35,.12);break;
    case 'drive':pulse(216,51,.39,.32);break;
    case 'open':pulse(470,640,.1,.12);break;
    case 'pickup':pulse(732,1446,.14,.14);break;
    default:pulse(820,522,.058,.09)
   }
 }
 function update(t,dt,weather){
   if(!out)return;
   const active=g.audio&&!document.hidden;
   out.gain.setTargetAtTime(active?.39:0,ctx.currentTime,.035);
   const mot=g.driving&&!g.panel;
   gain.gain.setTargetAtTime(mot?.14:0,ctx.currentTime,.11);
   engine.frequency.setTargetAtTime(58+Math.abs(g.velocity)*4.1,ctx.currentTime,.045);
   siren.frequency.setTargetAtTime(768+Math.sin(t*5)*211,ctx.currentTime,.045);
   let d=g.cops?.length?Math.min(...g.cops.map(n=>dist(g.player,n))):100;
   sirenLevel.gain.setTargetAtTime(g.heat&&!g.panel?.062*clamp(1-d/61):0,ctx.currentTime,.12);
   if(!active||g.panel)return;
   if(!g.driving&&g.speed>.35&&g.alt===0&&t>foot){
     foot=t+(g.speed>3?.255:.38);pulse(1710,225,.16,.12,true)
   }
   if(!g.room&&t>bird){
     bird=t+2.4+Math.random()*6;
     if(weather===0&&g.s.minutes>385&&g.s.minutes<1100){
       pulse(2150,3650,.118,.029);setTimeout(()=>pulse(3270,2120,.175,.019),145)
     }
   }
 }
 function mute(){if(out)out.gain.value=0}
 return {unlock,play,update,mute}
}

