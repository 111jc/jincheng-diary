import * as T from 'three';
import {Kit,rand,texture,blob,TAU} from './kit.js';
import {buildingTimber,loadBuildingMaterials} from './buildings.js';

const both=[-1,1],dark=0x253231,brass=0xbe934e,ivory=0xffecd0,oak=0xbe8550,white=0xffffff;
const uv={
  cafe:[4,4,252,380],noodle:[260,4,508,380],jobs:[516,4,764,380],
  leaf:[771,3,1021,253],wood:[4,389,508,764],clay:[517,389,767,765],
  coffee:[772,263,1020,379],parcel:[773,390,1020,504],
  fruits:[772,516,1020,633],paper:[773,647,1020,763],solid:[960,950,960,950],
  circle:[5,773,252,1018],recycle:[260,773,506,1018],mail:[520,776,760,1018],
};
function createAtlas(){
  const atlas=texture(1024,1024,g=>{
    const r=rand(708),cream='#ffefcf',espresso='#173c35';
    const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const word=(s,x,y,size,c,limit=230,serif=false)=>{
      g.font='700 '+size+'px '+(serif?'"STKaiti","KaiTi",serif':'"Microsoft YaHei",sans-serif');
      g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,limit);
    };
    const arc=(x,y,rad,from=0,to=TAU)=>{g.beginPath();g.arc(x,y,rad,from,to);g.stroke()};
    rect('#fff',0,0,1024,1024);
    for(const type of [0,1]){
      g.save();g.translate(type*256,0);
      const ink=type?'#a13923':espresso,accent=type?'#ffcf57':'#f4bd6a';
      rect(ink,0,0,256,384);
      g.lineWidth=3;g.strokeStyle=cream;g.strokeRect(13,13,230,358);
      word(type?'今日鲜面':'慢时光',128,56,43,cream,216,true);
      word(type?'巷 子 面 馆':'C O F F E E',128,100,19,accent);
      g.strokeStyle=accent;g.lineWidth=5;
      arc(126,146,29,0,Math.PI);rect(accent,96,143,60,5);rect(accent,104,180,44,4);
      if(!type)arc(155,155,9,-Math.PI/2,Math.PI/2);
      for(let j=0;j<3;j++)rect(accent,114+12*j,124-j%2*6,4,12);
      const items=type?[['甜水面',9],['杂酱面',14],['清汤牛肉面',22]]:[['柚子美式',15],['桂花拿铁',18],['茉莉茶饮',16]];
      items.forEach(([name,price],i)=>{
        word(name,97,218+i*42,25,cream,132);
        word('¥'+price,193,218+i*42,23,accent);
      });
      word(type?'新鲜手作  ·  现点现煮':'招募咖啡师  ·  可兼职',128,345,19,cream,201);
      g.restore();
    }
    const grad=g.createLinearGradient(512,0,760,376);
    grad.addColorStop(0,'#166582');grad.addColorStop(1,'#35899b');
    rect(grad,512,0,256,384);
    for(let j=0;j<9;j++)rect('#fffcda44',514+j*31,229-j%4*16,27,186);
    word('锦城人才中心',640,46,22,cream);
    word('毕业季',640,112,54,'white');
    word('招聘会',640,173,62,'#ffda71');
    rect(cream,523,246,234,122);
    word('青禾科技',640,275,30,espresso);
    word('应届毕业生服务专区',640,310,21,espresso,210);
    word('入 内 投 递 简 历',640,345,19,'#b65324');
    const leaf=g.createLinearGradient(768,0,1024,0);
    leaf.addColorStop(0,'#e5ef9e');leaf.addColorStop(.49,'#80b386');leaf.addColorStop(.51,'#ecffb2');leaf.addColorStop(1,'#a6be76');
    rect(leaf,768,0,256,256);
    g.strokeStyle='#fff9bd73';g.lineWidth=4;
    for(let j=0;j<24;j++)for(const s of both){
      g.lineWidth=.9+r()*1.4;
      g.beginPath();g.moveTo(896,11*j+11);g.quadraticCurveTo(896+68*s,11*j-1,896+131*s,11*j-40);g.stroke();
    }
    rect('#f7dcc1',0,384,512,384);
    for(let i=0;i<750;i++){
      g.strokeStyle=r()>.5?'#54241416':'#fffbd32d';g.lineWidth=.5+3*r();
      const y=389+r()*368;
      g.beginPath();g.moveTo(0,y);g.bezierCurveTo(180,y+7,275,y-9*r(),512,y+4*r());g.stroke();
    }
    rect('#ece6dc',512,384,256,384);
    for(let i=0;i<12000;i++)rect(r()>.5?'#ffffeb4f':'#31241f20',512+254*r(),385+381*r(),.5+r()*2,1+r()*3);
    for(let j=0;j<8;j++){
      rect('#754b2933',512,391+j*52,256,2);
      rect('#fffdc255',512,394+j*52,256,3);
    }
    for(const [k,s,bg,fg,small] of [
      [2,'慢时光',espresso,cream,'COFFEE'],[3,'锦城配送','#f3be36','#2e3235','即 时 送 达'],
      [4,'时令鲜果','#ac3724','#fff7d4','精 选 产 地'],[5,'欢迎光临','#802f24','#edd9b7','W E L C O M E'],
    ]){
      rect(bg,768,k*128,256,128);
      word(s,896,k*128+49,45,fg,219);word(small,896,k*128+97,22,fg,211);
    }
    g.strokeStyle='#e3ad74';g.lineWidth=3;g.strokeRect(778,650,236,108);
    for(let j=0;j<1865;j++)rect(j%2?'#a88c7c24':'#11111132',771+247*r(),643+r()*121,2.4,1.6);
    for(const [j,title,desc,bg] of [[0,'慢时光','COFFEE',espresso],[1,'可回收物','RECYCLABLE','#277b94'],[2,'其他垃圾','OTHER WASTE','#68695f']]){
      const x=128+j*256;
      rect(bg,x-128,768,256,256);g.strokeStyle=cream;g.lineWidth=6;
      if(!j)arc(x,896,107);
      word(title,x,883,46,cream,196);word(desc,x,944,22,cream,178);
    }
  });
  loadBuildingMaterials().then(()=>{
    const timber=buildingTimber();
    if(!timber)return;
    const ctx=atlas.image.getContext('2d');
    ctx.save();ctx.globalAlpha=.59;
    ctx.translate(0,768);ctx.rotate(-Math.PI/2);
    ctx.filter='saturate(45%) brightness(237%)';
    ctx.drawImage(timber,0,0,384,512);
    ctx.restore();atlas.needsUpdate=true;
  });
  return atlas;
}

