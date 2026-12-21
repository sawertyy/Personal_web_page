'use strict';
// Re-typeset the visible print into the live index as it slides into view.
// Text is measured once, before the first animation frame.
function transferType(piece,main,finish){
  const host=piece.host,ink=piece.ink.characters?.()||piece.ink;
  const {width,height}=host.getBoundingClientRect();
  const box=piece.canvas.getBoundingClientRect();
  const stage=document.createElement('canvas');
  stage.id='transfer';
  stage.setAttribute('aria-hidden','true');
  const ratio=Math.min(devicePixelRatio,1.75);
  stage.width=Math.round(width*ratio);stage.height=Math.round(height*ratio);
  const g=stage.getContext('2d');
  g.scale(ratio,ratio);

  const destinations=[];
  const range=document.createRange();
  for(const node of main.querySelectorAll('.wordmark,.site-nav a,#navLanguage,.avatar-head,.eyebrow,h1,.intro,.now-head h2,.facts dt,.facts dd,.fig-label,.fig-range')){
    if(node.getBoundingClientRect().top>=height-14)continue;
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const txt=walker.currentNode;
      for(let i=0;i<txt.length;i++){
        const char=txt.data[i];
        if(/\s/.test(char))continue;
        range.setStart(txt,i);range.setEnd(txt,i+1);
        const pos=range.getBoundingClientRect();
        if(pos.top<height-14&&pos.width>0)destinations.push({x:pos.left+pos.width*.5,y:pos.top+pos.height*.5,char});
      }
    }
  }
  destinations.sort((a,b)=>a.y-b.y||a.x-b.x);
  const particles=[];
  let seed=73;
  function random(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
  const {grid,cols,rows,shades,dx,dy}=ink;
  if(grid&&destinations.length){
    const occupied=grid.reduce((n,tone)=>n+Number(tone>0),0);
    const rate=Math.min(1,(destinations.length*1.42+55)/Math.max(occupied,1));
    for(let k=0;k<grid.length;k++){
      const index=grid[k];
      if(!index||random()>rate)continue;
      const x=(k%cols+.5)*dx+box.x+ink.ox,y=(Math.floor(k/cols)+.5)*dy+box.y+ink.oy;
      const glyph=shades[index].char;
      particles.push({x,y,char:glyph===' '?'#':glyph,noise:random(),
        delay:.15*y/height+random()*.042,turn:(random()-.5)*Math.min(45,width*.065)});
    }
    // Transport neighbouring type to neighbouring text. Sort sources
    // within each destination line so their paths rarely cross.
    for(let i=0;i<destinations.length;){
      let end=i+1;
      while(end<destinations.length&&destinations[end].y-destinations[i].y<9)end++;
      const first=Math.round(i*particles.length/destinations.length);
      const until=Math.round(end*particles.length/destinations.length);
      const sources=particles.slice(first,until).sort((a,b)=>a.x-b.x);
      const line=destinations.slice(i,end).sort((a,b)=>a.x-b.x);
      for(let k=0;k<sources.length;k++){
        sources[k].to=line[Math.floor(k*line.length/sources.length)];
      }
      i=end;
    }
  }
  document.body.appendChild(stage);
  host.classList.add('leaving');
  const duration=810,offset=Math.min(165,.225*height);
  const opts={duration,fill:'both'};
  const page=main.animate([
    {transform:'translateY('+offset+'px)',opacity:0,offset:0},
    {transform:'translateY('+(offset*.44)+'px)',opacity:0,offset:.485,easing:'cubic-bezier(.24,.51,.28,1)'},
    {transform:'translateY(0)',opacity:1,offset:1}],opts);
  const fade=host.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-3vh)'}],
    {duration:duration*.345,fill:'both',easing:'ease-in'});
  // The chrome side starts in reversed ink. Follow the fade into the
  // paper colour before the same marks become type on the index.
  const seam=box.x+box.width*piece.ink.cut;
  const inkColor=getComputedStyle(main).getPropertyValue('--ink').trim()||'#113e99';
  const rgb=inkColor.match(/^#([a-f0-9]{6})$/i)?.[1].match(/../g).map(x=>parseInt(x,16));
  const ramp=Array.from({length:33},(_,i)=>rgb?'rgb('+rgb.map(x=>Math.round(255+(x-255)*i/32)).join(',')+')':inkColor);
  g.textAlign='center';g.textBaseline='middle';
  g.font='600 '+Math.max(9,Math.min(13,dy*.95))+'px Geist,monospace';
  let frame;
  function move(){
    const t=Math.min(1,(page.currentTime||0)/duration);
    g.clearRect(0,0,width,height);
    const transform=getComputedStyle(main).transform;
    const shift=transform==='none'?0:new DOMMatrixReadOnly(transform).m42;
    const reverse=ramp[Math.min(32,Math.round(t*t*295))];
    for(const p of particles){
      const f=(t-p.delay)/(.68-.047*p.noise);
      if(f<=0||f>=1)continue;
      const path=Math.min(1,f*1.13);
      const a=path*path*(3-2*path),u=Math.sin(Math.PI*path);
      const x=p.x+(p.to.x-p.x)*a+u*(p.turn+Math.cos(p.y*.012)*21);
      const y=p.y+(p.to.y+shift-p.y)*a-u*(20+Math.min(45,height*.045)*p.noise);
      g.globalAlpha=Math.min(1,f*6,(1-f)*4.1)*(.66+p.noise*.34);
      g.fillStyle=p.x>seam?reverse:inkColor;
      g.fillText(path<.74?p.char:p.to.char,x,y);
    }
    if(t<1)frame=requestAnimationFrame(move);
  }
  frame=requestAnimationFrame(move);
  page.onfinish=finish;
  return {cancel(){
    page.onfinish=null;
    cancelAnimationFrame(frame);
    page.cancel();fade.cancel();
    host.classList.remove('leaving');
    stage.remove();
  }};
}

