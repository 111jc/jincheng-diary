import * as T from 'three';
import {Kit,texture,rand,TAU} from './kit.js';
import {maps} from './nature.js';
const both=[-1,1],red=0x993329,verm=0xc64b2d,lacquer=0x65231e,ochre=0xcc9449,brass=0xf2c578,
 pine=0x164c49,wood=0x8c492d,bamboo=0xc38a47,slate=0x3e5158,dark=0x27333a,stone=0xb4b0a4,cream=0xffedc1,ivory=0xfff8e6,white=0xffffff;
const tiles={
 roof:[2,2,510,254],beam:[515,5,1021,249],wood:[1028,4,1532,251],ceiling:[1538,2,2046,254],
 lantern:[4,260,508,508],stone:[515,259,1021,511],screen:[1028,261,1532,506],fabric:[1540,258,2043,507],
 park:[4,515,764,740],bridge:[4,752,764,970],tea:[775,515,1400,718],pond:[775,725,1400,925],
 pillar:[1416,524,1529,1002],porcelain:[1545,530,2038,718],reed:[1550,744,1940,965],
 jet:[123,998,123,998],solid:[348,998,348,998],glint:[560,998,560,998],amber:[943,988,943,988],
};
const uvMap=Object.fromEntries(Object.entries(tiles).map(([key,[x,y,X,Y]])=>[key,[x/2048,1-Y/1024,X/2048,1-y/1024]]));
function finish(){
 const r=rand(4482),gold='#ecba68';
 const tex=texture(2048,1024,g=>{
    const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const stroke=(c,width,...p)=>{
      g.lineWidth=width;g.strokeStyle=c;g.beginPath();
      for(let j=0;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
      g.stroke();
    };
    const circle=(x,y,rad,stroke,w)=>{g.lineWidth=w;g.strokeStyle=stroke;g.beginPath();g.arc(x,y,rad,0,TAU);g.stroke()};
    const fret=(x,y,w,h)=>{
      g.strokeStyle=gold;g.lineWidth=5;g.strokeRect(x,y,w,h);g.lineWidth=2;g.strokeRect(x+8,y+8,w-16,h-16);
      for(let s of both)for(let l of both){
        const a=s===1?x:x+w,b=l===1?y:y+h;
        stroke(gold,4,a+8*s,b+35*l,a+35*s,b+35*l,a+35*s,b+8*l);
        stroke(gold,4,a+14*s,b+20*l,a+20*s,b+20*l,a+20*s,b+14*l);
      }
    };
    fill('#fff',0,0,2048,1024);
    for(let i=0;i<16;i++){
      const x=i*32,grad=g.createLinearGradient(x,0,x+32,0);
      ['#223138','#536f72','#354c51','#25373e','#1c2b32','#4f6b71','#607c81','#27383e'].forEach((c,j)=>grad.addColorStop(j/7,c));
      fill(grad,x,0,32,256);
      for(let j=0;j<8;j++){
        const y=j*32;
        fill(r()>.5?'#00000013':'#fff4d60d',x,y,32,31);
        fill('#99acaa',x,y,32,1);fill('#213234',x,y+2,32,3);
      }
    }
    fill('#144747',512,0,512,256);fret(514,3,507,249);
    for(let i=0;i<4;i++){
      const x=576+i*128;
      stroke('#f3c381',5,x-61,128,x,44,x+61,128,x,212,x-61,128);
      circle(x,128,34,'#a74426',15);circle(x,128,24,gold,4);
      for(let j=0;j<8;j++)circle(x+Math.cos(TAU*j/8)*14,128+Math.sin(TAU*j/8)*14,7,'#efdb97',3);
    }
    fill('#fde8ce',1024,0,512,256);
    for(let i=0;i<700;i++){
      const y=r()*249;stroke('#67341b13',r()*2.4,1024,y,1197,y+5*r(),1377,y+3,1535,y+r()*5);
    }
    fill('#863927',1536,0,512,256);
    for(let i=0;i<16;i++){
      const x=1536+i*32;fill('#3d2118',x,0,6,256);fill('#cf8958',x+6,0,2,256);
    }
    for(let i=0;i<4;i++){
      const y=256+64*i,grad=g.createLinearGradient(0,y,0,y+64);
      grad.addColorStop(0,'#ba2b15');grad.addColorStop(.17,'#ff6742');grad.addColorStop(.57,'#fe4420');grad.addColorStop(1,'#c2210d');
      fill(grad,0,y,512,64);
    }
    for(let i=0;i<20;i++)fill('#ffcd774c',i*25.6,256,3,256);
    for(let j of [267,491])fill('#ffcc6b',0,j,512,9);
    fill('#e6e4de',512,256,512,256);
    for(let i=0;i<3800;i++)fill(r()>.5?'#4d47321d':'#fff7d66e',512+r()*510,257+r()*250,r()*6,2+r()*3);
    fill('#ffda96',1024,256,512,256);
    for(let i=0;i<8;i++){
      const x=1024+i*64;fill('#692f1f',x,256,8,256);
      for(let j=0;j<4;j++){
        const y=256+j*64;stroke('#6a2818',5,x+4,y+32,x+36,y+2,x+66,y+32,x+36,y+62,x+4,y+32);
      }
    }
    fill('#fcede0',1536,256,512,256);
    for(let i=0;i<5000;i++)fill('#6a4d2b21',1536+r()*510,256+r()*251,r()*5,1);
    fill('#724a2e',1536,475,512,2);fill('#eed092',1536,481,512,7);
    for(const [key,text] of [['park','人民公园'],['bridge','锦江廊桥'],['tea','锦城茶社'],['pond','听雨亭']]){
      const [x,y,X,Y]=tiles[key],w=X-x,h=Y-y;
      fill(key==='park'?'#103f3b':'#192f3d',x-2,y-2,w+4,h+4);fret(x+8,y+8,w-16,h-16);
      g.font='bold '+h*.73+'px "STKaiti","KaiTi","Kaiti SC","Microsoft YaHei",serif';
      g.textAlign='center';g.textBaseline='middle';g.shadowColor='#130e0b';g.shadowOffsetX=3;g.shadowOffsetY=6;g.shadowBlur=5;
      g.fillStyle='#ffe6a4';[...text].forEach((s,i)=>g.fillText(s,x+w*.09+(w*.8)*(i+.5)/text.length,y+h*.536,w*.76/text.length));
      g.shadowColor='transparent';fill('#c33920',X-70,Y-91,30,42);
      g.fillStyle='#fff2b7';g.font='bold 23px "KaiTi",serif';g.fillText('锦',X-55,Y-70,28);
    }
    fill('#812419',1411,517,123,493);fret(1422,532,101,462);
    for(let i=0;i<5;i++){const y=596+i*83;stroke(gold,3,1443,y,1472,y-34,1501,y,1472,y+34,1443,y);circle(1472,y,14,gold,4)}
    fill('#fcfdff',1540,524,504,207);
    for(let j of [547,697])fill('#33548a',1540,j,504,7);
    for(let j=0;j<8;j++){const x=1570+j*63;circle(x,626,24,'#7386af',7);circle(x,626,11,'#5179a5',4)}
    const leaf=g.createLinearGradient(1540,0,1940,0);
    ['#98bf79','#e8ffb3','#8fbd6c','#bfdc72'].forEach((v,j)=>leaf.addColorStop(j/3,v));
    fill(leaf,1540,738,406,236);
    const im=g.getImageData(0,0,2048,1024),data=im.data;
    for(let i=0;i<2048*974*4;i+=4){const noise=(r()-.5)*13;data[i]+=noise;data[i+1]+=noise;data[i+2]+=noise}
    g.putImageData(im,0,0);
 });
 const glow=texture(1024,512,g=>{
   g.fillStyle='black';g.fillRect(0,0,1024,512);g.scale(.5,.5);
   for(const [key,k] of [['lantern',1],['screen',.68],['beam',.23],['park',.47],['bridge',.62],['tea',.51],['pond',.5],['pillar',.23]]){
     const [x,y,X,Y]=tiles[key];g.globalAlpha=k;g.drawImage(tex.image,x,y,X-x,Y-y,x,y,X-x,Y-y);
   }
   g.globalAlpha=1;g.fillStyle='#ffb24a';g.fillRect(36,976,168,47);g.fillStyle='#ffe6ab';g.fillRect(462,976,210,47);
   g.fillStyle='#793e18';g.fillRect(845,942,214,81);
 });
 return new T.MeshLambertMaterial({vertexColors:true,map:tex,emissiveMap:glow,emissive:white,emissiveIntensity:0,side:T.DoubleSide});
}
const N=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Color();
class Works extends Kit {
  tex=[];key='solid';lights=[];
  paint(key,fn){const old=this.key;this.key=key;fn();this.key=old;return this}
  add(g,...arg){
    super.add(g,...arg);
    const [x,y,X,Y]=uvMap[this.key],a=g.attributes.uv;
    for(let i=0;i<a.count;i++)this.tex.push(x+a.getX(i)*(X-x),y+a.getY(i)*(Y-y));
    return this;
  }
  face(a,b,c,d,col=white,key='solid',u=0,v=0,U=1,V=1){
    const [x,y,X,Y]=uvMap[key],n=this.pos.length/3;
    A.fromArray(a);B.fromArray(b).sub(A);N.fromArray(d).sub(A).cross(B).normalize().negate();
    C.set(col);
    for(const p of [a,b,c,d]) {this.pos.push(...p);this.norm.push(N.x,N.y,N.z);this.col.push(C.r,C.g,C.b)}
    const l=x+(X-x)*u,h=x+(X-x)*U,o=y+(Y-y)*v,t=y+(Y-y)*V;
    this.tex.push(l,o,h,o,h,t,l,t);this.ix.push(n,n+1,n+2,n,n+2,n+3);
  }
  panel(x,y,z,w,h,key,col=white){
    this.face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],col,key);
  }
  at(x,y,z,turn,fn){
    const base=this.pos.length,l=this.lights.length;fn();
    const c=Math.cos(turn),s=Math.sin(turn);
    for(const p of [this.pos,this.norm]){
      const full=p===this.pos;
      for(let j=base;j<p.length;j+=3){
        const a=p[j],b=p[j+2];p[j]=c*a+s*b+(full?x:0);p[j+2]=c*b-s*a+(full?z:0);if(full)p[j+1]+=y;
      }
    }
    for(let i=l;i<this.lights.length;i++){
      const q=this.lights[i],a=q[0],b=q[2];q[0]=x+c*a+s*b;q[1]+=y;q[2]=z+c*b-s*a;
    }
  }
  end(mat,shadow=true){
    const obj=this.mesh(shadow,true,mat);obj.geometry.setAttribute('uv',new T.Float32BufferAttribute(this.tex,2));return obj;
  }
}
const bowl=new T.CylinderGeometry(1,.63,1,12),rock=new T.DodecahedronGeometry(1,0),lamp=new T.SphereGeometry(1,12,8);
// Sample the hipped roof at four slopes with a curved, raised corner profile.
function roof(k,y,w,d,h,curl,sections=14){
  const ridge=Math.max(.02,w-d*.89);
  for(let side=0;side<4;side++){
    const edge=(u,t)=>{
      const q=y+h*(.28*t+.72*t*t)+curl*Math.pow(Math.abs(u),4)*Math.pow(1-t,1.7);
      const a=w-(w-ridge)*t,b=d*(1-t);
      if(!side)return [u*a,q,b];
      if(side===1)return [a,q,-u*b];
      if(side===2)return [-u*a,q,-b];
      return [-a,q,u*b];
    };
    const n=side%2?Math.max(8,Math.round(sections*d/w)):sections;
    for(let j=0;j<n;j++){
      const u=-1+2*j/n,U=-1+2*(j+1)/n;
      for(let l=0;l<5;l++){
        const t=l/5,T=(l+1)/5;
        const a=edge(u,t),b=edge(U,t),c=edge(U,T),d=edge(u,T);
        k.face(a,b,c,d,j%2?white:0xe8eeef,'roof',0,t,.125,T);
        for(const p of [a,b,c,d])p[1]-=.132;
        k.face(a,b,c,d,0xe1b790,'ceiling',0,t,.125,T);
      }
      const a=edge(u,0),b=edge(U,0),shift=(p,dy)=>[p[0],p[1]-dy,p[2]];
      k.face(shift(a,.149),shift(b,.149),a,b,dark);
      k.face(shift(a,.198),shift(b,.198),shift(b,.151),shift(a,.151),ochre,'jet');
      const cap=edge((u+U)/2,0);k.box(0x5b685f,cap[0],cap[1]-.055,cap[2],.099,.112,.098);
    }
    for(let i=0;i<5;i++){
      const [a,b,c]=edge(-1,i/5),[x,Y,z]=edge(-1,(i+1)/5);
      k.line(0x495755,a,b+.038,c,x,Y+.038,z,.085);
    }
    const [px,py,pz]=edge(-1,0),s=Math.sign(px),l=Math.sign(pz);
    k.line(0x334749,px,py-.027,pz,px+s*.159,py+.233,pz+l*.159,.101,true);
    k.oval(ochre,px+s*.143,py+.21,pz+l*.145,.045,.058,.045);
  }
  k.box(0x33444b,0,y+h+.056,0,ridge*2+.24,.147,.174);
  if(ridge>.42)for(const s of both)k.line(slate,s*ridge,y+h,0,s*(ridge+.276),y+h+.31,0,.095,true);
}
function lantern(k,x,y,z,scale=1){
  const r=.221*scale;
  k.paint('lantern',()=>k.add(lamp,white,x,y,z,r,r*1.24,r));
  k.pole(lacquer,x,y+r*1.62,z,.019,.85*r,.019);
  for(const s of both)k.pole(ochre,x,y+s*r*1.21,z,r*.511,r*.2,r*.511);
  k.pole(brass,x,y-r*1.57,z,.018,.64*r,.018);
  k.add(bowl,verm,x,y-r*1.994,z,.046*scale,r*.69,.046*scale);
  k.lights.push([x,y,z,1.94*scale]);
}
function column(k,x,z,h,r){
  k.paint('stone',()=>{
    k.box(stone,x,.132,z,r*2.73,.264,r*2.73);
    k.pole(0xc0bcb3,x,.347,z,r*1.29,.224,r*1.29);
    k.pole(0xc3bfb4,x,.47,z,r*1.43,.072,r*1.43);
  });
  k.paint('wood',()=>k.pole(verm,x,h/2+.205,z,r,h-.41,r));
  for(const y of [.54,.64,h-.59,h-.28])k.pole(ochre,x,y,z,r*1.055,.035,r*1.055);
  for(let j=0;j<3;j++){
    const size=r*(2.47+j*.76);k.box([red,ochre,pine][j],x,h-.21+j*.134,z,size,.127,size);
  }
}
function plaque(k,key,y,z,w,h){
  k.paint('wood',()=>k.box(lacquer,0,y,z,w+.152,h+.153,.121));
  k.box(ochre,0,y,z+.064,w+.066,h+.063,.038);k.panel(0,y,z+.089,w,h,key);
}
function gate(k){
  k.at(15,0,36,-Math.PI/2,()=>{
    for(const s of both){
      column(k,s*3,0,3.81,.232);k.panel(s*3,1.969,.24,.268,2.18,'pillar');
      k.box(red,s*3,3.834,0,1.331,.16,.61);
      k.box(ochre,s*3,3.938,0,1.565,.084,.655);k.box(pine,s*3,4.043,0,1.018,.116,1.721);
      k.box(lacquer,s*3.51,3.96,0,.219,.185,1.253);k.box(ochre,s*3.51,3.98,0,.221,.039,1.314);
    }
    k.paint('beam',()=>k.box(white,0,3.83,0,7.39,.383,.487));
    k.box(verm,0,4.086,0,8.018,.169,.701);
    for(const angle of [0,Math.PI])k.at(0,0,0,angle,()=>{
      plaque(k,'park',3.452,.369,3.28,.927);
      for(const s of both){
        k.box(red,s*2.14,3.689,.2,1.208,.14,.352);
        k.panel(s*2.344,3.841,.257,1.045,.275,'beam');
        if(!angle)lantern(k,s*2.36,3.075,.473,1.396);
      }
    });
    roof(k,4.292,4.24,1.341,.913,.416,28);
  });
}
function pavilion(k,x,z,s,bridge=false,name='tea'){
  const ax=bridge?1.295:s*.34,az=s*.34;
  k.at(x,0,z,0,()=>{
    for(const u of both)for(const v of both){
      const X=u*ax,Z=v*az;
      column(k,X,Z,3.296,bridge?.151:.171);
      for(const a of [0,Math.PI/2]){
        const la=bridge?.852:1.064;k.box(lacquer,X,3.336,Z,la,.128,.268,a);k.box(pine,X,3.46,Z,la*1.31,.116,.331,a);
      }
      lantern(k,X+u*.226,2.697,Z+v*.474,bridge?1.154:1.063);
      k.pole(lacquer,X+u*.226,3.377,Z+v*.474,.022,.626,.022);
    }
    for(let j=0;j<4;j++)k.at(0,0,0,j*Math.PI/2,()=>{
      const offset=j%2?ax:az,span=j%2?az:ax;
      k.paint('beam',()=>k.box(white,0,3.127,offset,span*2+.415,.319,.244));
      k.paint('jet',()=>k.box(ochre,0,2.953,offset,span*2+.292,.04,.29));
      k.box(lacquer,0,3.362,offset,span*2+.81,.182,.321);
      for(const side of both){
        k.line(wood,side*span,2.473,offset,side*(span-.641),2.971,offset,.068);
        k.line(ochre,side*(span-.296),2.74,offset,side*(span-.321),3.017,offset,.051);
      }
      if(bridge?j%2===0:j===3)plaque(k,bridge?'bridge':name,3.052,offset+.218,Math.min(span*1.57,2.89),.581);
      const base=s*.207;
      k.panel(0,4.405,base,2*base,.53,'screen');
      for(const side of both)k.box(red,base*side,4.405,base,.189,.762,.189);
    });
    roof(k,3.645,s*.592,s*.592,.903,.47,16);roof(k,4.773,s*.419,s*.419,1.045,.38,12);
    k.pole(ochre,0,5.994,0,.15,.212,.15);k.cone(brass,0,6.198,0,.151,.522,.151);
    k.oval(ochre,0,6.436,0,.119,.139,.119);
  });
}
function teaTable(k,x,z,shade){
  k.at(x,0,z,0,()=>{
    k.pole(wood,0,.39,0,.102,.71,.102);k.pole(wood,0,.095,0,.323,.089,.323);
    k.paint('wood',()=>k.pole(bamboo,0,.739,0,.716,.083,.716));
    for(const s of both){
      k.at(s*1.05,0,0,-s*1.49,()=>{
        for(const j of both){
          k.line(bamboo,j*.208,.023,.2,j*.196,.7,.175,.035);
          k.line(bamboo,j*.208,.02,-.18,j*.196,1.016,-.305,.035);
          k.line(bamboo,j*.208,.668,.212,j*.196,.69,-.305,.035);
          k.line(bamboo,j*.208,.22,.2,j*.193,.22,-.203,.016);
        }
        k.paint('wood',()=>k.box(ochre,0,.467,0,.436,.077,.436));
        for(let i=0;i<4;i++)k.box(bamboo,0,.586+i*.117,-.251-i*.015,.414,.073,.037);
      });
      k.paint('porcelain',()=>{
        k.pole(white,s*.409,.798,.046,.128,.026,.128);
        k.add(bowl,white,s*.409,.865,.046,.088,.094,.088);
        k.oval(white,s*.409,.923,.046,.085,.022,.085);
      });
      k.pole(0x526a85,s*.409,.95,.046,.023,.021,.023);
    }
    k.box(lacquer,0,.801,-.304,.309,.04,.246);k.oval(wood,0,.919,-.304,.132,.11,.119);
    k.pole(wood,0,1.027,-.304,.067,.051,.067);k.line(wood,.06,.877,-.304,.185,.98,-.304,.03);
    if(!shade)return;
    k.pole(bamboo,0,1.45,0,.04,2.89,.04);
    const p=(j,R,H)=>[Math.sin(j*TAU/16)*R,H,Math.cos(j*TAU/16)*R];
    for(let i=0;i<16;i++){
      const col=i%2?0xeeb665:0xf2d6a3;
      k.face(p(i,1.637,2.229),p(i+1,1.637,2.229),p(i+1,.03,2.88),p(i,.03,2.88),col,'fabric');
      k.face(p(i,1.637,2.114),p(i+1,1.637,2.114),p(i+1,1.637,2.229),p(i,1.637,2.229),pine);
      k.line(bamboo,0,2.845,0,...p(i,1.641,2.202),.014);
    }
  });
}
function reeds(k,x,y,z,s,r,n=14){
  const palette=[0x8d993e,0x668143,0xa2bb45,0xb8cc66];
  for(let i=0;i<n;i++){
    const a=i*2.3967,h=(.37+.71*r())*s,c=Math.cos(a),b=Math.sin(a),w=.042*s;
    const p=(u,t,H)=>[x+c*t*h+b*u*w,y+H*h,z+b*t*h-c*u*w];
    const col=palette[i%4],e=.24+.43*r();
    k.face(p(-1,.076,0),p(1,.076,0),p(.77,.16,.61),p(-.77,.16,.61),col,'reed');
    k.face(p(-.77,.16,.61),p(.77,.16,.61),p(.01,e,1),p(-.01,e,1),col,'reed');
  }
}
function lotus(k,x,y,z,scale,r){
  for(let i=0;i<7;i++){
    const a=i*2.399,g=i?.38+r()*.41:0;
    const X=x+Math.cos(a)*g*scale,Z=z+Math.sin(a)*g*scale;
    const R=(.15+.17*r())*scale,H=y+r()*.047;
    const p=(t,d,h)=>[X+R*d*Math.sin(t+a),H+scale*h,Z+R*d*Math.cos(t+a)];
    for(let j=0;j<10;j++){
      const t=j*.593;
      k.face(p(t,.01,.014),p(t,1,.033),p(t+.593,1,.024),p(t+.593,.01,.014),j%2?0x4b864e:0x72a04f);
    }
    if(i>1)continue;
    for(let j=0;j<11;j++){
      const a=j*2.399,b=j>6;
      k.face(p(a,.06,.032),p(a-.51,.37,.109),p(a,b?.38:.597,b?.251:.195),p(a+.51,.37,.109),j%2?0xffb4bf:0xf888aa);
    }
    k.add(rock,brass,X,H+.125,Z,.054,.061,.054);
  }
}
function shore(k,r,group){
  const ground=new Works(),groundUV=[];
  const q=(j,outer)=>{
    const a=j*TAU/72,c=Math.cos(a),s=Math.sin(a);
    const R=outer?1/Math.max(Math.abs(c),Math.abs(s)):.952+.037*Math.sin(a*13);
    return [51+9.04*c*R,outer?.102:.119,39+6.54*s*R];
  };
  for(let j=0;j<72;j++){
    const a=q(j,false),b=q(j+1,false);
    const A=q(j,true),B=q(j+1,true);
    const fall=([x,y,z])=>[51+(x-51)*1.013,.018,39+(z-39)*1.015];
    for(const quad of [[a,b,B,A],[A,B,fall(B),fall(A)]]){
      ground.face(...quad);
      for(const [x,y,z] of quad)groundUV.push((x-16)/5.7,(73-z)/5.7);
    }
    const [x,,z]=a;
    k.add(rock,j%3?0x858675:0xa1a58d,x,.13,z,.44+.42*r(),.12+.34*r(),.53+.28*r(),r()*4);
    if(j%3)reeds(k,x,.168,z,.65+r()*.74,r);
    if(j%5===0){const j=.64+r()*.21;lotus(k,51+(x-51)*j,.117,39+(z-39)*j,.76+r()*.48,r)}
    if(j%18>=6&&j%18<=12){
      const edge=q(j,true);
      for(let l=0;l<2;l++){const b=r();reeds(k,x*(1-b)+edge[0]*b,.104,z*(1-b)+edge[2]*b,.41+r()*.31,r,9)}
    }
  }
  ground.tex=groundUV;group.add(ground.end(new T.MeshLambertMaterial({map:maps.grass,color:0x99bd77,side:T.DoubleSide}),false));
}
function paving(){
  const r=rand(95563),map=texture(512,512,g=>{
    g.fillStyle='#817a6f';g.fillRect(0,0,512,512);
    for(let i=0;i<8;i++)for(let j=-1;j<4;j++){
      const x=j*128+i%2*64,y=i*64;
      g.fillStyle=['#ccbfa7','#c2b499','#cfc6af','#c3b8a7'][Math.floor(r()*4)];
      g.fillRect(x+1,y+1,126,62);g.fillStyle='#fff7ce88';g.fillRect(x+2,y+1,124,2);
    }
    const im=g.getImageData(0,0,512,512);
    for(let i=0;i<im.data.length;i+=4){const d=(r()-.5)*29;for(let j=0;j<3;j++)im.data[i+j]+=d}
    g.putImageData(im,0,0);
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  const a=new Works(),tex=[];
  let h=.071;
  for(const [x,z,w,d] of [[28,36,29,4],[34,46,4,59],[52,54,40,4],[62,34,3,39]]){
    const X=x-w/2,Z=z-d/2;
    a.face([X,h,Z+d],[X+w,h,Z+d],[X+w,h,Z],[X,h,Z]);h+=.003;
    tex.push(X/3.36,-(Z+d)/3.36,(X+w)/3.36,-(Z+d)/3.36,(X+w)/3.36,-Z/3.36,X/3.36,-Z/3.36);
  }
  for(const [x,z,r] of [[23,47,3.63],[47,65,3.95],[18,41,1.77],[18,52,1.77],[27,41,1.77],[27,52,1.77]]){
    const p=(i,k)=>[x+Math.sin(i*TAU/12)*k,.062,z+Math.cos(i*TAU/12)*k];
    for(let i=0;i<12;i++) {
      const points=[p(i,r),p(i+1,r),p(i+1,.001),p(i,.001)];
      a.face(...points);
      for(const [X,Y,Z] of points)tex.push(X/3.36,-Z/3.36);
    }
  }
  a.tex=tex;
  return a.end(new T.MeshLambertMaterial({map}),false);
}
function bridgeRails(k){
  for(const s of both){
    const x=8.95*s;
    for(let j=0;j<15;j++){
      const z=111+j*3;
      k.paint('stone',()=>k.box(stone,x,1.13,z,.316,.117,.314));
      if(j%3===1||j===0||j===14){
        k.paint('jet',()=>k.box(cream,x,1.354,z,.213,.369,.213));
        k.box(dark,x,1.536,z,.287,.065,.287);
        k.cone(slate,x,1.621,z,.208,.16,.208);
        for(let v of both)for(let t of both)k.box(wood,x+.104*v,1.351,z+.106*t,.021,.364,.021);
        k.lights.push([x,1.356,z,1.457]);
      }else k.oval(stone,x,1.198,z,.097,.143,.097);
      if(j===14)continue;
      k.paint('amber',()=>k.box(stone,x,.962,z+1.5,.188,.016,2.8));
      for(let i=0;i<4;i++){
        const t=z+.52+i*.655;
        for(let l of both)k.box(stone,x,.551,t,.083,.727,.076,0,0,l*.776);
      }
    }
  }
}
function junk(k){
  for(const s of both){
    const p=(i,h,m=1)=>[i*4.38,h+.414*Math.pow(Math.abs(i),4),s*m*(1.26-1.036*i**4)];
    for(let j=-8;j<8;j++){
      const i=j/8,b=i+.125;
      k.face(p(i,-.471,.72),p(b,-.471,.72),p(b,.45),p(i,.45),wood,'wood');
      k.face(p(i,.414),p(b,.414),p(b,.507),p(i,.507),ochre,'jet');
      k.face(p(i,.44),p(b,.44),p(b,.44,0),p(i,.44,0),bamboo,'wood');
    }
    for(let j=-2;j<=2;j++)k.pole(red,j*1.3,1.328,s*.911,.067,1.891,.067);
    for(const j of both){
      k.panel(j*1.908,1.29,.905*s,1.18,1.413,'screen');
      lantern(k,j*2.73,1.88,s*1.011,.722);
    }
    k.box(lacquer,0,.66,s*1.127,6.02,.361,.14);k.box(ochre,0,2.181,s,5.64,.226,.173);
    k.box(wood,s*4.373,.444,0,.037,.959,.405);
    for(const i of both){
      k.line(brass,s*3.017,.908,1.04*i,s*4.33,1.15,.221*i,.04);
      for(let j=0;j<3;j++)k.pole(lacquer,s*(3.071+j*.414),.704+j*.087,i*(1.01-j*.259),.037,.446,.037);
    }
  }
  roof(k,2.419,3.124,1.347,.587,.264,12);
}
function lighting(){
  const halo=texture(128,128,g=>{
    const grad=g.createRadialGradient(64,64,0,64,64,64);
    for(const [t,v] of [[0,'#ffefb9ff'],[.158,'#ffae5ace'],[.373,'#ff883f80'],[.62,'#db6a3429'],[1,'#c0633200']])grad.addColorStop(t,v);
    g.fillStyle=grad;g.fillRect(0,0,128,128);
  });
  const diffuse={map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0};
  const pools=new T.MeshBasicMaterial(diffuse);
  const glows=new T.PointsMaterial({...diffuse,size:1.64});
  return {
    lamps(group,points){
      if(!points.length)return;
      const geom=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>p.slice(0,3)),3));
      const light=new T.Points(geom,glows);light.renderOrder=12;group.add(light);
    },
    ground(group,list){
      const p=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),pools,list.length);
      list.forEach(([x,y,z,w,d],i)=>p.setMatrixAt(i,new T.Matrix4().makeScale(w,1,d).setPosition(x,y,z)));
      group.add(p);
    },
    update(t,night){pools.opacity=night*.386;glows.opacity=night*(.583+.046*Math.cos(t*2))}
  };
}
function willowFoliage(){
  const r=rand(8464);
  const map=texture(256,512,g=>{
    for(let i=0;i<17;i++){
      const x=16+223*r(),end=264+r()*223;
      const shade=44+17*r(),hue=74+22*r();
      g.strokeStyle='#47602a';g.lineWidth=1.6;g.beginPath();g.moveTo(128,0);
      for(let y=7;y<end;y+=7){
        const X=128+(x-128)*Math.min(1,Math.sqrt(y/114))+3*Math.sin(y*.046+i);
        g.lineTo(X,y);
        for(const s of both){
          g.fillStyle='hsl('+hue+',45%,'+(shade-7+17*r())+'%)';
          g.save();g.translate(X,y);g.rotate(s*(.136+.72*r()));
          g.fillRect(-1,0,2,5);
          const shape=new Path2D();shape.ellipse(0,11,2+2*r(),10+r()*7,0,0,TAU);g.fill(shape);g.restore();
        }
      }
      g.stroke();
    }
  });
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.48,emissive:0x101807});
  const wind={value:0};
  mat.onBeforeCompile=s=>{
    s.uniforms.bankWind=wind;
    s.vertexShader='uniform float bankWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.x+=.128*(1.-uv.y)*sin(bankWind+position.x+position.z*.41);
    transformed.z+=.096*(1.-uv.y)*cos(bankWind*.9+position.z);
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;');
  };
  function grow(k,parent,roots){
    const strips=new Works(),tex=[];
    for(const [x,z,d] of roots){
      k.line(0x61533e,x,0,z,x+.348,2.374,z+d*.259,.237);
      for(let i=0;i<7;i++){
        const angle=i*2.399,c=Math.cos(angle),s=Math.sin(angle);
        const X=x+.348+1.659*c,Z=z+.54*d+s*1.537,H=3.4+r()*2.49;
        k.line(0x67553f,x+.272,1.673+r()*.6,z+.173*d,X,H,Z,.104,true);
        for(let j=0;j<5;j++){
          const a=j*2.38+i*.71,b=X+1.38*Math.cos(a),e=Z+1.38*Math.sin(a),y=H+.44+r()*.52;
          k.line(0x564930,X,H,Z,b,y,e,.044,true);
          for(let q=0;q<3;q++){
            const A=a+q*1.143,p=Math.sin(A),f=Math.cos(A);
            const W=.67+.38*r(),h=.61+r()*2.99;
            const corners=[[b-p*W+f*.57,y-h,e+f*W+p*.57],[b+p*W+f*.57,y-h,e-f*W+p*.57],[b+p*W,y,e-f*W],[b-p*W,y,e+f*W]];
            strips.face(...corners);tex.push(0,0,1,0,1,1,0,1);
          }
        }
      }
    }
    strips.tex=tex;const leaves=strips.end(mat,false);
    const a=leaves.geometry.attributes.normal;for(let i=0;i<a.count;i++)a.setXYZ(i,.18,.87,.24);
    parent.add(leaves);
  }
  return {grow,wind};
}
export function scenic(group,block){
  const mat=finish(),r=rand(14576),glow=lighting();
  const park=new T.Group(),bridge=new T.Group(),river=new T.Group(),garden=new T.Group();
  group.add(park,bridge);park.add(garden);bridge.add(river);
  let k=new Works();
  gate(k);
  pavilion(k,23,47,6.4);pavilion(k,47,65,7,false,'pond');
  park.add(k.end(mat),paving());glow.lamps(park,k.lights);
  glow.ground(park,[[15,.089,36,6,7],[23,.063,47,8.77,9.8],[47,.064,65,9.8,9.8]]);
  k=new Works();
  const willow=willowFoliage();
  willow.grow(k,garden,[[44,33.41,1],[57.65,44.69,-1]]);
  for(let x of [18,27])for(let z of [41,52]){
    teaTable(k,x,z,(x===18)===(z===41));block(x,z,1.35,1.35,.75);
  }
  shore(k,r,garden);
  for(const s of both)for(let i=0;i<24;i++) {
    const x=15.6+i*.647,z=36+s*(2.3+r()*.54);
    reeds(k,x,.023,z,.5+r()*.393,r,11);
    for(let j=0;j<4;j++){
      const X=x+r()*.392,Z=z+r()*.41,H=.26+r()*.283;
      k.face([X-.012,.03,Z],[X+.012,.03,Z],[X+.01,H,Z],[X-.01,H,Z],0x3e6c2b);
      k.face([X,.03,Z-.012],[X,.03,Z+.012],[X,H,Z+.01],[X,H,Z-.01],0x4f7d34);
      k.add(rock,[0xf0aa2c,0xf07754,0xffdf68,0xffeda9][j],X,H,Z,.097,.087,.089);
    }
  }
  garden.add(k.end(mat));
  k=new Works();
  for(const x of [-7.5,7.5])for(const z of [123,141])pavilion(k,x,z,4.8,true);
  bridgeRails(k);bridge.add(k.end(mat));glow.lamps(bridge,k.lights);
  const pools=[];
  for(const s of both)for(const z of [123,141]){
    pools.push([s*7.5,.031,z,4.25,8.138],[s*5.73,-.097,z,6.4,8.088]);
  }
  glow.ground(bridge,pools);
  k=new Works();
  for(const s of both)for(const l of both){
    for(let j=0;j<47;j++){
      const x=s*(10+j*1.368+r()*.7),z=132+l*(20.53-r()*1.167);
      k.add(rock,j%3?0x6b7863:0x8c8c7a,x,-.557,z,.66+r()*.452,.242+.396*r(),.539+r()*.513);
      if(j%3)reeds(k,x,-.519,z,.756+r(),r);
      if(j%9===0)lotus(k,x,-.583,z-l*2,1.2,r);
    }
    k.paint('amber',()=>k.box(brass,s*44,-.176,132+20.775*l,69.33,.079,.088));
  }
  willow.grow(k,river,[[23.4,152.55,-1],[-19.2,152.55,-1],[31.31,111.46,1],[-36.94,111.56,1]]);
  river.add(k.end(mat,false));
  k=new Works();junk(k);
  const hull=k.end(mat,false),boats=[];
  for(const s of both){
    const boat=new T.Group();boat.add(hull.clone());glow.lamps(boat,k.lights);
    boats.push({s,boat});river.add(boat);
  }
  return function update(x,z,low,t=0,night=0){
    const dp=Math.hypot(x-38,z-43),db=Math.hypot(x,z-132);
    park.visible=dp<(low?69:95);garden.visible=dp<(low?47:69);
    bridge.visible=db<(low?78:123);river.visible=db<(low?60:98);
    if(!bridge.visible&&!park.visible)return;
    mat.emissiveIntensity=night*1.76;willow.wind.value=t*.87;
    glow.update(t,night);
    if(bridge.visible&&river.visible)for(const {boat,s} of boats){
      const phase=t*.049+s*.24;
      boat.position.set(s*(17.32+15*(1-Math.cos(phase))),-.632+.036*Math.sin(t*1.26+s),132+s*8.3);
      boat.rotation.set(.014*Math.sin(t*.8),s===1?.093:3.22,.013*Math.cos(t));
    }
  };
}
