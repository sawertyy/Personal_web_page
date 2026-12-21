// Three surfaces, one parameter domain. u travels around the piece and v
// around its section. Coordinates are right, down, toward the viewer.
'use strict';
class ChromeForm {
  constructor(across, around) {
    this.U = across;
    this.V = around;
    this.count = this.U * (this.V + 1);
    this.view = new Float32Array(3 * this.count);
    this.projected = new Float32Array(2 * this.count);
    this.normal = new Float32Array(3 * this.count);
    this.pressure = new Float32Array(this.count);
    this.velocity = new Float32Array(this.count);
    this.cos = new Float32Array(this.V + 1);
    this.sin = new Float32Array(this.V + 1);
    this.span = new Float32Array(this.V + 1);
    this.rise = new Float32Array(this.V + 1);
    for (let j = 0; j <= this.V; j++) {
      const v = (j * 2 / this.V - 1) * Math.PI;
      this.cos[j] = Math.cos(v);
      this.sin[j] = Math.sin(v);
      this.span[j] = Math.cos(v * .5);
      this.rise[j] = Math.sin(v * .5);
    }
    this.box = {x:0, y:0, width:3, height:3};
  }

  resetTouch() {
    this.pressure.fill(0);
    this.velocity.fill(0);
    this.responding = false;
  }

  // Damped springs carried by the mesh. The pointer pushes a local hollow
  // into the nearest visible surface while the rim rolls up around it.
  press(pointer, dt, scale) {
    const {projected,view,pressure,velocity} = this;
    if (!pointer && !this.responding) return;
    const step = Math.min(dt, .045);
    const damp = Math.exp(-16 * step);
    const size = scale * (pointer?.down ? .54 : .41);
    const inv = 1 / (size * size);
    let moving = false;
    for (let k = 0; k < this.count; k++) {
      let target = 0;
      if (pointer) {
        const dx = projected[2*k] - pointer.x;
        const dy = projected[2*k+1] - pointer.y;
        const d = (dx*dx+dy*dy)*inv;
        if (d < 3.3) {
          const edge = Math.max(.1, Math.min(1, .77 + view[3*k+2]*.6));
          target = (1 - 1.18*d) * Math.exp(-1.9*d) * edge * (pointer.down ? .245 : .18) * (this.pressGain||1);
        }
      }
      if (!target && !pressure[k] && !velocity[k]) continue;
      velocity[k] = velocity[k]*damp + (target-pressure[k]) * (1-damp)*13;
      pressure[k] += velocity[k]*step;
      if (Math.abs(pressure[k]) + Math.abs(velocity[k]) < .00008 && !target) {
        pressure[k] = velocity[k] = 0;
        continue;
      }
      view[3*k+2] -= pressure[k];
      moving = true;
    }
    this.responding = moving;
  }