// The marks lift from the chosen button as a small fluttering silhouette.
// Its destination is the live print, including the current position of the seam.
function gatherToCover(piece,main,origin,finish){
 const host=piece.host;
 const duration=690;
 const startX=origin.left+origin.width/2,startY=origin.top+origin.height/2;
 let frame,page,arrival,stage;
 function begin(){
  const {width,height}=host.getBoundingClientRect();
  const box=piece.canvas.getBoundingClientRect();
  const ink=piece.ink.characters?.()||piece.ink;
  const {grid,cols,dx,dy,shades}=ink;
  const cx=box.left+box.width*.5,cy=box.top+box.height*.5;
  const seam=box.left+box.width*piece.ink.cut;
  const pen=getComputedStyle(host).getPropertyValue('--ink').trim();
  const marks=[];
  if(grid){
   const count=grid.reduce((n,tone)=>n+Number(tone>0),0);
   const stride=Math.max(1,count/Math.min(620,Math.max(178,box.width*box.height/1250)));
   let cursor=0;
   for(let k=0;k<grid.length;k++){
    if(!grid[k])continue;
    if((cursor-=1)>0)continue;
    cursor+=stride;
    const x=box.left+ink.ox+(k%cols+.5)*dx;
    const y=box.top+ink.oy+(Math.floor(k/cols)+.5)*dy;
    const char=shades[grid[k]].char;
    const radius=Math.min(1,Math.abs(x-cx)/Math.max(1,box.width*.41));
    marks.push({x,y,char:char===' '?'·':char,
     delay:radius*.042+((k*37)%113)/2050,rank:((k*71)%127)/127});
   }
  }
  const offset=Math.min(70,height*.085);
  // A translated document would unmask text above the sticky header on
  // a scrolled page. Fade in place there and let the wings carry the motion.
  page=main.animate([
   {opacity:1},
   {opacity:0,transform:scrollY?'none':'translateY('+offset+'px)'}
  ],{duration:duration*.43,easing:'cubic-bezier(.4,.09,.45,1)',fill:'both'});
  arrival=host.animate([
   {opacity:0,transform:'translateY(-2vh) scale(1.045)'},
   {opacity:1,transform:'translateY(0) scale(1)'}
  ],{delay:duration*.38,duration:duration*.62,easing:'cubic-bezier(.35,.08,.17,1)',fill:'both'});
  arrival.onfinish=finish;
  if(!marks.length)return;
  stage=document.createElement('canvas');
  stage.id='return-transfer';
  stage.setAttribute('aria-hidden','true');
  const dpr=Math.min(devicePixelRatio,1.75);
  stage.width=Math.round(width*dpr);stage.height=Math.round(height*dpr);
  const ctx=stage.getContext('2d');
  if(!ctx)return;
  document.body.appendChild(stage);
  ctx.scale(dpr,dpr);
  ctx.font='600 '+Math.max(9,Math.min(13,dy*.95))+'px Geist,monospace';
  ctx.textAlign='center';ctx.textBaseline='middle';
  function draw(){
   const time=(arrival.currentTime||0)/duration;
   ctx.clearRect(0,0,width,height);
   for(const m of marks){
    const u=(time-m.delay)/.81;
    if(u<=0||u>=1)continue;
    const v=1-u,progress=1-v*v*v,arc=4*u*v;
    const scale=.045+.955*u*(2-u);
    const beat=arc*(.5-.5*Math.cos(u*4*Math.PI));
    const x=startX+(cx-startX)*progress+(m.x-cx)*scale*(1-.45*beat);
    const y=startY+(cy-startY)*progress+(m.y-cy)*scale-arc*offset*.62-Math.abs(m.x-cx)*.08*beat;
    const alpha=Math.min(.9,u*6,v*3.6,Math.max(0,(scale-m.rank*.9)*5));
    const chrome=x>seam;
    ctx.globalAlpha=alpha*(chrome?Math.min(1,Math.abs(time-.56)*14):1);
    ctx.fillStyle=chrome&&time>.56?'#fff':pen;
    ctx.fillText(m.char,x,y);
   }
   if(time<.94)frame=requestAnimationFrame(draw);
  }
  draw();
 }
 // setVisible() queued the first fully sized render before this callback.
 frame=requestAnimationFrame(begin);
 return {cancel(){
  cancelAnimationFrame(frame);
  if(arrival){arrival.onfinish=null;arrival.cancel()}
  page?.cancel();
  stage?.remove();
 }};
}
