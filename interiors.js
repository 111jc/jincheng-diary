import * as T from 'three';
import {Kit,panel,label,texture,floor,rand} from './kit.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import streetImage from './assets/buildings/urban_street_01.webp';
import plasterImage from './assets/buildings/concrete_wall_007.webp';
import oakImage from './assets/buildings/wood_table_001.webp';
import planksImage from './assets/buildings/dark_wooden_planks.webp';

// Decode once while the city is loading. GPU textures remain room-owned.
const photos={};
if(typeof Image!=='undefined')for(const [k,url] of Object.entries({
  street:streetImage,plaster:plasterImage,oak:oakImage,planks:planksImage,
})){
  const im=new Image();im.src=url;photos[k]=im;
}
const loaded=k=>photos[k]?.complete&&photos[k].naturalWidth>0;
function patina(c,k,opacity,x,y,w,h) {
  if(!loaded(k))return;
  c.save();c.globalAlpha=opacity;c.drawImage(photos[k],x,y,w,h);c.restore();
}

// Colour, timber, wall plaster, floor, small line of text on the rear wall.
const schemes={
  jobs:['#245887','#be956d','#faf5ea','#dcd9d1','简历登记   ·   求职咨询   ·   面试区'],
  office:['#246d61','#c4986b','#f6f2e8','#bcbfb9','青禾科技   /   项目协作中心'],
  campus:['#733343','#ae7f55','#fff7e6','#e7d7c3','研究生招生办公室'],
  library:['#394f49','#ab7650','#fff5df','#d7ae7e','阅览室   /   请保持安静'],
  exam:['#344f48','#d2a267','#f6f6eb','#dfded4','请将准考证和身份证放在桌面左上角'],
  gov:['#255581','#c4a888','#f7f6f1','#e0ddd9','综合服务窗口   /   人事考试'],
  market:['#b94030','#ce986b','#fff7dd','#e7e7dd','新鲜好物   ·   每天到店'],
  home:['#436b5b','#bb8655','#f7efdf','#daba8e','春熙公寓   /   住户服务'],
  cafe:['#21463b','#9f6a43','#f4e3c8','#c59b71','手冲咖啡   /   每日烘焙'],
  food:['#902f23','#b06c44','#fff0d4','#d2bfa5','清汤牛肉面     22 元'],
  gym:['#284345','#b98b64','#e7e5dd','#818e8b','有氧区   /   自由力量区'],
  clinic:['#207e82','#b99879','#f2f8f5','#dfebe7','全科门诊   /   咨询分诊'],
};
const PI=Math.PI, steel='#485253', dark='#302e2a', white='#fffaf0', gold='#d9a663';
const hues=['#388473','#db8154','#e1ba62','#446583','#ad5040','#6894a4','#f5e4c7'];
const woodSet=new Set(['home','cafe','office','library']);
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function text(c,msg,x,y,size,color,maximum=550,weight=600){
  c.font=weight+' '+size+'px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=color;c.fillText(msg,x,y,maximum)
}
function vertical(c,top,bottom,y,h){
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;
}
function disk(c,color,x,y,r){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()}
function noise(c,r,w,h,strength=9){
  const data=c.getImageData(0,0,w,h);
  for(let n=0;n<data.data.length;n+=4){
    const delta=(r()-.5)*strength;
    for(let i=n;i<n+3;i++)data.data[i]+=delta;
  }
  c.putImageData(data,0,0);
}
function windowView(c,r,x,y,w,h,curtain){
  c.save();
  rect(c,'#302b2450',x-8,y-6,w+16,h+17);
  rect(c,'#fff8ed',x-6,y-5,w+12,h+10);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  rect(c,vertical(c,'#96c7db','#ebf6ed',y,h*.61),x,y,w,h);
  for(let j=0;j<2;j++) {
    const bw=j?55:31;
    for(let k=-1;k<w/bw+1;k++) {
      const left=x+k*bw+r()*9,top=y+h*(.23+r()*.46+j*.22);
      rect(c,j?'#9eb4b3':'#c4d6d9',left,top,bw-3,h);
      rect(c,j?'#e7e3ca':'#e6ece7',left,top,bw*.73,h);
      for(let yy=top+4;yy<y+h;yy+=8+j*4) {
        for(let xx=left+3;xx<left+bw*.64;xx+=8+j*3)
          rect(c,r()>.45?'#7494a452':'#55707158',xx,yy,5+j*2,4+j*2);
      }
    }
  }
  for(let k=0;k<40;k++) {
    const cx=x+r()*w,cy=y+h*(.71+r()*.45);
    disk(c,['#83a585','#a4b887','#5e927e','#bed28d'][k%4],cx,cy,8+r()*34);
    for(let j=0;j<14;j++)disk(c,j%2?'#edf3b62d':'#41755a32',cx+r()*35-18,cy+r()*35-18,2+r()*5);
  }
  rect(c,vertical(c,'#e3f6ff5f','#ffffff1a',y,h),x,y,w,h);
  c.save();c.translate(x,y);c.transform(1,0,-.48,1,0,0);
  for(let i=0;i<3;i++)rect(c,'#ffffff37',w*(.3+i*.36),0,i===1?9:31,h);
  c.restore();
  for(let k=0;k<=3;k++){
    const left=x+k*w/3;
    rect(c,'#3d4b4b',left-4,y,8,h);rect(c,'#a3a6a1',left-3,y,1,h);
  }
  rect(c,'#394647',x,y,w,6);rect(c,'#465455',x,y+h*.22,w,6);
  rect(c,'#364448',x,y+h-7,w,7);
  if(curtain)for(let k=0;k<8;k++){
    const xx=x+Math.floor(k/4)*(w-40)+(k%4)*10;
    const fade=c.createLinearGradient(xx,0,xx+10,0);
    fade.addColorStop(0,'#c3b59ee8');fade.addColorStop(.57,'#fff8e7f4');fade.addColorStop(1,'#e1d6c3e9');
    rect(c,fade,xx,y,10,h);
  }
  c.restore();rect(c,'#a39178',x-10,y+h+6,w+20,9);rect(c,'#fff0dc',x-10,y+h+5,w+20,3);
}
function wallTexture(place,side,scheme){
  const {id,name}=place,[primary,wood,plaster,,line]=scheme,r=rand(820+side+name.length*13);
  const back=side===0,exit=side===2;
  return texture(back?1344:exit?768:1024,back?480:exit?272:440,(c,w,h)=>{
    c.scale(w/(back||exit?1200:1000),h/430);
    const wide=back||exit?1200:1000;
    rect(c,plaster,0,0,wide,430);
    patina(c,'plaster',.16,0,0,wide,430);
    rect(c,vertical(c,'#8b71564e','#ffffff00',0,64),0,0,wide,64);
    rect(c,vertical(c,'#383a3900','#45302644',225,183),0,225,wide,183);
    rect(c,id==='clinic'?'#c4e1db':'#8468571c',0,316,wide,114);
    rect(c,'#47372944',0,314,wide,3);
    rect(c,wood,0,417,wide,13);rect(c,'#39282470',0,423,wide,7);
    rect(c,'#e6e0d3',0,6,wide,7);rect(c,'#938978',0,12,wide,2);
    if(exit){
      const a=id==='home'?wood:'#607172';
      rect(c,'#584734',480,161,240,269);rect(c,'#e7e1d0',485,166,230,264);
      for(let s of [-1,1]){
        const x=s<0?489:601;
        rect(c,a,x,170,110,260);
        rect(c,'#2c332f73',x+10,183,90,178);
        rect(c,vertical(c,'#b2d7da','#e6f0e8',185,175),x+13,186,84,173);
        rect(c,'#ffffff98',x+13,297,84,22);
        rect(c,'#f7deb0',s<0?576:617,275,6,46);
      }
      rect(c,'#155e43',551,117,98,32);
      text(c,'出  口',600,133,23,white);
    } else if(back) {
      if(id==='market'||id==='cafe'||id==='food'){
        const b=id==='cafe'?'#45352a':primary;
        rect(c,b,0,60,1200,104);
        rect(c,gold,0,64,1200,3);rect(c,gold,0,158,1200,3);
        const menu=id==='food'?['甜水面   9 元','杂酱面   14 元']:
          id==='cafe'?['外带咖啡   15 元','燕麦拿铁   22 元']:['鲜食 · 乳品','饮料 · 零食'];
        text(c,menu[0],205,112,27,white,323);text(c,menu[1],995,112,27,white,323);
        text(c,name,600,111,54,white,372);
        for(let i=0;i<28;i++)for(let j=0;j<7;j++){
          rect(c,((i+j)%2?'#88745118':'#eee5d8'),i*43,172+j*36,42,35);
        }
        rect(c,b,399,189,402,100);
        text(c,line,600,239,28,'#f9d49a',367);
      } else if(id==='exam') {
        rect(c,'#765840',155,116,890,209);
        rect(c,primary,162,123,876,192);
        patina(c,'plaster',.2,162,123,876,192);
        for(let i=0;i<45;i++){
          const a=196+r()*762,t=134+r()*160;
          rect(c,'#ddd6c513',a,t,19+r()*51,1+r()*8);
        }
        for(let x of [169,412,783,1029])rect(c,'#21332765',x,124,3,188);
        rect(c,'#f9f8e4dd',210,306,40,5);rect(c,'#edbe81',942,292,48,19);
        rect(c,'#b5c5ba',164,312,873,7);
        text(c,'锦 江 考 点',600,155,36,white);
        text(c,line,600,242,23,'#f2e6cc');
        text(c,'开考后请保持安静',600,277,19,'#f4da9b');
        rect(c,'#9a2924',245,33,710,58);text(c,'诚 信 应 考     严 守 考 纪',600,62,29,white);
        disk(c,'#343b36',1092,164,42);disk(c,white,1092,164,38);
        for(let k=0;k<12;k++)disk(c,steel,1092+Math.sin(k*PI/6)*33,164+Math.cos(k*PI/6)*33,2);
        rect(c,'#f8eedc',1069,157,44,8);
      } else if(id==='home'){
        windowView(c,r,38,77,392,263,true);
        rect(c,wood,521,104,220,152);rect(c,white,528,111,206,138);
        disk(c,'#db8154',674,154,21);
        for(const [x,y,rx,ry,color] of [[591,251,91,72,'#a6b998'],[684,252,92,54,'#527760']]){
          c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,PI,PI*2);c.fill();
        }
        rect(c,wood,521,249,220,7);
        rect(c,primary,797,120,350,58);text(c,line,972,149,24,white);
      } else {
        const glass=id==='office'||id==='library'||id==='campus';
        if(glass)for(let k=0;k<2;k++)windowView(c,r,34+810*k,78,321,269,false);
        const span=glass?444:596;
        if(id==='office'||id==='jobs') {
          const margin=id==='office'?369:296,area=1200-margin*2;
          rect(c,id==='office'?'#805c3d':'#b59872',margin,15,area,399);
          patina(c,'oak',.53,margin,15,area,399);
          for(let x=margin;x<1200-margin;x+=11){
            rect(c,'#402e209c',x,15,4,399);
            rect(c,'#f8e5b86b',x+5,15,1.7,399);
          }
          c.save();c.shadowColor='#201303c7';c.shadowOffsetY=8;c.shadowBlur=14;
          rect(c,'#fcf4de',margin+17,79,area-34,156);
          c.restore();
          rect(c,primary,margin+23,85,area-46,144);
          text(c,name,600,141,id==='office'?51:44,white,area-88,700);
          text(c,id==='office'?'Q I N G H E    T E C H':'J I N C H E N G    C A R E E R S',600,178,16,'#eedbb5',area-97);
          rect(c,'#ffedae',margin+7,21,area-14,5);
          rect(c,vertical(c,'#ffebaca5','#f5db8100',25,49),margin+7,25,area-14,49);
        }else{
          rect(c,primary,600-span/2,65,span,215);
          rect(c,gold,600-span/2+18,81,span-36,3);
          text(c,name,600,151,50,white,span-40);
          text(c,line,600,224,22,'#fff2d9',span-39,500);
        }
        if(!glass){
          for(let k=0;k<2;k++){
            const left=46+879*k;
            rect(c,'#635749',left-5,100,239,192);rect(c,white,left,105,229,182);
            rect(c,primary,left,105,229,44);
            text(c,k?'服务指南':'公示栏',left+115,127,22,white);
            const notices=id==='jobs'?
              (k?['一　登记求职意向','二　现场填写简历','三　领取面试邀请','四　前往企业面试']:['青禾科技校园招聘','产品运营岗','应届毕业生可报名','请携带个人简历']):
              (k?['咨询服务','自助登记','材料核对','办理业务']:['请在窗口有序等候','请准备好相关资料','如有需要请咨询','谢谢您的配合']);
            for(let n=0;n<4;n++){
              text(c,notices[n],left+115,170+32*n,16,'#233d4e',202,500);
              rect(c,'#717e803a',left+16,182+32*n,196,1);
            }
          }
        }
      }
    } else {
      windowView(c,r,70,74,397,267,id==='home'||id==='cafe');
      windowView(c,r,530,74,398,267,id==='home'||id==='cafe');
    }
    // Glazing receives daylight from the side. Darken the skirting at the
    // wall-floor contact and leave a soft falloff by each ceiling lamp.
    rect(c,vertical(c,'#ffffff00','#25190353',342,88),0,342,wide,88);
    for(let x=wide/4;x<wide;x+=wide/2){
      const halo=c.createRadialGradient(x,3,10,x,3,198);
      halo.addColorStop(0,'#fff4ce82');halo.addColorStop(1,'#fff4ce00');rect(c,halo,x-200,0,400,209);
    }
    for(let i=0;i<2;i++){
      const x=i?wide:0;
      const edge=c.createLinearGradient(x,0,x+(i?-65:65),0);
      edge.addColorStop(0,'#59483444');edge.addColorStop(1,'#59483400');rect(c,edge,i?wide-65:0,0,65,430);
    }
    noise(c,r,w,h,5);
  })
}
function floorTexture(id,scheme,solids,life){
  const r=rand(8241),wood=woodSet.has(id),base=scheme[3];
  return texture(1024,864,(c,w,h)=>{
    c.scale(w/1200,h/1000);rect(c,base,0,0,1200,1000);
    const tw=wood?171:id==='gym'?100:78,th=wood?25:tw;
    for(let j=0;j<1000/th;j++)for(let i=-1;i<1200/tw;i++) {
      const x=i*tw+(wood?((j*7)%4)*tw*.25:0),y=j*th;
      rect(c,'#54412f42',x,y,tw,th);
      rect(c,base,x+1,y+1,tw-1,th-1);
      rect(c,'rgba(255,255,255,'+(r()*.17)+')',x+1,y+1,tw-1,th-1);
      rect(c,'#ffffff60',x+1,y+1,tw-1,1);
      if(wood){
        for(let k=0;k<13;k++)rect(c,k%2?'#64422619':'#fff6d11e',x+r()*81,y+r()*23,15+r()*70,.65);
      }
    }
    if(wood) {
      for(let x=0;x<1200;x+=600)for(let y=0;y<1000;y+=450)patina(c,'planks',id==='office'?.24:.36,x,y,600,450);
    } else patina(c,'plaster',id==='gym'?.32:.145,0,0,1200,1000);
    if(id==='home'||id==='cafe'||id==='office'){
      const color=id==='cafe'?'#ae6847':id==='office'?'#617772':'#bd7759';
      const x=id==='home'?34:424,y=id==='home'?65:855,ww=id==='home'?320:352,hh=id==='home'?324:130;
      rect(c,'#5e463142',x+3,y+4,ww,hh);rect(c,color,x,y,ww,hh);
      c.strokeStyle='#fff2b89e';c.lineWidth=3;c.strokeRect(x+7,y+7,ww-14,hh-14);
        for(let i=0;i<6;i++) {
        c.beginPath();const cx=x+ww*(i+.5)/6,cy=y+hh*.5;
        c.moveTo(cx-13,cy);c.lineTo(cx,cy-22);c.lineTo(cx+13,cy);c.lineTo(cx,cy+22);c.closePath();c.stroke();
      }
    }
    // Window shadows and a broad strip of reflected daylight in the glazing.
    for(const x of [90,580,1090]){
      const glow=c.createRadialGradient(x,456,18,x,456,411);
      glow.addColorStop(0,'#fff8d859');glow.addColorStop(1,'#ffffee00');rect(c,glow,x-410,0,820,990);
    }
    const daytime=(life?.minutes??600)>380&&(life?.minutes??600)<1120;
    for(const side of [0,1]){
      c.save();c.translate(side?1200:0,0);c.transform(side?-1:1,.34,0,1,0,0);
      const g=c.createLinearGradient(0,0,420,0);g.addColorStop(0,daytime?'#fffbd57a':'#6785ac32');g.addColorStop(1,'#fff9bd00');
      for(let j=0;j<2;j++)for(let k=0;k<3;k++)rect(c,g,0,90+458*j+132*k,420,120);
      c.restore();
    }
    for(const {x,z,w:sw,d} of solids){
      const xx=600+x*100-sw*50,yy=500+z*100-d*50;
      c.save();c.shadowColor='#26140785';c.shadowBlur=23;c.shadowOffsetX=5;c.shadowOffsetY=7;
      rect(c,'#3f2b1a49',xx+3,yy+3,sw*100-6,d*100-6);
      c.restore();
    }
    c.save();c.strokeStyle='#43332933';c.lineWidth=18;c.shadowColor='#34221795';c.shadowBlur=31;
    c.strokeRect(0,0,1200,1000);c.restore();noise(c,r,w,h,id==='gym'?17:8);
  })
}

