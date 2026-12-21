'use strict';
// The site owns navigation, language, music and visibility. The print owns
// pointer tracking and its two synchronised, non-interactive colour passes.
function createSculpture(host){
const $=sel=>host.querySelector(sel);
const split={x:.5,drift:true,lastX:NaN,hover:false};
const rail=$('#rail'),first=$('.skin.first');
const views=[first];
for(const cls of ['paper','mirror']){
 const copy=first.cloneNode(true);copy.className='skin '+cls;copy.setAttribute('aria-hidden','true');copy.inert=true;
 for(const e of copy.querySelectorAll('[id]'))e.removeAttribute('id');
 first.after(copy);views.push(copy);
}
const inAll=(query,cb)=>views.forEach(s=>cb(s.querySelector(query)));
let inspect=false,en=true,localTag=null,hideTag=0,hand=null,probe=null;
let activeFig=MORPHO,captionUntil=2.35;
const gallery=['Morpho',...formNames(true)];
const cn=['液态蝴蝶',...formNames(false)];
const labelMenu=[
 [['Forewing','前翅'],['Hindwing','后翅'],['Antenna','触角'],['Body','蝶身']],
 [['Half twist','半扭转'],['Fold','折面'],['Edge','带边']],
 [['Point','星角'],['Ridge','棱线'],['Centre','星心']],
 [['Crest','波峰'],['Bend','弯折'],['Rim','环面']]
];
function textIn(q,t){inAll(q,e=>{if(e&&e.textContent!==t)e.textContent=t})}
function terms(a){
 const idx=(a.index+1)%gallery.length;
 const name=en?gallery[idx].toUpperCase():cn[idx];
 for(const v of views){
  const q=x=>v.querySelector(x);
  q('.edition span').textContent=name;
  const study=location.hash==='#morpho'||printLinks.includes(location.hash);
  const edition=q('.edition');
  if(study){
    edition.href='#/demos';
    edition.removeAttribute('aria-hidden');
    edition.title=t('返回个人作品','Back to portfolio');
    edition.setAttribute('aria-label',edition.title);
  }else{
    edition.setAttribute('aria-hidden','true');
    for(const attr of ['href','aria-label','title'])edition.removeAttribute(attr);
  }
  q('.edition .slot')?.remove();
  if(idx>0){
   const svg=q('.forms').children[idx].firstElementChild.cloneNode(true);
   svg.classList.add('slot');svg.setAttribute('fill','currentColor');q('.edition').prepend(svg);
  }
  q('.figure').textContent='FIG. 0'+(1+idx)+' / 0'+gallery.length;
  q('.locale').textContent=en?'中文':'EN';
  q('.locale').lang=en?'zh-CN':'en';
  q('.locale').setAttribute('aria-label',en?'切换至中文':'Switch to English');
  q('.inspect').setAttribute('aria-pressed',inspect);
  q('.inspect').title=en?(inspect?'Hide labels':'Pin labels'):(inspect?'关闭标注':'固定标注');
  q('.inspect').setAttribute('aria-label',q('.inspect').title);
  q('.freeze').classList.toggle('paused',a.paused);
  q('.motto-hero').innerHTML=en?'Rationality builds the structure.<br>Sensitivity finds the beauty.':'理性构建秩序，<br>感性发现美。';
  q('.mode-right').textContent=en?(host.clientWidth>330?'LIQUID CHROME':'CHROME'):'液态金属';
  Array.from(q('.forms').children).forEach((b,i)=>{
   b.setAttribute('aria-pressed',i===idx);
   b.title=en?gallery[i]:cn[i];
  });
 }
 $('#metalGuide').textContent=(idx===0?(en?'Tap a wing or press Space to flutter. ':'轻点或按空格振翅。'):'')+
    (en?'Drag the shape to turn it. Drag the seam to compare materials. Use the left and right arrows to switch shapes. Scroll down to enter.':'横拖旋转，拖动分界线切换材质，左右键切换形态。下滑进入主页。');
 first.querySelector('.dive').title=en?'Explore the index':'进入主页';
 rail.setAttribute('aria-label',en?'ASCII share. Double-click to centre.':'字符区域占比。双击分界线可复位。');
 rail.title=en?'Drag the seam · Double-click to centre':'拖动分界线，双击复位';
 updateSplit(a,true);
}
// Some touch browsers suppress the first click after a horizontal drag.
let finger=null,lastAction=null,actionAt=-1e6;
first.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'||!e.isPrimary){finger=null;lastAction=null;return}
 const b=e.target.closest('button');
 if(b)finger={b,id:e.pointerId,x:e.clientX,y:e.clientY};
},true);
first.addEventListener('pointercancel',()=>{finger=null},true);
first.addEventListener('pointerup',e=>{
 const f=finger;
 if(!f||e.pointerId!==f.id)return;
 finger=null;
 if(Math.hypot(e.clientX-f.x,e.clientY-f.y)>11||!f.b.contains(document.elementFromPoint(e.clientX,e.clientY)))return;
 lastAction=f.b;actionAt=performance.now();
 f.b.click();
},true);
first.addEventListener('click',e=>{
 if(lastAction&&e.isTrusted&&e.detail!==0&&e.target.closest('button')===lastAction&&
  performance.now()-actionAt<560){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
let keyboardFocus=true;
window.addEventListener('keydown',()=>{keyboardFocus=true},true);
window.addEventListener('pointerdown',()=>{keyboardFocus=false},true);
const controls=first.querySelectorAll('button,a');
controls.forEach((e,i)=>{
 const twins=views.slice(1).map(v=>v.querySelectorAll('button,a')[i]);
 const mark=(s,flag)=>[e,...twins].forEach(b=>b.toggleAttribute(s,flag));
 e.addEventListener('pointerenter',()=>mark('data-over',true));
 e.addEventListener('pointerleave',()=>mark('data-over',false));
 e.addEventListener('pointercancel',()=>mark('data-over',false));
 e.addEventListener('pointerdown',()=>mark('data-focus',false));
 e.addEventListener('focus',()=>mark('data-focus',keyboardFocus&&e.matches(':focus-visible')));
 e.addEventListener('blur',()=>mark('data-focus',false));
});
function updateSplit(a,force=false){
 const rect=a.layoutBox;if(!rect)return;
 const margin=rect.w<420?22:30;
 const x=Math.round(margin+(rect.w-2*margin)*split.x);
 if(!force&&x===split.lastX)return;
 split.lastX=x;
 const cut=(x-rect.cx)/a.w;
 host.style.setProperty('--split',x+'px');
 a.ink.cut=cut;
 const percent=Math.round(100*split.x);
 rail.setAttribute('aria-valuenow',String(percent));
 rail.setAttribute('aria-valuetext',en?percent+'% ASCII, '+(100-percent)+'% liquid chrome':'字符 '+percent+'%，液态金属 '+(100-percent)+'%');
 host.classList.toggle('nearLeft',rect.w<=700&&x<rect.margin+85);
 host.classList.toggle('nearRight',rect.w<=700&&x>rect.w-rect.margin-(rect.w>330&&en?135:97));
 host.classList.toggle('nearTitle',x<rect.margin+127||x>rect.w-rect.margin-28);
 textIn('.mode-right',en?(rect.w>330?'LIQUID CHROME':'CHROME'):'液态金属');
 if(force&&a.visible&&a.ink.ready&&!a.dirty)a.ink.paint();
}
function setSplit(pos,drift=false){
 split.x=Math.min(1,Math.max(0,pos));split.drift=drift;
 updateSplit(art,true);
}
function measure(a){
 const r=host.getBoundingClientRect(),c=a.canvas.getBoundingClientRect(),f=$('.first .marks').getBoundingClientRect();
 a.layoutBox={w:r.width,h:r.height,cx:c.left-r.left,cy:c.top-r.top,margin:f.left-r.left,
  fx:f.left-c.left,fy:f.top-c.top,fw:f.width,fh:f.height};
 split.lastX=NaN;
}
function hit(a,point){
 const m=a.mesh,p=m.projected,z=m.view;
 let best=1e9,k=0,score=1e9;
 const smooth=a.w<520?25:18;
 for(let i=0;i<m.count;i+=2){
  const x=p[2*i]-point.x,y=p[2*i+1]-point.y;
  const d=x*x+y*y;
  if(d<smooth*smooth){
   const s=d*.4-z[3*i+2]*smooth;
   if(s<score){score=s;best=d;k=i}
  }
 }
 if(best>smooth*smooth)return null;
 return {m,k};
}
function locate(a,index,target){
 const m=a.mesh,p=m.projected;
 let k=target?.m===m?target.k:-1,zone=0;
 if(!index){
  if(!m.parts)return;
  if(k<0){
   const f=m.parts.find(p=>p.type==='fore'&&p.side===1);
   k=(f.first+Math.floor(f.n*.7))*(m.V+1)+Math.round(m.V*.7);
  }
  const u=Math.floor(k/(m.V+1));
  const part=m.parts.find(p=>u>=p.first&&u<=p.first+p.n);
  zone=({fore:0,hind:1,feeler:2})[part?.type]??3;
 }else{
  if(k<0){
    const anchor=[[],[.085,.712],[0,.596],[.919,.658]][index];
    k=Math.floor(m.U*anchor[0])*(m.V+1)+Math.floor(m.V*anchor[1]);
  }
  const u=Math.floor(k/(m.V+1))/m.U,v=k%(m.V+1)/m.V;
  if(index===1)zone=v<.18||v>.82?2:(u>.18&&u<.44||u>.64&&u<.92)?0:1;
  if(index===2)zone=Math.sin(Math.PI*v)<.32?2:Math.abs(Math.sin(Math.PI*4*u))<.44?0:1;
  if(index===3)zone=v<.18||v>.82?2:m.view[k*3+2]>.27?0:1;
 }
 if(!target&&index===3)zone=1;
 return {x:p[2*k],y:p[2*k+1],zone};
}
const currentPart=$('#currentPart');
const notes=views.slice(1).map(el=>{
 const root=el.querySelector('.notations');
 return {root,curve:root.querySelector('path'),end:root.querySelector('circle'),label:root.querySelector('span')}
});
function label(a){
 if(!a.layoutBox||!a.mesh||!a.visible)return;
 const index=(a.index+1)%gallery.length;
 const hovering=probe&&probe.m===a.mesh?probe:null;
 const pulse=!a.paused&&!a.reduce.matches&&a.time<captionUntil;
 const active=!hand&&!a.drag&&!a.transition&&(inspect||hovering||pulse||(localTag&&performance.now()<hideTag));
 const pt=active?locate(a,index,hovering||localTag):null;
 if(!pt){
  if(!inspect&&currentPart.textContent)currentPart.textContent='';
  for(const it of notes)it.root.classList.remove('active');
  host.classList.remove('hideFig','smallLabel');
  return;
 }
 const {fx,fy,fw,fh,w}=a.layoutBox;
 const x=Math.round(pt.x-fx),y=Math.round(pt.y-fy),left=x<fw/2;
 const compact=w<=1120;
 const start=compact?(w<700?23:30):fw*.033;
 const tx=left?start:fw-start;
 const len=compact?(w<370?84:111):Math.min(134,fw*.115);
 let endY=compact?10:Math.round(y>fh*.6?fh-44:51);
 const knee=tx+(left?1:-1)*len;
 host.classList.toggle('hideFig',compact&&left);
 host.classList.toggle('smallLabel',compact&&Math.abs(split.lastX-(knee+a.layoutBox.margin))<len+17);
 const code='0'+(index+1)+String.fromCharCode(65+pt.zone);
 const str=code+'  '+labelMenu[index][pt.zone][en?0:1];
 if(inspect&&!hovering&&currentPart.textContent!==str)currentPart.textContent=str;
 for(const it of notes){
   it.curve.setAttribute('d','M'+x+','+y+' L'+knee+','+endY+' H'+tx);
   it.end.setAttribute('cx',x);it.end.setAttribute('cy',y);
   it.label.style.left=tx+'px';it.label.style.top=(endY-3)+'px';
   it.label.classList.toggle('flip',!left);
   if(it.label.textContent!==str)it.label.textContent=str;
   it.root.classList.add('active');
 }
}
class Sheet extends ChromePiece{
  openPrint(index){
   activeFig=-1;
   super.openPrint(index);
  }
  get share(){return split.x}
  get seamMoved(){return !!hand?.moved}
  get pinned(){return inspect}
  language(english){
   en=english;super.language(english);label(this);
  }
  reflect(){super.reflect();if(this.labels)terms(this)}
  setVisible(on){
    if(!on){
      hand=press=probe=localTag=finger=null;
      split.hover=false;host.classList.remove('moving');
    }
    super.setVisible(on);
  }
  size(){
   let ok;
   try{ok=super.size()}catch(error){
    if(!this.ink.g||error.message!=='No drawing surface')throw error;
    softwareSurface();
    ok=super.size();
   }
   if(ok){measure(this);updateSplit(this,true)}
   return ok;
  }
  advance(dt){
   super.advance(dt);
   if(split.drift&&!hand&&!this.paused&&!inspect&&!this.drag&&!probe&&!split.hover&&document.activeElement!==rail){
    const x=.5+.051*Math.sin(this.time*.414)+.01*Math.sin(this.time*.81);
    split.x+=(x-split.x)*(1-Math.exp(-dt*2.5));
   }
  }
  select(index,instant=false){
   hand=null;probe=localTag=null;host.classList.remove('moving');
   super.select(index,instant);
   if(!instant&&this.visible)this.onSelection?.(index);
  }
  render(dt){
   updateSplit(this);super.render(dt);
   if(!this.transition&&activeFig!==this.index){
    activeFig=this.index;captionUntil=this.paused?0:this.time+1.85;
   }
   label(this);
  }
}
const art=new Sheet(host);
rail.addEventListener('focus',()=>{if(rail.matches(':focus-visible'))split.drift=false});

const h=$('.first .inspect'),metal=$('#metal');
h.onclick=()=>{inspect=!inspect;captionUntil=0;localTag=probe=null;terms(art);label(art)};

function cursor(e){
 const r=metal.getBoundingClientRect();
 return {x:e.clientX-r.left,y:e.clientY-r.top};
}
metal.addEventListener('pointermove',e=>{
 if(!e.isPrimary||e.pointerType==='touch'||art.drag||art.transition||!art.mesh){probe=null;return}
 const point=cursor(e);
 probe=hit(art,point);
 if(art.paused)label(art);
});
metal.addEventListener('pointerleave',()=>{probe=null;if(art.paused)label(art)});
let press;
metal.addEventListener('pointercancel',()=>{press=probe=null});
metal.addEventListener('pointerdown',e=>{press=cursor(e);probe=null;label(art)});
metal.addEventListener('pointerup',e=>{
 if(!press||!art.mesh)return;
 const point=cursor(e);
 if(Math.hypot(press.x-point.x,press.y-point.y)<6){
  localTag=hit(art,point);hideTag=performance.now()+1760;label(art);
  setTimeout(()=>{if(performance.now()>=hideTag){localTag=null;label(art)}},1800);
 }
 press=null;
});
rail.addEventListener('pointerenter',()=>{split.hover=true});
rail.addEventListener('pointerleave',()=>{split.hover=false});
rail.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 captionUntil=0;hand={id:e.pointerId,start:e.clientX,base:split.x,y:e.clientY,moved:false};
 rail.setPointerCapture(e.pointerId);host.classList.add('moving');label(art);
});
rail.addEventListener('pointermove',e=>{
 if(!hand||hand.id!==e.pointerId)return;
 const delta=e.clientX-hand.start;
 if(!hand.moved){
   const isTouch=e.pointerType==='touch';
   if(Math.abs(delta)<(isTouch?6:2))return;
   if(isTouch&&Math.abs(delta)<Math.abs(e.clientY-hand.y))return;
 }
 hand.moved=true;
 const w=art.layoutBox.w;setSplit(hand.base+delta/(w-2*(w<420?22:30)));
});
const drop=e=>{
 if(!hand||hand.id!==e.pointerId)return;
 if(e.type==='pointerup'&&!hand.moved&&Math.abs(e.clientY-hand.y)<6){
   const pt=cursor(e);
   if(pt.y>=0&&pt.y<art.h-15&&art.index===MORPHO)art.flutter(pt);
   else setSplit(.5,true);
 }
 hand=null;split.hover=false;host.classList.remove('moving');label(art);
};
for(const action of ['pointercancel','lostpointercapture','pointerup'])rail.addEventListener(action,drop);
rail.addEventListener('dblclick',e=>{e.preventDefault();setSplit(.5,true)});
rail.addEventListener('keydown',e=>{
 const step=e.shiftKey ? .10 : .025;
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 const p=({ArrowLeft:split.x-step,ArrowRight:split.x+step,ArrowDown:split.x-step,ArrowUp:split.x+step,Home:0,End:1,Enter:.5,' ':.5})[e.key];
 if(p===undefined)return;e.preventDefault();setSplit(p,e.key==='Enter'||e.key===' ');
});
window.addEventListener('keydown',e=>{if(art.visible&&e.key==='Escape'){probe=localTag=null;inspect=false;captionUntil=0;terms(art);label(art)}});
// Keep the interactive canvas and all its handlers in place during context
// loss. Until the GPU is back, an inert 2D canvas draws the same pose.
let alternate=null;
function softwareSurface(){
 if(alternate)return;
 alternate=document.createElement('canvas');
 alternate.className='substitute';
 alternate.setAttribute('aria-hidden','true');
 metal.after(alternate);
 art.ink=new SoftPlates(alternate);
 art.key=null;art.resize();
}
metal.addEventListener('webglcontextlost',e=>{
 e.preventDefault();
 softwareSurface();
});
metal.addEventListener('webglcontextrestored',()=>{
 if(!alternate)return;
 const g=metal.getContext('webgl2');
 if(!g||g.isContextLost())return;
 try{art.ink=new TwoPlates(metal,g)}catch{return}
 alternate.remove();alternate=null;
 art.key=null;art.resize();
});
return art;
}
