import * as T from 'three';
import {Kit,blob,dist,clamp,TAU} from './kit.js';
import {loadMaps,environment} from './nature.js';
import {places,limit} from './map.js';
import {ui,clock} from './ui.js';
import {newLife,journal,visit,status,useItem,giveItem} from './life.js';
import {makeInterior} from './interiors.js';
import {level,createCity} from './city.js';
import {createPerson,animatePerson,loadBodies} from './people.js';
import {loadHeads} from './head.js';
import {loadBuildingMaterials} from './buildings.js';
import {tour} from './landmarks.js';
import {crowd,solidAt,turnBy} from './actors.js';
import {soundSystem} from './sound.js';
import {dressStreet} from './streetlife.js';
import {populate,animateRoom,dialogueScene} from './cast.js';
import {mirrors} from './reflect.js';
import {navigation} from './navigation.js';
import {delivery} from './delivery.js';
import {makeLens} from './lens.js';

const $=id=>document.getElementById(id);
const slot='jcd-2026-v3';
const parse=()=>{try{return JSON.parse(localStorage.getItem(slot))||{}}catch{return {}}};
const saved=parse(),touch=matchMedia('(pointer:coarse)').matches||innerWidth<701;
const player={x:9.86,z:-14,...saved.position};
const g={player,car:{x:4.52,z:-16.7,angle:0,...saved.car},s:{...newLife(),...saved.s},touch,room:null,
 panel:'',yaw:saved.yaw??.107,pitch:.115,zoom:4.48,facing:Math.PI-.107,velocity:0,driving:false,alt:0,vy:0,dragAge:3,
 heat:saved.heat||0,escape:0,contain:0,punch:-1,hurt:-1,guide:saved.guide||'',speed:0,talking:null,near:null,
 pickup:null,hold:null,weatherMode:saved.weatherMode??-1,variant:saved.variant??0,quality:saved.quality??0,audio:saved.audio??true,
 seated:null,low:false,photo:false,time:0,frames:0};