// Fixtures are batched into one opaque mesh. Walls face inward so a trailing
// camera can cross the shell without ever obscuring the player.
export function makeInterior(place, life=null) {
  const {id}=place,scheme=schemes[id]||schemes.gov;
  const [primary,wood]=scheme;
  const group=new T.Group(),k=new Kit(),timber=new Kit(),r=rand(32+place.name.length);
  const prints=roomPrints(),curves=new Map();
  const shades=[];
  const shadow=(x,y,z,w,d)=>shades.push({x,y:y+.002,z,w,d});
  const woodColors=new Set([wood,'#ebdac0','#926d4a','#886343','#73503b','#655340']);
  const stock=c=>woodColors.has(c)?timber:k;
  const solids=[],staff={x:0,z:-2.74};
  const item={x:.95,z:.62,name:['food','home','market'].includes(id)?'橙子':['cafe','office'].includes(id)?'面包':'矿泉水'};
  const b=(c,...args)=>stock(c).box(c,...args),p=(...args)=>k.pole(...args),o=(...args)=>k.oval(...args);
  function rounded(c,x,y,z,w,h,d,radius=.018,angle=0){
    const key=[w,h,d,radius].join();
    if(!curves.has(key))curves.set(key,new RoundedBoxGeometry(w,h,d,1,radius));
    stock(c).add(curves.get(key),c,x,y,z,1,1,1,angle);
  }
  const solid=(x,z,w,d)=>solids.push({x,z,w,d});
  const own=new Set();
  function append(m){
    group.add(m);own.add(m.geometry);own.add(m.material);
    if(m.material.map)own.add(m.material.map);
    return m;
  }
  function face(tex,w,h,x,y,z,angle=0,lit=false){
    const m=panel(tex,w,h,x,y,z,angle,lit);m.material.side=T.FrontSide;return append(m)
  }
  function sign(text,w,h,x,y,z,bg=primary,fg=white){
    return face(label(text,bg,fg,'',Math.round(Math.min(704,160*w/h))),w,h,x,y,z)
  }
  const sides=wallTexture(place,1,scheme);
  face(wallTexture(place,0,scheme),12,4.3,0,2.15,-5);
  face(wallTexture(place,2,scheme),12,4.3,0,2.15,5,PI);
  face(sides,10,4.3,-6,2.15,0,PI/2);
  face(sides,10,4.3,6,2.15,0,-PI/2);
  insetWindows(id,life,append,own);
  const ceiling=face(texture(384,320,c=>{
    rect(c,id==='home'||id==='cafe'?'#e9dccb':'#deded7',0,0,384,320);
    patina(c,'plaster',.14,0,0,384,320);
    for(let i=0;i<12;i++)rect(c,'#746d644d',i*32,0,.5,320);
    for(let i=0;i<10;i++)rect(c,'#746d644d',0,i*32,384,.5);
    for(let j=0;j<3;j++)for(let i=0;i<2;i++) {
      const X=70+i*192,Y=35+j*110;
      rect(c,'#777e80',X-3,Y-3,63,27);
      c.save();c.shadowColor='#fff5ce';c.shadowBlur=13;
      rect(c,'#fffef9',X,Y,57,21);c.restore();
      for(let q=1;q<5;q++)rect(c,'#e3e3dc',X+q*11.4,Y,1,21);
      if(j===1)for(let q=0;q<8;q++)rect(c,'#8c9193',X+68,Y+2*q,23,1);
    }
  }),12,10,0,4.3,0,0,true);ceiling.rotation.x=PI/2;
  if(id==='office'||id==='exam'||id==='market')for(let s of [-1,1])for(let j of [-1,1]){
    const x=s*(id==='market'?2.04:3.23),z=j*2.31,y=id==='exam'?3.91:4.135;
    const w=id==='office'?3.44:2.54;
    b(id==='exam'?'#b4b8b3':'#424949',x,y,z,w,.106,.258);
    for(let q of [-1,1]){
      b('#c4c8bb',x+q*w*.36,(4.3+y)/2,z,.018,4.3-y,.018);
      b('#f7f8ed',x,y-.06,z+q*.072,w-.064,.022,.091);
    }
  }
  if(id==='exam') {
    const dial=texture(192,192,()=>{});
    const clock=face(dial,.881,.881,4.92,2.66,-4.943);
    clock.material.alphaTest=.35;
    let last=-1;
    clock.onBeforeRender=()=>{
      const time=Math.floor(life?.minutes??540);
      if(last===time)return;
      last=time;const c=dial.image.getContext('2d');
      c.clearRect(0,0,192,192);disk(c,'#233134',96,96,95);disk(c,'#fffcf2',96,96,87);
      for(let i=0;i<60;i++){
        const a=i*PI/30;
        disk(c,'#3f4543',96+79*Math.sin(a),96-79*Math.cos(a),i%5?1.2:2.5);
        if(i%5===0)text(c,String(i/5||12),96+65*Math.sin(a),96-65*Math.cos(a),16,'#263536',35);
      }
      for(const [ang,len,width] of [[time*PI/360,45,7],[time*PI/30,67,4]]){
        c.save();c.translate(96,96);c.rotate(ang);rect(c,'#333536',-width*.5,-len,width,len+9);c.restore();
      }
      disk(c,'#ae4e2c',96,96,5);dial.needsUpdate=true;
    };
  }
  // Tags inside fixtures use compact canvas lettering.
  function plant(x,z,size=1,y=0){
    const rr=.215*size;
    if(!y)solid(x,z,.46*size,.46*size);
    p('#d1bc99',x,y+.205*size,z,rr,.41*size,rr);
    p(white,x,y+.385*size,z,rr*1.06,.066*size,rr*1.06);
    p('#695640',x,y+.42*size,z,rr*.91,.01,rr*.91);
    for(let i=0;i<12;i++){
      const a=i*2.41,h=(.52+.47*r())*size,d=(.15+.22*r())*size;
      const px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d,py=y+h+size*.32;
      const green=['#477448','#2b6742','#7fa253','#5d8e49'][i%4];
      k.line('#436136',x,y+.39*size,z,px,py,pz,.012*size);
      o(green,px,py,pz,.095*size,.28*size,.036*size,a,0,.51+r()*.79);
    }
  }
  function mug(x,y,z,color=white){
    shadow(x,y,z,.176,.171);
    p(color,x,y+.056,z,.048,.112,.048);p('#604432',x,y+.114,z,.043,.003,.043);
    o(color,x+.049,y+.056,z,.024,.03,.013);
  }
  function pendant(x,z,low=2.6,lantern=false) {
    p(dark,x,(low+4.3)/2,z,.011,4.3-low,.011);
    if(lantern){
      o('#b43927',x,low,z,.236,.312,.236);
      for(const d of [-1,1])p(gold,x,low+d*.283,z,.127,.045,.127);
      p('#cc8039',x,low-.395,z,.025,.179,.025);
    } else {
      p(dark,x,low+.2,z,.065,.14,.065);
      o(primary,x,low+.06,z,.266,.126,.266);
      p(gold,x,low,z,.253,.043,.253);
      o('#ffeacc',x,low-.024,z,.189,.048,.189);
    }
  }
  function seat(x,z,dir=1,color=primary){
    for(let a of [-1,1])for(let t of [-1,1])
      b(steel,x+a*.195,.219,z+t*.183,.038,.443,.039);
    rounded(wood,x,.443,z,.461,.055,.449);
    rounded(color,x,.481,z,.454,.049,.438);
    for(let a of [-1,1])b(steel,x+a*.19,.645,z+dir*.204,.03,.406,.029);
    rounded(color,x,.77,z+dir*.218,.456,.266,.057,.025);
    for(let a of [-1,1]){
      o('#949490',x+a*.187,.788,z+dir*.247,.008,.008,.003);
      for(let q of [-1,1])b('#323b3e',x+a*.195,.025,z+q*.183,.044,.049,.043);
    }
  }
  function table(x,z,w,d,h=.756,c=wood){
    for(let s of [-1,1])for(let t of [-1,1])
      b(steel,x+s*(w*.5-.084),h*.47,z+t*(d*.5-.08),.059,h*.94,.059);
    b('#926d4a',x,h-.068,z,w-.08,.07,d-.08);rounded(c,x,h-.028,z,w,.056,d,.016);
    if(id==='office'||id==='exam') {
      b('#454b47',x,h-.119,z-d*.33,w-.21,.065,.074);
      b('#636863',x,.182,z-d*.335,w-.14,.024,.032);
      for(let s of [-1,1]){
        b('#434646',x+s*(w*.5-.084),.035,z,.072,.064,d-.033);
        b('#5f6661',x+s*(w*.5-.084),h-.123,z,.038,.06,d-.124);
      }
    }
  }
  function paper(x,y,z){
    shadow(x,y,z,.39,.403);
    b('#7d6d5d',x+.002,y+.002,z+.003,.225,.004,.293,-.073);
    b(white,x,y+.01,z,.22,.016,.286,-.073);
    const page=prints.print('paper',172,224,(c,w,h)=>printPaper(c,w,h,id==='exam'));
    prints.desk(page,x,y+.0195,z,.217,.283,-.073);
    b('#424d54',x+.148,y+.009,z,.012,.013,.163,.128);
    b('#9cabb1',x+.157,y+.01,z+.066,.013,.013,.011,.128);
  }
  function computer(x,y,z,front=true){
    const dir=front?1:-1;
    shadow(x,y,z,.511,.324);
    shadow(x,y,z+dir*.24,.545,.206);
    b(steel,x,y+.018,z,.263,.035,.146);b(steel,x,y+.154,z,.056,.282,.048);
    rounded('#202524',x,y+.318,z,.6,.356,.046,.016);
    const mode=Math.abs(x)>.01&&Math.sin(x*6+z*3.2)<0?1:0;
    const monitor=prints.print('display'+mode,312,174,(c,w,h)=>dashboard(c,w,h,mode));
    prints.front(monitor,x,y+.323,z+dir*.0245,.566,.314,front?0:PI);
    b('#74978f',x+.252,y+.153,z+dir*.024,.021,.007,.005);
    for(let j=0;j<7;j++)b('#121719',x,y+.39+j*.007,z-dir*.024,.23,.003,.006);
    rounded(steel,x,y+.017,z+dir*.245,.385,.025,.118,.009);
    prints.desk(prints.print('keys',256,78,keycaps),x,y+.031,z+dir*.245,.373,.112,front?0:PI);
    o('#ebede5',x+.252,y+.021,z+dir*.253,.034,.022,.051);
    b('#8a9089',x+.252,y+.043,z+dir*.239,.006,.007,.014);
    k.line('#363d39',x,y+.198,z-dir*.03,x+.174,y+.01,z-dir*.117,.005);
    if(front){
      rounded('#395358',x-.31,y+.01,z+.27,.087,.019,.15,.009,-.17);
      b('#779a9f',x-.31,y+.021,z+.27,.079,.005,.132,-.17);
      if(id==='office'){
        const side=x<0?1:-1;
        b('#525756',x+.31,y-.145,z-.084,.131,.278,.427);
        b('#232a2a',x+.31,y-.091,z+.134,.101,.133,.012);
        b('#9acebe',x+.31,y-.121,z+.142,.023,.008,.005);
        b('#f8d26d',x-.211,y+.168,z+.044,.073,.067,.001,0,0,.1);
        b('#e2dcc1',x+.229,y+.013,z+.321,.055,.016,.019);
        p('#788a80',x+side*.57,y+.073,z-.119,.043,.146,.043);
        for(let j=0;j<4;j++)p(hues[j],x+side*.57-.023+j*.015,y+.146,z-.125,.006,.179+.021*(j%2),.006,0,.08*(j-1.5));
      }
    }
  }
  function cabinet(x,z,w,h,d,c=wood,counts=true) {
    if(counts)solid(x,z,w,d);
    b('#655340',x,.069,z,w-.09,.138,d-.093);
    b(c,x,h*.49+.054,z,w-.033,h-.121,d-.034);
    b(white,x,h-.032,z,w,.065,d);
    const slots=Math.ceil(w/.71);
    for(let i=0;i<slots;i++){
      const px=x-w*.5+(i+.5)*w/slots;
      b(c,px,h*.5+.024,z+d*.5,w/slots-.025,h-.205,.025);
      b(steel,px,h-.187,z+d*.5+.028,.163,.031,.033);
    }
  }
  function desk(width,mode='desk'){
    const z=-2.1,w=width,metal=mode==='exam',tall=mode==='bar';
    const h=tall?1.023:metal?.936:.878;
    solid(0,z,w,.68);
    b(steel,0,.063,z,w-.09,.12,.59);
    b(metal?wood:primary,0,h*.48,z,w-.04,h-.134,.645);
    b(metal?wood:gold,0,.146,z+.323,w-.047,.032,.016);
    b(tall?wood:white,0,h-.041,z,w,.082,.68);
    if(!metal)for(let s of [-1,1]) {
      for(let j=0;j<Math.floor(w*1.45);j++){
        const xx=s*(w*.5-.077-j*.073);
        b(wood,xx,h*.5,z+.335,.033,h-.216,.032);
      }
    }
    if(metal)return paper(.12,h,z);
    if(mode==='desk'){
      computer(-.802,h,z+.021,false);paper(.454,h,z+.025);
      plant(w/2-.246,z,.377,h);
    }
    if(mode==='cash'){
      computer(-.832,h,z,false);
      b('#525f62',.749,h+.015,z,.835,.03,.56);
      for(let t=0;t<3;t++)b(hues[t],.57+t*.145,h+.11,z,.12,.184,.144);
    }
    if(mode==='bar'){
      for(let s of [-1,1])pendant(s*1.83,z,2.615,id==='food');
    }
    sign(id==='market'?'收 银 台':id==='food'?'点 餐':id==='cafe'?'点 单':id==='home'?'住户服务':
      id==='office'?'青 禾 科 技':id==='clinic'?'分 诊 台':id==='campus'?'招生咨询':id==='gym'?'教 练 台':'咨询服务',
      Math.min(w*.41,1.2),.31,0,h*.515,z+.337,primary,'#fff1ca');
  }
  function bookcase(x,z,w,h=2.25) {
    const d=.452,tiers=Math.max(2,Math.round(h/.41));
    solid(x,z,w,d);b('#73503b',x,h*.5,z-.198,w,h,.048);
    for(let i=0;i<=tiers;i++) {
      const y=.043+i*(h-.075)/tiers;
      b(wood,x,y,z,w,.047,d);
      if(i===tiers)break;
      let xx=x-w/2+.054;
      while(xx<x+w/2-.082){
        const bw=.032+r()*.055,bh=(h-.075)/tiers*(.616+.235*r());
        const n=Math.floor(r()*hues.length),c=hues[n];
        b(c,xx+bw*.5,y+bh*.5+.025,z,bw-.003,bh,.304);
        if(r()>.28){
          const spine=prints.print('spine'+n,36,168,(g,w,h)=>{
            rect(g,c,0,0,w,h);rect(g,'#e3ce97',0,6,w,4);
            const title=['建筑','几何','历史','锦城','川西','自然','物理'][n];
            for(let j=0;j<title.length;j++)text(g,title[j],w*.5,36+31*j,24,n===6?'#614229':'#ffffdf',w-5);
            rect(g,'#fffcd9',4,121,w-8,36);
            for(let j=0;j<8;j++)rect(g,'#223535',7+j*3,127,j%3?1:2,18);
          });
          prints.front(spine,xx+bw*.5,y+bh*.5+.025,z+.153,bw-.005,bh-.011);
        }
        xx+=bw;
      }
    }
    for(const s of [-1,1])b(wood,x+s*(w*.5-.018),h*.5,z,.039,h,d);
  }
  function checkoutShelf(x,z,length,double) {
    const w=double?.898:.465,h=double?1.434:1.99,count=double?4:5;
    solid(x,z,w,length);
    b('#7d8884',x,.065,z,w-.023,.13,length-.045);
    const dirs=double?[-1,1]:[x<0?1:-1];
    b('#e5dfcf',x-(double?0:dirs[0]*.19),h*.5,z,.043,h,length);
    for(let i=0;i<=count;i++) {
      const y=.119+(h-.125)*i/count;
      b(white,x,y,z,w,.05,length);
      for(let d of dirs) {
        b(primary,x+d*(w*.5-.005),y-.003,z,.029,.044,length);
        if(i===count)continue;
        const columns=Math.round((length-.102)/.19);
        for(let j=0;j<columns;j++) {
          const zz=z-length*.5+(j+.5)*length/columns;
          const xx=x+d*(double?.293:.078);
          const kind=(i+Math.floor(j/5))%4;
          const n=(Math.floor(j/4)+i*2+(x>0?1:0))%groceryNames.length;
          const color=groceryColors[n],graphic=groceryArt(prints,n);
          if(kind===0||kind===3){
            const H=.211+.014*(n%4);
            b(color,xx,y+.032+H*.5,zz,.231,H,.16);
            prints.front(graphic,xx+d*.117,y+.032+H*.5,zz,.159,H,d*PI*.5);
            b('#ffe7bc',xx,y+.039+H,zz,.229,.013,.154);
          }else{
            p(n%2?color:'#f5ecd6',xx,y+.141,zz,.072,.215,.072);
            wrapBottle(prints,graphic,xx,y+.135,zz,.078,.173,d*PI*.5);
            p(kind===1?primary:gold,xx,y+.26,zz,.047,.027,.047);
          }
          if(j%3===1)prints.front(priceTag(prints,n),x+d*(w*.5+.015),y,zz,.147,.049,d*PI*.5);
        }
      }
    }
    b(primary,x,h*.5,z+length*.5,w,h,.032);
    const s=Math.sign(x);
    if(double){
      const ad=prints.print('promo'+s,208,302,(c,w,h)=>aisleAd(c,w,h,s));
      b('#712e22',x,.785,z+length*.5+.034,.799,1.182,.046);
      prints.front(ad,x,.785,z+length*.5+.059,.773,1.127);
      const hanger=prints.print('aisle'+s,328,127,(c,w,h)=>{
        rect(c,s<0?'#30644a':'#254858',0,0,w,h);rect(c,'#fff8db',8,9,81,109);
        text(c,s<0?'01':'02',49,65,53,'#364746',68);
        text(c,s<0?'鲜食乳品':'休闲零食',207,49,41,'#fffdf2',206);
        text(c,s<0?'FRESH  &  DAIRY':'SNACKS  &  TEA',207,96,17,'#e8cc94',197);
      });
      const Z=z-.76;
      for(let q of [-1,1])p(steel,x+q*.625,3.59,Z,.011,1.415,.011);
      b('#343f43',x,2.685,Z,1.766,.698,.081);
      prints.front(hanger,x,2.685,Z+.043,1.731,.67);
      prints.front(hanger,x,2.685,Z-.043,1.731,.67,PI);
    } else {
      sign('饮 品',w*.81,.214,x,h*.717,z+length*.5+.019);
    }
  }
  function mealTable(x,z){
    solid(x,z,1.32,1.816);table(x,z,1.32,.814);
    for(let s of [-1,1])seat(x,z+s*.66,s);
    if(id==='food'){
      for(let s of [-1,1]){
        p('#f8f5ea',x+s*.169,.809,z+s*.164,.122,.091,.122);
        p('#ae512e',x+s*.169,.858,z+s*.164,.106,.008,.106);
        for(let q=0;q<2;q++)b(wood,x+s*.393+q*.02,.77,z+s*.134,.013,.015,.244);
      }
      p('#7c281d',x-.5,.829,z,.052,.144,.052);
    } else {
      mug(x+.258,.756,z+.142);mug(x-.233,.756,z-.144,primary);
      plant(x,z,.223,.756);
    }
  }
  function bench(x,z){
    solid(x,z,2.73,.683);
    b(steel,x,.349,z,2.63,.062,.094);
    for(let s of [-1,1]) {
      b(steel,x+s*.984,.181,z,.073,.36,.069);
      b(steel,x+s*.984,.031,z,.139,.055,.593);
    }
    for(let i=-1;i<2;i++){
      const xx=x+i*.881;
      rounded(primary,xx,.449,z,.831,.129,.613,.057);
      rounded(primary,xx,.704,z-.272,.831,.586,.111,.052);
      b('#93a4a8',xx,.646,z-.338,.716,.032,.051);
      b('#445354',xx,.387,z,.688,.039,.544);
      b('#ded9ce',xx-.409,.587,z,.042,.072,.49);
    }
  }
  if(id==='home'){
    desk(2.724);
    const x=-3.787,z=-2.742;
    solid(x,z,2.1,2.5);
    b(wood,x,.232,z,2.1,.283,2.46);
    b('#886343',x,.547,z-1.228,2.151,1.095,.128);
    rounded('#eadbc3',x,.462,z,2.034,.24,2.372,.113);
    rounded('#f7f2e6',x,.576,z+.04,2.02,.1,2.31,.045);
    rounded('#84a698',x,.598,z+.334,2.044,.116,1.734,.054);
    quilt(append,x,z);
    rounded('#eaf1df',x,.729,z-.364,2.046,.104,.262,.049);
    for(let s of [-1,1]) {
      o('#fff6df',x+s*.488,.686,z-.799,.467,.15,.264,0,0,-.097);
      cabinet(x+s*1.434,z-.77,.603,.62,.549);
      p(gold,x+s*1.434,.808,z-.77,.026,.374,.026);
      p('#f7ce93',x+s*1.434,1.023,z-.77,.166,.22,.166);
      p('#ece6d7',x+s*1.434,1.137,z-.77,.166,.015,.166);
      p('#b2884c',x+s*1.434,.635,z-.77,.13,.03,.13);
    }
    solid(-3.68,2.889,2.696,1.05);
    rounded('#3f6458',-3.68,.319,2.889,2.62,.504,1.014,.11);
    rounded('#53786b',-3.68,.73,3.27,2.687,.683,.281,.103);
    for(const a of [-1,1]){
      rounded('#719388',-3.68+a*.572,.548,2.759,1.115,.179,.732,.086);
      rounded('#547a69',-3.68+a*1.22,.489,2.86,.221,.559,.964,.093);
      o(a>0?'#c66c46':'#ebd49e',-3.68+a*.749,.827,3.017,.302,.301,.117,0,a*.24,.11);
    }
    solid(-3.68,1.44,1.356,.727);table(-3.68,1.44,1.356,.727,.452);
    mug(-3.34,.452,1.44);paper(-3.86,.452,1.44);
    cabinet(4.113,-4.474,3.467,.88,.83);
    for(let i=0;i<4;i++){
      const xx=2.817+i*.86;
      b('#ddd1ba',xx,1.925,-4.714,.841,.654,.534);
      b(wood,xx,1.925,-4.435,.818,.634,.038);
      b(steel,xx,1.702,-4.407,.279,.028,.04);
    }
    b('#b8c3c3',3.535,.89,-4.474,.825,.043,.51);
    rounded('#53676a',3.535,.908,-4.474,.724,.014,.422,.006);
    p('#d7d1bb',3.535,.918,-4.474,.042,.008,.042);
    rounded('#344244',5.31,.904,-4.48,.734,.044,.54,.022);
    for(let i=0;i<2;i++)p('#919996',5.16+i*.32,.93,-4.48,.135,.011,.135);
    p('#836655',5.156,1.027,-4.48,.14,.192,.14);
    p('#c7bbb1',5.156,1.134,-4.48,.149,.025,.149);
    p('#38302c',5.156,1.16,-4.48,.047,.047,.047);
    for(let j=0;j<5;j++)p('#dfdbc9',2.753,.913+j*.033,-4.49,.154,.029,.154);
    mug(4.159,.878,-4.412,primary);
    p(steel,3.535,1.026,-4.68,.028,.263,.028);b(steel,3.535,1.16,-4.56,.05,.05,.262);
    plant(4.81,-4.405,.48,.88);
    solid(4.14,2.868,2.573,.872);table(4.14,2.868,2.573,.872);
    computer(3.98,.756,2.715);paper(4.831,.756,2.888);
    seat(4.052,3.574);solid(4.052,3.574,.474,.47);
    bookcase(4.511,-1.06,2.243,1.721);plant(5.484,1.93);
    pendant(-3.68,1.44,2.331);pendant(4.208,2.637,2.474);
  } else if(id==='market'){
    desk(3.41,'cash');
    // Brushed scanner terminal and bagging ledge on the cashier's counter.
    rounded('#263337',-.213,.981,-2.115,.197,.217,.219,.04);
    rounded('#c84930',-.213,.986,-1.998,.153,.134,.025,.01);
    for(let j=0;j<5;j++)b('#e0d8b7',1.296,.887+.014*j,-2.01,.259,.012,.182,-.022*j);
    for(let s of [-1,1]){
      checkoutShelf(s*2.731,1.537,4.38,true);
      checkoutShelf(s*5.705,.915,6.31,false);
      const x=s*3.882;
      solid(x,-4.453,2.632,.734);
      b(steel,x,1.119,-4.453,2.622,2.238,.718);
      b('#aecaca',x,1.13,-4.077,2.45,1.923,.051);
      for(let j=0;j<5;j++){
        const y=.204+j*.372;b(white,x,y,-3.987,2.47,.049,.193);
        for(let i=0;i<15;i++){
          const n=(j+Math.floor(i/5)+2*(s>0?1:0))%8,c=groceryColors[n];
          const xx=x-1.111+i*.158;
          p(c,xx,y+.157,-3.964,.06,.252,.06);
          wrapBottle(prints,groceryArt(prints,n),xx,y+.151,-3.964,.0653,.164);
          p(c,xx,y+.295,-3.964,.038,.041,.038);
        }
      }
      for(let i=0;i<4;i++)b(steel,x-1.238+i*.825,1.071,-3.868,.041,2.021,.04);
      b(primary,x,2.192,-3.889,2.648,.299,.118);
      sign(s<0?'新 鲜 牛 奶':'冷 藏 饮 品',2.02,.261,x,2.191,-3.825);
      cabinet(s*3.786,-2.339,1.811,.746,.803);
      for(let i=0;i<8;i++)for(let j=0;j<4;j++){
        const xx=s*3.786-.71+i*.202,zz=-2.602+j*.169;
        o(s<0?'#ed9634':'#94ad47',xx,.829+r()*.043,zz,.09,.088,.09);
      }
    }
  } else if(id==='cafe'||id==='food'){
    const cafe=id==='cafe';
    desk(6.05,'bar');
    cabinet(0,-4.533,9.516,.932,.744,wood);
    for(let s of [-1,1]) {
      for(let j=0;j<4;j++){
        b(wood,s*3.727,1.032+j*.322,-4.698,3.117,.053,.474);
        for(let a=0;a<9;a++){
          const xx=s*3.727-1.342+a*.342;
          if(cafe) {
            b(a%3===0?'#988357':a%3===1?'#583725':'#c6a97b',xx,1.192+j*.322,-4.631,.215,.258,.137);
            b(white,xx,1.172+j*.322,-4.556,.127,.077,.013);
          } else {
            for(let t=0;t<3;t++)p('#f6e6c4',xx,1.093+j*.322+t*.055,-4.605,.104,.072,.104);
          }
        }
      }
      mealTable(s*3.68,.248);mealTable(s*3.68,2.899);
      plant(s*5.296,-2.357,1.168);
    }
    if(cafe){
      b('#485855',-1.896,1.252,-2.127,1.272,.434,.421);
      b('#263230',-1.896,1.321,-2.029,1.032,.213,.296);
      b('#bdc6be',-1.896,1.485,-2.12,1.302,.067,.472);
      for(let a=0;a<4;a++)mug(-2.311+a*.256,1.527,-2.12);
      for(let j=0;j<2;j++){
        const y=1.088+j*.231;
        b('#536260',1.962,y,-2.144,1.306,.036,.562);
        for(let i=0;i<5;i++)o('#cb8045',1.519+i*.222,y+.078,-2.097,.104,.068,.113);
      }
      for(let s of [-1,1])b('#465956',1.962+s*.638,1.335,-2.141,.038,.562,.548);
      b('#e8ead9',1.962,1.587,-2.151,1.318,.043,.581);
      plant(.821,-2.077,.402,1.023);
    } else {
      for(let s of [-1,1]){
        for(let j=0;j<6;j++)p('#fff0ce',s*2.233,1.052+.052*j,-2.122,.123,.076,.123);
        p('#b88a4b',s*1.759,1.131,-2.132,.103,.215,.103);
        for(let j=0;j<12;j++)p('#745239',s*1.759-.072+r()*.144,1.261,-2.19+r()*.107,.01,.226,.01);
      }
    }
  } else if(id==='exam'){
    desk(1.868,'exam');
    b('#adaba2',0,1.127,-4.943,8.86,.063,.116);
    for(let i=0;i<5;i++)b(i>2?'#efe5bc':white,-3.89+i*.068,1.172,-4.92,.064,.018,.021,.18*i);
    b('#956835',3.54,1.209,-4.92,.21,.102,.073);
    for(let i=0;i<2;i++)b(i===1?'#895b31':'#354559',-.613,.973+i*.05,-2.083,.366,.05,.293);
    for(let s of [-1,1])for(let i=0;i<2;i++)for(let j=0;j<3;j++){
      const x=s*(1.941+i*2.416),z=-.481+j*1.798;
      solid(x,z+.22,.941,1.011);
      table(x,z,.936,.603);b(wood,x,.577,z-.252,.817,.257,.046);seat(x,z+.554,1,wood);
      paper(x-.145,.756,z);
      const n=String(1+(s<0?1-i:i+2)+4*j).padStart(2,'0');
      const marker=prints.print('exam'+n,128,56,(c,w,h)=>{
        rect(c,'#f8f8ed',0,0,w,h);rect(c,primary,5,5,46,46);
        text(c,'座位',28,28,17,white,38);
        text(c,n,88,28,37,primary,65);
      });
      prints.front(marker,x,.764,z+.804,.159,.068);
      prints.desk(marker,x+.333,.759,z-.216,.17,.072);
      if((i+j)%2===0)rounded('#9a9885',x+.216,.774,z+.01,.197,.036,.081,.015,.081);
      for(let a of [-1,1]){
        b(a<0?'#f0ba38':'#353f46',x+.067+a*.025,.763,z+.014,.011,.012,.171,-.041);
        b('#c59183',x+.067+a*.025,.764,z+.098,.011,.012,.018,-.041);
      }
      b('#e4dfd3',x+.261,.771,z-.113,.05,.027,.032,-.061);
    }
    for(let s of [-1,1])plant(5.331*s,-4.3,1.15);
  } else if(id==='library'||id==='office'){
    const books=id==='library';
    desk(3.536);
    for(const s of [-1,1]){
      if(books){
        bookcase(3.954*s,-4.343,3.577,2.82);
        bookcase(3.954*s,-2.24,3.577,1.937);
      } else {
        cabinet(3.83*s,-4.509,3.117,.885,.708,'#eae2ce');
        plant(s*4.773,-4.501,.657,.885);
        for(let i=0;i<14;i++)b(hues[i%7],s*3.738+i*.051-.338,1.049,-4.532,.047,.331,.231);
        plant(4.687*s,-2.175,1.118);
        const px=s*2.778;
        b('#464e50',px,.997,-4.51,.531,.206,.374);
        rounded('#dbdbd1',px,1.159,-4.524,.511,.137,.369,.028);
        b('#181e22',px,1.073,-4.306,.396,.031,.044);
        b('#faf7de',px,1.067,-4.286,.254,.012,.138);
      }
      for(let j=0;j<2;j++){
        const x=s*3.624,z=-.057+j*2.521;
        table(x,z,3.698,.866,.756,books?wood:'#ebdac0');
        solid(x,z,3.698,.866);
        if(!books){
          rounded('#899f9b',x,.938,z-.381,3.626,.363,.053,.021);
          rounded('#738a82',x,1.095,z-.38,3.638,.034,.06,.011);
          for(let a of [-1,1]){
            const px=x+a*1.5;
            b('#b0b5ab',px,.357,z-.035,.478,.689,.673);
            for(let v=0;v<3;v++){
              b('#dddcd1',px,.146+v*.217,z+.307,.459,.205,.027);
              b('#5c6562',px,.188+v*.217,z+.332,.126,.018,.021);
            }
          }
          plant(x,z+.106,.332,.756);
          for(let a=0;a<3;a++)b(hues[(a+j+1)%7],x+.096*a-.112,1.03,z-.343,.082,.078,.006);
        }
        for(let q of [-1,1]){
          const xx=x+q*.858;
          seat(xx,z+.797);solid(xx,z+.797,.49,.492);
          if(books){
            paper(xx,.756,z+.107);
            for(let i=0;i<3;i++)b(hues[(j+i)%7],xx+.529,.783+i*.06,z,.272,.058,.331);
            b(primary,xx,.953,z-.289,.026,.392,.027);
            b(primary,xx,1.133,z-.168,.428,.046,.304);
          } else {
            computer(xx,.756,z-.15);paper(xx+.51,.756,z+.02);mug(xx-.52,.756,z,primary);
          }
        }
      }
    }
  } else if(id==='gym'){
    desk(3.167);
    for(const s of [-1,1]){
      for(let j=0;j<2;j++){
        const x=s*(2.593+j*1.905),z=.358;
        solid(x,z,1.116,2.346);
        b('#485557',x,.122,z,1.109,.218,2.329);b('#222929',x,.24,z,.877,.049,2.213);
        for(let q of [-1,1]) {
          k.line(steel,x+q*.49,.184,z-1,x+q*.49,1.199,z-.482,.047);
          b(steel,x+q*.49,1.098,z-.385,.085,.087,.798);
          b('#ce8849',x+q*.487,.226,z,.057,.068,1.561);
        }
        b(steel,x,1.19,z-.517,1.055,.37,.149,0,0,.323);
        b('#6da2ac',x,1.229,z-.426,.467,.238,.022,0,0,.323);
      }
      solid(3.778*s,-3.837,2.767,.699);
      for(let j=0;j<3;j++){
        b('#363b3d',3.778*s,.308+j*.372,-3.837,2.756,.046,.673);
        for(let n=0;n<4;n++){
          const xx=3.778*s-.977+n*.657;
          b('#a7aba9',xx,.477+j*.372,-3.785,.481,.046,.055);
          for(let q of [-1,1])p('#30383a',xx+.176*q,.477+j*.372,-3.785,.149,.141,.149,0,PI*.5);
        }
      }
      for(let q of [-1,1])b(steel,3.778*s+q*1.298,.631,-3.837,.059,1.265,.065);
      solid(3.628*s,3.18,2.524,1.052);b(primary,3.628*s,.027,3.18,2.53,.054,1.063);
      o(s<0?'#bd7f45':'#529482',3.628*s,.504,3.18,.453,.453,.453);
    }
  } else {
    // Public service hall, admissions room, clinic and employment office.
    desk(4.144);
    for(const s of [-1,1]){
      if(id==='campus')bookcase(s*4,-4.495,3.491,2.275);
      else cabinet(s*4,-4.477,3.113,.933,.711,'#ddcfb9');
      plant(s*5.318,-2.244,1.126);
      bench(s*3.835,1.166);bench(s*3.835,3.238);
      if(id==='clinic') {
        b(white,s*4.026,1.482,-4.47,2.513,1.072,.441);
        for(let i=0;i<4;i++)for(let j=0;j<8;j++){
          const xx=s*4.026-1.046+.295*j,y=1.128+.241*i;
          b(i%2?'#a9d6c6':'#9fc1d1',xx,y,-4.223,.271,.147,.135);
          b(white,xx,y+.023,-4.152,.207,.047,.011);
        }
        b('#c3473f',s*4.026,2.232,-4.355,.362,.106,.055);
        b('#c3473f',s*4.026,2.232,-4.356,.106,.362,.057);
      }
      if(id==='jobs'||id==='gov'){
        for(let j=0;j<4;j++)rounded(hues[j],s*3.634,.956+j*.055,-4.457,.43,.052,.314,.012,.013*j);
        for(let j=0;j<6;j++){
          const x=s*4.41+.047*j;
          b(j%3===0?'#476886':'#527c8c',x,1.091,-4.498,.042,.317,.234);
          b(white,x,1.128,-4.377,.029,.147,.01);
        }
        plant(s*2.91,-4.443,.53,.933);
      }
    }
    if(id!=='clinic'){
      solid(-3.85,-.883,.724,.613);
      b('#e1dccc',-3.85,.717,-.883,.713,1.432,.553);
      b(steel,-3.85,1.147,-.59,.632,.47,.069,0,0,-.143);
      sign('办事指南',.533,.277,-3.85,1.141,-.519);
      b(dark,-3.85,.724,-.601,.391,.044,.054);
      b(white,-3.85,.679,-.545,.199,.106,.011);
      plant(4.267,-.916,.859);
    }
  }
  append(floor(floorTexture(id,scheme,solids,life),12,10,0,0));
  if(shades.length){
    const mask=texture(64,64,c=>{
      const g=c.createRadialGradient(32,32,4,32,32,32);
      g.addColorStop(0,'#19120bbb');g.addColorStop(.55,'#1f110952');g.addColorStop(1,'#201a0b00');
      rect(c,g,0,0,64,64);
    });
    const m=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),
      new T.MeshBasicMaterial({map:mask,transparent:true,depthWrite:false}),shades.length);
    const a=new T.Matrix4();shades.forEach(({x,y,z,w,d},i)=>m.setMatrixAt(i,a.makeScale(w,1,d).setPosition(x,y,z)));
    append(m);own.add(m);
  }
  for(const set of [timber,k])for(let i=0;i<set.col.length;i+=3){
    const edge=Math.max(0,1-set.pos[i+1]*2.1);
    const light=.93+.075*set.norm[i+1]-.37*edge;
    set.col[i]*=light;set.col[i+1]*=light;set.col[i+2]*=light;
  }
  oakFurniture(timber,append);
  for(const geo of curves.values())geo.dispose();
  prints.finish(append);
  const mesh=k.mesh(false,true,new T.MeshLambertMaterial({vertexColors:true}));
  append(mesh);
  return {group,solids,staff,item,dispose(){
    for(const obj of own)obj.dispose();own.clear();
  }}
}

