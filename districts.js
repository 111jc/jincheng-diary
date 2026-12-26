import {gap,rings,oldRings,highlights,borough,places,arterial} from './map.js';
import {rand,clamp} from './kit.js';

export const inCore=(i,j)=>i>=-oldRings&&i<oldRings&&j>=-oldRings&&j<oldRings;
const specialty=['知春茶行','包子铺','锦绣花房','青藤小馆','书里书外','院坝火锅','春雨文具','一路向北','春秋药房','南风烘焙','川西冒菜','蓉城饭馆','街角照相馆','青禾书店','熊猫食堂','一盏清茶','城市花园','东街口','手工抄手','梧桐里'];
const services=['market','food','cafe','clinic','gym'];
const kinds={market:'market',food:'restaurant',cafe:'cafe',clinic:'clinic',gym:'gym'};
// Stable descriptors only. Expensive geometry is produced by the street
// streamer on approach. This preserves the old townPlan RNG byte for byte.
export function expansion(){
 const lots=[],areas=[],satellites=[],commons=[];
 for(let i=-rings;i<rings;i++)for(let j=-rings;j<rings;j++){
   if(inCore(i,j))continue;
   const cx=(i+.5)*gap,cz=(j+.5)*gap;
   const sign=highlights.find(s=>Math.abs(s.x-cx)<46&&Math.abs(s.z-cz)<41);
   const seed=((i+500)*1452877^(j+440)*630791)>>>0;
   const r=rand(seed),name=borough(cx,cz);
   const corner=Math.max(Math.abs(i+.5),Math.abs(j+.5))/rings;
   const historic=name==='少城老街'||name==='西岭花镇';
   const city=name==='交子金融城'||name==='环球商圈'||name==='锦江新城';
   const rural=corner>.80&&name!=='东站新城';
   const park=!sign&&j!==1&&(r()<(rural?.49:historic?.145:.075)||Math.abs(i)===17&&j%4===0);
   const block={i,j,x:cx,z:cz,seed,name,park,rural,city,historic,feature:sign?.id,avenue:arterial(i)||arterial(j),water:j===1};
   areas.push(block);if(sign||j===1)continue;
   if(park){commons.push(block);continue}
   const sideRoad=i%3===1||j%5===3;
   const broad=city&&r()<.45;
   const civic=!broad&&r()<.092;
   // Real terraces, intermittent gaps and single towers instead of a
   // tile of identical facades. Corners are deliberately left open.
   const service=(Math.abs(i+2*j)%5===0&&Math.abs(j-i)%3===1)||civic;
   for(let side of [1,-1]){
      if(rural&&side===-1&&r()>.75)continue;
      const front=i*gap+(side>0?14:74);
      const n=broad?1:rural?2:historic||r()<.44?3:2;
      const pitch=60/n;
      let baseline=historic?7+r()*6:rural?9+r()*9:18+r()*20;
      for(let k=0;k<n;k++){
       const branch=service&&k===0&&side>0,serviceKey=branch?services[(seed%5)]:'';
       let style=r(),kind=branch?kinds[serviceKey]:historic?style<.53?'shop':style<.68?'restaurant':'apartment':rural?style<.20?'shop':'home':
          broad||city&&style<.33?'tower':style<.44?'apartment':style<.7?'shop':style<.88?'office':sideRoad?'hotel':'apartment';
       const retail=['shop','restaurant','market','cafe'].includes(kind);
       let store=branch?places[serviceKey].name:retail?specialty[Math.floor(r()*specialty.length)]:'';
       if(kind==='tower'&&broad)store='';
       const h=branch?14:kind==='tower'?40+Math.round(r()**2*20)*3.5+(city?12:0):retail?7.5+Math.floor(r()*3)*3.5:Math.min(55,Math.round((baseline+5*r())/3.5)*3.5);
       const w=broad?25+14*r():pitch*(rural?.59+r()*.22:.83+r()*.14);
       const d=broad?22+r()*6:rural?14+6*r():17+9*r();
       const setback=branch?0:rural?2+r()*2:broad?1+r():.15+r()*.64;
       const x=front+side*(setback+d*.5),z=j*gap+14+(k+.5)*pitch+(broad?(r()-.5)*13:0);
       const b={x,z,w,d,h,sign:side,kind,name:store,seed:Math.floor(r()*1e6),outside:true,borough:name};
       if(branch){
        const id='branch_'+i+'_'+j;
        b.id=id;satellites.push({...places[serviceKey],x:front-side*1.55,z,front,sign:side,id,branch:serviceKey,region:name})
       }
       lots.push(b)
      }
   }
 }
 return {lots,areas,satellites,commons}
}
// Static buckets are shared by collision detection, vegetation, the minimap
// and level of detail. Querying a neighbourhood never scans the whole city.
export function gridIndex(items,span=gap){
 const grid=new Map(),get=(x,z)=>Math.floor(x/span)+Math.floor(z/span)*8192;
 for(const item of items){
   let id=get(item.x,item.z);
   if(!grid.has(id))grid.set(id,[]);
   grid.get(id).push(item)
 }
 return (x,z,range)=>{
    const result=[],r=range*range;
    for(let i=Math.floor((x-range)/span);i<=Math.floor((x+range)/span);i++)
     for(let j=Math.floor((z-range)/span);j<=Math.floor((z+range)/span);j++){
       const list=grid.get(i+j*8192);if(!list)continue;
       for(const p of list)if((p.x-x)**2+(p.z-z)**2<=r)result.push(p)
     }
    return result
 }
}

