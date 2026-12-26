import {rand} from './kit.js';
export const gap=88, rings=24, limit=gap*rings+4, river=132, oldRings=4;
export const places={
 jobs:['锦城人才中心',14,-40,'briefcase','求职登记 · 模拟面试','招聘顾问 陈悦',4],
 office:['青禾科技',74,-40,'building','办理入职 · 团队协作','项目主管 许宁',3],
 campus:['锦城大学',14,-152,'school','研究生报名 · 复试','招生老师 林岚',4],
 library:['市图书馆',14,-117,'book','查阅资料 · 备考','馆员 宋之',7],
 exam:['锦江考点',-14,-122,'pen','考研 · 考公 · 考编笔试','监考老师 周老师',5],
 gov:['政务服务中心',-74,-40,'landmark','公职报名 · 面试 · 上班','窗口工作人员 梁静',4],
 market:['好邻超市',14,-62,'cart','采购日用品和零食','收银员 阿敏',9],
 park:['人民公园',15,36,'trees','盖碗茶 · 湖畔休闲','茶座老板 何叔',5],
 home:['春熙公寓',-14,-42,'house','回家休息 · 买房安家','公寓管家 田姐',6],
 cafe:['慢时光咖啡',14,-21,'coffee','咖啡师兼职 · 小憩','店长 小鹿',1],
 food:['巷子面馆',-14,-21,'bowl','热腾腾的川味小吃','掌勺师傅 罗哥',10],
 gym:['全民健身馆',-14,-69,'gym','跑步 · 力量训练','私教 高远',11],
 clinic:['社区医院',-14,34,'heart','恢复精力','值班医生 李青',4],
 bridge:['锦江廊桥',0,132,'waves','滨江散步 · 看夜景','船工 夏师傅',5],
};
for(const [id,[name,x,z,icon,desc,person,variant]] of Object.entries(places)){
 let sign=x===0?0:Math.sign(x-Math.round(x/gap)*gap);
 places[id]={id,name,x:x-sign*1.55,z,front:x,sign,icon,desc,person,variant}
}
// Landmarks occupy two adjacent blocks. Movement and reporting use the
// door position, the building and aerial map use the centre point.
export const highlights=[
 ['huanqiu','天府环球中心',0,-660,'waves','穹顶市集 · 城市漫游'],
 ['jiaozi','交子双塔',0,1012,'building','灯光秀 · 夜景摄影'],
 ['arena','锦江体育公园',1144,396,'gym','看台漫步 · 点球挑战'],
 ['shufang','蜀锦文创坊',-1144,-396,'landmark','川西古街 · 体验织锦'],
 ['east','锦城东站',1584,-1100,'bus','出行问询 · 车站体验']
].map(([id,name,x,z,icon,desc])=>({id,name,x,z,icon,desc}));
for(const a of highlights)places[a.id]={...a,landmark:true,z:a.z+31,front:a.x,sign:0,person:'服务台',variant:4};
export const precinct=(x,z)=>highlights.find(a=>Math.abs(x-a.x)<82&&Math.abs(z-a.z)<38);
export const arterial=(k)=>Math.abs(k)>4&&k%6===0;
export function borough(x,z){
 if(Math.abs(z-132)<28)return '锦江沿岸';
 if(Math.max(Math.abs(x),Math.abs(z))<353)return zone(x,z);
 const a=precinct(x,z);if(a)return a.name;
 if(z< -1640)return '北湖林场';
 if(x< -1550)return '西岭花镇';
 if(x>1580)return '东站新城';
 if(z>1630)return '南郊绿道';
 if(x< -520&&z<620)return '少城老街';
 if(x>650&&z>40)return '锦江新城';
 if(z>620)return '交子金融城';
 if(z< -500)return x>750?'东站新城':'环球商圈';
 return x>0?'东门街':'青羊里';
}
export const districts=['春熙路','少城街','玉林路','东门街','青羊巷','望江路','桂溪街','锦江路','南桥路'];
export const zone=(x,z)=>Math.abs(z-132)<28?'锦江沿岸':(x>7&&x<81&&z>7&&z<81)?'人民公园':Math.min(Math.abs(x-44),Math.abs(z+134))<37&&z<-94&&z>-172&&x>8&&x<82?'大学路':districts[(Math.round(x/gap)+9+Math.abs(Math.round(z/gap))*3)%9];
export function townPlan(){
 const lots=[],r=rand(5932);
 function add(kind,name,x,z,w,d,h,sign,id=''){
   lots.push({kind,name,w,d,h,seed:Math.floor(r()*1e6),x:x+sign*d/2,z,sign,id})
 }
 const key=(id,kind,w,d,h)=>{const a=places[id];add(kind,a.name,a.front,a.z,w,d,h,a.sign,id)};
 key('cafe','cafe',14,21,11);key('jobs','office',20,24,19);key('market','market',21,23,14);
 key('food','restaurant',14,24,10);key('home','home',22,25,31);key('gym','gym',12,22,10);
 key('office','office',23,25,42);key('gov','gov',23,24,17);
 key('library','library',27,26,15);key('campus','school',31,24,22);key('exam','school',34,25,17);
 key('clinic','clinic',27,25,17);
 add('shop','花间花店',74,-20,14,22,12,-1);add('bank','锦城银行',74,-62,20,24,29,-1);
 add('shop','壹号药房',-74,-20,14,22,14,1);add('restaurant','陈记火锅',-74,-63,21,25,10,1);
 add('shop','蜀香书局',-14,-153,24,24,12,-1);add('hotel','锦江宾馆',-14,62,24,28,36,-1);
 const shops=['锦里茶楼','果子铺','小满花坊','川西面庄','春晓书屋','蜀味小馆','山野烘焙','蓉城饭店','拾光书店','小巷串串','竹香茶铺','映山红','老街饭馆','和风照相馆','锦城火锅'];
 for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
   if(j===1||i===0&&j===0)continue;
   for(const sign of [-1,1]){
     if(j===-1&&(i===0||i===-1)||j===-2&&(i===0&&sign===1||i===-1&&sign===-1)||j===0&&i===-1&&sign===-1)continue;
     const x=i*gap+(sign===1?14:74),num=r()<.29?3:2,spacing=60/num;
     for(let k=0;k<num;k++){
       let roll=r(),kind=roll<.28?'shop':roll<.56?'apartment':roll<.76?'tower':roll<.9?'office':'hotel';
       const name=kind==='shop'?shops[Math.floor(r()*shops.length)]:'';
       let h=kind==='shop'?8+Math.round(r()*2)*3.5:kind==='tower'?42+Math.round(r()*13)*3.5:18+Math.round(r()*8)*3.5;
       if((i===0||i===-1)&&j===-2){h=Math.min(h,31)}
       add(kind,name,x,j*gap+14+spacing*(k+.5),spacing-.7-r()*3,17+r()*10,h,sign)
     }
   }
 }
 return lots
}
export function streetAt(x,z){
 const ax=Math.round(x/gap)*gap,az=Math.round(z/gap)*gap;
 if(Math.abs(z-river)<39||Math.abs(ax-x)<Math.abs(az-z))return {x:ax+(x>=ax?4.45:-4.45),z,angle:0};
 return {x,z:az+(z>=az?4.45:-4.45),angle:Math.PI/2}
}