// All panes share a street panorama and one shader. Each recess looks out in
// a different direction. Only the view behind the sash shifts with the eye.
function insetWindows(id,life,append,owned) {
  if(!loaded('street'))return;
  const street=new T.Texture(photos.street);
  street.colorSpace=T.SRGBColorSpace;street.wrapS=T.RepeatWrapping;
  street.needsUpdate=true;owned.add(street);
  const points=[],uv=[],outlet=[],indices=[];
  const curtain=id==='home'||id==='cafe';
  function recess(side,center,base,w,h,azimuth,blinds){
    let count=points.length/3;
    for(let [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      let x=center+(u-.5)*w,y=base+v*h;
      if(!side)points.push(x,y,-4.992);
      else points.push(side*5.992,y,side*x);
      uv.push(u,v);
      outlet.push(azimuth,side,blinds);
    }
    indices.push(count,count+1,count+2,count,count+2,count+3);
  }
  for(const s of [-1,1])for(const q of [-1,1]){
    recess(s,q*2.302,.89,3.966,2.67,s*q<0?(s<0?.19:.732):(s<0?.385:.64),curtain?-.12:(s<0?.74:.9));
  }
  if(id==='home')recess(0,-3.66,.9,3.92,2.63,.55,-.12);
  if(['office','library','campus'].includes(id)){
    for(const s of [-1,1])recess(0,s*4.05,.83,3.21,2.69,s<0?.38:.661,s<0?.84:.77);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('outlet',new T.Float32BufferAttribute(outlet,3));g.setIndex(indices);
  const uniforms={outside:{value:street},dusk:{value:0}};
  const vert=[
    'attribute vec3 outlet; varying vec3 world; varying vec2 sq; varying vec3 pane;',
    'void main(){',
    'world=(modelMatrix*vec4(position,1.)).xyz;pane=outlet;sq=uv;',
    'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);',
    '}',
  ].join('\n');
  const frag=[
    'uniform sampler2D outside;uniform float dusk;',
    'varying vec3 world;varying vec2 sq;varying vec3 pane;',
    'void main(){',
    'vec3 ray=normalize(world-cameraPosition);',
    'float swing=abs(pane.y)<.1?ray.x:ray.z*pane.y;',
    'vec2 u=vec2(pane.x+.11*swing+(sq.x-.5)*.174,.565+.128*ray.y+.208*sq.y);',
    'vec3 photo=texture2D(outside,u).rgb;',
    'vec3 sky=mix(photo*vec3(.86,.97,1.08),vec3(.56,.75,.88),.24);',
    'vec3 evening=vec3(.008,.026,.053)+photo*vec3(.07,.075,.14);',
    'float nightLights=smoothstep(.82,.87,photo.r)*step(u.y,.601);',
    'vec3 rgb=mix(sky,evening+vec3(.92,.51,.14)*nightLights,dusk);',
    'float slant=sq.x+.31*sq.y+swing*.07;',
    'rgb+=.067*(1.-smoothstep(.02,.083,abs(slant-.63)));',
    'rgb+=.031*(1.-smoothstep(.001,.025,abs(slant-.733)));',
    'float x=min(sq.x,1.-sq.x),y=min(sq.y,1.-sq.y);',
    'float bar=min(x,min(abs(x-.333),min(y,abs(sq.y-.766))*.74));',
    'rgb*=.67+.33*smoothstep(0.,.045,bar);',
    'if(bar<.010)rgb=vec3(.035,.053,.056)+smoothstep(.001,.01,bar)*vec3(.065,.06,.057);',
    'if(pane.z>.0&&sq.y>pane.z){',
    'float k=fract((sq.y-pane.z)*74.);rgb=mix(rgb,vec3(.43,.495,.51)*(.98-.38*k),step(.15,k)*.94);',
    'if(sq.y-pane.z<.018)rgb=vec3(.12,.16,.19);',
    '}else if(pane.z<0.&&x<.118+.02*(1.-sq.y)){',
    'float fold=cos(x*240.-sq.y*1.31);rgb=vec3(.78,.693,.512)*(.76+.18*fold)+.12*rgb;',
    '}',
    'rgb*=.66+.34*smoothstep(.002,.055,min(x,y));',
    'gl_FragColor=vec4(rgb,1.);',
    '#include <colorspace_fragment>',
    '}',
  ].join('\n');
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag}));
  m.onBeforeRender=()=>{
    const h=(life?.minutes??690)/60;
    uniforms.dusk.value=Math.max(0,Math.min(1,Math.max((h-18.1)/2.15,(7.5-h)/2.15)));
  };
  append(m);
}