// Keep shop furniture in the same indexed buffer and texture space per frontage.
const ring=new T.RingGeometry(.893,1,20);
const pot=new T.CylinderGeometry(.5,.38,1,14),dot=new T.IcosahedronGeometry(1,0);
const apple=new T.SphereGeometry(1,8,5);
const round=new T.CylinderGeometry(.5,.5,1,24);
class Dressing extends Kit {
  tex=[];
  tile='solid';
  // Furniture dimensions use diameters, while Kit.pole accepts radii.
  pole(color,x,y,z,w,h,d,...angles){
    if(w>.319 && h<.15)return this.add(round,color,x,y,z,w,h,d,...angles);
    return super.pole(color,x,y,z,w*.5,h,d*.5,...angles);
  }
  draw(tile,fn){const old=this.tile;this.tile=tile;fn();this.tile=old;return this}
  add(g,...args){
    super.add(g,...args);
    const [x,y,X,Y]=uv[this.tile],p=g.attributes.uv;
    for(let i=0;i<p.count;i++)this.tex.push((x+p.getX(i)*(X-x))/1024,(1024-Y+p.getY(i)*(Y-y))/1024);
    return this;
  }
  at(x,z,a,fn){
    const n=this.pos.length;fn();
    const c=Math.cos(a),s=Math.sin(a);
    for(const arr of [this.pos,this.norm]){
      const px=arr===this.pos?x:0,pz=arr===this.pos?z:0;
      for(let j=n;j<arr.length;j+=3){
        const u=arr[j],v=arr[j+2];
        arr[j]=px+c*u+s*v;arr[j+2]=pz-s*u+c*v;
      }
    }
  }
  face(a,b,c,d,color,key='solid',v=0,V=1){
    const A=new T.Vector3(...a),N=new T.Vector3(...b).sub(A).cross(new T.Vector3(...d).sub(A)).normalize();
    const col=new T.Color(color),n=this.pos.length/3;
    const [x,y,X,Y]=uv[key],base=(1024-Y)/1024,h=(Y-y)/1024;
    for(const p of [a,b,c,d]){
      this.pos.push(...p);this.norm.push(N.x,N.y,N.z);this.col.push(col.r,col.g,col.b);
    }
    this.ix.push(n,n+1,n+2,n,n+2,n+3);
    this.tex.push(x/1024,base+h*v,X/1024,base+h*v,X/1024,base+h*V,x/1024,base+h*V);
  }
  print(key,x,y,z,w,h,lean=0){
    const [l,b,r,t]=[x-w/2,y-h/2,x+w/2,y+h/2];
    this.face([l,b,z+lean],[r,b,z+lean],[r,t,z-lean],[l,t,z-lean],white,key);
  }
  output(mat){
    const o=this.mesh(true,true,mat);
    o.geometry.setAttribute('uv',new T.Float32BufferAttribute(this.tex,2));
    return o;
  }
}
function leaves(k,x,y,z,scale,r,count=23){
  const green=[0x849f43,0x54803d,0x869f64,0x32653f,0x7ca554,0xa6b96a];
  for(let j=0;j<count;j++){
    const a=j*2.399+.5*r(),s=Math.sin(a),c=Math.cos(a);
    const spread=Math.pow((j+.2)/count,.68),radius=(.15+.47*spread)*scale;
    const H=(.431+1.09*(1-spread)+.281*r())*scale;
    const w=(.048+.067*r())*scale;
    const shade=green[Math.floor(r()*green.length)];
    const reach=f=>{
      const d=radius*(.091+f*f*.903),u=w*(.027+Math.pow(Math.sin(Math.PI*f),.85));
      const h=y+H*(1.16*f-.57*f*f*f*spread);
      return [[x+c*d-s*u,h,z+s*d+c*u],[x+c*d,h+.31*u,z+s*d],[x+c*d+s*u,h,z+s*d-c*u]];
    };
    let previous=reach(0);
    for(let i=0;i<4;i++){
      const edge=reach((i+1)*.25);
      k.face(previous[0],previous[1],edge[1],edge[0],shade,'leaf',i*.25,(i+1)*.25);
      k.face(previous[1],previous[2],edge[2],edge[1],shade,'leaf',i*.25,(i+1)*.25);
      previous=edge;
    }
  }
}
function plant(k,x,z,s,r,flower=false,col=0xc6794c){
  const H=.45*s,w=.51*s;
  k.draw('clay',()=>k.add(pot,col,x,H/2,z,w,H,w));
  k.pole(0x896b51,x,.024,z,w*.91,.037*s,w*.91);
  k.pole(col,x,H-.039*s,z,w+.029*s,.073*s,w+.029*s);
  k.pole(0x3e3229,x,H+.002,z,w*.89,.014,w*.89);
  k.pole(col,x,H-.1*s,z,w+.009*s,.026*s,w+.009*s);
  leaves(k,x,H,z,(flower?.41:.716)*s,r,flower?21:26);
  if(flower)for(let j=0;j<16;j++){
    const t=j*2.39,rad=(.08+r()*.238)*s;
    const X=x+Math.sin(t)*rad,Z=z+Math.cos(t)*rad;
    const Y=H+(.179+r()*.276)*s;
    k.face([x-.015,H,z],[x+.015,H,z],[X+.007,Y,Z],[X-.007,Y,Z],0x456934);
    k.face([x,H,z-.015],[x,H,z+.015],[X,Y,Z+.007],[X,Y,Z-.007],0x749544);
    const colour=[0xf29a54,0xd86855,0xffdb7a,0xf5ead6][j%4];
    const p=(u,f)=>[X+f*s*Math.cos(u),Y+.43*s*f*Math.sin(u+t)+f*.32,Z+f*s*Math.sin(u)];
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      k.face(p(a,.002),p(a-.512,.049),p(a,.079),p(a+.512,.049),colour);
    }
    k.add(dot,0xfdb635,X,Y+.013,Z,.026*s,.018*s,.026*s);
  }
}
function board(k,x,z,angle,key){
  const jobs=key==='jobs',frame=jobs?0x597585:0x99603a;
  k.at(x,z,angle,()=>{
    const b=.17,h=jobs?1.5:1.16,top=b+h,hw=jobs?.48:.358;
    for(const s of both) {
      for(const l of both)k.box(frame,hw*s,top/2,.13*l,.054,top+.03,.059,0,0,-l*.25/top);
      k.box(brass,hw*s,top-.1,0,.061,.04,.09);
      k.line(brass,hw*s,.41,-.18,hw*s,.41,.18,.011);
      k.box(frame,0,s>0?top:b,s>0?.017:.231,hw*2,.058,.064);
    }
    k.box(frame,0,b+h/2,.096,2*hw,h,.029,0,0,-.21/h);
    k.print(key,0,b+h/2,.143,hw*2-.03,h-.03,.106);
    k.draw('wood',()=>k.box(frame,0,top+.015,0,hw*2+.1,.05,.09));
  });
}
function chair(k,x,z,a){
  const green=0x2c554b;
  k.at(x,z,a,()=>{
    for(const s of both){
      for(const t of both)k.line(green,.193*s,.012,.205*t,.154*s,.465,.174*t,.021);
      k.line(green,.154*s,.34,-.165,.19*s,.883,-.246,.022);
      k.line(green,.174*s,.205,-.182,.174*s,.206,.188,.012);
    }
    k.draw('wood',()=>{
      for(let j=-2;j<=2;j++)k.box(oak,0,.457,j*.08,.436,.041,.073);
      for(let i=0;i<3;i++)k.box(oak,0,.694+i*.076,-.215-i*.011,.418,.06,.034,0,0,-.15);
    });
    for(const s of both){
      for(let i=0;i<3;i++)k.add(dot,brass,.168*s,.694+i*.076,-.19-i*.011,.009,.009,.005);
      k.box(green,0,.217,.135*s,.346,.023,.018);
      k.pole(0x282d29,.193*s,.02,.205,.051,.039,.051);
      k.pole(0x282d29,.193*s,.02,-.205,.051,.039,.051);
    }
    k.line(green,-.186,.88,-.244,.186,.88,-.244,.025);
    k.box(green,0,.413,0,.393,.057,.37);
  });
}
function sunshade(k,x,z){
  const ribs=12,y=2.32;
  k.pole(brass,x,y/2,z,.046,y,.046);
  k.pole(0x8f552b,x,y+.048,z,.087,.109,.087);
  const p=(j,r,h)=>[x+Math.cos(j*TAU/ribs)*r,h,z+Math.sin(j*TAU/ribs)*r];
  for(let j=0;j<ribs;j++){
    const color=j%2?0x2a7767:0x356a5a;
    k.face(p(j,.883,y-.272),p(j+1,.883,y-.272),p(j+1,.021,y),p(j,.021,y),color);
    k.face(p(j,.883,y-.37),p(j+1,.883,y-.37),p(j+1,.883,y-.272),p(j,.883,y-.272),color);
    k.face(p(j,.882,y-.39),p(j+1,.882,y-.39),p(j+1,.882,y-.368),p(j,.882,y-.368),ivory);
    k.line(0xc6a06c,x,y-.034,z,...p(j,.878,y-.29),.009);
  }
}
function cafe(k,x,z,r,shaded){
  const wood=0xe4ad73;
  k.pole(dark,x,.046,z,.46,.076,.46).pole(dark,x,.393,z,.085,.69,.085);
  k.pole(dark,x,.7,z,.785,.049,.785);
  k.draw('wood',()=>k.pole(wood,x,.745,z,.807,.056,.807));
  k.pole(0x875e3a,x,.716,z,.81,.012,.81);
  k.pole(0xa58157,x,.607,z,.091,.053,.091);
  for(const s of both)chair(k,x+s*.646,z-.067*s,-s*1.63+s*.22);
  if(shaded)sunshade(k,x,z);
  for(const s of both){
    const X=x+s*.215,Z=z+s*.099;
    k.pole(ivory,X,.786,Z,.151,.017,.151);
    k.add(pot,0xffffee,X,.848,Z,.099,.114,.099);
    k.pole(s>0?0x9b532d:0x553524,X,.906,Z,.087,.007,.087);
    k.add(ring,0xd9ba84,X,.911,Z,.041,.041,.041,0,0,Math.PI/2);
    if(s>0){
      for(let i=0;i<5;i++){
        const b=.026-i*.003;
        k.add(dot,ivory,X,.912,Z+.012-i*.007,b,.002,.006);
      }
    }
    k.add(ring,ivory,X+.048*s,.852,Z,.031,.035,.031);
  }
  k.add(pot,0xe5b97c,x,.839,z-.211,.122,.133,.122);
  leaves(k,x,.89,z-.211,.144,r,12);
  k.box(0x385346,x,.784,z+.194,.148,.016,.109,.21);
  k.box(0xfbeccd,x,.796,z+.194,.144,.013,.104,.21);
  k.box(0x385346,x,.803,z+.194,.149,.004,.109,.21);
  k.line(0xbca689,x-.042,.818,z+.168,x+.057,.818,z+.217,.005);
}
function restaurant(k,x,z){
  const leg=0x7d4931;
  k.at(x,z,-.09,()=>{
    k.draw('wood',()=>k.box(0xc48046,0,.704,0,.88,.073,.71));
    for(const s of both){
      for(const l of both){
        k.box(leg,s*.367,.334,l*.27,.067,.668,.067);
        k.line(0xba3927,.639*s+.167*l,.01,-.127,.639*s+.131*l,.414,-.09,.029);
        k.line(0xba3927,.639*s+.167*l,.01,.127,.639*s+.131*l,.414,.09,.029);
      }
      k.pole(0xd34128,s*.639,.425,0,.391,.073,.391);
      k.box(leg,s*.366,.182,0,.038,.061,.589);
      k.add(pot,0xfffeec,.197*s,.798,.083,.233,.113,.233);
      k.pole(0xc6752d,.197*s,.854,.083,.218,.009,.218);
      k.pole(0xedd993,.197*s,.859,.083,.169,.009,.169);
      for(let j=0;j<2;j++)k.line(leg,.197*s-.115,.866,.038+j*.024,.197*s+.128,.866,.114+j*.024,.005);
    }
    k.pole(0xd56032,.021,.814,-.183,.097,.143,.097);
    k.pole(0xad2820,.021,.894,-.183,.102,.024,.102);
    k.box(0x795037,-.17,.845,-.223,.145,.207,.121);
    for(let j=0;j<7;j++)k.pole(oak,-.217+.016*j,.998,-.216,.012,.19,.013);
  });
}
function twoWheeler(k,x,z,a,motor,col){
  k.at(x,z,a,()=>{
    const rubber=0x202529,metal=0x8a9894;
    const r=motor?.221:.319,axle=motor?.571:.533;
    for(const s of both){
      const X=s*axle;
      const w=motor?.114:.052;
      k.add(ring,rubber,X,r,0,r,r,r);
      for(const l of both){
        k.add(ring,rubber,X,r,l*w/2,r,r,r);
        k.add(ring,metal,X,r,l*w/2,r*.904,r*.904,r);
      }
      for(let j=0;j<18;j++){
        const q=j*TAU/18,p=(j+1)*TAU/18;
        const edge=(t,d)=>[X+r*Math.cos(t),r+r*Math.sin(t),d*w/2];
        k.face(edge(q,1),edge(p,1),edge(p,-1),edge(q,-1),rubber);
      }
      for(let j=0;j<(motor?4:7);j++)k.box(motor?metal:0x8a8c83,X,r,0,1.8*r,motor?.038:.007,.012,0,Math.PI*j/(motor?4:7));
      k.pole(motor?rubber:col,X,r,0,motor?.214:.081,w+.026,motor?.214:.081,0,0,Math.PI/2);
    }
    if(motor){
      k.oval(0x293233,-.326,.399,0,.416,.142,.172);
      k.oval(col,-.327,.475,0,.415,.169,.191);
      k.oval(col,-.307,.543,0,.418,.181,.194);
      k.oval(rubber,-.307,.688,0,.379,.094,.204);
      k.box(dark,.132,.257,0,.598,.087,.321);
      k.box(col,.412,.492,0,.178,.587,.353,0,.167);
      k.oval(col,.338,.752,0,.153,.212,.192);
      k.oval(0xfdeab3,.461,.787,0,.067,.107,.124);
      k.oval(0xc33025,-.71,.513,0,.064,.048,.136);
      k.oval(col,.598,.445,0,.197,.037,.079);
      for(const side of both){
        k.face([-.589,.489,.175*side],[-.049,.447,.175*side],[-.143,.495,.198*side],[-.53,.526,.198*side],0x2b3432);
        k.oval(0xeb7625,.373,.63,.176*side,.026,.054,.015);
        k.oval(0x83959b,.312,1.175,.292*side,.018,.051,.063);
      }
      k.box(0xe8a12c,-.57,.919,0,.493,.452,.488);
      k.box(rubber,-.57,1.151,0,.52,.039,.503);
      k.box(rubber,-.57,.692,0,.52,.044,.49);
      k.print('parcel',-.57,.918,.248,.477,.243);
      for(const s of both) {
        k.line(dark,.32,.985,.205*s,.329,1.163,.292*s,.013);
        k.oval(dark,.329,1.172,.292*s,.029,.061,.078);
      }
    } else {
      for(const s of both){
        const t=s*.056;
        k.line(col,-.54,.317,t,-.042,.226,t,.023);
        k.line(col,-.54,.317,t,-.207,.653,t,.019);
        k.line(col,.535,.318,t,.381,.722,t,.022);
      }
      k.line(col,-.066,.224,0,.388,.614,0,.038);
      k.line(col,-.15,.52,0,.368,.678,0,.026);
      k.line(col,-.055,.224,0,-.216,.759,0,.033);
      k.line(metal,-.202,.707,0,-.251,.875,0,.023);
      k.oval(rubber,-.251,.872,0,.145,.046,.097);
      k.pole(dark,-.066,.224,0,.159,.116,.159,0,0,Math.PI/2);
      for(const s of both) {
        k.line(dark,-.065,.224,.053*s,-.132+.047*s,.225+.086*s,.116*s,.018);
        k.box(rubber,-.132+.047*s,.225+.086*s,.154*s,.066,.032,.104);
      }
      // Front basket with a rolled rim and wire ribs.
      k.box(dark,.579,.716,0,.242,.025,.326);
      for(const s of both){
        k.box(dark,.579,.891,.178*s,.282,.021,.015);
        k.box(dark,.579+.134*s,.891,0,.019,.021,.367);
        for(let j=-2;j<=2;j++){
          k.box(dark,.579+j*.059,.806,.17*s,.008,.171,.009);
          k.box(dark,.579+.121*s,.806,j*.066,.008,.171,.009);
        }
        k.box(dark,.579,.801,.173*s,.271,.008,.009);
        k.line(metal,-.53,.323,.037*s,-.433,.685,.087*s,.013);
      }
      k.box(dark,-.474,.691,0,.342,.035,.183);
      k.box(0xd53822,-.651,.659,0,.021,.051,.112);
      k.box(0xffd375,.715,.795,0,.018,.053,.075);
    }
    k.line(dark,axle,r,0,.302,1.039,0,.029);
    k.line(dark,.302,1.021,-.295,.302,1.021,.295,.019);
    for(const s of both)k.line(rubber,.302,1.021,s*.173,.302,1.021,s*.302,.031);
    k.line(dark,-.051,.232,.09,-.167,.021,.231,.016);
  });
}
function bins(k,x,z){
  for(const s of both){
    const col=s===1?0x28758a:0x686b62;
    const X=x+s*.269;
    k.box(col,X,.431,z,.487,.788,.421);
    k.box(dark,X,.699,z+.215,.342,.149,.015);
    k.box(0x929287,X,.832,z,.496,.05,.46);
    k.print(s===1?'recycle':'mail',X,.405,z+.217,.26,.26);
  }
  k.box(dark,x,.062,z,1.131,.106,.468);
  k.box(dark,x,1.043,z,1.19,.071,.481);
  for(const s of both)k.box(dark,x+s*.55,.526,z,.053,.96,.267);
}
function fruitStand(k,x,z,r){
  const tones=[[0x8bb33f,0x94b73d,0xaebb47],[0xf79327,0xffa322,0xf59619],[0xbc3320,0xd04126,0xc73120]];
  k.at(x,z,.089,()=>{
    for(let i=-1;i<=1;i++) {
      const X=i*.68;
      k.draw('wood',()=>{
        for(const s of both) {
          for(const t of both)k.box(oak,X+.285*s,.383,.274*t,.039,.767,.043);
          k.box(oak,X,.718,s*.302,.658,.191,.041);
          k.box(oak,X+.308*s,.724,0,.046,.184,.562);
          k.box(0xac7444,X,.311,s*.302,.658,.103,.031);
        }
        k.box(0x714926,X,.654,0,.62,.055,.59);
      });
      for(let j=-2;j<=2;j++)for(let l=-2;l<=2;l++){
        const h=.875-.019*(Math.abs(j)+Math.abs(l))+.024*(r()-.5);
        const col=tones[i+1][Math.floor(r()*3)],xx=X+j*.112+(r()-.5)*.021,zz=l*.109;
        k.add(apple,col,xx,h,zz,.071,.065,.069);
        if((j+l)%2)k.add(dot,0x507736,xx+.017,h+.064,zz,.039,.008,.018,r()*3);
      }
    }
    k.print('fruits',0,.546,.32,.591,.275);
    k.box(0x175f4a,0,.537,.294,.637,.308,.038);
  });
}

