'use strict';
// Morpho. All parts use closed, rounded sections. Coordinates increase right,
// down and towards the eye. Each wing grows outwards from the thorax.
const contours={
  fore:[
    [[0.025,-0.103],[0.168,-0.357],[0.362,-0.57],[0.589,-0.756],[0.847,-0.895],[1.103,-0.985],[1.335,-1.041],[1.461,-1.056],[1.521,-1.015],[1.527,-0.944]],
    [[0.025,-0.103],[0.245,-0.006],[0.446,0.017],[0.714,0.004],[0.988,-0.015],[1.199,-0.114],[1.344,-0.29],[1.373,-0.472],[1.493,-0.774],[1.527,-0.944]]
  ],
  hind:[
    [[0.026,-0.041],[0.286,0.01],[0.592,0.042],[0.887,0.058],[1.086,0.169],[1.121,0.303],[1.048,0.427],[0.945,0.504],[0.889,0.61],[0.872,0.817],[0.961,1.04],[0.937,1.117]],
    [[0.026,-0.041],[0.066,0.134],[0.115,0.354],[0.2,0.563],[0.314,0.711],[0.485,0.769],[0.588,0.718],[0.658,0.654],[0.735,0.708],[0.793,0.89],[0.847,1.079],[0.937,1.117]]
  ]
};

function traceEdge(points,u) {
  const k=Math.min(points.length-2,Math.floor(u*(points.length-1))), t=u*(points.length-1)-k;
  const p=points[Math.max(0,k-1)],q=points[k],r=points[k+1],s=points[Math.min(points.length-1,k+2)];
  const sample=i=>q[i]+.5*t*(r[i]-p[i]+t*(2*p[i]-5*q[i]+4*r[i]-s[i]+t*(3*(q[i]-r[i])+s[i]-p[i])));
  return [sample(0),sample(1)];
}