function oakFurniture(kit,append){
  if(!kit.pos.length)return;
  const grain=texture(512,512,(c,w,h)=>{
    rect(c,'#fffdf9',0,0,w,h);
    if(loaded('oak')){
      c.drawImage(photos.oak,0,0,w,h);
      const im=c.getImageData(0,0,w,h);
      for(let i=0;i<im.data.length;i+=4){
        const v=Math.min(255,126+im.data[i]*1.57);
        im.data[i]=v;im.data[i+1]=v*.982;im.data[i+2]=v*.951;
      }
      c.putImageData(im,0,0);
    }
  });
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  const t=kit.mesh(false,true,new T.MeshLambertMaterial({map:grain,vertexColors:true}));
  const uv=[],p=t.geometry.getAttribute('position'),n=t.geometry.getAttribute('normal');
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(Math.abs(n.getY(i))>.5)uv.push(z*.76,x*.53);
    else if(Math.abs(n.getX(i))>.5)uv.push(y*.73,z*.57);
    else uv.push(y*.73,x*.55);
  }
  t.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  append(t);
}

// One small per-room atlas for all screens, documents, package wrappers and
// posters. The same print can appear on hundreds of packages for one draw.
function roomPrints() {
  let atlas=null,c,left=0,top=0,row=0;
  const entries=new Map(),vertices=[],uv=[],ix=[];
  function print(key,w,h,draw) {
    if(entries.has(key))return entries.get(key);
    if(!atlas){atlas=texture(1024,1024,ctx=>c=ctx)}
    if(left+w>1024){top+=row;left=0;row=0}
    if(top+h>1024)throw new Error('Room print atlas full');
    c.save();c.translate(left,top);c.beginPath();c.rect(0,0,w,h);c.clip();draw(c,w,h);c.restore();
    const region=[(left+1)/1024,1-(top+h-1)/1024,(left+w-1)/1024,1-(top+1)/1024];
    entries.set(key,region);
    left+=w;row=Math.max(row,h);return region;
  }
  function quad(p,a,b,c,d) {
    let n=vertices.length/3;
    vertices.push(...a,...b,...c,...d);ix.push(n,n+1,n+2,n,n+2,n+3);
    uv.push(p[0],p[1],p[2],p[1],p[2],p[3],p[0],p[3]);
  }
  function front(p,x,y,z,w,h,angle=0){
    const X=w*.5*Math.cos(angle),Z=-w*.5*Math.sin(angle),Y=h*.5;
    quad(p,[x-X,y-Y,z-Z],[x+X,y-Y,z+Z],[x+X,y+Y,z+Z],[x-X,y+Y,z-Z]);
  }
  function desk(p,x,y,z,w,d,angle=0) {
    const v=(u,t)=>[x+Math.cos(angle)*u+Math.sin(angle)*t,y,z+Math.cos(angle)*t-Math.sin(angle)*u];
    quad(p,v(-w/2,d/2),v(w/2,d/2),v(w/2,-d/2),v(-w/2,-d/2));
  }
  function finish(append){
    if(!atlas)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
    append(new T.Mesh(g,new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide,emissive:0xe9f2ff,emissiveMap:atlas,emissiveIntensity:.22})));
  }
  return {print,quad,front,desk,finish};
}