export function dressStreet(group,block){
  const material=new T.MeshLambertMaterial({map:createAtlas(),vertexColors:true,side:T.DoubleSide});
  const sections=[],contacts=[],r=rand(51266);
  // Shop-local +Z faces out. All collisions match the pavement footprints.
  function shop(kind,X,Z,s){
    const k=new Dressing();
    function footprint(x,z,w,d,h){
      const wx=X-s*z,wz=Z+s*x;
      block(wx,wz,d,w,h);
      contacts.push({x:wx,z:wz,m:new T.Matrix4().makeScale(d*1.74,1,w*1.58).setPosition(wx,.018,wz)});
    }
    function green(x,z,scale,flowers=false,col){
      plant(k,x,z,scale,r,flowers,col);
      footprint(x,z,scale*.53,scale*.53,scale*(flowers?.88:1.27));
    }
    // A flush recessed mat and slot drains add wear at the doorway without
    // narrowing the clear path through it.
    const food=kind==='food'||kind==='cafe';
    if(food||kind==='home') {
      k.box(0x3e3430,0,.023,.459,1.862,.033,.714);
      k.face([-.911,.041,.79],[.911,.041,.79],[.911,.041,.129],[-.911,.041,.129],white,'paper');
    }
    for(const side of both){
      const u=(food?6.36:5.124)*side;
      k.box(0x49514f,u,.009,.255,.967,.016,.226);
      for(let i=-6;i<=6;i++)k.box(0x1a2525,u+i*.069,.019,.255,.034,.006,.166);
    }
    // Small variations are deterministic, so they survive map reloads.
    for(let j=0;j<34;j++){
      const x=(r()-.5)*12,z=.169+2.4*r();
      if(Math.abs(x)<1.6)continue;
      const c=[0xa17c38,0x7b582a,0xb29146,0x897246][j%4],ang=r()*TAU;
      k.at(x,z,ang,()=>{
        k.face([0,.014,.057],[-.026,.024,-.013],[-.004,.017,-.066],[.024,.028,.01],c);
      });
    }
    if(kind==='cafe'){
      cafe(k,5.54,1.19,r,false);footprint(5.54,1.19,1.75,.87,.91);
      green(3.93,.576,1.11,false,0xc1c1ac);
      green(3.51,.864,.64,true,0xba683a);
      board(k,2.32,.825,.82,'cafe');footprint(2.32,.825,.728,.737,1.31);
      green(-2.23,.65,.91,false,0xbc7c50);
      cafe(k,-4.39,1.3,r,true);footprint(-4.39,1.3,1.763,.918,.91);
      green(-6.114,.74,1.06,true,0xc4b8a0);
    }else if(kind==='food'){
      board(k,-2.62,1.33,-.73,'noodle');footprint(-2.62,1.33,.756,.742,1.28);
      restaurant(k,-4.36,1.186);footprint(-4.36,1.186,1.64,.83,.72);
      green(-6.186,.769,.88,true);green(2.214,.713,1.11);
      twoWheeler(k,4.78,1.32,-.24,true,0xe1b239);
      footprint(4.78,1.32,1.742,.699,1.18);
    }else if(kind==='market'){
      fruitStand(k,4.36,.95,r);footprint(4.36,.95,2.09,.835,.91);
      bins(k,8.063,.699);footprint(8.063,.699,1.13,.486,1.06);
      twoWheeler(k,-4.712,1.16,.19,false,0x22a996);footprint(-4.712,1.16,1.726,.613,1);
    }else{
      for(const j of both)green(j*2.71,.8,1.04,kind!=='home',0xc6beb0);
      if(kind==='jobs'){
        board(k,4.395,1.1,.56,'jobs');footprint(4.395,1.1,1.073,.791,1.68);
        bins(k,-7.512,.65);footprint(-7.512,.65,1.17,.485,1.06);
      }
      if(kind!=='clinic'){
        const u=kind==='jobs'?7.5:-6.773;
        for(const j of both)twoWheeler(k,u+.134*j,1.115+.36*j,.212,false,j===1?0xe9ba24:0x26abbe);
        footprint(u,1.115,1.97,1.369,1.041);
      }
    }
    const o=k.output(material);o.position.set(X,0,Z);o.rotation.y=-s*Math.PI/2;
    o.name='沿街陈设 · '+kind;
    group.add(o);sections.push({o,x:X,z:Z});
  }
  shop('cafe',14,-21,1);shop('food',-14,-21,-1);
  shop('jobs',14,-40,1);shop('home',-14,-42,-1);
  shop('market',14,-62,1);shop('campus',14,-152,1);
  shop('library',14,-117,1);shop('clinic',-14,34,-1);
  const shade=blob(1,1),shadows=new T.InstancedMesh(shade.geometry,shade.material,contacts.length);
  shadows.frustumCulled=false;
  group.add(shadows);
  let lastX=Infinity,lastZ=Infinity,quality=null;
  return function updateStreet(x,z,low){
    if(quality===low&&Math.abs(lastX-x)+Math.abs(lastZ-z)<1.8)return;
    lastX=x;lastZ=z;quality=low;
    const far=(low?37:64)**2;
    for(const p of sections)p.o.visible=(p.x-x)**2+(p.z-z)**2<far;
    let n=0;
    for(const c of contacts)if((c.x-x)**2+(c.z-z)**2<far*.81)shadows.setMatrixAt(n++,c.m);
    shadows.count=n;shadows.visible=n>0;shadows.instanceMatrix.needsUpdate=true;
  };
}
