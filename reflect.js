import * as T from 'three';
import {maps} from './nature.js';

// A single half-resolution planar reflection pass for the street and the river.
// The oblique near plane keeps the underside of the street out of the reflection.
export function mirrors(city,renderer){
 const rt=new T.WebGLRenderTarget(792,440,{depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const eye=new T.PerspectiveCamera(),plane=new T.Plane(),v=new T.Vector3(),cl=new T.Vector4(),q=new T.Vector4();
 const mtx=new T.Matrix4(),layers=[];
 const uniforms={mirrorVP:{value:mtx},reflectionTex:{value:rt.texture},shine:{value:0},reflectWater:{value:0},rainTime:{value:0},wet:{value:0},blockTex:{value:maps.paving},slabTex:{value:maps.concrete}};
 const floorTypes=new Set();
 city.group.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material,t=m.map;
   if(m.isShaderMaterial&&m.uniforms.riverSurface){
      Object.assign(m.uniforms,uniforms);layers.push(o);return
   }
   if(!t||!(t.image===maps.asphalt.image||t.image===maps.pavement.image))return;
   layers.push(o);if(floorTypes.has(m))return;floorTypes.add(m);
   const street=t.image===maps.asphalt.image;
   m.customProgramCacheKey=()=>street?'JinchengAsphalt':'JinchengTiles';
   m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader='varying vec3 worldP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldP=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader=`
        varying vec3 worldP;
        uniform mat4 mirrorVP;
        uniform sampler2D reflectionTex,blockTex,slabTex;
        uniform float shine,wet,rainTime;
        float hash21(vec2 x) {return fract(sin(dot(mod(x,1024.),vec2(13.239,78.233)))*43758.53);}
        float ripple(vec2 tile, float t){
           vec2 cell=floor(tile);
           float r=hash21(cell);
           vec2 p=fract(tile)-.16-.68*vec2(fract(r*43.),fract(r*27.));
           float age=fract(r+t*1.78);
           return max(0.,1.-abs(length(p)-age*.29)*38.)*(1.-age)*step(.55,r);
        }
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 blockOffset=abs(mod(worldP.xz+44.,88.)-44.);
        float roadD=min(blockOffset.x,blockOffset.y);
        float along=blockOffset.x<blockOffset.y?worldP.z:worldP.x;
        float farEdge=max(blockOffset.x,blockOffset.y);
        vec3 lowFreq=texture2D(slabTex,worldP.xz*.051).rgb;
        float stain=clamp(dot(lowFreq,vec3(1.1,1.6,2.3)),.0,1.);
        `+(street?`
        float tire=pow(abs(sin((roadD-.24)*1.94)),3.);
        float streetEdge=1.-smoothstep(5.31,6.02,roadD);
        float faded=smoothstep(6.,10.,farEdge);
        diffuseColor.rgb*=vec3(1.28,1.30,1.27)*mix(.88,1.23,stain);
        diffuseColor.rgb*=mix(.66,1.,streetEdge)*(1.-.157*tire*faded);
        diffuseColor.rgb+=.013*(1.-tire)*faded;
        `:`
        vec2 tileUV=worldP.xz/5.7;
        vec3 grid=texture2D(blockTex,tileUV).rgb;
        vec3 front=texture2D(slabTex,worldP.xz*.276).rgb;
        float tint=clamp(dot(grid,vec3(.89,1.28,.96)),.031,.56);
        float trim=(1.-smoothstep(.08,.12,abs(roadD-8.09)))+(1.-smoothstep(.08,.14,abs(roadD-8.97)));
        float start=step(6.1,roadD)*step(14.3,roadD)+1.-step(6.1,roadD);
        vec3 pavementColor=vec3(.95,.982,1.01)*tint;
        float curbLine=mod(roadD, .7);
        float course=mod(along,.8);
        vec3 stone=vec3(1.41,1.57,1.82)*front;
        stone*=.82+.18*smoothstep(.0,.012,min(curbLine,course));
        float edge=smoothstep(6.6,6.79,roadD);
        vec3 surface=mix(stone,pavementColor,edge);
        surface*=1.-.36*min(1.,trim);
        surface*=mix(.82,1.16,stain);
        surface*=1.-.26*smoothstep(12.6,14.25,roadD)*step(12.,farEdge);
        float pavingMix=worldP.x< -740.&&worldP.y<.02?.52:.024;
        if(abs(worldP.z-132.)<25.)pavingMix=.55;
        diffuseColor.rgb=mix(surface,diffuseColor.rgb,pavingMix);
        `)+`
      `).replace('#include <opaque_fragment>',`
        if (shine>.01) {
          vec4 reflected=mirrorVP*vec4(worldP,1.);
          vec2 screen=reflected.xy/reflected.w*.5+.5;
          float G=texture2D(map,vMapUv*1.942).g;
          float grain=(G-0.3)*.021*wet;
          vec2 off=vec2(grain*.66,grain+.0018*sin(worldP.z*97.4+worldP.x*11.3));
          vec3 ray=normalize(cameraPosition-worldP);
          float fr=pow(1.-clamp(ray.y,0.,1.),2.);
          float edge=smoothstep(0.,.045,min(min(screen.x,screen.y),min(1.-screen.x,1.-screen.y)));
          float pool=(.5+.5*sin(worldP.z*2.1+sin(worldP.x*1.74)*1.7+worldP.x*.91));
          vec3 refl=texture2D(reflectionTex,screen+off).rgb;
          float rings=wet*ripple(worldP.xz*1.15,rainTime);
          float fade=clamp((.125+.46*fr+.125*pool)*shine*edge,0.,.73);
          outgoingLight=mix(outgoingLight*(1.-.35*wet),refl*vec3(.85,.94,1.),fade)+rings*.15;
        }
        #include <opaque_fragment>
      `)
   };
 });
 let counter=0,last=new T.Vector3(),prev=new T.Quaternion();
 return function renderReflection(scene,cam,g,t){
   const rain=g.weather()===2,nearRiver=Math.abs(g.player.z-132)<64,nearPond=Math.hypot(g.player.x-51,g.player.z-39)<42;
   let on=!g.room&&!g.low&&!g.panel&&(rain||nearRiver||nearPond);
   uniforms.shine.value=on&&rain?1:0;uniforms.wet.value=rain?1:0;uniforms.rainTime.value=t;
   uniforms.reflectWater.value=on?1:0;
   if(!on)return;
   if((++counter%2)===0&&last.distanceToSquared(cam.position)<.04&&prev.angleTo(cam.quaternion)<.007)return;
   last.copy(cam.position);prev.copy(cam.quaternion);
   const height=nearRiver&&!rain?-.66:nearPond?.082:-.035;
   eye.position.copy(cam.position);eye.position.y=height*2-cam.position.y;
   cam.getWorldDirection(v);v.y=-v.y;v.add(eye.position);
   eye.up.set(0,-1,0);eye.lookAt(v);eye.near=cam.near;eye.far=cam.far;
   eye.updateMatrixWorld();eye.projectionMatrix.copy(cam.projectionMatrix);
   mtx.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
   plane.setComponents(0,1,0,-height-.015).applyMatrix4(eye.matrixWorldInverse);
   cl.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
   const a=eye.projectionMatrix.elements;
   q.set((Math.sign(cl.x)+a[8])/a[0],(Math.sign(cl.y)+a[9])/a[5],-1,(1+a[10])/a[14]);
   cl.multiplyScalar(2/cl.dot(q));a[2]=cl.x;a[6]=cl.y;a[10]=cl.z+1;a[14]=cl.w;
   eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
   const save=renderer.getRenderTarget(),update=renderer.shadowMap.autoUpdate;
   renderer.shadowMap.autoUpdate=false;
   for(const o of layers)o.visible=false;
   renderer.setRenderTarget(rt);renderer.render(scene,eye);
   renderer.setRenderTarget(save);renderer.shadowMap.autoUpdate=update;
   for(const o of layers)o.visible=true
 }
}