function dashboard(c,w,h,mode) {
  const r=rand(193+mode),night=mode===1;
  rect(c,night?'#202e3b':'#ebf2f2',0,0,w,h);
  rect(c,night?'#12222b':'#2b676e',0,0,w,19);
  text(c,night?'项目文件    开发环境':'青禾协作   项目进度',78,9,10,'#fffdf5',126);
  for(let i=0;i<3;i++)disk(c,['#f78754','#f4d46d','#78c396'][i],w-16-i*12,9,3.5);
  rect(c,night?'#2c4050':'#cee2e2',0,19,61,h-19);
  for(let i=0;i<8;i++){
    rect(c,night?'#dfaf73':'#6b9997',8,30+i*16,5,5);
    rect(c,night?'#aac1ca':'#779ba1',18,30+i*16,16+r()*22,4);
  }
  if(night){
    for(let i=0;i<15;i++){
      let x=74+12*Math.floor((i%7)/2);
      for(let j=0;j<4;j++){
        const len=8+r()*48;
        rect(c,['#a4daea','#efab93','#b2c79c','#c0a1eb'][j],x,29+i*9,len,3.5);
        x+=len+8;
      }
    }
  }else{
    rect(c,'#ffffff',70,28,227,79);
    for(let i=0;i<4;i++)rect(c,'#e8eded',76,36+i*18,207,1.5);
    for(let j=0;j<16;j++){
      let num=16+Math.floor(r()*41);
      rect(c,j%3===0?'#f5af55':'#4e9687',78+13*j,99-num,9,num);
    }
    for(let i=0;i<3;i++){
      rect(c,'#c8dddb',74,116+i*14,193-i*14,6);
      rect(c,'#447c84',74,116+i*14,144-i*25,6);
    }
  }
}
function keycaps(c,w,h){
  rect(c,'#313439',0,0,w,h);
  for(let i=0;i<18;i++)for(let j=0;j<5;j++){
    rect(c,'#899196',i*14+2,j*14+4,12,12);rect(c,'#4a5053',i*14+2,j*14+5,12,10);
    rect(c,'#c9c9c7',i*14+5,j*14+7,2,3);
  }
  rect(c,'#606467',61,59,78,13);
}
function printPaper(c,w,h,exam) {
  rect(c,'#fffdf7',0,0,w,h);
  text(c,exam?'锦江考点   答题卡':'项目进度记录表',w/2,23,15,'#213748',w-21);
  rect(c,'#5b716e',14,38,w-28,2);
  const r=rand(556);
  for(let i=0;i<9;i++){
    rect(c,'#798886',16,53+i*17,43+r()*68,2);
    if(exam)for(let j=0;j<4;j++){
      c.strokeStyle='#536562';c.lineWidth=1.4;c.strokeRect(w-55+10*j,51+i*17,6,6);
    }
  }
  rect(c,'#c2b095',14,h-22,w-28,1);
}


