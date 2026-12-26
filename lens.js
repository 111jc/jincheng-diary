import * as T from 'three';

// Linear-light shading pass. Reconstruct a view position from depth, then
// sample a small disk in the local tangent hemisphere for contact shadows.
export function makeLens(renderer){
 const rt=new T.WebGLRenderTarget(1,1,{
    depthBuffer:true,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:4,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,colorSpace:T.SRGBColorSpace
 });
 const uniforms={
   sceneMap:{value:rt.texture},zMap:{value:rt.depthTexture},
   inverseProjection:{value:new T.Matrix4()},size:{value:new T.Vector2()},
   night:{value:0},inside:{value:0},grade:{value:1},radius:{value:.4}
 };
 const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 tex;
 uniform sampler2D sceneMap,zMap;
 uniform vec2 size;
 uniform mat4 inverseProjection;
 uniform float night,inside,radius,grade;
 vec3 eye(vec2 pix){
    float d=textureLod(zMap,pix,0.).x;
    vec4 view=inverseProjection*vec4(vec3(pix,d)*2.-1.,1.);
    return view.xyz/view.w;
 }
 float sampleAO(vec3 p){
    vec3 a=dFdx(p),b=dFdy(p);
    vec3 n=normalize(cross(a,b));
    if(-p.z>55.||abs(a.z)+abs(b.z)>.41)return 0.;
    vec2 stepPx=1./size;
    float scan=clamp(size.y*radius/max(1.,-p.z),4.,39.);
    const mat2 rotate=mat2(-.7373689,-.6754903,.6754903,-.7373689);
    vec2 offset=vec2(1.,.03);float strength=0.;
    for(int i=0;i<14;i++){
      float t=(float(i)+.5)/14.;
      offset=rotate*offset;
      vec2 delta=(1.5+scan*t*t)*offset*stepPx;
      vec3 v=eye(tex+delta)-p;
      float ds=dot(v,v);
      float factor=clamp((dot(v,n)-.0016)*inversesqrt(.000003+ds)-.085,0.,1.);
      strength+=factor*max(0.,1.-ds/(radius*radius));
    }
    return smoothstep(.0,1.,min(strength*.17,.98));
 }
 void main(){
    vec3 p=eye(tex);
    vec3 scene=texture2D(sceneMap,tex).rgb;
    float ao=sampleAO(p);
    vec3 col=scene*(1.-ao*vec3(.53,.48,.4));
    vec3 bloom=vec3(0.);
    vec2 off=vec2(.88,.51);
    for(int i=0;i<6;i++){
       vec3 q=texture2D(sceneMap,tex+off*(4.+float(i)*2.)/size).rgb;
       bloom+=max(q-.54,vec3(0.));
       off=mat2(-.5,-.866025,.866025,-.5)*off;
    }
    col+=bloom*(.033+night*.08);
    col*=mix(vec3(1.04,1.028,1.01),vec3(1.055,1.09,1.14),night);
    float lum=dot(col,vec3(.24,.67,.09));
    col=mix(vec3(lum),col,1.048);
    col=pow(max(col,vec3(.0)),vec3(1.035-night*.08));
    col+=vec3(.0024,.0038,.0058)*max(0.,1.-lum*6.);
    gl_FragColor=vec4(mix(scene,col,grade),1.);
    #include <colorspace_fragment>
 }`});
 const output=new T.Scene(),mesh=new T.Mesh(new T.PlaneGeometry(2,2),material),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 output.add(mesh);mesh.frustumCulled=false;
 let allocated=false;
 function draw(scene,cam,g,night){
   if(g.low||g.disableLens||renderer.capabilities.maxSamples<2){
     if(allocated){rt.setSize(1,1);allocated=false}
     renderer.render(scene,cam);return
   }
   const sz=renderer.getDrawingBufferSize(uniforms.size.value);
   if(rt.width!==sz.x||rt.height!==sz.y){rt.setSize(sz.x,sz.y);allocated=true}
   uniforms.inverseProjection.value.copy(cam.projectionMatrixInverse);
   uniforms.night.value=g.room?0:night;
   uniforms.radius.value=g.room?.31:.53;
   renderer.setRenderTarget(rt);renderer.render(scene,cam);
   renderer.setRenderTarget(null);renderer.render(output,ortho)
 }
 return draw
}

