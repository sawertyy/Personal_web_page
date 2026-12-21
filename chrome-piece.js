'use strict';
const metalStudies=[
  {slug:'mobius',en:'Möbius',zh:'莫比乌斯环',time:0},
  {slug:'star',en:'Star',zh:'四角星',time:12.9},
  {slug:'loop',en:'Loop',zh:'扭环',time:24.45}
];
const MORPHO=metalStudies.length;
const printTimes=[...metalStudies.map(s=>s.time),0];
const printLinks=metalStudies.map(s=>'#chrome/'+s.slug);
const formNames=english=>metalStudies.map(s=>english?s.en:s.zh);
class ChromePiece {
  constructor(host) {
    this.host=host;
    this.canvas=host.querySelector('#metal');
    // The metal studies retain their existing link order, with Morpho after the metal indices.
    this.buttons=[...host.querySelectorAll('.first .forms button:not(.morpho-choice)'),host.querySelector('.first .morpho-choice')];
    this.pause=host.querySelector('#freeze');
    this.number=host.querySelector('.edition sup');
    this.ink=surfaceFor(this.canvas);
    this.canvas=this.ink.canvas;
    this.reduce=matchMedia('(prefers-reduced-motion: reduce)');
    this.paused=this.reduce.matches;
    this.visible=false;
    this.dirty=true;
    this.raf=0;
    this.scale=0;
    this.time=0;
    this.age=0;
    this.index=MORPHO;
    this.weights=this.buttons.map((_,i)=>Number(i===MORPHO));
    this.attitude=this.kick=this.loft=this.liftSpeed=this.followY=0;
    this.travel=this.flowSpeed=this.wingScale=this.metalScale=0;
    this.alloy=this.unit(0);
    this.transition=this.shapeChange=null;
    this.tapTime=this.idleTime=-20;
    this.tapSide=-.62;
    this.bank=0;
    this.turn=[0,0,0,1];
    this.speedX=this.speedY=0;
    this.rest=null;
    this.drag=null;
    this.pointer=null;
    this.lastInput=-20;
    this.lastTime=null;
    this.frame=now=>this.tick(now);
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(this.canvas);
    // Some embedded Chromium frames update matches without dispatching change.
    // Only follow actual preference changes so manual playback still works.
    this.lastMotionSetting=this.reduce.matches;
    this.syncMotion=()=>{
      const now=this.reduce.matches;
      if(this.lastMotionSetting===now)return;
      this.lastMotionSetting=now;
      this.setPaused(now);
    };
    this.reduce.addEventListener('change',this.syncMotion);
    window.addEventListener('focus',this.syncMotion);
    document.addEventListener('visibilitychange',()=>this.sync());
    window.addEventListener('pageshow',()=>this.sync());
    window.addEventListener('resize',()=>this.resize());
    document.fonts.load('700 13px Geist').then(()=>{
      this.fontReady=true;
      if(this.ink.cols)this.ink.atlas();
      this.queue();
    }).catch(()=>{});
    this.buttons.forEach((el,i)=>el.addEventListener('click',()=>this.select(i)));
    this.pause.addEventListener('click',()=>this.setPaused(!this.paused));
    this.bindInput();
  }
  language(english) {
    this.en=english;
    const text=(en,zh)=>english?en:zh;
    this.host.querySelector('.forms').setAttribute('aria-label',text('Choose a shape','选择形态'));
    this.labels=[...formNames(english),text('Morpho','液态蝴蝶')];
    this.buttons.forEach((el,i)=>el.setAttribute('aria-label',this.labels[i]));
    this.reflect();
  }
  reflect(){
    if(!this.labels)return;
    this.buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===this.index)));
    const wings=this.index===MORPHO;
    this.host.classList.toggle('morpho',wings);
    this.number.textContent=wings?'':'0'+(this.index+1);

    this.host.setAttribute('aria-label',this.labels[this.index]);
    const verb=this.paused?(this.en?'Play motion':'播放动效'):(this.en?'Pause motion':'暂停动效');
    this.pause.setAttribute('aria-label',verb);
    this.pause.title=verb;
    this.pause.classList.toggle('paused',this.paused);
    this.canvas.setAttribute('aria-label',wings?
      (this.en?'Morpho · Flutter':'液态蝴蝶 · 振翅'):this.labels[this.index]+(this.en?' · Next shape':' · 切换形态'));
  }
  setPaused(value){
    this.paused=value;
    this.speedX=this.speedY=0;
    this.pointer=null;
    this.lastTime=null;
    if(!this.paused)this.age=0;
    if(this.reduce.matches&&this.paused)this.settle(this.index);
    this.reflect();
    this.queue();
  }
  openPrint(index){
    if(!Number.isInteger(index)||index<0||index>MORPHO)return;
    this.time=printTimes[index];
    this.lastTime=null;
    this.select(index,true);
  }
  select(index,instant=false) {
    if(!Number.isInteger(index)||index<0||index>MORPHO)return;
    if(index===this.index&&!this.paused&&!instant){
      if(index===MORPHO)this.flutter();
      return;
    }
    this.index=index;
    this.age=0;
    if(instant||this.paused){
      this.settle(index);
    }else{
      // Never take a screenshot or reset the orientation when leaving the
      // wings. The same travel variable runs backwards after another tap.
      if(index!==MORPHO){
        if(this.travel<.452){
          this.alloy=this.unit(index);
          this.shapeChange=null;
        }else{
          const duration=1.06+.5*Math.sqrt(Math.max(0,1-this.alloy[index]));
          this.shapeChange={start:this.time,duration,from:this.alloy.slice(),goal:index};
        }
      }
      // An active wingbeat follows through even when it becomes a double tap.
      this.transition=true;
    }
    this.reflect();
    this.queue();
  }
  unit(i){return metalStudies.map((_,k)=>Number(k===i))}
  settle(index){
    this.travel=Number(index!==MORPHO);
    this.flowSpeed=0;
    this.transition=this.shapeChange=null;
    this.alloy=this.unit(index===MORPHO?0:index);
    this.turn=[0,0,0,1];this.rest=null;this.lastInput=-20;
    this.speedX=this.speedY=this.kick=this.attitude=this.loft=this.liftSpeed=this.followY=0;
    this.tapTime=this.idleTime=-20;
    this.bank=0;
    this.tapSide=-.62;
    this.pointer=this.drag=null;
    this.morphoMesh?.resetTouch();this.morphoMesh?.resetFlex();
    this.chromeMesh?.resetTouch();
    this.weights=this.buttons.map((_,i)=>Number(i===index));
    this.metalScale=this.wingScale=this.scale=0;
    if(this.w)this.pickMesh();
  }
  static smooth(x,a,b){
    const v=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return v*v*(3-2*v);
  }
  morph(dt){
    if(!this.transition||this.paused)return;
    const goal=Number(this.index!==MORPHO);
    if(this.travel!==goal){
      // Spend a few extra frames at the wing/core contact and again as
      // the aperture opens. Look ahead by one response time, in either
      // direction, to avoid shifting the slow section when reversing.
      const ahead=this.travel+this.flowSpeed*.052;
      const contact=Math.exp(-(((ahead-.232)/.174)**2));
      const rim=Math.exp(-(((ahead-.835)/.122)**2));
      const wanted=(goal?1:-1)*(.98-.411*contact-.33*rim);
      const ease=1-Math.exp(-dt/.052);
      // Integrate velocity over the actual frame time, including a reversal.
      const next=this.travel+wanted*dt+(this.flowSpeed-wanted)*.052*ease;
      this.flowSpeed+=(wanted-this.flowSpeed)*ease;
      this.travel=Math.max(0,Math.min(1,next));
      if(this.travel===0||this.travel===1)this.flowSpeed=0;
    }
    if(this.shapeChange){
      const {from,duration,start,goal:shape}=this.shapeChange;
      const s=ChromePiece.smooth(this.time-start,0,duration);
      for(let i=0;i<this.alloy.length;i++)this.alloy[i]=from[i]*(1-s)+Number(i===shape)*s;
      if(s===1||this.travel<.452){
        if(s===1)this.alloy=this.unit(shape);
        this.shapeChange=null;
      }
    }
    const f=ChromePiece.smooth(this.travel,0,1);
    for(let i=0;i<this.alloy.length;i++)this.weights[i]=this.alloy[i]*f;
    this.weights[MORPHO]=1-f;
    if(this.travel===goal&&!this.shapeChange){
      this.transition=null;
      if(!goal){this.chromeMesh?.resetTouch();this.metalScale=0}
      else{this.morphoMesh?.resetTouch();this.morphoMesh?.resetFlex();this.wingScale=0}
    }
  }
  next(){this.select((this.index+1)%this.buttons.length)}
  flutter(point){
    if(this.paused||this.index!==MORPHO||this.time-this.tapTime<.354)return;
    const x=point?Math.max(-1,Math.min(1,2*point.x/this.w-1)):0;
    this.tapSide=Math.abs(x)<.13?(this.tapSide<0?.62:-.62):Math.sign(x)*(.42+.58*Math.abs(x));
    this.tapTime=this.time;
    this.age=0;
    this.queue();
  }
  pickMesh(){
    const mini=this.w<550;
    if(this.travel<.455&&!this.morphoMesh)this.morphoMesh=new MorphoForm(mini);
    if(this.travel>.019&&!this.chromeMesh)this.chromeMesh=mini?new ChromeForm(120,48):new ChromeForm(160,64);
    this.mesh=this.travel<.307?this.morphoMesh:this.chromeMesh;
  }
  setVisible(on){
    this.visible=on;
    this.sync();
  }
  sync(){
    if(!this.visible||document.hidden){
      cancelAnimationFrame(this.raf);
      this.raf=0;
      this.lastTime=null;
      this.pointer=null;
      this.drag=null;
      this.canvas.style.removeProperty('cursor');
      this.morphoMesh?.resetTouch();
      this.chromeMesh?.resetTouch();
      return;
    }
    this.resize();
  }
  resize(){
    this.dirty=true;
    this.queue();
  }
  size(){
    const rect=this.canvas.getBoundingClientRect();
    if(rect.width<2||rect.height<2)return false;
    const ratio=Math.min(devicePixelRatio||1,3,2048/rect.width,1728/rect.height);
    const css=getComputedStyle(this.host);
    const ink=css.getPropertyValue('--ink').trim(),paper=css.getPropertyValue('--paper').trim();
    const key=[rect.width,rect.height,ratio,ink,paper].join('/');
    if(key!==this.key){
      this.key=key;
      this.w=rect.width;this.h=rect.height;
      this.ink.resize(this.w,this.h,ratio,ink,paper);
      this.chromeMesh=this.morphoMesh=null;
      this.wingScale=this.metalScale=0;
      this.pickMesh();
      this.scale=0;
      this.pointer=null;
      this.drag=null;
    }
    this.dirty=false;
    return true;
  }
  queue(){
    if(this.visible&&!document.hidden&&!this.raf)this.raf=requestAnimationFrame(this.frame);
  }
  tick(now) {
    this.raf=0;
    if(!this.visible||document.hidden)return;
    this.syncMotion();
    if(this.dirty&&!this.size())return;
    if(!this.paused&&this.lastTime!=null&&now-this.lastTime<14){this.queue();return}
    if(!this.paused&&this.lastTime!==null&&!this.drag&&!this.seamMoved)this.ink.assess?.(now-this.lastTime);
    const dt=this.paused||this.lastTime==null?0:Math.min(.06,(now-this.lastTime)*.001);
    this.lastTime=now;
    this.advance(dt);
    this.render(dt);
    if(!this.paused)this.queue();
  }
  // The viewer turns the piece in screen space. Store the full orientation
  // so that long drags, fast flicks and the automatic return never flip.
  spin(ax,ay){
    const angle=Math.hypot(ax,ay);
    if(angle<1e-8)return;
    const s=Math.sin(angle*.5)/angle,c=Math.cos(angle*.5);
    const i=s*ax,j=s*ay,[x,y,z,w]=this.turn;
    const X=c*x+i*w+j*z,Y=c*y+j*w-i*z,Z=c*z+i*y-j*x,W=c*w-i*x-j*y;
    const length=Math.hypot(X,Y,Z,W);
    this.turn=[X/length,Y/length,Z/length,W/length];
  }
  unwind(from,t){
    if(!from)return;
    const [x,y,z,w]=from;
    const angle=Math.acos(Math.min(1,Math.abs(w)));
    if(angle<1e-6||t>=1){this.turn=[0,0,0,1];return}
    const remain=angle*(1-t);
    const m=(w<0?-1:1)*Math.sin(remain)/Math.sin(angle);
    this.turn=[x*m,y*m,z*m,Math.cos(remain)];
  }
  advance(dt){
    this.time+=dt;
    // Ease back to free flight when a song is paused. Never advance a frozen print.
    if(dt&&(this.sound||this.musicLift||this.musicLight)){
      const lift=this.sound?.lift||0,light=this.sound?.light||0;
      this.musicLift=(this.musicLift||0)+(lift-(this.musicLift||0))*(1-Math.exp(-dt*(lift>this.musicLift?19:7)));
      this.musicLight=(this.musicLight||0)+(light-(this.musicLight||0))*(1-Math.exp(-dt*6));
      if(!this.sound&&this.musicLift<.0001&&this.musicLight<.0001)this.musicLift=this.musicLight=0;
    }
    if(!this.drag)this.age+=dt;
    // Each study stays selected until the next explicit gesture.
    this.morph(dt);
    if(this.travel<.455&&dt){
      const p=this.pointer,active=p&&this.drag?.axis!=='turn';
      const aimX=active?Math.max(-1,Math.min(1,(p.x/this.w-.5)*2)):0;
      const aimY=active?Math.max(-1,Math.min(1,(p.y/this.h-.5)*2)):0;
      const target=1-Math.exp(-dt*4.5);
      this.attitude+=(aimX*.16-this.attitude)*target;
      this.followY+=(aimY-this.followY)*target;
      // The quick upward excursion is a response to the stroke, delayed
      // behind the wing angle. The body floats down during the next glide.
      const elapsed=this.time-this.tapTime;
      const beat=this.age+.22*Math.sin(this.age*.683);
      const phase=beat%5.73-2.52;
      if(!this.drag&&this.travel===0&&phase>=0&&phase<.13&&this.time-this.idleTime>1)
        this.idleTime=this.time-phase;
      const idle=this.time-this.idleTime;
      MorphoForm.stroke(this,dt,elapsed,idle);
    }else if(this.travel>=.455){
      this.loft=this.liftSpeed=this.kick=this.attitude=this.followY=this.bank=0;
      this.tapTime=this.idleTime=-20;
      if(this.morphoMesh?.bent)this.morphoMesh.resetFlex();
    }
    if(!this.drag){
      const damp=Math.exp(-3.4*dt);
      this.spin(this.speedX*(1-damp)/3.4,this.speedY*(1-damp)/3.4);
      this.speedX*=damp;
      this.speedY*=damp;
      const idle=this.time-this.lastInput;
      // Damping and return belong to the viewer's hand. A shape change never
      // pauses this clock, even if the user selects twice during a return.
      if(idle>2.6 && this.lastInput>=0){
        if(!this.rest)this.rest=this.turn.slice();
        const k=Math.min(1,(idle-2.6)/2.35);
        this.unwind(this.rest,k*k*(3-2*k));
        if(k===1){this.rest=null;this.lastInput=-20;this.speedX=this.speedY=0}
      }
    }
  }
  static pose(weights,t,w,h,core=0){
    const [r,s,l]=weights;
    const {sin:S,cos:C}=Math;
    const portrait=Math.max(0,Math.min(1,(1.18-w/h)/.60));
    const pitch=r*(1.54+.115*S(t*.46)) + s*(.12+.33*S(t*.54)) + l*(.43+.29*C(t*.46)) +core*(.38*S(t*.61));
    const yaw=r*(.015+.172*C(t*.46)) + s*(-.14+.43*S(t*.39)) + l*(.43*S(t*.61)) +core*(.6*C(t*.52));
    const tilt=r*(-.23-portrait*.51-.12*C(t*.48))+s*(.155+.24*S(t*.50))+l*(.58+.52*C(t*.53))+core*(.68*S(t*.48));
    return {pitch,yaw,tilt,portrait};
  }
  wings(dt,p) {
    const {w,h,time:t,kick,turn,attitude,loft,bank}=this;
    const mesh=this.morphoMesh;
    const portrait=Math.max(0,Math.min(1,(1.18-w/h)/.60));
    const point=this.paused||p>.31?null:this.pointer;
    const nominal=Math.min(w/(3.374-.138*portrait),h/2.613);
    // Pass musical accents through the same flexible joints used by a tap.
    // Leave room for a deliberate wingbeat or a change of shape.
    const accent=(this.musicLift||0)*(1-ChromePiece.smooth(p,0,.26))*Math.max(0,1-kick*1.2);
    mesh.buildWing(t,point,dt,this.wingScale||nominal,turn,kick+accent,attitude,{portrait,bridge:p,lift:loft+accent*.43,bank});
    const b=mesh.box;
    const {sin:S,cos:C}=Math;
    const zoom=1+.018*S(.91*t)+.023*loft+.032*S(p*Math.PI);
    const goal=nominal*zoom;
    const safe=Math.min((w-3.6*this.ink.dx)/b.width,(h-3.4*this.ink.dy)/b.height);
    if(!this.wingScale)this.wingScale=goal;
    else this.wingScale+=(goal-this.wingScale)*(1-Math.exp(-dt*6.8));
    const scale=this.wingScale=Math.min(safe,this.wingScale);
    // Keep the body on a flight path. Bounding the whole projected mesh,
    // rather than just its centre, keeps the tips clear of the margins.
    const swing=.126*S(.87*t)+.046*S(1.63*t+.15)+attitude*.88+bank*.21;
    const bob=.055*C(2.64*t+.2)+.044*S(1.11*t-.46)+.114*kick-.329*loft+.078*this.followY-.079*bank*bank;
    const drift=1-ChromePiece.smooth(p,.06,.52);
    const freeX=Math.max(.001,(w-b.width*scale)*.5-this.ink.dx*1.35);
    const freeY=Math.max(.001,(h-b.height*scale)*.5-this.ink.dy*1.26);
    const dx=freeX*Math.tanh(scale*(swing+b.x*.46)*drift/freeX);
    const dy=freeY*Math.tanh(scale*(bob+(b.y-.068)*.39)*drift/freeY);
    return {mesh,scale,x:w*.5-b.x*scale+dx,y:h*.5-b.y*scale+dy};
  }
  metal(dt,p){
    const {w,h,time:t,turn}=this,mesh=this.chromeMesh;
    const grow=Math.sin(1.570796327*Math.min(1,(p-.019)/.438))**1.414;
    const reveal=ChromePiece.smooth(p,.452,1);
    const core=1-reveal;
    const petals=1-ChromePiece.smooth(p,.224,.516);
    const weights=this.alloy.map(v=>v*reveal);
    const {pitch,yaw,tilt,portrait}=ChromePiece.pose(weights,t,w,h,core);
    const point=this.paused||p<.45?null:this.pointer;
    const roll=tilt*reveal+core*MorphoForm.coreRoll(t,p);
    const posePitch=pitch*reveal+core*.112*Math.sin(1.26*t);
    const poseYaw=yaw*reveal+core*.082*Math.sin(1.48*t);
    const unit=Math.min(w/(3.374-.138*portrait),h/2.613);
    mesh.build(weights,t+1.25,posePitch,poseYaw,roll,point,dt,this.metalScale||unit,turn,core,petals);
    const box=mesh.box;
    const fit=Math.min(w/box.width,h/box.height);
    const lift=Math.min(6,h*.01)*reveal;
    const safe=Math.min(fit*.98,(w-2.55*this.ink.dx)/box.width,(h-2.55*this.ink.dy-2*lift)/box.height);
    const goal=fit*(.91+.035*portrait)*reveal+unit*core*.984;
    if(!this.metalScale)this.metalScale=goal;
    else this.metalScale+=(goal-this.metalScale)*(1-Math.exp(-dt*(5+core*9)));
    this.metalScale=Math.min(safe,this.metalScale);
    const scale=this.metalScale*Math.max(.001,grow);
    return {mesh,scale,x:w*.5-box.x*scale,y:h*.5+lift*Math.sin(t*.77)-box.y*scale};
  }
  render(dt){
    const p=this.travel;
    this.pickMesh();
    const wings=p<.455?this.wings(dt,p):null;
    const metal=p>.019?this.metal(dt,p):null;
    const body=p<.307?wings:metal;
    this.scale=body.scale;
    const lightTime=this.time+(this.musicLight||0);
    if(wings&&metal){
      const softness=.392*ChromePiece.smooth(p,.035,.215)*(1-ChromePiece.smooth(p,.362,.45));
      this.ink.join(wings,metal,lightTime,softness);
    }else this.ink.draw(body.mesh,body.scale,body.x,body.y,lightTime);
  }

  bindInput(){
    const el=this.canvas;
    let lastTap=null,lastTouch=-Infinity,lastDrag=-Infinity;
    const point=e=>{
      const rect=el.getBoundingClientRect();
      return {x:e.clientX-rect.left,y:e.clientY-rect.top};
    };
    const clamp=v=>Math.max(-5.2,Math.min(5.2,v));
    const touch=e=>e.pointerType==='touch';
    el.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||!this.visible)return;
      const p=point(e);
      this.rest=null;
      this.drag={id:e.pointerId,base:p,last:p,stamp:e.timeStamp,down:e.timeStamp,axis:null};
      this.pointer={...p,down:true};
      this.speedX=this.speedY=0;
      this.lastInput=this.time;
      this.age=0;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove',e=>{
      if(!e.isPrimary||!this.visible)return;
      const p=point(e),drag=this.drag;
      if(!drag){
        if(!touch(e)&&!this.paused)this.pointer=p;
        return;
      }
      if(drag.id!==e.pointerId)return;
      const x=p.x-drag.base.x,y=p.y-drag.base.y;
      if(!drag.axis){
        if(Math.hypot(x,y)<5)return;
        drag.axis=touch(e)&&Math.abs(y)>Math.abs(x)*1.12?'scroll':'turn';
      }
      if(drag.axis==='scroll'){this.pointer=null;return}
      this.pointer={...p,down:true};
      const factor=(this.index===MORPHO?2.69:3.35)/Math.max(260,Math.min(this.w,this.h));
      const dt=Math.max(.008,(e.timeStamp-drag.stamp)/1000);
      const dx=(p.x-drag.last.x)*factor,dy=(p.y-drag.last.y)*factor;
      this.spin(-dy,dx);
      this.speedX=.55*this.speedX+.45*clamp(-dy/dt);
      this.speedY=.55*this.speedY+.45*clamp(dx/dt);
      drag.last=p;drag.stamp=e.timeStamp;
      this.lastInput=this.time;
      this.queue();
    });
    el.addEventListener('pointerleave',()=>{if(!this.drag)this.pointer=null});
    const release=e=>{
      const drag=this.drag;
      if(!drag||drag.id!==e.pointerId)return;
      this.drag=null;
      this.pointer=null;
      this.lastInput=this.time;
      if(e.type!=='pointerup'||this.paused||e.timeStamp-drag.stamp>95)this.speedX=this.speedY=0;
      if(e.type==='pointerup'&&!drag.axis&&e.timeStamp-drag.down<360)this.flutter(point(e));
      if(touch(e))lastTouch=e.timeStamp;
      if(drag.axis)lastDrag=e.timeStamp;
      if(e.type==='pointerup'&&touch(e)&&!drag.axis&&e.timeStamp-drag.down<340){
        const p=point(e);
        if(lastTap&&e.timeStamp-lastTap.t<360&&Math.hypot(lastTap.x-p.x,lastTap.y-p.y)<32){
          lastTap=null;
          this.next();
        }else lastTap={...p,t:e.timeStamp};
      }else lastTap=null;
    };
    for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,release);
    el.addEventListener('dblclick',e=>{
      if(touch(e)||e.sourceCapabilities?.firesTouchEvents||
         e.timeStamp-lastTouch<420||e.timeStamp-lastDrag<260)return;
      e.preventDefault();this.next();
    });
    // Screen reader activation synthesizes a click without a mouse down.
    el.addEventListener('click',e=>{if(e.detail===0)this.index===MORPHO?this.flutter():this.next()});
    el.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      if(['Enter',' ','ArrowRight','ArrowLeft'].includes(e.key)){
        e.preventDefault();
        if(e.key===' '&&this.index===MORPHO)this.flutter();
        else if(e.key==='ArrowLeft')this.select((this.index+this.buttons.length-1)%this.buttons.length);
        else this.next();
      }
    });
  }
}
