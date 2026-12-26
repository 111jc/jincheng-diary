import {createElement,BookOpen,Zap,NotebookPen,Coffee,GraduationCap,BriefcaseBusiness,PenLine,ShoppingBasket,Trees,Soup,Dumbbell,Sun,CloudSun,Moon,CloudRain,HeartPulse,CarFront,Mouse,Backpack,Settings2,Map as Atlas,Wallet,Landmark,House,Waves,DoorOpen,Bus,CircleUserRound,Building2,MapPin,MessageCircle,Navigation,X,ChevronRight,Camera,Hand,ShieldAlert,Heart} from 'lucide';
import {places,gap,rings,limit,highlights,borough} from './map.js';
import {clamp,dist} from './kit.js';
import {status} from './life.js';
import {Vector3} from 'three';
const icons={briefcase:BriefcaseBusiness,school:GraduationCap,book:BookOpen,pen:PenLine,cart:ShoppingBasket,trees:Trees,coffee:Coffee,house:House,bowl:Soup,gym:Dumbbell,heart:Heart,clinic:HeartPulse,landmark:Landmark,building:Building2,waves:Waves,journal:NotebookPen,bag:Backpack,energy:Zap,wallet:Wallet,sun:Sun,cloud:CloudSun,rain:CloudRain,moon:Moon,car:CarFront,settings:Settings2,map:Atlas,exit:DoorOpen,person:CircleUserRound,chat:MessageCircle,mouse:Mouse,bus:Bus,pin:MapPin,direction:Navigation,close:X,next:ChevronRight,camera:Camera,hand:Hand,shield:ShieldAlert};
const cache={},icon=k=>cache[k]||(cache[k]=createElement(icons[k]||icons.pin).outerHTML);
const $=id=>document.getElementById(id);
const wc=['晴','多云','小雨'];
const nodes=Object.fromEntries(Array.from(document.querySelectorAll('[id]')).map(n=>[n.id,n]));
const put=(key,html)=>{const n=nodes[key];if(n._s!==html){n.innerHTML=html;n._s=html}};
const text=(key,t)=>{let n=nodes[key];if(n.textContent!==t)n.textContent=t};
const showIf=(key,v)=>{nodes[key].hidden=!v};
const list=Object.values(places);
const fmt=n=>String(Math.floor(n)).padStart(2,'0');
export const clock=m=>fmt(m/60)+':'+fmt(m%60);
const escape=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const v=new Vector3();
const project=(p,cam,h)=>{
 v.set(p.x,h,p.z).project(cam);
 return {x:(v.x*.5+.5)*innerWidth,y:(.5-v.y*.5)*innerHeight,visible:v.z<1&&v.z>-1&&Math.abs(v.x)<.96&&v.y<.92&&v.y>-.77}
};
export function ui(g,act){
 const touch=g.touch,dlg=$('dialog'),shade=$('shade');
 const allPlaces=()=>{
   const task=g.orders?.orderTarget(),selection=g.city?.shops?.get(chosen),current=g.city?.shops?.get(g.guide);
   const local=g.city?.shopLookup?.(g.where().x,g.where().z,295).sort((a,b)=>dist(g.where(),a)-dist(g.where(),b)).slice(0,4)||[];
   const shown=[...(task?.extra?[task]:[]),...list,selection,current,...local];
   return [...new Set(shown.filter(Boolean))]
 };
 for(let n of document.querySelectorAll('[data-icon]'))n.innerHTML=icon(n.dataset.icon);
 $('hud').addEventListener('click',ev=>{
    const b=ev.target.closest('[data-key]');if(b){b.blur();act(b.dataset.key)}
 });
 $('closePhoto').innerHTML=icon('close');showIf('toast',false);
 let toastTimer,chosen='jobs',wide=false,lastMap=-2,mapDots=[],activeChoices=[],panX=0,panZ=-10,zoom=1,lastScale=1,dragMap=null;
 const formatDist=n=>n<1000?Math.round(n)+' m':(n/1000).toFixed(2)+' km';
 function toast(str){
   if(!str)return;
   text('toast',str);showIf('toast',true);
   clearTimeout(toastTimer);toastTimer=setTimeout(()=>showIf('toast',false),3100)
 }
 const closeButton='<button class="exit" id="exit" aria-label="关闭">'+icon('close')+'</button>';
 function open(html,kind='dialog'){
   g.resetKeys?.();g.panel=kind;
   shade.className=kind;shade.hidden=false;dlg.innerHTML=html;dlg.scrollTop=0;
   $('exit').onclick=close;
 }
 function close(){
   g.panel='';g.talking=null;g.focus='';g.speaker='';shade.hidden=true;g.resetKeys?.();g.save?.();activeChoices=[];
 }
 function show({title,person,body,choices=[]}){
   g.speaker=person;
   activeChoices=choices;
   let html='<div class="dialoghead"><div><div class="person">'+icon(person?'person':'journal')+escape(person||'锦城日记')+'</div><h2 id="dialogTitle">'+escape(title)+'</h2></div>'+closeButton+'</div><div id="bodyText">'+escape(body)+'</div>';
   for(let i=0;i<choices.length;i++){
     let c=choices[i];html+='<button class="choice" data-num="'+i+'" '+(c.disabled?'disabled':'')+'><kbd>'+(i+1)+'</kbd><div><strong>'+escape(c.label)+'</strong>'+(c.hint?'<small>'+escape(c.hint)+'</small>':'')+'</div>'+icon('next')+'</button>'
   }
   open(html);for(const b of dlg.querySelectorAll('.choice'))b.onclick=()=>select(+b.dataset.num)
 }
 function select(i){
   const c=activeChoices[i];if(g.panel==='dialog'&&c&&!c.disabled){
     const before=status(g.s).place;c.go();if(before!==status(g.s).place&&g.guide===before)g.guide='';g.save?.()
   }
 }
 function drawMap(canvas,big=false){
   if(!canvas)return;
   const dpr=big?1.5:1.8,rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(w<1||h<1)return;
   if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
   const pos=g.where(),c=canvas.getContext('2d'),target=big?allPlaces().find(p=>p.id===chosen):g.target();
   const mapSpan=limit*2+132;
   let scale=big?Math.min(w/(wide?mapSpan:246),h/(wide?mapSpan:331))*zoom:w/(g.driving?176:104);
   let cx=big?panX:pos.x,cz=big?panZ:pos.z;
   if(big)lastScale=scale;
   const overview=big&&scale<.43;
   const X=x=>w/2+(x-cx)*scale,Z=z=>h/2+(z-cz)*scale;
   c.setTransform(dpr,0,0,dpr,0,0);
   c.fillStyle='#b7d6c1';c.fillRect(0,0,w,h);
   function box(x,z,a,b,color){
     if(X(x+a/2)<0||X(x-a/2)>w||Z(z+b/2)<0||Z(z-b/2)>h)return;
     c.fillStyle=color;c.fillRect(X(x-a/2),Z(z-b/2),a*scale,b*scale)
   }
   function dot(x,z,r,color,edge='',stroke=2){
     c.beginPath();c.arc(X(x),Z(z),r,0,Math.PI*2);c.fillStyle=color;c.fill();
     if(edge){c.lineWidth=stroke;c.strokeStyle=edge;c.stroke()}
   }
   const firstX=Math.max(-rings,Math.floor((cx-w*.5/scale)/gap)),firstZ=Math.max(-rings,Math.floor((cz-h*.5/scale)/gap));
   const lastX=Math.min(rings,Math.ceil((cx+w*.5/scale)/gap)),lastZ=Math.min(rings,Math.ceil((cz+h*.5/scale)/gap));
   for(let i=firstX;i<lastX;i++)for(let j=firstZ;j<lastZ;j++){
     if(j===1)continue;
     box(i*88+44,j*88+44,74,74,i===0&&j===0?'#7db58d':(i< -6&&j<7?'#e7dbbd':i>6?'#d9ddd7':'#e5dec8'))
   }
   box(0,132,limit*2,42,'#65b2bf');box(51,39,18,13,'#7ebabe');
   for(let i=-rings;i<=rings;i++){
     const road=overview&&i%6===0?16:11;
     box(i*88,0,road,limit*2,'#fffdf1');box(0,i*88,limit*2,road,'#fffdf1')
   }
   for(let park of g.city.outer.commons)box(park.x,park.z,65,65,'#8ebd92');
   for(let m of highlights){box(m.x,m.z,164,76,'#f2e4c5');box(m.x,m.z-8,135,45,'#85a699')}
   const visible=big&&overview?g.city.lots:g.city.buildings.buildingGrid(cx,cz,Math.hypot(w,h)*.5/scale+46);
   for(const b of visible)box(b.x,b.z,b.d,b.w,b.id?'#94aa98':b.h>52?'#aabbb6':'#c2c6b6');
   if(overview){
     c.textAlign='center';c.textBaseline='middle';c.fillStyle='#39674f';c.font='bold 12px "Microsoft YaHei",sans-serif';
     for(let [tag,x,z] of [['西岭花镇',-1705,680],['北湖林场',-550,-1800],['南郊绿道',0,1810],['东站新城',1360,-1590],['锦江新城',1410,1100]]){
       c.fillStyle='#316c50';c.fillText(tag,X(x),Z(z))
     }
   }
   if(target){
     c.lineJoin='round';c.setLineDash([5,4]);c.lineWidth=big?2:3;c.strokeStyle='#d78b43';
     c.beginPath();c.moveTo(X(pos.x),Z(pos.z));
     const route=g.buildRoute?.(target)||[];
     for(const p of route)c.lineTo(X(p.x),Z(p.z));
     c.lineTo(X(target.x),Z(target.z));c.stroke();c.setLineDash([])
   }
   if(big){
     mapDots=[];
     if(!overview){
       c.textAlign='center';c.fillStyle='#23676a';c.font='bold 11px "Microsoft YaHei",sans-serif';c.fillText('锦　江',X(-52),Z(132)+4);
       c.fillStyle='#507a60';c.fillText('春 熙 路',X(0),Z(60))
     }
   }else{
     for(let n of g.npcs||[])if(!n.hidden&&Math.abs(n.x-cx)<91&&Math.abs(n.z-cz)<91)dot(n.x,n.z,2.25,'#536e68');
     for(let a of g.patrol||[])dot(a.x,a.z,5,'#2745a6','#fff',1.3);
     for(let n of g.cops||[])dot(n.x,n.z,4,'#e74f4d','#fffdff',1.1);
   }
   for(const p of [...allPlaces().filter(p=>p!==target),target]){
     if(!p)continue;
     let active=p===target;
     if(!big&&!active&&dist(p,pos)>(g.driving?87:50))continue;
     if(big){
       if(overview&&!p.landmark&&!p.extra&&!active&&p.id!=='jobs')continue;
       const side=p.x<0?-1:1,R=active?7:4.7;
       let txt=p.name.replace('锦城人才中心','人才中心').replace('政务服务中心','政务中心');
       const px=X(p.x),py=Z(p.z);
       if(overview&&!p.landmark&&!p.branch&&!p.extra&&Math.abs(p.x)<120&&Math.abs(p.z)<165)txt='中心街区';
       if(px<0||px>w||py<0||py>h)continue;
       if(!overview||active||p.landmark||p.extra||p.id==='jobs'){
         let dx=side*10,fs=clamp(11.2+(w-350)*.004,10.2,12.5);
         c.font='600 '+fs+'px "Microsoft YaHei",sans-serif';c.textAlign=side<0?'right':'left';c.textBaseline='middle';
         let l=c.measureText(txt).width;c.fillStyle=active?'#185b4e':'#fffff3e6';
         let xx=px+dx-(side<0?l:0);
         if(xx<4){dx+=4-xx;xx=4}if(xx+l>w-4){dx-=xx+l-w+4;xx=w-4-l}
         c.beginPath();c.roundRect(xx-4,py-10,l+8,20,6);c.fill();c.fillStyle=active?'white':'#204c45';c.fillText(txt,px+dx,py+.3);
         mapDots.push({id:p.id,x:xx-4,y:py-10,w:l+8,h:20})
       }
       mapDots.push({id:p.id,x:px-9,y:py-9,w:18,h:18});
       dot(p.x,p.z,R,active?'#e4993f':'#408973','#fffaee',1.6)
     }else{
       let dx=p.x-cx,dz=p.z-cz,k=Math.min(1,(g.driving?79:46)/Math.hypot(dx,dz));
       dot(cx+dx*k,cz+dz*k,active?6.3:4.3,active?'#ffbf50':'#2f8377',active?'#795038':'#fffef5',active?1.5:1.4)
     }
   }
   if(!g.driving)dot(g.car.x,g.car.z,4.2,'#4177bb','#fff',1.4);
   c.save();c.translate(X(pos.x),Z(pos.z));c.rotate(g.yaw);
   c.beginPath();c.moveTo(0,-11);c.lineTo(8.5,9);c.lineTo(0,5.2);c.lineTo(-8.5,9);c.closePath();c.fillStyle='#0d514a';c.fill();c.lineWidth=2;c.strokeStyle='white';c.stroke();c.restore()
 }
 function map(id){
   if(g.panel!=='map'){chosen=id||g.target().id;wide=!!(g.target().extra||g.target().landmark||g.target().branch||Math.abs(g.where().x)>115||Math.abs(g.where().z)>168);zoom=1;panX=0;panZ=wide?0:-10}
   const current=allPlaces().find(p=>p.id===chosen),pos=g.where();
   const scroll=$('places')?.scrollTop;
   open('<div class="maphead"><i>'+icon('map')+'</i><h2 id="dialogTitle">锦城地图</h2><span>第 '+g.s.day+' 天　'+clock(g.s.minutes)+'</span><div class="mspace"></div>'+closeButton+'</div>'+
      '<div class="mapgrid"><div class="mapview"><canvas id="atlas"></canvas><div class="tags"><button id="outMap">−</button><button id="inMap">＋</button><button id="hereMap">我的位置</button><button id="scale">'+(wide?'中心街区':'全城地标')+'</button></div></div>'+
      '<div class="maplist" id="places">'+allPlaces().map(p=>'<button class="maprow '+(p.id===chosen?'active':'')+'" data-id="'+p.id+'"><i>'+icon(p.icon)+'</i><div><strong>'+p.name+'</strong><small>'+p.desc+'</small></div><div class="mspace"></div><b>'+Math.round(dist(p,pos))+' m</b></button>').join('')+'</div></div>'+
      '<div class="travel"><div class="mapTitle"><i>'+icon(current.icon)+'</i><div><strong>'+current.name+'</strong><small>'+current.desc+'</small></div></div><div class="mspace"></div><button id="navigate">'+icon('direction')+'步行导航</button><button id="travel">'+icon('bus')+'乘车前往 · 8 分</button></div>','map');
   drawMap($('atlas'),true);
   if(scroll!=null)$('places').scrollTop=scroll;else dlg.querySelector('.active').scrollIntoView({block:'nearest'});
   function choosePlace(id){
     chosen=id;const pt=allPlaces().find(p=>p.id===id);
     if(pt.landmark||pt.extra||pt.branch){wide=true;panX=panZ=0;zoom=1}
     else {wide=false;panX=0;panZ=-10;zoom=1}
     map()
   }
   for(let b of dlg.querySelectorAll('.maprow')){
     b.onclick=()=>choosePlace(b.dataset.id);
     const pt=allPlaces().find(p=>p.id===b.dataset.id);
     b.querySelector('b').textContent=formatDist(dist(pt,pos));
     if(pt.branch)b.querySelector('small').textContent=pt.region+' · 分店'
   }
   $('scale').onclick=()=>{wide=!wide;panX=0;panZ=wide?0:-10;zoom=1;map()};
   const chart=$('atlas'),redraw=()=>drawMap(chart,true);
   const zoomBy=f=>{zoom=clamp(zoom*f,wide?1:.12,wide?30:3.4);redraw()};
   $('hereMap').onclick=()=>{panX=pos.x;panZ=pos.z;zoom=wide?12:1;redraw()};
   $('outMap').onclick=()=>zoomBy(1/1.55);$('inMap').onclick=()=>zoomBy(1.55);
   chart.onwheel=e=>{e.preventDefault();zoomBy(e.deltaY>0?.81:1.24)};
   chart.onpointerdown=e=>{dragMap={x:e.clientX,y:e.clientY,sx:panX,sz:panZ,moved:false};chart.setPointerCapture(e.pointerId)};
   chart.onpointermove=e=>{if(!dragMap)return;const dx=e.clientX-dragMap.x,dz=e.clientY-dragMap.y;
     if(Math.abs(dx)+Math.abs(dz)>4){dragMap.moved=true;panX=clamp(dragMap.sx-dx/lastScale,-limit,limit);panZ=clamp(dragMap.sz-dz/lastScale,-limit,limit);redraw()}
   };
   chart.onpointercancel=()=>dragMap=null;
   chart.onpointerup=e=>{
    const moved=dragMap?.moved;dragMap=null;if(moved)return;
    let a=mapDots.find(q=>e.offsetX>=q.x&&e.offsetX<=q.x+q.w&&e.offsetY>=q.y&&e.offsetY<=q.y+q.h);
    if(a){choosePlace(a.id);dlg.querySelector('.active').scrollIntoView({block:'nearest'})}
   };
   $('navigate').onclick=()=>{if(current.extra){g.guide='';close();if(g.room)g.leave()}else g.api.guide(chosen)};$('travel').onclick=()=>g.travel(chosen);
   if(g.s.delivery?.carry){$('travel').innerHTML=icon('car')+'配送中 · 查看订单';$('travel').onclick=()=>{close();g.orders.open()}}
 }
 function render(t,cam){
   const s=g.s,st=status(s),p=g.target(),place=g.room?.place,far=Math.round(dist(g.where(),p)),weather=g.weather();
   text('clock',clock(s.minutes));text('calendar','夏 · 第 '+s.day+' 天');text('area',place?.name||borough(g.player.x,g.player.z));
   text('weatherText',wc[weather]+' · '+Math.round(24+5*Math.sin((s.minutes-480)/1440*6.28)-weather*2)+'°C');
   put('weather',icon(weather?['','cloud','rain'][weather]:(s.minutes<360||s.minutes>1140?'moon':'sun')));
   text('money','¥ '+s.money.toLocaleString('zh-CN'));text('power',String(s.energy));text('hpnum',String(s.health));
   $('energy').style.width=s.energy+'%';$('health').style.width=s.health+'%';
   const order=s.delivery&&!g.guide;
   put('questIcon',icon(p.icon));text('role',g.guide?'目的地':order?(s.delivery.carry?'配送 · '+Math.max(0,s.delivery.due-s.day*1440-s.minutes)+' 分':'同城配送'):st.title);text('range',far<3?'已到达':far+' m');
   text('task',g.guide?'前往'+p.name:order?g.orders.title():st.task);
   showIf('alert',g.heat>0);
   if(g.heat>0)put('alert','通缉　<b>'+'★'.repeat(g.heat)+'☆'.repeat(3-g.heat)+'</b><div>'+(g.contain>0?'正在被控制 '+Math.min(100,Math.floor(g.contain*50))+'%':g.escape>0?'脱离视线 · '+Math.ceil(12-g.escape)+' 秒':'警察正在追捕')+'　'+(touch?'':'G ')+'配合处理</div>');
   let pin=project(p,cam,1.5);
   if(!place&&pin.visible&&far>3&&far<225&&!g.heat){
     showIf('pin',true);$('pin').style.left=pin.x+'px';$('pin').style.top=pin.y+'px';put('pinTitle',p.name+'　<b>'+far+' m</b>');put('pinIcon',icon(p.icon))
   }else showIf('pin',false);
   let n=g.near;
   if(n?.world&&n.title&&!g.panel){
     let a=project(n.world,cam,n.h||2.09);showIf('near',a.visible);$('near').style.left=a.x+'px';$('near').style.top=a.y+'px';text('near',n.title)
   }else showIf('near',false);
   const last=g.lastHit;
   if(last&&last.until>g.time&&g.heat&&dist(g.player,last.npc)<28){
     const n=last.npc,a=project(n,cam,n.health<=0?1.55:2.06);
     showIf('targetHp',a.visible);
     $('targetHp').style.left=a.x+'px';$('targetHp').style.top=a.y+'px';
     text('targetName',n.name+(n.health<=0?' · 倒地':''));
     $('targetLife').style.width=clamp(n.health/(n.police?115:64))*100+'%';
   }else showIf('targetHp',false);
   let html='';
   const button=(k,title,active=0)=>{html+='<button class="'+(active===1?'mainact':'softact')+(active===2?' actwarn':'')+'" data-key="'+k+'"><kbd>'+k.toUpperCase()+'</kbd>'+title+'</button>'};
   if(g.heat)button('g','配合处理',2);
   if(g.follower)button('t','和'+g.follower.name+'道别');
   if(touch&&!place&&!g.driving&&!g.seated)button('q','挥拳',2);
   if(place)button('x','离开室内');
   if(!place&&!g.heat&&!g.seated&&(g.driving||s.delivery))button('l',s.delivery?'查看订单':'同城配送');
   if(!place&&!g.seated&&(touch||dist(g.player,g.car)<6.4||g.driving))button('f',g.driving?'下车':dist(g.player,g.car)<6.4?'上车':'呼叫车辆',g.driving?1:0);
   if(g.hold||g.pickup)button('r',g.hold?'收进背包':g.pickup.steal?'未经付款拿走':'拾取'+g.pickup.name,g.pickup?.steal?2:0);
   if(n)button('e',n.label,1);
   if(touch&&g.driving)button(' ','刹车');
   put('actions',html);
   if(!touch){
    let keys=g.driving?[['W S','油门 / 倒车'],['A D','转向'],['Space','刹车'],['F','下车']]:[['WASD','移动'],['Shift','跑步'],['mouse','拖动视角'],['E','互动'],['Q','挥拳'],['H','帮助']];
    put('keys',keys.map(([k,m])=>'<span>'+(k==='mouse'?icon(k):'<kbd>'+k+'</kbd>')+m+'</span>').join(''))
   }
   showIf('speed',g.driving);if(g.driving)put('speed','<strong>'+Math.round(Math.abs(g.velocity)*3.6)+'</strong> km/h');
   text('miniTitle',place?'室内':'锦城日记');
   if(t-lastMap>.085){drawMap($('radar'));lastMap=t}
 }
 return {close,show,select,toast,map,render,resize(){if(g.panel==='map')drawMap($('atlas'),true)}}
}

