'use strict';
// One deforming surface, two finishes, a shared camera and a shared light.
const screenVertex = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  gl_Position=vec4(2.*p-1.,0.,1.);
  uv=p;
}`;
const normalVertex = `#version 300 es
precision highp float;
layout(location=0)in vec3 vertex;
layout(location=1)in vec3 normal;
uniform vec4 scale;
uniform float depth;
out vec3 n;
out float z;
void main(){
  z=vertex.z*depth;
  gl_Position=vec4(vertex.xy*scale.xy+scale.zw,clamp(-.17*z,-.99,.99),1.);
  n=normal;
}`;
const normalPixel = `#version 300 es
precision highp float;
in vec3 n;
in float z;
out vec4 color;
void main(){
  color=vec4(.5+.5*normalize(n),.5+.11*z);
}`;
const silverPixel = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D surface;
uniform sampler2D core;
uniform float softness;
uniform float tm;
out vec4 color;
float sat(float a){return clamp(a,0.,1.);}
float stripe(float a, float w, float blur){return 1.0-smoothstep(w-blur,w+blur,abs(a));}
vec3 studio(vec3 n, float z) {
  vec3 R=reflect(vec3(0.,0.,-1.),n);
  float theta=.33*sin(.64*tm-.13)+.12*cos(1.24*tm);
  float co=cos(theta), si=sin(theta);
  float x=co*R.x-si*R.z, y=R.y, v=si*R.x+co*R.z;
  float h=y+(.085+.132*sin(tm*.714))*x+.118*v+.157*x*x+.078*sin(.934*tm)+.026*z;
  vec3 ice=vec3(.79,.86,.985),white=vec3(.994,1.,1.);
  vec3 midnight=vec3(.012,.031,.089),blue=vec3(.060,.168,.516);
  float a=smoothstep(-1.04,-.01,h);
  vec3 sky=mix(vec3(.295,.399,.653),white,1.-pow(1.-a,1.78));
  vec3 floorCol=mix(midnight,ice,smoothstep(.025,.68,h));
  vec3 c=mix(sky,floorCol,smoothstep(-.033,.062,h));
  float rail=h-.236+.072*v-.079*x;
  c=mix(c,white,.92*stripe(rail,.049,.043)*smoothstep(-.71,-.18,x+.07*v));
  c=mix(c,blue,.46*stripe(rail-.128,.027,.077));
  c=mix(c,vec3(.13,.193,.32),.98*stripe(h+.59-.179*v-.115*x,.102,.109));
  c=mix(c,white,.86*stripe(h+.451-.18*v-.12*x,.070,.056));
  c=mix(c,midnight,.94*stripe(h-.74-.182*v,.082,.088));
  c=mix(c,white,.98*stripe(h-.625-.194*v,.026,.042));
  float w=abs(x+.077*y-.023*v);
  c=mix(c,midnight,.96*smoothstep(.794,.914,w));
  c=mix(c,vec3(.43,.58,.92),.86*stripe(w-.822,.031,.056));
  c=mix(c,white,.992*stripe(w-.771,.037,.033));
  float rim=abs(v-.118*x+.08*y-.554);
  c=mix(c,vec3(.017,.046,.113),.90*stripe(rim,.087,.078)*(.55+.45*sat(1.5-y)));
  c=mix(c,white,.935*stripe(rim-.159,.031,.038));
  float glint=abs(h-.245*v-.16*x+.07);
  c=mix(c,white,.74*stripe(glint,.018,.041));
  float edge=1.-sat(n.z);
  c=mix(c,.44*ice+.56*blue,.61*edge*edge);
  c=mix(c,midnight,.91*stripe(n.z-.23,.082,.041));
  c=mix(c,white,.97*stripe(n.z-.121,.033,.054));
  c=mix(c,ice,.86*(1.-smoothstep(.01,.141,n.z)));
  return clamp((c-.45)*1.09+.46,0.,1.);
}
void main(){
  vec4 a=texture(surface,uv);
  vec4 b=softness>=0.?texture(core,uv):vec4(0.);
  if(max(a.w,b.w)<.001){color=vec4(0.);return;}
  vec4 raw=a.w>=b.w?a:b;
  vec3 n=normalize(raw.xyz*2.-1.);
  float z=(raw.w-.5)/.11;
  if(softness>0. && a.w>.001 && b.w>.001){
    float d=(a.w-b.w)/.11;
    if(abs(d)<softness){
      float t=.5+.5*d/softness;
      vec3 l=a.xyz*2.-1.,r=b.xyz*2.-1.;
      n=normalize(l*t/max(.32,l.z)+r*(1.-t)/max(.32,r.z));
      z=(mix(b.w,a.w,t)-.5)/.11+softness*t*(1.-t);
    }
  }
  color=vec4(studio(n,z),1.);
}`;
const pressPixel = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D photo;
uniform sampler2D letters;
uniform vec2 size;
uniform vec2 tiles;
uniform vec3 cobalt;
uniform float night;
uniform vec2 count;
uniform float cut;
out vec4 color;
float sat(float u){return clamp(u,0.,1.);}
void main(){
  vec3 paper=mix(vec3(1.),vec3(6.,21.,51.)/255.,night);
  vec4 material=textureLod(photo,uv,0.);
  if(uv.x>=cut){
    float edge=max(fwidth(material.g),.83*fwidth(material.a));
    vec4 finish=mix(material,textureLod(photo,uv,.94),.41*smoothstep(.29,.935,edge));
    color=vec4(finish.rgb+cobalt*(1.-finish.a),1.);
    return;
  }
  vec2 at=vec2(uv.x,1.-uv.y)*tiles;
  vec2 middle=(floor(at)+.5)/tiles;
  float lod=max(0.,log2(size.x/tiles.x)-1.3);
  vec2 delta=.228/tiles;
  middle.y=1.-middle.y;
  vec4 avg=.25*(textureLod(photo,middle-delta,lod)+textureLod(photo,middle+delta,lod)+
     textureLod(photo,middle+vec2(-delta.x,delta.y),lod)+textureLod(photo,middle+vec2(delta.x,-delta.y),lod));
  if(avg.a<.009 && material.a==0.){ color=vec4(paper,1.); return; }
  float alpha=sat(avg.a*1.15);
  float val=sat(1.0-dot(avg.rgb,vec3(.26,.58,.16))/max(.001,avg.a));
  float dose=pow(val,.87);
  float u=sat((.092+.91*dose)*pow(alpha,.56));
  vec2 pixel=floor(at);
  float salt=fract(52.982*fract(dot(pixel,vec2(.06711,.00584))))-.5;
  float tone=floor(sat(u+(.112*salt)*(.3+.7*alpha))*255.+.5);
  float idx=floor(texture(letters,vec2((tone+.5)/256.,.5/count.y)).r*255.+.5);
  float mask=texture(letters,vec2((idx+fract(at.x))/count.x,(1.+fract(at.y)*(count.y-2.))/count.y)).r;
  float detail=sat(material.a-dot(material.rgb,vec3(.32,.53,.15)));
  float strength=.595*mask+.337*detail+.107*u;
  vec3 deep=vec3(.009,.047,.262);
  vec3 ink=mix(cobalt,deep,.73*smoothstep(.3,.92,dose));
  vec3 ice=mix(vec3(.52,.69,1.),vec3(.86,.94,1.),smoothstep(.3,.92,dose));
  color=vec4(mix(paper,mix(ink,ice,night),sat(strength)),1.);
}`;


const cobalt=[18,57,207];
function place(m,s,x,y){
 const v=m.view,p=m.projected;
 for(let a=0,b=0;a<v.length;a+=3){p[b++]=x+v[a]*s;p[b++]=y+v[a+1]*s}
}
class TwoPlates{
 constructor(canvas,g){
  this.canvas=canvas; this.g=g;
  this.geo=this.program(normalVertex,normalPixel);
  this.light=this.program(screenVertex,silverPixel);
  this.print=this.program(screenVertex,pressPixel);
  this.targets=[];this.meshes=new Map();
  this.glyphs=g.createTexture();
  this.types=g.getExtension('EXT_color_buffer_float')?g.RGBA16F:g.RGBA8;
  this.idle=g.createVertexArray();
  this.ready=false;
  this.quality=1;
  this.pace=[];
 }
 // Only adjust resolution after sustained slow frames. Preserve the physical
 // mesh and type grid, and never apply a previously measured desktop cost
 // to a much smaller stage.
 assess(ms){
  if(ms<8||ms>180||this.quality<=.40||this.g.isContextLost())return;
  this.pace.push(ms);
  if(this.pace.length<18)return;
  const middle=this.pace.sort((a,b)=>a-b)[9];
  this.pace.length=0;
  if(middle<31)return;
  const old=this.quality;
  this.quality=Math.max(.40,this.quality*Math.max(.60,Math.min(.82,Math.sqrt(22/middle))));
  if(old-this.quality>.025)this.resize(this.w,this.h,this.ratio,this.ink,this.paper);
 }
 program(vs,fs){
  const g=this.g,p=g.createProgram();
  const shader=(type,code)=>{
   const s=g.createShader(type);g.shaderSource(s,code);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(s));
   g.attachShader(p,s);g.deleteShader(s);
  };
  shader(g.VERTEX_SHADER,vs);shader(g.FRAGMENT_SHADER,fs);g.linkProgram(p);
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(p));
  const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){
   const n=g.getActiveUniform(p,i).name;u[n]=g.getUniformLocation(p,n);
  }
  return {p,u};
 }
 sampler(low,high){
  const g=this.g,T=g.TEXTURE_2D;
  g.texParameteri(T,g.TEXTURE_MIN_FILTER,low);g.texParameteri(T,g.TEXTURE_MAG_FILTER,high);
  g.texParameteri(T,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(T,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
 }
 atlas(){
  const g=this.g;
  const cw=32,ch=42;
  const picture=document.createElement('canvas');
  picture.width=cw;picture.height=ch;
  const ctx=picture.getContext('2d',{willReadFrequently:true});
  ctx.font='700 48px Geist,"IBM Plex Mono",monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
  const m=ctx.measureText('M');
  const base=Math.round((ch+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5);
  const list=[];
  for(const inverted of [0,1])for(const c of ' .,:;=+i1tJvnX#@M8!%$wzox0'){
   ctx.fillStyle=inverted?'white':'black';ctx.fillRect(0,0,cw,ch);
   ctx.fillStyle=inverted?'black':'white';ctx.fillText(c,cw*.5,base,cw*.97);
   const data=ctx.getImageData(0,0,cw,ch).data;
   let total=0;for(let k=0;k<data.length;k+=4)total+=data[k];
   list.push({data,char:c,cover:total/255/(cw*ch)});
  }
  const levels=[];
  for(const item of list.sort((a,b)=>a.cover-b.cover))if(!levels.length||item.cover>levels.at(-1).cover+.016)levels.push(item);
  const w=cw*levels.length,h=ch+2,bytes=new Uint8Array(w*h);
  for(let i=0;i<levels.length;i++){
   const src=levels[i].data;
   for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)bytes[(y+1)*w+i*cw+x]=src[4*(y*cw+x)];
  }
  for(let x=0,i=0;x<w;x++){
   const density=x/w;
   if(i<levels.length-1 && density>(levels[i+1].cover+levels[i].cover)*.5)i++;
   bytes[x]=i;
  }
  this.count=[levels.length,h];
  this.shades=levels.map(({char,cover})=>({char,cover}));
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.glyphs);
  g.texImage2D(g.TEXTURE_2D,0,g.R8,w,h,0,g.RED,g.UNSIGNED_BYTE,bytes);
  this.sampler(g.LINEAR,g.LINEAR);
 }
 target(photo){
  const g=this.g,w=this.canvas.width,h=this.canvas.height,T=g.TEXTURE_2D;
  const tex=g.createTexture(),fbo=g.createFramebuffer();
  g.bindTexture(T,tex);
  g.texStorage2D(T,photo?Math.floor(Math.log2(Math.max(w,h)))+1:1,photo?g.RGBA8:this.types,w,h);
  if(photo)this.sampler(g.LINEAR_MIPMAP_LINEAR,g.LINEAR);else this.sampler(g.NEAREST,g.NEAREST);
  g.bindFramebuffer(g.FRAMEBUFFER,fbo);
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,T,tex,0);
  if(!photo)g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,this.depth);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw new Error('No drawing surface');
  return {tex,fbo};
 }
 resize(w,h,ratio,ink,paper){
  if(this.w&&Math.abs(Math.log((this.w*this.h)/(w*h)))>.63)this.quality=1;
  this.pace.length=0;this.ratio=ratio;this.ink=ink;this.paper=paper;
  const g=this.g;
  this.w=w;this.h=h;
  const target=Math.min(2.6,Math.max(2.02,ratio),2120/w,1630/h,Math.sqrt(2630000/(w*h)));
  // Keep at least six device pixels per desktop character after scaling.
  const floor=Math.max(.8,6/Math.max(4.55,Math.min(9.2,w/122,h/83)));
  const scale=Math.max(Math.min(floor,target),target*this.quality);
  this.canvas.width=Math.max(1,Math.round(w*scale));
  this.canvas.height=Math.max(1,Math.round(h*scale));
  const char=Math.max(4.55,Math.min(9.2,Math.min(w/122,h/83)));
  this.cols=Math.max(10,Math.round(w/char));this.rows=Math.max(8,Math.round(h/char/1.31));
  this.dx=w/this.cols;this.dy=h/this.rows;
  for(const a of this.targets){g.deleteTexture(a.tex);g.deleteFramebuffer(a.fbo)}
  if(this.depth)g.deleteRenderbuffer(this.depth);
  this.depth=g.createRenderbuffer();
  g.bindRenderbuffer(g.RENDERBUFFER,this.depth);
  g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,this.canvas.width,this.canvas.height);
  g.viewport(0,0,this.canvas.width,this.canvas.height);
  this.targets=[this.target(false),this.target(false),this.target(true)];
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,null);
  for(const m of this.meshes.values()){
   for(const buffer of [m.pos,m.nor,m.elem])g.deleteBuffer(buffer);
   g.deleteVertexArray(m.vao);
  }
  this.meshes.clear();
  if(!this.count)this.atlas();
  this.ready=false;
 }
 prepare(m){
  const g=this.g,vao=g.createVertexArray();
  g.bindVertexArray(vao);
  const slot=(i)=>{
   const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);
   g.bufferData(g.ARRAY_BUFFER,m.view.byteLength,g.DYNAMIC_DRAW);
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,0,0);return b
  };
  const pos=slot(0),nor=slot(1),elem=g.createBuffer();
  const {U,V}=m;let indices=[];
  for(let i=0;i<U;i++){
   if(m.ends?.[i])continue;
   const row=i*(V+1),next=(i+1)%U*(V+1);
   for(let j=0;j<V;j++){
    const a=row+j,b=next+j;
    indices.push(a,b,b+1,a,b+1,a+1);
   }
  }
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,elem);
  g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),g.STATIC_DRAW);
  const bundle={pos,nor,vao,elem,n:indices.length};
  this.meshes.set(m,bundle);return bundle;
 }
 layer(m,s,x,y,i,ref){
  const g=this.g,T=this.targets[i],u=this.geo.u;
  place(m,s,x,y);
  g.bindFramebuffer(g.FRAMEBUFFER,T.fbo);
  g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.useProgram(this.geo.p);
  g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);g.frontFace(g.CW);
  const info=this.meshes.get(m)||this.prepare(m);
  g.bindVertexArray(info.vao);
  g.bindBuffer(g.ARRAY_BUFFER,info.pos);g.bufferSubData(g.ARRAY_BUFFER,0,m.view);
  g.bindBuffer(g.ARRAY_BUFFER,info.nor);g.bufferSubData(g.ARRAY_BUFFER,0,m.normal);
  g.uniform4f(u.scale,2*s/this.w,-2*s/this.h,2*x/this.w-1,1-2*y/this.h);
  g.uniform1f(u.depth,s/ref);
  g.drawElements(g.TRIANGLES,info.n,g.UNSIGNED_SHORT,0);
 }
 activate(tex,index,loc){
  const g=this.g;g.activeTexture(g.TEXTURE0+index);g.bindTexture(g.TEXTURE_2D,tex);g.uniform1i(loc,index)
 }
 expose(t,join=-1){
  const g=this.g,u=this.light.u;
  g.disable(g.CULL_FACE);g.disable(g.DEPTH_TEST);g.bindVertexArray(this.idle);
  g.bindFramebuffer(g.FRAMEBUFFER,this.targets[2].fbo);
  g.useProgram(this.light.p);
  this.activate(this.targets[0].tex,0,u.surface);
  this.activate(this.targets[1].tex,1,u.core);
  g.uniform1f(u.softness,join);g.uniform1f(u.tm,t);
  g.drawArrays(g.TRIANGLES,0,3);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.activeTexture(g.TEXTURE0);
  g.bindTexture(g.TEXTURE_2D,this.targets[2].tex);g.generateMipmap(g.TEXTURE_2D);
  this.ready=true;this.paint();
 }
 paint(){
  if(!this.ready||this.g.isContextLost())return;
  const g=this.g,u=this.print.u;
  g.bindVertexArray(this.idle);g.useProgram(this.print.p);
  this.activate(this.targets[2].tex,0,u.photo);
  this.activate(this.glyphs,1,u.letters);
  g.uniform2f(u.size,this.canvas.width,this.canvas.height);
  g.uniform2f(u.tiles,this.cols,this.rows);
  g.uniform2f(u.count,...this.count);
  g.uniform3f(u.cobalt,...cobalt.map(v=>v/255));
  g.uniform1f(u.night,this.paper==='#061533'?1:0);
  g.uniform1f(u.cut,this.cut);
  g.drawArrays(g.TRIANGLES,0,3);
 }
 // The index transition starts at the current pose. Read one small mip
 // of the already lit material, once per exit, never in the animation loop.
 characters(){
  const {g,canvas,cols,rows,dx,dy}=this;
  if(!this.ready||g.isContextLost())return {};
  const level=Math.max(0,Math.floor(Math.log2(Math.min(canvas.width/cols,canvas.height/rows))));
  const w=Math.max(1,canvas.width>>level),h=Math.max(1,canvas.height>>level);
  const raw=new Uint8Array(w*h*4),grid=new Uint8Array(cols*rows);
  const chars=this.shades;
  const tmp=g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER,tmp);
  try{
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.targets[2].tex,level);
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)return {};
   g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,raw);
  }finally{
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteFramebuffer(tmp);
  }
  for(let y=0;y<rows;y++){
   const j=h-1-Math.floor((y+.5)*h/rows);
   for(let x=0;x<cols;x++){
    const i=(j*w+Math.floor((x+.5)*w/cols))*4,alpha=raw[i+3];
    if(alpha<56)continue;
    const density=Math.min(1,Math.max(0,1-(raw[i]*.26+raw[i+1]*.58+raw[i+2]*.16)/alpha));
    const tone=.092+.908*Math.pow(density,.87);
    const index=chars.findIndex(s=>s.cover>=tone);
    grid[y*cols+x]=index<0?chars.length-1:Math.max(1,index);
   }
  }
  return {grid,cols,rows,dx,dy,shades:chars,ox:0,oy:0};
 }
 draw(mesh,s,x,y,t){this.layer(mesh,s,x,y,0,s);this.expose(t)}
 join(a,b,t,soft){
  this.layer(a.mesh,a.scale,a.x,a.y,0,a.scale);
  this.layer(b.mesh,b.scale,b.x,b.y,1,a.scale);
  this.expose(t,soft);
 }
}


class SoftPlates extends ChromeInk{
 resize(w,h,ratio,ink,paper){
  super.resize(w,h,ratio,ink,paper);this.w=w;this.h=h;
  this.matte=new Float32Array(this.luma.length);
  const hues=[[254,255,255],[216,229,252],[159,179,218],[90,118,173],[32,58,115],[13,25,55],[4,7,23]];
  this.silver=new Uint32Array(257);
  for(let i=0;i<=256;i++){
   const t=i/256*(hues.length-1),j=Math.min(hues.length-2,Math.floor(t));
   const p=hues[j].map((v,k)=>Math.round(v+(hues[j+1][k]-v)*(t-j)));
   this.silver[i]=(0xff000000|p[0]|p[1]<<8|p[2]<<16);
  }
  this.silverMix=.35;this.ready=false;
 }
 expose(t,both=false,soft=.23){
  const a=this.front.z,b=both?this.back.z:null,c=this.matte;
  for(let i=0;i<c.length;i++)c[i]=a[i]!==-20||(both&&b[i]!==-20)?1:0;
  super.expose(t,both,soft);this.ready=true;
 }
 paint(){if(this.ready)this.print()}
 print(){
  super.print();
  const {image,dx,dy,canvas,pixels,luma,matte,silver,sx,sy,cw,ch,rows,cols}=this;
  const w=canvas.width,h=canvas.height,cut=Math.max(0,Math.min(w,Math.round(this.cut*w))),pitch=sx*cols;
  if(cut===w)return;
  const bg=0xff000000|cobalt[0]|(cobalt[1]<<8)|(cobalt[2]<<16);
  for(let j=0;j<h;j++)pixels.fill(bg,j*w+cut,(j+1)*w);
  const col=Math.max(0,Math.floor(cut/cw)-1),pad=this.first%w;
  for(let r=0;r<rows;r++)for(let i=col;i<cols;i++){
    if(!this.grid[r*cols+i])continue;
    const off=r*sy*pitch+i*sx;
    for(let y=0;y<ch;y++){
      const v=(y+.5)*sy/ch-.5,iy=Math.floor(v),q=v-iy;
      const k=this.first+r*ch*w+i*cw+y*w;
      for(let x=Math.max(0,cut-pad-i*cw);x<cw;x++){
       const u=(x+.5)*sx/cw-.5,ix=Math.floor(u),p=u-ix;
       const b=off+ix+iy*pitch;
       if(b<0||b+pitch+1>=luma.length)continue;
       const A=(1-p)*(1-q),B=p*(1-q),C=(1-p)*q,D=p*q;
       const cov=matte[b]*A+matte[b+1]*B+matte[b+pitch]*C+matte[b+pitch+1]*D;
       if(cov<.29)continue;
       const light=luma[b]*A+luma[b+1]*B+luma[b+pitch]*C+luma[b+pitch+1]*D;
       pixels[k+x]=silver[Math.round(Math.min(1,light/cov)*256)];
      }
    }
  }
  this.ctx.putImageData(image,0,0,cut,0,w-cut,h);
 }
}
function surfaceFor(host){
 let g;
 try{
  g=host.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 }catch{g=null}
 if(g){
  try{return new TwoPlates(host,g)}catch{
   // Once a canvas owns a GL context it cannot be switched to a 2D context.
   const alternate=host.cloneNode(false);
   host.replaceWith(alternate);
   host=alternate;
  }
 }
 return new SoftPlates(host);
}
