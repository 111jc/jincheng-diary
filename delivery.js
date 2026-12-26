import {dist,Kit,blob} from './kit.js';
import {places} from './map.js';
import {createPerson,animatePerson} from './people.js';

const contacts=[
 ['cafe','和风照相馆',-162,-29,'冰美式和拿铁','摄影师 小孟',7,'毕业季照相馆里挤满了赶着拍证件照的同学。今天多亏这杯咖啡！'],
 ['market','锦里茶楼',190,44,'矿泉水和水果','茶楼经理 赵琼',12,'茶楼今天办同学会，不少人从外地回来。谢谢你跑一趟。'],
 ['food','蓉城饭店',-14,205,'清汤面和抄手','值班厨师 阿康',11,'酒店的厨房刚下班，大家终于能坐下来吃碗热乎的了。'],
 ['cafe','小满花坊',102,-240,'冰拿铁三杯','花艺师 方燕',17,'明天是毕业典礼，我要扎五十束向日葵。谢谢！'],
 ['market','春晓书屋',162,293,'阅读会的点心','店员 高莉',8,'今晚的读书会正好缺点茶歇。门口的杂志可以随便翻。'],
 ['food','山野烘焙',250,-293,'牛肉面两份','烘焙师 小杜',19,'一早就在烤面包，终于等到午饭了。明早来买可颂呀！'],
 ['cafe','老街饭馆',278,24,'两杯生椰咖啡','服务员 李茜',14,'中午翻了三轮台，现在有空喝点凉的了。'],
 ['market','拾光书店',-338,59,'读者见面会茶歇','编辑 周言',3,'你到得真准时，签售会还有一刻钟开始！'],
 ['food','果子铺',-278,235,'豌杂面和凉糕','水果店主 钟师傅',5,'今天的桃子特别甜，走的时候带一个吧。']
];
const now=s=>s.day*1440+s.minutes;
const choice=(label,hint,go,disabled=false)=>({label,hint,go,disabled});
export function delivery(g,street){
 const {s,api}=g;
 const stops=contacts.map(([source,name,front,z,goods,person,variant,line],i)=>{
    const lot=g.city.lots.find(l=>l.name===name&&Math.abs(l.x-l.sign*l.d/2-front)<.05&&l.z===z);
    if(!lot)throw new Error('Missing destination '+name);
    const stop={id:'order'+i,x:front-lot.sign*1.85,z,name,person,variant,line,source,goods,front,sign:lot.sign,icon:'car',desc:'配送目的地 · '+goods,extra:true};
    const meters=Math.ceil(Math.abs(stop.x-places[source].x)+Math.abs(stop.z-places[source].z));
    return {...stop,index:i,meters,pay:80+Math.round(meters/2),limit:Math.floor(meters*.31+50)}
 });
 let npc,box,active=-1;
 function orderTarget(){
   const job=s.delivery;if(!job)return null;
   return job.carry?stops[job.index]:places[stops[job.index].source]
 }
 function title(){
   if(!s.delivery)return '';
   const job=s.delivery,o=stops[job.index];return job.carry?'送到'+o.name:'去'+places[o.source].name+'取货'
 }
 function follow(){
   g.guide='';api.close();if(g.room)g.leave();api.toast(title()+' · M 可查看路线');g.save()
 }
 function cancel(){
   api.show({title:'取消这单？',person:'同城配送',body:'货物将由下一位配送员接手，本单不再结算。',choices:[
    choice('继续配送','',follow),choice('确认取消','未完成的订单不扣款',()=>{s.delivery=null;api.close()})]})
 }
 function open(){
   if(g.heat){api.toast('追捕中暂时不能接单');return}
   if(s.delivery){
     const o=stops[s.delivery.index],remaining=s.delivery.due-now(s);
     const body=o.goods+'\n'+places[o.source].name+' → '+o.name+' · '+o.meters+' m\n基础报酬 ¥'+o.pay+(s.delivery.carry?(remaining>=0?'，剩余 '+remaining+' 分钟，可获准时奖 ¥60。':'，超时仍可领取基础报酬。'):'。取货后开始计时。');
     api.show({title:title(),person:'配送单 · '+o.person,body,choices:[
       choice('继续导航','按 M 查看地图',follow),choice('取消订单','',cancel),choice('返回','',api.close)
     ]});return
   }
   let batch=(s.deliveries||0)*2%9;
   const offers=[0,1,2].map(i=>{
      const index=(batch+i)%stops.length,o=stops[index];
      return choice(places[o.source].name+' → '+o.name,
      o.goods+' · '+o.meters+' m · ¥'+o.pay,()=>{
        s.delivery={index,carry:false,due:0};follow()
      })
   });
   api.show({title:'同城配送',person:'灵活兼职 · 已完成 '+(s.deliveries||0)+' 单',
     body:'去店门口按互动键取货，再步行或开车送到收件人手中。取货后无法搭乘公交，准时送达额外奖励 ¥60。',
     choices:[...offers,choice('先不接单','',api.close)]})
 }
 function near(){
   if(!s.delivery||g.room)return null;
   const goal=orderTarget(),job=s.delivery,o=stops[job.index];
   if(dist(goal,g.player)>3.4)return null;
   if(!job.carry)return {world:goal,title:goal.name,label:'取货 · '+o.goods,go(){
      api.show({title:'确认取货',person:goal.person,body:o.goods+'已经打包好。请在 '+o.limit+' 分钟内送到'+o.name+'，交给'+o.person+'。',choices:[
       choice('带上包裹','从现在起开始计时',()=>{
         job.carry=true;job.due=now(s)+o.limit;g.guide='';api.close();g.sound('pickup');api.toast('已取货 · 送到'+o.name);g.save()
       }),choice('等会儿再来','',api.close)
      ]})
   }};
   return {world:o,title:o.person,label:'交付 · '+o.goods,go(){
     const bonus=now(s)<=job.due?60:0,earn=o.pay+bonus;
     const speaker={x:o.x,z:o.z,angle:0,obj:npc,variant:o.variant};
     g.talking=speaker;g.focus='street';
     api.show({title:'送到'+o.name,person:o.person,body:o.line+'\n'+(bonus?'准时送达，奖励 ¥60。':'')+'本单合计 ¥'+earn+'。',choices:[
       choice('确认交付并结算','任务完成 · ¥'+earn,()=>{
          if(!s.delivery)return;
          s.money+=earn;s.deliveries=(s.deliveries||0)+1;s.delivery=null;s.energy=Math.max(0,s.energy-4);
          if(o.index===8)s.bag.橙子=(s.bag.橙子||0)+1;
          g.guide='';api.close();g.sound('pickup');api.toast('配送完成 · 已到账 ¥'+earn);g.save()
       })
     ]})
   }}
 }
 function update(t){
   const index=s.delivery?.carry?s.delivery.index:-1;
   if(index!==active){
     if(npc){npc.removeFromParent();npc.traverse(n=>n.skeleton?.dispose());npc=null}
     if(box)box.removeFromParent();
     active=index;
     if(index>=0){
       const o=stops[index];npc=createPerson(o.variant);npc.add(blob(1,.76));street.add(npc);
       npc.position.set(o.x,0,o.z);
       if(!box){
        const k=new Kit().box(0xbc7838,0,-.098,.035,.245,.243,.152)
         .box(0xd5a262,0,.024,.035,.24,.017,.145).box(0xf2ac49,0,-.098,.112,.056,.246,.004)
         .box(0xf7f0d7,.052,-.048,.116,.105,.06,.004);
        for(let i of [-1,1])k.line(0x4b3a28,i*.068,.025,.036,0,.096,.036,.007);
        box=k.mesh()
       }
     }
   }
   if(index>=0&&npc){
      const p=stops[index];npc.visible=!g.focus&&dist(p,g.player)<74;
      if(npc.visible){npc.rotation.y=Math.atan2(g.player.x-p.x,g.player.z-p.z);animatePerson(npc,t,0)}
      box.visible=!g.hold&&!g.driving;if(!box.parent||box.parent!==g.hero.userData.hand)g.hero.userData.hand.add(box)
   }
 }
 return {orderTarget,title,open,near,update}
}