g.s.taken??={};g.s.health=clamp(g.s.health,1,100);
const held=new Set();
let fpsAvg=60,recorder='',sessionTime=0,lastSave=0,minuteFraction=0,down=null,stick=null;
const joy={x:0,y:0};
const canvas=$('world'),street=new T.Group(),scene=new T.Scene(),cam=new T.PerspectiveCamera(57,innerWidth/innerHeight,.068,3300);
const controls=ui(g,act);
const dialogue=dialogueScene(g,scene);
const audio=soundSystem(g);
const api=g.api={show:controls.show,close:controls.close,toast:controls.toast,advance,guide:guideTo};
const getPlace=id=>places[id]||g.city?.shops?.get(id);
g.target=()=>getPlace(g.guide)||g.orders?.orderTarget()||places[status(g.s).place]||places.jobs;
g.where=()=>g.room?.place||player;
g.weather=()=>g.weatherMode>=0?g.weatherMode:[0,0,1,2,1,0,0,1,0,2,0,1][(g.s.day*5+Math.floor(g.s.minutes/145)+4)%12];
g.save=save;g.sound=audio.play;g.resetKeys=resetKeys;g.travel=travel;g.leave=leave;g.placeAt=placeAt;
let renderer,env,folk,details,renderReflection,renderFrame,storedStaff={},streetItems=[],homeSpot=null;
function save(){
  if(!g.city)return;
  const p=g.room?.out||(g.seated&&homeSpot)||g.where(),s=g.s;
  try{
    localStorage.setItem(slot,JSON.stringify({s,car:{x:g.car.x,z:g.car.z,angle:g.car.angle},position:{x:p.x,z:p.z},driving:g.driving,heat:g.heat,
      guide:g.guide,variant:g.variant,yaw:g.room?.out.yaw??g.yaw,weatherMode:g.weatherMode,quality:g.quality,audio:g.audio,room:g.room?.place.id,holding:g.hold?.name}));
    recorder='存档已保存在本机'
  }catch{recorder='浏览器未允许本地存档，本次进度只在此窗口保留'}
}
function advance(minutes){
 const s=g.s,day=s.day,raw=s.minutes+Math.max(0,Math.round(minutes));
 s.day+=Math.floor(raw/1440);s.minutes=raw%1440;
 if(s.day!==day&&folk){
   for(let item of streetItems)item.obj.visible=true;
   if(g.room)g.room.item.obj.visible=true
 }
}
function guideTo(id){
 if(!getPlace(id))return;
 controls.close();if(g.room&&g.room.place.id!==id)leave();
 g.guide=id;controls.toast('已标记 '+places[id].name+' · M 打开地图乘车');save()
}
function denied(){
 if(!g.heat)return false;
 controls.toast('追捕中，暂时无法进行这项活动');return true
}
function placeAt(id){
 if(g.room)leave();g.seated=null;homeSpot=null;
 if(g.follower)folk.endWalk();
 const p=getPlace(id);player.x=p.x;player.z=p.z;
 if(id==='bridge')player.x=6.94;
 g.yaw=p.landmark?0:p.sign?Math.PI*.5*p.sign:Math.PI*.85;g.pitch=p.landmark?(id==='jiaozi'?-.215:-.105):.115;g.facing=Math.PI-g.yaw;g.alt=0;g.vy=0;
 if(g.guide===id)g.guide='';g.city.refresh();g.city.update(player,g.time,0,g.low)
}
function travel(id){
 if(g.heat){controls.close();denied();return}
 if(g.s.delivery?.carry){controls.close();controls.toast('包裹在手，请步行或开车送达');return}
 controls.close();if(g.driving)folk.toggleDrive(true);
 if(g.room)leave();advance(8);placeAt(id);g.guide='';
 controls.toast('抵达'+places[id].name+' · '+(touch?'点互动按钮':'按 E 互动'));save()
}
function setHero(id){
 if(g.hero){g.hero.removeFromParent();g.hero.traverse(o=>o.skeleton?.dispose())}
 const hero=createPerson(id,true);hero.add(blob(1.15,.88));scene.add(hero);g.hero=hero;g.variant=id;hero.visible=!g.driving;
 if(g.hold)hero.userData.hand.add(g.hold.obj)
}
const propCache=new Map();
function prop(name){
 if(!propCache.has(name)){
   let k=new Kit();
   if(name==='矿泉水'){
      k.pole(0xb5e6f0,0,.11,0,.053,.218,.053).pole(0x338da4,0,.119,0,.055,.08,.055)
       .pole(0xe9fcfc,0,.086,0,.056,.011,.056).cone(0xbde4f1,0,.235,0,.053,.061,.053).pole(0x1764b2,0,.26,0,.031,.028,.031)
   }else if(name==='橙子'){
      k.oval(0xff9626,0,.087,0,.096,.089,.094).oval(0x74963b,.031,.18,.005,.043,.009,.019,.7,.37)
   }else{
      k.oval(0xd49244,0,.059,0,.156,.08,.084,.35);for(let i=-1;i<=1;i++)k.oval(0xffca79,i*.061,.128,-i*.02,.014,.014,.047,.1)
   }
   propCache.set(name,k.mesh())
 }
 return propCache.get(name).clone()
}
function addItem(parent,item,key){
 let a={...item,key},p=prop(item.name),group=new T.Group();group.add(p,blob(.34,.31));p.scale.setScalar(1.36);
 group.position.set(a.x,.034,a.z);group.visible=g.s.taken[key]!==g.s.day;parent.add(group);a.obj=group;
 return a
}
function carry(name){
 const m=prop(name);m.position.set(0,-.074,.047);g.hero.userData.hand.add(m);g.hold={name,obj:m};
}
function pick(){
 if(g.driving||g.seated)return;
 if(g.hold){
   const name=g.hold.name;g.hold.obj.removeFromParent();g.hold=null;giveItem(g.s,name);
   controls.toast(name+'已收入背包');audio.play('pickup');save();return
 }
 const i=g.pickup;if(!i)return;
 function take(){
  i.obj.visible=false;g.s.taken[i.key]=g.s.day;carry(i.name);g.pickup=null;
  controls.toast('拿起了'+i.name+' · '+(touch?'点击收进背包':'再按 R 收进背包'));audio.play('pickup');save()
 }
 if(i.steal){
   controls.show({title:'还没有结账',person:'好邻超市',body:'这是货架上掉落的商品。未经付款带走会触发报警。',choices:[
    {label:'放回原处',hint:'去收银台正常购买',go:controls.close},
    {label:'直接拿走',hint:'会被通缉',go:()=>{controls.close();take();folk.crime('超市失窃')}}]})
 }else take()
}
function enter(id,restoring=false){
 if(!restoring&&denied())return;
 if(id==='park'||id==='bridge'){g.focus=id;visit(g.s,id,api);return}
 const place=getPlace(id);if(!place)return;
 if(place.landmark){if(g.guide===id)g.guide='';tour(g.s,id,api);return}
 if(g.follower)folk.endWalk();
 if(g.guide===id)g.guide='';
 const kind=place.branch||id;
 const room=makeInterior(place.branch?places[kind]:place,g.s);room.place=place;room.out={x:player.x,z:player.z,yaw:g.yaw};
 const staff=storedStaff[kind]??=(createPerson(place.variant));
 staff.position.set(room.staff.x,0,room.staff.z);staff.rotation.y=0;
 if(!staff.userData.staff){staff.userData.staff=true;staff.add(blob(1,.7))}
 room.npc=staff;room.group.add(staff);
 populate(room,sessionTime);
 room.item=addItem(room.group,{...room.item,steal:kind==='market'},'room_'+id);
 street.visible=false;scene.add(room.group);g.room=room;
 player.x=0;player.z=3;g.alt=g.vy=0;g.yaw=0;g.pitch=.155;g.facing=Math.PI;
 if(!restoring){audio.play('open');controls.toast(place.name+' · '+(touch?'点右下角办理业务':'按 E 互动，X 出门'))}
 save()
}
function leave(){
 if(!g.room)return;
 const {out,group}=g.room;player.x=out.x;player.z=out.z;
 g.room.npc.removeFromParent();scene.remove(group);g.room.dispose();g.room=null;street.visible=true;
 g.yaw=out.yaw+Math.PI;g.pitch=.115;g.facing=Math.PI-g.yaw;g.alt=g.vy=0;g.near=null;g.pickup=null;audio.play('open');save()
}
function visitDesk(){
 const p=g.room.place;
 g.focus='staff';g.facing=Math.atan2(g.room.staff.x-player.x,g.room.staff.z-player.z);visit(g.s,p.branch||p.id,api)
}
function getNear(){
 g.near=null;g.pickup=null;
 if(g.driving||g.heat)return;
 if(g.seated){g.near={label:'起身',go:stand};return}
 let things=g.room?[g.room.item]:streetItems;
 if(!g.hold)for(let a of things)if(a.obj.visible&&dist(player,a)<2.05){g.pickup=a;break}
 if(g.room){
   let p=g.room.place;
   g.near=player.z>4.04&&Math.abs(player.x)<1.4?{label:'走出'+p.name,go:leave}:
     {label:p.id==='home'?'回家休息 / 购房':p.id==='exam'?'参加考试':'与'+p.person.split(' ').at(-1)+'交流',title:p.person,world:g.room.staff,go:visitDesk};return
 }
 if(g.follower&&dist(player,places.park)<8&&dist(g.follower,player)<7.5){
    const friend=g.follower;
    g.near={world:friend,label:'一起在公园歇脚',title:friend.name+' · 同行中',go:()=>folk.endWalk(true)};return
 }
 const order=g.orders?.near();if(order){g.near=order;return}
 const by=Object.values(places).find(p=>dist(p,player)<(p.landmark?17:p.id==='park'?7.4:p.id==='bridge'?11.2:3.25))||g.city.branches.find(p=>dist(p,player)<3.25);
 const resident=folk.nearCitizen();
 if(resident&&(!by||dist(player,by)>2.18&&dist(resident.world,player)<1.91)){g.near=resident;return}
 if(by){
   const outside=by.landmark||by.id==='park'||by.id==='bridge';
   g.near={label:(outside?'逛逛':'进入')+by.name,title:outside?'':by.name,world:by,go:()=>enter(by.id)};return
 }
 if(Math.abs(player.x+20.4)<6.8&&Math.abs(player.z+58.4)<3.8){g.near={label:'从车库回家',go:()=>enter('home')};return}
 let seat=g.city.localSeats.find(a=>dist(a,player)<1.8);
 if(seat)g.near={label:'坐下歇脚',go:()=>{
    homeSpot={x:player.x,z:player.z};g.seated=seat;player.x=seat.x+Math.sin(seat.turn)*.19;player.z=seat.z+Math.cos(seat.turn)*.19;g.facing=seat.turn;g.yaw=Math.PI-seat.turn;
    advance(12);g.s.energy=Math.min(100,g.s.energy+8);controls.toast('休息 12 分钟 · 精力 +8')
 }}
}
function stand(){
 if(g.seated&&homeSpot){player.x=homeSpot.x;player.z=homeSpot.z}
 g.seated=null;homeSpot=null
}
function resetKeys(){
 held.clear();joy.x=joy.y=0;down=null;stick=null;$('stick').firstElementChild.style.transform='none'
}
const choice=(label,hint,go)=>({label,hint,go});
function settings(){
 controls.show({title:'锦城日记',person:'设置与操作',body:'刚刚毕业，今天从春熙路出发。工作、读研、考公或考编，都可以在毕业手记里安排。\n'+(recorder||'进度将自动保存在这台设备。'),
 choices:[
 choice('操作说明','移动 · 开车 · 交谈 · 冲突',help),
 choice('时间与天气','当前 '+clock(g.s.minutes)+' · '+['晴天','多云','小雨'][g.weather()],weatherMenu),
 choice('画质与声音',['自适应','高画质','流畅'][g.quality]+' · 音效'+(g.audio?'开启':'关闭')+' · '+Math.round(fpsAvg)+' FPS',graphics),
 choice('更换角色',g.variant?'换成男生':'换成女生',()=>{setHero(g.variant?0:1);controls.close()}),
 choice('街头摄影','隐藏界面 · 按 P 或点右上角返回',()=>{controls.close();act('p')}),
 choice('存档管理','保存进度 · 回到出生点 · 新游戏',storageMenu)]})
}
function help(){
 controls.show({title:'怎么玩',person:'操作说明',body:touch?
 '左下角摇杆移动，推到底奔跑。拖动画面转头。右上角打开地图、手记、背包。\n靠近门口、居民或地上的物品，点右下角互动。驾驶时向上加速、向下倒车，左右转向。\n打中行人会触发追捕。被抓会罚款，受伤后可以就医或睡觉。':
 'WASD 移动，Shift 跑，空格跳。拖动转头，滚轮调距离，C 回正。\nE 进门、交谈、坐下。X 出门。R 拿起或收好物品。\nF 上下车，V 呼叫车，L 接配送单。W 加速，S 倒车，A / D 转向，空格刹车。\nQ 近身出拳，击中行人会被通缉。G 配合处理。受伤可去医院或睡觉。\nM 地图，J 毕业手记，B 背包，H 设置，P 摄影，Esc 关闭。对话可按数字键选择。',
 choices:[choice('查看毕业手记','选择未来方向',()=>journal(g.s,api)),choice('返回设置','',settings)]})
}
function weatherMenu(){
 controls.show({title:'时间与天气',person:'第 '+g.s.day+' 天 · '+clock(g.s.minutes),body:'自动天气随游戏时间变化。也可以指定天空状况，或直接等到傍晚。',choices:[
   ...['自动天气','晴天','多云','小雨'].map((n,i)=>choice(n,g.weatherMode===i-1?'当前选择':'',()=>{g.weatherMode=i-1;controls.close()})),
   choice('等到下一时段','依次到达清晨、午后、黄昏、夜晚',()=>{if(g.heat){controls.close();denied();return}const t=[480,840,1110,1260,1920].find(t=>t>g.s.minutes);advance(t-g.s.minutes);controls.close()}),choice('返回设置','',settings)
 ]})
}
function graphics(){
 controls.show({title:'画质与声音',person:'显示选项',body:'自适应模式根据运行速度调节清晰度与远景细节。',choices:[
  ...['自适应','高画质','流畅'].map((label,i)=>choice(label,g.quality===i?'正在使用':['自动调节分辨率','更远视距与动态阴影','缩短视距，减少绘制负担'][i],()=>{g.quality=i;quality(i===2||i===0&&touch);graphics()})),
  choice(g.audio?'关闭音效':'开启音效','脚步、车辆和环境音',()=>{g.audio=!g.audio;audio.unlock();graphics()}),
  choice('返回设置','',settings)]})
}
function storageMenu(){
 controls.show({title:'存档管理',person:'锦城日记',body:recorder,choices:[
   choice('立即保存','本机浏览器',()=>{controls.close();save();controls.toast(recorder)}),
   choice('返回春熙路','脱离卡住的位置，保留个人进度',()=>{
     controls.close();if(denied())return;if(g.driving)folk.toggleDrive(true);if(g.room)leave();stand();player.x=9.86;player.z=-14;g.yaw=.107;g.facing=Math.PI-g.yaw;g.pitch=.115;save()
   }),
   choice('开始新游戏','会先要求确认',()=>controls.show({title:'重新开始？',body:'这会清除这台设备上的游戏进度。',choices:[
      choice('保留当前存档','',settings),choice('清除进度并重新开始','无法恢复',()=>{try{localStorage.removeItem(slot)}catch{}g.save=()=>{};window.onpagehide=null;location.reload()})
   ]})),choice('返回设置','',settings)
 ]})
}
function act(key){
 if(!folk)return;
 audio.unlock();
 if(g.panel){
   if(['escape','h','m','b','j'].includes(key)){controls.close();return}
   if(key>='1'&&key<='9'&&key.length===1)controls.select(Number(key)-1);
   return
 }
 if(key==='p'||g.photo&&key==='escape'){g.photo=!g.photo;$('hud').classList.toggle('photo',g.photo);return}
 switch(key){
   case 'escape':case 'h':settings();break;
   case 'm':controls.map();break;
   case 'l':g.orders.open();break;
   case 't':if(g.follower)folk.endWalk();break;
   case 'j':if(!denied())journal(g.s,api);break;
   case 'b':if(!denied())useItem(g.s,api);break;
   case 'c':g.yaw=g.driving?g.car.angle:Math.PI-g.facing;g.pitch=.115;g.zoom=4.48;break;
   case 'x':leave();break;
   case 'e':getNear();if(g.near){audio.play('tap');g.near.go()}else if(!g.driving)controls.toast('靠近店门、长椅或市民即可互动');break;
   case 'r':pick();break;
   case 'v':folk.callCar();break;
   case 'f':folk.toggleDrive();save();break;
   case 'q':folk.punch();break;
   case 'g':if(g.heat)folk.arrested();break;
   case ' ':if(g.driving&&touch)g.velocity=0;
     else if(!g.driving&&g.alt===0&&!g.seated&&!g.room)g.vy=4.7;
     break
 }
}
function inputs(){
 const special={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',Space:' '};
 const keyFor=e=>special[e.code]||(e.code.startsWith('Key')?e.code.slice(3).toLowerCase():e.key.toLowerCase());
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   const k=keyFor(e);
   if([' ','w','s','a','d','q','e','r','f','escape'].includes(k)&&!g.panel)e.preventDefault();
   if(!g.panel)held.add(k);
   if(!e.repeat)act(k)
 });
 window.addEventListener('keyup',e=>held.delete(keyFor(e)));
 window.addEventListener('blur',resetKeys);
 window.onpagehide=save;
 document.addEventListener('visibilitychange',()=>{if(document.hidden){resetKeys();audio.mute();g.save()}});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.onpointerdown=e=>{audio.unlock();if(down)return;canvas.setPointerCapture(e.pointerId);down={id:e.pointerId,x:e.clientX,y:e.clientY}};
 canvas.onpointermove=e=>{
  if(!down||e.pointerId!==down.id||g.panel)return;
  g.yaw+=(e.clientX-down.x)*(touch?.006:.00455);
  g.pitch=clamp(g.pitch+(e.clientY-down.y)*.0035,-.89,1.13);
  down.x=e.clientX;down.y=e.clientY;g.dragAge=0
 };
 canvas.onlostpointercapture=canvas.onpointerup=()=>{down=null};
 canvas.onwheel=e=>{g.zoom=clamp(g.zoom+e.deltaY*.0036,2.15,7.6)};
 const el=$('stick');
 function pushStick(e){
   const b=el.getBoundingClientRect();let x=(e.clientX-b.left-b.width*.5)/(b.width*.38),y=(e.clientY-b.top-b.height*.5)/(b.height*.38);
   const scale=Math.max(1,Math.hypot(x,y));joy.x=x/scale;joy.y=y/scale;
   el.firstElementChild.style.transform='translate('+joy.x*31+'px,'+joy.y*31+'px)'
 }
 el.onpointerdown=e=>{audio.unlock();el.setPointerCapture(e.pointerId);stick=e.pointerId;pushStick(e)};
 el.onpointermove=e=>{if(stick===e.pointerId)pushStick(e)};
 el.onpointerup=el.onlostpointercapture=()=>{stick=null;joy.x=joy.y=0;el.firstElementChild.style.transform='none'};
 document.addEventListener('pointerdown',e=>{if(e.target.closest('button')){audio.unlock();audio.play('tap')}});
 window.addEventListener('resize',resize)
}
function move(dt){
 g.dragAge+=dt;
 let x=Number(held.has('d'))-Number(held.has('a'))+joy.x,f=Number(held.has('w'))-Number(held.has('s'))-joy.y;
 let m=Math.hypot(x,f);
 if(g.driving){folk.drive(dt,clamp(f,-1,1),clamp(x,-1,1),held.has(' '));g.speed=0;return}
 if(g.seated&&m>.15)stand();
 const run=(held.has('shift')||Math.hypot(joy.x,joy.y)>.88)&&!g.room;
 const step=run?5.85:g.room?2.25:2.77;
 g.alt+=g.vy*dt;g.vy-=12.4*dt;if(g.alt<0){g.alt=0;g.vy=0}
 if(m>.055&&!g.seated){
    const mul=step*dt/Math.max(m,1),vx=(x*Math.cos(g.yaw)+f*Math.sin(g.yaw))*mul,vz=(x*Math.sin(g.yaw)-f*Math.cos(g.yaw))*mul;
    const ox=player.x,oz=player.z;
    folk.movePlayer(vx,vz);
    if(g.time>g.punch)g.facing=turnBy(g.facing,Math.atan2(vx,vz),dt*15);
    g.speed=Math.hypot(player.x-ox,player.z-oz)/Math.max(dt,.0001)
 }else g.speed=0
}
function animate(t,dt){
 const hero=g.hero;
 let ground=g.room?0:level(player.x,player.z);
 if(!g.room&&player.x>16&&player.x<74&&player.z>15&&player.z<73)ground=.045;
 hero.position.set(player.x,ground+g.alt,player.z);hero.rotation.y=g.facing;
 animatePerson(hero,t,g.panel?0:g.speed,g.seated?'sit':g.hurt>g.time?'hurt':g.punch>g.time?'punch':g.hold?'carry':g.panel==='dialog'?'talk':'');
 if(g.room){const n=g.room.npc;n.rotation.y=Math.atan2(player.x-n.position.x,player.z-n.position.z);animatePerson(n,t,0,g.panel?'talk':'');animateRoom(g.room,t)}
 if(dialogue.frame(cam,t))return;
 let distCam=g.driving?8.04:g.room?Math.min(g.zoom,3.88):g.zoom;
 let targetY=g.driving?1.13:g.room?1.17:g.seated?1.03:1.35;
 let sy=Math.sin(g.yaw),cy=Math.cos(g.yaw);
 if(!g.room){
   for(let k=.4;k<distCam+.32;k+=.13){
      let x=player.x-sy*k,z=player.z+cy*k;
      if(g.city.active.some(b=>(b.type==='building'||b.h>2.5&&b.type!=='tree')&&Math.abs(x-b.x)<b.w/2+.22&&Math.abs(z-b.z)<b.d/2+.22)){
        distCam=Math.max(.58,k-.22);break
      }
   }
 }
 let d=distCam*Math.cos(g.pitch),y=targetY+g.alt*.46+Math.sin(g.pitch)*(distCam+3.9);
 if(distCam<1.27&&!g.driving)y=Math.max(1.98,y);
 if(g.driving)y=Math.max(y,2.3);
 if(player.x< -12&&player.x> -29&&Math.abs(player.z+58.4)<4.33)y=Math.min(y,3.18);
 cam.position.set(player.x-sy*d,clamp(y,.47,g.room?3.9:9.8),player.z+cy*d);
 const lift=g.pitch<-.095?Math.max(0,-g.pitch-.095)*6.9:0;
 cam.lookAt(player.x+sy*3.9,targetY+g.alt*.46+lift,player.z-cy*3.9);cam.updateMatrixWorld();
}
function quality(low){
 g.low=low;renderer.shadowMap.enabled=!low;g.city?.refresh();resize()
}
function resize(){
 const portrait=innerHeight>innerWidth;
 cam.fov=portrait?69:57;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
 const cap=g.low?1080000:g.quality===1?3790000:2430000;
 const ratio=Math.min(devicePixelRatio||1,g.low?1.03:1.7,Math.sqrt(cap/(innerWidth*innerHeight)));
 renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);controls.resize()
}
let old=0,frames=0,sum=0,slow=0;
function loop(now){
 requestAnimationFrame(loop);if(document.hidden||TEST_MODE&&g.freeze){old=0;return}
 const raw=old?(now-old)/1000:.016;old=now;
 draw(raw)
}
function draw(raw){
 const dt=Math.max(.0001,Math.min(raw,.083));
 if(g.frames>7&&raw<.55){frames++;sum+=raw}
 sessionTime+=dt;
 if(sum>1.25){
   fpsAvg=frames/sum;
   if(g.quality===0&&!g.low&&!g.panel){
     slow=fpsAvg<25?slow+1:0;
     if(slow>=3)quality(true)
   }
   frames=0;sum=0
 }
 if(!g.panel){
    minuteFraction+=dt*1.46;if(minuteFraction>=1){advance(Math.floor(minuteFraction));minuteFraction%=1}
    g.time+=dt;move(dt);
    if(sessionTime-lastSave>4.5){save();lastSave=sessionTime}
 }
 animate(sessionTime,dt);
 const weather=g.s.weather=g.weather(),night=env.update(player,cam,g.s,weather,!!g.room,dt,g.low);
 if(!g.room){
   g.city.update(player,g.time,night,g.low);
   details(player.x,player.z,g.low)
 }
 folk.step(dt,g.time,night);
 g.orders.update(sessionTime);
 g.navigator.update(g.time);
 if(!g.panel)getNear();
 audio.update(g.time,dt,weather);
 renderReflection(scene,cam,g,sessionTime);
 renderFrame(scene,cam,g,night);
 controls.render(sessionTime,cam);
 g.frames++;
 if(g.frames===2){$('loading').hidden=true;save()}
}
async function start(){
 renderer=new T.WebGLRenderer({canvas,antialias:!touch,alpha:false,powerPreference:'high-performance'});
 await Promise.all([loadMaps(),loadBodies(),loadHeads(),loadBuildingMaterials()]);scene.add(street);env=environment(scene,renderer);
 renderFrame=makeLens(renderer);
 g.city=createCity(street);
 g.city.shops=new Map(g.city.outer.satellites.map(p=>[p.id,p]));
 renderReflection=mirrors(g.city,renderer);
 const block=(x,z,w,d,h=1)=>g.city.solids.push({x,z,w,d,h,type:'decor'});
 details=dressStreet(street,block);
 for(const [key,x,z,name] of [['milk',11.83,-27.6,'矿泉水'],['fruit',10.94,24,'橙子'],['bread',-11.55,-24.1,'面包'],['tea',22,33.1,'矿泉水'],['river',10,106,'橙子']]){
   streetItems.push(addItem(street,{x,z,name},key))
 }
 setHero(g.variant);
 folk=crowd(g,street);g.exitCar=force=>folk.toggleDrive(force);
 api.startWalk=folk.startWalk;
 g.orders=delivery(g,street);api.delivery=g.orders.open;
 g.navigator=navigation(g,street,folk.paths);g.buildRoute=g.navigator.buildRoute;
 quality(g.quality===2||(g.quality===0&&touch));
 if(!saved.driving&&solidAt(player.x,player.z,.25,g.city.solids)){
   const safe=folk.paths.free(player.x,player.z);player.x=safe.x;player.z=safe.z
 }
 if(saved.room&&getPlace(saved.room)&&!g.heat)enter(saved.room,true);
 if(saved.holding)carry(saved.holding);
 if(saved.driving){g.hero.visible=false;g.driving=true;player.x=g.car.x;player.z=g.car.z;g.pitch=.21}
 inputs();
 if(TEST_MODE)window.sim={g,scene,cam,renderer,folk,controls,act,travel,placeAt,enter,leave,advance,save,quality,draw,fps:()=>fpsAvg,
  getNear,held,move,tick(n=1){for(let i=0;i<n;i++){if(g.panel)return;let dt=1/60;g.time+=dt;sessionTime+=dt;move(dt);g.city.update(player,g.time,0,g.low);folk.step(dt,g.time,0);getNear()}}};
 requestAnimationFrame(loop)
}
start().catch(e=>{
  console.error(e);$('loadText').textContent='未能启动 3D 场景。请使用支持 WebGL 2 的新版浏览器并开启硬件加速。\n'+e.message
})

