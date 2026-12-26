import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {browserRun,ready,frames,testURL,shot,gameURL} from './play.mjs';
import {newLife,visit,status} from './life.js';
import {places} from './map.js';

execFileSync(process.execPath,['build.mjs','--test'],{stdio:'inherit'});
execFileSync(process.execPath,['build.mjs'],{stdio:'inherit'});
const tests=[];
const pass=label=>{tests.push(label);console.log('PASS',label)};
function logic(){
 const s=newLife();let view;
 const api={show:o=>view=o,close:()=>view=null,toast:()=>{},advance:m=>{let n=s.minutes+m;s.day+=Math.floor(n/1440);s.minutes=n%1440},guide:()=>{view=null}};
 const go=(i=1)=>{const q=view?.choices[i-1];assert(q&&!q.disabled,'Missing answer '+i+' at '+view?.title);q.go()};
 const site=id=>visit(s,id,api);
 const answers=[2,1,3,3,2,1];
 const paths=['office','campus','civil','staff'];
 for(let i=0;i<4;i++){
   const key=paths[i],where=['office','campus','gov','gov'][i];s.energy=100;
   if(!i){site('jobs');go();go();go()}
   else{
     site(where);if(i>1)go(i-1);
     go();go();assert.equal(s.routes[key].stage,1);
     site('exam');go();go();
     go(answers[i]);assert.equal(s.routes[key].run.score,1);
     site('exam');go();go(answers[i+1]);go(answers[i+2]);assert.equal(s.routes[key].stage,2,key+' paper')
   }
   assert.equal(status(s).place,where);site(where);if(i>1)go(i-1);go();
   for(let j=0;j<3;j++)go(answers[i+j]);
   assert.equal(s.routes[key].stage,3,'passed interview '+key);go();go();assert.equal(s.job,key);
   const before=s.money;go();go();go();assert(s.money>=before+400);
   site('home');go();pass(key+' exams, interview, work, rest')
 }
 for(let i=0;i<5;i++){
   site('gov');go(2);go();go();go();site('home');go()
 }
 site('home');go(3);go();assert(s.owned);pass('earned home purchase');
 s.health=9;s.energy=100;site('clinic');go();assert.equal(s.health,100);
 s.health=38;site('home');go();assert.equal(s.health,78);pass('health and recovery')
}
logic();
await browserRun({viewport:{width:1440,height:900}},async p=>{
  const ev=(fn,arg)=>p.evaluate(fn,arg);
  const act=async k=>p.keyboard.press(k);
  const snap=async name=>{await p.waitForTimeout(240);await frames(p,2);await shot(p,name)};
  const info=()=>ev(()=>{const {g}=sim;return {s:g.s,x:g.player.x,z:g.player.z,room:g.room?.place.id,near:g.near?.label,panel:g.panel,heat:g.heat,driving:g.driving,holding:g.hold?.name,dialog:document.getElementById('dialogTitle')?.textContent}});
  const choose=async n=>{await p.locator('#dialog .choice').nth(n-1).click({timeout:3000})};
  const startAt=async id=>{
    await act('m');await p.locator('[data-id="'+id+'"]').click();await p.locator('#travel').click();
    await act('e');assert.equal((await info()).room,id,'enter '+id);await act('e')
  };
  const boot=async()=>{await p.goto(testURL);await ready(p)};
  await boot();
  assert.equal((await info()).s.health,100);
  const paths=await ev(dest=>dest.map(p=>sim.folk.paths.route(sim.g.player,p).length),Object.values(places));
  assert(paths.every(n=>n>0));pass('all destinations reachable');
  await act('f');assert((await info()).driving);
  await p.keyboard.down('w');await frames(p,27);await p.keyboard.up('w');
  await p.keyboard.down('Space');await frames(p,22);await p.keyboard.up('Space');
  assert((await info()).z< -16.9);
  await act('f');assert(!(await info()).driving);pass('keyboard driving, braking, exiting');
  await startAt('jobs');await choose(1);await choose(1);await choose(1);
  assert.equal((await info()).s.routes.office.stage,2);
  await choose(1);await startAt('office');
  await choose(1);await snap('interview');await choose(2);
  await act('Escape');await p.reload();await ready(p);
  assert.equal((await info()).room,'office');assert.equal((await info()).s.routes.office.run.index,1);
  await act('e');await choose(1);await choose(3);
  assert.equal((await info()).s.routes.office.stage,3);await choose(1);await choose(1);
  assert.equal((await info()).s.job,'office');await choose(1);await choose(1);await choose(3);
  assert.equal((await info()).s.money,2300);await snap('paycheck');await act('Escape');await act('x');pass('full employment via menus and saving mid-interview');
  await startAt('market');await choose(1);assert.equal((await info()).s.money,2297);await act('Escape');
  await ev(()=>{sim.held.add('w');sim.tick(40);sim.held.clear()});await act('r');
  assert.equal((await info()).dialog,'还没有结账');
  await choose(2);assert((await info()).heat===1);assert.equal((await info()).holding,'橙子');
  await act('g');assert.equal((await info()).s.money,2137);await act('Escape');await act('r');assert.equal((await info()).s.bag.橙子,1);pass('shop, item handling and surrender');
  await ev(()=>{const {g}=sim;let n=g.npcs[1];n.x=10;n.z=-20;n.route=[];n.wait=g.time+50;g.player.x=9.7;g.player.z=-18.78;g.yaw=0;g.city.refresh();sim.tick(2)});
  await act('e');assert.match((await info()).dialog,/好感/);await choose(1);await choose(1);assert.equal((await info()).s.friends.唐磊,6);
  await act('Escape');await act('q');await ev(()=>sim.tick(95));assert.equal((await info()).heat,1);
  assert((await info()).s.health<100);assert(await ev(()=>sim.g.cops.length>=2));await snap('pursuit');
  await ev(()=>sim.tick(640));assert.equal((await info()).dialog,'已接受处理');
  await act('Escape');await startAt('clinic');await choose(1);assert.equal((await info()).s.health,100);await act('x');
  pass('social interaction, combat, police pursuit, arrest, treatment');
  await ev(()=>{let {g}=sim;g.s.health=2;sim.folk.damage(9)});assert.equal((await info()).dialog,'送医休养');assert.equal((await info()).s.health,75);
  await act('Escape');pass('collapse and medical respawn');
  await ev(()=>{let {g,folk}=sim;g.player.x=-10;g.player.z=-58.35;g.car.x=-9;g.car.z=-58.35;g.car.angle=-Math.PI*.5;g.city.refresh();g.city.update(g.player,g.time,0,g.low);sim.act('f');sim.held.add('w');sim.tick(90);sim.held.clear();g.velocity=0;sim.tick(2)});
  assert((await info()).x< -15);await act('f');await act('e');assert.equal((await info()).room,'home');await act('x');pass('drive into apartment garage and enter home');
  for(const pId of ['cafe','food','library','exam','campus','gov','gym']){
    await startAt(pId);assert.equal((await info()).panel,'dialog');await act('Escape');await act('x')
  }
  pass('all 12 interior scenes');
  await act('l');await choose(1);assert.equal((await info()).s.delivery.index,0);
  await act('m');await p.locator('#travel').click();await act('e');await choose(1);
  assert.equal((await info()).s.delivery.carry,true);
  const earnedBefore=(await info()).s.money;
  await act('m');await snap('route');await act('Escape');
  await ev(()=>{const {g}=sim;const p=g.target();if(!p.extra)throw new Error('no target');g.player.x=p.x+1.48;g.player.z=p.z;g.yaw=Math.PI*1.5;sim.tick(3)});
  await frames(p,3);await act('e');await choose(1);
  assert((await info()).s.money>earnedBefore&&!(await info()).s.delivery);
  pass('accept, pick up, deliver to customer, receive courier pay');
  await ev(()=>{const {g}=sim;let n=g.npcs[0];g.player.x=10.15;g.player.z=23;n.x=10.75;n.z=24;n.wait=g.time+30;n.route=[];g.yaw=Math.PI;g.city.refresh();sim.tick(4)});
  await act('e');await choose(3);await choose(1);
  const met=await ev(()=>{let {g}=sim;sim.held.add('w');sim.tick(273);sim.held.clear();sim.tick(90);return [g.follower?.name,g.follower?.z,g.player.z,g.near?.label]});
  assert(met[0]==='许栀'&&met[1]>29&&met[3].includes('歇脚'),met.join(','));
  await act('e');assert.equal((await info()).dialog,'散步到公园');await act('Escape');
  pass('NPC companion walk to park');
  const spot=await ev(()=>{let {g}=sim;let b=g.city.seats.find(a=>a.x===39&&a.z===51.5);g.player.x=b.x;g.player.z=b.z-1.05;g.city.refresh();sim.tick(3);sim.act('e');sim.save();return !!g.seated});
  assert(spot);await p.reload();await ready(p);assert(Math.abs((await info()).z-50.45)<.04);
  pass('saved while seated, restored on a walkable spot');
  await ev(()=>{const {g}=sim;g.s.minutes=1250;g.weatherMode=2;sim.placeAt('cafe');g.player.z=-12;g.yaw=.08;g.player.x=10;g.facing=3.08});
  await snap('nightrain');
  assert.equal(await ev(()=>sim.renderer.getContext().getError()),0);pass('rain reflections and night lighting');
});
await browserRun({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1},async p=>{
 await p.goto(gameURL);await ready(p);await frames(p,3);await shot(p,'mobile');
 assert.equal(await p.evaluate(()=>typeof window.sim),'undefined');
 const joy=p.locator('#stick');const b=await joy.boundingBox();assert(b);
 const session=await p.context().newCDPSession(p);
 const touch=(type,dx=0,dy=0)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:b.x+b.width/2+dx,y:b.y+b.height/2+dy}]});
 await touch('touchStart');await touch('touchMove',0,-47);await frames(p,21);await touch('touchEnd');
 await p.locator('#menu [data-key="m"]').tap();await p.waitForTimeout(235);await shot(p,'mobile-map');
 await p.locator('[data-id="campus"]').tap();await p.locator('#travel').tap();await frames(p,2);
 await p.locator('#actions [data-key="e"]').tap();await frames(p,3);await p.locator('#actions [data-key="e"]').tap();
 await p.waitForTimeout(240);await shot(p,'mobile-dialog');assert.match(await p.locator('#dialogTitle').innerText(),/考研/);
 await p.locator('.choice').first().tap();await p.locator('.choice').first().tap();assert.match(await p.locator('#dialogTitle').innerText(),/准考证/);
 await p.setViewportSize({width:844,height:390});await frames(p,3);await shot(p,'mobile-landscape');
 pass('production build, touchscreen controls, portrait and landscape registration');
});
console.log(tests.length+' groups passed');