class MorphoForm extends ChromeForm {
  constructor(compact=false) {
    const parts=[];
    let rows=0;
    const section=(type,n,side=1)=>{parts.push({type,n,side,first:rows});rows+=n+1};
    for(const side of [-1,1]){
      section('hind',compact?46:60,side);
      section('fore',compact?46:64,side);
      section('feeler',compact?18:26,side);
    }
    section('abdomen',20);
    section('thorax',15);
    section('head',11);
    super(rows,compact?28:40);
    this.parts=parts;
    this.material=new Uint8Array(rows);
    this.compact=compact;
    this.ends=new Uint8Array(rows);
    this.profile=new Float32Array(6*rows);
    this.unit=new Float32Array(this.V+1);
    this.scratch=new Float32Array(3*this.count);
    this.pressGain=.56;
    this.flex=new Float32Array(rows);
    this.compliance=new Float32Array(rows);
    for(let j=0;j<=this.V;j++)this.unit[j]=(1-this.cos[j])*.5;
    for(const p of parts){
      this.ends[p.first+p.n]=1;
      this.material.fill(p.type==='feeler'?3:(p.type==='fore'||p.type==='hind')?1:2,p.first,p.first+p.n+1);
      if(p.type==='fore'||p.type==='hind')this.prepareWing(p);
    }
  }
  prepareWing(part){
    const {n,first,type}=part, edges=contours[type];
    for(let i=0;i<=n;i++){
      const u=i/n;
      const a=traceEdge(edges[0],u),b=traceEdge(edges[1],u);
      const k=(first+i)*6,P=this.profile;
      P[k]=a[0];P[k+1]=a[1];P[k+2]=b[0]-a[0];P[k+3]=b[1]-a[1];
      P[k+4]=Math.hypot(P[k+2],P[k+3]);
      P[k+5]=Math.sin(u*Math.PI);
      // A thinner, longer cantilever bends more slowly than its hinge.
      this.compliance[first+i]=.005+u*u*.048+(type==='fore'?0:.029);
    }
  }
  static impulse(t,width){
    return t<=0||t>=width?0:Math.sin(Math.PI*t/width)**2;
  }
  static drive(kick,dt,elapsed,idle=-1) {
    const pulse=MorphoForm.impulse;
    const goal=Math.max(.824*pulse(elapsed,.396)+.45*pulse(elapsed-.362,.47),
      .513*pulse(idle,.41)+.272*pulse(idle-.345,.49));
    return kick+(goal-kick)*(1-Math.exp(-dt*31));
  }
  static stroke(state,dt,elapsed,idle=-1) {
    const arc=state.tapSide*MorphoForm.impulse(elapsed,1.19);
    state.bank+=(arc-state.bank)*(1-Math.exp(-dt*9.1));
    const n=Math.max(1,Math.ceil(dt*105)),h=dt/n;
    for(let i=0;i<n;i++){
      const dt0=(n-i-1)*h;
      state.kick=MorphoForm.drive(state.kick,h,elapsed-dt0,idle-dt0);
      state.liftSpeed+=((state.kick-state.loft)*128-13.7*state.liftSpeed)*h;
      state.loft+=state.liftSpeed*h;
    }
  }
  // Each section follows the drive with a different time constant. The same
  // integrator also prints the three stills in the portfolio.
  bend(kick,dt) {
    const {flex,compliance}=this;
    if(!dt){
      if(!this.bent)flex.fill(kick);
      return;
    }
    if(!this.bent&&kick<.0001)return;
    let peak=0;
    for(let i=0;i<flex.length;i++){
      const tau=compliance[i];
      if(!tau)continue;
      flex[i]+=(kick-flex[i])*(1-Math.exp(-dt/tau));
      peak=Math.max(peak,flex[i]);
    }
    this.bent=peak>.0001;
    if(!this.bent)flex.fill(0);
  }
  resetFlex(){
    this.bent=false;
    this.flex.fill(0);
  }
  wing(part,t,beat,attitude) {
    const {n,first,type,side}=part;
    const {sin:S,cos:C}=Math;
    const {V,scratch:v,cos,sin,unit,profile:P}=this;
    const fore=type==='fore';
    const bias=fore?0:-.23;
    const flow=t*.962+side*.16+bias+.175*S(t*1.84+.4);
    const wind=S(t*.831-.64);
    const flutter=this.motion;
    let ptr=first*(V+1)*3;
    for(let i=0;i<=n;i++){
      const u=i/n,l=(first+i)*6;
      const X=P[l],Y=P[l+1],A=P[l+2],B=P[l+3],w=P[l+4],span=P[l+5];
      const kick=this.flex[first+i];
      const phase=beat+bias*1.48-u*(.72+.16*wind)+side*(.091*wind+.151*flutter.bank);
      const flap=.299+.229*S(phase)+.051*S(2*phase-.31)+.069*S(t*1.14-u*2.5)
        +(.026+attitude+.034*wind+.087*flutter.bank)*side+.027*S(t*1.5+side*.78+u*3);
      const lift=flap*(fore?1:.84)+kick*(fore?1.017:.86)*(.71+u*.29)+flutter.tuck*(fore?.165:.112);
      const fold=lift<.97?lift:.97+.353*Math.tanh((lift-.97)/.353);
      const c=C(fold),s=S(fold);
      const sweep=(fore?.041:.072)*S(t*1.42-u*2.34+side*.25)
        -kick*.091+flutter.lift*.064+side*attitude*.122+flutter.tuck*(fore?-.084:.09);
      const cs=C(sweep),ss=S(sweep);
      const root=fore?-.091:-.045;
      const z0=(fore?.061:-.059)+.035*S(u*6.1-t*.6)*span;
      // The hindwing terminates in a rounded, flexible tongue of metal.
      const tip=fore?0:u*u*u*u*u;
      const drift=tip*(.122*S(t*1.99+side*.46-u*4.6)-kick*.12+.125*flutter.lift+.047*wind);
      const extension=tip*(.039+.067*S(t*2.07-u*6)+kick*.052+.106*flutter.lift);
      const bead=tip*Math.exp(-((u-.933)**2)*445)*(.056+.02*S(2.8*t+u*3))*Math.min(1,44*(1-u));
      const crown=(fore?.256:.277)*w*(1+.31*C(6.3*u-flow));
      const warp=.076*S(7*u-1.23*flow)*w;
      const lip=(fore?.019:.024)*span*S(19*u+.94*Math.cos(t*.91));
      const tension=flutter.tuck*(fore?.066:.115);
      for(let j=0;j<=V;j++){
        const a=unit[j],v1=a-.5;
        const scallop=lip*(fore?a:1-a);
        const x=X+a*A+scallop*(fore?.55:1)+drift+bead*cos[j];
        const y=Y+a*B-root+scallop*(fore?1:.55)+extension;
        const depth=sin[j]*side;
        const ripples= .016*C(9.2*a+2.6*u+.78*S(4*u-flow))+.001*S(16*a-2.7*u-flow);
        const fluid=.014*S(7.4*a+6.1*u-flow)+.042*S(u*6.6-3.4*a+flow);
        const ridge=depth*(crown+w*(ripples+fluid)+bead+tension*span);
        const z=z0+warp*v1+w*.079*S(a*5.2-4.9*u+flow)+ridge;
        const outward=x*cs-y*ss;
        v[ptr++]=side*(outward*c-z*s);
        v[ptr++]=root+x*ss+y*cs;
        v[ptr++]=outward*s+z*c;
      }
    }
  }
  // Spindle, thorax, head, and a pair of gently curved clubbed antennae.
  body(part,t,kick){
    const {n,first,type,side}=part;
    const {V,scratch:v,cos,sin}=this;
    const {sin:S,cos:C}=Math;
    let ptr=first*(V+1)*3;
    const tail=.036*S(t*1.39)+.04*this.motion.lift-.023*kick;
    for(let i=0;i<=n;i++){
      const u=i/n,l=u*Math.PI,cap=S(l),lat=-C(l);
      let x=0,y,z,r,thickness,ax=1,ay=0;
      if(type==='feeler'){
        const shift=.053*S(2.3*t-u*2.6+side*.48)+.065*kick-.045*this.motion.lift;
        x=side*(.026+.357*u**1.7+shift*u*u);
        y=-.282-.65*u+(.116+.023*S(t*2.36+side*.38))*u*u;
        z=.12+.080*S(u*2.48+1.9*t)-.025*u;
        const dx=side*(.607*u**.7+2*shift*u),dy=-.65+.232*u;
        const length=Math.hypot(dx,dy);
        ax=dy/length;ay=-dx/length;
        r=(.0145-.003*u)+.024*Math.exp(-((u-.943)**2)/.0025);
        if(this.compact)r*=1.31;
        if(i===n)r=0;
        thickness=r;
      }else if(type==='abdomen'){
        x=tail*u*u; y=.302+lat*.36;
        z=.091+.042*lat+.038*lat*lat*S(t*1.7+.7);
        r=cap*(.048-.020*lat+.005*C(6*lat));thickness=r*1.04;
      }else if(type==='thorax'){
        y=-.112+.175*lat;z=.104;
        r=cap*(.084-.007*lat);thickness=r*1.23;
      }else{
        y=-.278+.075*lat;z=.11;
        r=cap*.066;thickness=r*1.04;
      }
      for(let j=0;j<=V;j++){
        v[ptr++]=x+ax*r*cos[j];v[ptr++]=y+ay*r*cos[j];v[ptr++]=z+thickness*sin[j];
      }
    }
  }
  // Retract each flexible strip from its hinge. The hindwings remain
  // extended a little longer before the two drop tips join the centre.
  gather(p) {
    const v=this.scratch,V=this.V;
    const {cos:C,sin:S}=Math;
    const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
    const engulf=1-smooth(p,.308,.451);
    for(const {type,first,n,side} of this.parts){
      const fore=type==='fore',wing=fore||type==='hind';
      const delay=fore?.019:.043;
      const form=wing?smooth(p,.065+delay,.321+delay):0;
      const shrink=smooth(p,.017,.395);
      const cap=fore?.924:.872,dx=fore?.795:.746,dy=fore?-.607:.666;
      let k=first*(V+1)*3;
      for(let i=0;i<=n;i++){
        const u=i/n;
        // Press the flat wing into a rounded bead elongated along its vein.
        // The two bead tips track the four lobes of the growing silver core.
        const lead=smooth(p,.022+.039*u,.44+.05*u);
        const scale=(wing?1-.49*lead:1-.97*shrink)*engulf;
        const s=cap*(.48-.55*C(Math.PI*u));
        const section=S(Math.PI*u);
        const bulb=section*(.299+.134*u),height=section*.338;
        const pull=engulf*form,free=scale*(1-form);
        const curl=wing?side*.084*S(Math.PI*lead):0;
        const c=C(curl),a=S(curl);
        for(let j=0;j<=V;j++){
          const lateral=-this.cos[j]*bulb;
          const x=v[k],y=v[k+1];
          v[k]=free*(x*c-y*a)+pull*side*(dx*s-dy*lateral);
          v[k+1]=free*(x*a+y*c)+pull*(dy*s+dx*lateral);
          v[k+2]=free*v[k+2]+pull*(side*this.sin[j]*height+section*.108);
          k+=3;
        }
      }
    }
  }
  static coreRoll(t,p){return .114*Math.sin(t*.8)+.35*(p-.328)}
  buildWing(t,pointer,dt,scale,turn,kick=0,attitude=0,pose={}){
    const {sin:S,cos:C}=Math;
    this.bend(kick,dt);
    const bridge=pose.bridge||0,lift=pose.lift||0,bank=pose.bank||0;
    this.motion={lift,bank,tuck:Math.sin(Math.PI*Math.min(bridge/.498,1))**2};
    const beat=t*2.58-.89+.53*S(t*1.68-.16)+.33*S(t*.772);
    for(const part of this.parts){
      if(part.type==='fore'||part.type==='hind')this.wing(part,t,beat,attitude);
      else this.body(part,t,kick);
    }
    if(bridge>0)this.gather(bridge);
    const pitch=pose.pitch??(.094+.134*S(t*1.03+.36)-kick*.154+lift*.217);
    const yaw=pose.yaw??(.172*S(t*.878+.292)+.08*S(1.59*t)+attitude*.67+(kick-lift)*.186+.242*bank);
    const roll=pose.roll??(-.088+.137*S(t*.803)+.044*S(t*1.727)-.075*(pose.portrait||0)
      +attitude*.51-.075*lift+.19*this.motion.tuck+.208*bank);
    const match=Math.min(1,Math.max(0,(bridge-.067)/.254));
    const follow=match*match*(3-2*match);
    const ax=pitch+(.112*S(1.26*t)-pitch)*follow;
    const ay=yaw+(.082*S(1.48*t)-yaw)*follow;
    const az=roll+(MorphoForm.coreRoll(t,bridge)-roll)*follow;
    const cy=C(ay),sy=S(ay),cx=C(ax),sx=S(ax),ct=C(az),st=S(az);
    let a=ct*cy-st*sx*sy,b=-st*cx,c=ct*sy+st*sx*cy;
    let d=st*cy+ct*sx*sy,e=ct*cx,f=st*sy-ct*sx*cy;
    let g=-cx*sy,h=sx,l=cx*cy;
    if(turn){
      const [i,j,k,w]=turn;
      const A=1-2*(j*j+k*k),B=2*(i*j-k*w),C1=2*(i*k+j*w);
      const D=2*(i*j+k*w),E=1-2*(i*i+k*k),F=2*(j*k-i*w);
      const G=2*(i*k-j*w),H=2*(j*k+i*w),L=1-2*(i*i+j*j);
      [a,d,g]=[A*a+B*d+C1*g,D*a+E*d+F*g,G*a+H*d+L*g];
      [b,e,h]=[A*b+B*e+C1*h,D*b+E*e+F*h,G*b+H*e+L*h];
      [c,f,l]=[A*c+B*f+C1*l,D*c+E*f+F*l,G*c+H*f+L*l];
    }
    const {view:P,scratch:Q}=this;
    let left=10,top=10,right=-10,bottom=-10;
    for(let k=0;k<this.count*3;k+=3){
      const X=Q[k],Y=Q[k+1],Z=Q[k+2];
      const x=a*X+b*Y+c*Z,y=d*X+e*Y+f*Z,z=g*X+h*Y+l*Z;
      P[k]=x;P[k+1]=y;P[k+2]=z;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    Object.assign(this.box,{x:(left+right)*.5,y:(top+bottom)*.5,width:right-left,height:bottom-top});
    this.press(pointer,dt,scale);
    this.wingNormals();
  }
  wingNormals(){
    const {view:P,normal:N,V}=this,step=3*(V+1);
    for(const {first,n} of this.parts){
      for(let u=0;u<=n;u++){
        let k=(first+u)*step,prev=k-(u?step:0),next=k+(u===n?0:step);
        for(let j=0;j<=V;j++,k+=3,prev+=3,next+=3){
          const q=u===0?next:u===n?prev:k;
          const left=q+(j===0?(V-1)*3:-3);
          const right=q+(j===V?-(V-1)*3:3);
          const dx=P[next]-P[prev],dy=P[next+1]-P[prev+1],dz=P[next+2]-P[prev+2];
          const ex=P[right]-P[left],ey=P[right+1]-P[left+1],ez=P[right+2]-P[left+2];
          const x=dy*ez-dz*ey,y=dz*ex-dx*ez,z=dx*ey-dy*ex;
          const inv=1/Math.sqrt(x*x+y*y+z*z+1e-18);
          N[k]=x*inv;N[k+1]=y*inv;N[k+2]=z*inv;
        }
      }
    }
  }
}