  build(weights, time, pitch, yaw, roll, pointer, dt, scale, turn, core=0, petals=0) {
    const [ribbon, star, loop] = weights;
    const {U,V,view,cos,sin,span,rise} = this;
    const hole = ribbon + loop;
    const {sin:S,cos:C} = Math;
    const phase = time * .46;
    const ct=C(roll), st=S(roll), cy=C(yaw), sy=S(yaw), cx=C(pitch), sx=S(pitch);
    let a=ct*cy-st*sx*sy, b=-st*cx, c=ct*sy+st*sx*cy;
    let d=st*cy+ct*sx*sy, e=ct*cx, f=st*sy-ct*sx*cy;
    let g=-cx*sy, h=sx, l=cx*cy;
    if(turn){
      // Pre-multiply the current pose so a drag right always moves the
      // visible face right, even after a vertical turn through a pole.
      const [i,j,k,w]=turn;
      const A=1-2*(j*j+k*k),B=2*(i*j-k*w),C1=2*(i*k+j*w);
      const D=2*(i*j+k*w),E=1-2*(i*i+k*k),F=2*(j*k-i*w);
      const G=2*(i*k-j*w),H=2*(j*k+i*w),L=1-2*(i*i+j*j);
      [a,d,g]=[A*a+B*d+C1*g,D*a+E*d+F*g,G*a+H*d+L*g];
      [b,e,h]=[A*b+B*e+C1*h,D*b+E*e+F*h,G*b+H*e+L*h];
      [c,f,l]=[A*c+B*f+C1*l,D*c+E*f+F*l,G*c+H*f+L*l];
    }
    let minX=10,minY=10,maxX=-10,maxY=-10,p=0;
    for (let i = 0; i < U; i++) {
      const u = i * (Math.PI * 2 / U);
      const x=C(u), y=S(u);
      // The section is transformed by a symmetric matrix, periodic even
      // with a half twist. There is no flipped seam at the back of the band.
      const twist = u + 1.37 + .47*S(phase) + .48*S(2*u-phase*.7);
      const wave = 3*u - .67*phase;
      const r0 = ribbon*(1.02+.04*C(2*u+.8)+.033*S(3*u+phase))
               + loop*(.972+.147*C(wave-.2)+.071*C(u*2+phase));
      const z0 = ribbon*(.79*S(2*u+.095+.13*S(phase))+.042*C(u*3-phase))
               + loop*(.46*S(wave+.12)+.14*C(u*2+phase));
      const w = ribbon*(.315+.021*S(3*u+phase*.82)) + loop*(.382+.064*S(wave+.75));
      const taper = ribbon*(.118-.017*S(phase+2*u));
      const sectionR = w + taper*C(twist) + loop*.069*C(3*u+1);
      const sectionZ = w - taper*C(twist) - loop*.069*C(3*u+1);
      const skew = taper*S(twist) + loop*.069*S(3*u+1);
      // Rounded four-point star. A sparse ridge on each arm catches the light.
      const cross = Math.sqrt(S(u*2)**2+.008);
      const arm = 1/(.582+.96*cross);
      const ridge = C(4*u);
      const spark = star*arm*(1+.02*S(phase+4*u));
      const swell = .19*C(3*u+phase) + .09*S(4*u-phase*.76)+.06*S(2*u+phase*.5);
      const buckling = .18*S(3*u-.65*phase);
      // The four wing tips meet briefly at the centre during the transition.
      const shell=1.005-(.048+.27*petals)*C(4*u+.24*S(phase))+.066*S(3*u+.91*phase)+.042*C(2*u-.46*phase);
      const fold=.146*C(2*u+.32*phase)+.048*C(4*u-1.2*phase);
      const slope = (1.58*C(2*u+.095+.13*S(phase))-.126*S(u*3-phase))*ribbon;
      const ZL = 1 / Math.sqrt(1+slope*slope);
      for (let j=0; j<=V; j++) {
        const cv = cos[j], sv = sin[j], lat = span[j], up = rise[j];
        // As the hole closes the two edges of the inner rim meet at poles.
        const open = hole > .0001 ? lat / Math.sqrt(lat*lat + hole*hole*.17) : 1;
        let r = r0 + sectionR*cv + skew*sv;
        let z = z0 + sectionZ*sv + skew*cv;
        if (star>0) {
          r += spark * lat;
          z += star * (up * open * (.524-.115*lat*lat + .07*ridge*lat*lat) +
            lat*lat*(.093*S(2*u+phase*.4)+.07*ridge));
        }
        if (core>0) {
          const swellR = (swell*lat+.165*S(2*u+up*3+phase*.75))*lat;
          const body = 1.10 + swellR + .10*S(up*4+phase) - .08*C(5*u-phase)*lat*lat;
          const radius=body+(shell+.049*S(up*4+phase)-body)*core;
          const thickness=up * open * (.885+swellR*.83) +
              lat*lat*(buckling+.146*C(2*u+phase)+.09*S(4*u+up+phase));
          const bead=up*open*(.836+lat*lat*(.089*C(4*u+.5)+.057*S(3*u-phase)))+fold*lat*lat;
          r+=core*lat*radius;
          z+=core*(thickness+(bead-thickness)*core);
        }
        const side=(z-z0)*ZL*slope;
        z=z0+(z-z0)*ZL;
        const px = (r*x+side*y)*(1+.29*ribbon+.06*loop+.08*core);
        const py = (r*y-side*x)*(1-.068*ribbon-.045*core);
        const X = a*px+b*py+c*z, Y = d*px+e*py+f*z, Z = g*px+h*py+l*z;
        view[p++]=X;view[p++]=Y;view[p++]=Z;
        if (X<minX) minX=X;
        if (Y<minY) minY=Y;
        if (X>maxX) maxX=X;
        if (Y>maxY) maxY=Y;
      }
    }
    this.box.x=(minX+maxX)*.5;
    this.box.y=(minY+maxY)*.5;
    this.box.width=maxX-minX;
    this.box.height=maxY-minY;
    this.press(pointer,dt,scale);
    this.normals(hole);
  }

  normals(hole) {
    const {view:P,normal:N,U,V}=this;
    const step=3*(V+1);
    for (let u=0;u<U;u++){
      let prev=((u+U-1)%U)*step, next=((u+1)%U)*step, k=u*step;
      for (let j=0;j<=V;j++,prev+=3,next+=3,k+=3) {
        if (hole<.0001&&(j===0||j===V)) continue;
        const left=k+(j===0?(V-1)*3:-3);
        const right=k+(j===V?-(V-1)*3:3);
        const dx=P[next]-P[prev],dy=P[next+1]-P[prev+1],dz=P[next+2]-P[prev+2];
        const ex=P[right]-P[left],ey=P[right+1]-P[left+1],ez=P[right+2]-P[left+2];
        const x=dy*ez-dz*ey,y=dz*ex-dx*ez,z=dx*ey-dy*ex;
        const inv=1/Math.sqrt(x*x+y*y+z*z+1e-18);
        N[k]=x*inv;N[k+1]=y*inv;N[k+2]=z*inv;
      }
    }
    if(hole<.0001) {
      for(const pole of [0,V]){
        let x=0,y=0,z=0;
        for(let i=0;i<U;i++){
          const k=i*step+(pole?V-1:1)*3;
          x+=N[k]; y+=N[k+1]; z+=N[k+2];
        }
        const inv=1/Math.sqrt(x*x+y*y+z*z+1e-18);
        for(let i=0;i<U;i++){
          const k=i*step+pole*3;
          N[k]=x*inv; N[k+1]=y*inv; N[k+2]=z*inv;
        }
      }
    }
  }
}