// Fictional packaging. Narrow strips keep the print wrapped around bottle
// centres rather than floating like a billboard in the middle of an aisle.
const groceryNames=['青柚','麦香','碧螺茶','山泉水','番茄脆','早餐奶','柑橘','莜麦'];
const groceryColors=['#367456','#bb7d39','#1f594c','#20608b','#aa3723','#5e85ad','#ec8235','#7c5338'];
function groceryArt(prints,n) {
  return prints.print('stock'+n,96,144,(c,w,h)=>{
    const bg=groceryColors[n],tx=groceryNames[n],r=rand(93+n);
    rect(c,bg,0,0,w,h);
    rect(c,'#fff4d9',0,36,96,78);
    disk(c,'#fff4d9',48,37,38);
    rect(c,bg,8,23,80,32);
    text(c,tx,48,39,23,'#fff6db',74);
    if(n%2===0){
      disk(c,n===4?'#be502d':n===0?'#b0c56a':'#f5b444',52,84,24);
      disk(c,'#fff1b2',37,90,16);disk(c,n===0?'#b7c973':'#ffb546',37,90,13);
      c.save();c.translate(47,64);c.rotate(-.51);rect(c,'#478039',-1,-6,19,8);c.restore();
      disk(c,'#faf8dd9e',42,76,4);
    } else {
      rect(c,'#92c3d4',0,94,96,20);
      for(let j=0;j<11;j++)disk(c,n===1?'#bc8f46':'#529088',j*9,96,6+r()*16);
      disk(c,'#f3ca5e',45,71,9);
    }
    text(c,'锦城精选',48,124,10,'#ffffe0',81);
    for(let i=0;i<6;i++)rect(c,'#ffffff4e',6+r()*72,133,5,3);
    const tint=c.createLinearGradient(0,0,w,0);
    tint.addColorStop(0,'#211c195b');tint.addColorStop(.21,'#ffffff27');tint.addColorStop(.78,'#ffffff00');tint.addColorStop(1,'#15151849');
    rect(c,tint,0,0,w,h);
  });
}
function wrapBottle(prints,tag,x,y,z,r,height,angle=0){
  for(let j=0;j<4;j++){
    const point=(i,h)=>{
      const a=angle+(i-2)*.685;
      return [x+Math.sin(a)*r,y+height*h,z+Math.cos(a)*r];
    };
    const range=(tag[2]-tag[0])/4;
    const piece=[tag[0]+j*range,tag[1],tag[0]+(j+1)*range,tag[3]];
    prints.quad(piece,point(j,-.5),point(j+1,-.5),point(j+1,.5),point(j,.5));
  }
}
function priceTag(prints,n){
  return prints.print('price'+n,96,32,(c,w,h)=>{
    rect(c,'#fff3cc',0,0,w,h);rect(c,'#e3b546',0,0,36,h);
    text(c,'会员价',18,15,9,'#482c19',35);
    text(c,'¥ '+[4,8,6,3,5,7,4,9][n]+'.00',65,16,14,'#8b2a17',52);
  });
}
function aisleAd(c,w,h,s){
  const warm=s<0;
  rect(c,vertical(c,warm?'#fdce63':'#bee5e2',warm?'#fff0c5':'#f3f8ec',0,h),0,0,w,h);
  c.save();c.translate(w*.5,h*.55);
  for(let i=0;i<13;i++){
    c.rotate(PI*2/13);
    c.beginPath();c.moveTo(0,0);c.lineTo(12,h);c.lineTo(55,h);c.fillStyle='#ffffdc40';c.fill();
  }
  c.restore();
  text(c,warm?'每日优鲜':'清凉一夏',w*.5,h*.146,38,warm?'#76342b':'#104751',w*.81);
  text(c,warm?'香甜好滋味':'冰镇果饮',w*.5,h*.285,20,warm?'#954229':'#316c7d',w*.83);
  for(let n=0;n<3;n++) {
    const x=w*(.3+n*.195),y=h*(n===1?.47:.54);
    const colors=warm?['#aed36c','#df6e23','#e8a72d']:['#336188','#217567','#e8a54c'];
    if(warm){
      disk(c,colors[n],x,y,w*.195);
      disk(c,'#fff0bf5e',x-12,y-14,10);
      rect(c,'#5b913e',x-10,y-46,35,9);
    }else{
      rect(c,colors[n],x-17,y-29,34,89);
      rect(c,colors[n],x-10,y-38,20,16);
      rect(c,'#f5faf5',x-10,y-44,20,7);
      rect(c,'#e7eeda',x-17,y-12,34,35);
      disk(c,'#edb04b',x,y+6,12);
    }
  }
  rect(c,warm?'#962f1e':'#184455',11,h*.75,w-22,h*.19);
  text(c,warm?'橙子  ¥4':'酸奶  ¥6',w*.5,h*.85,25,'#fff9e9',w-31);
}
function quilt(append,x,z){
  const w=2.047,d=1.725,g=new T.PlaneGeometry(w,d,48,38);
  g.rotateX(-PI/2);
  const a=g.getAttribute('position');
  for(let i=0;i<a.count;i++){
    const X=a.getX(i),Z=a.getZ(i);
    const fold=Math.sin(X*25+5*Math.sin(Z*1.78))*.012+Math.cos((X+Z*.24)*16)*.009+Math.cos(X*6+Z*4)*.016;
    const edge=Math.pow(Math.abs(X)/(w/2),11)+Math.pow(Math.abs(Z)/(d/2),14);
    a.setY(i,.716+fold-.066*edge);
  }
  g.computeVertexNormals();
  const map=texture(512,512,(c,w,h)=>{
    const r=rand(344);rect(c,'#76988c',0,0,w,h);
    for(let j=0;j<12;j++)for(let i=0;i<12;i++){
      c.fillStyle=(i+j)%2?'#e4efdb15':'#2045370e';c.fillRect(i*43,j*43,42,42);
    }
    for(let i=0;i<12;i++){rect(c,'#d3decf45',i*43,0,1,h);rect(c,'#d3decf45',0,i*43,w,1)}
    for(let i=0;i<5;i++)rect(c,i===2?'#e8dbb8':'#44685f',0,424+i*12,w,i===2?7:4);
    noise(c,r,w,h,32);
  });
  const m=new T.Mesh(g,new T.MeshLambertMaterial({map,side:T.DoubleSide}));
  m.position.set(x,0,z+.334);m.receiveShadow=true;append(m);
}

