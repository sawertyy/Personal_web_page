'use strict';
// Character Tide, option 03. Reuse the playlist's clock and spectrum, with
// no second RAF loop or audio graph. The cover has its own sound response.
function createCharacterTide(canvas,main){
 const {sin,cos,exp,floor,ceil,min,max,round,sqrt}=Math;
 const clamp=x=>min(1,max(0,x));
 const smooth=x=>x*x*(3-2*x);
 const symbols='·.:-=+xX%#@';
 const contrast=matchMedia('(forced-colors: active)');
 let ctx,atlas,cell,dx,dy,cols,rows,width,height,pixelRatio,dark;
 let random,weights,fade,rects=[],yscroll,boxDirty=true,sizeDirty=true;
 let active=false,previous=-1,t=1.1,flow=.1,amp=.52,mid=.4,high=.35,slow=.4,beat=0;
 const remeasure=()=>{boxDirty=true};
 const resize=()=>{sizeDirty=boxDirty=true};
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
  if(entries.some(e=>e.target===canvas))resize();
  else remeasure();
 }):null;
 window.addEventListener('resize',resize,{passive:true});
 main.addEventListener('toggle',remeasure,true);
 document.fonts?.addEventListener('loadingdone',resize);

 // A small glyph strip keeps font rasterisation off the animation path.
 function type(size){
  atlas=document.createElement('canvas');
  cell=ceil(dy*pixelRatio);
  atlas.width=cell*symbols.length;atlas.height=cell;
  const ink=atlas.getContext('2d');
  ink.font=(size*pixelRatio)+'px "IBM Plex Mono", monospace';
  ink.fillStyle=dark?'#8bc3ff':'#1043b5';
  ink.textBaseline='middle';ink.textAlign='center';
  for(let i=0;i<symbols.length;i++)ink.fillText(symbols[i],(i+.5)*cell,cell*.5);
 }
 function layout(){
  width=canvas.clientWidth;height=canvas.clientHeight;
  if(!width||!height)return false;
  pixelRatio=min(2,window.devicePixelRatio||1,sqrt(2800000/(width*height)));
  const size=max(width<450?8:width<960?9:10,ceil(sqrt(width*height/15800)));
  dy=size+2;dx=size*.85;
  cols=ceil(width/dx);rows=ceil(height/dy);
  canvas.width=round(width*pixelRatio);canvas.height=round(height*pixelRatio);
  dark=document.documentElement.dataset.theme==='dark';
  type(size);
  random=new Float32Array(cols*rows);
  weights=new Float32Array(cols*rows);
  fade=new Float32Array(rows);
  for(let j=0;j<rows;j++){
   const v=(j*dy+1)/height;
   fade[j]=(.12+.88*smooth(clamp((v-.025)/.20)))*(1-.32*clamp((v-.87)/.13));
   for(let i=0;i<cols;i++){
    const n=sin(i*128.13+j*230.272)*1311;
    random[j*cols+i]=n-floor(n);
   }
  }
  sizeDirty=false;boxDirty=true;
  return true;
 }

 // Cache the inked lines rather than entire columns. A short heading leaves
 // room for the tide on its right. Scrolling reuses the same document rects.
 function measure(){
  rects=[];
  const y=window.scrollY;
  function add(rect){
   if(rect.width&&rect.height)rects.push([rect.left,rect.top+y,rect.right,rect.bottom+y]);
  }
  const groups='.avatar,.now,.timeline-figure,#atlas,.footer,.site-nav,.playlist-heading .score,.project-art,.pf-panel,.pf-roof img,.award-art,.plate,.songs img';
  for(const el of main.querySelectorAll(groups))add(el.getBoundingClientRect());
  const range=document.createRange();
  const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
  let node;
  while((node=walker.nextNode())){
   if(!node.textContent.trim()||node.parentElement.closest(groups+',.mast-row,.sr-only,svg,[hidden],script,style'))continue;
   range.selectNodeContents(node);
   for(const rect of range.getClientRects())add(rect);
  }
  boxDirty=false;yscroll=NaN;
 }
 function protect(scroll){
  yscroll=scroll;weights.fill(1);
  const mobile=width<600,soft=mobile?34:72,margin=mobile?5:10,pad=soft+margin;
  for(const [left,top,right,bottom] of rects){
   const y0=top-scroll,y1=bottom-scroll;
   if(y0>height+pad||y1< -pad)continue;
   const i0=max(0,floor((left-pad)/dx)),i1=min(cols,ceil((right+pad)/dx));
   const j0=max(0,floor((y0-pad)/dy)),j1=min(rows,ceil((y1+pad)/dy));
   for(let j=j0;j<j1;j++){
    const y=j*dy+1,sy=max(0,y0-y,y-y1);
    for(let i=i0;i<i1;i++){
     const k=j*cols+i;
     if(!weights[k])continue;
     const x=i*dx+1,sx=max(0,left-x,x-right);
     const edge=smooth(clamp((sqrt(sx*sx+sy*sy)-margin)/soft));
     weights[k]=min(weights[k],edge);
    }
   }
  }
 }

 // Two crossed wave fronts. Bass moves the crest, mids widen the wash,
 // treble brightens the edges and short attacks hurry the shimmer.
 function draw(time,low,body,treble,attack){
  if(!active||contrast.matches)return;
  if(!ctx)ctx=canvas.getContext('2d');
  if(!ctx)return;
  if(sizeDirty&&!layout())return;
  if(dark!==(document.documentElement.dataset.theme==='dark')){
   dark=!dark;type(dy-2);remeasure();
  }
  if(boxDirty)measure();
  if(window.scrollY!==yscroll)protect(window.scrollY);
  const dt=previous<0?0:min(.10,max(0,time-previous));
  previous=time;
  const blend=(a,b,seconds)=>a+(b-a)*(1-exp(-dt/seconds));
  amp=blend(amp,low,low>amp?.12:.52);
  slow=blend(slow,low,low>slow?.75:1.8);
  mid=blend(mid,body,.42);high=blend(high,treble,.17);
  beat=max(beat*exp(-dt/.34),attack);
  t+=dt*(.39+.55*slow+.16*mid);
  flow+=dt*(.3+.43*amp+.48*beat);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const spread=.014+.006*mid;
  for(let j=0;j<rows;j++){
   const y=j*dy+1,v=y/height,py=round(y*pixelRatio-cell*.5);
   const phase=sin(3.2*v+.49*t)-.82*t;
   for(let i=0;i<cols;i++){
    const k=j*cols+i;
    if(weights[k]<.015)continue;
    const x=i*dx+1,u=x/width,r=random[k];
    const a=sin(6.1*u+phase),b=cos(5.3*u+2.6*v-.56*t);
    const crest=v-.36+.14*a+.092*b-.149*sin(4*u+1.16*t)-.037*amp;
    const dist=crest+.053*sin(u*11+v*8-t*1.6);
    const other=v-.78-.108*sin(5.3*u+.98*t)+.08*cos(12*u-3*v+t*.27);
    const density=exp(-dist*dist/spread)+exp(-other*other/.005)*.76;
    if(density<.04&&r<.985)continue;
    const shimmer=.5+.5*sin(19*u-3*flow+v*8+r*1.7);
    const d=clamp(density*(.39+.4*shimmer+.28*r+.13*amp));
    if(d<.053&&r<.985)continue;
    const strength=clamp(.07+.82*d+high*.095*shimmer);
    ctx.globalAlpha=strength*weights[k]*fade[j]*(dark?.84:.91);
    ctx.drawImage(atlas,floor(d*10)*cell,0,cell,cell,round(x*pixelRatio-cell*.5),py,cell,cell);
   }
  }
  if(!canvas.classList.contains('on'))canvas.className='on';
 }
 function sync(on,immediate){
  if(on!==active){
   active=on;previous=-1;
   if(on){
    observer?.observe(canvas);observer?.observe(main);resize();
   }else observer?.disconnect();
  }
  if(!on)canvas.className=immediate?'off':'';
  remeasure();
 }
 return {sync,draw};
}
