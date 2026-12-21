'use strict';
// A small software rasterizer. Sample the metal within each type cell,
// then print one glyph from a measured monospace atlas. No WebGL or images.
class ChromeInk {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha:false });
    this.cols = this.rows = 0;
  }
  resize(width,height,ratio,ink,paper) {
    const px = Math.max(4,Math.min(8.5,Math.min(width,height*1.4)/156));
    this.cw = Math.max(4,Math.round(px*ratio));
    this.ch = Math.round(this.cw*1.35);
    // Keep whole glyph cells one-to-one with display pixels. Distribute
    // the few leftover pixels around the print, never through its letters.
    const {cw,ch,canvas,ctx}=this;
    canvas.width=Math.max(cw,Math.round(width*ratio));
    canvas.height=Math.max(ch,Math.round(height*ratio));
    const cols=this.cols=Math.floor(canvas.width/cw);
    const rows=this.rows=Math.floor(canvas.height/ch);
    const padX=Math.floor((canvas.width-cols*cw)/2);
    const padY=Math.floor((canvas.height-rows*ch)/2);
    this.first=padY*canvas.width+padX;
    this.ox=padX*width/canvas.width;
    this.oy=padY*height/canvas.height;
    this.dx=cw*width/canvas.width;
    this.dy=ch*height/canvas.height;
    this.image=ctx.createImageData(canvas.width,canvas.height);
    this.pixels=new Uint32Array(this.image.data.buffer);
    // Keep extra samples for filaments on small screens. On the largest
    // grids, use the closer spacing of the glyphs themselves for detail.
    this.sx=cols*rows<=14200?3:2;
    this.sy=3;
    this.front=this.sheet();
    this.back=null;
    this.luma=new Float32Array(cols*rows*this.sx*this.sy);
    this.grid=new Uint8Array(cols*rows);
    this.ink=ink;
    this.paper=paper;
    this.atlas();
  }
  atlas() {
    const {cw,ch,ink,paper}=this;
    const tile=document.createElement('canvas');
    tile.width=cw;tile.height=ch;
    const ctx=tile.getContext('2d',{willReadFrequently:true});
    const chars=' .:-~+=*!i/tcxonrsvzXUHMW80%$#@';
    const set=[];
    // Compare actual dark coverage, not an assumed typographic order.
    ctx.textAlign='center';
    ctx.textBaseline='alphabetic';
    ctx.font='700 '+(cw*1.63)+'px Geist, "IBM Plex Mono", monospace';
    const m=ctx.measureText('H');
    const base=Math.round((ch+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5);
    for(const inverse of [false,true]) {
      for(const char of chars) {
        ctx.fillStyle=inverse?ink:paper;
        ctx.fillRect(0,0,cw,ch);
        ctx.fillStyle=inverse?paper:ink;
        ctx.fillText(char,cw*.5,base,cw);
        const img=ctx.getImageData(0,0,cw,ch);
        const pixels=new Uint32Array(img.data.buffer);
        let total=0;
        for(let k=0;k<img.data.length;k+=4)total+=img.data[k];
        const value=total/pixels.length;
        set.push({char,inverse,pixels,value});
      }
    }
    const bg=set[0].value,fg=set[chars.length].value;
    for(const glyph of set) glyph.coverage=(glyph.value-bg)/(fg-bg);
    set.sort((a,b)=>a.coverage-b.coverage);
    const shades=[];
    for(const glyph of set){
      if(!shades.length||glyph.coverage>shades.at(-1).coverage+.027)shades.push(glyph);
    }
    this.shades=shades;
    this.blank=set[0].pixels[0];
    this.ramp=new Uint32Array(257);
    const {sx,sy}=this;
    this.row0=new Int32Array(ch);this.row1=new Int32Array(ch);
    this.mixX=new Float32Array(cw);
    this.mixY=new Float32Array(ch);
    for(let x=0;x<cw;x++){
      // The last sample belongs to the end of the final segment (u=1).
      const pos=Math.max(0,Math.min(sx-1,(x+.5)*sx/cw-.5));
      this.mixX[x]=pos-Math.min(sx-2,Math.floor(pos));
    }
    for(let y=0;y<ch;y++){
      const pos=Math.max(0,Math.min(sy-1,(y+.5)*sy/ch-.5)),lo=Math.floor(pos);
      this.row0[y]=lo*this.cols*sx;this.row1[y]=Math.min(sy-1,lo+1)*this.cols*sx;this.mixY[y]=pos-lo;
    }
    for(const glyph of shades){
      glyph.mask=Float32Array.from(glyph.pixels,p=>Math.min(1,Math.max(0,((p&255)-bg)/(fg-bg))));
    }
    const night=bg<fg;
    const hue=night?[[6,21,51],[18,42,86],[66,111,189],[137,178,242],[218,235,255]]:
      [[255,255,255],[185,205,235],[99,138,203],[25,75,174],[5,31,91]];
    for(let v=0;v<=256;v++){
      const u=v/64,i=Math.min(3,Math.floor(u));
      let col=0xff000000;
      for(let bit=0;bit<3;bit++){
        col|=Math.round(hue[i][bit]+(hue[i+1][bit]-hue[i][bit])*(u-i))<<(8*bit);
      }
      this.ramp[v]=col;
    }
    this.lut=new Uint8Array(256);
    let k=0;
    for(let i=0;i<256;i++){
      if(k+1<shades.length&&i/255>(shades[k+1].coverage+shades[k].coverage)*.5) k++;
      this.lut[i]=k;
    }
  }

  // Rotate the reflected viewing ray through a strip-lit studio shared by
  // the wings, the drop joining them, and every shape in the collection.
  studio(nx,ny,nz,z,part) {
    const f=2*nz/(nx*nx+ny*ny+nz*nz+1e-12);
    const x=nx*f, y=ny*f, w=nz*f-1;
    const X=this.ct*x-this.st*w, W=this.st*x+this.ct*w;
    const h=y+this.slant*x+.122*W+.206*x*x+this.sweep;
    const {abs:A,min:M,max:B}=Math;
    const p1=h+.072;
    const p2=h+.625-.20*W-.14*X;
    const p3=h-.564+.03*W+.03*X;
    let ink=.016+1.05/(1+6.7*p1*p1)-1.15/(1+165*(p1+.133)**2);
    ink+=.927/(1+56*p2*p2);
    ink+=.71/(1+98*p3*p3);
    const v=A(X+.045*y+.05*W);
    ink+=(.965-ink)*M(1,B(0,(v-.79)*9.5));
    ink+=(.001-ink)*M(1,1.20/(1+294*(v-.725)**2));
    ink+=(.84-ink)*M(1,B(0,(.33-nz)*7.5));
    ink+=(.01-ink)/(1+2350*(nz-.283)**2);
    const black=A(W-.09*X+.06*y-.569);
    ink+=(.996-ink)*M(1,B(0,(.165-black)*8));
    ink+=(.014-ink)*M(1,1.28/(1+657*(black-.212)**2));
    const gleam=h-.286*W-.128*X;
    ink+=(.015-ink)/(1+398*gleam*gleam);
    ink+=(.965-ink)*M(1,B(0,(.25-nz)*7.9));
    const color=M(1,B(.005,(ink-.43)*1.082+.442+.035*(.14-z)));
    return part===3?.74+.258*color:part===2?.24+.76*color:color;
  }
  triangle(P,N,A,a,b,c) {
    const ax=P[a*2],ay=P[a*2+1],bx=P[b*2],by=P[b*2+1],cx=P[c*2],cy=P[c*2+1];
    const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay;
    const det=ux*vy-uy*vx;
    if(det<.00001)return;
    const stride=this.sx*this.cols;
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5));
    const right=Math.min(stride-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5));
    const bottom=Math.min(this.sy*this.rows-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(right<left||bottom<top)return;
    const inv=1/det;
    a*=3;b*=3;c*=3;
    const {z:Z,nx,ny,nz,kind}=this.layerBuffer;
    for(let y=top;y<=bottom;y++){
      const ry=y+.5-ay;
      for(let x=left;x<=right;x++){
        const rx=x+.5-ax;
        const u=(vy*rx-vx*ry)*inv,v=(ux*ry-uy*rx)*inv,r=1-u-v;
        if(u<-.00001||v<-.00001||r<-.00001)continue;
        const k=y*stride+x;
        const z=(A[a+2]*r+A[b+2]*u+A[c+2]*v)*this.zGain;
        if(z<=Z[k])continue;
        Z[k]=z;
        const n0=N[a]*r+N[b]*u+N[c]*v;
        const n1=N[a+1]*r+N[b+1]*u+N[c+1]*v;
        const n2=N[a+2]*r+N[b+2]*u+N[c+2]*v;
        nx[k]=n0;ny[k]=n1;nz[k]=n2;kind[k]=this.part;
      }
    }
  }
  sheet() {
    const n=this.cols*this.rows*this.sx*this.sy;
    return {z:new Float32Array(n),nx:new Float32Array(n),ny:new Float32Array(n),
      nz:new Float32Array(n),kind:new Uint8Array(n)};
  }
  // The butterfly and ring have different surface topology. Each mesh gets
  // a depth buffer in common scene units. Join them before shading so even
  // a fast reversal still has a single visible surface and live reflection.
  layer(mesh,scale,centerX,centerY,buffer,reference) {
    const {view,normal,projected,U,V}=mesh;
    buffer.z.fill(-20);
    this.layerBuffer=buffer;
    this.zGain=scale/reference;
    const {dx,dy}=this;
    if(!mesh.screen)mesh.screen=new Float32Array(projected.length);
    const Q=mesh.screen;
    for(let k=0;k<mesh.count;k++){
      const X=view[3*k]*scale+centerX,Y=view[3*k+1]*scale+centerY;
      projected[2*k]=X;projected[2*k+1]=Y;
      Q[2*k]=(X-this.ox)*this.sx/dx;Q[2*k+1]=(Y-this.oy)*this.sy/dy;
    }
    for(let i=0;i<U;i++){
      if(mesh.ends?.[i])continue;
      this.part=mesh.material?mesh.material[i]:0;
      const k=i*(V+1),next=((i+1)%U)*(V+1);
      for(let j=0;j<V;j++){
        const a=k+j,b=next+j;
        this.triangle(Q,normal,view,a,b,b+1);
        this.triangle(Q,normal,view,a,b+1,a+1);
      }
    }
  }
  expose(t,both=false,soft=.23){
    const A=this.front,B=this.back,L=this.luma;
    const angle=.3*Math.sin(t*.63-.3)+.098*Math.sin(t*1.28);
    this.ct=Math.cos(angle);this.st=Math.sin(angle);
    this.sweep=.13*Math.sin(.946*t)+.042*Math.cos(t*.54);
    this.slant=.16+.15*Math.sin(.83*t-.2);
    for(let i=0;i<L.length;i++){
      const a=A.z[i], b=both?B.z[i]:-20;
      if(a===-20&&b===-20){L[i]=0;continue}
      if(both&&Math.abs(a-b)<soft){
        // Polynomial smooth maximum. The gradients of the two surfaces
        // recombine along the neck of the drop, even when their normals
        // are different. Clamp only the slope near a grazing silhouette.
        const t=.5+.5*(a-b)/soft,s=1-t;
        const p=t/Math.max(.32,A.nz[i]),q=s/Math.max(.32,B.nz[i]);
        const x=A.nx[i]*p+B.nx[i]*q,y=A.ny[i]*p+B.ny[i]*q;
        const z=A.nz[i]*p+B.nz[i]*q, inv=1/Math.sqrt(x*x+y*y+z*z+1e-10);
        L[i]=this.studio(x*inv,y*inv,z*inv,t*a+s*b+soft*t*s,0);
      }else{
        const src=a>b?A:B;
        L[i]=this.studio(src.nx[i],src.ny[i],src.nz[i],src.z[i],src.kind[i]);
      }
    }
    this.print();
  }
  draw(mesh,scale,centerX,centerY,time) {
    this.layer(mesh,scale,centerX,centerY,this.front,scale);
    this.expose(time);
  }
  join(wing,drop,t,soft){
    if(!this.back)this.back=this.sheet();
    this.layer(wing.mesh,wing.scale,wing.x,wing.y,this.front,wing.scale);
    this.layer(drop.mesh,drop.scale,drop.x,drop.y,this.back,wing.scale);
    this.expose(t,true,soft);
  }
  print(){
    const {grid,luma:L,cw,ch,rows,cols,shades,lut,pixels,ramp,sx,sy}=this;
    const line=cols*sx,stride=this.canvas.width,area=sx*sy;
    const {mixX,row0,row1,mixY}=this;
    // For 3 samples the centre pixel starts the second span. With 2
    // samples a single span covers the entire glyph at any pixel ratio.
    const mid=sx===3?cw>>1:cw;
    pixels.fill(this.blank);
    const share=this.silverMix??0.56;
    for(let j=0;j<rows;j++){
      for(let i=0;i<cols;i++){
        const a=(j*sy*cols+i)*sx;
        let sum=0;
        for(let k=0;k<sy;k++){
          const d=a+k*line;
          for(let n=0;n<sx;n++)sum+=L[d+n];
        }
        const cell=j*cols+i;
        if(!sum){grid[cell]=0;continue}
        const value=sum/area;
        // Keep type in the body of the metal. Near a moving mirror edge
        // let the narrow highlight pass continuously through the glyph.
        const grain=(((i^j)&1)*8+(j&1)*4+((i^j)&2)+(j&2)*.5-7.5)*.41;
        const tone=Math.max(1,lut[Math.max(0,Math.min(255,Math.round(value*255+grain)))]);
        grid[cell]=tone;
        const tile=shades[tone].mask;
        const solid=255*(1-share)*Math.min(1,value*14,(1.035-value)*10);
        const tint=255-solid;
        let src=0,dest=this.first+j*ch*stride+i*cw;
        // Reconstruct sub-glyph light on the surface. Only the light is
        // interpolated. The font itself always stays at integral pixels.
        for(let y=0;y<ch;y++,dest+=stride){
          const top=a+row0[y], bottom=a+row1[y],v=mixY[y];
          // Reuse the vertical interpolation across each row of pixels.
          const p=L[top]+(L[bottom]-L[top])*v;
          const q=L[top+1]+(L[bottom+1]-L[top+1])*v;
          const v0=p*tint+.5,v1=q*tint+.5,lim=(q-p)*tint;
          for(let x=0;x<mid;x++)
            pixels[dest+x]=ramp[(v0+mixX[x]*lim+solid*tile[src++])|0];
          if(sx===3){
            const r=L[top+2]+(L[bottom+2]-L[top+2])*v,ext=(r-q)*tint;
            for(let x=mid;x<cw;x++)
              pixels[dest+x]=ramp[(v1+mixX[x]*ext+solid*tile[src++])|0];
          }
        }
      }
    }
    this.ctx.putImageData(this.image,0,0);
  }
}